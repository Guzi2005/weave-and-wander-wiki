import {openImageReader} from './image-reader.js';
const escape = value => String(value ?? '').replace(/[&<>"']/g, ch =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));

export function contentsScansHTML(scans = []) {
  const thumbnails = scans.filter(scan => scan?.image).map((scan, index) =>
    `<button type="button" aria-haspopup="dialog" aria-label="打开第 ${index+1} 张目录扫描页"><img loading="lazy" src="${escape(scan.image)}" alt=""></button>`
  ).join('');
  return thumbnails ? `<section class="contents-scans" aria-label="原书目录页"><div class="contents-scan-strip">${thumbnails}</div></section>` : '';
}

export function mountContentsScans(root, signal) {
  root.addEventListener('click', event => {
    const button = event.target.closest('.contents-scan-strip button');
    if (!button) return;
    const thumbs = [...button.parentElement.querySelectorAll('img')];
    openImageReader({thumbs,index:thumbs.indexOf(button.firstElementChild),continuous:true,trigger:button,signal});
  }, {signal});
}
