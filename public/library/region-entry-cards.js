import {recordHref,geography} from './geography.js';
import {catalogText} from './catalog-type.js';
import {plateImage} from './plate-figure.js';

export const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function recordCard(record){
  const file=plateImage(record);
  return {title:record.title, href:recordHref(record.id), names:record.names,
    category:geography(record.id)?.label||record.category, cover:file?.path && /\.(?:png|webp|jpe?g|avif|gif|svg)(?:[?#]|$)/i.test(file.path)?file.path:null};
}

export function regionCardGrid(items,usedImages=new Set()){
  const seen=new Set();
  const cards=[];
  for(const {title,href,category,cover,names} of items){
    if(!href?.startsWith('#/') || seen.has(href))continue;
    seen.add(href);
    let image='';
    if(cover && !usedImages.has(cover)){
      usedImages.add(cover);
      image='<img src="'+esc(cover)+'" alt="" loading="lazy" decoding="async">';
    }
    cards.push('<a class="region-entry-card" href="'+esc(href)+'">'+image+'<span>'+catalogText(title,names)+'</span>'+(category?'<small>'+esc(category)+'</small>':'')+'</a>');
  }
  return cards.length?'<div class="region-entry-grid">'+cards.join('')+'</div>':'';
}

export function regionSection(id,key,heading,body){
  return '<section class="region-entry-section" data-ai-section="'+esc(id+':'+key)+'"><h2>'+heading+'</h2>'+
    (body||'<p class="rm-note">暂无已收录条目。</p>')+'</section>';
}

export function belongsTo(record,href){
  return record.source?.regionHref===href || record.source?.places?.some(place=>
    place.href===href || (place.regionId && href==='#/region/'+place.regionId));
}
