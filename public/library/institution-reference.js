import {researchEntryHref} from './research-routes.js';

const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export const institutionMark=org=>org.backdropLogo||org.logo;
export function institutionReference(org,label,compact=false){
  const logo=institutionMark(org);
  const facade=!compact&&!org.logoOnly&&org.cover!==logo&&org.cover;
  const mark=logo&&(!facade||!org.coverIncludesLogo)?'<img class="org-mark" src="'+esc(logo)+'" alt="">':'';
  const building=facade?'<img class="org-building" src="'+esc(facade)+'" alt="">':'';
  const link='<a class="org-reference" data-org-id="'+esc(org.id)+'" href="'+esc(researchEntryHref(org))+'">'+mark+building+'<span>'+esc(org.title)+'</span></a>';
  return compact?link:'<template data-source-site><div class="rm-toc-site"><small>'+esc(label)+'</small>'+link+'</div></template>';
}
