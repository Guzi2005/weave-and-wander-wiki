import {pdfLocation} from './book-pagination.js';

const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
function original(url,label){
  return `<a class="rm-site-original" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>`;
}

// The book cover links to the catalogue. Keep the PDF destinations together
// under that cover instead of adding another card for the hosting archive.
export function settReference(source,reference){
  if(!source.record_id){
    const card=reference?.(source);
    return card||`<template data-source-site><div class="rm-toc-site"><small>${escape(source.title)}</small>${original(source.url,'查看原文')}</div></template>`;
  }
  const cover=reference?.({...source,site_id:undefined})||'';
  const page=pdfLocation(source);
  const extra=source.extraPage;
  const options=extra&&extra.page!==Number(page)
    ?`<select aria-label="选择原书页" data-sett-pages>
        <option value="${page}">第 ${page} 页　${escape(source.part||'织法')}</option>
        <option value="${extra.page}">第 ${extra.page} 页　${escape(extra.label)}</option>
      </select>`:'';
  return cover+`<template data-source-site><div class="rm-toc-site sett-original">${options}${original(source.url,'查看原文')}</div></template>`;
}
