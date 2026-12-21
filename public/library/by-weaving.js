import {blueCheck} from '../experience/ribbon/by1953.js';
import {weaveSvg} from '../experience/ribbon/weave.js';

const cover='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(weaveSvg(blueCheck));
export const folkAlbum={id:'by-ornament-1953',title:'白俄罗斯民间纹样（1953）',
  native:'Беларускі народны арнамент',cover};
export const checkPlate={id:folkAlbum.id+'-08',title:'蓝灰格纹',native:'民间织造 · 图版 8',
  cover,chart:blueCheck};
export function weavingPage(plate){
  return `<article class="by-plate"><h1>${plate.title}</h1>
    <img src="${plate.cover}" alt="蓝白棋盘格与灰色横带组成的完整循环">
    <nav><a href="#/experience/ribbon?preset=${plate.chart.id}">在织带生成器中打开</a>
      <a href="${plate.cover}" download="${plate.id}.svg">下载 SVG</a></nav>
    <section class="by-source" data-ai-section="${plate.id}:chart"><h2>民间织造 · 图版 8</h2>
    <p>蓝白两色在相邻方块中交替。花心为 5 × 5 格，灰带交点占 4 × 4 格。横纵各 38 格构成一个完整循环。颜色和列缝按扫描图近似转录，题名取自画面。</p>
    <p><a href="#/region/world-112">白俄罗斯</a> · 《<span lang="be">${folkAlbum.native}</span>》，明斯克，1953 年。
    <a href="https://knihi.com/none/Bielaruski_narodny_arnamient.html#16" target="_blank" rel="noopener noreferrer">Беларуская Палічка · 扫描第 16 页</a></p></section></article>`;
}
