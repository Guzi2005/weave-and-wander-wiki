import {cardSets,cardPicture} from './playing-cards.js';
import {cardPlaces} from './card-places.js';

import {breadcrumbHTML} from './breadcrumb.js';
import {regionCover} from './region-cover.js';
import {esc,recordCard,regionCardGrid,regionSection} from './region-entry-cards.js';
import {wearableSection} from './ethnic-research.js';
import {estoniaHref,parishPrefix,simunaParts} from './estonian-locality.js';

let directory;
export async function loadParishes(){
  if(directory)return directory;
  const response=await fetch('/library/estonia-parishes.geo.json');
  if(!response.ok)throw Error('无法读取历史教区');
  const {features}=await response.json();
  directory=new Map(features.map(({properties:p})=>[p.id,p]));
  return directory;
}

function parishCards(id){
  const place=cardPlaces.find(p=>p.href==='#/region/'+id);
  if(!place)return '';
  const deck=cardSets.find(s=>s.id==='ethnographic');
  const faces=deck.faces.filter(pic=>pic.depicted.includes(place.id));
  const cards=faces.map(pic=>'<a class="region-entry-card" href="'+esc(pic.href)+'">'+
    cardPicture(pic,true)+'<span>'+esc(pic.title)+'</span><small>'+esc(deck.title)+'</small></a>');
  return cards.length?regionSection(id,'cards','相关卡牌','<div class="region-entry-grid">'+cards.join('')+'</div>'):'';
}

export function parishArticle(area,records,nodes){
  const id=parishPrefix+area.id;
  const local=records.filter(r=>(r.source?.parish??(r.collection_id==='simuna'?'simuna':null))===area.id);
  const ids=new Set(local.map(r=>r.id));
  const images=local.filter(r=>r.category==='图像').map(recordCard);
  const related=nodes.filter(n=>ids.has(n.record_id));
  const look=related.find(n=>n.id==='simuna');
  const parts=look?simunaParts.map(key=>nodes.find(n=>n.id===key)).filter(Boolean):[];
  const card=n=>({title:n.label,cover:n.image,href:'#/asset/node-'+n.id});
  const extra=related.filter(n=>n!==look&&!parts.includes(n)).map(card);
  const native=area.nativeName?'<p lang="et">'+esc(area.nativeName)+'</p>':'';
  return regionCover('estonia',esc(area.name),native,'',esc(area.id))+
    breadcrumbHTML(['地图','#/atlas'],['爱沙尼亚',estoniaHref],['历史教区',estoniaHref+'?layer=parishes'],area.name)+
    '<dl class="ich-facts" aria-label="元数据"><dt>区划图层</dt><dd>历史教区（1917 年以前）</dd>'+
    (area.governorate?'<dt>历史省名</dt><dd lang="et">'+esc(area.governorate)+'</dd>':'')+
    (area.county?'<dt>历史县名</dt><dd lang="et">'+esc(area.county)+'</dd>':'')+
    '<dt>档案编号</dt><dd>WW-GEO-233-PARISH-'+esc(area.id.toUpperCase())+'</dd></dl>'+
    (images.length?regionSection(id,'images','相关影像',regionCardGrid(images)):'')+
    parishCards(id)+
    (look?wearableSection(card(look),parts.map(card)):'')+
    (extra.length?regionSection(id,'nodes','相关节点样式',regionCardGrid(extra)):'');
}
