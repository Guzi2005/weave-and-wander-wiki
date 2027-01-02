import {lineIcon} from './line-icons.js';
import {displayTitle,compactTags} from './title-tags.js';
import {projectCover} from './ich/project-covers.js';
import {isBookRecord} from './book-subjects.js';
import {bookLinkTitle} from './book-link-title.js';
import {recordHref,geography} from './geography.js';
import {catalogText,objectTitle,accessionHTML} from './catalog-type.js';
import {plateImage} from './plate-figure.js';

export const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function albumPreview(record){
  if(!record?.museumObject?.regionalDress||record.category!=='图像')return '';
  const album=[...new Set((record.media||[]).map(m=>m.path).filter(Boolean))];
  if(album.length<2)return '';
  // Sample across the album so later outfits are represented, too.
  const n=Math.min(4,album.length);
  const tiles=Array.from({length:n},(_,i)=>album[Math.round(i*(album.length-1)/(n-1))]);
  return '<span class="region-album" aria-hidden="true">'+tiles.map(path=>
    '<img src="'+esc(path)+'" alt="" loading="lazy" decoding="async">').join('')+'</span>';
}

export function recordCard(record,assets){
  const file=plateImage(record);
  const book=isBookRecord(record);
  const image=/\.(?:png|webp|jpe?g|avif|gif|svg)(?:[?#]|$)/i;
  const cover=book?[record._previewCover,record.thumbnail,...(record.media||[]).map(m=>m.path)].find(path=>image.test(path))
    :image.test(file?.path)?(record.collection_id==='neprajz-dolls'&&file.thumb||file.path):null;
  const {title,path}=displayTitle(record.museumObject?.regionalDress?record.museumObject.kind:record.title,record);
  const album=albumPreview(record);
  const model=assets?.[record.id];
  const modelHref=(record._hasModel||model?.modelAvailable&&model.model)?'#/asset/'+encodeURIComponent(record.id)+'?view=model':null;
  return {modelHref,accession:record.museumObject?.accession,title:book?bookLinkTitle(title):title,titlePath:path,publication:book?'book':null,year:book?record.source?.year:null, href:recordHref(record.id), names:record.names,
    category:geography(record.id)?.label||record.category,cover,album};
}

export function regionCardGrid(items,usedImages=new Set()){
  const seen=new Set();
  const cards=[];
  for(const {title:rawTitle,titlePath,titlePrefix,accession,href,modelHref,category,cover=projectCover(href),names,publication,year,figures,album} of items){
    if(!href?.startsWith('#/') || seen.has(href))continue;
    seen.add(href);
    const {title,path}=displayTitle(rawTitle);
    const tags=compactTags(titlePath||path);
    let image=figures?'':album||'';
    if(!image&&!figures&&cover && (publication||!usedImages.has(cover))){
      if(!publication)usedImages.add(cover);
      image='<img src="'+esc(cover)+'" alt="" loading="lazy" decoding="async">';
    }
    if(publication){
      const series=publication==='stamp'&&category==='邮票系列';
      const caption=series||category==='邮票套票'?category:String(year||'').match(/^\d{4}/)?.[0];
      const name=series?'《'+title+'》':title;
      cards.push(`<a class="region-entry-card" data-publication="${esc(publication)}" href="${esc(href)}">${image}<span>${catalogText(name,names)}${tags}</span>${caption?'<small>'+esc(caption)+'</small>':''}</a>`);
      continue;
    }
    const link='<a class="region-entry-card" href="'+esc(href)+'">'+image+'<span>'+(titlePrefix?accessionHTML(titlePrefix):'')+objectTitle(title,accession,names)+tags+'</span>'+(category?'<small>'+esc(category)+'</small>':'')+'</a>';
    let card=link;
    if(modelHref){
      const hint=esc('查看「'+title+'」的 3D 模型');
      card='<div class="region-model-card">'+link+'<a class="region-model-link" href="'+esc(modelHref)+'" title="'+hint+'" aria-label="'+hint+'">'+lineIcon('models')+'</a></div>';
    }
    cards.push(figures?'<div class="region-plate-card"><div class="region-card-plates">'+figures.join('')+'</div>'+card+'</div>':card);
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
