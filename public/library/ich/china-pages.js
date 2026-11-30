import {breadcrumb} from '../breadcrumb.js';

export const CHINA_INDEX='#/research/techniques/catalog/china';
const detailHref=id=>'#/research/techniques/china/'+id;
let pending;
async function load(){
  if(!pending)pending=Promise.all(['/library/ich/china-catalog.json','/library/research/provinces.json'].map(async url=>{
    const response=await fetch(url);
    if(!response.ok)throw new Error('中国非遗目录未能加载');
    return response.json();
  })).catch(error=>{pending=undefined;throw error;});
  return pending;
}
function pageNavigation(el,current,total,href){
  const nav=el('nav',{class:'ich-number-pages','aria-label':'中国非遗项目分页'});
  function arrow(n,label,symbol){
    return n>=1&&n<=total
      ? el('a',{href:href(n),'aria-label':label,text:symbol})
      : el('span',{'aria-label':label,'aria-disabled':'true',role:'link',text:symbol});
  }
  const previous=arrow(current-1,'上一页','‹');
  const next=arrow(current+1,'下一页','›');
  const numbers=el('span',{class:'ich-page-numbers'});
  nav.append(previous,numbers,next);
  let lastCapacity=0;
  function layout(){
    const gap=parseFloat(getComputedStyle(nav).columnGap);
    const size=previous.getBoundingClientRect().width;
    const capacity=Math.max(5,Math.floor((nav.clientWidth+gap)/(size+gap))-2);
    if(capacity===lastCapacity)return;
    lastCapacity=capacity;
    let start=1,end=total;
    if(total>capacity){
      start=Math.max(2,current-Math.floor((capacity-4)/2));
      end=Math.min(total-1,start+capacity-5);
      if(start<=3){start=1;end=capacity-2}
      else if(end>=total-2){start=total-capacity+3;end=total}
    }
    const items=[];
    function number(n){
      items.push(el('a',{href:href(n),'aria-label':'第 '+n+' 页',
        ...(n===current?{'aria-current':'page'}:{}),text:String(n)}));
    }
    const ellipsis=()=>items.push(el('span',{class:'ich-page-gap','aria-hidden':'true',text:'…'}));
    if(start>1){number(1);ellipsis()}
    for(let n=start;n<=end;n++)number(n);
    if(end<total){ellipsis();number(total)}
    numbers.replaceChildren(...items);
  }
  new ResizeObserver(layout).observe(nav);
  return nav;
}
export async function renderChinaHeritage({view,el,params,pathPart,isStale,token}){
  const [catalog,provinces]=await load();
  if(isStale(token))return;
  const provinceMap=new Map(provinces.map(p=>[p.id,p]));
  const page=el('article',{class:'research-page ich-page'});
  const parts=pathPart.split('/');
  const selected=parts[3]==='china'?catalog.entries.find(row=>row.id===parts[4]):null;
  const link=(href,text)=>el('a',{href,text});
  const external=(href,text)=>el('a',{href,text,target:'_blank',rel:'noopener noreferrer'});
  const trail=[['研究资料','#/research'],['技艺与目录','#/research/techniques']];
  const title=selected?.title||(parts[3]==='china'?'未找到非遗词条':'中国非物质文化遗产网');
  page.append(breadcrumb(el,...trail,...(parts[3]==='china'?[['中国非物质文化遗产网',CHINA_INDEX]]:[]),title),el('h1',{class:'page-title',text:title}));
  document.title=title+' · W&W Wiki';
  if(selected){
    const row=selected;
    const facts=el('dl',{class:'ich-facts'});
    let area=row.area;
    for(const id of row.provinceIds){
      const province=provinceMap.get(id);
      if(province&&row.area.startsWith(province.name)){
        area=el('span',{},[link('#/region/'+id,province.name),row.area.slice(province.name.length)]);
        break;
      }
    }
    for(const [name,value] of [['项目编号',row.projectCode],['项目序号',row.nationalProjectId],['类别',row.category],['公布年份',row.year&&String(row.year)],['批次',row.batch],['类型',row.designation],['申报地区或单位',area],['保护单位',row.protectionUnit]]){
      if(value)facts.append(el('dt',{text:name}),typeof value==='string'?el('dd',{text:value}):el('dd',{},[value]));
    }
    page.append(facts);
    if(row.introduction?.length)page.append(el('h2',{text:'项目介绍'}),...row.introduction.map(text=>el('p',{class:'ich-summary',text})));
    page.append(el('p',{},[external(row.url,'中国非物质文化遗产网 · 官方项目档案 ↗')]));
  }else if(parts[3]!=='china'){
    page.append(el('p',{class:'ich-intro',text:'从国家级名录中整理服饰与鞋帽、刺绣花边、纺织染整及饰物制作相关项目，保留不同申报地区的独立子项。'}));
    const form=el('form',{class:'ich-filter',role:'search','aria-label':'筛选中国服饰相关非遗'});
    const query=el('input',{type:'search',name:'q',value:params.get('q')||'',placeholder:'项目名称、编号、申报地区或保护单位'});
    form.append(el('label',{},['查找项目',query]));
    function select(name,label,rows){
      const control=el('select',{name},[el('option',{value:'',text:'全部'}),...rows.map(([value,text])=>el('option',{value,text}))]);
      control.value=params.get(name)||'';
      form.append(el('label',{},[label,control]));
    }
    const ids=new Set(catalog.entries.flatMap(row=>row.provinceIds));
    select('province','省级地域',provinces.filter(p=>ids.has(p.id)).map(p=>[p.id,p.name]));
    for(const [name,label] of [['group','服饰相关领域'],['category','官方类别']])select(name,label,[...new Set(catalog.entries.map(r=>r[name]))].map(value=>[value,value]));
    select('year','公布年份',[...new Set(catalog.entries.map(r=>r.year).filter(Boolean))].sort((a,b)=>b-a).map(year=>[String(year),String(year)]));
    form.append(el('button',{type:'submit',class:'btn',text:'筛选'}));
    if([...params].some(([key,value])=>key!=='page'&&value))form.append(link(CHINA_INDEX,'清除筛选'));
    form.onsubmit=event=>{
      event.preventDefault();
      const search=new URLSearchParams();
      for(const [key,value] of new FormData(form))if(value.trim())search.set(key,value.trim());
      location.hash=CHINA_INDEX+(search.size?'?'+search:'');
    };
    page.append(form);
    const q=(params.get('q')||'').trim().toLocaleLowerCase();
    const rows=catalog.entries.filter(row=>{
      if(params.get('province')&&!row.provinceIds.includes(params.get('province')))return false;
      for(const key of ['group','category','year'])if(params.get(key)&&String(row[key])!==params.get(key))return false;
      return !q||[row.title,row.projectCode,row.area,row.protectionUnit,row.group].join(' ').toLocaleLowerCase().includes(q);
    });
    const total=Math.max(1,Math.ceil(rows.length/24));
    const requested=Number(params.get('page'))||1;
    const current=Math.max(1,Math.min(total,Number.isInteger(requested)?requested:1));
    page.append(el('p',{class:'ich-count',role:'status',text:'共 '+rows.length+' 个子项 · 第 '+current+' / '+total+' 页'}));
    page.append(el('ol',{class:'ich-results'},rows.slice((current-1)*24,current*24).map(row=>el('li',{},[
      el('div',{class:'ich-year',text:row.year?String(row.year):'—'}),
      el('div',{},[el('h3',{},[link(detailHref(row.id),row.title)]),el('p',{text:[row.projectCode,row.area,row.category].filter(Boolean).join(' · ')})])
    ]))));
    if(!rows.length)page.append(el('p',{text:'没有符合条件的项目。'}));
    if(total>1){
      const href=n=>{const search=new URLSearchParams(params);search.set('page',String(n));return CHINA_INDEX+'?'+search;};
      page.append(pageNavigation(el,current,total,href));
    }
  }
  page.append(el('footer',{class:'ich-source-note'},[
    external(catalog.source,'中国非物质文化遗产网 · 国家级代表性项目名录'),
    el('p',{text:'核对于 '+catalog.retrieved+'。扫描官方 '+catalog.selection.scanned+' 个子项，按项目名筛选收录 '+catalog.entries.length+' 个子项，涉及 '+new Set(catalog.entries.map(r=>r.projectCode)).size+' 个项目编号。'})
  ]));
  view.replaceChildren(page);
  window.scrollTo({top:0,behavior:'instant'});
}
