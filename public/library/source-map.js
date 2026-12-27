import {localityEntries} from './liangshan-regions.js';
import {localityMapHref,sichuanDivision,mountDivisionMap} from './sichuan-divisions.js';
import {regionHeading} from './catalog-headings.js';
import {installMapInfo} from './map-information.js';
import {geometryPath} from './region-map.js';

export function sourceMap(record){
  const source=record?.source;
  const places=source?.places ?? (source?.regionHref?[{href:source.regionHref}]:[]);
  const groups=new Map();
  for(const place of places){
    const key=place.href?.split('/').pop();
    const locality=localityEntries.find(row=>row.id===key);
    const id=place.regionId ?? (locality?localityMapHref(locality.name)?.split('/').pop():key);
    const parent=sichuanDivision(id)?.parent;
    if(!parent)continue;
    if(!groups.has(parent))groups.set(parent,new Set());
    groups.get(parent).add(String(id));
  }
  if(!groups.size)return '';
  return '<section class="ap-source-map" aria-label="来源地区定位">'+[...groups].map(([parent,ids])=>{
    const prefix=ids.size>1?sichuanDivision(parent).name+' · ':'';
    const links=[...ids].map(id=>`<a href="#/region/${id}">${prefix?sichuanDivision(id).name:regionHeading(id)}</a>`);
    return `<figure class="sc-division-map" data-sc-group="${parent}" data-sc-selected="${[...ids].join(' ')}"><div data-sc-shapes role="status">正在读取地区边界…</div><figcaption>${prefix}${links.join('、')}</figcaption></figure>`;
  }).join('')+'</section>';
}
export function mountSourceMaps(root){
  for(const figure of root.querySelectorAll('.ap-source-map figure')){
    if(figure.closest('[data-distribution-map]'))installMapInfo(figure);
    mountDivisionMap(figure,geometryPath);
  }
}
