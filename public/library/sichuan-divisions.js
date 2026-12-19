import {schemePanel,mountSchemes} from './liangshan-schemes.js';
// Boundaries are the 2021-06-04 DataV areas_v3 snapshot. The source calls
// Huili 会理市 but still uses 513425; directory and geometry use its city code 513402.
import directory from './sichuan/directory.json' with {type:'json'};
import {breadcrumbHTML} from './breadcrumb.js';
import {liangshanId,localityEntries} from './liangshan-regions.js';

const province = '510000';
const divisions = new Map([[province,{id:province,name:'四川省'}]]);
for (const [parent, children] of Object.entries(directory)) {
  for (const [id,name] of children) divisions.set(id,{id,name,parent});
}
export const sichuanChildren = id => (directory[id]||[]).map(([code])=>divisions.get(code));
export const sichuanDivision = id => divisions.get(id);
const shortName = name => name.replace(/(?:藏族|彝族)自治县$|市$|县$/u,'');
const localities = new Map(localityEntries.map(row => [row.name,row]));
const href = id => '#/region/'+id;
const link = row => `<a href="${href(row.id)}">${row.name}</a>`;

export function localityMapHref(name) {
  const row = [...divisions.values()].find(div => div.parent !== province && shortName(div.name) === name);
  return row ? href(row.id) : null;
}

function mapSection(group, selected) {
  const row = divisions.get(group);
  const children = directory[group].map(([id]) => divisions.get(id));
  const caption = group === province ? '市州地图' : '县级行政区划';
  return `<section class="sc-division-section" data-toc-title="${caption}">
    <h2>${caption}</h2>
    <figure class="sc-division-map" data-sc-group="${group}" data-sc-selected="${selected || ''}">
      <div data-sc-shapes role="status">正在读取${row.name}边界…</div>
      <figcaption><a href="https://geo.datav.aliyun.com/areas_v3/bound/${group}_full.json" target="_blank" rel="noreferrer">行政边界 · 阿里云 DataV areas_v3</a>，源文件更新于 2021 年 6 月 4 日。</figcaption>
    </figure>
    <nav class="sc-division-links" aria-label="${row.name}下辖行政区">${children.map(child => child.id === selected ? `<span aria-current="page">${child.name}</span>` : link(child)).join('')}</nav>
  </section>`;
}

export function sichuanProvinceMap(id) {
  return id === province ? mapSection(province) : '';
}

export function renderSichuanDivision(id) {
  const row = divisions.get(id);
  if (!row?.parent) return null;
  const parent = divisions.get(row.parent);
  const locality = localities.get(shortName(row.name));
  const prefecture = row.parent === province;
  const crumbs = [['服饰图鉴','#/atlas'],['中国地域索引','#/regions'],['四川省',href(province)]];
  if (!prefecture) crumbs.push([parent.name,href(parent.id)]);
  const cultural = locality || id === '513400';
  return `${breadcrumbHTML(...crumbs,row.name)}<h1>${row.name}</h1>
    <dl class="ich-facts"><dt>上级行政区</dt><dd>${link(parent)}</dd><dt>行政区划代码</dt><dd>${id}</dd></dl>
    ${cultural ? `<p><a href="#/ethnic/${locality?.id || liangshanId}">${locality ? '凉山彝族服饰 · '+locality.name+'地区' : '相关支系 · 凉山彝族'}</a></p>` : ''}
    ${['513400','513428','513429'].includes(id)?'<p><a href="#/asset/node-yi-adu-hat">圆盘八方帽</a></p>':''}
    ${id==='513400'?schemePanel(localityMapHref):''}
    ${mapSection(prefecture ? id : row.parent, prefecture ? null : id)}`;
}

// Fit longitude/latitude with a common scale at the group's mid-latitude.
// All rings share this projection; interior rings are retained with evenodd fill.
export function fitDivisionProjection(features, width = 480, height = 360) {
  const points = features.flatMap(({geometry}) => geometry.type === 'MultiPolygon'
    ? geometry.coordinates.flat(2) : geometry.coordinates.flat());
  let west=Infinity, east=-Infinity, south=Infinity, north=-Infinity;
  for (const [lon,lat] of points) {
    west=Math.min(west,lon); east=Math.max(east,lon);
    south=Math.min(south,lat); north=Math.max(north,lat);
  }
  const cos = Math.cos((south+north)*Math.PI/360);
  const scale = Math.min((width-24)/((east-west)*cos),(height-24)/(north-south));
  return ([lon,lat]) => [width/2+(lon-(west+east)/2)*cos*scale, height/2+((north+south)/2-lat)*scale];
}

const datasets = new Map();
function boundaries(group) {
  if (!datasets.has(group)) {
    const url = new URL('./sichuan/'+group+'.geo.json',import.meta.url);
    const request = fetch(url).then(response => {
      if (!response.ok) throw new Error('地图数据读取失败');
      return response.json();
    }).catch(error => { datasets.delete(group); throw error; });
    datasets.set(group,request);
  }
  return datasets.get(group);
}

export async function mountDivisionMap(article, geometryPath) {
  const figure = article.matches('[data-sc-group]') ? article : article.querySelector('[data-sc-group]');
  if (!figure) return;
  const {scGroup:group,scSelected=''} = figure.dataset;
  if (!directory[group]) return;
  const selected=new Set(scSelected.split(/\s+/).filter(Boolean));
  const slot = figure.querySelector('[data-sc-shapes]');
  try {
    const {features} = await boundaries(group);
    if (!article.contains(figure)) return;
    const project = fitDivisionProjection(features);
    const svgNS = 'http://www.w3.org/2000/svg';
    function element(tag,attributes) {
      const node = document.createElementNS(svgNS,tag);
      for (const [key,value] of Object.entries(attributes)) node.setAttribute(key,value);
      return node;
    }
    const svg = element('svg',{viewBox:'0 0 480 360',role:'group','aria-label':divisions.get(group).name+'行政区划'});
    const panel=figure.parentElement?.previousElementSibling;
    const schemes=panel?.matches('.sc-schemes') && group==='513400';
    const markers=[];
    for (const feature of features) {
      const {adcode:id,name,label} = feature.properties;
      const path = element('path',{d:geometryPath(feature.geometry,project),'fill-rule':'evenodd'});
      if (!divisions.has(id)) { svg.append(path); continue; }
      const anchor = element('a',{href:href(id),'aria-label':name});
      if(selected.has(id)){
        if(figure.closest('.ap-source-map'))anchor.setAttribute('data-source-place','');
        else anchor.setAttribute('aria-current','page');
      }
      const title = element('title',{});
      title.textContent = name;
      anchor.append(title,path);
      const [x,y]=project(label);
      if(schemes)markers.push({name:shortName(name),anchor,x,y,title});
      if (schemes || group === province || selected.has(id) || (!selected.size && localities.has(shortName(name)))) {
        const text = element('text',{x,y,'text-anchor':'middle','dominant-baseline':'central','aria-hidden':'true'});
        text.textContent = group === province ? (id === '513400' ? '凉山州' : '乐山') : shortName(name);
        anchor.append(text);
      }
      svg.append(anchor);
    }
    slot.removeAttribute('role');
    slot.replaceChildren(svg);
    if(schemes)mountSchemes(panel,markers);
  } catch {
    slot.textContent = '边界图暂未载入，可通过下方地名继续浏览。';
  }
}
