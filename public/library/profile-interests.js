import { loadWorldMapData, loadWorldDirectory, topologyGeometryPath, drawWorldContext, drawWorldBorders, countryFlagEmoji } from './world-map.js';

const NS = 'http://www.w3.org/2000/svg';
// 本站配色方案清新版本（清岚靛、石青碧、新竹绿、杏陶珊瑚、藕荷紫、浅赭金）
const BOOKMARK_PALETTE = [
  '#4F7F9E', // 晴岚靛
  '#559489', // 石青碧
  '#6B9670', // 新竹绿
  '#C8745C', // 杏陶红
  '#7A709E', // 浅绛紫
  '#B68B4C', // 浅赭黄
  '#5A8B97', // 浅鸦青
  '#9E6674', // 浅绯梅
];
// 世界地图「关注」清新冷青/草木色阶（与暖珊瑚「去过」形成明朗对比）
const FOLLOW_MAP_PALETTE = [
  '#6292B3', // 晴岚靛
  '#5CA396', // 浅石青
  '#7BA880', // 新竹绿
  '#719BB8', // 远山缥
  '#65A4A2', // 松石碧
];
const VISITED_MAP_FILL = '#DF876D'; // 清新柿陶珊瑚
const VISITED_CHIP_COLOR = '#C86E54';
const MIN_ZOOM = 1;
const MAX_ZOOM = 12;

const CURATED_TOPICS = [
  '刺绣', '织锦', '蜡染', '植物染', '腰机织造', '百褶裙', '头饰', '发辫', '银饰',
  '家纹', '结绳', '滚边', '盘扣', '版型结构', '纹样语法', '田野调查',
  '摩梭服饰', '藏族服饰', '苗族服饰', '彝族服饰', '汉服结构', '日本和服',
  '乌克兰服饰', '立陶宛服饰', '丝绸之路', '织物材质', '礼服制度', '婚服',
];

function hashSeed(seed) {
  let hash = 0;
  for (const ch of String(seed)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return hash;
}

function colorFor(seed) {
  return BOOKMARK_PALETTE[hashSeed(seed) % BOOKMARK_PALETTE.length];
}

function followMapColorFor(code) {
  return FOLLOW_MAP_PALETTE[hashSeed('c-' + code) % FOLLOW_MAP_PALETTE.length];
}

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

export function mountProfileInterests(host, { getUser, onSave }) {
  host.innerHTML = `
    <div class="profile-interests-head">
      <h2>感兴趣的主题词</h2>
      <div class="profile-tag-adder">
        <button type="button" class="profile-tag-add-btn" aria-expanded="false" title="添加感兴趣主题词或国别">＋ 添加</button>
        <div class="profile-tag-popover" hidden>
          <input type="text" class="profile-tag-input" placeholder="主题词或国别（如：蜡染、日本）" maxlength="32" autocomplete="off" aria-label="添加主题词或国别">
          <ul class="profile-tag-suggest" role="listbox" hidden></ul>
        </div>
      </div>
    </div>
    <div class="profile-bookmarks" role="list" aria-label="已选主题词"></div>
    <div class="profile-world-block" data-editing="false" data-brush="follow">
      <div class="profile-world-head">
        <h3>世界地图</h3>
        <div class="profile-world-viewswitch" role="group" aria-label="地图模式切换">
          <button type="button" data-world-editing="false" aria-pressed="true">查看</button>
          <button type="button" data-world-editing="true" aria-pressed="false">编辑</button>
        </div>
        <div class="profile-map-modes" role="group" aria-label="地图标记画笔" hidden>
          <button type="button" data-map-mode="follow" aria-pressed="true"><i class="brush-dot is-follow" aria-hidden="true"></i>标记关注</button>
          <button type="button" data-map-mode="visited" aria-pressed="false"><i class="brush-dot is-visited" aria-hidden="true"></i>标记去过</button>
        </div>
        <div class="profile-map-legend" aria-hidden="true">
          <span class="legend-follow"><i></i>关注</span>
          <span class="legend-visited"><i></i>去过</span>
          <span class="legend-both"><i></i>均已标记</span>
        </div>
        <button type="button" class="profile-world-toggle" aria-expanded="true">收起地图</button>
      </div>
      <div class="profile-country-rows">
        <div class="profile-country-row" data-row="follow" hidden>
          <span class="profile-country-row-label">关注</span>
          <div class="profile-country-tags" data-list="follow" role="list" aria-label="关注的国别"></div>
        </div>
        <div class="profile-country-row" data-row="visited" hidden>
          <span class="profile-country-row-label">去过</span>
          <div class="profile-country-tags" data-list="visited" role="list" aria-label="去过的国家"></div>
        </div>
      </div>
      <div class="profile-world-stage" data-zoomed="false">
        <div class="profile-world-viewport">
          <div class="profile-world-tip" hidden></div>
          <div class="profile-world-slot" aria-busy="true"><span class="profile-world-loading">正在绘制世界地图…</span></div>
          <div class="profile-world-zoom" role="group" aria-label="地图缩放控制">
            <span class="profile-world-zoom-readout" aria-live="polite" hidden>1.0×</span>
            <button type="button" data-zoom-action="in" aria-label="放大地图" title="放大地图">＋</button>
            <button type="button" data-zoom-action="out" aria-label="缩小地图" title="缩小地图" disabled>−</button>
            <button type="button" data-zoom-action="reset" aria-label="复位地图视图" title="复位视图" hidden>复位</button>
          </div>
        </div>
        <p class="profile-world-note">底图采用<a href="https://bzdt.ch.mnr.gov.cn/" target="_blank" rel="noopener noreferrer">自然资源部标准地图服务系统 ↗</a> 1:1 亿世界地图（保留原比例尺及中国完整版图与南海诸岛十段线），目录依据联合国统计司 M49 编排；支持滚轮缩放与拖拽平移。</p>
      </div>
    </div>
  `;

  const bookmarksEl = host.querySelector('.profile-bookmarks');
  const worldBlock = host.querySelector('.profile-world-block');
  const followRow = host.querySelector('[data-row="follow"]');
  const visitedRow = host.querySelector('[data-row="visited"]');
  const followTagsEl = host.querySelector('[data-list="follow"]');
  const visitedTagsEl = host.querySelector('[data-list="visited"]');
  const viewSwitchButtons = [...host.querySelectorAll('[data-world-editing]')];
  const mapModesEl = host.querySelector('.profile-map-modes');
  const modeButtons = [...host.querySelectorAll('[data-map-mode]')];
  const addBtn = host.querySelector('.profile-tag-add-btn');
  const popover = host.querySelector('.profile-tag-popover');
  const input = host.querySelector('.profile-tag-input');
  const suggestEl = host.querySelector('.profile-tag-suggest');
  const worldToggle = host.querySelector('.profile-world-toggle');
  const worldStage = host.querySelector('.profile-world-stage');
  const worldSlot = host.querySelector('.profile-world-slot');
  const worldTip = host.querySelector('.profile-world-tip');
  const zoomReadout = host.querySelector('.profile-world-zoom-readout');
  const zoomInBtn = host.querySelector('[data-zoom-action="in"]');
  const zoomOutBtn = host.querySelector('[data-zoom-action="out"]');
  const zoomResetBtn = host.querySelector('[data-zoom-action="reset"]');

  let editingMap = false; // false = 查看模式, true = 编辑模式
  let mapMode = 'follow'; // 'follow' | 'visited'
  let countriesDir = [];
  const countryByCode = new Map();
  const pathByCode = new Map();
  const visitedOverlayByCode = new Map();
  let mapReady = false;
  let saving = false;
  let mapSvg = null;
  let hatchPatternEl = null;
  let mapW = 1000;
  let mapH = 625;
  let viewBox = { x: 0, y: 0, w: mapW, h: mapH };
  let didDrag = false;

  const currentInterests = () => Array.isArray(getUser()?.interests) ? [...getUser().interests] : [];
  const currentCountries = () => Array.isArray(getUser()?.countries) ? [...getUser().countries] : [];
  const currentVisited = () => Array.isArray(getUser()?.visitedCountries) ? [...getUser().visitedCountries] : [];

  function syncEditState() {
    worldBlock.dataset.editing = String(editingMap);
    worldBlock.dataset.brush = mapMode;
    mapModesEl.hidden = !editingMap;
    for (const b of viewSwitchButtons) {
      b.setAttribute('aria-pressed', String((b.dataset.worldEditing === 'true') === editingMap));
    }
    for (const [code, path] of pathByCode) {
      const row = countryByCode.get(code);
      const name = row?.name || `M49:${code}`;
      path.setAttribute(
        'aria-label',
        editingMap
          ? `${name}，点击${mapMode === 'visited' ? '标记或取消去过' : '标记或取消关注'}`
          : `${name}，点击前往地域词条`
      );
    }
  }

  for (const btn of viewSwitchButtons) {
    btn.onclick = () => {
      editingMap = btn.dataset.worldEditing === 'true';
      syncEditState();
    };
  }

  for (const btn of modeButtons) {
    btn.onclick = () => {
      mapMode = btn.dataset.mapMode;
      for (const b of modeButtons) b.setAttribute('aria-pressed', String(b.dataset.mapMode === mapMode));
      syncEditState();
    };
  }

  function clampViewBox(box) {
    const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, mapW / Math.max(1, box.w)));
    const w = mapW / zoom;
    const h = mapH / zoom;
    const x = Math.max(0, Math.min(Math.max(0, mapW - w), box.x));
    const y = Math.max(0, Math.min(Math.max(0, mapH - h), box.y));
    return { x, y, w, h, zoom };
  }

  function applyViewBox(nextBox) {
    const { x, y, w, h, zoom } = clampViewBox(nextBox);
    viewBox = { x, y, w, h };
    if (mapSvg) {
      mapSvg.setAttribute('viewBox', `${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`);
    }
    if (hatchPatternEl) {
      hatchPatternEl.setAttribute('patternTransform', `scale(${(1 / zoom).toFixed(4)}) rotate(45)`);
    }
    const zoomed = zoom > 1.02;
    worldStage.dataset.zoomed = String(zoomed);
    zoomReadout.hidden = !zoomed;
    zoomReadout.textContent = `${zoom.toFixed(1)}×`;
    zoomResetBtn.hidden = !zoomed;
    zoomOutBtn.disabled = !zoomed;
    zoomInBtn.disabled = zoom >= MAX_ZOOM - 0.05;
  }

  function zoomAround(factor, px = 0.5, py = 0.5) {
    if (!mapSvg) return;
    const curZoom = mapW / viewBox.w;
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, curZoom * factor));
    const nextW = mapW / nextZoom;
    const nextH = mapH / nextZoom;
    const anchorX = viewBox.x + px * viewBox.w;
    const anchorY = viewBox.y + py * viewBox.h;
    applyViewBox({ x: anchorX - px * nextW, y: anchorY - py * nextH, w: nextW, h: nextH });
  }

  zoomInBtn.onclick = () => zoomAround(1.45, 0.5, 0.5);
  zoomOutBtn.onclick = () => zoomAround(1 / 1.45, 0.5, 0.5);
  zoomResetBtn.onclick = () => applyViewBox({ x: 0, y: 0, w: mapW, h: mapH });

  // 滚轮缩放（以指针位置为中心）
  worldSlot.addEventListener('wheel', event => {
    if (!mapSvg) return;
    event.preventDefault();
    const rect = mapSvg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    const factor = Math.exp(-event.deltaY * 0.0014);
    zoomAround(factor, px, py);
  }, { passive: false });

  // 放大后支持左键拖拽平移
  let dragState = null;
  worldSlot.addEventListener('pointerdown', event => {
    if (!mapSvg || event.button !== 0) return;
    if (mapW / viewBox.w <= 1.02) return;
    dragState = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startBoxX: viewBox.x,
      startBoxY: viewBox.y,
      moved: false,
    };
  });
  worldSlot.addEventListener('pointermove', event => {
    if (!dragState || event.pointerId !== dragState.pointerId || !mapSvg) return;
    const dx = event.clientX - dragState.startClientX;
    const dy = event.clientY - dragState.startClientY;
    if (!dragState.moved && Math.hypot(dx, dy) > 4) {
      dragState.moved = true;
      didDrag = true;
      worldStage.classList.add('is-dragging');
      try { worldSlot.setPointerCapture(event.pointerId); } catch {}
    }
    if (!dragState.moved) return;
    const rect = mapSvg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    applyViewBox({
      x: dragState.startBoxX - dx * (viewBox.w / rect.width),
      y: dragState.startBoxY - dy * (viewBox.h / rect.height),
      w: viewBox.w,
      h: viewBox.h,
    });
  });
  function endDrag(event) {
    if (!dragState || (event && event.pointerId !== dragState.pointerId)) return;
    const wasMoved = dragState.moved;
    dragState = null;
    worldStage.classList.remove('is-dragging');
    if (wasMoved) {
      try { worldSlot.releasePointerCapture(event.pointerId); } catch {}
      setTimeout(() => { didDrag = false; }, 0);
    }
  }
  worldSlot.addEventListener('pointerup', endDrag);
  worldSlot.addEventListener('pointercancel', endDrag);

  function closePopover() {
    popover.hidden = true;
    suggestEl.hidden = true;
    input.value = '';
    addBtn.setAttribute('aria-expanded', 'false');
  }

  async function saveChanges(patch) {
    if (saving) return;
    saving = true;
    try {
      await onSave(patch);
    } finally {
      saving = false;
    }
  }

  async function addInterest(label) {
    const clean = label.trim().slice(0, 32);
    if (!clean) return;
    const list = currentInterests();
    if (list.includes(clean) || list.length >= 30) { closePopover(); return; }
    closePopover();
    await saveChanges({ interests: [...list, clean] });
  }

  async function removeInterest(label) {
    const next = currentInterests().filter(item => item !== label);
    await saveChanges({ interests: next });
  }

  async function toggleCountry(code, mode = mapMode) {
    if (!/^\d{3}$/.test(code)) return;
    if (mode === 'visited') {
      const list = currentVisited();
      const exists = list.includes(code);
      const next = exists ? list.filter(c => c !== code) : [...list.slice(0, 119), code];
      await saveChanges({ visitedCountries: next });
    } else {
      const list = currentCountries();
      const exists = list.includes(code);
      const next = exists ? list.filter(c => c !== code) : [...list.slice(0, 79), code];
      await saveChanges({ countries: next });
    }
  }

  function buildCountryChips(container, codes, mode) {
    container.replaceChildren();
    for (const code of codes) {
      const row = countryByCode.get(code);
      const name = row?.name || `M49:${code}`;
      const flag = countryFlagEmoji(row?.isoAlpha2);
      const chip = document.createElement('span');
      chip.className = 'profile-bookmark-tag is-country' + (mode === 'visited' ? ' is-visited' : '');
      chip.setAttribute('role', 'listitem');
      chip.style.setProperty('--bm-color', mode === 'visited' ? VISITED_CHIP_COLOR : followMapColorFor(code));
      const link = document.createElement('a');
      link.href = `/#/region/world-${code}`;
      link.className = 'profile-bookmark-label';
      link.textContent = `${flag ? flag + ' ' : ''}${name}`;
      link.title = `前往 ${name} 地域词条`;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'profile-bookmark-remove';
      del.setAttribute('aria-label', mode === 'visited' ? `取消「去过」${name}` : `取消关注 ${name}`);
      del.textContent = '×';
      del.onclick = () => void toggleCountry(code, mode);
      chip.append(link, del);
      container.append(chip);
    }
  }

  function renderTags() {
    const interests = currentInterests();
    bookmarksEl.replaceChildren();
    if (!interests.length) {
      const empty = document.createElement('span');
      empty.className = 'profile-bookmarks-empty';
      empty.textContent = '点击右侧「＋ 添加」主题词，或在下方地图切至「编辑」模式标记关注或去过的国家';
      bookmarksEl.append(empty);
    } else {
      for (const topic of interests) {
        const chip = document.createElement('span');
        chip.className = 'profile-bookmark-tag';
        chip.setAttribute('role', 'listitem');
        chip.style.setProperty('--bm-color', colorFor(topic));
        const text = document.createElement('a');
        text.href = '/#/atlas';
        text.className = 'profile-bookmark-label';
        text.textContent = topic;
        text.title = `浏览「${topic}」相关内容`;
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'profile-bookmark-remove';
        del.setAttribute('aria-label', `移除 ${topic}`);
        del.textContent = '×';
        del.onclick = () => void removeInterest(topic);
        chip.append(text, del);
        bookmarksEl.append(chip);
      }
    }

    const followCodes = currentCountries();
    const visitedCodes = currentVisited();
    followRow.hidden = !followCodes.length;
    visitedRow.hidden = !visitedCodes.length;
    buildCountryChips(followTagsEl, followCodes, 'follow');
    buildCountryChips(visitedTagsEl, visitedCodes, 'visited');
    paintMapSelection();
  }

  function paintMapSelection() {
    if (!mapReady) return;
    const followSet = new Set(currentCountries());
    const visitedSet = new Set(currentVisited());
    for (const [code, path] of pathByCode) {
      const isFollow = followSet.has(code);
      const isVisited = visitedSet.has(code);
      path.classList.toggle('is-selected', isFollow || isVisited);
      path.classList.toggle('is-follow', isFollow);
      path.classList.toggle('is-visited', isVisited);
      path.classList.toggle('is-both', isFollow && isVisited);
      path.setAttribute('aria-pressed', String(isFollow || isVisited));
      if (isFollow) path.style.fill = followMapColorFor(code);
      else if (isVisited) path.style.fill = VISITED_MAP_FILL;
      else path.style.fill = '';
      const overlay = visitedOverlayByCode.get(code);
      if (overlay) overlay.style.display = (isFollow && isVisited) ? '' : 'none';
    }
  }

  function renderSuggestions() {
    const q = input.value.trim().toLowerCase();
    const chosenTopics = new Set(currentInterests());
    const chosenList = new Set(mapMode === 'visited' ? currentVisited() : currentCountries());
    const items = [];

    if (q) {
      for (const row of countriesDir) {
        if (chosenList.has(row.m49Code)) continue;
        const hay = `${row.name} ${row.isoAlpha2 || ''} ${row.isoAlpha3 || ''} ${row.regionName || ''}`.toLowerCase();
        if (hay.includes(q)) {
          const modeLabel = mapMode === 'visited' ? '标记去过' : '关注国别';
          items.push({ type: 'country', code: row.m49Code, label: row.name, sub: `${countryFlagEmoji(row.isoAlpha2)} ${modeLabel}`.trim() });
          if (items.length >= 6) break;
        }
      }
    }
    for (const topic of CURATED_TOPICS) {
      if (chosenTopics.has(topic)) continue;
      if (!q || topic.toLowerCase().includes(q)) {
        items.push({ type: 'topic', label: topic, sub: '主题词' });
        if (items.length >= 10) break;
      }
    }
    if (q && !chosenTopics.has(input.value.trim()) && !items.some(i => i.type === 'topic' && i.label.toLowerCase() === q)) {
      items.push({ type: 'topic', label: input.value.trim(), sub: '添加自定义主题词' });
    }

    suggestEl.replaceChildren();
    for (const entry of items) {
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      const strong = document.createElement('span');
      strong.textContent = entry.label;
      const small = document.createElement('small');
      small.textContent = entry.sub;
      li.append(strong, small);
      li.onpointerdown = e => e.preventDefault();
      li.onclick = () => {
        if (entry.type === 'country') { closePopover(); void toggleCountry(entry.code, mapMode); }
        else void addInterest(entry.label);
      };
      suggestEl.append(li);
    }
    suggestEl.hidden = !items.length;
  }

  addBtn.onclick = () => {
    const opening = popover.hidden;
    if (opening) {
      popover.hidden = false;
      addBtn.setAttribute('aria-expanded', 'true');
      input.focus();
      renderSuggestions();
    } else {
      closePopover();
    }
  };
  input.addEventListener('input', renderSuggestions);
  input.addEventListener('focus', renderSuggestions);
  input.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closePopover(); addBtn.focus(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const first = suggestEl.querySelector('[role=option]');
      if (first) first.click();
      else if (input.value.trim()) void addInterest(input.value.trim());
    }
  });
  document.addEventListener('pointerdown', e => {
    if (!popover.hidden && !host.querySelector('.profile-tag-adder').contains(e.target)) closePopover();
  });

  worldToggle.onclick = () => {
    const expanded = worldToggle.getAttribute('aria-expanded') === 'true';
    worldToggle.setAttribute('aria-expanded', String(!expanded));
    worldToggle.textContent = expanded ? '展开地图' : '收起地图';
    worldStage.hidden = expanded;
  };

  function countryTooltipText(row) {
    const flag = countryFlagEmoji(row.isoAlpha2);
    const isFollow = currentCountries().includes(row.m49Code);
    const isVisited = currentVisited().includes(row.m49Code);
    const tags = [];
    if (isFollow) tags.push('关注');
    if (isVisited) tags.push('去过');
    const prefix = `${flag ? flag + ' ' : ''}${row.name}`;
    if (editingMap) {
      const activeMarked = mapMode === 'visited' ? isVisited : isFollow;
      const action = activeMarked
        ? (mapMode === 'visited' ? '点击取消去过' : '点击取消关注')
        : (mapMode === 'visited' ? '点击标记去过' : '点击标记关注');
      return `${prefix}${tags.length ? ' · ' + tags.join(' / ') : ''} · ${action}`;
    }
    return `${prefix}${tags.length ? ' · ' + tags.join(' / ') : ''} · 点击前往词条`;
  }

  function handleCountryActivate(row) {
    if (didDrag) return;
    if (editingMap) {
      void toggleCountry(row.m49Code, mapMode).then(() => {
        if (!worldTip.hidden) worldTip.textContent = countryTooltipText(row);
      });
    } else {
      location.href = `/#/region/world-${row.m49Code}`;
    }
  }

  async function initMap() {
    try {
      const { topology, data } = await loadWorldMapData('mnr');
      countriesDir = data.countries;
      countryByCode.clear();
      for (const row of countriesDir) countryByCode.set(row.m49Code, row);

      const [minX, minY, maxX, maxY] = topology.bbox;
      mapW = 1000;
      mapH = Math.round(mapW * (maxY - minY) / (maxX - minX)) || 625;
      viewBox = { x: 0, y: 0, w: mapW, h: mapH };
      const project = pt => [((pt[0] - minX) / (maxX - minX)) * mapW, ((maxY - pt[1]) / (maxY - minY)) * mapH];
      const svg = svgEl('svg', { class: 'profile-world-svg', viewBox: `0 0 ${mapW} ${mapH}`, role: 'group', 'aria-label': '世界地图，支持滚轮缩放及查看或编辑国家标记' });
      mapSvg = svg;

      // 兼具「关注」与「去过」时的清新双色丝织斜纹叠层
      const defs = svgEl('defs');
      const pattern = svgEl('pattern', { id: 'profile-visited-hatch', width: '8', height: '8', patternUnits: 'userSpaceOnUse', patternTransform: 'scale(1) rotate(45)' });
      pattern.append(svgEl('line', { x1: '0', y1: '0', x2: '0', y2: '8', stroke: VISITED_MAP_FILL, 'stroke-width': '3.4', 'stroke-opacity': '0.88' }));
      defs.append(pattern);
      hatchPatternEl = pattern;
      svg.append(defs);

      const disputedLayer = svgEl('g', { class: 'profile-world-disputed', 'aria-hidden': 'true' });
      const countryLayer = svgEl('g', { class: 'profile-world-countries' });
      const hatchLayer = svgEl('g', { class: 'profile-world-hatch', 'aria-hidden': 'true' });
      const borderLayer = svgEl('g', { class: 'profile-world-borders', 'aria-hidden': 'true' });

      drawWorldContext(svg, topology, project, '#eaf1ed');
      for (const name of ['克什米尔地区', '英国阿根廷争议地区']) {
        for (const geometry of topology.objects[name]?.geometries || []) {
          const d = topologyGeometryPath(topology, geometry, project);
          if (d) disputedLayer.append(svgEl('path', { d, 'fill-rule': 'evenodd' }));
        }
      }
      const geometries = topology.objects['分国设色无底色'].geometries;
      pathByCode.clear();
      visitedOverlayByCode.clear();
      for (const row of countriesDir) {
        const d = topologyGeometryPath(topology, geometries[row.featureIndex], project);
        if (!d) continue;
        const p = svgEl('path', {
          d,
          class: 'profile-world-country',
          tabindex: '0',
          role: 'button',
          'data-code': row.m49Code,
          'aria-label': `${row.name}，点击前往地域词条`,
          'aria-pressed': 'false',
          'fill-rule': 'evenodd',
        });
        const hatch = svgEl('path', {
          d,
          fill: 'url(#profile-visited-hatch)',
          'fill-rule': 'evenodd',
          'pointer-events': 'none',
        });
        hatch.style.display = 'none';

        p.addEventListener('pointerenter', () => {
          worldTip.textContent = countryTooltipText(row);
          worldTip.hidden = false;
        });
        p.addEventListener('pointerleave', () => { worldTip.hidden = true; });
        p.addEventListener('click', () => handleCountryActivate(row));
        p.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleCountryActivate(row); }
        });
        countryLayer.append(p);
        hatchLayer.append(hatch);
        pathByCode.set(row.m49Code, p);
        visitedOverlayByCode.set(row.m49Code, hatch);
      }
      drawWorldBorders(borderLayer, topology, project);
      svg.append(disputedLayer, countryLayer, hatchLayer, borderLayer);
      worldSlot.replaceChildren(svg);
      worldSlot.setAttribute('aria-busy', 'false');
      mapReady = true;
      syncEditState();
      applyViewBox(viewBox);
      renderTags();
    } catch {
      try {
        const dir = await loadWorldDirectory();
        countriesDir = dir.countries || [];
        for (const row of countriesDir) countryByCode.set(row.m49Code, row);
      } catch {}
      worldSlot.innerHTML = '<span class="profile-world-loading">世界地图加载失败，仍可在上方添加国别</span>';
      worldSlot.setAttribute('aria-busy', 'false');
      renderTags();
    }
  }

  void initMap();
  return { refresh: renderTags };
}
