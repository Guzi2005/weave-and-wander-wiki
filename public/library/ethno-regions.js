import {regionCardGrid} from './region-entry-cards.js';
import {tint,variantInk} from './atlas-colors.js';
// 民族志区域图层：19 个地域标签的省级/地市/县级分色视图。
// 数据来自 china-ethno-regions.geo.json，每个标签附边界依据说明。
const NS = 'http://www.w3.org/2000/svg';
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

// 19 个标签的配色。沿用地图和站内分类色卡，
// 同色系内用色相和明度区分，保证相邻标签可辨且整体不跳。
const PALETTE = {
  // 七大区：极淡中性色，靠明度而非色相区分，叠在暖纸底上保持清透
  'huabei': '#d6e4de',
  'dongbei': '#d5e0e9',
  'huadong': '#dbe6d4',
  'huazhong': '#e8e3d4',
  'huanan': '#e6dacb',
  'xinan': '#ded8e7',
  'xibei': '#e9dfd0',
  // Match the inks used by the national atlas and its legend.
  get 'neimenggu-caoyuan'(){return tint(variantInk('mint',0),84);},
  get 'qingzang-gaoyuan'(){return tint(variantInk('lilac',0),81);},
  get 'yungui-gaoyuan'(){return tint(variantInk('leaf',0),88);},
  get 'xiangxi-qiandongnan'(){return tint(variantInk('coral',0),93);},
  get 'dian-xinan'(){return tint(variantInk('lemon',0),90);},
  get 'zhenan-mindong'(){return tint(variantInk('mint',1),94);},
  get 'lingnan'(){return tint(variantInk('lemon',1),100);},
  get 'chuanxi'(){return tint(variantInk('apricot',1),79);},
  get 'xinjiang-nanjiang'(){return tint(variantInk('apricot',0),83);},
  get 'dongbei-sanjiang'(){return tint(variantInk('leaf',1),97);},
  get 'huangtu-gaoyuan'(){return tint(variantInk('coral',1),73);},
  get 'minnan-chaoshan'(){return tint(variantInk('lilac',1),94);}
};

const LEVEL_NAME = { province: '省级', city: '地市/州级', county: '县级' };

let cache = null;

export function loadEthnoRegions(url = new URL('./china-ethno-regions.geo.json', import.meta.url)) {
  if (!cache) {
    cache = fetch(url).then(response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    }).catch(error => { cache = null; throw error; });
  }
  return cache;
}

export function ethnoTagHref(id) { return `#/region/ethno/${encodeURIComponent(id)}`; }

export function readEthnoRoute(hash) {
  const match = /^#\/region\/ethno\/([a-z0-9-]+)$/.exec(hash);
  return match ? match[1] : '';
}

// 与 region-map.js 一致的投影，保证两个图层可叠合。
const project = ([lon, lat]) => [(lon - 73) * 9, (54 - lat) * 10];

function geometryPath(geometry, precision = 2) {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  return polygons.map(polygon => polygon.map(ring => ring.map((point, i) => {
    const [x, y] = project(point);
    return `${i ? 'L' : 'M'}${x.toFixed(precision)},${y.toFixed(precision)}`;
  }).join(' ') + 'Z').join(' ')).join(' ');
}

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

/**
 * 渲染民族志区域图层的骨架（切换按钮 + 标签图例 + 地图槽）。
 * 返回后由 mountEthnoRegions 填充。
 */
export function renderEthnoPanel() {
  return `<div class="er-panel">
    <div class="er-switch" role="group" aria-label="地图图层">
      <button type="button" data-er-layer="province" aria-pressed="true">省级行政区</button>
      <button type="button" data-er-layer="macro" aria-pressed="false">七大区</button>
      <button type="button" data-er-layer="ethno" aria-pressed="false">民族志区域</button>
    </div>
    <div class="er-map-slot" aria-busy="true"><p class="rm-note">正在展开民族志区域地图…</p></div>
    <div class="er-legend" role="list" aria-label="地域标签图例"></div>
    <div class="er-basis" hidden></div>
  </div>`;
}

/**
 * 挂载民族志区域图层。
 * @param {HTMLElement} host 容器
 * @param {object} options
 *   onSelectTag(tagId)  点选标签时回调
 *   selected            初始选中标签 id
 */
export async function mountEthnoRegions(host, { onSelectTag = () => {}, selected = '' } = {}) {
  const abort = new AbortController();
  const panel = host.querySelector('.er-panel');
  if (!panel) return null;

  const legendBox = panel.querySelector('.er-legend');
  const basisBox = panel.querySelector('.er-basis');
  const slot = host.querySelector('.er-map-slot');
  let data = null;
  let layer = 'province';
  let current = selected;
  let unitPaths = new Map();

  function tagsOfLevel(level) {
    if (!data) return [];
    if (level === 'macro') return data.tags.filter(t => t.level === 'macro');
    if (level === 'ethno') return data.tags.filter(t => t.level === 'ethno');
    return [];
  }

  function renderLegend() {
    if (layer === 'province') {
      legendBox.innerHTML = '<p class="er-note">省级行政区视图与左侧地图一致。切换到「七大区」或「民族志区域」查看按地域标签聚合的范围。</p>';
      return;
    }
    const tags = tagsOfLevel(layer);
    legendBox.innerHTML = tags.map(tag => {
      const active = tag.id === current;
      const count = tag.unitCount;
      // 颜色用 data 属性 + CSS 变量赋值，避开 CSP 的 style-src 'self' 限制。
      return `<button type="button" role="listitem" class="er-chip${active ? ' is-active' : ''}"
        data-er-tag="${esc(tag.id)}" data-er-fill="${esc(PALETTE[tag.id] || '#dcebe3')}" aria-pressed="${active}">
        <i aria-hidden="true"></i><span>${esc(tag.name)}</span><small>${count}</small>
      </button>`;
    }).join('');
    for (const chip of legendBox.querySelectorAll('[data-er-fill]')) {
      chip.style.setProperty('--er-fill', chip.dataset.erFill);
    }
  }

  function renderBasis() {
    if (!current) { basisBox.hidden = true; basisBox.innerHTML = ''; return; }
    const tag = data.tags.find(t => t.id === current);
    if (!tag) { basisBox.hidden = true; return; }
    const members = tag.members.map(ad => data.units.find(u => u.adcode === ad)).filter(Boolean);
    const byLevel = { province: [], city: [], county: [] };
    for (const u of members) byLevel[u.level].push(u.name);
    const groups = Object.entries(byLevel)
      .filter(([, list]) => list.length)
      .map(([lv, list]) => `<div><span class="er-level">${LEVEL_NAME[lv]}（${list.length}）</span><p>${esc(list.join('、'))}</p></div>`)
      .join('');
    basisBox.hidden = false;
    basisBox.innerHTML = `<h3>${esc(tag.name)}<small>${esc(tag.basisKind)}</small></h3>
      <p class="er-basis-text">${esc(tag.basis)}</p>
      <div class="er-members">${groups}</div>`;
  }

  function applyLayer() {
    if (!data || !slot) return;
    const svg = slot.querySelector('svg.er-map');
    if (!svg) return;
    const visible = new Set(tagsOfLevel(layer).map(t => t.id));
    for (const [adcode, path] of unitPaths) {
      const unit = data.units.find(u => u.adcode === adcode);
      if (!unit) continue;
      // 省级视图：只画省级单元
      if (layer === 'province') {
        path.style.display = unit.level === 'province' ? '' : 'none';
        path.style.fill = '';
        path.classList.remove('is-active', 'is-dim');
        continue;
      }
      // 标签视图：只画属于当前层级的单元
      const inLayer = unit.tags.some(t => visible.has(t));
      path.style.display = inLayer ? '' : 'none';
      if (!inLayer) continue;
      const activeTag = unit.tags.find(t => t === current);
      if (current && activeTag) {
        path.style.fill = PALETTE[activeTag] || '';
        path.classList.add('is-active');
        path.classList.remove('is-dim');
      } else if (current) {
        path.style.fill = '';
        path.classList.remove('is-active');
        path.classList.add('is-dim');
      } else {
        // 未选中任何标签：按首个所属标签上色
        const first = unit.tags.find(t => visible.has(t));
        path.style.fill = PALETTE[first] || '';
        path.classList.remove('is-active', 'is-dim');
      }
    }
    for (const button of panel.querySelectorAll('[data-er-layer]')) {
      button.setAttribute('aria-pressed', String(button.dataset.erLayer === layer));
    }
  }

  function draw() {
    if (!slot || !data) return;
    const svg = svgEl('svg', {
      class: 'er-map', viewBox: '0 0 600 420', role: 'group',
      'aria-label': '中国民族志区域地图，可切换省级、大区与民族志区域图层',
    });
    const group = svgEl('g');
    svg.append(group);
    // 按层级排序：县在最上，其次地市，最后省，避免大块盖住小块
    const order = { province: 0, city: 1, county: 2 };
    const units = [...data.units].sort((a, b) => order[a.level] - order[b.level]);
    for (const unit of units) {
      const path = svgEl('path', {
        d: geometryPath(unit.geometry),
        class: 'er-unit',
        'data-adcode': unit.adcode,
        'data-level': unit.level,
        'fill-rule': 'evenodd',
      });
      const title = svgEl('title');
      title.textContent = `${unit.name}（${LEVEL_NAME[unit.level]}）`;
      path.append(title);
      path.addEventListener('click', () => {
        const tagId = unit.tags.find(t => data.tags.find(x => x.id === t && x.level === (layer === 'macro' ? 'macro' : 'ethno')));
        if (tagId) select(tagId);
      }, { signal: abort.signal });
      group.append(path);
      unitPaths.set(unit.adcode, path);
    }
    slot.replaceChildren(svg);
    applyLayer();
  }

  function select(tagId) {
    current = current === tagId ? '' : tagId;
    renderLegend();
    renderBasis();
    applyLayer();
    onSelectTag(current);
  }

  panel.addEventListener('click', event => {
    const layerButton = event.target.closest('[data-er-layer]');
    if (layerButton) {
      layer = layerButton.dataset.erLayer;
      if (layer === 'province') current = '';
      else if (current && !tagsOfLevel(layer).some(t => t.id === current)) current = '';
      renderLegend(); renderBasis(); applyLayer();
      return;
    }
    const tagButton = event.target.closest('[data-er-tag]');
    if (tagButton) select(tagButton.dataset.erTag);
  }, { signal: abort.signal });

  try {
    data = await loadEthnoRegions();
    if (abort.signal.aborted) return null;
    draw();
    renderLegend();
    renderBasis();
  } catch (error) {
    legendBox.innerHTML = `<p class="er-note">民族志区域数据暂时无法加载。${esc(error.message || '')}</p>`;
  }

  return {
    select(tagId) { current = tagId; renderLegend(); renderBasis(); applyLayer(); },
    destroy() { abort.abort(); unitPaths = new Map(); },
  };
}

/** 标签条目页：范围说明 + 成员清单 + 依据。 */
export function renderEthnoTagArticle(tagId, data) {
  const tag = data?.tags?.find(t => t.id === tagId);
  if (!tag) return null;
  const units = tag.members.map(ad => data.units.find(u => u.adcode === ad)).filter(Boolean);
  const byLevel = { province: [], city: [], county: [] };
  for (const u of units) byLevel[u.level].push(u.name);
  const groups = Object.entries(byLevel)
    .filter(([, list]) => list.length)
    .map(([lv, list]) => `<div class="er-article-group"><span class="er-level">${LEVEL_NAME[lv]}（${list.length}）</span><p>${esc(list.join('、'))}</p></div>`)
    .join('');
  const peers = data.tags.filter(t => t.level === tag.level && t.id !== tag.id)
    .map(t => ({href:ethnoTagHref(t.id),title:t.name}));
  return `<section class="rm-knowledge-section er-article" data-toc-title="地域范围">
    <h2>地域范围</h2>
    <p class="er-article-kind">${esc(tag.basisKind)}</p>
    <p class="er-article-basis">${esc(tag.basis)}</p>
    <h3>所辖行政单元</h3>
    ${groups}
    <h3>同层级其他标签</h3>
    <nav class="er-article-peers">${regionCardGrid(peers)}</nav>
  </section>`;
}

export { PALETTE, LEVEL_NAME };
