import {divisions,divisionById,matchTechniques} from './technique-catalog.js';
const escape=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export function areaTechniques(id){
  const rows=matchTechniques(id.startsWith('ethnic-')?{ethnic:id}:{region:id});
  return rows.length?'<section><h2>相关技艺</h2>'+rows.map(row=>'<a href="'+row.href+'">'+escape(row.title)+'</a>').join('、')+'</section>':'';
}
export function divisionLinks(id){
  return divisions.filter(row=>row.parent===id && row.local).map(row=>'<a href="#/region/'+encodeURIComponent(row.id)+'">'+escape(row.name)+'</a>').join(' ');
}
export function divisionArticle(id){
  const row=divisionById.get(id);
  if(!row?.local)return '';
  const parent=divisionById.get(row.parent);
  return '<nav aria-label="上级地域"><a href="#/region/'+encodeURIComponent(parent.id)+'">'+escape(parent.name)+'</a></nav><h1>'+escape(row.name)+'</h1>';
}
