import {icon,appNames} from '../experience/app-icons.js';
import {downloadMenu} from './asset-detail-ui.js';
import {lineIcon} from './line-icons.js?v=download-types';
import {weavingRecords,scanId,scanPath} from './by1953-sources.js';
import {blueCheck,redDiamond,multiCheck,diamondBorder,upperOctagons,octagonRepeat,plate11,plate12,plate13,redFlower,plate14,birds,plate15,plate16,plate17} from '../experience/ribbon/by1953.js';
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
  {id:folkAlbum.id+'-13-upper',title:birds.name,native:'民间织造 · 图版 13 上部',cover:chartCover(birds),chart:birds,page:21},
  {id:folkAlbum.id+'-13',title:plate13.name,native:'民间织造 · 图版 13 下缘',
    cover:chartCover(plate13,plate13.across),chart:plate13,page:21},
  {id:folkAlbum.id+'-14',title:redFlower.name,native:'民间织造 · 图版 14',
    cover:chartCover(redFlower),chart:redFlower,page:22},
  {id:folkAlbum.id+'-15',title:plate15.name,native:'民间织造 · 图版 15',cover:chartCover(plate15),chart:plate15,page:23},
  {id:folkAlbum.id+'-16',title:plate16.name,native:'民间织造 · 图版 16',cover:chartCover(plate16),chart:plate16,page:24},
  {id:folkAlbum.id+'-17',title:plate17.name,native:'民间织造 · 图版 17',cover:chartCover(plate17),chart:plate17,page:25}
];

export function weavingPage(plate,bookReference){
  const strip=plate.chart===diamondBorder||plate.chart===plate13;
  const full=plate.chart===upperOctagons||plate.chart===birds||plate.chart===plate15||plate.chart===plate16||plate.chart===plate17;
  const scan=weavingRecords.find(record=>record.id===scanId(plate.page));
  const book=bookReference?.(scan.source)??'';

  const tools=['plaid','ribbon','sansheng'].map(id=>
    `<a class="by-tool" href="#/experience/${id}?preset=${plate.chart.id}" aria-label="${appNames[id]}" title="${appNames[id]}">${icon(id)}</a>`
  ).join('');
  const file=`href="${chartCover(plate.chart)}" download="${plate.id}.svg"`;
  const label=full?'下载完整图样 SVG':'下载单循环 SVG';
  const download=plate.chart===upperOctagons||plate.chart===redFlower?downloadMenu(
    plate.chart===redFlower?`<a ${file}>${lineIcon('drawings')}<span>单花 SVG</span></a><a href="${chartCover(plate14)}" download="by1953-14-full.svg">${lineIcon('drawings')}<span>完整图样 SVG</span></a>`:
    `<a ${file}>${lineIcon('drawings')}<span>完整图样 SVG</span></a>
     <a href="${chartCover(octagonRepeat)}" download="by1953-10-repeat.svg">${lineIcon('drawings')}<span>横向单元 SVG</span></a>`
  ):`<a class="ap-download-icon" ${file} aria-label="${label}" title="${label}">${lineIcon('download')}</a>`;
  return `<article class="by-plate">
    <div class="ap-detail-heading by-heading"><h1>${plate.title}</h1>
      <nav class="by-actions" aria-label="纹样操作">${tools}${download}</nav>
    </div>
    <img src="${plate.cover}" ${strip?'style="width:100%;max-width:58rem"':''} alt="${plate.title}${strip?'连续条带':full?'完整图样':'完整循环'}">
    <template data-source-site><div class="rm-toc-site by-scan">
      <small>参考图</small><a href="#/asset/${scan.id}"><img src="${scanPath(plate.page)}" alt=""><span>${plate.native}</span></a>
    </div></template>
    ${book}</article>`;
}
