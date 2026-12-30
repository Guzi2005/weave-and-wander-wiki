import {catalogMap,regionTotals} from './inventory-map.js';
import {projectPlaces} from '../localities.js';
import {joinBookmarks} from '../bookmark-tags.js';
import {culturalGroups} from '../cultural-groups.js';
import {breadcrumb} from '../breadcrumb.js';
import {pageNavigation} from './page-navigation.js';
import {loadChinaCatalog} from './china-catalog-loader.js';
import {mountRelationEntry} from '../relation-entry.js';

import {createArticleToc} from '../article-toc.js';
import {mountPhotoGallery} from './photo-gallery.js';
import {note} from './project-citations.js';
import projectImages from './project-images.json' with {type:'json'};
import {refreshFootnotes} from '../section-sources.js';
export const CHINA_INDEX='#/research/techniques/catalog/china';
export const CHINA_CATALOG_TITLE='国家级非物质文化遗产代表性项目名录';
const introduction=[
  '建立非物质文化遗产代表性项目名录，对保护对象予以确认，以便集中有限资源，对体现中华民族优秀传统文化，具有历史、文学、艺术、科学价值的非物质文化遗产项目进行重点保护，是非物质文化遗产保护的重要基础性工作之一。联合国教科文组织《保护非物质文化遗产公约》（以下简称《公约》）要求“各缔约国应根据自己的国情”拟订非物质文化遗产清单。建立国家级非物质文化遗产名录，是我国履行《公约》缔约国义务的必要举措。《中华人民共和国非物质文化遗产法》明确规定：“国家对非物质文化遗产采取认定、记录、建档等措施予以保存，对体现中华民族优秀传统文化，具有历史、文学、艺术、科学价值的非物质文化遗产采取传承、传播等措施予以保护。”“国务院建立国家级非物质文化遗产代表性项目名录，将体现中华民族优秀传统文化，具有重大历史、文学、艺术、科学价值的非物质文化遗产项目列入名录予以保护。”',
  '国务院先后于2006年、2008年、2011年、2014年和2021公布了五批国家级项目名录（前三批名录名称为“国家级非物质文化遗产名录”，《中华人民共和国非物质文化遗产法》实施后，第四批名录名称改为“国家级非物质文化遗产代表性项目名录”），共计1557个国家级非物质文化遗产代表性项目（以下简称“国家级项目”），按照申报地区或单位进行逐一统计，共计3610个子项。为了对传承于不同区域或不同社区、群体持有的同一项非物质文化遗产项目进行确认和保护，从第二批国家级项目名录开始，设立了扩展项目名录。扩展项目与此前已列入国家级非物质文化遗产名录的同名项目共用一个项目编号，但项目特征、传承状况存在差异，保护单位也不同。',
  '国家级名录将非物质文化遗产分为十大门类，其中五个门类的名称在2008年有所调整，并沿用至今。十大门类分别为：民间文学，传统音乐，传统舞蹈，传统戏剧，曲艺，传统体育、游艺与杂技，传统美术，传统技艺，传统医药，民俗。每个代表性项目都有一个专属的项目编号。编号中的罗马数字代表所属门类，如传统音乐类国家级项目“侗族大歌”的项目编号为“Ⅱ-28”。'
];
const siteHref='#/research/websites/entries/ihchina';
const detailHref=id=>'#/research/techniques/china/'+id;
async function load(){
  const [catalog,provinces]=await Promise.all([loadChinaCatalog(),fetch('/library/research/provinces.json').then(response=>{
    if(!response.ok)throw new Error('中国非遗目录未能加载');
    return response.json();
  })]);
  return [catalog,provinces];
}
function pageNavigationForChina(el,current,total,href){
  return pageNavigation(el,current,total,href,{label:'中国非遗项目分页'});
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
  const title=selected?.title||(parts[3]==='china'?'未找到非遗词条':CHINA_CATALOG_TITLE);
  page.append(breadcrumb(el,...trail,...(parts[3]==='china'?[[CHINA_CATALOG_TITLE,CHINA_INDEX]]:[]),title),el('h1',{class:'page-title',text:title}));
  document.title=title+' · W&W Wiki';
  const community=row=>culturalGroups.find(g=>g.project===row.id);
  function tags(row,listed=false){
    const places=projectPlaces(row.id).filter(p=>!listed||!row.area.includes(p.name));
    const links=places.map(place=>el('a',{class:'ap-bookmark-tag',href:'#/region/'+place.id,text:place.name}));
    // The protection unit has its own address, distinct from the declaring area.
    const address=places.length===2&&places[1].parent===places[0].id&&
      row.protectionUnit?.includes(places[0].name+places[1].name);
    const group=el('div',{class:'mp-asset-links'},[
      ...culturalGroups.filter(g=>g.project===row.id).map(g=>el('span',{class:'ap-bookmark-chain','data-title-path':''},[el('span',{class:'ap-bookmark-tag',text:'族群'}),el('a',{class:'ap-bookmark-tag',href:g.href,text:g.name})])),
      ...[...new Set([...row.ethnicIds,...row.regionIds])].filter(id=>!listed||id.startsWith('ethnic-')||
        (!row.area.includes(catalog.tagNames[id])&&!places.some(p=>p.id===id))).map(id=>{
        const ethnic=id.startsWith('ethnic-');
        return el('a',{class:'ap-bookmark-tag'+(ethnic?' ap-community-tag':''),href:(ethnic?'#/ethnic/':'#/region/')+id,text:catalog.tagNames[id]});
      })
    ]);
    if(address){
      group.append(el('span',{role:'group','aria-label':'保护单位所在地'},[el('span',{class:'ap-bookmark-chain'},links)]));
    }else group.prepend(...links);
    return group;
  }
  function projectRow(row){
    // Preserve the original declaration, even where today's administrative hierarchy differs.
    const area=el('span',{class:'ich-declared'});
    const names=[...row.regionIds.map(id=>({id,name:catalog.tagNames[id]})),...projectPlaces(row.id)]
      .filter(p=>p.name).sort((a,b)=>b.name.length-a.name.length);
    let rest=row.area;
    while(rest){
      const place=names.find(p=>rest.startsWith(p.name));
      if(!place){area.append(rest);break;}
      area.append(link('#/region/'+place.id,place.name));
      rest=rest.slice(place.name.length);
    }
    const meta=el('p',{text:[row.projectCode,row.category].filter(Boolean).join(' · ')});
    if(row.area)meta.append(' · ',area);
    const body=el('div',{class:'ich-project-info'},[el('h3',{},[link(detailHref(row.id),row.title)]),meta]);
    const related=tags(row,true);
    if(related.childElementCount)body.append(related);
    const li=el('li',{},[el('div',{class:'ich-year',text:row.year?String(row.year):'—'}),body]);
    const cover=projectImages[row.id];
    if(cover)li.append(el('a',{href:detailHref(row.id),'aria-label':row.title,tabindex:'-1'},[
      el('img',{class:'ich-project-thumb',src:cover.src,alt:'',loading:'lazy'})
    ]));
    return li;
  }
  let gallery;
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
    page.append(tags(row),facts);
    const aside=el('template',{'data-source-site':''});
    aside.content.append(el('div',{class:'rm-toc-site'},[
      el('small',{text:'国家级非遗名录'}),
      el('strong',{},[link(siteHref,'中国非物质文化遗产网')]),
      el('a',{class:'rm-site-original',href:row.url,text:'查看原文',target:'_blank',rel:'noopener noreferrer'})
    ]));
    page.append(aside);
    if(row.id==='14478'){
      const related=el('template',{'data-source-site':''});
      related.content.append(el('div',{class:'rm-toc-site','data-weave-locator':'330281102'}),
        el('div',{class:'rm-toc-site'},[el('small',{text:'关联纹样'}),link('#/asset/WW-PAT-CN-JIANGNAN-YUYAO','余姚土布')]));
      page.append(related);
    }
    const photo=projectImages[row.id];
    if(photo){
      gallery=el('figure',{class:'ap-detail-media ich-photo-gallery','aria-label':'项目图录'});
      const overview=el('div',{class:'ich-overview'});
      facts.replaceWith(overview);
      overview.append(facts,gallery);
    }
    if(row.introduction?.length){
      const section=el('section',{'data-ai-section':'ich-'+row.id+':introduction','data-content-origin':'original'},[el('h2',{text:'项目介绍'})]);
      for(const text of row.introduction)section.append(el('p',{class:'ich-summary',text}));
      section.lastElementChild.insertAdjacentHTML('beforeend',note(row.introduction.at(-1),'中国非物质文化遗产网《'+row.title+'》',row.url,row.area));
      page.append(section);
    }
    if(row.id==='14177'){
      const text='湟中堆绣艺术品的制作主要在塔尔寺周边地区，是湟中汉藏文化融合的艺术精品。';
      const paragraph=el('p',{text});
      paragraph.insertAdjacentHTML('beforeend',note(text,'西宁市湟中区人民政府《湟中堆绣——寺院艺术成商品》',row.ethnicSource));
      page.append(el('blockquote',{class:'rm-source-excerpt'},[paragraph]));
    }else if(row.ethnicSource){
      const tag=page.querySelector('.ap-community-tag,a[href^="#/ethnic/"]');
      if(tag)tag.insertAdjacentHTML('afterend',note(tag.textContent,'民族归属参考',row.ethnicSource));
    }
  }else if(parts[3]!=='china'){
    page.classList.add('ich-china-index');
    const content=el('div',{class:'inventory-results'});
    content.append(el('details',{class:'ich-more'},[el('summary',{text:'名录简介与编号说明'}),
      ...introduction.map(text=>el('p',{class:'ich-summary',text})),external(catalog.source,'中国非物质文化遗产网 · 名录原文 ↗')]));
    const form=el('form',{class:'ich-filter',role:'search','aria-label':'筛选中国服饰相关非遗'});
    const query=el('input',{type:'search',name:'q',value:params.get('q')||'',placeholder:'名称、编号、民族、地区或保护单位'});
    form.append(el('label',{},['查找项目',query]));
    function select(name,label,rows){
      const control=el('select',{name},[el('option',{value:'',text:'全部'}),...rows.map(([value,text])=>el('option',{value,text}))]);
      control.value=params.get(name)||'';
      form.append(el('label',{},[label,control]));
    }
    const ids=new Set(catalog.entries.flatMap(row=>row.provinceIds));
    select('ethnic','民族',Object.entries(catalog.tagNames).filter(([id])=>id.startsWith('ethnic-')).sort(([a],[b])=>a.localeCompare(b)));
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
    content.append(form);
    const q=(params.get('q')||'').trim().toLocaleLowerCase();
    const matches=catalog.entries.filter(row=>{
      if(params.get('ethnic')&&!row.ethnicIds.includes(params.get('ethnic')))return false;
      for(const key of ['group','category','year'])if(params.get(key)&&String(row[key])!==params.get(key))return false;
      return !q||[...projectPlaces(row.id).map(place=>place.name),row.title,row.projectCode,row.area,row.protectionUnit,row.group,community(row)?.name,...(community(row)?.aliases||[]),...[...row.ethnicIds,...row.regionIds].map(id=>catalog.tagNames[id])].join(' ').toLocaleLowerCase().includes(q);
    });
    const active=params.get('province')||'';
    const rows=matches.filter(row=>!active||row.provinceIds.includes(active));
    const atlas=catalogMap(el,{key:'china',title:'申报地区（中国非遗网）',unit:'个子项',
      description:'按当前筛选统计。相同项目编号下的不同申报子项分别计数。',
      select:value=>{form.elements.province.value=value;form.requestSubmit();}});
    atlas.update(regionTotals(matches,row=>row.provinceIds),active);
    page.append(el('div',{class:'inventory-layout'},[content,el('div',{class:'inventory-rail'},[atlas.panel])]));
    const total=Math.max(1,Math.ceil(rows.length/24));
    const requested=Number(params.get('page'))||1;
    const current=Math.max(1,Math.min(total,Number.isInteger(requested)?requested:1));
    content.append(el('p',{class:'ich-count',role:'status',text:'共 '+rows.length+' 个子项 · 第 '+current+' / '+total+' 页'}));
    content.append(el('ol',{class:'ich-results'},rows.slice((current-1)*24,current*24).map(projectRow)));
    if(!rows.length)content.append(el('p',{text:'没有符合条件的项目。'}));
    if(total>1){
      const href=n=>{const search=new URLSearchParams(params);search.set('page',String(n));return CHINA_INDEX+'?'+search;};
      content.append(pageNavigationForChina(el,current,total,href));
    }
  }
  if(parts[3]!=='china')page.append(el('footer',{class:'ich-source-note'},[
    ...(parts[3]==='china'?[]:[el('h2',{text:'采集说明'}),el('p',{text:'从国家级名录中整理服饰与鞋帽、刺绣花边、纺织染整及饰物制作相关项目，保留不同申报地区的独立子项。'})]),
    link(siteHref,'中国非遗网站点档案'), ' · ', external(catalog.source,'中国非物质文化遗产网 · 国家级代表性项目名录'),
    el('p',{text:'核对于 '+catalog.retrieved+'。扫描官方 '+catalog.selection.scanned+' 个子项，按项目名筛选收录 '+catalog.entries.length+' 个子项，涉及 '+new Set(catalog.entries.map(r=>r.projectCode)).size+' 个项目编号。'})
  ]));
  if(selected){
    view.replaceChildren(el('div',{class:'research-article-layout'},[page]));
    if(gallery){
      const cover=projectImages[selected.id];
      const photos=[cover,...(cover.gallery||[])];
      const sources=new Map();
      const captions=photos.map(({caption,credit,site,title,url,date},i)=>{
        const label=el('span',{class:'ich-image-note',text:[caption,credit].filter(Boolean).join('　')});
        label.hidden=i!==0;
        if(!sources.has(url)){
          const fragments=photos.filter(p=>p.url===url).map(p=>p.caption).join('、');
          label.insertAdjacentHTML('beforeend',note(fragments,site+'《'+title+'》',url,[date,'项目配图'].filter(Boolean).join('，')));
          sources.set(url,label.lastElementChild);
        }
        return label;
      });
      await mountPhotoGallery(gallery,selected,el,params.get('photo'),{photos,captions,sources});
      if(isStale(token))return;
    }
    page.append(el('footer',{class:'ich-source-note'},[link(siteHref,'中国非物质文化遗产网'),' · ',external(selected.url,'查看项目原文 ↗')]));
    refreshFootnotes(page);
    const toc=createArticleToc([]);
    toc.mount('ich:'+selected.id,page);
    window.addEventListener('hashchange',()=>toc.cleanup(),{once:true});
  }else view.replaceChildren(page);
  joinBookmarks(page);
  if(selected)mountRelationEntry(page,detailHref(selected.id));
  window.scrollTo({top:0,behavior:'instant'});
}
