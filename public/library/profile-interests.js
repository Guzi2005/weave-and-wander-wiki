import { loadWorldMapData, loadWorldDirectory, topologyGeometryPath, drawWorldContext, drawWorldBorders, countryFlagEmoji } from './world-map.js';

const NS = 'http://www.w3.org/2000/svg';
const BOOKMARK_PALETTE = [
  '#314A62', // 靛蓝
  '#6B7F5E', // 苔绿
  '#9A5449', // 朱砂
  '#226e63', // 石青绿
  '#884453', // 绛紫
  '#9d7438', // 赭黄
  '#534781', // 绀紫
  '#5a6f78', // 鸦青
];
const VISITED_FILL = '#b86b43';

const CURATED_TOPICS = [
  '刺绣', '织锦', '蜡染', '植物染', '腰机织造', '百褶裙', '头饰', '发辫', '银饰',
  '家纹', '结绳', '滚边', '盘扣', '版型结构', '纹样语法', '田野调查',
  '摩梭服饰', '藏族服饰', '苗族服饰', '彝族服饰', '汉服结构', '日本和服',
  '乌克兰服饰', '立陶宛服饰', '丝绸之路', '织物材质', '礼服制度', '婚服',
];

function colorFor(seed) {
  let hash = 0;
  for (const ch of String(seed)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return BOOKMARK_PALETTE[hash % BOOKMARK_PALETTE.length];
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
    <div class="profile-world-block">
      <div class="profile-world-head">
        <h3>世界地图</h3>
        <div class="profile-map-modes" role="group" aria-label="地图标记模式">
          <button type="button" data-map-mode="follow" aria-pressed="true">标记关注</button>
          <button type="button" data-map-mode="visited" aria-pressed="false">标记去过</button>
        </div>
        <div class="profile-map-legend" aria-hidden="true">
          <span class="legend-follow"><i></i>关注</span>
          <span class="legend-visited"><i></i>去过</span>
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
      <div class="profile-world-stage">
        <div class="profile-world-tip" hidden></div>
        <div class="profile-world-slot" aria-busy="true"><span class="profile-world-loading">正在绘制世界地图…</span></div>
        <p class="profile-world-note">底图采用<a href="https://bzdt.ch.mnr.gov.cn/" target="_blank" rel="noopener noreferrer">自然资源部标准地图服务系统 ↗</a> 1:1 亿世界地图（保留原比例尺及中国完整版图与南海诸岛十段线），目录依据联合国统计司 M49 编排。</p>
      </div>
    </div>
  `;

  const bookmarksEl = host.querySelector('.profile-bookmarks');
  const followRow = host.querySelector('[data-row="follow"]');
  const visitedRow = host.querySelector('[data-row="visited"]');
  const followTagsEl = host.querySelector('[data-list="follow"]');
  const visitedTagsEl = host.querySelector('[data-list="visited"]');
  const modeButtons = [...host.querySelectorAll('[data-map-mode]')];
  const addBtn = host.querySelector('.profile-tag-add-btn');
  const popover = host.querySelector('.profile-tag-popover');
  const input = host.querySelector('.profile-tag-input');
  const suggestEl = host.querySelector('.profile-tag-suggest');
  const worldToggle = host.querySelector('.profile-world-toggle');
  const worldStage = host.querySelector('.profile-world-stage');
  const worldSlot = host.querySelector('.profile-world-slot');
  const worldTip = host.querySelector('.profile-world-tip');

  let mapMode = 'follow'; // 'follow' | 'visited'
  let countriesDir = [];
  const countryByCode = new Map();
  const pathByCode = new Map();
  const visitedOverlayByCode = new Map();
  let mapReady = false;
  let saving = false;

  const currentInterests = () => Array.isArray(getUser()?.interests) ? [...getUser().interests] : [];
  const currentCountries = () => Array.isArray(getUser()?.countries) ? [...getUser().countries] : [];
  const currentVisited = () => Array.isArray(getUser()?.visitedCountries) ? [...getUser().visitedCountries] : [];

  for (const btn of modeButtons) {
    btn.onclick = () => {
      mapMode = btn.dataset.mapMode;
      for (const b of modeButtons) b.setAttribute('aria-pressed', String(b.dataset.mapMode === mapMode));
    };
  }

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
      chip.style.setProperty('--bm-color', mode === 'visited' ? VISITED_FILL : colorFor('c-' + code));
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
      empty.textContent = '点击右侧「＋ 添加」主题词，或在下方地图直接点选「关注」/「去过」的国家';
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
      path.classList.toggle('is-visited', isVisited);
      path.setAttribute('aria-pressed', String(isFollow || isVisited));
      if (isFollow) path.style.fill = colorFor('c-' + code);
      else if (isVisited) path.style.fill = VISITED_FILL;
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

  async function initMap() {
    try {
      const { topology, data } = await loadWorldMapData('mnr');
      countriesDir = data.countries;
      countryByCode.clear();
      for (const row of countriesDir) countryByCode.set(row.m49Code, row);

      const [minX, minY, maxX, maxY] = topology.bbox;
      const mapW = 1000;
      const mapH = Math.round(mapW * (maxY - minY) / (maxX - minX)) || 625;
      const project = pt => [((pt[0] - minX) / (maxX - minX)) * mapW, ((maxY - pt[1]) / (maxY - minY)) * mapH];
      const svg = svgEl('svg', { class: 'profile-world-svg', viewBox: `0 0 ${mapW} ${mapH}`, role: 'group', 'aria-label': '世界地图，可切换标记关注或去过的国家' });

      // 兼具「关注」与「去过」时的斜纹叠层图案
      const defs = svgEl('defs');
      const pattern = svgEl('pattern', { id: 'profile-visited-hatch', width: '7', height: '7', patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' });
      pattern.append(svgEl('line', { x1: '0', y1: '0', x2: '0', y2: '7', stroke: 'rgba(255,250,242,0.72)', 'stroke-width': '2' }));
      defs.append(pattern);
      svg.append(defs);

      const disputedLayer = svgEl('g', { class: 'profile-world-disputed', 'aria-hidden': 'true' });
      const countryLayer = svgEl('g', { class: 'profile-world-countries' });
      const hatchLayer = svgEl('g', { class: 'profile-world-hatch', 'aria-hidden': 'true' });
      const borderLayer = svgEl('g', { class: 'profile-world-borders', 'aria-hidden': 'true' });

      drawWorldContext(svg, topology, project, '#e6ece8');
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
          'aria-label': `${row.name}，点击标记`,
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
          const flag = countryFlagEmoji(row.isoAlpha2);
          const tags = [];
          if (currentCountries().includes(row.m49Code)) tags.push('关注');
          if (currentVisited().includes(row.m49Code)) tags.push('去过');
          worldTip.textContent = `${flag ? flag + ' ' : ''}${row.name}${tags.length ? ' · ' + tags.join(' / ') : ''}`;
          worldTip.hidden = false;
        });
        p.addEventListener('pointerleave', () => { worldTip.hidden = true; });
        p.addEventListener('click', () => void toggleCountry(row.m49Code, mapMode));
        p.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); void toggleCountry(row.m49Code, mapMode); }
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
