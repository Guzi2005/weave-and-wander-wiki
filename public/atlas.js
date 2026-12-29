import {fuPlaces} from './library/fu-places.js';
import {seedIpTags,resolveIpTags} from './library/ip-tags.js';
import {tagRows} from './library/entry-tags.js';
import {expandSelection} from './library/contribution-trees.js';
import {gregRegion} from './library/greg.js';
import {adminByKey} from './library/adm1.js';
import {latgalePlaces} from './library/latgale-places.js';
import {includeMapBooks} from './library/map-sources.js';
import {includePrintBook} from './library/uyghur-print-book.js';
import {localities,locality} from './library/localities.js';
import {chinaDivisions,chinaDivision} from './library/china-prefectures.js';
import {matchTechniques,divisions,withinRegion} from './library/technique-catalog.js';
import {researchEntryHref} from './library/research-routes.js';
import {breadcrumb} from './library/breadcrumb.js';
import {lineIcon} from './library/line-icons.js';
import {countryFlagEmoji,loadWorldDirectory,worldCountryRoute} from './library/world-map.js';
import {mountAtlasMap,loadAtlasWorld} from './library/atlas-map-view.js';
import {mountRegionMap} from './library/region-map.js';
import {mountRelationEntry} from './library/relation-entry.js';
import {activeTopics,INITIAL_TOPICS} from './library/library-management.js';
import {loadKnowledgeBase, tagHref} from './library/knowledge-base.js';
import {withResearchPresets} from './library/research-presets.js';
import {LIBRARY_TAGS} from './library/tag-vocabulary.js';

const dimensions = {ethnic:'民族', region:'地域', category:'服饰类别'};
const names = {'ethnic-27':'纳西族','ethnic-02':'蒙古族','530000':'云南省','510000':'四川省'};
const hrefFor = (dimension,value) => '#/atlas/' + dimension + '/' + encodeURIComponent(value);

// The editor can add named categories below its 服装 or 服饰类别 tree.
export function atlasRecords(bootstrap,extraTags=new Map()) {
  includePrintBook(bootstrap.data);
  includeMapBooks(bootstrap.data);
  const ips=seedIpTags(LIBRARY_TAGS,bootstrap.data.records);
  const byId = new Map([...LIBRARY_TAGS,...ips,...(bootstrap.state?.trees||[])].map(tag=>[tag.id,tag]));
  const tree=[...byId.values()];
  function isGarmentCategory(tag) {
    let parent=byId.get(tag.parentId);
    while(parent){
      if(parent.label==='服饰类别' || parent.id==='object-kind-1') return true;
      parent=byId.get(parent.parentId);
    }
    return false;
  }
  const records=bootstrap.data.records.map(record=>{
    const edit=bootstrap.state?.records?.[record.id];
    const extra=expandSelection(tree,extraTags.get(record.id)?.ids||[]);
    const tagIds=[...new Set([...(edit?.tagIds || record._tagIds || record.tagIds || []),...extra])];
    const atlasCategories=tagIds.map(id=>byId.get(id)).filter(tag=>tag && isGarmentCategory(tag));
    const bookFormats=tagIds.map(id=>byId.get(id)).filter(tag=>tag?.dimension==='book-format');
    const asset=bootstrap.data.assets?.[record.id];
    return {...record,...edit,_hasModel:Boolean(asset?.modelAvailable&&asset.model),atlasCategories,_tagIds:tagIds,_bookFormatIds:bookFormats.map(tag=>tag.id),bookFormat:bookFormats[0]?.label||null,source:{...record.source,...edit?.source,author:edit?.source?.author||record.source?.author,year:record.source?.year||record.date_text||null}};
  });
  resolveIpTags(records,tree);
  return records;
}

export function atlasNodes(records, topics = INITIAL_TOPICS, knowledge, resources = []) {
  const nodes = new Map();
  const add = (dimension,value,record) => {
    if (!value) return;
    const href = hrefFor(dimension,value);
    const entry = knowledge?.ethnicMap.get(value) || knowledge?.provinceMap.get(value);
    if (!nodes.has(href)) nodes.set(href,{dimension,value,label:entry?.name || names[value] || value,href,recordIds:[]});
    const node = nodes.get(href);
    if (record && !node.recordIds.includes(record.id)) node.recordIds.push(record.id);
  };
  for (const resource of resources) {
    for (const ref of resource.nodeRefs || []) {
      const match=/^#\/atlas\/(ethnic|region|category)\/([^/?#]+)$/.exec(ref);
      if(match){
        try { add(match[1],decodeURIComponent(match[2])); } catch { /* Skip malformed legacy links. */ }
      }
    }
  }
  for (const record of records.filter(row=>row.record_type==='ensemble')) {
    const related = (topics || INITIAL_TOPICS).filter(t=>record.topicId ? record.topicId===t.id : t.collections?.includes(record.collection_id));
    for (const topic of related) {
      for (const id of topic.ethnicities || []) add('ethnic',id,record);
      for (const id of topic.regions || []) add('region',id,record);
      if (topic.id==='topic-ukrainian') add('region','乌克兰',record);
      if (topic.id==='culture-mosuo') add('ethnic','摩梭人',record);
    }
    add('category',record.category,record);
    for (const tag of record.atlasCategories || []) add('category',tag.label,record);
    add('region',typeof record.place==='string' ? record.place : record.place?.text,record);
  }
  return [...nodes.values()].sort((a,b)=>a.label.localeCompare(b.label,'zh-CN'));
}

function atlasDirectory(el,knowledge,country,regions,onRegion){
  const directory=el('nav',{class:'wa-directory','aria-label':'中国与世界词表'});
  const input=el('input',{type:'search',placeholder:'查找地域或民族','aria-label':'查找地域或民族'});
  const icon=el('span',{'aria-hidden':'true'});
  icon.innerHTML=lineIcon('search');
  const field=el('label',{class:'wa-directory-search'},[icon,input]);
  const china=el('details',{},[el('summary',{text:'中国'})]);
  const world=el('details',{},[el('summary',{text:'世界'})]);
  const options=el('div',{class:'wa-region-options'});
  const empty=el('p',{text:'没有匹配的条目。',role:'status'});
  const loading=el('p',{text:'世界词表加载中…',role:'status'});
  const groups=[];
  const opened=new Map();
  let ready=false;
  function entries(parent,title,rows,flags=false){
    const section=el('details',{},[el('summary',{text:title+' · '+rows.length})]);
    const links=rows.map(row=>{
      const flag=flags?countryFlagEmoji(row.isoAlpha2):'';
      const link=el('a',{href:tagHref(row.id),title:row.name,'aria-label':row.name,text:flag||row.name});
      const terms=[title,row.name,row.regionName,row.subRegionName,row.isoAlpha2,row.isoAlpha3,row.m49Code];
      return {link,terms:terms.filter(Boolean).join(' ').toLowerCase()};
    });
    section.append(el('div',{class:flags?'wa-directory-links wa-flag-grid':'wa-directory-links'},links.map(item=>item.link)));
    parent.append(section);
    groups.push({parent,section,links,title});
  }
  entries(china,'省级地域',knowledge.provinces);
  entries(china,'地市与直辖区县',chinaDivisions.filter(r=>!chinaDivision(r.parent)));
  const counties=chinaDivisions.filter(r=>chinaDivision(r.parent));
  entries(china,'民族目录',knowledge.ethnicities);
  function filter(){
    const query=input.value.trim().toLowerCase();
    let count=0;
    if(query)for(const parent of [china,world])if(!opened.has(parent))opened.set(parent,parent.open);
    for(const {section,links,title} of groups){
      let matches=0;
      for(const {link,terms} of links){
        link.hidden=!terms.includes(query);
        if(!link.hidden)matches++;
      }
      count+=matches;
      section.firstElementChild.textContent=title+' · '+matches;
      section.hidden=!matches;
      if(query){
        if(!opened.has(section))opened.set(section,section.open);
        section.open=matches>0;
      }
    }
    for(const parent of [china,world]){
      parent.hidden=!!query && !groups.some(group=>group.parent===parent && !group.section.hidden);
      if(query)parent.open=!parent.hidden;
    }
    if(!query){
      for(const [branch,open] of opened)branch.open=open;
      opened.clear();
    }
    options.replaceChildren();
    if(query){
      // Keep thousands of small units out of the overview DOM until a search.
      const matches=[];
      for(const r of counties){
        const parent=chinaDivision(r.parent);
        if((parent.name+r.name+' '+r.id).includes(query))
          matches.push([parent.name+' / '+r.name,tagHref(r.id)]);
      }
      for(const c of Object.values(adminByKey))for(const r of c.rows){
        if((c.name+r.name+' '+r.nameEn+' '+r.id).toLowerCase().includes(query))
          matches.push([c.name+' / '+r.name,'#/region/world-'+c.code+'/adm1/'+r.id.toLowerCase()]);
      }
      if(matches.length){
        const hits=el('details',{},[el('summary',{text:'下级区划 · '+matches.length})]);
        hits.open=matches.length<=15;
        hits.append(el('div',{class:'wa-directory-links'},matches.map(([text,href])=>el('a',{text,href}))));
        options.append(hits);
      }
      const filtered=[];
      for(const [id,label] of regions){
        if(!label.toLowerCase().includes(query))continue;
        const button=el('button',{type:'button',text:label});
        button.onclick=()=>onRegion(id);
        filtered.push(button);
      }
      if(filtered.length)options.append(el('small',{text:'筛选地图上的套装'}),...filtered);
    }
    empty.hidden=!query || count>0 || options.childElementCount>0 || !ready;
    loading.hidden=!query || ready;
  }
  function setCountry(value){
    if(input.value.trim())return;
    china.open=value==='china';world.open=!china.open;
  }
  input.oninput=filter;
  directory.append(field,options,china,world,empty,loading);
  setCountry(country);
  filter();
  loadWorldDirectory().then(data=>{
    const continents=new Map();
    for(const row of data.countries){
      const name=row.regionName||'南极洲';
      if(!continents.has(name))continents.set(name,[]);
      continents.get(name).push({...row,id:worldCountryRoute(row)});
    }
    for(const name of ['非洲','美洲','亚洲','欧洲','大洋洲','南极洲']){
      const rows=continents.get(name);
      if(rows)entries(world,name,rows.sort((a,b)=>a.name.localeCompare(b.name,'zh-CN')),true);
    }
    ready=true;filter();
  }).catch(()=>{
    ready=true;filter();
    directory.append(el('p',{text:'世界词表加载失败，请刷新重试。'}));
  });
  return {nav:directory,setCountry};
}

export async function renderAtlas({view,el,api,setNavCurrent,params,pathPart,isStale,token,loadAssets,ensembleCard,recordCard}) {
  setNavCurrent('atlas');
  if(pathPart==='/atlas')loadAtlasWorld().catch(()=>{});
  view.replaceChildren(el('p',{role:'status',text:'正在加载服饰图鉴…'}));
  const page = el('section',{class:'wa-atlas archive-content'});
  const [bootstrap,knowledge,research,rows] = await Promise.all([api('/api/library/bootstrap'),loadKnowledgeBase(),api('/api/research'),api('/api/section-edits',{cache:'no-store'}).catch(()=>[]),loadAssets()]);
  if (isStale(token)) return;
  const records = atlasRecords(bootstrap,tagRows(rows));
  const topics = [...new Map([...INITIAL_TOPICS,...activeTopics(bootstrap.state?.topics || [])].map(t=>[t.id,t])).values()];
  const resources = withResearchPresets(research.resources);
  const nodes = atlasNodes(records,topics,knowledge,resources);
  const link = (text,href) => el('a',{text,href});
  const [, ,dimension,rawValue] = pathPart.split('/');
  const node = nodes.find(n=>n.dimension===dimension && n.value===decodeURIComponent(rawValue||''));
  if (dimension && !node) {
    view.replaceChildren(el('h1',{text:'未找到图鉴条目'}),link('返回服饰图鉴','#/atlas'));
    return;
  }
  const q=(params.get('q')||'').trim().toLocaleLowerCase();
  if (node) {
    page.append(breadcrumb(el,['服饰图鉴','#/atlas'],node.label),el('h1',{class:'page-title',text:node.label}));
    const entry = knowledge.ethnicMap.get(node.value) || knowledge.provinceMap.get(node.value);
    const description = entry?.summary || entry?.geography || (node.dimension==='category' ? '归入「'+node.label+'」的套装与研究资料。' : '与「'+node.label+'」相关的服饰专题与套装。');
    page.append(el('p',{text:description}));
    if (entry) page.append(link('查看'+dimensions[node.dimension]+'背景与出处',tagHref(node.value)));
  }
  const regionsByRecord=new Map();
  for(const facet of nodes)if(facet.dimension==='region'){
    for(const id of facet.recordIds){
      if(!regionsByRecord.has(id))regionsByRecord.set(id,[]);
      regionsByRecord.get(id).push(facet.value);
    }
  }
  function appendResults(container){
    if(!node&&params.get('layer')==='fu'){
      const points=fuPlaces.filter(p=>p.country===params.get('country')&&(!params.get('region')||p.id===params.get('region')));
      const found=records.filter(r=>r.collection_id==='fu-clothing'&&points.some(p=>r.museumObject.places.includes(p.name))&&
        (!q||[r.title,r.place,r.id,r.museumObject.repository].some(v=>v?.toLowerCase().includes(q))));
      container.append(el('summary',{text:(points.length===1?points[0].name:'著录地点')+' · '+found.length+' 条记录'}),
        el('ul',{},found.map(r=>el('li',{},[link(r.title,'#/asset/'+r.id)]))));
      return;
    }
    if(!node&&params.get('country')==='latvia'&&params.get('layer')==='textilebase'){
      const place=latgalePlaces.find(p=>p.id===params.get('region'));
      const found=records.filter(r=>r.collection_id==='latgale'&&(!place||r.museumObject.places.includes(place.key))&&
        (!q||[r.title,r.place,r.id,r.museumObject.repository].some(v=>v?.toLowerCase().includes(q))));
      container.append(el('summary',{text:(place?.name||'著录地')+' · '+found.length+' 件展品'}),
        el('ul',{},found.map(r=>el('li',{},[link(r.title,'#/asset/'+r.id)]))));
      return;
    }
    const chosen=nodes.filter(n=>params.get(n.dimension)===n.value);
    const matches = records.filter(r=>{
      if(r.record_type!=='ensemble')return false;
      if(!node && params.get('country') && !params.get('region')){
        const ids=regionsByRecord.get(r.id)||[];
        if(gregRegion(params.get('country'))&&!ids.some(id=>id.startsWith(params.get('country'))))return false;
        if(params.get('country')==='lithuania' && !ids.some(id=>id==='world-440'||/立陶宛|Lithuania/i.test(id)))return false;
        if(params.get('country')==='japan' && !ids.some(id=>/^world-392(?:-|$)|日本|Japan/i.test(id)))return false;
        const country=adminByKey[params.get('country')];
        if(country?.code){
          const aliases={uk:['United Kingdom','Britain'],usa:['United States'],mongolia:['蒙古']}[country.key]||[];
          const terms=[country.name,...aliases,...(country.key==='uk'?[]:[country.key])].map(t=>t.toLowerCase());
          if(!ids.some(id=>id.startsWith('world-'+country.code)||id.toLowerCase()===country.key||terms.some(term=>id.toLowerCase().includes(term))))return false;
        }
        if(params.get('country')==='china' && !ids.some(id=>knowledge.provinceMap.has(id)||withinRegion(id,'china')||id==='中国'))return false;
      }
      if(!node && params.get('region') && !regionsByRecord.get(r.id)?.some(value=>withinRegion(value,params.get('region'))))return false;
      if(['ethnic','category'].some(key=>params.get(key)&&!chosen.some(n=>n.dimension===key)))return false;
      if(!(node?[node]:chosen.filter(n=>n.dimension!=='region')).every(n=>n.recordIds.includes(r.id)))return false;
      if(!q)return true;
      const terms=[r.title,r.id,...records.filter(c=>c.parent_id===r.id).map(c=>c.title),...nodes.filter(n=>n.recordIds.includes(r.id)).map(n=>n.label)];
      return terms.some(t=>t?.toLocaleLowerCase().includes(q));
    });
    const grid = el('div',{class:'card-grid archive-grid home-ensembles'});
    for (const record of matches) {
      const components = records.filter(r=>r.parent_id===record.id && r.record_type==='component');
      const card = components.length ? ensembleCard({record,components}) : recordCard(record);
      grid.append(card);
    }
    container.append(matches.length?grid:el('p',{text:'目前没有符合条件的套装。'}));
    const region=node?.dimension==='region'?node.value:params.get('region');
    const ethnic=node?.dimension==='ethnic'?node.value:params.get('ethnic');
    if(region||ethnic){
      const crafts=matchTechniques({region,ethnic}).filter(row=>!q||row.title.includes(q));
      if(crafts.length)container.append(el('h2',{text:'相关技艺'}),el('ul',{},crafts.map(row=>el('li',{},[link(row.title,row.href)]))));
    }
  }
  if(node) {
    appendResults(page);
    const related=resources.filter(r=>r.nodeRefs?.includes(node.href));
    if(related.length) page.append(el('h2',{text:'相关研究资料'}),el('ul',{},related.map(r=>el('li',{},[link(r.title,researchEntryHref(r))]))));
  }
  if (!node) {
    const region=params.get('region');
    const requestedCountry=params.get('country');
    const country=gregRegion(requestedCountry)||['china','lithuania','japan'].includes(requestedCountry)||Object.hasOwn(adminByKey,requestedCountry)?requestedCountry:(/^\d{6}$/.test(region)||locality(region)?.mapped?'china':'');
    const setLocation=(country,region='',focus=false,layer='')=>{
      const next=new URLSearchParams(params);
      for(const [key,value] of Object.entries({country,region,layer,focus:focus?'1':''})) {
        if(value)next.set(key,value);else next.delete(key);
      }
      const hash='#/atlas'+(next.size?'?'+next:'');
      if(location.hash===hash)return;
      history.pushState(null,'',hash);
      params=next;
      syncRegion();
      syncSearch();
      list.replaceChildren();appendResults(list);
      credit.hidden=country!=='russia';
      directory.setCountry(country);
    };
    const regions=new Map([...fuPlaces.map(p=>[p.id,p.name]),...latgalePlaces.map(p=>[p.id,p.name]),...nodes.filter(n=>n.dimension==='region').map(n=>[n.value,n.label]),
      ...knowledge.provinces.map(row=>[row.id,row.name]),...divisions.map(row=>[row.id,row.name]),...chinaDivisions.map(row=>[row.id,row.name]),...localities.filter(r=>r.mapped).map(r=>[r.id,r.name])]);
    function chooseRegion(id){
      const query=new URLSearchParams(params);
      query.delete('focus');query.delete('layer');
      if(id){
        query.set('region',id);
        if(chinaDivision(id))query.set('focus','1');
        if(chinaDivision(id)||/^\d{6}$/.test(id)||id==='world-156')query.set('country','china');else query.delete('country');
      }else query.delete('region');
      location.hash='/atlas?'+(query.size?query:'view=ensembles');
    }
    const directory=atlasDirectory(el,knowledge,country,regions,chooseRegion);
    const reset=el('button',{type:'button',class:'wa-clear-region'});
    reset.onclick=()=>chooseRegion('');
    function syncRegion(){
      const id=params.get('region');
      reset.hidden=!id;
      reset.textContent=(regions.get(id)||id||'')+' ×';
      reset.setAttribute('aria-label','清除地域筛选');
    }
    syncRegion();
    const form=el('form',{id:'wa-map-filters',class:'wa-map-search','aria-label':'搜索套装或部件'});
    const search=el('input',{type:'search',name:'q',value:params.get('q')||'',placeholder:'查找套装或部件','aria-label':'搜索套装或部件'});
    function syncSearch(){
      const garments=['textilebase','fu'].includes(params.get('layer'));
      search.placeholder=garments?'查找展品或馆藏号':'查找套装或部件';
      search.setAttribute('aria-label',search.placeholder);
      form.setAttribute('aria-label',search.placeholder);
    }
    syncSearch();
    form.onsubmit=e=>{
      e.preventDefault();
      const query=new URLSearchParams(params);
      if(search.value.trim())query.set('q',search.value.trim());else query.delete('q');
      location.hash='/atlas?'+(query.size?query:'view=ensembles');
    };
    const submit=el('button',{type:'submit',form:form.id,class:'wa-search-icon','aria-label':'搜索'});
    submit.innerHTML=lineIcon('search');
    const filterButton=el('button',{class:'wa-directory-toggle',type:'button',text:'目录','aria-expanded':'false','aria-controls':'wa-map-sidebar'});
    form.append(submit,search,filterButton);
    const filters=el('aside',{id:'wa-map-sidebar',class:'wa-map-sidebar'},[directory.nav,reset]);
    const canvas=el('div',{class:'wa-map-canvas'});
    const list=el('details',{class:'wa-map-results'});
    appendResults(list);
    const credit=el('small',{class:'wa-map-credit'},[
      link('© OpenStreetMap contributors','https://www.openstreetmap.org/copyright'),' · ',
      link('Wambacher / geoBoundaries','https://www.geoboundaries.org/'),' · ',
      link('ODbL 1.0','https://opendatacommons.org/licenses/odbl/1-0/')
    ]);
    credit.hidden=country!=='russia';
    const credits=el('div',{class:'wa-map-credits'},[credit]);
    const footer=el('div',{class:'wa-map-footer'},[list,credits]);
    const stage=el('div',{class:'wa-map-stage'},[canvas,form,footer]);
    const shell=el('section',{class:'wa-map-workspace','aria-label':'地图'},[filters,stage]);
    filterButton.onclick=()=>{
      shell.classList.toggle('wa-show-filters');
      filterButton.setAttribute('aria-expanded',String(shell.classList.contains('wa-show-filters')));
    };
    view.replaceChildren(shell);
    const size=()=>shell.style.setProperty('--wa-height',Math.max(300,window.innerHeight-shell.getBoundingClientRect().top)+'px');
    const navResize=new ResizeObserver(size);
    for(const nav of document.querySelectorAll('.site-header,#section-nav'))navResize.observe(nav);
    size();window.addEventListener('resize',size);
    document.title='地图 · W&W Wiki';
    let map;
    try {map=await mountAtlasMap(canvas,{footer,credits,country,lithuaniaLayer:params.get('layer'),onCountry:(c,layer)=>setLocation(c,'',false,layer),onRegion:(id,focus,key='china',theme='')=>setLocation(key,id,focus,theme),region,focusRegion:params.get('focus')==='1'});}
    catch {canvas.textContent='地图加载失败，请刷新重试。';}
    const cleanup=()=>{navResize.disconnect();window.removeEventListener('resize',size);map?.destroy?.();};
    if(isStale(token)){cleanup();return;}
    return cleanup;
  }
  return mountPage(knowledge,node);

  async function mountPage(knowledge,node){
    const host=el('div',{id:'region-module',class:'wa-map-layout'});
    view.replaceChildren(host);
    const mounting=mountRegionMap(host,{knowledge,renderExtraArticle:()=>'',onArticleRendered:(_id,article)=>article.replaceChildren(page)});
    // Keep the index readable while the map loads, including on a failed map request.
    host.querySelector('.rm-article').replaceChildren(page);
    if(node)mountRelationEntry(page,node.href);
    document.title=(node?.label || '地图')+' · W&W Wiki';
    const map=await mounting;
    if(isStale(token)){map.destroy();return;}
    const region=node?.dimension==='region'?node.value:params.get('region');
    if(region)map.select(region);
    return ()=>map.destroy();
  }
}
