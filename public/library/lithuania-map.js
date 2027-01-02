import {installMapInfo} from './map-information.js';
import {lemOrigin} from './lem-origins.js';
import {recordHref} from './geography.js';
import {additionalNames,languageText,referenceUrl,webReference} from './web-reference.js';
const ethnicIds=new Set(['AUKSTAITIJA','ZEMAITIJA','SUVALKIJA','DZUKIJA','MINOR']);
const countyIds=new Set(['AL','KU','KL','MR','PN','SA','TA','TE','UT','VL']);
export const lithuaniaLayers={
  ethnic:{
    name:'民族志区域',source:'EKGT',
    attribution:'立陶宛民族文化保护委员会（EKGT）2025 年核准图，边界采用 2025 年 3 月空间数据，另叠加区域公园范围',
    file:'lithuania-ethnography.geo.json'},
  county:{name:'行政县',file:'lithuania-counties.geo.json'}
};
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cache=new Map();
export function loadLithuaniaLayer(layer){
  if(!cache.has(layer)){
    // The versioned JS mirror does not contain dynamically selected map files.
    const url=new URL('/library/'+lithuaniaLayers[layer].file,import.meta.url);
    cache.set(layer,fetch(url).then(response=>{
      if(!response.ok)throw Error('地图无法加载');
      return response.json();
    }).catch(error=>{cache.delete(layer);throw error;}));
  }
  return cache.get(layer);
}
export function lithuaniaEntryLayer(id){
  const origin=lemOrigin(id);
  if(origin)return origin.layer;
  if(id.startsWith('WW-4DC-LT-')&&ethnicIds.has(id.slice(10)))return 'ethnic';
  if(id.startsWith('WW-LT-COUNTY-')&&countyIds.has(id.slice(13)))return 'county';
  return '';
}
const ekgt='https://ekgt.lt/etnografiniai-regionai/zemelapis/';
const ethnicSource='https://data.gov.lt/datasets/2949/';
const countySource='https://www.arcgis.com/home/item.html?id=130d0bc3cf144fa5a09ea800b64bcc6d';
function mapReference(url,title,passage=''){
  return `<a href="${esc(referenceUrl({url,passage}))}" target="_blank" rel="noopener noreferrer">${languageText(title,'lt')} ↗</a>`;
}
const euProfile='https://european-union.europa.eu/principles-countries-history/eu-countries/lithuania_';
const countryNames=[{lang:'lt',text:'Lietuva'},{lang:'en',text:'Lithuania'}];
export const lithuaniaNames=()=>additionalNames('立陶宛',countryNames);
export function lithuaniaNameReferences(){
  const rows=countryNames.map(({lang,text})=>webReference({
    author:lang==='lt'?'Europos Sąjunga':'European Union',title:text,language:lang,accessed:'2026-12-04',url:euProfile+lang
  }));
  return '<section class="rm-knowledge-section entry-references" data-toc-title="资料来源"><h2>资料来源</h2><ol>'+rows.map(row=>'<li>'+row+'</li>').join('')+'</ol></section>';
}
export function lithuaniaLayerLabel(key){
  const {name,source}=lithuaniaLayers[key];
  return source ? name+'（'+source+'）' : name;
}
export function renderLithuaniaMap(){
  const buttons=Object.entries(lithuaniaLayers).map(([key,{attribution}])=>{
    const title=attribution ? ` title="${esc(attribution)}"` : '';
    return `<button type="button" aria-pressed="${key==='ethnic'}" data-lt-layer="${key}"${title}>${lithuaniaLayerLabel(key)}</button>`;
  });
  return `<section class="rm-knowledge-section lt-country-map" data-toc-title="立陶宛地区地图"><h2>立陶宛地区地图</h2><div class="lt-map-switch" role="group" aria-label="地图图层">${buttons.join('')}</div><div data-lt-content aria-live="polite"></div></section>`;
}
export function renderCredit(layer){
  if(layer==='ethnic'){
    return `<p class="lt-map-note">相邻民族志区域之间常有 10–15 公里宽的文化过渡带。维尔纽斯和考纳斯市区依照原图留白。委员会说明中列出的例外包括维尔纽斯的 Pavilnių、Verkių 区域公园和考纳斯市内的 Kauno marių 区域公园部分。</p><p class="lt-map-credit">保护区边界取自 <a href="https://services.arcgis.com/xyrPaheAKnQkwhNT/arcgis/rest/services/Lietuvos_saugomos_teritorijos_WFL1/FeatureServer/1" target="_blank" rel="noopener noreferrer">Regioniniai parkai</a>。民族志区域界线取自 Etninės kultūros globos taryba. ${mapReference(ethnicSource,'Lietuvos etnografiniai regionai')} [地理数据]. Viešoji įstaiga Statybos sektoriaus vystymo agentūra, 2025-03-04 [引用日期 2026-12-04].</p><p class="lt-map-credit"><a href="#/research/institutions/entries/ekgt">立陶宛民族文化保护委员会</a>于 2025-05-13核准更新图，修订了基层行政界线与地名。Etninės kultūros globos taryba. ${mapReference(ekgt,'Lietuvos etnografinių regionų žemėlapis','2025 m. gegužės 13 dienos EKGT nutarimu patvirtintas')} [地图/在线]. 2025-05-13 [引用日期 2026-12-04].</p>`;
  }
  return `<p class="lt-map-credit">VĮ Registrų centras, Adresų registras. ${mapReference(countySource,'Lietuvos Respublikos apskritys')} [地理数据]. UAB „Hnit Baltic“, 2026-03 [引用日期 2026-12-04]. CC BY 4.0.</p>`;
}
const project=([lon,lat])=>[((lon-20.8)*92+9).toFixed(2),((56.50-lat)*160+8).toFixed(2)];
function pathForGeometry(geometry){
  const polygons=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates;
  return polygons.flatMap(polygon=>polygon.map(ring=>ring.map((xy,i)=>(i?'L':'M')+project(xy).join(' ')).join('')+'Z')).join('');
}
export function lithuaniaSwatch(layer,index){
  return 'lt-swatch-'+index;
}
export function renderLithuaniaFeatures(features,layer,selected='',origin=lemOrigin(selected)){
  if(origin)selected=origin.area;
  const label=lithuaniaLayers[layer].name;
  let marker='',credit='';
  if(origin?.point){
    const {lat,lng,href,updated}=origin.point;
    const [x,y]=project([lng,lat]);
    marker=`<a href="${href}" target="_blank" rel="noopener noreferrer" aria-label="查看产地地名资料"><title>${esc(origin.place)}</title><circle cx="${x}" cy="${y}" r="11" fill="#ad394c" stroke="#fff" stroke-width="4"/></a>`;
    credit=`<br>聚落位置取自 <a href="${href}" target="_blank" rel="noopener noreferrer">GeoNames</a>（${updated}，<a href="https://www.geonames.org/export/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>），仅标示村镇位置。`;
  }
  let legend='';
  if(origin?.locations){
    for(const {role,place,lat,lng,geoId} of origin.locations){
      if(!geoId)continue;
      const [x,y]=project([lng,lat]);
      const label=esc(role+'　'+place),href='https://www.geonames.org/'+geoId+'/';
      const color=legend?'#175a78':'#ad394c';
      marker+=`<a href="${href}" target="_blank" rel="noopener noreferrer" aria-label="${label}"><title>${label}</title><circle cx="${x}" cy="${y}" r="11" fill="${color}" stroke="white" stroke-width="4"/></a>`;
      legend+=`<p class="lt-map-caption"><a href="${href}" target="_blank" rel="noopener noreferrer"><svg width="14" height="12" aria-hidden="true"><circle cx="5" cy="6" r="4.5" fill="${color}"/></svg>${label}</a></p>`;
    }
    credit='<br>地名据 LIMIS 馆录。图中标记为市、村参考点，坐标见图例链接 GeoNames（<a href="https://www.geonames.org/export/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>）。';
  }
  const shapes=features.map(({geometry,properties:{id,name,nativeName,protected:isPark}},index)=>{
    const path=`<path fill-rule="evenodd" d="${pathForGeometry(geometry)}"></path>`;
    if(isPark)return `<g class="lt-map-park"><title>${esc(name)}</title>${path}</g>`;
    if(!id)return `<g class="lt-map-excluded"><title>${esc(name)}</title>${path}</g>`;
    return `<a class="lt-map-area ${lithuaniaSwatch(layer,index)}" href="${recordHref(id)}" ${selected===id?'aria-current="page"':''} aria-label="${esc(name+'（'+nativeName+'）')}"><title>${esc(name+'（'+nativeName+'）')}</title>${path}</a>`;
  }).join('');
  const svg=`<svg class="lt-map-svg" viewBox="0 0 585 449" role="group" aria-label="立陶宛${label}地图">${shapes}${marker}</svg>`;
  if(origin&&!selected){
    return svg+'<p class="lt-map-caption">'+esc(origin.role)+'　'+esc(origin.place)+'</p>'+
      '<a class="lt-map-parent" href="#/region/world-440?layer=counties">立陶宛行政县地图</a><figcaption>'+renderCredit(layer)+'</figcaption>';
  }
  if(selected){
    const current=features.find(f=>f.properties.id===selected);
    if(!current)return '';
    if(origin){
      const context=origin.role||(origin.point?'产地':origin.county?'产地所在县':'可能的产地');
      const name=origin.point?origin.place:origin.county||origin.place;
      const source=origin.county
        ?`行政县界取自 <a href="${countySource}" target="_blank" rel="noopener noreferrer">Registrų centras</a>（2026-03，CC BY 4.0）`
        :`民族志区域取自 <a href="${ekgt}" target="_blank" rel="noopener noreferrer">EKGT</a>（2025-05-13 核准）`;
      const caption=legend||`<p class="lt-map-caption ${lithuaniaSwatch(layer,features.indexOf(current))}"><i></i>${context}　${esc(name)}</p>`;
      return `${svg}${caption}
        <a class="lt-map-parent" href="#/region/world-440${layer==='county'?'?layer=counties':''}">立陶宛${label}地图</a>
        <figcaption>${source}${credit}</figcaption>`;
    }
    return `${svg}<p class="lt-map-caption ${lithuaniaSwatch(layer,features.indexOf(current))}"><i></i>${esc(current.properties.name)}</p>`;
  }
  const rows=features.filter(f=>f.properties.id).map(({properties:{id,name,nativeName}},index)=>`<li><a class="${lithuaniaSwatch(layer,index)}" href="${recordHref(id)}"><i></i><span>${esc(name)}<small>${languageText(nativeName,'lt')}</small></span></a></li>`).join('');
  return `${svg}<ul class="lt-map-legend">${rows}</ul>${renderCredit(layer)}`;
}
export function loadInto(element,layer,id='',origin=lemOrigin(id)){
  element.dataset.ltVisible=layer;
  element.innerHTML='<p class="lt-map-note" role="status">正在加载地区地图…</p>';
  loadLithuaniaLayer(layer).then(data=>{
    if(element.dataset.ltVisible!==layer)return;
    element.innerHTML=renderLithuaniaFeatures(data.features,layer,id,origin);
    if(origin)installMapInfo(element);
  }).catch(()=>{
    if(element.dataset.ltVisible!==layer)return;
    const retry=document.createElement('button');
    retry.type='button';retry.textContent='重新加载地区地图';
    retry.onclick=()=>loadInto(element,layer,id,origin);
    element.replaceChildren(retry);
  });
}
export function mountLithuaniaCountry(article,signal){
  const panel=article.querySelector('.lt-country-map');
  if(!panel)return;
  const content=panel.querySelector('[data-lt-content]');
  const select=layer=>{
    panel.querySelectorAll('[data-lt-layer]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.ltLayer===layer)));
    loadInto(content,layer);
  };
  panel.addEventListener('click',event=>{
    const button=event.target.closest('[data-lt-layer]');
    if(!button)return;
    const layer=button.dataset.ltLayer;
    const [route,search]=location.hash.split('?');
    const query=new URLSearchParams(search);
    if(layer==='county')query.set('layer','counties');else query.delete('layer');
    history.replaceState(history.state,'',route+(query.size?'?'+query:''));
    select(layer);
  },{signal});
  select(new URLSearchParams(location.hash.split('?')[1]).get('layer')==='counties'?'county':'ethnic');
}
export function mountLithuaniaCover(article,id,layer){
  if(lemOrigin(id)||article.querySelector('.region-cover-map'))return false;
  const header=document.createElement('header');
  header.className='region-cover lt-region-cover';
  header.innerHTML=`<div class="region-cover-legend" aria-label="图例"></div>
    <div class="region-cover-map" data-cover-country="lithuania" data-cover-division="${esc(id)}" data-cover-layer="${layer}" aria-busy="true"></div>
    <div class="region-cover-switch"></div>`;
  article.prepend(header);
  return true;
}
export function mountLithuaniaLocation(body,id,layer){
  const figure=document.createElement('figure');
  figure.className='lt-map-location';figure.setAttribute('aria-label','在立陶宛的位置');
  body.append(figure);loadInto(figure,layer,id);
}
