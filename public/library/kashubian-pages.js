import {kashubianRoot,kashubianSheet} from './kashubian.js';
import {patternHeading,patternTool} from './pattern-heading.js';
import {lineIcon} from './line-icons.js?v=download-types';

const sheet=kashubianSheet.media[0];
const href=id=>'#/asset/'+id;
const tags='<div class="mp-asset-links"><a class="ap-bookmark-tag ap-community-tag" href="#/region/world-616">波兰</a></div>';
const source=`<template data-source-site><div class="rm-toc-site by-scan"><small>参考图</small>
  <a href="${href(kashubianSheet.id)}"><img src="${sheet.path}" alt=""><span>${kashubianSheet.title}</span></a>
  <a href="${kashubianSheet.source.url}" target="_blank" rel="noopener noreferrer"><span>Muzeum w Lęborku · Haft kaszubski ↗</span></a></div></template>`;
const normalize=s=>s.toLowerCase().replaceAll('ł','l').normalize('NFD').replace(/\p{M}/gu,'');
function cards(list){
  return `<div class="kamon-family-links">${list.map(p=>{
    const single=p.kindPL==='family'&&p.children.length===1;
    const names=[p.title,p.native,...p.children.map(c=>c.native)].join(' ');
    return `<a class="kamon-family" href="${href(single?p.children[0].id:p.id)}" data-term="${normalize(names)}">
      <img loading="lazy" src="${p.cover}" alt=""><span>${p.title}${p.children.length>1?' · '+p.children.length:''}</span>
      ${p.native?`<small lang="pl">${p.native}</small>`:''}</a>`;
  }).join('')}</div>`;
}
export function kashubianPage(p,tree){
  const title=`<h1>${p.title}${p.native?` <small lang="pl">${p.native}</small>`:''}</h1>`;
  const top=`<link rel="stylesheet" href="/library/kashubian.css"><div data-pattern-browser class="kas-catalog">`;
  if(p.kindPL==='variant'){
    const siblings=tree.nodes.get(p.parent).children;
    const buttons=patternTool('pattern',p.stamp)+`<a class="ap-download-icon" href="${p.cover}" download="${p.id}.svg" aria-label="下载 SVG" title="下载 SVG">${lineIcon('download')}</a>`;
    return top+patternHeading(title,buttons)+tags+`
      <figure class="kas-drawing"><img src="${p.cover}" alt="${p.title}">
        <figcaption>矢量复绘 · 原图第 ${p.row} 行第 ${p.column} 图</figcaption>
      </figure>
      <details class="kas-compare"><summary>对照原图</summary>
        <div><svg viewBox="${p.rect.join(' ')}" role="img" aria-label="馆方图版局部"><image href="${sheet.path}" width="${sheet.width}" height="${sheet.height}"/></svg>
        <img src="${p.cover}" alt="矢量复绘"></div></details>
      ${siblings.length>1?cards(siblings):''}${source}</div>`;
  }
  if(p.kindPL!=='album')return top+title+tags+cards(p.children)+source+'</div>';
  return top+title+tags+`<div class="kamon-directory">
    <form role="search"><label>分类 <select><option value="">全部</option>${p.children.map(g=>`<option value="${g.id}">${g.title}</option>`).join('')}</select></label>
    <label>检索 <input type="search" placeholder="中文名或波兰语原题"></label></form>
    ${p.children.map(g=>`<section data-kas-group="${g.id}"><h2><a href="${href(g.id)}">${g.title}</a></h2>${cards(g.children)}</section>`).join('')}
    <p hidden role="status">未找到相符的纹样</p></div>
    <section data-ai-section="${kashubianRoot.id}:source"><h2>图版出处</h2><p>波兰伦堡博物馆（Muzeum w Lęborku）在民族志栏目《Haft kaszubski》中刊载了这张图表。图中的 50 枚纹样按题名归组，组内依原图顺序排列。分类与变体序号由本站编排。两枚无题图沿用行列位置。</p></section>
    ${source}</div>`;
}
export function mountKashubian(root){
  const form=root.querySelector('form');
  if(!form)return;
  const select=form.querySelector('select'),input=form.querySelector('input');
  form.onsubmit=e=>e.preventDefault();
  select.onchange=input.oninput=()=>{
    let found=false;
    for(const group of root.querySelectorAll('[data-kas-group]')){
      const active=!select.value||select.value===group.dataset.kasGroup;
      let matches=0;
      for(const a of group.querySelectorAll('[data-term]')){
        a.hidden=!a.dataset.term.includes(normalize(input.value.trim()));
        if(!a.hidden)matches++;
      }
      group.hidden=!active||!matches;
      if(!group.hidden)found=true;
    }
    root.querySelector('[role=status]').hidden=found;
  };
}
