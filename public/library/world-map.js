import {languageText} from './web-reference.js';
import {regionByHref,regionTrail,subregions,polishChildren,polishArea} from './region-bookmarks.js';
import {dressPaths} from './dress-paths.js';
import {belarusRoot,regionalSymbols} from './by-symbols.js';
import {wordGloss} from './word-gloss.js';
import {regionCover} from './region-cover.js';
import atlasNames from './atlas-names.json' with {type:'json'};
import countryNames from './country-names.json' with {type:'json'};
import {overviewColor} from './atlas-colors.js';
import {japanMap,mapVersionSection} from './map-editions.js';
import {adminCountries,divisionType,divisionHref} from './adm1.js';
import {worldPeoples,peopleById} from './world-peoples.js';
import {places,placeTrail} from './scottish-places.js';
import {accessibleTartans,patternCard} from './tartan-sources.js';
import {relatedProps} from './prop-catalog.js';
import {belongsTo,recordCard,regionCardGrid,regionSection} from './region-entry-cards.js';
import {matchTechniques} from './technique-catalog.js';
import {regionalStamps} from './stamps/catalog.js';
import {renderCredit,lithuaniaNameReferences,lithuaniaEntryLayer,lithuaniaLayers} from './lithuania-map.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {japanPrefecturesSection,renderJapanDivision} from './japan-divisions.js';
import {plateFigure,plateImage} from './plate-figure.js';
const NS='http://www.w3.org/2000/svg';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lithuaniaCountyAtlas='#/atlas?country=lithuania&layer=counties';
const countryRoute=code=>`world-${code}`;

const datasets = new Map();
let directory;
export function loadWorldDirectory(){
  return directory??=fetch(new URL('./world-m49.json',import.meta.url)).then(response=>{
    if(!response.ok)throw Error('世界地域词表加载失败');
    return response.json();
  }).catch(error=>{directory=null;throw error;});
}
export function loadWorldMapData(source='detail'){
  if (!datasets.has(source)) datasets.set(source, readWorldMapData(source).catch(error=>{
    datasets.delete(source);
    throw error;
  }));
  return datasets.get(source);
}

async function readWorldMapData(source){
  const [topologyResponse,data]=await Promise.all([
    fetch(source==='mnr'?new URL('/library/world-map.topo.json',import.meta.url):new URL('/library/world-detail.topo.json',import.meta.url)),
    loadWorldDirectory(),
  ]);
  if(!topologyResponse.ok)throw new Error('世界地图数据加载失败');
  const topology=await topologyResponse.json();
  validateWorldMapData(topology,data);
  // Decode the quantized TopoJSON once for the atlas and article map.
  if (topology.transform) {
    for (const arc of topology.arcs) expandArc(arc,topology.transform);
    delete topology.transform;
  }
  return {topology,data};
}

export function validateWorldMapData(topology,data){
  if(topology?.type!=='Topology'||!Array.isArray(topology.arcs))throw new Error('世界地图拓扑数据无效');
  const countries=topology.objects?.['分国设色无底色']?.geometries;
  if(!Array.isArray(countries)||countries.length<200)throw new Error('世界地图国家面不完整');
  if(data?.schema!=='ww-world-m49-v1'||!Array.isArray(data.countries)||data.countries.length!==countries.length)throw new Error('世界地图 M49 词表不完整');
  const seen=new Set();
  for(const row of data.countries){
    if(!/^\d{3}$/.test(row.m49Code)||!row.name||!Number.isInteger(row.featureIndex)||row.featureIndex<0||row.featureIndex>=countries.length)throw new Error('世界地图国家标识无效');
    const feature=countries[row.featureIndex];
    if(feature.properties?.FCNAME!==row.name)throw new Error(`世界地图名称与面数据不一致：${row.name}`);
    if(seen.has(row.featureIndex))throw new Error('世界地图国家面重复关联');
    seen.add(row.featureIndex);
    if(!Array.isArray(row.m49Codes)||!row.m49Codes.length||row.m49Codes.some(code=>!/^\d{3}$/.test(code)))throw new Error('M49 国家关联无效');
  }
  if(seen.size!==countries.length)throw new Error('M49 词表未覆盖所有地图国家面');
  return {countries:data.countries,regions:data.regions||[],subRegions:data.subRegions||[]};
}

function svgEl(tag,attrs={}){const node=document.createElementNS(NS,tag);for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);return node;}
function expandArc(arc,{scale,translate}){
  let x=0,y=0;
  for(const point of arc){
    x+=point[0]; y+=point[1];
    point[0]=x*scale[0]+translate[0];
    point[1]=y*scale[1]+translate[1];
  }
  return arc;
}
function arcPoints(topology,reference){
  const index=reference<0?~reference:reference,arc=topology.arcs[index];
  if(!arc)throw new Error(`世界地图弧段不存在：${index}`);
  const points=topology.transform?expandArc(arc.map(point=>point.slice()),topology.transform):arc;
  return reference<0?[...points].reverse():points;
}
function pathFromArcs(topology,references,project){
  const commands=[];
  const precision=topology.projection?3:2;
  for(const reference of references){
    const arc=arcPoints(topology,reference);
    for(let i=commands.length?1:0;i<arc.length;i++){
      const [x,y]=project(arc[i]);
      commands.push((commands.length?'L':'M')+x.toFixed(precision)+','+y.toFixed(precision));
    }
  }
  return commands.join('');
}
function ringPath(topology,ring,project){
  const path=pathFromArcs(topology,ring,project);
  return path?path+'Z':'';
}
export function topologyGeometryPath(topology,geometry,project=point=>point){
  if(!geometry)return '';
  const polygons=geometry.type==='Polygon'?[geometry.arcs]:geometry.type==='MultiPolygon'?geometry.arcs:[];
  return polygons.map(polygon=>polygon.map(ring=>ringPath(topology,ring,project)).filter(Boolean).join(' ')).filter(Boolean).join(' ');
}
function lineGeometryPath(topology,geometry,project){
  const lines=geometry.type==='LineString'?[geometry.arcs]:geometry.type==='MultiLineString'?geometry.arcs:[];
  return lines.map(line=>pathFromArcs(topology,line,project)).join(' ');
}

export function drawWorldContext(layer,topology,project,fill){
  const geometries=topology.objects['地理背景']?.geometries||[];
  if(!geometries.length)return;
  const context=svgEl('path',{d:geometries.map(g=>topologyGeometryPath(topology,g,project)).join(' '),
    fill,'fill-rule':'evenodd','aria-hidden':'true','pointer-events':'none'});
  layer.append(context);
}

export function worldBorders(topology,project){
  const rows=[];
  const styles={'已定国界':'national','未定国界':'uncertain','地区界':'region',
    '停火线、军事分界线':'ceasefire','克什米尔地区':'region','英国阿根廷争议地区':'uncertain'};
  for(const [name,style] of Object.entries(styles)){
    for(const geometry of topology.objects[name]?.geometries||[]){
      const d=lineGeometryPath(topology,geometry,project)||topologyGeometryPath(topology,geometry,project);
      if(d)rows.push({d,class:'rm-world-border rm-world-border-'+style});
    }
  }
  return rows;
}
export function drawWorldBorders(borderLayer,topology,project){
  for(const row of worldBorders(topology,project))borderLayer.append(svgEl('path',row));
}

export function worldCountryRoute(row){return countryRoute(row.m49Code);}
export function countryFlagEmoji(isoAlpha2){
  if(!/^[A-Z]{2}$/.test(isoAlpha2||''))return '';
  return String.fromCodePoint(...[...isoAlpha2].map(letter=>0x1f1e6+letter.charCodeAt(0)-65));
}
// Localized short names from Unicode CLDR (Intl.DisplayNames), with endonyms
// supplemented from https://github.com/mledoze/countries (ODbL 1.0).
function countryTitleNames(row){
  const {isoAlpha2:iso,isoAlpha3:abbr}=row;
  const names=countryNames[iso];
  if(!names)return '';
  const seen=new Set();
  const local=Object.entries(names.local).filter(([,name])=>{
    if(seen.has(name))return false;
    seen.add(name);
    return true;
  });
  const flag='<span class="entry-language-flag" aria-hidden="true">'+countryFlagEmoji(iso)+'</span>';
  const native=local.map(([lang,name])=>{
    const label=name===names.en||!names.en?esc(name):wordGloss(name,names.en,lang);
    return '<bdi lang="'+lang+'">'+label+'</bdi>';
  }).join(' · ');
  const english=native?'':'<bdi lang="en">'+esc(names.en)+'</bdi>';
  return '<div class="country-names">'+(native?'<div>'+flag+' '+native+'</div>':'')+
    '<div>'+english+(english?' · ':'')+'<abbr title="ISO 3166-1 alpha-3">'+esc(abbr)+'</abbr></div></div>';
}

const divisionLanguages={LU:'fr',BG:'bg',BY:'be',EE:'et',FI:'fi',FR:'fr',DE:'de',IE:'ga',LV:'lv',MN:'mn',PL:'pl',RU:'ru',UA:'uk',GB:'en',US:'en',AU:'en'};
function divisionNames({id,nameEn}){
  const iso=id.slice(0,2);
  const language=id==='FI-01'?'sv':divisionLanguages[iso]||'en';
  const local={[language]:atlasNames.native[id]||nameEn,...atlasNames.alternate[id]};
  if(iso==='IE')local.en=nameEn;
  const seen=new Set();
  const labels=[];
  for(const [lang,name] of Object.entries(local)){
    if(!name||seen.has(name))continue;
    seen.add(name);
    const text=nameEn&&name!==nameEn?wordGloss(name,nameEn,lang):esc(name);
    labels.push('<div><bdi lang="'+lang+'">'+text+'</bdi></div>');
  }
  return '<div class="country-names">'+labels.join('')+'</div>';
}

const continentOrder=['非洲','美洲','亚洲','欧洲','大洋洲','南极洲'];
const compareContinents=(a,b)=>continentOrder.indexOf(a)-continentOrder.indexOf(b);

// A shared basemap polygon can have more than one address in the directory.
function worldDirectoryArticle(countries){
  const groups=new Map();
  for(const row of countries){
    const key=row.regionCode||'antarctica';
    if(!groups.has(key))groups.set(key,{name:row.regionName||'南极洲',entries:[]});
    for(const code of row.m49Codes){
      const shared=row.m49Codes.length>1;
      const name=shared&&code==='275'?'巴勒斯坦':shared&&code==='376'?'以色列':row.name;
      const iso=code==='275'?'PS':row.isoAlpha2;
      groups.get(key).entries.push({name,code,iso});
    }
  }
  const order=new Intl.Collator('zh-Hans-u-co-pinyin');
  const sections=[...groups].sort((a,b)=>compareContinents(a[1].name,b[1].name)).map(([key,{name,entries}])=>{
    entries.sort((a,b)=>order.compare(a.name,b.name));
    const links=entries.map(({name,code,iso})=>
      '<a href="#/region/'+countryRoute(code)+'"><span class="entry-language-flag" aria-hidden="true">'+countryFlagEmoji(iso)+'</span><span>'+esc(name)+'</span></a>'
    ).join('');
    return regionSection('abroad','countries-'+key,esc(name),'<div class="world-directory-grid">'+links+'</div>');
  });
  return breadcrumbHTML(['地图','#/atlas'],'世界地图')+'<h1>世界地图</h1><div class="world-directory">'+sections.join('')+'</div>';
}

const polishLocator=(p,town)=>'<template data-source-site><div class="rm-toc-site" data-admin-country="616" data-weave-locator="PL-'+p.code+'"'+
  (town?' data-place-point="'+town.lon+','+town.lat+'"':'')+'><a href="'+esc(p.href)+'">'+esc(p.label)+'</a></div></template>';
function polishDirectory(id,node,records){
  const cards=new Map();
  const related=[];
  for(const r of records){
    const path=dressPaths(r).find(path=>path.some(p=>p.href===node.href));
    if(!path)continue;
    const leaf=path.at(-1);
    if(leaf!==path.find(p=>p.href===node.href))cards.set(leaf.href,{title:leaf.label,href:leaf.href,category:leaf.type});
    related.push(recordCard(r));
  }
  const children=polishChildren(node.id).map(p=>({title:p.label,href:p.href,category:p.type}));
  return (children.length?regionSection(id,'teryt',node.code.length===2?'县与县级市':'市镇',regionCardGrid(children)):'')+
    (cards.size?regionSection(id,'towns','服饰地名',regionCardGrid([...cards.values()])):'')+
    (related.length?regionSection(id,'costumes','相关服饰资料',regionCardGrid(related)):'');
}
export function renderWorldArticle(id,data,records=[],knowledge=null,nodes=[],placeKey=null){
  if(id==='abroad'&&data?.countries?.length)return worldDirectoryArticle(data.countries);
  if(id.startsWith('world-616-teryt-')){
    const p=polishArea(id.slice('world-616-teryt-'.length));
    if(p){
      const trail=regionTrail(p).slice(0,-1);
      return breadcrumbHTML(['地图','#/atlas'],...trail.map(n=>[n.label,n.href]),p.label)+
        '<h1>'+esc(p.label)+(p.label===p.native?'':' <small>'+languageText(p.native,'pl')+'</small>')+'</h1>'+
        '<dl class="ich-facts"><dt>区划类型</dt><dd>'+p.type+'</dd><dt>TERYT</dt><dd>'+p.code+'</dd></dl>'+
        polishLocator(p)+polishDirectory(id,p,records);
    }
  }
  if(/^world(?:-\d{3})?-place-/.test(id)){
    const href='#/region/'+id;
    const cards=[];
    let trail;
    for(const r of records){
      const path=dressPaths(r).find(path=>path.some(p=>p.href===href));
      if(!path)continue;
      trail??=path.slice(0,path.findIndex(p=>p.href===href)+1);
      cards.push(recordCard(r));
    }
    if(trail){
      const leaf=trail.pop();
      const {label,town,native}=leaf;
      const wilamowice=native==='Wilamowice';
      const authority='https://gmina.wilamowice.pl/sites/default/files/2025/10/3181/Strategia_Gmina%20WIlamowice_24.07.pdf#page=24';
      const note=wilamowice?regionSection(id,'location','地理位置',
        '<p>维拉莫维采位于波兰西里西亚省别尔斯科县，是同名市镇的行政中心。<sup><a href="'+authority+'">[1]</a></sup></p>'+
        '<p>波兰民族服饰图集第 34 卷以当地服饰为题。<sup><a href="'+esc(town.url)+'">[2]</a></sup></p>'):'';
      return breadcrumbHTML(['地图','#/atlas'],...trail.map(p=>[p.label,p.href]),label)+
        '<h1>'+esc(label)+(native?' <small lang="pl">'+languageText(native,'pl')+'</small>':'')+'</h1>'+
        '<div class="mp-asset-links"><span class="ap-bookmark-tag">'+(leaf.type||(town?'城镇':'服饰文化地域'))+'</span></div>'+
        (leaf.code?polishLocator(leaf,town):'')+
        (wilamowice?'<dl class="ich-facts"><dt>TERYT</dt><dd><a href="https://bdl.stat.gov.pl/bdl/dane/teryt/jednostka/2855">2402094</a></dd></dl>':'')+
        note+regionSection(id,'related','相关条目',regionCardGrid(cards));
    }
  }
  const people=peopleById.get(id);
  if(people){
    const cards=records.filter(record=>record.ethnicities?.includes(id)).map(recordCard);
    return breadcrumbHTML(['地图','#/atlas'],[people.country,'#/region/'+people.region],people.name)
      +regionCover('japan',esc(people.name),`<p lang="en">${esc(people.native)}</p>`)
      +regionSection(id,'objects','相关馆藏',regionCardGrid(cards));
  }
  if(id.startsWith('world-tag-')||id.startsWith('world-subregion-')){
    const group=id.startsWith('world-subregion-');
    const node=regionByHref('#/region/'+id);
    if(node){
      const trail=regionTrail(node).slice(0,-1);
      const children=group?(data?.countries||[]).filter(c=>c.subRegionCode===id.slice(-3)).map(c=>({title:c.name,href:'#/region/'+worldCountryRoute(c)})):[];
      const entries=records.filter(r=>r._tagIds?.includes(node.id)||r.tagIds?.includes(node.id)||belongsTo(r,node.href)||dressPaths(r).flat().some(p=>p.href===node.href));
      return breadcrumbHTML(['地图','#/atlas'],...trail.map(p=>[p.label,p.href]),node.label)+'<h1>'+esc(node.label)+'</h1>'+
        (children.length?regionSection(id,'countries','国家与地区',regionCardGrid(children)):'')+
        regionSection(id,'related','相关条目',regionCardGrid(entries.map(recordCard)));
    }
  }
  if(id.startsWith('world-continent-')){
    const countries=(data?.countries||[]).filter(row=>row.regionCode===id.slice('world-continent-'.length));
    const children=countries.map(row=>({title:row.name,href:'#/region/'+worldCountryRoute(row)}));
    const areas=subregions.filter(s=>s.regionCode===id.slice(-3)).map(s=>({title:s.name,href:'#/region/world-subregion-'+s.code}));
    return '<h1>'+esc(countries[0]?.regionName||'大洲')+'</h1>'+(areas.length?regionSection(id,'areas','地理分区',regionCardGrid(areas)):'')+regionSection(id,'subregions','国家与地区',regionCardGrid(children))+
      regionSection(id,'local-entries','本地区收录条目',regionCardGrid(matchTechniques({region:id})));
  }
  const countryCode=id.slice(6,9),country=countryCode==='392'?japanMap:adminCountries[countryCode];
  if(country?.rows&&id.startsWith('world-'+countryCode+'-')){
    const division=country.rows.find(row=>row.id.toLowerCase()===id.slice(10));
    if(division){
      const href=divisionHref(countryCode,division);
      const place=division.id==='GB-SCT'&&places.find(p=>p.key===placeKey);
      if(place){
        const trail=placeTrail(place.key);
        const linked=accessibleTartans.filter(t=>placeTrail(t.place).some(p=>p.key===place.key));
        const children=places.filter(p=>p.parent===place.key);
        const key=id+'-'+place.key;
        return breadcrumbHTML(['地图','#/atlas'],[country.name,'#/region/world-826'],...trail.slice(0,-1).map(p=>[p.name,p.href]),place.name)+
          `<h1>${place.name}${place.parent||place.key==='Atholl'?' <small>'+place.key+'</small>':''}</h1><a href="${place.url}" target="_blank" rel="noopener">地名来源 ↗</a>`+
          (children.length?regionSection(key,'places','关联地点',regionCardGrid(children.map(p=>({title:p.name,href:p.href})))):'')+
          regionSection(key,'patterns','名称相关格纹',regionCardGrid(linked.map(t=>{
            const card=patternCard(t);
            return {title:card.label,href:card.href,cover:card.cover,category:t.place};
          })));
      }
      const local=records.filter(r=>belongsTo(r,href)).map(recordCard);
      local.push(...regionalStamps(id));
      local.push(...accessibleTartans.filter(t=>t.region&&t.region===division.id).map(t=>({...patternCard(t),title:t.name})));
      if(division.id==='GB-SCT')local.push({title:'苏格兰格纹 Tartan',category:'纹样',href:'#/asset/WW-PAT-SC-TARTAN',cover:'/assets/patterns/tartan/black-watch-277.webp'});
      return regionCover(country.key,esc(division.name),divisionNames(division),esc(division.id))+
        breadcrumbHTML(['地图','#/atlas'],[country.name,'#/region/world-'+countryCode],division.name)+
        `<dl class="ich-facts" aria-label="元数据"><dt>区域类型</dt><dd>${divisionType(country,division)}</dd><dt>${division.local||division.id==='AU-JBT'?'站内代码':'区划代码'}</dt><dd>${esc(division.id)}</dd><dt>档案编号</dt><dd>WW-GEO-${countryCode}-ADM1-${esc(division.id)}</dd></dl>`+
        (local.length?regionSection(id,'local-entries','本地区收录条目',regionCardGrid(local)):'')+
        (countryCode==='616'?polishDirectory(id,{id:division.id.toLowerCase(),code:division.id.slice(3),href},records):'')+
        (division.id==='GB-SCT'?regionSection(id,'places','关联地区',regionCardGrid(places.filter(p=>!p.parent).map(p=>({title:p.name,href:p.href}))))+regionSection(id,'tartan-places','以地名区分的格纹',regionCardGrid(
          accessibleTartans.filter(t=>t.place).map(t=>{
            const {label,href,cover}=patternCard(t);
            return {title:label,category:t.place,href,cover};
          }))):'');
    }
  }
  if(id.startsWith('world-392-'))return renderJapanDivision(id,records);
  if(!id.startsWith('world-'))return null;
  const code=id.slice(6),matched=data?.countries?.filter(row=>row.m49Codes.includes(code))||[];
  if(!matched.length)return `${breadcrumbHTML(['地图','#/atlas'],['世界地图','#/region/abroad'],'世界区域词条')}<h1>世界区域词条</h1><p class="rm-lead">这个 M49 区域尚未对应到当前比例尺的国家面。</p>`;
  const labels=[...new Set(matched.map(row=>row.name))];
  const row=matched[0],areaLabel=labels.join('、');
  const mapKey=({'156':'china','440':'lithuania'})[code]||country?.key||'world-'+row.m49Code;
  // The basemap shares one shape for these two directory entries.
  const names=row.m49Codes.includes('376')&&row.m49Codes.includes('275')
    ?[row,{isoAlpha2:'PS',isoAlpha3:'PSE'}]:[row];
  const entries=records.filter(record=>belongsTo(record,'#/region/'+id) || labels.includes(record.place));
  const children=id==='world-156'?(knowledge?.provinces||[]).map(row=>({title:row.name,href:'#/region/'+row.id})):[];
  const dressAreas=new Map();
  for(const record of records){
    for(const path of dressPaths(record)){
      if(path[0].href!=='#/region/'+id)continue;
      for(const p of path.slice(1))if(p.href.includes('-place-'))dressAreas.set(p.href,{title:p.label,href:p.href,category:p.town?'城镇':'服饰文化地域'});
    }
  }
  children.push(...dressAreas.values());
  if(adminCountries[code]){
    for(const row of country.rows)children.push({title:row.name,href:divisionHref(code,row),category:divisionType(country,row)});
  }
  const pictures=new Map(),local=relatedProps(id);
  const isKamon=record=>id==='world-392' && (record.blackSilk || record.collection_id==='jp_sakura');
  if(id==='world-112')local.push({...belarusRoot,href:'#/asset/'+belarusRoot.id,category:'纹样'});
  for(const p of regionalSymbols(id))local.push({title:p.title,cover:p.cover,href:'#/asset/'+p.id,category:'纹样'});
  if(entries.some(isKamon)){
    local.push({title:'家纹',href:'#/asset/jp-kamon',category:'纹样',cover:'/assets/patterns/sakura/14.png'});
  }
  for(const record of entries){
    if(isKamon(record))continue;
    if(record.category==='地区'){
      if(!record.region_parent_id){
        const layer=id==='world-440' && lithuaniaLayers[lithuaniaEntryLayer(record.id)];
        const card=recordCard(record);
        children.push({...card,category:layer?.name||card.category});
      }
    }else if(record.category==='图像' && !record.museumObject && plateImage(record)){
      const entry=plateImage(record);
      if(!pictures.has(entry.path))pictures.set(entry.path,plateFigure({plate:record,entry}));
    }else local.push(recordCard(record));
  }
  for(const node of nodes)for(const style of node.culturalStyles||[]){
    if(style.regionHref==='#/region/'+id)local.push({title:style.title,category:'节点样式',
      href:'#/asset/node-'+node.id+'?preset='+style.id,cover:style.image||node.image});
  }
  local.push(...matchTechniques({region:id}));
  local.push(...regionalStamps(id));
  const images=pictures.size?'<div class="ap-illustration-grid">'+[...pictures.values()].join('')+'</div>':'';
  const areas=new Map();
  for(const child of children){
    const key=child.category||'行政区划';
    if(!areas.has(key))areas.set(key,[]);
    areas.get(key).push(child);
  }
  const areaGrid=[...areas].map(([key,rows])=>(areas.size>1?'<h3>'+esc(key)+'</h3>':'')+regionCardGrid(rows)).join('');
  const groups=worldPeoples.filter(g=>g.region===id).map(g=>({title:g.name,href:'#/ethnic/'+g.id}));
  const catalog=(groups.length?regionSection(id,'peoples','民族',regionCardGrid(groups)):'')+
    (id==='world-392'?japanPrefecturesSection():regionSection(id,'subregions',areas.size>1?'地域索引':'下一级地区',areaGrid))+
    regionSection(id,'local-entries','本地区收录条目',regionCardGrid(local,new Set(pictures.keys()))+images);
  const cover=regionCover(esc(mapKey),esc(areaLabel),names.map(countryTitleNames).join(''));
  const sources=id==='world-440'?`<details class="region-map-sources"><summary>地图版本与来源</summary>${renderCredit('ethnic')}${renderCredit('county')}<a href="${lithuaniaCountyAtlas}">查看全国行政县地图</a></details>`:country?mapVersionSection(country,code,esc):'';
  return cover+breadcrumbHTML(['地图','#/atlas'],['世界地图','#/region/abroad'],areaLabel)+
    sources+catalog+(id==='world-440'?lithuaniaNameReferences():'')+
    '<div class="rm-actions"><a href="#/region/abroad" data-region="abroad">返回世界地图</a></div>';
}

export async function mountWorldMap(host,{onNavigate=id=>{location.hash=`#/region/${id}`;},currentId='',onRecovered}={}){
  const abort=new AbortController();let destroyed=false,frame=0,flight=null,resizeObserver=null,rows=[],paths=new Map(),topology=null,data=null;
  let viewBox={x:0,y:0,w:1000,h:560},targetViewBox={...viewBox},activeRegion='',multiSelect=false;
  const selectedCodes=new Set();
  host.innerHTML='<div class="rm-world-map-wrap"><div class="rm-world-tooltip" hidden></div><div class="rm-world-map-slot" aria-busy="true"><p class="rm-note">正在加载世界地图…</p></div><button type="button" class="rm-world-search-toggle" aria-label="搜索" aria-expanded="false" aria-controls="rm-world-controls"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.4"></circle><path d="m16 16 4.5 4.5"></path></svg></button></div><section id="rm-world-controls" class="rm-world-controls" aria-label="搜索与多选" hidden><div class="rm-world-control-row"><label class="rm-world-search-box"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.4"></circle><path d="m16 16 4.5 4.5"></path></svg><input class="rm-world-search" type="search" placeholder="查找国家或地区" aria-label="查找国家或地区"></label><button type="button" class="rm-world-multi" aria-pressed="false">多选</button></div><nav class="rm-world-list" aria-label="按大洲浏览国家与地区"></nav></section>';
  const $=selector=>host.querySelector(selector),slot=$('.rm-world-map-slot');
  const picker=document.createElement('label');
  picker.className='rm-world-source';
  picker.innerHTML='底图 <select aria-label="世界地图底图"><option value="detail">Natural Earth · 1:1000 万</option><option value="mnr">自然资源部 · 1:1 亿</option></select>';
  host.append(picker);
  const sourceSelect=picker.querySelector('select');
  const project=point=>{const [[minX,minY],[maxX,maxY]]=bounds;return [((point[0]-minX)/(maxX-minX))*1000,((maxY-point[1])/(maxY-minY))*560];};
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let bounds=[];
  function applyViewBox(box){viewBox=box;slot.querySelector('.rm-world-map')?.setAttribute('viewBox',`${box.x} ${box.y} ${box.w} ${box.h}`);}
  function stopFlight(){
    if(!flight)return;
    const {svg,animation}=flight;
    const matrix=getComputedStyle(svg).transform;
    const transform=matrix==='none'?new DOMMatrixReadOnly():new DOMMatrixReadOnly(matrix);
    const w=viewBox.w/transform.a,h=viewBox.h/transform.d;
    const visible={x:viewBox.x-transform.e*w/svg.clientWidth,y:viewBox.y-transform.f*h/svg.clientHeight,w,h};
    animation.cancel();flight=null;
    if(Number.isFinite(visible.x)&&Number.isFinite(visible.y))applyViewBox(visible);
  }
  function animateViewBox(next,duration=450){
    stopFlight();
    targetViewBox=next;
    const svg=slot.querySelector('.rm-world-map');
    if(!svg||!svg.clientWidth||!svg.clientHeight||reducedMotion.matches || Object.keys(next).every(k=>Math.abs(viewBox[k]-next[k])<.0001)){applyViewBox(next);return;}
    // Paint the extent covering both countries once. The compositor moves that image
    // between the two views, and at rest we paint the original vectors at full detail.
    const from=viewBox,x=Math.min(from.x,next.x),y=Math.min(from.y,next.y),aspect=from.w/from.h;
    const w=Math.max(Math.max(from.x+from.w,next.x+next.w)-x,(Math.max(from.y+from.h,next.y+next.h)-y)*aspect);
    const transform=box=>`translate3d(${(x-box.x)*svg.clientWidth/box.w}px,${(y-box.y)*svg.clientHeight/box.h}px,0) scale(${w/box.w})`;
    applyViewBox({x,y,w,h:w/aspect});
    const animation=svg.animate([{transform:transform(from)},{transform:transform(next)}],{duration,easing:'ease-out',fill:'both'});
    flight={svg,animation};
    animation.onfinish=()=>{if(flight?.animation===animation){applyViewBox(next);animation.cancel();flight=null;}};
  }
  function focusPaths(selectedPaths){
    const boxes=selectedPaths.map(path=>{try{return path.getBBox();}catch{return null;}}).filter(box=>box&&box.width>=0&&box.height>=0);
    if(!boxes.length)return;
    const left=Math.min(...boxes.map(box=>box.x)),top=Math.min(...boxes.map(box=>box.y)),right=Math.max(...boxes.map(box=>box.x+box.width)),bottom=Math.max(...boxes.map(box=>box.y+box.height));
    const width=Math.max(1,right-left),height=Math.max(1,bottom-top),zoom=Math.max(1,Math.min(80,1000/(width*1.55),560/(height*1.55)));
    const w=1000/zoom,h=560/zoom,centerX=(left+right)/2,centerY=(top+bottom)/2;
    animateViewBox({x:Math.max(-80,Math.min(1000-w+80,centerX-w/2)),y:Math.max(-50,Math.min(560-h+50,centerY-h/2)),w,h});
  }
  const rowRegionKey=row=>row.regionCode||'antarctica';
  function updateSelectionStyles(){
    for(const [code,path] of paths){
      path.classList.toggle('is-multi-selected',selectedCodes.has(code));
      path.classList.toggle('is-continent-selected',Boolean(activeRegion)&&path.dataset.regionCode===activeRegion&&(currentId==='abroad'||currentId.startsWith('world-continent-')));
      if(currentId===`world-${code}`)path.setAttribute('aria-current','page');else path.removeAttribute('aria-current');
    }
    host.querySelectorAll('.rm-world-country-button').forEach(button=>{
      const code=button.dataset.code;button.setAttribute('aria-pressed',String(selectedCodes.has(code)||currentId===`world-${code}`));
      button.classList.toggle('is-selected',selectedCodes.has(code)||currentId===`world-${code}`);
    });
    host.querySelectorAll('.rm-world-continent').forEach(button=>{button.setAttribute('aria-pressed',String(button.dataset.region===activeRegion));});
  }
  function renderRows(){
    const query=$('.rm-world-search').value.trim(),list=$('.rm-world-list');
    const filtered=rows.filter(row=>!query||row.name.includes(query)||row.subRegionName.includes(query)||row.regionName.includes(query));
    const groups=new Map();for(const row of filtered){const name=row.regionName||'南极洲';if(!groups.has(name))groups.set(name,[]);groups.get(name).push(row);}
    const names=[...groups.keys()].sort(compareContinents);
    list.innerHTML=names.length?names.map(name=>{
      const regionRow=rows.find(row=>(row.regionName||'南极洲')===name),regionCode=regionRow?rowRegionKey(regionRow):'';
      const countries=groups.get(name).sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'));
      return `<section class="rm-world-continent-group"><button type="button" class="rm-world-continent" data-region="${esc(regionCode)}" aria-pressed="${regionCode===activeRegion}">${esc(name)}<span>${countries.length}</span></button><div class="rm-world-country-list">${countries.map(row=>{const code=worldCountryRoute(row).slice(6),flag=countryFlagEmoji(row.isoAlpha2);return `<button type="button" class="rm-world-country-button ${selectedCodes.has(code)||currentId===worldCountryRoute(row)?'is-selected':''}" data-code="${esc(code)}" aria-pressed="${selectedCodes.has(code)||currentId===worldCountryRoute(row)}"><span class="rm-world-flag" aria-hidden="true">${flag}</span><span>${esc(row.name)}</span></button>`;}).join('')}</div></section>`;
    }).join(''):'<p class="rm-empty">没有匹配的国家或地区。</p>';
    updateSelectionStyles();
  }
  function select(id,{force=false}={}){
    const code=id.slice(6).split('-')[0];
    const row=rows.find(item=>item.m49Codes.includes(code));
    const route=row?worldCountryRoute(row):id;
    if(!force && route===currentId)return;
    currentId=route;
    const continent=id.startsWith('world-continent-')?id.slice(16):'';
    activeRegion=row?rowRegionKey(row):continent;
    updateSelectionStyles();
    if(row)focusPaths([paths.get(row.m49Code)]);
    else if(continent)focusPaths(rows.filter(row=>rowRegionKey(row)===continent).map(row=>paths.get(row.m49Code)));
    else animateViewBox({x:0,y:0,w:1000,h:560});
  }
  function chooseCountry(row){
    const code=row.m49Code,route=worldCountryRoute(row);
    hideTip();
    if(multiSelect){
      if(selectedCodes.has(code))selectedCodes.delete(code);else selectedCodes.add(code);
      currentId='abroad';activeRegion=rowRegionKey(row);updateSelectionStyles();
      focusPaths([paths.get(code)]);onNavigate('abroad');return;
    }
    select(route);onNavigate(route);
  }
  function chooseContinent(regionCode){
    const route='world-continent-'+regionCode;
    if(!multiSelect){select(route);onNavigate(route);return;}
    const matches=rows.filter(row=>rowRegionKey(row)===regionCode).map(row=>paths.get(row.m49Code));
    const allSelected=matches.every(path=>selectedCodes.has(path.dataset.worldCode));
    for(const path of matches){if(allSelected)selectedCodes.delete(path.dataset.worldCode);else selectedCodes.add(path.dataset.worldCode);}
    currentId='abroad';activeRegion=regionCode;updateSelectionStyles();focusPaths(matches);onNavigate('abroad');
  }
  function tip(row,path){const node=$('.rm-world-tooltip');node.textContent=row.name;node.hidden=false;path.classList.add('is-hovered');}
  function hideTip(path){if(path)path.classList.remove('is-hovered');$('.rm-world-tooltip').hidden=true;}
  function draw(){
    const countries=topology.objects['分国设色无底色'].geometries;
    const svg=svgEl('svg',{class:'rm-world-map',viewBox:`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`,role:'group','aria-label':'按国家和地区选择的世界地图'});
    const countryLayer=svgEl('g',{class:'rm-world-country-layer'}),borderLayer=svgEl('g',{class:'rm-world-border-layer','aria-hidden':'true'});
    let firstTap=null;
    const routes={'156':'#/atlas?country=china','392':'#/atlas?country=japan','440':lithuaniaCountyAtlas,...Object.fromEntries(Object.entries(adminCountries).map(([code,c])=>[code,'#/atlas?country='+c.key]))};
    // The camera may already have moved the first country away from the pointer.
    svg.addEventListener('click',event=>{
      if(multiSelect||!event.detail){firstTap=null;return;}
      if(firstTap&&performance.now()-firstTap.time<450&&Math.hypot(event.clientX-firstTap.x,event.clientY-firstTap.y)<8){
        event.preventDefault();event.stopPropagation();location.hash=firstTap.href;firstTap=null;return;
      }
      const href=routes[event.target.dataset.worldCode];
      firstTap=href?{href,time:performance.now(),x:event.clientX,y:event.clientY}:null;
    },{capture:true,signal:abort.signal});
    drawWorldContext(svg,topology,project,'#dce8df');
    for(const row of rows){
      const feature=countries[row.featureIndex],path=svgEl('path',{d:topologyGeometryPath(topology,feature,project),class:'rm-world-country',tabindex:0,role:'button','aria-label':`${row.name}，查看 M49 地域条目`,'data-world-code':row.m49Code,'data-region-code':rowRegionKey(row),'fill-rule':'evenodd'});
      path.addEventListener('pointerenter',()=>tip(row,path),{signal:abort.signal});path.addEventListener('pointerleave',()=>hideTip(path),{signal:abort.signal});
      path.addEventListener('focus',()=>{if(path.matches(':focus-visible'))tip(row,path);},{signal:abort.signal});path.addEventListener('blur',()=>hideTip(path),{signal:abort.signal});
      path.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();chooseCountry(row);},{signal:abort.signal});
      path.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();chooseCountry(row);}},{signal:abort.signal});
      path.style.setProperty('--overview-fill',overviewColor('world-'+row.m49Code));
      countryLayer.append(path);paths.set(row.m49Code,path);
    }
    drawWorldBorders(borderLayer,topology,project);
    svg.append(countryLayer,borderLayer);slot.replaceChildren(svg);slot.setAttribute('aria-busy','false');

    cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(!destroyed)host.classList.add('is-world-map-ready');});
  }
  async function changeMap(source){
    const loaded=await loadWorldMapData(source);
    if(destroyed)return;
    ({topology,data}=loaded);
    rows=data.countries;
    const [left,bottom,right,top]=topology.bbox;
    bounds=[[left,bottom],[right,top]];
    paths.clear();
    stopFlight();
    viewBox={x:0,y:0,w:1000,h:560};targetViewBox={...viewBox};
    draw();renderRows();
    if(currentId)select(currentId,{force:true});
    else if(activeRegion)focusPaths(rows.filter(row=>rowRegionKey(row)===activeRegion).map(row=>paths.get(row.m49Code)));
  }
  async function initialize(recovering=false){
    slot.setAttribute('aria-busy','true');
    if(recovering)slot.innerHTML='<p class="rm-note">正在加载世界地图…</p>';
    try{
      await changeMap('detail');if(destroyed)return;
      sourceSelect.addEventListener('change',async()=>{
        sourceSelect.disabled=true;
        const previous=topology.projection?'detail':'mnr';
        try{await changeMap(sourceSelect.value);}
        catch{sourceSelect.value=previous;picker.title='底图加载失败，请重试';}
        finally{sourceSelect.disabled=false;}
      },{signal:abort.signal});
      const toggle=$('.rm-world-search-toggle'),controls=$('.rm-world-controls'),search=$('.rm-world-search'),multiButton=$('.rm-world-multi');
      toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));controls.hidden=!open;if(open)search.focus();},{signal:abort.signal});
      multiButton.addEventListener('click',()=>{multiSelect=!multiSelect;multiButton.setAttribute('aria-pressed',String(multiSelect));multiButton.classList.toggle('is-active',multiSelect);},{signal:abort.signal});
      search.addEventListener('input',renderRows,{signal:abort.signal});
      $('.rm-world-list').addEventListener('click',event=>{const country=event.target.closest('.rm-world-country-button');if(country){const row=rows.find(item=>item.m49Code===country.dataset.code);if(row)chooseCountry(row);return;}const continent=event.target.closest('.rm-world-continent');if(continent)chooseContinent(continent.dataset.region);},{signal:abort.signal});
      document.addEventListener('pointerdown',event=>{if(!host.contains(event.target)){toggle.setAttribute('aria-expanded','false');controls.hidden=true;}},{signal:abort.signal});
      host.addEventListener('keydown',event=>{if(event.key==='Escape'&&!controls.hidden){toggle.setAttribute('aria-expanded','false');controls.hidden=true;toggle.focus();}},{signal:abort.signal});
      slot.addEventListener('wheel',event=>{
        event.preventDefault();const svg=slot.querySelector('.rm-world-map');if(!svg)return;
        const rect=slot.getBoundingClientRect(),base=targetViewBox,px=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width)),py=Math.max(0,Math.min(1,(event.clientY-rect.top)/svg.clientHeight));
        const zoom=Math.max(1,Math.min(80,1000/base.w*Math.exp(-event.deltaY*.001))),w=1000/zoom,h=560/zoom,anchorX=base.x+px*base.w,anchorY=base.y+py*base.h;
        animateViewBox({x:anchorX-px*w,y:anchorY-py*h,w,h},240);
      },{passive:false,signal:abort.signal});
      resizeObserver=new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(!destroyed)host.classList.add('is-world-map-ready');});});resizeObserver.observe(slot);
      if(recovering)onRecovered?.();
    }catch(error){if(error.name!=='AbortError'&&!destroyed){slot.innerHTML='<div class="rm-error">世界地图加载失败，请检查本地数据后重试。<button class="rm-world-retry" type="button">重新加载</button></div>';slot.setAttribute('aria-busy','false');$('.rm-world-retry').addEventListener('click',()=>initialize(true),{signal:abort.signal});}}
  }
  await initialize();
  return {get data(){return data;},select,destroy(){destroyed=true;cancelAnimationFrame(frame);flight?.animation.cancel();flight=null;resizeObserver?.disconnect();abort.abort();host.replaceChildren();}};
}
