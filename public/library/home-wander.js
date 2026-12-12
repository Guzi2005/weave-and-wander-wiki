import {readPageJSON} from './read-page-json.js';
import {withResearchPresets} from './research-presets.js';
import {researchEntryHref} from './research-routes.js';
import {kamonImageHref} from './black-silk.js';
import {recordImages, exhibitionImages, heritageImages} from './image-library.js';
import {loadMediaAnnotations} from './image-taxonomy.js';
import {yanchuan} from './ich/yanchuan.js';
import {loadHeritageCatalog} from './ich/catalog-loader.js';

const MOTIF_PALETTE = [
  '#2f5d50',
  '#314a62',
  '#9a5449',
  '#884453',
  '#a6762e',
  '#534781',
  '#247d72',
  '#6b7f5e',
  '#40427d',
  '#b15c41',
];

const DARK_WORDMARKS = new Set([
  '/assets/research/black-silk/wordmark.png',
  '/assets/institution-cnarts-library.png',
  '/assets/institution-cnmuseum.png',
]);

function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function dedupeBySrc(items) {
  const seen = new Set();
  return items.filter(item => {
    if (!item?.src || seen.has(item.src)) return false;
    seen.add(item.src);
    return true;
  });
}

function fillCycle(items, minCount = 16) {
  if (!items.length) return [];
  const out = [...items];
  while (out.length < minCount) {
    out.push(...shuffle(items));
  }
  return out.slice(0, Math.max(minCount, Math.min(28, out.length)));
}

function entryHrefForRecord(record) {
  if (record.blackSilk) return '#/asset/images-' + encodeURIComponent(record.id);
  return '#/asset/' + encodeURIComponent(record.id);
}

function coverForRecord(record, assets) {
  const raw = record.media?.[0]?.path || assets?.[record.id]?.cover || '';
  return raw ? kamonImageHref(raw) : '';
}

function buildTintFilters() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'hw-tint-defs');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const defs = document.createElementNS(ns, 'defs');
  MOTIF_PALETTE.forEach((hex, idx) => {
    const r = (parseInt(hex.slice(1, 3), 16) / 255).toFixed(4);
    const g = (parseInt(hex.slice(3, 5), 16) / 255).toFixed(4);
    const b = (parseInt(hex.slice(5, 7), 16) / 255).toFixed(4);
    const filter = document.createElementNS(ns, 'filter');
    filter.setAttribute('id', `hw-tint-${idx}`);
    filter.setAttribute('color-interpolation-filters', 'sRGB');
    const matrix = document.createElementNS(ns, 'feColorMatrix');
    matrix.setAttribute('type', 'matrix');
    // Maps both black-on-white and black-on-transparent monochrome artwork to
    // pure theme color with crisp alpha transparency (off-white paper -> alpha 0).
    matrix.setAttribute('values', `0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${b}  -0.37 -0.37 -0.38 1.06 0`);
    filter.append(matrix);
    defs.append(filter);
  });
  svg.append(defs);
  return svg;
}

function buildRowPools(records, assets, resources, heritageRows, annotations) {
  // 1. 随机纹样（单色樱纹、日本家纹与白底线描纹样均按主题色彩色化，彩色绣片保留原色）
  const motifPool = [];
  for (const r of records) {
    const cover = coverForRecord(r, assets);
    if (!cover) continue;
    const isMono = r.collection_id === 'jp_sakura' || Boolean(r.blackSilk) || r.collection_id === 'pattern_book_hqs_2021';
    if (isMono || r.category === '纹样') {
      motifPool.push({
        title: r.title || r.id,
        href: entryHrefForRecord(r),
        src: cover,
        mono: isMono,
      });
    }
  }

  // 2. 随机书
  const bookPool = records
    .filter(r => r.collection_id === 'costume_books' || r.collection_id === 'bibliography')
    .map(r => ({
      title: r.title || r.id,
      href: '#/asset/' + encodeURIComponent(r.id),
      src: coverForRecord(r, assets),
    }))
    .filter(item => item.src);

  // 3. 随机机构（优先使用透明底建筑抠图与机构标志）
  const instPool = [];
  for (const r of resources.filter(row => row.kind === 'institutions')) {
    const href = researchEntryHref(r);
    if (r.cover) instPool.push({title: r.title, href, src: r.cover});
    if (r.logo && r.logo !== r.cover) instPool.push({title: r.title, href, src: r.logo});
    if (r.backdropLogo && r.backdropLogo !== r.cover) instPool.push({title: r.title, href, src: r.backdropLogo});
  }

  // 4. 随机展览
  const exhibPool = [];
  for (const r of resources.filter(row => row.kind === 'exhibitions')) {
    const href = researchEntryHref(r);
    if (r.cover) exhibPool.push({title: r.title, href, src: r.cover});
    for (const src of r.gallery || []) {
      exhibPool.push({title: r.title, href: href + '?photo=' + encodeURIComponent(src), src});
    }
    for (const block of r.articleBlocks || []) {
      if (block.image) exhibPool.push({title: r.title, href: href + '?photo=' + encodeURIComponent(block.image), src: block.image});
    }
  }

  // 5. 随机站点
  const sitePool = [];
  for (const r of resources.filter(row => row.kind === 'websites')) {
    const href = researchEntryHref(r);
    if (r.cover) sitePool.push({title: r.title, href, src: r.cover});
    for (const img of r.siteImages || []) {
      if (img?.src && img.src !== r.cover) sitePool.push({title: r.title, href, src: img.src});
    }
  }

  // 6. 随机影像（仅播放「照片」类，排除纹样、图纸与模型预览）
  const mediaPool = [
    ...recordImages(records, annotations),
    ...exhibitionImages(resources, annotations),
  ]
    .filter(row => row.imageKind === 'photo' && row.cover)
    .map(row => ({
      title: row.title,
      href: row.href,
      src: row.cover,
    }));

  // 7. 随机技艺
  const techPool = [
    ...(yanchuan?.cover ? [{title: yanchuan.title, href: yanchuan.href, src: yanchuan.cover}] : []),
    ...heritageRows.map(row => ({
      title: row.title,
      href: row.href,
      src: row.cover,
    })),
  ].filter(item => item.src);

  return [
    {key: 'motifs', label: '随机纹样', items: shuffle(dedupeBySrc(motifPool)).slice(0, 26), duration: 54},
    {key: 'books', label: '随机书', items: shuffle(dedupeBySrc(bookPool)).slice(0, 24), duration: 60},
    {key: 'institutions', label: '随机机构', items: shuffle(dedupeBySrc(instPool)), duration: 48},
    {key: 'exhibitions', label: '随机展览', items: shuffle(dedupeBySrc(exhibPool)), duration: 56},
    {key: 'websites', label: '随机站点', items: shuffle(dedupeBySrc(sitePool)), duration: 46},
    {key: 'media', label: '随机影像', items: shuffle(dedupeBySrc(mediaPool)).slice(0, 24), duration: 62},
    {key: 'techniques', label: '随机技艺', items: shuffle(dedupeBySrc(techPool)).slice(0, 24), duration: 52},
  ];
}

function makeTile(el, item, colorIndex) {
  const link = el('a', {
    class: 'hw-tile',
    href: item.href,
    title: item.title,
    'aria-label': item.title,
  });
  const img = el('img', {src: item.src, alt: '', loading: 'lazy', decoding: 'async'});
  if (item.mono) {
    img.classList.add(`hw-tint-${colorIndex % MOTIF_PALETTE.length}`);
  } else if (DARK_WORDMARKS.has(item.src)) {
    img.classList.add('hw-invert-dark');
  }
  img.onerror = () => link.remove();
  link.append(img);
  return link;
}

function enableRowWheel(line, track, dir) {
  let travel = 0;
  let staticOffset = 0;
  line.addEventListener('pointerleave', () => { travel = 0; });
  line.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey || event.defaultPrevented || !event.cancelable) return;
    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    // Let the page finish snapping before taking over vertical wheel input.
    if (!horizontal && line.parentElement.getBoundingClientRect().top > 2) return;
    const width = line.clientWidth;
    const cycle = track.getBoundingClientRect().width / 2;
    if (cycle <= width) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? width : 1;
    const delta = (horizontal ? event.deltaX : event.deltaY) * unit;
    const next = Math.max(-cycle, Math.min(cycle, travel + delta));
    const step = next - travel;
    if (!step) return;
    event.preventDefault();
    travel = next;

    // Seek the paused CSS loop so pointer leave resumes at the same frame.
    const animation = track.getAnimations().find(a => a.animationName === 'hw-scroll-' + dir);
    if (animation) {
      const duration = animation.effect.getTiming().duration;
      const time = animation.currentTime + (dir === 'left' ? step : -step) * duration / cycle;
      animation.currentTime = ((time % duration) + duration) % duration;
    } else {
      // Reduced motion disables autoplay, but manual navigation still works.
      staticOffset = ((staticOffset + step) % cycle + cycle) % cycle;
      track.style.transform = `translateX(${-50 * staticOffset / cycle}%)`;
    }
  }, {passive: false});
}

function renderRow(el, row, rowIndex) {
  const dir = rowIndex % 2 === 0 ? 'left' : 'right';
  const line = el('div', {
    class: `hw-row hw-row-${row.key}`,
    'data-dir': dir,
    'aria-label': row.label,
  });
  const sequence = fillCycle(row.items, 16);
  if (!sequence.length) return line;

  const track = el('div', {class: 'hw-track'});
  track.style.setProperty('--hw-duration', `${row.duration}s`);

  const offsetSeed = Math.floor(Math.random() * MOTIF_PALETTE.length);
  for (let pass = 0; pass < 2; pass++) {
    const group = el('div', {class: 'hw-group', ...(pass === 1 ? {'aria-hidden': 'true'} : {})});
    sequence.forEach((item, idx) => {
      const tile = makeTile(el, item, offsetSeed + idx);
      if (pass === 1) tile.tabIndex = -1;
      group.append(tile);
    });
    track.append(group);
  }
  line.append(track);
  enableRowWheel(line, track, dir);
  return line;
}

export function mountHomeWander(container, el) {
  let active = true;
  const stop = () => { active = false; };
  window.addEventListener('hashchange', stop, {once: true});

  Promise.all([
    readPageJSON('/api/library/bootstrap'),
    fetch('/assets/ich-photos/photos.json').then(r => (r.ok ? r.json() : {})).catch(() => ({})),
    loadHeritageCatalog().catch(() => ({entries: []})),
    loadMediaAnnotations().catch(() => ({})),
  ]).then(([bootstrap, ichPhotos, ichCatalog, annotations]) => {
    if (!active || !container.isConnected) return;
    const records = bootstrap?.data?.records || [];
    const assets = bootstrap?.data?.assets || {};
    const resources = withResearchPresets(bootstrap?.data?.researchResources || []);
    const heritageRows = heritageImages(ichPhotos || {}, ichCatalog?.entries || [], annotations);
    const rows = buildRowPools(records, assets, resources, heritageRows, annotations);
    container.replaceChildren(buildTintFilters(), ...rows.map((row, index) => renderRow(el, row, index)));
  }).catch(() => {
    if (container.isConnected) container.hidden = true;
  });
}
