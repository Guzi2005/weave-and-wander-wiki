import {symbolGroups,symbols} from '../experience/sansheng/by-symbols.js';
import {patternHeading} from './pattern-heading.js';
import {icon} from '../experience/app-icons.js';
import {lineIcon} from './line-icons.js?v=download-types';

export {symbolGroups,symbols};
export const belarusRoot={id:'by-ornament-library',title:'白俄罗斯纹样',cover:symbols[0].cover};
export const symbolAlbum={id:'by-ornament-symbols',title:'白俄罗斯符号及其含义',cover:symbols[5].cover};
export const symbolSheet={
  id:'WW-IMG-BY-SYMBOLS',record_type:'object',category:'图像',status:'已整理',revision:1,
  title:symbolAlbum.title,collection_id:'by-symbols-sheet',
  source:{title:symbolAlbum.title,site:'用户提供的图表',regionHref:'#/region/world-112',regionLabel:'白俄罗斯'},
  media:[{role:'source',path:'/assets/patterns/belarus/symbols.webp',width:1812,height:2560,label:symbolAlbum.title}]
};

export function sheetReference(){
  return `<template data-source-site><div class="rm-toc-site by-scan"><small>参考图</small>
    <a href="#/asset/${symbolSheet.id}"><img src="${symbolSheet.media[0].path}" alt=""><span>${symbolSheet.title}</span></a>
  </div></template>`;
}
export function symbolPage(p){
  const actions=`<a class="by-tool" href="#/experience/sansheng?stamp=${p.stamp}" aria-label="在三生万物中使用" title="三生万物">${icon('sansheng')}</a>
    <a class="ap-download-icon" href="${p.cover}" download="${p.id}.svg" aria-label="下载 SVG" title="下载 SVG">${lineIcon('download')}</a>`;
  return `<article class="by-plate">${patternHeading('<h1>'+p.title+'</h1>',actions)}
    <img src="${p.cover}" alt="${p.title}">
    <p class="ap-directory-source">原图分组　${p.group} · <span lang="ru">${p.native}</span></p>
    ${sheetReference()}</article>`;
}
