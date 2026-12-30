import {nations,nationalHref,loadNational} from './national.js';
import {directoryByCountry,festivalCatalogs,renderFestivalCatalog} from './festival-catalogs.js';
import {languageRun} from '../catalog-type.js';
import {continents,countryContinent} from './continents.js';
import {thesaurusDomains,conceptTopics} from './thesaurus-domains.js';
import {catalogSearch} from './catalog-search.js';
import {breadcrumb} from '../breadcrumb.js';
import {techniques} from '../technique-catalog.js';
import {directoryClothing} from '../stamps/catalog.js';
import {applyStampPictures} from '../stamps/pictures.js';
import {stampKeywords,stampLinksFor,formatStampTerms} from '../stamps/heritage.js';
import {mountPhotoGallery} from './photo-gallery.js';
import {loadHeritageCatalog} from './catalog-loader.js';
import {mountRelationEntry} from '../relation-entry.js';
import {SDGS,SDG_INDEX,SDG_SOURCE,sdgNumber,sdgEntries,sdgTile} from './sdg.js';
import {CHINA_INDEX,CHINA_CATALOG_TITLE,renderChinaHeritage} from './china-pages.js';
import {pageNavigation} from './page-navigation.js';
import {CALENDAR_ENTRIES,calendarEntryHref} from '../calendar-data.js';

const root = '#/research/techniques';
const unescoHref = root + '/catalog/unesco';
const thesaurusHref = root + '/catalog/thesaurus';
const unescoTitle = '联合国教科文组织非物质文化遗产名录';
const pageSize = 24;
const englishLists = {
  RL:'Representative List of the Intangible Cultural Heritage of Humanity',
  USL:'List of Intangible Cultural Heritage in Need of Urgent Safeguarding',
  BSP:'Register of Good Safeguarding Practices',
  GSP:'Register of Good Safeguarding Practices'
};
const listNames = {
  RL:'人类非物质文化遗产代表作名录',
  USL:'急需保护的非物质文化遗产名录',
  GSP:'优秀保护实践名册',
  BSP:'优秀保护实践名册',
  'Representative List of the Intangible Cultural Heritage of Humanity':'人类非物质文化遗产代表作名录',
  'List of Intangible Cultural Heritage in Need of Urgent Safeguarding':'急需保护的非物质文化遗产名录',
  'Register of Good Safeguarding Practices':'优秀保护实践名册'
};
const conceptGroups = {
  domain:'非遗领域',
  main:'非遗词表',
  unesco:'UNESCO 通用叙词表',
  nature:'自然相关概念',
  sdg:'可持续发展目标',
  threat:'生存威胁',
  biome:'生物群系'
};
const conceptRole = {primary:'主要概念',secondary:'次要概念'};
const listName = value => listNames[value] || value;
const itemHref = (type,id) => root + '/' + type + '/' + encodeURIComponent(id);
const labelOf = row => row.labelZh || row.label;
const titleOf = row => row.titleZh || row.title;
function urlWith(params, updates) {
  const next = new URLSearchParams(params);
  for (const [key,value] of Object.entries(updates)) {
    if (value) next.set(key,String(value)); else next.delete(key);
  }
  return unescoHref + (next.size ? '?' + next.toString() : '');
}
function pageNumber(value, total) {
  const requested = Number(value);
  return Number.isSafeInteger(requested) ? Math.min(total,Math.max(1,requested)) : 1;
}

export async function renderHeritage({view,el,api,setNavCurrent,params,pathPart,isStale,token}) {
  setNavCurrent('research');
  const inventory=festivalCatalogs.find(c=>c.href==='#'+pathPart);
  if(inventory)return renderFestivalCatalog({view,el,params},inventory);
  const sub=/^\/research\/techniques\/catalog\/japan\/(\d{3})$/.exec(pathPart);
  if(sub){
    const {renderNational}=await import('./national-pages.js');
    if(!isStale(token))return renderNational({key:'japan',directory:sub[1],view,el,params,isStale,token});
    return;
  }
  const match=/^\/research\/techniques\/(?:catalog\/(japan|belarus)|(japan|belarus)\/([^/]+))$/.exec(pathPart);
  if(match){
    const {renderNational}=await import('./national-pages.js');
    if(!isStale(token))return renderNational({key:match[1]||match[2],id:match[3],view,el,params,isStale,token});
    return;
  }
  if(pathPart.startsWith('/research/techniques/china/')||pathPart==='/research/techniques/catalog/china'){
    return renderChinaHeritage({view,el,params,pathPart,isStale,token});
  }
  const catalog = await loadHeritageCatalog();
  if (isStale(token)) return;
  const {entries,countries,concepts} = catalog;
  const countryById = new Map(countries.map(c=>[c.id,c]));
  const conceptById = new Map(concepts.map(c=>[c.id,c]));
  // Stable across the index and entries, regardless of the order of an entry's tags.
  const swatches=new Map();
  let offset=0;
  for(const type of Object.keys(conceptGroups)){
    if(type==='sdg')continue;
    const group=concepts.filter(term=>term.type===type);
    for(const term of group)swatches.set(term.id,1+(offset++ * 5)%SDGS.length);
  }
  const kind = pathPart.split('/')[3];
  let id;
  try { id = decodeURIComponent(pathPart.split('/')[4] || ''); } catch { id = ''; }
  const page = el('article',{class:'research-page ich-page'});
  const link = (href,text) => el('a',{href,text});
  const ext = (url,text) => {
    try { if (/^https?:$/.test(new URL(url).protocol)) return el('a',{href:url,text,target:'_blank',rel:'noopener noreferrer'}); }
    catch { /* Sources with missing URLs remain readable as labels. */ }
    return el('span',{text});
  };
  const list = (items,className='') => el('ul',{class:className},items.map(item=>el('li',{},[item])));
  const star = () => el('sup',{class:'ich-translated',title:'本站中文译文','aria-label':'本站中文译文',text:'*'});
  const bilingualLink = (href,zh,en,official=false) => {
    const anchor=el('a',{href},[zh || en]);
    if(zh && zh!==en && !official)anchor.append(star());
    return anchor;
  };
  const heading = (text,officialTitle,officialZh=false) => {
    page.prepend(breadcrumb(el,...pathParts,text));
    const h=el('h1',{class:'page-title',text});
    if(officialTitle && text!==officialTitle && !officialZh)h.append(star());
    page.append(h);
    if(officialTitle && text!==officialTitle)page.append(el('p',{class:'ich-original',lang:'en',text:officialTitle}));
    document.title=text+' · W&W Wiki';
  };
  const isCatalog=kind==='catalog'&&id==='unesco'||!kind&&['q','continent','country','conceptGroup','concept','year','page','list'].some(key=>params.has(key));
  const pathParts=[['研究资料','#/research']];
  if(kind||isCatalog)pathParts.push(['技艺与目录',root]);
  const isSdg=kind==='sdg'||kind==='concept'&&sdgNumber(conceptById.get(id));
  const inThesaurus=kind==='concept'||isSdg||kind==='catalog'&&id==='sdgs';
  if(inThesaurus||kind==='catalog'&&id==='thesaurus'||kind&&kind!=='catalog')pathParts.push([unescoTitle,unescoHref]);
  if(inThesaurus)pathParts.push(['叙词表',thesaurusHref]);
  if(isSdg)pathParts.push(['可持续发展目标',SDG_INDEX]);
  const entityLinks = (ids,byId,type) => ids.map(key=>byId.get(key)).filter(Boolean).map(row=>bilingualLink(itemHref(type,row.id),row.labelZh,row.label,row.labelZhOfficial));
  const field = (dl,name,value) => {
    if (!value || Array.isArray(value) && !value.length) return;
    dl.append(typeof name==='string'?el('dt',{text:name}):el('dt',{},[name]),el('dd',{},Array.isArray(value)?value:[value]));
  };
  const sourceNote = () => {
    const note = el('p',{class:'ich-source-note'});
    if (catalog.source) note.append(ext(catalog.source,'UNESCO 非遗名录 · Costume 筛选结果'));
    if (catalog.graphSource) note.append('　',ext(catalog.graphSource,'UNESCO 关联数据'));
    if (catalog.retrieved) note.append('　采集日期 '+catalog.retrieved);
    return note;
  };
  function rowList(rows) {
    return el('ol',{class:'ich-results'},rows.map(entry=>{
      const countriesText = entry.countryIds.map(key=>countryById.get(key)).filter(Boolean).map(labelOf).join('、');
      return el('li',{},[
        el('div',{class:'ich-year',text:entry.year || '—'}),
        el('div',{},[el('h3',{},[bilingualLink(itemHref('element',entry.id),entry.titleZh,entry.title,entry.titleZhOfficial)]),entry.titleZh && entry.title!==entry.titleZh ? el('p',{class:'ich-list-original',lang:'en',text:entry.title}):null,el('p',{text:[countriesText,listName(entry.list)].filter(Boolean).join(' · ')})])
      ]);
    }));
  }
  function paginate(rows,baseHref) {
    const total = Math.max(1,Math.ceil(rows.length/pageSize));
    const n = pageNumber(params.get('page'),total);
    page.append(el('p',{class:'ich-count',role:'status',text:rows.length ? '共 '+rows.length+' 项 · 显示 '+((n-1)*pageSize+1)+'–'+Math.min(n*pageSize,rows.length)+' 项' : '没有符合条件的项目。'}));
    if (!rows.length) return;
    page.append(rowList(rows.slice((n-1)*pageSize,n*pageSize)));
    if (total===1) return;
    const to = number => {
      if (baseHref===unescoHref) return urlWith(params,{page:number===1?'':number});
      return baseHref+(number===1?'':'?page='+number);
    };
    page.append(pageNavigation(el,n,total,to,{label:'项目列表分页'}));
  }
  const chronological = rows => [...rows].sort((a,b)=>Number(b.year)-Number(a.year)||a.id.localeCompare(b.id));
  const matched = (ids,byId) => ids.map(key=>byId.get(key)).filter(Boolean).flatMap(row=>[labelOf(row),row.label]);
  function directory() {
    const title='技艺与目录';
    page.prepend(breadcrumb(el,...pathParts,title));
    document.title=title+' · W&W Wiki';
    page.setAttribute('aria-label',title);
    const card = (href,title,description) => el('a',{href,class:'ich-directory-card'},[
      el('h2',{text:title}),el('p',{text:description})
    ]);
    const windows=rows=>el('div',{class:'ich-craft-windows'},[
      ...rows.map(row=>el('a',{href:row.href,class:'ich-craft-window'},[
        el('span',{class:'ich-craft-aperture'},[
          el('img',{src:row.cover,alt:'',width:256,height:256})
        ]),
        el('span',{text:row.title})
      ]))
    ]);
    page.append(el('h2',{text:'技艺'}),windows(techniques.filter(row=>!row.parent)),
      el('section',{'data-ai-section':'techniques:clothing'},[
        el('h2',{text:'服饰类别'}),windows(directoryClothing)
      ]),el('h2',{text:'目录'}),el('div',{class:'ich-directory-cards'},[
      card(CHINA_INDEX,'中国 · '+CHINA_CATALOG_TITLE,'国家级名录中的服饰与纺织染绣相关子项，按地域、年份和类别查阅。'),
      card(nationalHref('japan'),nations.japan.title,'日本文化厅名录中的服饰、染织与相关保存技术。'),
      card(nationalHref('belarus'),nations.belarus.title,'白俄罗斯国家历史文化遗产库中的服饰、纺织与鞋履制作。'),
      card(unescoHref,unescoTitle,`收录 ${entries.length} 项服饰相关项目，可按国家、年份和主题查阅。`)
    ]),directoryByCountry(el));
  }
  function unesco(){
    heading(unescoTitle);
    page.append(el('p',{class:'ich-intro',text:'按 UNESCO 的 Costume（服饰）词表检索。可按国家、年份和主题交叉筛选，查看项目档案及其关联词条。'}));
    page.append(el('nav',{'aria-label':'名录索引'},[link(thesaurusHref,'叙词表')]));
    const form = el('form',{class:'ich-filter',role:'search','aria-label':'筛选非遗项目'});
    const query = el('input',{type:'search',name:'q',value:params.get('q')||'',placeholder:'项目名称、关键词或 UNESCO 编号'});
    form.append(el('label',{},['查找项目',query]));
    const option=([value,text])=>el('option',{value,text});
    const optionList=entities=>[...entities].sort((a,b)=>labelOf(a).localeCompare(labelOf(b),'zh-CN')).map(row=>[row.id,labelOf(row)]);
    function select(name,label,options){
      const control=el('select',{name},[option(['','全部']),...options.map(option)]);
      control.value=params.get(name)||'';
      form.append(el('label',{class:'ich-filter-'+name},[label,control]));
      return control;
    }
    function cascade(parentName,parentLabel,childName,childLabel,groups,entities,membership){
      const byGroup=new Map();
      for(const entity of entities){
        for(const id of membership(entity)){
          if(!byGroup.has(id))byGroup.set(id,[]);
          byGroup.get(id).push(entity);
        }
      }
      const selectedChild=entities.find(row=>row.id===params.get(childName));
      const parent=select(parentName,parentLabel,groups.filter(([id])=>byGroup.has(id)));
      if(!params.has(parentName)&&selectedChild)parent.value=membership(selectedChild)[0]||'';
      const child=select(childName,childLabel,[]);
      function fill(selectedId=''){
        child.replaceChildren(option(['','全部']),...optionList(byGroup.get(parent.value)||[]).map(option));
        child.disabled=!parent.value;
        child.value=selectedId;
      }
      fill(selectedChild?.id);
      parent.addEventListener('change',()=>fill());
      const selectedParent=params.get(parentName);
      return selectedParent ? new Set((byGroup.get(selectedParent)||[]).map(row=>row.id)) : null;
    }
    const countryScope=cascade('continent','洲','country','国家',continents.map(g=>[g.id,g.label]),countries,row=>[countryContinent(row)]);
    const topics=Object.entries(conceptGroups).flatMap(([id,label])=>id==='unesco'
      ? [...thesaurusDomains.map(group=>[group.id,'叙词表 · '+group.label]),['unesco-unsorted','叙词表 · 其他概念']]
      : [[id,label]]);
    const conceptScope=cascade('conceptGroup','主题','concept','关联概念',topics,concepts,conceptTopics);
    select('year','列入年份',[...new Set(entries.map(row=>row.year).filter(Boolean))].sort((a,b)=>b-a).map(year=>[year,year]));
    form.append(el('button',{type:'submit',class:'btn',text:'筛选'}));
    if (['q','continent','country','conceptGroup','concept','year'].some(key=>params.get(key))) form.append(link(unescoHref,'清除筛选'));
    form.onsubmit=event=>{
      event.preventDefault();
      const selections=Object.fromEntries(new FormData(form));
      selections.q=selections.q.trim();
      location.hash=urlWith(new URLSearchParams(),selections);
    };
    page.append(catalogSearch(form,query,el));
    const filteredEntities=[];
    for(const [type,byId] of [['country',countryById],['concept',conceptById]]){
      const entity=byId.get(params.get(type));
      if(entity)filteredEntities.push(link(itemHref(type,entity.id),'查看「'+labelOf(entity)+'」词条 →'));
    }
    if(filteredEntities.length)page.append(el('nav',{class:'ich-crumbs','aria-label':'当前筛选词条'},filteredEntities));
    const q=(params.get('q')||'').trim().toLocaleLowerCase();
    const rows = entries.filter(row=>{
      if(countryScope&&!row.countryIds.some(id=>countryScope.has(id)))return false;
      if(conceptScope&&!row.conceptIds.some(id=>conceptScope.has(id)))return false;
      if(params.get('country')&&!row.countryIds.includes(params.get('country')))return false;
      if(params.get('concept')&&!row.conceptIds.includes(params.get('concept')))return false;
      if(params.get('year')&&String(row.year)!==params.get('year'))return false;
      if(!q)return true;
      const values=[row.id,row.title,row.titleZh,row.summaryZh,row.summary,...stampKeywords(row.id),...matched(row.countryIds,countryById),...matched(row.conceptIds,conceptById)];
      return values.filter(Boolean).join(' ').toLocaleLowerCase().includes(q);
    });
    paginate(chronological(rows),unescoHref);
    page.append(sourceNote());
  }
  let gallery;
  function element(entry) {
    heading(titleOf(entry),entry.title,entry.titleZhOfficial);
    const facts=el('dl',{class:'ich-facts'});
    field(facts,'项目编号',entry.id);
    const festivals=CALENDAR_ENTRIES.filter(row=>row.nodeRefs.includes(root+'/element/'+entry.id));
    field(facts,'世界日历',festivals.flatMap((row,i)=>[
      ...(i?['、']:[]),link(calendarEntryHref(row.id)+'?year=2027',row.title)
    ]));
    field(facts,'列入年份',entry.year&&String(entry.year));
    const listTitle = englishLists[entry.list] || entry.list;
    if(entry.list)field(facts,'名录',[el('span',{text:listName(entry.list)}), listTitle!==listName(entry.list) ? el('span',{class:'ich-fact-original',lang:'en',text:listTitle}) : null]);
    field(facts,'国家',entityLinks(entry.countryIds,countryById,'country'));
    for(const key of Object.keys(nations)){
      if(!entry.countryIds?.includes(nations[key].unesco))continue;
      loadNational(key).then(rows=>{
        if(isStale(token))return;
        const related=rows.filter(row=>row.world===entry.id);
        if(related.length)field(facts,nations[key].country+'名录',related.map(row=>link(nationalHref(key,row.id),row.name+'（'+(row.slug?row.code:row.id)+'）')));
      }).catch(()=>{});
    }
    page.append(facts);
    gallery=el('figure',{class:'ap-detail-media has-thumbnails ich-photo-gallery','aria-label':'项目照片'});
    page.prepend(gallery);
    if(entry.summaryZh || entry.summary)page.append(el('h2',{text:'项目介绍'}));
    if(entry.summaryZh)page.append(el('p',{class:'ich-summary',lang:'zh-CN'},[entry.summaryZh,entry.summaryZhOfficial ? null : star()]));
    if(entry.summary && entry.summary!==entry.summaryZh)page.append(el('p',{class:'ich-summary ich-original-summary',lang:'en',text:entry.summary}));
    for(const passage of entry.nominationPassages || []){
      const paragraph=el('p',{class:'ich-summary ich-nomination-passage',lang:passage.lang,dir:'auto'});
      paragraph.innerHTML=languageRun(passage.text,passage.lang);
      if(passage.siteTranslation)paragraph.append(star());
      page.append(paragraph);
    }
    const match=stampLinksFor(entry.id);
    if(match){
      const {project,garments,plates}=match;
      const cards=plates.map(s=>el('a',{href:s.href},[
        el('img',{src:s.cover,loading:'lazy',alt:''}),
        el('strong',{text:s.title}),el('small',{text:project.seriesIds?
          [s.group.country,s.date.slice(0,4)].filter(Boolean).join(' · '):s.date.slice(0,4)})
      ]));
      if(plates.length&&api)void api('/api/section-edits').then(rows=>{
        if(isStale(token)||!Array.isArray(rows))return;
        applyStampPictures(rows);
        plates.forEach((s,i)=>cards[i].querySelector('img').src=s.cover);
      }).catch(()=>{}); // The published scans remain available offline.
      const links=garments.map(row=>el('a',{class:'ap-bookmark-tag',href:row.href,text:row.title}));
      page.append(el('link',{rel:'stylesheet',href:'/library/stamps/pages.css'}));
      page.append(el('section',{'data-ai-section':'ich-'+entry.id+':stamp-links'},[
        el('h2',{text:project.heading||(project.context?'延伸对照':'相关服饰与邮票')}),
        project.note?el('p',{class:'ich-summary',text:project.note}):null,
        links.length?el('div',{class:'mp-asset-links'},links):null,
        cards.length?el('div',{class:'stamp-album'},[el('div',{class:project.seriesIds?'stamp-grid stamp-chronology':'stamp-grid'},cards)]):null
      ]));
      formatStampTerms(page.lastElementChild);
    }
    const groups=new Map();
    for(const id of entry.conceptIds){
      const term=conceptById.get(id);
      if(!term)continue;
      const key=term.type || 'other';
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(term);
    }
    if(groups.size){
      page.append(el('h2',{text:'关联概念'}));
      const terms=el('dl',{class:'ich-concepts'});
      for(const key of [...new Set([...Object.keys(conceptGroups),...groups.keys()])]){
        if(!groups.has(key))continue;
        const tags=groups.get(key).map(term=>{
          const role=conceptRole[entry.conceptRoles?.[term.id]];
          if(key==='sdg')return sdgTile(el,sdgNumber(term),{role});
          const a=bilingualLink(itemHref('concept',term.id),term.labelZh,term.label,term.labelZhOfficial);
          a.className='ap-bookmark-tag';
          if(swatches.has(term.id))a.dataset.swatch=swatches.get(term.id);
          if(role)a.setAttribute('aria-label',labelOf(term)+'，'+role);
          a.title=[term.label,role].filter(Boolean).join(' · ');
          return a;
        });
        field(terms,key==='sdg'?link(SDG_INDEX,conceptGroups.sdg):conceptGroups[key] || '其他概念',list(tags,key==='sdg'?'ich-sdg-links':'ich-tags mp-asset-links'));
      }
      page.append(terms);
    }
    const sources=[];
    if(entry.url)sources.push(ext(entry.url,'UNESCO 项目档案 · '+entry.title));
    if(entry.titleZhSource)sources.push(ext(entry.titleZhSource,'中文项目名 · 中国非物质文化遗产网'));
    if(entry.decisions?.length){
      for(const decision of entry.decisions)sources.push(ext(decision.url,'委员会决定 · '+decision.title));
    }else if(entry.decisionUrl)sources.push(ext(entry.decisionUrl,'委员会决定'));
    for(const doc of entry.documents||[]){
      if(!doc.url)continue;
      const passages=(entry.nominationPassages||[]).filter(p=>p.source===doc.url);
      const pages=[...new Set(passages.map(p=>p.page).filter(Boolean))];
      if(pages.length){
        for(const n of pages)sources.push(ext(doc.url+'#page='+n,(doc.title||doc.url)+' · 第 '+n+' 页'));
      }else sources.push(ext(doc.url,doc.title||doc.url));
    }
    if(sources.length)page.append(el('h2',{text:'原始档案与文献'}),list(sources,'ich-sources'));
  }
  function relatedEntities(records,type) {
    const relatedType=type==='country'?'concept':'country';
    const index=relatedType==='concept'?conceptById:countryById;
    const counts=new Map();
    for(const entry of records){
      for(const key of new Set(relatedType==='concept'?entry.conceptIds:entry.countryIds)){
        const row=index.get(key);
        if(!row)continue;
        if(relatedType==='concept' && (row.type!=='main' || row.id==='vocabulary_ich_21' || /^costumes?$/i.test(row.label)))continue;
        counts.set(key,(counts.get(key)||0)+1);
      }
    }
    const ranked=[...counts].sort(([a,ac],[b,bc])=>bc-ac || labelOf(index.get(a)).localeCompare(labelOf(index.get(b)),'zh-CN'));
    if(!ranked.length)return;
    const heading=relatedType==='country'?'关联项目涉及的国家':'关联项目的非遗词表概念';
    page.append(el('h2',{text:heading}));
    const render=([id,n])=>{
      const row=index.get(id);
      return el('span',{},[bilingualLink(itemHref(relatedType,id),row.labelZh,row.label,row.labelZhOfficial),el('small',{text:n+' 项'})]);
    };
    page.append(list(ranked.slice(0,8).map(render),'ich-tags ich-crosslinks'));
    if(ranked.length>8)page.append(el('details',{class:'ich-more'},[
      el('summary',{text:'展开其余 '+(ranked.length-8)+' 个'+(relatedType==='country'?'国家':'概念')}),
      list(ranked.slice(8).map(render),'ich-tags ich-crosslinks')
    ]));
  }
  function entity(row,type) {
    if(type==='concept'&&sdgNumber(row)){sdgGoal(sdgNumber(row));return;}
    const typeName=type==='country'?'国家':conceptGroups[row.type] || '关联概念';
    heading(labelOf(row),row.label,row.labelZhOfficial);
    const records=entries.filter(entry=>(type==='country'?entry.countryIds:entry.conceptIds).includes(row.id));
    const facts=el('dl',{class:'ich-facts'});
    field(facts,'词条类型',typeName);
    field(facts,'UNESCO 标识',row.id);
    if(row.url)field(facts,'来源',ext(row.url,'UNESCO　'+row.label));
    page.append(facts);
    relatedEntities(records,type);
    page.append(el('h2',{text:'关联非遗项目'}));
    paginate(chronological(records),itemHref(type,row.id));
  }
  function thesaurus(){
    heading('叙词表');
    page.append(paletteLink('unesco','目标色卡'));
    const termLink=term=>{
      const anchor=el('a',{href:itemHref('concept',term.id),class:'ich-thesaurus-term','data-swatch':swatches.get(term.id)});
      anchor.append(el('span',{class:'ich-thesaurus-en',lang:'en',text:term.label}));
      if(term.labelZh&&term.labelZh!==term.label)anchor.append(
        el('span',{class:'ich-thesaurus-sep','aria-hidden':'true',text:'/'}),
        el('span',{class:'ich-thesaurus-zh',lang:'zh-CN',text:term.labelZh})
      );
      return anchor;
    };
    for(const [type,label] of Object.entries(conceptGroups)){
      if(type==='sdg'){
        // 可持续发展目标与其他分组一样是可展开的一组，展开后是 17 个目标小方卡。
        page.append(el('details',{class:'ich-more ich-thesaurus-group','data-group':'sdg'},[
          el('summary',{text:label+' · '+SDGS.length+' 个目标'}),
          el('nav',{class:'ich-thesaurus-sdg-grid','aria-label':'17个可持续发展目标'},SDGS.map(goal=>
            sdgTile(el,goal.number,{count:sdgEntries(entries,concepts,goal.number).length})
          )),
          el('p',{class:'ich-thesaurus-sdg-link'},[link(SDG_INDEX,'查看可持续发展目标索引 →')])
        ]));
        continue;
      }
      const terms=concepts.filter(term=>term.type===type).sort((a,b)=>labelOf(a).localeCompare(labelOf(b),'zh-CN'));
      if(!terms.length)continue;
      const cards=type==='domain'||type==='biome';
      const attrs={class:'ich-more ich-thesaurus-group','data-group':type};
      if(cards)attrs.open='';
      page.append(el('details',attrs,[
        el('summary',{text:label+' · '+terms.length+' 个概念'}),
        cards
          ? el('ul',{class:'ich-thesaurus-cards'},terms.map(term=>el('li',{},[termLink(term)])))
          : list(terms.map(termLink),'ich-tags ich-thesaurus-tags')
      ]));
    }
    page.append(sourceNote());
  }
  function sdgSource(){
    return el('footer',{class:'sdg-source-note'},[
      ext(SDG_SOURCE,'图标来源：联合国可持续发展目标官方素材'),
      el('p',{},[ext('https://www.un.org/sustainabledevelopment/','联合国可持续发展目标')]),
      el('p',{text:'本页内容未经联合国批准，不代表联合国、其官员或会员国的观点。'})
    ]);
  }
  function paletteLink(id,text){
    return el('a',{href:'#/assets?type=colors&paint='+id,class:'ich-color-link'},[el('i',{'aria-hidden':'true'}),text]);
  }
  function sdgIndex(){
    heading('可持续发展目标');
    page.append(paletteLink('unesco','17 色色卡'));
    page.append(el('p',{class:'ich-intro',text:'从17个目标查看本站收录的服饰相关非遗项目。关联依据来自 UNESCO 项目档案。'}));
    page.append(el('nav',{class:'sdg-index-grid','aria-label':'17个可持续发展目标'},SDGS.map(goal=>
      sdgTile(el,goal.number,{count:sdgEntries(entries,concepts,goal.number).length})
    )),sdgSource());
  }
  function sdgGoal(number){
    const goal=SDGS[number-1];
    heading('目标'+number+'：'+goal.name);
    const h1=page.querySelector('h1');
    page.append(el('header',{class:'sdg-goal-heading'},[el('img',{src:goal.icon,alt:'目标'+number+'：'+goal.name,width:1500,height:1500}),h1]));
    page.append(el('p',{class:'ich-intro',text:'以下为本站服饰相关非遗名录中，与该目标有关联的项目。'}));
    paginate(chronological(sdgEntries(entries,concepts,number)),itemHref('sdg',number));
    page.append(sdgSource());
  }
  const selected = kind==='element' ? entries.find(row=>row.id===id) : kind==='country' ? countryById.get(id) : kind==='concept' ? conceptById.get(id) : null;
  if(kind==='catalog'&&id==='thesaurus')thesaurus();
  else if(kind==='catalog'&&id==='sdgs')sdgIndex();
  else if(kind==='sdg'&&/^\d+$/.test(id)&&SDGS[Number(id)-1])sdgGoal(Number(id));
  else if (isCatalog) unesco();
  else if (!kind) directory();
  else if(selected && kind==='element')element(selected);
  else if(selected)entity(selected,kind);
  else {heading('未找到非遗词条');page.append(link(root,'浏览技艺与目录'));}
  view.replaceChildren(page);
  if(selected)mountRelationEntry(page,itemHref(kind,selected.id));
  window.scrollTo({top:0,behavior:'instant'});
  if(gallery)void mountPhotoGallery(gallery,selected,el,params.get('photo'));
}
