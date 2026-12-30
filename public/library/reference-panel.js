import {referenceHref} from './reference-photos.js';

function crop(photo,[x,y,w,h],escape){
  const area=[x*photo.width,y*photo.height,w*photo.width,h*photo.height].map(v=>v/100);
  return `<svg class="rp-crop" aria-hidden="true" viewBox="${area.join(' ')}" preserveAspectRatio="xMidYMid slice"><image href="${escape(photo.path)}" width="${photo.width}" height="${photo.height}"/></svg>`;
}

export function photoLink({photo,entry,record},escape){
  if(!photo)return '';
  const row=photo.entries.find(r=>r.key===(entry?.id||record.id));
  return `<a class="rp-link" href="${referenceHref(photo.id,row?.key)}"><strong>参考实物</strong>${row?.boxes.map(box=>crop(photo,box,escape)).join('')||''}<span>${escape(photo.title)} ↗</span></a>`;
}

export function referencePanel({photo,refKey},expand,escape){
  const active=photo.entries.find(r=>r.key===refKey);
  const boxes=photo.entries.map(row=>`<div data-ref-boxes="${escape(row.key)}" ${active===row?'':'hidden'}><svg viewBox="0 0 100 100" preserveAspectRatio="none">${row.boxes.map(([x,y,w,h])=>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" vector-effect="non-scaling-stroke"/>`).join('')}</svg></div>`).join('');
  const group=(title,rows)=>!rows.length?'':`<div class="rp-group" role="group" aria-label="${title}"><strong>${title}</strong>${rows.map(row=>
    `<div class="rp-row"><button type="button" data-ref-key="${escape(row.key)}" aria-pressed="${active===row}">${crop(photo,row.boxes[0],escape)}<span>${escape(row.label)}</span><small>${row.boxes.length} 处</small></button>
      <a href="${escape(row.href)}" aria-label="查看${escape(row.label)}的三维复刻">3D ↗</a></div>`).join('')}</div>`;
  return `<div class="rp-panel">
    <div class="ap-stage"><div class="ap-main-image"><img draggable="false" width="${photo.width}" height="${photo.height}" src="${escape(photo.path)}" alt="${escape(photo.title)}">
      <div class="rp-boxes" aria-hidden="true">${boxes}</div></div>${expand}</div>
    <div class="rp-index"><div class="rp-heading"><strong>参考实物</strong><button type="button" data-ref-key="" aria-pressed="${!active}">原图</button><a href="#/asset/${encodeURIComponent(photo.id)}">${photo.entries.some(row=>row.key.startsWith('node-'))?'实例':'整套'} 3D ↗</a></div>
      ${group('配方',photo.entries.filter(r=>r.recipe))}${group('部件',photo.entries.filter(r=>!r.recipe))}
    </div></div>`;
}

export function selectReference(root,item,key){
  item.refKey=key;
  for(const row of root.querySelectorAll('[data-ref-boxes]'))row.hidden=row.dataset.refBoxes!==key;
  for(const button of root.querySelectorAll('[data-ref-key]'))button.setAttribute('aria-pressed',String(button.dataset.refKey===key));
  if(item.kind==='images' && item.record.id===item.photo.id)
    history.replaceState(history.state,'',referenceHref(item.photo.id,key));
}
