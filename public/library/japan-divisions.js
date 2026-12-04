import regions from './japan-boundaries.json' with {type:'json'};
import {breadcrumbHTML} from './breadcrumb.js';
import {withResearchPresets} from './research-presets.js';
import {researchEntryHref} from './research-routes.js';
import {belongsTo,recordCard,regionSection,regionCardGrid} from './region-entry-cards.js';

const boundaryFile=new URL('./japan-boundaries.svg',import.meta.url).href;
const countryId='world-392';
const countryHref='#/region/'+countryId;
const idFor=row=>countryId+'-'+row.code;
const hrefFor=row=>'#/region/'+idFor(row);
const regionById=new Map(regions.map(row=>[idFor(row),row]));
const prefectures=regions.filter(row=>row.code.length===2);
const kyoto=regionById.get(countryId+'-26');
const city=regionById.get(countryId+'-26100');
const boundarySource='https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html';

export function japanDivisionHeading(id){
  const row=regionById.get(id);
  if(!row)return '';
  return ['日本',...(row===city?[kyoto.name]:[]),row.name].join('-');
}

function mapShape(row,link=false){
  const path=`<use href="${boundaryFile}#jp-${row.code}"/>`;
  return link
    ? `<a href="${hrefFor(row)}" aria-label="${row.name}" tabindex="0"><title>${row.name}</title>${path}</a>`
    : `<g><title>${row.name}</title>${path}</g>`;
}
function map(rows,box,title) {
  const [x,y,width,height]=box;
  const margin=Math.max(width,height)*.035;
  const viewBox=[x-margin,y-margin,width+margin*2,height+margin*2].map(v=>v.toFixed(1)).join(' ');
  return `<figure class="jp-division-map"><svg viewBox="${viewBox}" role="group" aria-label="${title}">${rows}</svg><figcaption>据日本国土交通省<a href="${boundarySource}" target="_blank" rel="noopener noreferrer">国土数值信息 · 行政区域</a>简化，边界日期为 2025 年 1 月 1 日。</figcaption></figure>`;
}

export function japanPrefecturesSection() {
  const grid=regionCardGrid(prefectures.map(row=>({title:row.name,href:hrefFor(row)})));
  return regionSection(countryId,'subregions','都道府县',
    map(prefectures.map(row=>mapShape(row,true)).join(''),[237,144,2513,2152],'日本都道府县地图')+grid);
}

export function renderJapanDivision(id,records=[]) {
  const row=regionById.get(id);
  if(!row)return null;
  const isCity=row===city;
  const label=isCity?'市':row.name.slice(-1);
  const crumbs=[['服饰图鉴','#/atlas'],['世界地图','#/region/abroad'],['日本',countryHref]];
  if(isCity)crumbs.push([kyoto.name,hrefFor(kyoto)]);
  const shape=mapShape(row)+(row===kyoto?mapShape(city,true):'');
  const codeLabel=isCity?'市区町村代码':'都道府县代码';
  let article=breadcrumbHTML(...crumbs,row.name)+`<h1>${row.name}</h1>`;
  if(row.name!==row.ja)article+=`<p class="entry-other-names"><span lang="ja">🇯🇵 ${row.ja}</span></p>`;
  article+=`<dl class="rm-world-facts"><dt>行政区类型</dt><dd>${label}</dd><dt>${codeLabel}</dt><dd>${row.code}</dd></dl>`;
  article+=map(shape,row.box,row.name+(row===kyoto?'及京都市边界':'边界'));
  if(row===kyoto)article+=regionSection(id,'cities','市',regionCardGrid([{title:city.name,href:hrefFor(city)}]));
  const sites=withResearchPresets().filter(site=>site.cityRegionId===id);
  if(sites.length){
    const html=sites.map(site=>`<p><a href="${researchEntryHref(site)}" class="jp-site-mark"><img class="region-site-wordmark" src="${site.cover}" alt="${site.title}"></a></p><p lang="ja">${site.host} · ${site.address}</p><a href="${site.locationUrl}" target="_blank" rel="noopener noreferrer">公司地址与交通</a>`).join('');
    article+=regionSection(id,'websites','站点',html);
  }
  const entries=records.filter(record=>belongsTo(record,hrefFor(row)) || record.place===row.name);
  if(entries.length)article+=regionSection(id,'local-entries','本地区收录条目',regionCardGrid(entries.map(recordCard)));
  return article;
}
