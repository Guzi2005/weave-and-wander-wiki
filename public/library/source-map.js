import {localityEntries} from './liangshan-regions.js';
import {localityMapHref,sichuanDivision,mountDivisionMap} from './sichuan-divisions.js';
import {regionHeading} from './catalog-headings.js';
import {geometryPath} from './region-map.js';

export function sourceMap(record){
  const source=record?.source;
  const places=source?.places ?? (source?.regionHref?[{href:source.regionHref}]:[]);
  const ids=new Set();
  for(const place of places){
    const key=place.href?.split('/').pop();
    const locality=localityEntries.find(row=>row.id===key);
    const id=place.regionId ?? (locality?localityMapHref(locality.name)?.split('/').pop():key);
    if(sichuanDivision(id)?.parent)ids.add(id);
  }
  if(!ids.size)return '';
  return '<section class="ap-source-map" aria-label="来源地区定位">'+[...ids].map(id=>{
    const {parent}=sichuanDivision(id);
    return `<figure class="sc-division-map" data-sc-group="${parent}" data-sc-selected="${id}"><div data-sc-shapes role="status">正在读取地区边界…</div><figcaption><a href="#/region/${id}">${regionHeading(id)}</a></figcaption></figure>`;
  }).join('')+'</section>';
}
export function mountSourceMaps(root){
  for(const figure of root.querySelectorAll('.ap-source-map figure'))mountDivisionMap(figure,geometryPath);
}
