const NS='http://www.w3.org/2000/svg';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const countryRoute=code=>`world-${code}`;

export async function loadWorldMapData(){
  const [topologyResponse,dataResponse]=await Promise.all([
    fetch(new URL('./world-map.topo.json',import.meta.url)),
    fetch(new URL('./world-m49.json',import.meta.url)),
  ]);
  if(!topologyResponse.ok||!dataResponse.ok)throw new Error('世界地图数据加载失败');
  const [topology,data]=await Promise.all([topologyResponse.json(),dataResponse.json()]);
  validateWorldMapData(topology,data);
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
function arcPoints(topology,reference){
  const index=reference<0?~reference:reference,arc=topology.arcs[index];
  if(!arc)throw new Error(`世界地图弧段不存在：${index}`);
  return reference<0?[...arc].reverse():arc;
}
function ringPath(topology,ring,project){
  const points=[];
  for(const reference of ring){const arc=arcPoints(topology,reference);points.push(...(points.length?arc.slice(1):arc));}
  if(!points.length)return '';
  return points.map((point,index)=>{const [x,y]=project(point);return `${index?'L':'M'}${x.toFixed(2)},${y.toFixed(2)}`;}).join(' ')+'Z';
}
export function topologyGeometryPath(topology,geometry,project=point=>point){
  if(!geometry)return '';
  const polygons=geometry.type==='Polygon'?[geometry.arcs]:geometry.type==='MultiPolygon'?geometry.arcs:[];
  return polygons.map(polygon=>polygon.map(ring=>ringPath(topology,ring,project)).filter(Boolean).join(' ')).filter(Boolean).join(' ');
}
function lineGeometryPath(topology,geometry,project){
  const lines=geometry.type==='LineString'?[geometry.arcs]:geometry.type==='MultiLineString'?geometry.arcs:[];
  return lines.map(line=>{
    const points=[];for(const reference of line){const arc=arcPoints(topology,reference);points.push(...(points.length?arc.slice(1):arc));}
    return points.map((point,index)=>{const [x,y]=project(point);return `${index?'L':'M'}${x.toFixed(2)},${y.toFixed(2)}`;}).join(' ');
  }).filter(Boolean).join(' ');
}

export function worldCountryRoute(row){return countryRoute(row.m49Code);}
export function renderWorldArticle(id,data){
  if(!id.startsWith('world-'))return null;
  const code=id.slice(6),matched=data?.countries?.filter(row=>row.m49Codes.includes(code))||[];
  if(!matched.length)return `<div class="rm-eyebrow">World region · M49</div><h1>世界区域词条</h1><p class="rm-lead">这个 M49 区域尚未对应到当前比例尺的国家面。</p>`;
  const labels=[...new Set(matched.map(row=>row.name))];
  const row=matched[0],areaLabel=labels.join('、');
  const codes=[...new Set(matched.flatMap(item=>item.m49Codes))];
  return `<nav class="rm-breadcrumb" aria-label="词条路径"><a href="#/region/abroad" data-region="abroad">世界地图</a><span>/</span><span>${esc(areaLabel)}</span></nav><div class="rm-eyebrow">World region · UN M49</div><h1>${esc(areaLabel)}</h1><p class="rm-lead">${esc(row.regionName||'世界')} · ${esc(row.subRegionName||'区域未细分')}${row.intermediateRegionName?` · ${esc(row.intermediateRegionName)}`:''}</p><dl class="rm-world-facts"><dt>M49 编码</dt><dd>${codes.map(esc).join('、')}</dd>${row.isoAlpha3?`<dt>ISO 3166-1 alpha-3</dt><dd>${esc(row.isoAlpha3)}</dd>`:''}</dl><section class="rm-knowledge-section"><h2>资料状态</h2><p>该国家或地区已进入世界区域词表。民族、地域文化与服饰内容可在后续资料建设中按需补充。</p></section><div class="rm-actions"><a href="#/region/abroad" data-region="abroad">返回世界地图</a></div>`;
}

export async function mountWorldMap(host,{onNavigate=id=>{location.hash=`#/region/${id}`;},currentId=''}={}){
  const abort=new AbortController();let destroyed=false,frame=0,resizeObserver=null,rows=[],paths=new Map(),topology=null,data=null;
  host.innerHTML='<div class="rm-world-map-wrap"><div class="rm-world-tooltip" hidden></div><div class="rm-world-map-slot" aria-busy="true"><p class="rm-note">正在加载世界地图…</p></div></div><div class="rm-world-controls"><label>按 M49 大区筛选<select class="rm-world-region"><option value="">全部大区</option></select></label><label>查找国家或地区<input class="rm-world-search" type="search" placeholder="输入中文名称" aria-label="查找国家或地区"></label><nav class="rm-world-list" aria-label="世界国家与地区"></nav></div>';
  const $=selector=>host.querySelector(selector),slot=$('.rm-world-map-slot');
  const project=point=>{const [[minX,minY],[maxX,maxY]]=bounds;return [((point[0]-minX)/(maxX-minX))*1000,((maxY-point[1])/(maxY-minY))*560];};
  let bounds=[];
  function renderRows(){
    const query=$('.rm-world-search').value.trim(),region=$('.rm-world-region').value;
    const filtered=rows.filter(row=>(!region||row.regionCode===region)&&(!query||row.name.includes(query)||row.subRegionName.includes(query)||row.regionName.includes(query)));
    $('.rm-world-list').innerHTML=filtered.length?filtered.map(row=>`<a href="#/region/${worldCountryRoute(row)}" data-region="${worldCountryRoute(row)}" ${currentId===worldCountryRoute(row)?'aria-current="page"':''}><span>${esc(row.name)}</span><small>${esc(row.subRegionName||row.regionName||'南极洲')}</small></a>`).join(''):'<p class="rm-empty">没有匹配的国家或地区。</p>';
  }
  function select(id){
    currentId=id;
    for(const [code,path] of paths){const selected=id===`world-${code}`;if(selected)path.setAttribute('aria-current','page');else path.removeAttribute('aria-current');}
    host.querySelectorAll('.rm-world-list [data-region]').forEach(link=>{if(link.dataset.region===id)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
  }
  function tip(row,path){const node=$('.rm-world-tooltip');node.textContent=`${row.name} · ${row.regionName||'南极洲'}`;node.hidden=false;path.classList.add('is-hovered');}
  function hideTip(path){if(path)path.classList.remove('is-hovered');$('.rm-world-tooltip').hidden=true;}
  function draw(){
    const countries=topology.objects['分国设色无底色'].geometries;
    const svg=svgEl('svg',{class:'rm-world-map',viewBox:'0 0 1000 560',role:'group','aria-label':'按国家和地区选择的世界地图'});
    const countryLayer=svgEl('g',{class:'rm-world-country-layer'}),borderLayer=svgEl('g',{class:'rm-world-border-layer','aria-hidden':'true'});
    for(const row of rows){
      const feature=countries[row.featureIndex],path=svgEl('path',{d:topologyGeometryPath(topology,feature,project),class:'rm-world-country',tabindex:0,role:'button','aria-label':`${row.name}，${row.regionName||'南极洲'}，查看 M49 地域条目`,'data-world-code':row.m49Code,'data-region':worldCountryRoute(row),'fill-rule':'evenodd'});
      path.addEventListener('pointerenter',()=>tip(row,path),{signal:abort.signal});path.addEventListener('pointerleave',()=>hideTip(path),{signal:abort.signal});
      path.addEventListener('focus',()=>{if(path.matches(':focus-visible'))tip(row,path);},{signal:abort.signal});path.addEventListener('blur',()=>hideTip(path),{signal:abort.signal});
      path.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onNavigate(worldCountryRoute(row));}},{signal:abort.signal});
      countryLayer.append(path);paths.set(row.m49Code,path);
    }
    for(const layerName of ['已定国界','未定国界','地区界','停火线、军事分界线','克什米尔地区','英国阿根廷争议地区']){
      const geometries=topology.objects[layerName]?.geometries||[];
      for(const geometry of geometries){const d=lineGeometryPath(topology,geometry,project);if(d)borderLayer.append(svgEl('path',{d,class:`rm-world-border rm-world-border-${layerName==='未定国界'?'uncertain':layerName==='停火线、军事分界线'?'ceasefire':layerName==='地区界'||layerName==='克什米尔地区'?'region':'national'}`}));}
    }
    svg.append(countryLayer,borderLayer);slot.replaceChildren(svg);slot.setAttribute('aria-busy','false');
    if(currentId)select(currentId);
    cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(!destroyed)host.classList.add('is-world-map-ready');});
  }
  try{
    ({topology,data}=await loadWorldMapData());if(destroyed)return {select,destroy(){}};
    rows=data.countries;bounds=topology.bbox?[[topology.bbox[0],topology.bbox[1]],[topology.bbox[2],topology.bbox[3]]]:[[-1.65,-1.04],[1.65,1.04]];
    const regionSelect=$('.rm-world-region');for(const region of data.regions){const option=document.createElement('option');option.value=region.code;option.textContent=region.name;regionSelect.append(option);}
    regionSelect.addEventListener('change',renderRows,{signal:abort.signal});$('.rm-world-search').addEventListener('input',renderRows,{signal:abort.signal});
    draw();renderRows();resizeObserver=new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(!destroyed)host.classList.add('is-world-map-ready');});});resizeObserver.observe(slot);
  }catch(error){if(error.name!=='AbortError'&&!destroyed){slot.innerHTML='<div class="rm-error">世界地图加载失败，请检查本地数据后重试。<button class="rm-world-retry" type="button">重新加载</button></div>';slot.setAttribute('aria-busy','false');$('.rm-world-retry').addEventListener('click',()=>location.reload(),{signal:abort.signal});}}
  return {data,select,destroy(){destroyed=true;cancelAnimationFrame(frame);resizeObserver?.disconnect();abort.abort();host.replaceChildren();}};
}
