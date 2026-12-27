import {recordHref} from './geography.js';
import {esc} from './region-entry-cards.js';

export const paperBooksHref='#/research/books?subject='+encodeURIComponent('纸偶');

// Unassigned plates are direct children of 纸偶. Named series keep their IP page.
export function paperPlates(records,ip){
  const rows=records.filter(r=>r.collection_id==='paper-sheets'&&r.museumObject.paperIp===ip&&
    r.museumObject.type!=='纸偶布景'&&r.media?.[0]?.path);
  if(!rows.length)return '';
  return '<div class="doll-photos paper-plates">'+rows.map(r=>{
    const meta=[r.date_text,r.source?.figure,r.media.length>1?r.media.length+' 种图像':''].filter(Boolean);
    return '<a href="'+esc(recordHref(r.id))+'"><img loading="lazy" decoding="async" src="'+
      esc(r.media[0].path)+'" alt=""><span>'+esc(r.title)+'</span>'+
      (meta.length?'<small>'+esc(meta.join(' · '))+'</small>':'')+'</a>';
  }).join('')+'</div>';
}
