import {matchTechniques,divisions,withinRegion} from './library/technique-catalog.js';
import {researchEntryHref} from './library/research-routes.js';
import {breadcrumb} from './library/breadcrumb.js';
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
  const chosen = nodes.filter(n=>params.get(n.dimension)===n.value);
  if (node) {
    page.append(breadcrumb(el,['服饰图鉴','#/atlas'],node.label),el('h1',{class:'page-title',text:node.label}));
    const entry = knowledge.ethnicMap.get(node.value) || knowledge.provinceMap.get(node.value);
    const description = entry?.summary || entry?.geography || (node.dimension==='category' ? '归入「'+node.label+'」的套装与研究资料。' : '与「'+node.label+'」相关的服饰专题与套装。');
    page.append(el('p',{text:description}));
    if (entry) page.append(link('查看'+dimensions[node.dimension]+'背景与出处',tagHref(node.value)));
  } else {

    const form = el('form',{class:'wa-filters','aria-label':'套装筛选'});
    for (const [key,label] of Object.entries(dimensions)) {
      const select = el('select',{name:key},[el('option',{value:'',text:'全部'}),...nodes.filter(n=>n.dimension===key).map(n=>el('option',{value:n.value,text:n.label}))]);
      if(key==='region'){
        for(const [id,entry] of knowledge.provinceMap)if(![...select.options].some(option=>option.value===id))select.append(el('option',{value:id,text:entry.name}));
        for(const row of divisions)if(![...select.options].some(option=>option.value===row.id))
          select.append(el('option',{value:row.id,text:row.name}));
      }
      select.value=params.get(key)||'';
      form.append(el('label',{},[label,select]));
    }
    const search=el('input',{type:'search',name:'q',value:params.get('q')||'',placeholder:'套装、部件或分类'});
    form.prepend(el('label',{},['搜索',search]));
    const apply=()=>{
      const query=new URLSearchParams();
      if(params.has('country'))query.set('country',params.get('country'));
      for(const [key,value] of new FormData(form)) if(value) query.set(key,value);
      if(/^\d{6}$/.test(query.get('region')) || query.get('region')==='world-156')query.set('country','china');
      else if(query.has('region'))query.delete('country');
      location.hash='/atlas?'+(query.size?query:'view=ensembles');
    };
    form.onchange=apply;
    form.onsubmit=e=>{e.preventDefault();apply();};
    page.append(form);
    const directory=el('details',{class:'wa-index'},[el('summary',{text:'浏览分类条目'})]);
    for (const [key,title] of Object.entries(dimensions)) directory.append(el('div',{},[el('strong',{text:title}),...nodes.filter(n=>n.dimension===key).map(n=>link(n.label,n.href))]));
    page.append(directory);
  }
  const matches = records.filter(r=>{
    if(!node && params.get('country') && !params.get('region')){
      const ids=nodes.filter(n=>n.dimension==='region' && n.recordIds.includes(r.id)).map(n=>n.value);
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
  page.append(el('h2',{text:'套装 · '+matches.length}));
  const grid = el('div',{class:'card-grid archive-grid home-ensembles'});
  for (const record of matches) {
    const components = records.filter(r=>r.parent_id===record.id && r.record_type==='component');
    const card = components.length ? ensembleCard({record,components}) : recordCard(record);
    grid.append(card);
  }
  page.append(matches.length?grid:el('p',{text:'目前没有符合条件的套装。'}));
  const region=node?.dimension==='region'?node.value:params.get('region');
  const ethnic=node?.dimension==='ethnic'?node.value:params.get('ethnic');
  if(region||ethnic){
    const crafts=matchTechniques({region,ethnic}).filter(row=>!q||row.title.includes(q));
    if(crafts.length)page.append(el('h2',{text:'相关技艺'}),el('ul',{},crafts.map(row=>el('li',{},[link(row.title,row.href)]))));
  }
  if(node) {
    const related=resources.filter(r=>r.nodeRefs?.includes(node.href));
    if(related.length) page.append(el('h2',{text:'相关研究资料'}),el('ul',{},related.map(r=>el('li',{},[link(r.title,researchEntryHref(r))]))));
  }
  if (!node) {
    const requestedCountry=params.get('country');
    const country=['china','russia'].includes(requestedCountry)?requestedCountry:(/^\d{6}$/.test(region)?'china':'');
    const setLocation=(country,region='')=>{
      const next=new URLSearchParams(params);
      for(const [key,value] of Object.entries({country,region})) {
        if(value)next.set(key,value);else next.delete(key);
      }
      location.hash='/atlas'+(next.size?'?'+next:'');
    };
    const form=page.querySelector('form');
    const search=form.firstElementChild;
    form.id='wa-map-filters';
    search.querySelector('input').setAttribute('form',form.id);
    const filterButton=el('button',{type:'button',text:'筛选','aria-expanded':'false','aria-controls':'wa-map-sidebar'});
    const toolbar=el('div',{class:'wa-map-search'},[search,filterButton]);
    const filters=el('aside',{id:'wa-map-sidebar',class:'wa-map-sidebar'},[form,page.querySelector('.wa-index')]);
    const canvas=el('div',{class:'wa-map-canvas'});
    const list=el('details',{class:'wa-map-results'},[el('summary',{text:'套装 · '+matches.length})]);
    page.querySelector('h2').remove();
    list.append(...page.childNodes);
    const stage=el('div',{class:'wa-map-stage'},[canvas,list]);
    if(country==='russia'){
      stage.append(el('small',{class:'wa-map-credit'},[
        link('© OpenStreetMap contributors','https://www.openstreetmap.org/copyright'),' · ',
        link('Wambacher / geoBoundaries','https://www.geoboundaries.org/'),' · ',
        link('ODbL 1.0','https://opendatacommons.org/licenses/odbl/1-0/')
      ]));
    }
    const shell=el('section',{class:'wa-map-workspace','aria-label':'服饰地图'},[toolbar,filters,stage]);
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
    try {map=await mountAtlasMap(canvas,{country,onCountry:c=>setLocation(c),onRegion:id=>setLocation('china',id),region});}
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
