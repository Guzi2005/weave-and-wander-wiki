import {matchTechniques,divisions,withinRegion} from './library/technique-catalog.js';
import {researchEntryHref} from './library/research-routes.js';
import {breadcrumb} from './library/breadcrumb.js';
import {lineIcon} from './library/line-icons.js';
import {countryFlagEmoji,loadWorldDirectory,worldCountryRoute} from './library/world-map.js';
import {mountAtlasMap} from './library/atlas-map-view.js';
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
export function atlasRecords(bootstrap) {
  const byId = new Map((bootstrap.state?.trees || LIBRARY_TAGS).map(tag=>[tag.id,tag]));
  function isGarmentCategory(tag) {
    let parent=byId.get(tag.parentId);
    while(parent){
      if(parent.label==='服饰类别' || parent.id==='object-kind-1') return true;
      parent=byId.get(parent.parentId);
    }
    return false;
  }
  return bootstrap.data.records.map(record=>{
    const edit=bootstrap.state?.records?.[record.id];
    const atlasCategories=(edit?.tagIds || []).map(id=>byId.get(id)).filter(tag=>tag && isGarmentCategory(tag));
    const tagIds=edit?.tagIds || record._tagIds || record.tagIds || [];
    const bookFormats=tagIds.map(id=>byId.get(id)).filter(tag=>tag?.dimension==='book-format');
    return {...record,...edit,atlasCategories,_tagIds:tagIds,_bookFormatIds:bookFormats.map(tag=>tag.id),bookFormat:bookFormats[0]?.label||null,source:{...record.source,...edit?.source,year:record.source?.year||record.date_text||null}};
  });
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
  add('category','鲁哈巴');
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

function atlasDirectory(el,knowledge,country){
  const directory=el('nav',{class:'wa-directory','aria-label':'中国与世界词表'});
  function entries(title,rows){
    const section=el('details',{},[el('summary',{text:title+' · '+rows.length})]);
    const input=el('input',{type:'search',placeholder:'查找'+title,'aria-label':'查找'+title});
    const links=rows.map(row=>{
      const flag=countryFlagEmoji(row.isoAlpha2);
      return el('a',{href:tagHref(row.id)},[flag?el('span',{class:'rm-world-flag','aria-hidden':'true',text:flag}):null,row.name]);
    });
    const empty=el('p',{text:'没有匹配的条目。'});
    empty.hidden=true;
    input.oninput=()=>{
      const query=input.value.trim().toLowerCase();
      links.forEach((link,i)=>{link.hidden=![rows[i].name,rows[i].subRegionName].some(name=>name?.toLowerCase().includes(query));});
      empty.hidden=links.some(link=>!link.hidden);
    };
    section.append(input,el('div',{class:'wa-directory-links'},links),empty);
    return section;
  }
  const china=el('details',{},[el('summary',{text:'中国'}),entries('省级地域',knowledge.provinces),entries('民族目录',knowledge.ethnicities)]);
  const world=el('details',{},[el('summary',{text:'世界'})]);
  china.open=country==='china';world.open=!china.open;
  directory.append(china,world);
  loadWorldDirectory().then(data=>{
    const continents=new Map();
    for(const row of data.countries){
      const name=row.regionName||'南极洲';
      if(!continents.has(name))continents.set(name,[]);
      continents.get(name).push({...row,id:worldCountryRoute(row)});
    }
    for(const name of ['非洲','美洲','亚洲','欧洲','大洋洲','南极洲']){
      const rows=continents.get(name);
      if(rows)world.append(entries(name,rows.sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'))));
    }
  }).catch(()=>world.append(el('p',{text:'世界词表加载失败，请刷新重试。'})));
  return directory;
}

export async function renderAtlas({view,el,api,setNavCurrent,params,pathPart,isStale,token,loadAssets,ensembleCard,recordCard}) {
  setNavCurrent('atlas');
  view.replaceChildren(el('p',{role:'status',text:'正在加载服饰图鉴…'}));
  const page = el('section',{class:'wa-atlas archive-content'});
  const [bootstrap,knowledge,research] = await Promise.all([api('/api/library/bootstrap'),loadKnowledgeBase(),api('/api/research'),loadAssets()]);
  if (isStale(token)) return;
  const records = atlasRecords(bootstrap);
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
  } else {

    const form = el('form',{class:'wa-filters','aria-label':'套装筛选'});
    const regions=new Map([...nodes.filter(n=>n.dimension==='region').map(n=>[n.value,n.label]),
      ...knowledge.provinces.map(row=>[row.id,row.name]),...divisions.map(row=>[row.id,row.name])]);
    const select=el('select',{name:'region'},[el('option',{value:'',text:'全部'}),...Array.from(regions,([value,text])=>el('option',{value,text}))]);
    select.value=params.get('region')||'';
    form.append(el('label',{},['地域',select]));
    const apply=()=>{
      const query=new URLSearchParams();
      if(params.has('country'))query.set('country',params.get('country'));
      for(const [key,value] of new FormData(form)) if(value) query.set(key,value);
      if(/^\d{6}$/.test(query.get('region')) || query.get('region')==='world-156')query.set('country','china');
      else if(query.has('region'))query.delete('country');
      if(query.get('country')==='lithuania' && params.has('layer'))query.set('layer',params.get('layer'));
      location.hash='/atlas?'+(query.size?query:'view=ensembles');
    };
    form.onchange=apply;
    form.onsubmit=e=>{e.preventDefault();apply();};
    page.append(form);
  }
  function appendResults(container,summaryTag){
    const chosen=nodes.filter(n=>params.get(n.dimension)===n.value);
    const matches = records.filter(r=>{
      if(!node && params.get('country') && !params.get('region')){
        const ids=nodes.filter(n=>n.dimension==='region' && n.recordIds.includes(r.id)).map(n=>n.value);
        if(params.get('country')==='lithuania' && !ids.some(id=>id==='world-440'||/立陶宛|Lithuania/i.test(id)))return false;
        if(params.get('country')==='russia' && !ids.some(id=>id==='world-643'||/俄罗斯|Russia/i.test(id)))return false;
        if(params.get('country')==='china' && !ids.some(id=>knowledge.provinceMap.has(id)||withinRegion(id,'china')||id==='中国'))return false;
      }
      if(!node && params.get('region') && !nodes.some(n=>n.dimension==='region' && n.recordIds.includes(r.id) && withinRegion(n.value,params.get('region'))))return false;
      if(['ethnic','category'].some(key=>params.get(key)&&!chosen.some(n=>n.dimension===key)))return false;
      if(r.record_type!=='ensemble'||!(node?[node]:chosen.filter(n=>n.dimension!=='region')).every(n=>n.recordIds.includes(r.id)))return false;
      if(!q)return true;
      const terms=[r.title,r.id,...records.filter(c=>c.parent_id===r.id).map(c=>c.title),...nodes.filter(n=>n.recordIds.includes(r.id)).map(n=>n.label)];
      return terms.some(t=>t?.toLocaleLowerCase().includes(q));
    });
    container.append(el(summaryTag,{text:'套装 · '+matches.length}));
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
    appendResults(page,'h2');
    const related=resources.filter(r=>r.nodeRefs?.includes(node.href));
    if(related.length) page.append(el('h2',{text:'相关研究资料'}),el('ul',{},related.map(r=>el('li',{},[link(r.title,researchEntryHref(r))]))));
  }
  if (!node) {
    const region=params.get('region');
    const requestedCountry=params.get('country');
    const country=['china','russia','lithuania'].includes(requestedCountry)?requestedCountry:(/^\d{6}$/.test(region)?'china':'');
    const setLocation=(country,region='',focus=false,layer='')=>{
      const next=new URLSearchParams(params);
      for(const [key,value] of Object.entries({country,region,layer,focus:focus?'1':''})) {
        if(value)next.set(key,value);else next.delete(key);
      }
      const hash='#/atlas'+(next.size?'?'+next:'');
      if(location.hash===hash)return;
      history.pushState(null,'',hash);
      params=next;
      form.elements.region.value=region;
      list.replaceChildren();appendResults(list,'summary');
      credit.hidden=country!=='russia';
      const [china,world]=filters.querySelector('.wa-directory').children;
      china.open=country==='china';world.open=!china.open;
    };
    const form=page.querySelector('form');
    form.id='wa-map-filters';
    const search=el('input',{type:'search',name:'q',form:form.id,value:params.get('q')||'',placeholder:'查找套装或部件','aria-label':'搜索套装或部件'});
    const submit=el('button',{type:'submit',form:form.id,class:'wa-search-icon','aria-label':'搜索'});
    submit.innerHTML=lineIcon('search');
    const filterButton=el('button',{class:'wa-directory-toggle',type:'button',text:'目录','aria-expanded':'false','aria-controls':'wa-map-sidebar'});
    const toolbar=el('div',{class:'wa-map-search'},[submit,search,filterButton]);
    const filters=el('aside',{id:'wa-map-sidebar',class:'wa-map-sidebar'},[form,atlasDirectory(el,knowledge,country)]);
    const canvas=el('div',{class:'wa-map-canvas'});
    const list=el('details',{class:'wa-map-results'});
    appendResults(list,'summary');
    const credit=el('small',{class:'wa-map-credit'},[
      link('© OpenStreetMap contributors','https://www.openstreetmap.org/copyright'),' · ',
      link('Wambacher / geoBoundaries','https://www.geoboundaries.org/'),' · ',
      link('ODbL 1.0','https://opendatacommons.org/licenses/odbl/1-0/')
    ]);
    credit.hidden=country!=='russia';
    const stage=el('div',{class:'wa-map-stage'},[canvas,toolbar,list,credit]);
    const shell=el('section',{class:'wa-map-workspace','aria-label':'服饰地图'},[filters,stage]);
    filterButton.onclick=()=>{
      shell.classList.toggle('wa-show-filters');
      filterButton.setAttribute('aria-expanded',String(shell.classList.contains('wa-show-filters')));
    };
    view.replaceChildren(shell);
    const size=()=>shell.style.setProperty('--wa-height',Math.max(300,window.innerHeight-shell.getBoundingClientRect().top)+'px');
    const navResize=new ResizeObserver(size);
    for(const nav of document.querySelectorAll('.site-header,#section-nav'))navResize.observe(nav);
    size();window.addEventListener('resize',size);
    document.title='服饰地图 · W&W Wiki';
    let map;
    try {map=await mountAtlasMap(canvas,{country,lithuaniaLayer:params.get('layer'),onCountry:(c,layer)=>setLocation(c,'',false,layer),onRegion:(id,focus)=>setLocation('china',id,focus),region,focusRegion:params.get('focus')==='1'});}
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
    document.title=(node?.label || '服饰地图')+' · W&W Wiki';
    const map=await mounting;
    if(isStale(token)){map.destroy();return;}
    const region=node?.dimension==='region'?node.value:params.get('region');
    if(region)map.select(region);
    return ()=>map.destroy();
  }
}
