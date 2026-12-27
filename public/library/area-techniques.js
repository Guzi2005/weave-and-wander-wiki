import {placesIn,locality,localWorks} from './localities.js';
import {chinaChildren,chinaDivision} from './china-prefectures.js';
import {regionalStamps} from './stamps/catalog.js';
import {belongsTo,recordCard,regionCardGrid,regionSection} from './region-entry-cards.js';
import {sichuanChildren} from './sichuan-divisions.js';
import {guizhouChildren,guizhouDivision,townsIn} from './guizhou-divisions.js';
import {divisions,divisionById,matchTechniques} from './technique-catalog.js';
const escape=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export function areaTechniques(id){
  const rows=matchTechniques(id.startsWith('ethnic-')?{ethnic:id}:{region:id});
  const stamps=regionalStamps(id);
  const images=stamps.length?regionSection(id,'stamps','相关邮票',regionCardGrid(stamps)):'';
  return images+(rows.length?'<section><h2>相关技艺</h2>'+rows.map(row=>'<a href="'+row.href+'">'+escape(row.title)+'</a>').join('、')+'</section>':'');
}
export function domesticDirectory(id,knowledge,records){
  const children=id==='china' ? knowledge.provinces :
    [...placesIn(id),...chinaChildren(id),...sichuanChildren(id),...guizhouChildren(id),...divisions.filter(row=>row.parent===id && row.local),
     ...townsIn(id).map(town=>({id:town.id,name:town.name}))];
  const href='#/region/'+id;
  const place=knowledge?.provinceMap.get(id)?.name || divisionById.get(id)?.name || guizhouDivision(id)?.name || chinaDivision(id)?.name;
  const assets=records.filter(row=>belongsTo(row,href)||row.regionId===id||row._tagIds?.includes(id)||
    (place && row.place===place));
  const areas=[...new Map(children.map(row=>[row.id,row])).values()].map(row=>({title:row.name,href:'#/region/'+row.id}));
  for(const row of assets.filter(row=>row.category==='地区'))areas.push(recordCard(row));
  const entries=assets.filter(row=>row.category!=='地区').map(recordCard);
  entries.push(...localWorks(id));
  entries.push(...matchTechniques({region:id}),...regionalStamps(id));
  return (areas.length||(!chinaDivision(id)&&!locality(id))?regionSection(id,'subregions',placesIn(id).length&&id!=='330281'?'相关地区':'下一级地区',regionCardGrid(areas)):'')+
    regionSection(id,'local-entries','本地区收录条目',regionCardGrid(entries));
}
export function divisionArticle(id){
  const row=divisionById.get(id);
  if(!row?.local)return '';
  const parent=divisionById.get(row.parent);
  return '<nav aria-label="上级地域"><a href="#/region/'+encodeURIComponent(parent.id)+'">'+escape(parent.name)+'</a></nav><h1>'+escape(row.name)+'</h1>';
}
