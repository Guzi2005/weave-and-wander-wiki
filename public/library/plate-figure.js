const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function plateImage(record){
  return record.media?.find(entry=>entry.role==='source' && entry.path) || record.media?.find(entry=>entry.path);
}
export function plateFigure({plate,entry,selected,note},controls=''){
  const href='#/asset/'+encodeURIComponent(plate.id);
  const size=entry.width>0 && entry.height>0?` width="${Number(entry.width)}" height="${Number(entry.height)}"`:'';
  return `<figure class="ap-illustration" data-illustration="${esc(plate.id)}"${selected?' data-selected-illustration':''}><div class="ap-illustration-image"><a href="${href}" aria-label="${esc(plate.title)}"><img src="${esc(entry.path)}" alt="" loading="lazy" decoding="async"${size}></a>${controls}</div><figcaption><a href="${href}">${esc(plate.title)}</a>${note?`<small>${esc(note)}</small>`:''}</figcaption></figure>`;
}
