import {breadcrumb} from '../breadcrumb.js';
import {pageNavigation} from './page-navigation.js';
import {loadHeritageCatalog} from './catalog-loader.js';
import {mountRelationEntry} from '../relation-entry.js';
import {lineIcon} from '../line-icons.js';
import {isSelectedTechnique,nations,japanLists,areaName,groupName,loadNational,nationalHref,officialHref,nationalText,normalizeNational} from './national.js';

export async function renderNational({key,id,view,el,isStale,token,params}){
  const rows=await loadNational(key);
  const info=nations[key],jp=key==='japan',index=nationalHref(key);
  const row=id&&rows.find(r=>r.id===id);
  const world=row?.world&&(await loadHeritageCatalog()).entries.find(r=>r.id===row.world);
  if(isStale(token))return;
  const link=(href,text,cls)=>el('a',{href,text,...cls?{class:cls}:{}});
  const ext=(href,text)=>el('a',{href,text,target:'_blank',rel:'noopener noreferrer'});
  const page=el('article',{class:'research-page ich-page national-ich'});
  const title=id?row?.name||'未找到项目':info.title;
  document.title=title+' · W&W Wiki';
  const trail=[['研究资料','#/research'],['技艺与目录','#/research/techniques']];
  if(id)trail.push([info.title,index]);
  const heading=el('h1',{class:'page-title',text:title});
  if(row)heading.lang=info.lang;
  page.append(breadcrumb(el,...trail,title),heading);
  const region=link('#/region/'+info.region,info.country,'ap-bookmark-tag');
  const tags=el('nav',{class:'mp-asset-links national-tags'},[region]);
  page.append(tags);
  if(row){
    const related=r=>link(nationalHref(key,r.id),r.name+(r.place?'　'+r.place.split(',').slice(0,2).join(', '):''));
    const facts=el('dl',{class:'ich-facts'});
    const field=(name,...args)=>{
      if(args.some(Boolean))facts.append(el('dt',{text:name}),el('dd',{},args.filter(Boolean)));
    };
    const groupUrl=index+(row.supplement?'?scope=supplement':'?group='+encodeURIComponent(row.group));
    tags.append(link(groupUrl,row.supplement||groupName(row),'ap-bookmark-tag'));
    if(row.textile&&groupName(row)!=='纺织与服饰')tags.append(link(index+'?scope=textile','纺织与服饰','ap-bookmark-tag'));
    if(row.zh&&row.zh!==row.name)field('中文检索词',row.zh);
    if(jp){
      field('原名录',japanLists[row.group][1]);
      field('台账 ID',row.registry);
      field(row.source&&!row.page?'地方资料页编号':'管理对象 ID',row.code);
      if(row.supplement)field('收录范围',row.supplement+'，未计入当期对照表');
      if(row.reference)field('相关资料',ext(...row.reference));
      if(row.page&&!row.date)field('年度记录',ext('https://www.bunka.go.jp/koho_hodo_oshirase/sonota_oshirase/94469001.html','2026-11-16 文化厅认定证书颁发记录'));
      const other=rows.find(r=>r.id===row.related||r.related===row.id);
      if(other)field(groupName(other),related(other));
      if(row.source&&row.group==='302')field('文化厅文件',ext('https://www.bunka.go.jp/koho_hodo_oshirase/hodohappyo/pdf/94317001_02.pdf#page=1','2026-01-23 审议名单，第 1 页'));
      field('类别',[row.kind,row.type].filter(Boolean).join('　'));
      field(({'302':'指定','303':'指定','304':'选定','312':'选取','313':'选取','322':'登录','323':'登录'})[row.group]+'日期',row.date);
      field('地域',row.area);
    }else{
      field('国家名录编号',row.code);
      field('登记类别',row.category);
      field('所在地',row.place);
      const parent=rows.find(r=>r.id===row.parent);
      if(parent){
        const ancestors=[related(parent)];
        const grandparent=rows.find(r=>r.id===parent.parent);
        if(parent.parent&&grandparent)ancestors.unshift(related(grandparent));
        field('所属项目',...ancestors);
      }
      field('地方分项',...rows.filter(r=>r.parent===id).map(related));
      const decisions=row.decisions.map(t=>el('div',{text:t.authority+'　'+t.date+(t.number?'　№ '+t.number:'')}));
      field('决定文件',...decisions);
      for(const r of row.inventory||[]){
        field('非遗专题库',ext('https://livingheritage-by.com/nks/'+r.page+'/',r.name),r.code&&r.code!==row.code?'该页编号　'+r.code:'');
      }
    }
    field('来源',ext(officialHref(row),(row.agency||info.agency)+(row.page?' 第 '+row.page+' 页':'')+' ↗'));
    if(world)field('世界非遗',link('#/research/techniques/element/'+world.id,world.titleZh||world.title));
    page.append(facts);
  }else if(id)page.append(link(index,'返回名录'));
  else{
    tags.append(link(index+'?scope=textile','纺织与服饰 '+rows.filter(r=>r.textile).length,'ap-bookmark-tag'));
    tags.append(ext(info.source,info.agency+' ↗'));
    const form=el('form',{role:'search',class:'national-find'});
    const search=el('input',{type:'search',value:params.get('q')||'',placeholder:'名称、中文检索词或编号','aria-label':'搜索名录'});
    function select(name,label,options){
      const node=el('select',{'aria-label':label},[['',label],...options].map(([value,text])=>el('option',{value,text})));
      if(options.some(([v])=>v===params.get(name)))node.value=params.get(name);
      return node;
    }
    const group=select('group',jp?'全部名录':'全部主题',[...new Map(rows.map(r=>[r.group,groupName(r)]))]);
    const area=select('area','全部地区',[...new Map(rows.filter(r=>r.area).map(r=>[r.area,areaName(r)]))]);
    const scope=select('scope','全部记录',[['textile','纺织与服饰'],['world','关联世界非遗'],...(jp?
      [['main','指定与登录'],['record','记录保存对象'],['special','选定保存技术'],['supplement','另载记录']]:
      [['main','非遗项目与分项'],['parent','仅总项与独立项目'],['special','纹章及其他登记']])]);
    if(!jp&&!params.has('scope')&&!params.has('group')&&!params.has('q'))scope.value='main';
    const submit=el('button',{type:'submit','aria-label':'搜索'});submit.innerHTML=lineIcon('search');
    form.append(el('div',{},[search,submit]),scope,group,area,link(index,'重置'));
    const intro=jp?'指定、登录及记录保存对象共 '+rows.filter(r=>r.group!=='304').length+' 条，另列选定保存技术 '+rows.filter(isSelectedTechnique).length+' 条，另载 '+rows.filter(r=>r.supplement).length+' 条。':
      '国家库的非物质类别包括 '+rows.filter(r=>!r.other&&!r.parent).length+' 条总项与独立项目、'+rows.filter(r=>r.parent).length+' 条地方分项。另列纹章与其他登记 '+rows.filter(r=>r.other).length+' 条。';
    const introNode=el('p',{class:'ich-original',text:intro});
    if(jp){
      const scopeNote=el('details',{},[
        el('summary',{text:'名录范围与来源'}),
        el('p',{text:'重要无形民俗文化财 342 件，其中 339 条来自文化厅数据库，另 3 件依文化厅审议名单与地方指定资料补入。'}),
        el('p',{},['选定保存技术按',ext('https://www.bunka.go.jp/tokei_hakusho_shuppan/shuppanbutsu/bunkazai_pamphlet/pdf/94352401_01.pdf#page=4','文化厅令和 8 年版手册'),'与',ext('https://www.bunka.go.jp/koho_hodo_oshirase/hodohappyo/pdf/94409501_02.pdf','当年答申'),'逐名对照。',ext('https://www.bunka.go.jp/seisaku/bunkazai/shokai/shitei.html','文化厅统计表'),'公布总数 89 件，未逐项列名。组纽编绳、装裱织物纹样设计两项据答申与年度颁证记录列入，未见单项公告。']),
        el('p',{},[link(index+'?scope=supplement','另载记录'),'保留仅见于数据库或手册、未能核实当期状态的项目。手册页码按印刷页标记。'])
      ]);
      page.append(introNode,scopeNote);
    }else page.append(introNode);
    const results=el('div');
    const entries=rows.map(r=>[r,normalizeNational(nationalText(key,r))]);
    const size=24;
    function render(number){
      const q=search.value.trim(),terms=q.split(/\s+/).map(normalizeNational);
      const subset=r=>({
        textile:r.textile,world:r.world,main:jp?['302','303','322','323'].includes(r.group):!r.other,
        record:['312','313'].includes(r.group),special:jp?isSelectedTechnique(r):r.other,supplement:r.supplement,
        parent:!r.parent&&!r.other
      })[scope.value];
      const found=entries.filter(([r,text])=>(!group.value||r.group===group.value&&(!r.supplement||scope.value==='supplement'))&&(!area.value||r.area===area.value)
        &&(!scope.value||subset(r))&&terms.every(t=>text.includes(t)));
      const total=Math.ceil(found.length/size),current=Math.max(1,Math.min(total,Number.parseInt(number,10)||1));
      const href=n=>{
        const opts=new URLSearchParams();
        for(const [k,v] of Object.entries({q,group:group.value,area:area.value,scope:scope.value||(!jp?'all':''),page:n>1?n:''}))if(v)opts.set(k,v);
        return index+(opts.size?'?'+opts:'');
      };
      const next=href(current);
      if(next!==location.hash&&!(location.hash===index&&next===index+'?scope=main'))history.replaceState(history.state,'',next);
      results.replaceChildren(el('div',{class:'national-total',role:'status',text:found.length+' 条记录'}));
      const list=el('ol',{class:'national-list'});
      for(const [r] of found.slice((current-1)*size,current*size)){
        const details=[r.zh,r.type||r.kind,areaName(r)].filter(t=>t&&t!==r.name&&t!==groupName(r)).join('　');
        const label=el('span',{},[el('strong',{lang:info.lang,text:r.name})]);
        if(details)label.append(el('small',{text:details}));
        list.append(el('li',{},[el('a',{href:nationalHref(key,r.id)},[
          el('span',{class:'national-group',text:r.supplement||groupName(r)}),label,el('code',{text:r.page?(r.date?'手册':'答申')+' p.'+r.page:r.source?r.code:jp?r.id:r.code})
        ])]));
      }
      results.append(list);
      if(total>1)results.append(pageNavigation(el,current,total,href,{label:info.country+'名录分页'}));
      if(!found.length)results.append(link(index,'清除筛选'));
    }
    search.oninput=()=>render(1);
    for(const field of [scope,group,area])field.onchange=()=>{
      if(jp&&field===scope&&['special','supplement'].includes(scope.value))group.value='';
      if(jp&&field===group&&['special','supplement'].includes(scope.value))scope.value='';
      if(!jp&&field===group&&['纹章','其他登记'].includes(group.value))scope.value='special';
      else if(!jp&&field===group&&group.value&&scope.value==='special')scope.value='main';
      render(1);
    };
    form.onsubmit=e=>{e.preventDefault();render(1);};
    page.append(form,results);
    render(params.get('page'));
  }
  view.replaceChildren(page);
  if(row)mountRelationEntry(page,nationalHref(key,row.id));
  window.scrollTo({top:0,behavior:'instant'});
}
