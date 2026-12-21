import {bookId,scanId,scanPath} from './by1953-sources.js';
import {blueCheck,redDiamond,multiCheck,diamondBorder,upperOctagons,octagonRepeat,plate11,plate12} from '../experience/ribbon/by1953.js';
import {weaveSvg} from '../experience/ribbon/weave.js';

const chartCover=(chart,across=1)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(weaveSvg(chart,across,1));
export const folkAlbum={id:'by-ornament-1953',title:'白俄罗斯民间纹样（1953）',
  native:'Беларускі народны арнамент',cover:chartCover(blueCheck)};
export const checkPlate={id:folkAlbum.id+'-08',title:'蓝灰格纹',native:'民间织造 · 图版 8',
  cover:folkAlbum.cover,chart:blueCheck,page:16,
  note:'蓝白两色在相邻方块中交替。花心为 5 × 5 格，灰带交点占 4 × 4 格。横纵各 38 格构成一个完整循环。'};
export const diamondPlate={id:folkAlbum.id+'-04',title:'红蓝菱格',native:'民间织造 · 图版 4',
  cover:chartCover(redDiamond),chart:redDiamond,page:12,
  note:'红底上的蓝色菱格交错排列。横纵各 28 格构成一个完整循环，宽高比据扫描图取 51∶52。右上方一处蓝格与其余五处重复位置不同，转录时按五处一致的红底处理。'};
export const folkPlates=[diamondPlate,checkPlate,
  {id:folkAlbum.id+'-09',title:multiCheck.name,native:'民间织造 · 图版 9',
    cover:chartCover(multiCheck),chart:multiCheck,page:17,
    note:'八行色带中，素色方块与黑底棋盘格交错排列。小棋盘的中央一行和一列较窄，五段宽度依次为 2、2、1、2、2。完整循环为 18 列、72 行，共用 17 色。'},
  {id:folkAlbum.id+'-10-upper',title:upperOctagons.name,native:'民间织造 · 图版 10 上部',
    cover:chartCover(upperOctagons),chart:upperOctagons,page:18,
    note:'红地上的浅色小方格勾出横竖相间的八角纹。图中并列三组，共 66 列、76 行。顶部 8 行的收边各有不同。其余 68 行每 22 列横向重复，纵向花形有变化。'},
  {id:folkAlbum.id+'-10',title:diamondBorder.name,native:'民间织造 · 图版 10 下段',
    cover:chartCover(diamondBorder,3),chart:diamondBorder,page:18,
    note:'图版下段的浅色小方格在红底上围出横向菱格。边饰以 22 列、10 行为一个循环。上部八角纹另列。'},
  {id:folkAlbum.id+'-11',title:plate11.name,native:'民间织造 · 图版 11',
    cover:chartCover(plate11),chart:plate11,page:19,
    note:'粉色宽带与橙红色小格相交。以 27 列、27 行为一组，按扫描图上部横纵各三组的重复位置核对颜色。'},
  {id:folkAlbum.id+'-12',title:plate12.name,native:'民间织造 · 图版 12',
    cover:chartCover(plate12),chart:plate12,page:20,
    note:'取图版中段的八瓣花和四周斜格。横纵各 54 格，纵向细分为 108 个半高行，保留花瓣尖与小菱格的错位。'}
];

export function weavingPage(plate){
  return `<article class="by-plate"><h1>${plate.title}</h1>
    <img src="${plate.cover}" ${plate.chart===diamondBorder?'style="width:100%;max-width:58rem"':''} alt="${plate.title}${plate.chart===diamondBorder?'连续三次':plate.chart===upperOctagons?'完整图样':'完整循环'}">
    <nav style="flex-wrap:wrap;gap:1em"><a href="#/experience/plaid?preset=${plate.chart.id}">在格纹生成器中打开</a>
      <a href="#/experience/ribbon?preset=${plate.chart.id}">在织带生成器中打开</a>
      <a href="#/experience/sansheng?preset=${plate.chart.id}">在三生万物中打开</a>
      ${plate.chart===upperOctagons?`<a href="${chartCover(octagonRepeat)}" download="by1953-10-repeat.svg">下载横向单元 SVG</a>`:''}
      <a href="${chartCover(plate.chart)}" download="${plate.id}.svg">下载${plate.chart===upperOctagons?'完整图样':'单循环'} SVG</a></nav>
    <section class="by-source" data-ai-section="${plate.id}:chart"><h2>${plate.native}</h2>
    <p>${plate.note}颜色和列缝按扫描图近似转录，题名取自画面。</p>
    ${plate.page===18?`<p>同图版　<a href="#/asset/${folkAlbum.id}-10${plate.chart===upperOctagons?'':'-upper'}">${plate.chart===upperOctagons?diamondBorder.name:upperOctagons.name}</a></p>`:''}
    <a href="#/asset/${scanId(plate.page)}"><img loading="lazy" width="150" src="${scanPath(plate.page)}" alt="完整图版 ${plate.page-8}"><br>影像库 · 图版 ${plate.page-8}</a>
    <p><a href="#/region/world-112">白俄罗斯</a> · <a href="#/asset/${bookId}">《白俄罗斯民间纹样》</a> <span lang="be">${folkAlbum.native}</span>，明斯克，1953 年。
    <a href="https://knihi.com/none/Bielaruski_narodny_arnamient.html#${plate.page}" target="_blank" rel="noopener noreferrer">Беларуская Палічка · 扫描第 ${plate.page} 页</a></p></section></article>`;
}
