import {weavingRecords,scanId,scanPath} from './by1953-sources.js';
import {blueCheck,redDiamond,multiCheck,diamondBorder,upperOctagons,octagonRepeat,plate11,plate12,plate13,plate14} from '../experience/ribbon/by1953.js';
import {weaveSvg} from '../experience/ribbon/weave.js';

const chartCover=(chart,across=1)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(weaveSvg(chart,across,1));
export const folkAlbum={id:'by-ornament-1953',title:'白俄罗斯民间纹样（1953）',
  native:'Беларускі народны арнамент',cover:chartCover(blueCheck)};
export const checkPlate={id:folkAlbum.id+'-08',title:'蓝灰格纹',native:'民间织造 · 图版 8',
  cover:folkAlbum.cover,chart:blueCheck,page:16};
export const diamondPlate={id:folkAlbum.id+'-04',title:'红蓝菱格',native:'民间织造 · 图版 4',
  cover:chartCover(redDiamond),chart:redDiamond,page:12};
export const folkPlates=[diamondPlate,checkPlate,
  {id:folkAlbum.id+'-09',title:multiCheck.name,native:'民间织造 · 图版 9',
    cover:chartCover(multiCheck),chart:multiCheck,page:17},
  {id:folkAlbum.id+'-10-upper',title:upperOctagons.name,native:'民间织造 · 图版 10 上部',
    cover:chartCover(upperOctagons),chart:upperOctagons,page:18},
  {id:folkAlbum.id+'-10',title:diamondBorder.name,native:'民间织造 · 图版 10 下段',
    cover:chartCover(diamondBorder,3),chart:diamondBorder,page:18},
  {id:folkAlbum.id+'-11',title:plate11.name,native:'民间织造 · 图版 11',
    cover:chartCover(plate11),chart:plate11,page:19},
  {id:folkAlbum.id+'-12',title:plate12.name,native:'民间织造 · 图版 12',
    cover:chartCover(plate12),chart:plate12,page:20},
  {id:folkAlbum.id+'-13',title:plate13.name,native:'民间织造 · 图版 13 下缘',
    cover:chartCover(plate13,plate13.across),chart:plate13,page:21},
  {id:folkAlbum.id+'-14',title:plate14.name,native:'民间织造 · 图版 14',
    cover:chartCover(plate14),chart:plate14,page:22}
];

export function weavingPage(plate,bookReference){
  const strip=plate.chart===diamondBorder||plate.chart===plate13;
  const full=plate.chart===upperOctagons||plate.chart===plate14;
  const scan=weavingRecords.find(record=>record.id===scanId(plate.page));
  const book=bookReference?.(scan.source)??'';

  return `<article class="by-plate"><h1>${plate.title}</h1>
    <img src="${plate.cover}" ${strip?'style="width:100%;max-width:58rem"':''} alt="${plate.title}${strip?'连续条带':full?'完整图样':'完整循环'}">
    <nav class="by-actions" aria-label="纹样操作">
      <details name="by-actions"><summary>打开编辑器</summary>
        <div><a href="#/experience/plaid?preset=${plate.chart.id}">格纹</a>
        <a href="#/experience/ribbon?preset=${plate.chart.id}">织带</a>
        <a href="#/experience/sansheng?preset=${plate.chart.id}">三生万物</a></div>
      </details>
      <details name="by-actions"><summary>下载 SVG</summary>
        <div><a href="${chartCover(plate.chart)}" download="${plate.id}.svg">${full?'完整图样':'单循环'}</a>
        ${plate.chart===upperOctagons?`<a href="${chartCover(octagonRepeat)}" download="by1953-10-repeat.svg">横向单元</a>`:''}</div>
      </details>
    </nav>
    <template data-source-site><div class="rm-toc-site by-scan">
      <small>参考图</small><a href="#/asset/${scan.id}"><img src="${scanPath(plate.page)}" alt=""><span>${plate.native}</span></a>
    </div></template>
    ${book}</article>`;
}
