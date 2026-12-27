import {projectThumbnail} from './project-covers.js';
// Same citation payload as an editor-created paragraph note.
const esc=text=>String(text).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function note(fragment,title,url,locator=''){
  return `&#8288;<sup data-section-cite="${esc(JSON.stringify({title,url,locator}))}" data-fragment="${esc(fragment)}"></sup>`;
}
export function projectReference(id,title,code){
  return `<template data-source-site><div class="rm-toc-site"><small>国家级非遗名录</small>
    <a class="ich-reference" href="#/research/techniques/china/${esc(id)}">${projectThumbnail('#/research/techniques/china/'+id)}<strong>${esc(title)}</strong><small>${esc(code)}</small></a>
  </div></template>`;
}
export function projectPhoto(item){
  if(!item)return '';
  const {src,caption,site,title,url,date,credit}=item;
  return `<figure class="cloth-figure"><img src="${esc(src)}" alt="${esc(caption)}"><figcaption>${esc(caption)}${credit?'　'+esc(credit):''}${note(caption,site+'《'+title+'》',url,[date,'项目配图'].filter(Boolean).join('，'))}</figcaption></figure>`;
}
