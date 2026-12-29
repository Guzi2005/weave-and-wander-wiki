import {cardSets,cardPicture} from './playing-cards.js';
import {regionCover} from './region-cover.js';
import regions from './japan-boundaries.json' with {type:'json'};
import {breadcrumbHTML} from './breadcrumb.js';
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
  return `<figure class="jp-division-map"><svg viewBox="${viewBox}" role="group" aria-label="${title}">${rows}</svg><figcaption>据日本国土交通省<a href="${boundarySource}" target="_blank" rel="noopener noreferrer">国土数值信息 · 行政区域</a>简化，边界日期为 2025-01-01。</figcaption></figure>`;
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
  const crumbs=[['地图','#/atlas'],['世界地图','#/region/abroad'],['日本',countryHref]];
  if(isCity)crumbs.push([kyoto.name,hrefFor(kyoto)]);
  const codeLabel=isCity?'市区町村代码':'都道府县代码';
  const native='<div class="country-names"><div><bdi lang="ja">'+row.ja+'</bdi></div></div>';
  let article=regionCover('japan',row.name,native,id)+breadcrumbHTML(...crumbs,row.name);
  article+=`<dl class="rm-world-facts" aria-label="元数据"><dt>行政区类型</dt><dd>${label}</dd><dt>${codeLabel}</dt><dd>${row.code}</dd><dt>档案编号</dt><dd>WW-GEO-392-ADM${isCity?2:1}-${row.code}</dd></dl>`;
  if(row===kyoto)article+=regionSection(id,'cities','市',regionCardGrid([{title:city.name,href:hrefFor(city)}]));
  const entries=records.filter(record=>belongsTo(record,hrefFor(row)) || record.place===row.name);
  if(entries.length)article+=regionSection(id,'local-entries','本地区收录条目',regionCardGrid(entries.map(recordCard)));
  const decks=cardSets.filter(set=>set.category?.id==='playing'&&set.locations?.includes(id));
  if(decks.length){
    const links=decks.map(set=>'<a class="region-entry-card" href="'+set.href+'">'+
      cardPicture(set.coverFaces.at(-1),true)+'<span>'+set.title+'</span></a>');
    article+=regionSection(id,'cards','相关卡牌','<div class="region-entry-grid">'+links.join('')+'</div>');
  }
  return article;
}
