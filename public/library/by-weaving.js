import {blueCheck,redDiamond} from '../experience/ribbon/by1953.js';
import {weaveSvg} from '../experience/ribbon/weave.js';

const chartCover=chart=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(weaveSvg(chart));
export const folkAlbum={id:'by-ornament-1953',title:'白俄罗斯民间纹样（1953）',
  native:'Беларускі народны арнамент',cover:chartCover(blueCheck)};
export const checkPlate={id:folkAlbum.id+'-08',title:'蓝灰格纹',native:'民间织造 · 图版 8',
  cover:folkAlbum.cover,chart:blueCheck,page:16,
  note:'蓝白两色在相邻方块中交替。花心为 5 × 5 格，灰带交点占 4 × 4 格。横纵各 38 格构成一个完整循环。'};
export const diamondPlate={id:folkAlbum.id+'-04',title:'红蓝菱格',native:'民间织造 · 图版 4',
  cover:chartCover(redDiamond),chart:redDiamond,page:12,
  note:'红底上的蓝色菱格交错排列。横纵各 28 格构成一个完整循环，宽高比据扫描图取 51∶52。右上方一处蓝格与其余五处重复位置不同，转录时按五处一致的红底处理。'};
export function weavingPage(plate){
  return `<article class="by-plate"><h1>${plate.title}</h1>
    <img src="${plate.cover}" alt="${plate.title}完整循环">
    <nav style="flex-wrap:wrap;gap:1em"><a href="#/experience/plaid?preset=${plate.chart.id}">在格纹生成器中打开</a>
      <a href="#/experience/ribbon?preset=${plate.chart.id}">在织带生成器中打开</a>
      <a href="${plate.cover}" download="${plate.id}.svg">下载 SVG</a></nav>
    <section class="by-source" data-ai-section="${plate.id}:chart"><h2>${plate.native}</h2>
    <p>${plate.note}颜色和列缝按扫描图近似转录，题名取自画面。</p>
    <p><a href="#/region/world-112">白俄罗斯</a> · 《<span lang="be">${folkAlbum.native}</span>》，明斯克，1953 年。
    <a href="https://knihi.com/none/Bielaruski_narodny_arnamient.html#${plate.page}" target="_blank" rel="noopener noreferrer">Беларуская Палічка · 扫描第 ${plate.page} 页</a></p></section></article>`;
}
