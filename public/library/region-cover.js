import {regionalHeading} from './regional-emblems.js';

export function regionCover(country,title,names='',division='',parish=''){
  return `<header class="region-cover">
    <div class="region-cover-title">${regionalHeading(division,title)}${names}</div>
    <div class="region-cover-legend" aria-label="图例"></div>
    <div class="region-cover-map" data-cover-country="${country}" ${parish?'data-parish="'+parish+'" ':''}${division?'data-cover-division="'+division+'" ':''}aria-label="${title}地图"><p role="status">正在加载地图…</p></div>
    <div class="region-cover-switch"></div></header>`;
}
