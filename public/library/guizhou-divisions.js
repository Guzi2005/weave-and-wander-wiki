// Boundaries are the DataV areas_v3 snapshot. 522727 平塘县 has no _full file
// (no sub-district polygons), so towns are located by point instead of outline.
import directory from './guizhou/directory.json' with {type:'json'};
import {breadcrumbHTML} from './breadcrumb.js';

const province = '520000';
const divisions = new Map([[province,{id:province,name:'贵州省'}]]);
for (const [parent, children] of Object.entries(directory)) {
  for (const [id,name] of children) divisions.set(id,{id,name,parent});
}
export const guizhouChildren = id => (directory[id]||[]).map(([code])=>divisions.get(code));
export const guizhouDivision = id => divisions.get(id);
const href = id => '#/region/'+id;
const link = row => `<a href="${href(row.id)}">${row.name}</a>`;

// 乡镇级：DataV 只到县级，乡镇用镇政府驻地的经纬度落点。
// 代码取国家统计局 2023 年区划代码（522727106000 甲茶镇）。
export const towns = [
  {
    id: '522727106', name: '甲茶镇', parent: '522727', code: '522727106000',
    seat: '摆河村场坝组', coordinates: [107.219498, 25.752886],
    villages: ['摆河村','兴荣村','新优村','摆洗村','金贡村','马场村','甲茶村','兴发村','冗空村','堡上村','拉抹村','团结村','六寨村'],
    source: {title:'平塘县（2023 年）行政区划', url:'https://xzqh.org/show/china/2023/52/522727.html', publisher:'区划地名网', accessed:'2026-12-09'}
  }
];
const townById = new Map(towns.map(row => [row.id,row]));
export const guizhouTown = id => townById.get(id);
export const townsIn = id => towns.filter(row => row.parent === id);
const townHref = id => '#/region/'+id;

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

export function guizhouProvinceMap(id) {
  return id === province ? mapSection(province) : '';
}

function townSection(rows) {
  const items = rows.map(town =>
    `<li><a href="${townHref(town.id)}">${town.name}</a><small>${town.code} · 镇政府驻${town.seat}</small></li>`).join('');
  const sources = [...new Map(rows.map(row => [row.source.url,row.source])).values()];
  return `<section class="sc-division-section" data-toc-title="下辖乡镇">
    <h2>下辖乡镇</h2>
    <ul class="sc-town-list">${items}</ul>
    <p class="sc-division-note">乡镇级无公开矢量边界，本站按镇政府驻地经纬度落点，不绘制乡镇轮廓。</p>
    <p class="sc-division-source">依据：${sources.map(source => `<a href="${source.url}" target="_blank" rel="noreferrer">${source.title}</a>（${source.publisher}，查阅于 ${source.accessed}）`).join('；')}。</p>
  </section>`;
}

export function renderGuizhouDivision(id) {
  const town = townById.get(id);
  if (town) {
    const county = divisions.get(town.parent);
    const prefecture = divisions.get(county.parent);
    const crumbs = [['服饰图鉴','#/atlas'],['中国地域索引','#/regions'],['贵州省',href(province)],[prefecture.name,href(prefecture.id)],[county.name,href(county.id)]];
    return `${breadcrumbHTML(...crumbs,town.name)}<div class="rm-eyebrow">Township entry</div><h1>${town.name}</h1>
      <dl class="ich-facts"><dt>上级行政区</dt><dd>${link(county)}</dd><dt>行政区划代码</dt><dd>${town.code}</dd><dt>镇政府驻地</dt><dd>${town.seat}</dd><dt>下辖行政村</dt><dd>${town.villages.length} 个</dd></dl>
      <section class="rm-knowledge-section"><h2>下辖行政村</h2><p>${town.villages.join('、')}</p></section>
      <p class="sc-division-source">依据：<a href="${town.source.url}" target="_blank" rel="noreferrer">${town.source.title}</a>（${town.source.publisher}，查阅于 ${town.source.accessed}）。</p>`;
  }
  const row = divisions.get(id);
  if (!row?.parent) return null;
  const parent = divisions.get(row.parent);
  const prefecture = row.parent === province;
  const crumbs = [['服饰图鉴','#/atlas'],['中国地域索引','#/regions'],['贵州省',href(province)]];
  if (!prefecture) crumbs.push([parent.name,href(parent.id)]);
  const towns = townsIn(id);
  return `${breadcrumbHTML(...crumbs,row.name)}<div class="rm-eyebrow">Division entry</div><h1>${row.name}</h1>
    <dl class="ich-facts"><dt>上级行政区</dt><dd>${link(parent)}</dd><dt>行政区划代码</dt><dd>${id}</dd></dl>
    ${mapSection(directory[id] ? id : row.parent, directory[id] ? null : id)}
    ${towns.length ? townSection(towns) : ''}`;
}

// Fit longitude/latitude with a common scale at the group's mid-latitude.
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
    const url = new URL('./guizhou/'+group+'.geo.json',import.meta.url);
    const request = fetch(url).then(response => {
      if (!response.ok) throw new Error('地图数据读取失败');
      return response.json();
    }).catch(error => { datasets.delete(group); throw error; });
    datasets.set(group,request);
  }
  return datasets.get(group);
}

export async function mountGuizhouDivisionMap(article, geometryPath) {
  const figure = article.matches('[data-sc-group]') ? article : article.querySelector('[data-sc-group]');
  if (!figure) return;
  const {scGroup:group,scSelected:selected} = figure.dataset;
  if (!group.startsWith('52')) return;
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
    for (const feature of features) {
      const {adcode:id,name,center,centroid} = feature.properties;
      const path = element('path',{d:geometryPath(feature.geometry,project),'fill-rule':'evenodd'});
      if (!divisions.has(String(id))) { svg.append(path); continue; }
      const anchor = element('a',{href:href(String(id)),'aria-label':name});
      if (String(id) === selected) anchor.setAttribute('aria-current','page');
      const title = element('title',{});
      title.textContent = name;
      anchor.append(title,path);
      const [x,y]=project(centroid||center);
      if (group === province || String(id) === selected) {
        const text = element('text',{x,y,'text-anchor':'middle','dominant-baseline':'central','aria-hidden':'true'});
        text.textContent = name;
        anchor.append(text);
      }
      svg.append(anchor);
    }
    // 乡镇落点：只在选中该县时标出，避免市州图上堆满标记。
    for (const town of towns.filter(row => group === province || row.parent === selected)) {
      const [x,y] = project(town.coordinates);
      const anchor = element('a',{href:townHref(town.id),'aria-label':town.name});
      const title = element('title',{});
      title.textContent = town.name;
      anchor.append(title,element('circle',{cx:x,cy:y,r:4,class:'sc-town-dot'}));
      const text = element('text',{x:x+6,y,'dominant-baseline':'central','aria-hidden':'true'});
      text.textContent = town.name;
      anchor.append(text);
      svg.append(anchor);
    }
    slot.removeAttribute('role');
    slot.replaceChildren(svg);
  } catch {
    slot.textContent = '边界图暂未载入，可通过下方地名继续浏览。';
  }
}
