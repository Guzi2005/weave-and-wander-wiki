import {pendingFabric,sendFabric} from '../fabric-layout/transfer.js';
import {guardPreview} from '../../library/preview-input.js';
import {createShelf} from '../shelf-store.js';
import {fromBallFlower} from './ball-flower.js';
import {fromPlaid} from './hickman.js';
import { MAX_BANDS, PALETTES, fromPreset, makeTile, validateProject, expandedBands, threadCount, geometricRole } from './weave.js';
import { PATCH_PRESETS, fromPatchPreset, makePatchwork, validatePatchProject } from './patchwork.js';
import { fromClan, createAtlas, originInfo, compactCode, bandCode, parseBandCode, expandedCode, OPEN_REFERENCES } from './catalogue.js';
import { createColorPicker } from './color-picker.js';
import { axisLayout, localPoint, modulo } from './grid.js';
import { blockTemplate, createBlockEditor } from './block-editor.js';
import { makeExchange, readExchange } from './exchange.js';
import { CRAFTS, buildChart, glyphPath, glyphFilled } from './chart.js';
import { chartOxs, chartWif, chartSvg, chartInstructions, legendLine, wifSupported } from './chart-formats.js';
import { drawShowcasePreview, showcaseKind, SHOWCASE_SETS } from './showcase.js';
import { createFabric3D } from './avatar3d.js';
import { setupTooltips } from './tooltips.js';
const $ = id => document.getElementById(id);
const clone = value => structuredClone(value);
const storageKey = 'gewu-fabric-project-v1';
const WORKSPACES = ['weave'];
import {editLoom} from './loom-editor.js';
const weaveLabel=s=>s.draft?`${s.draft.shafts} 综 ${s.draft.tieup.length} 踏板`:WEAVE_LABELS[s.weave];
const WEAVE_LABELS = { plain: '1/1 平纹', twill: '2/2 斜纹', basket: '2×2 方平', oxford:'High Fashion 混合踏序', dundee:'Dundee 双线平纹' };
const crochetStats = () => ({ total: 0 });
const makeSwatch = () => document.createElement('canvas');
const crochetSvg = () => '';
const crochetInstructions = () => '';
let state = fromPreset(0), patchState = fromPatchPreset(0), crochetState = { name: '', rows: [], yarns: [], scale: 1, palette: 0 };
let workspaceMode = 'weave', selectedPanel = 0;
try { const stored = localStorage.getItem(storageKey); if (stored) state = validateProject(JSON.parse(stored)); } catch {}
let axis = 'warp', selectedBand = 0, zoom = 1, pan = { x: 0, y: 0 }, tile, dragging, showRepeat = false, frame = 0, sliderGroup = null, toastTimer;
let savedId;
const drawing=new URLSearchParams(location.search).get('drawing');
const clanPreset=new URLSearchParams(location.search).get('preset');
if(!drawing&&clanPreset==='layout'&&pendingFabric()?.data?.schema==='ww-plaid'){
  state=validateProject(pendingFabric().data.project);
  $('layout-return').hidden=false;
  $('layout-return').onclick=()=>sendFabric({schema:'ww-plaid',version:1,project:validateProject(state)},state.name,true);
}else if(!drawing&&clanPreset){
  try{state=clanPreset.startsWith('ball-')?fromBallFlower(clanPreset):clanPreset.startsWith('hickman-')?fromPlaid(clanPreset):clanPreset.startsWith('by1953-')?blockTemplate(clanPreset):fromClan(clanPreset);
    if(state.geometry?.type==='quilt')$('structure-section').open=true;}catch(e){toast(e.message);}
}
if(drawing){
  try{
    const row=createShelf().list().find(r=>r.id===drawing&&r.payload?.schema==='ww-plaid');
    if(!row)throw Error('抽屉里找不到该格纹。');
    state=validateProject(row.payload.project);savedId=row.id;
  }catch(e){toast(e.message);}
}
$('save-drawer').addEventListener('click',()=>{
  try{
    const project=validateProject(state);
    const shelf=createShelf(),name=project.name.trim()||'格纹';
    const existing=savedId&&shelf.list().find(row=>row.id===savedId&&row.name===name&&row.payload.schema==='ww-plaid');
    if(savedId)shelf.begin(savedId);
    savedId=shelf.put({id:existing?.id,kind:'drawing',name,payload:{schema:'ww-plaid',version:1,project}}).id;
    toast('格纹配方已存入抽屉');
  }catch(e){toast(e.message);}
});
let designView = 'woven', previewMode = 'flat', guides = true, draftBounds, previewIs3d = false;
let draftZoom = 1, draftPan = { x: 0, y: 0 }, draftDrag = null, bandDrag = null, hoveredEdge = null, sampling = false, wheelDispatch = false;
let chartCraft = CRAFTS[0].key, chartData = null;
const past = [], future = [];
const fabric = $('fabric');
const ctx = fabric.getContext('2d');
const fabric3d = createFabric3D();
const crochet3d = { reset() {}, endOrbit() {}, setAppearance() {}, step() { return false; } };
const preview3d = () => fabric3d;
const previewAppearance = { thickness: 1, material: 'cotton' };
const showcaseItems = { weave: new Set(['tote']), patch: new Set(['tote']), geometry: new Set(['tote']) };
const activeShowcaseKind = () => showcaseKind(workspaceMode, workspaceMode === 'weave' && !!state.geometry);
const crochetStudio = { yarn: 0, is3d: false, render() {}, renderStrip() {}, draw() { return false; }, pick() { return false; }, step() {}, setYarn() {} };
const colorPicker = createColorPicker({
  getColor: () => workspaceMode === 'crochet' ? crochetState.yarns[crochetStudio.yarn] : currentBands()[selectedBand].color,
  applyColor: (color, group) => {
    if (workspaceMode === 'crochet') { if (color !== crochetState.yarns[crochetStudio.yarn]) crochetStudio.setYarn(color); return; }
    if (color !== currentBands()[selectedBand].color) editBands(b => { b[selectedBand].color = color; }, { bands: false, group });
  },
  endGesture: () => { if (!wheelDispatch) sliderGroup = null; },
  sampleCanvas: () => { sampling = true; document.body.classList.add('sampling'); toast('点击纹样或布料取色；Esc 取消'); },
});
function resetDraft() { draftZoom = 1; draftPan = { x: 0, y: 0 }; hoveredEdge = null; crochet3d.reset(true); }
const footerNote = () => workspaceMode === 'patch' ? '单向拼接 · 裁片序列' : workspaceMode === 'crochet' ? '针目连接图 · 符号落在所穿的圈上' : state.geometry?.gap!==undefined ? '逐格配色 · 单循环' : state.geometry ? designView === 'bands' ? '几何单元 · 纯色块' : '几何单元 · 四周纱线延展' : designView === 'bands' ? '色板 · 纯色单元' : '经纬延展 · 中央交织';
function icon(name) { return `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`; }
function toast(text) { $('toast').textContent = text; $('toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 2400); }
function persist() {
  try {
    if(clanPreset!=='layout')localStorage.setItem(storageKey, JSON.stringify(state));
    $('save-status').textContent = '已保存在此浏览器';
  }
  catch { $('save-status').textContent = '浏览器存储不可用，请保存项目'; }
}
function activeFabric() { return workspaceMode === 'patch' ? patchState.panels[selectedPanel].fabric : state; }
function snapshot() { return clone({ state, patchState, crochetState, workspaceMode, selectedPanel }); }
function remember() { past.push(snapshot()); if (past.length > 60) past.shift(); future.length = 0; }
function mutate(callback, options = {}) {
  if (!options.group || sliderGroup !== options.group) remember();
  sliderGroup = options.group || null;
  const fabric = activeFabric();
  callback(fabric);
  if (fabric.linked) fabric.weft = clone(fabric.warp);
  selectedBand = Math.min(selectedBand, fabric[axis].length - 1);
  persist(); render(options.bands !== false);
}
function history(direction) {
  const undoingGesture = direction === 'undo' && bandDrag?.changed;
  cancelGestures();
  if (undoingGesture) return;
  const source = direction === 'undo' ? past : future;
  const destination = direction === 'undo' ? future : past;
  if (!source.length) return;
  destination.push(snapshot()); const saved = source.pop(); state = saved.state; patchState = saved.patchState; crochetState = saved.crochetState; workspaceMode = saved.workspaceMode; selectedPanel = saved.selectedPanel; sliderGroup = null;  selectedBand = Math.min(selectedBand, activeFabric()[axis].length - 1); persist(); render();
}
function currentBands() { const fabric = activeFabric(); return fabric.linked ? fabric.warp : fabric[axis]; }
function editBands(callback, options) { mutate(s => callback(s.linked ? s.warp : s[axis]), options); }
function currentProject() { return workspaceMode === 'patch' ? patchState : workspaceMode === 'crochet' ? crochetState : state; }
function mutatePatch(callback, options = {}) {
  if (!options.group || sliderGroup !== options.group) remember();
  sliderGroup = options.group || null;
  callback(patchState);
  selectedPanel = Math.min(selectedPanel, patchState.panels.length - 1);
  selectedBand = Math.min(selectedBand, activeFabric()[axis].length - 1);
  persist(); render();
}
/** The crochet graph edits itself in place through the studio helpers, so the mutation owns history. */
function mutateCrochet(mutator, options = {}) {
  if (!options.group || sliderGroup !== options.group) remember();
  sliderGroup = options.group || null;
  mutator(crochetState);
  persist(); render();
}
function applyCrochet(next, options) { crochet3d.reset(true); mutateCrochet(() => { crochetState = next; }, options); }
function selectPanel(index) { colorPicker.close(); selectedPanel = index; selectedBand = 0; sliderGroup = null; axis = patchState.panels[index].type === 'stripe' ? 'weft' : 'warp'; render(); }
function switchMode(mode) {
  if (workspaceMode === mode) return;
  cancelGestures(); colorPicker.close(); remember(); workspaceMode = mode; selectedBand = 0; axis = 'warp'; sliderGroup = null;
  if (mode === 'crochet') previewMode = 'avatar';
  zoom = 1; pan = { x: 0, y: 0 }; resetDraft(); persist(); render();
}
function renderPatchControls() {
  finishListSort(true);
  $('patch-count').textContent = `${patchState.panels.length} 片`;
  const presetIndex = PATCH_PRESETS.findIndex((_, index) => JSON.stringify(validatePatchProject(fromPatchPreset(index))) === JSON.stringify(validatePatchProject(patchState)));
  $('patch-preset').value = presetIndex < 0 ? 'custom' : String(presetIndex);
  document.querySelector('label[for="patch-width"]').firstChild.textContent = `裁片${patchState.axis === 'horizontal' ? '宽' : '高'}度 / 份`;
  $('patch-panels').replaceChildren(...patchState.panels.map((panel, index) => {
    const row = document.createElement('div'); row.className = `patch-panel${index === selectedPanel ? ' selected' : ''}`; row.dataset.index = index;
    const select = document.createElement('button'); select.className = 'patch-panel-select'; select.dataset.action = 'select'; select.setAttribute('aria-pressed', String(index === selectedPanel)); select.setAttribute('aria-label', `选中${panel.name}`);
    const mini = document.createElement('span'); mini.className = 'patch-mini';
    const colors = panel.fabric.linked ? panel.fabric.warp : panel.fabric.weft; const total = colors.reduce((sum, band) => sum + band.width, 0); let position = 0;
    mini.style.background = `linear-gradient(to bottom, ${colors.map(band => { const start = position / total * 100; position += band.width; return `${band.color} ${start}%, ${band.color} ${position / total * 100}%`; }).join(', ')})`;
    const name = document.createElement('span'); name.className = 'patch-panel-name'; name.textContent = panel.name;
    const size = document.createElement('small'); size.className = 'patch-panel-size'; size.textContent = `${panel.width.toFixed(2)} 份 · ${panel.type === 'stripe' ? '彩条' : '格纹'}`;
    const grip = document.createElement('button'); grip.className = 'patch-drag'; grip.dataset.action = 'drag'; grip.disabled = patchState.panels.length === 1;
    grip.setAttribute('aria-label', `拖动${panel.name}排序`); grip.title = '拖动排序 · 方向键上下移动'; grip.innerHTML = icon('grip');
    const remove = document.createElement('button'); remove.className = 'icon-button'; remove.dataset.action = 'delete'; remove.disabled = patchState.panels.length === 1;
    remove.setAttribute('aria-label', `删除${panel.name}`); remove.innerHTML = icon('trash');
    select.append(mini, name, size); row.append(grip, select, remove);
    return row;
  }));
  $('add-patch').disabled = $('add-current-fabric').disabled = patchState.panels.length >= 8;
  const panel = patchState.panels[selectedPanel];
  for (const [id, value, label] of [['patch-width', panel.width * 100, panel.width.toFixed(2)], ['patch-offset', panel.offset, String(panel.offset)], ['patch-seam', patchState.seam, String(patchState.seam)]]) {
    $(id).value = value; $(`${id}-value`).textContent = label;
    $(id).style.setProperty('--fill', `${(value - Number($(id).min)) / (Number($(id).max) - Number($(id).min)) * 100}%`);
  }
  document.querySelectorAll('[data-patch-axis]').forEach(button => { const selected = button.dataset.patchAxis === patchState.axis; button.classList.toggle('selected', selected); button.setAttribute('aria-pressed', String(selected)); });
}
function previewCaption() {
  if (workspaceMode === 'crochet') {
    const shape = crochetPreviewShape();
    if (previewMode === 'flat') return shape.strip ? '钩织试样 · 连续花边' : '钩织试样 · 整件平放';
    if (previewMode === 'showcase') return '钩织试样 · 纱线与针脚';
    return '3D 钩织 · 纱线针圈 · 拖动旋转';
  }
  if (previewMode === 'flat') return workspaceMode === 'patch' ? '拼布重复铺陈 · 数字试样' : state.geometry ? '几何图形平铺 · 非织造模拟' : '无缝平铺 · 实时织造';
  if (previewMode === 'showcase') {
    const kind = activeShowcaseKind(), entries = SHOWCASE_SETS[kind].filter(entry => showcaseItems[kind].has(entry.key));
    return entries.length ? `台面 · ${entries.map(entry => entry.name).join(' / ')}` : '台面 · 从侧边添加物件';
  }
  return '3D 布料 · 自然垂坠 · 拖动旋转';
}
function drawPattern(canvas, source, scale = 1, offset = { x: 0, y: 0 }) {
  const c = canvas.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, canvas.width, canvas.height);
  const pattern = c.createPattern(source, 'repeat');
  pattern.setTransform(new DOMMatrix().translate(offset.x, offset.y).scale(scale));
  c.fillStyle = pattern; c.fillRect(0, 0, canvas.width, canvas.height);
}
function tileSource(mode) {
  return mode === 'patch' ? makePatchwork(patchState) : mode === 'crochet' ? makeSwatch(crochetState, { unit: 14 }) : makeTile(state);
}
function scheduleDraw(regenerate = true) {
  if (regenerate) tile = tileSource(workspaceMode);
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(draw);
}
const tabFills = { weave: { signature: '', url: '' }, patch: { signature: '', url: '' }, crochet: { signature: '', url: '' } };
let tabFillTimer = 0;
function updateTabFills() {
  clearTimeout(tabFillTimer);
  tabFillTimer = setTimeout(() => {
    for (const key of WORKSPACES) {
      const project = key === 'weave' ? state : key === 'patch' ? patchState : crochetState;
      const signature = JSON.stringify([project, designView]);
      const record = tabFills[key];
      if (record.signature === signature && record.url) continue;
      try {
        const source = key === workspaceMode ? tile : tileSource(key);
        const thumb = document.createElement('canvas');
        if (key === 'crochet') {
          const size = 64, strip = source.dataset.fabricMode === 'row' && Number(source.dataset.pieceRatio) > 3.2;
          thumb.width = thumb.height = size;
          const c = thumb.getContext('2d');
          const paper = c.createLinearGradient(0, 0, 0, size);
          paper.addColorStop(0, '#f7f0e5'); paper.addColorStop(1, '#e9ddcd');
          c.fillStyle = paper; c.fillRect(0, 0, size, size);
          if (strip) {
            const fit = size * .74 / source.height, crop = Math.min(source.width, size / fit);
            c.drawImage(source, (source.width - crop) / 2, 0, crop, source.height, 0, (size - source.height * fit) / 2, crop * fit, source.height * fit);
          } else {
            const fit = Math.min(size * .9 / source.width, size * .86 / source.height);
            const w = source.width * fit, h = source.height * fit;
            c.drawImage(source, (size - w) / 2, (size - h) / 2, w, h);
          }
        } else {
          const fit = 72 / Math.max(1, source.width, source.height);
          thumb.width = Math.max(1, Math.round(source.width * fit)); thumb.height = Math.max(1, Math.round(source.height * fit));
          const c = thumb.getContext('2d'); c.imageSmoothingEnabled = false;
          c.drawImage(source, 0, 0, thumb.width, thumb.height);
        }
        record.signature = signature; record.url = thumb.toDataURL('image/png');
        $(`mode-${key}`).style.setProperty('--tab-image', `url("${record.url}")`);
      } catch { /* A tab preview must never block editing. */ }
    }
  }, 120);
}
function drawShowcase(scale, dpr) {
  drawShowcasePreview(ctx, tile, {
    width: fabric.width, height: fabric.height, dpr, scale,
    kind: activeShowcaseKind(), items: [...showcaseItems[activeShowcaseKind()]],
  });
}
function drawClothFallback() {
  const w = fabric.width, h = fabric.height, dpr = Math.min(window.devicePixelRatio || 1, 2);
  const clothH = Math.min(h * .76, w * .82) * zoom, clothW = clothH * (2.16 / 2.44);
  const cx = w / 2, left = cx - clothW / 2, right = cx + clothW / 2;
  const top = (h - clothH) / 2, bottom = top + clothH;
  const path = new Path2D();
  path.moveTo(left, top); path.quadraticCurveTo(cx, top + 3 * dpr, right, top);
  path.lineTo(right - clothW * .035, bottom); path.quadraticCurveTo(cx, bottom + 7 * dpr, left + clothW * .035, bottom); path.closePath();
  ctx.clearRect(0, 0, w, h);
  ctx.save(); ctx.fillStyle = '#3c2b3714'; ctx.beginPath(); ctx.ellipse(cx, bottom + 9 * dpr, clothW * .34, 7 * dpr, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.save(); ctx.clip(path);
  const yarnPixels = Number(tile.dataset.yarnPixels) || 1;
  const warpThreads = Number(tile.dataset.warpThreads) || Math.max(1, tile.width / yarnPixels);
  const weftThreads = Number(tile.dataset.weftThreads) || Math.max(1, tile.height / yarnPixels);
  const repeatX = Math.max(1, 112 / warpThreads, weftThreads / warpThreads * 2.16 / 2.44);
  const patternScale = clothW / (tile.width * repeatX);
  const pattern = ctx.createPattern(tile, 'repeat');
  pattern.setTransform(new DOMMatrix().scale(patternScale));
  ctx.fillStyle = pattern; ctx.fillRect(left, top, clothW, clothH);
  const folds = ctx.createLinearGradient(left, 0, right, 0);
  for (const [at, color] of [[0, '#241b2414'], [.16, '#ffffff12'], [.34, '#241b240d'], [.52, '#ffffff16'], [.7, '#241b2412'], [.86, '#ffffff0c'], [1, '#241b2418']]) folds.addColorStop(at, color);
  ctx.fillStyle = folds; ctx.fillRect(left, top, clothW, clothH);
  const shade = ctx.createLinearGradient(0, top, 0, bottom);
  shade.addColorStop(0, '#ffffff14'); shade.addColorStop(.55, '#ffffff00'); shade.addColorStop(1, '#241b241c');
  ctx.fillStyle = shade; ctx.fillRect(left, top, clothW, clothH);
  ctx.restore();
  ctx.strokeStyle = '#6f55474d'; ctx.lineWidth = dpr; ctx.stroke(path);
}

// ---- crochet fabric preview: a whole piece, not a repeated chart ----
function tone(hex, amount) {
  const value = parseInt(hex.slice(1), 16);
  const source = [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  const target = amount < 0 ? [38, 28, 32] : [255, 247, 234];
  return `#${source.map((channel, index) => Math.round(channel + (target[index] - channel) * Math.abs(amount)).toString(16).padStart(2, '0')).join('')}`;
}
function crochetPreviewShape() {
  const mode = tile?.dataset.fabricMode ?? 'row';
  const ratio = Number(tile?.dataset.pieceRatio) || 1;
  return { mode, ratio, strip: mode === 'row' && ratio > 8.5 };
}
const PREVIEW_LABELS = {
  weave: { flat: '平铺', showcase: '物件', avatar: '3D' },
  patch: { flat: '拼布', showcase: '物件', avatar: '3D' },
  geometry: { flat: '纹样', showcase: '物件', avatar: '3D' },
  crochet: { flat: '平放', showcase: '摆拍', avatar: '3D' },
};
const PREVIEW_TIPS = {
  weave: { flat: '无缝平铺预览', showcase: '抱枕 / 手提袋 / 领带 / 围巾', avatar: '实时 3D 布料 · 拖动旋转' },
  patch: { flat: '完整拼布预览', showcase: '围裙 / 抱枕 / 盖毯 / 手提袋', avatar: '实时 3D 布料 · 拖动旋转' },
  geometry: { flat: '几何纹样平铺', showcase: '抱枕 / 盖毯 / 手提袋 / 围巾', avatar: '实时 3D 布料 · 拖动旋转' },
  crochet: { flat: '整件试样平放', showcase: '纱线球与钩针摆拍', avatar: '实时 3D 纱线 · 拖动旋转 · 滚轮缩放' },
};
function previewKey() { return workspaceMode === 'crochet' ? 'crochet' : workspaceMode === 'patch' ? 'patch' : state.geometry ? 'geometry' : 'weave'; }
const showcaseIcons = {
  tote: '<path d="M5 8h14l1 12H4L5 8Z M8 9V6a4 4 0 0 1 8 0v3"/>',
  pillow: '<rect x="3" y="5" width="18" height="14" rx="4"/><path d="m6 8 1 1m10 6 1 1M6 16l1-1m10-6 1-1"/>',
  tie: '<path d="m9 3 6 0-1 4 3 12-5 3-5-3 3-12-1-4Z M10 7h4"/>',
  apron: '<path d="M9 3h6v5l4 3 1 10H4l1-10 4-3V3Z M8 14h8v4H8Z"/>',
};
function renderShowcaseTools() {
  const kind = activeShowcaseKind();
  $('showcase-tools').hidden = previewMode !== 'showcase' || workspaceMode === 'crochet';
  $('showcase-tools').replaceChildren(...SHOWCASE_SETS[kind].map(entry => {
    const button = document.createElement('button'), active = showcaseItems[kind].has(entry.key);
    button.className = 'icon-button'; button.dataset.showcase = entry.key;
    button.setAttribute('aria-pressed', String(active)); button.setAttribute('aria-label', `${active ? '收回' : '添加'}${entry.name}`);
    button.title = button.getAttribute('aria-label'); button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${showcaseIcons[entry.key]}</svg>`;
    return button;
  }));
}
function syncPreviewChrome() {
  const key = previewKey(), crochet = key === 'crochet', labels = PREVIEW_LABELS[key], tips = PREVIEW_TIPS[key];
  document.querySelectorAll('[data-preview-mode]').forEach(button => {
    const mode = button.dataset.previewMode;
    button.textContent = labels[mode]; button.title = tips[mode];
    button.classList.toggle('selected', mode === previewMode); button.setAttribute('aria-pressed', String(mode === previewMode));
  });
  $('stage').classList.toggle('mockup', previewMode !== 'flat');
  $('material-controls').hidden = previewMode !== 'avatar' && !(crochet && designView !== 'chart');
  renderShowcaseTools();
  $('repeat').disabled = crochet;
  if (crochet) $('repeat-outline').hidden = true;
}
function paintCrochetBackdrop(c, w, h, studio = false) {
  const wash = c.createRadialGradient(w * .5, h * .3, 0, w * .5, h * .5, Math.max(w, h) * .8);
  wash.addColorStop(0, studio ? '#fdf9f2' : '#fbf6ee');
  wash.addColorStop(.62, studio ? '#f2ebe0' : '#f1e9de');
  wash.addColorStop(1, '#e5dbce');
  c.fillStyle = wash; c.fillRect(0, 0, w, h);
}
function drawCrochetSlice(c, source, sx, sy, sw, sh, x, y, w, h, dpr, lift = 1) {
  c.save();
  c.shadowColor = 'rgba(58,41,37,0.30)';
  c.shadowBlur = Math.max(8, 20 * dpr * lift);
  c.shadowOffsetY = Math.max(4, 9 * dpr * lift);
  c.drawImage(source, sx, sy, sw, sh, x, y, w, h);
  c.restore();
}
function drawCrochetCard(dpr) {
  const w = fabric.width, h = fabric.height;
  paintCrochetBackdrop(ctx, w, h);
  const fit = Math.min(w * .82 / tile.width, h * .78 / tile.height);
  const scale = fit * crochetState.scale * zoom;
  const dw = tile.width * scale, dh = tile.height * scale;
  const x = (w - dw) / 2 + pan.x * dpr, y = (h - dh) / 2 + pan.y * dpr;
  drawCrochetSlice(ctx, tile, 0, 0, tile.width, tile.height, x, y, dw, dh, dpr, 1);
}
function drawCrochetRibbon(dpr) {
  const w = fabric.width, h = fabric.height;
  paintCrochetBackdrop(ctx, w, h);
  const pad = Number(tile.dataset.padding) || 0;
  const sw = Math.max(1, tile.width - pad * 2), sh = Math.max(1, tile.height - pad * 2);
  const scale = Math.max(.35, h * .2 / sh) * crochetState.scale * zoom;
  const pw = sw * scale, ph = sh * scale;
  const y = (h - ph) / 2 + pan.y * dpr;
  const offset = ((pan.x * dpr) % pw + pw) % pw;
  // A lace trim is a continuous ribbon, so only the piece itself repeats, without the swatch margin.
  for (let x = offset - pw; x < w + pw; x += pw) {
    drawCrochetSlice(ctx, tile, pad, pad, sw, sh, x, y, pw, ph, dpr, .8);
  }
}
function paintYarnBall(c, x, y, radius, colours) {
  const base = colours[0] ?? '#b07a6a';
  c.save();
  const shadow = c.createRadialGradient(x, y + radius * 1.15, radius * .2, x, y + radius * 1.15, radius * 1.5);
  shadow.addColorStop(0, 'rgba(58,41,37,0.24)');
  shadow.addColorStop(1, 'rgba(58,41,37,0)');
  c.fillStyle = shadow;
  c.beginPath(); c.ellipse(x, y + radius * 1.15, radius * 1.5, radius * .5, 0, 0, Math.PI * 2); c.fill();
  const ball = c.createRadialGradient(x - radius * .38, y - radius * .42, radius * .05, x, y, radius * 1.08);
  ball.addColorStop(0, tone(base, .34));
  ball.addColorStop(.55, base);
  ball.addColorStop(1, tone(base, -.42));
  c.fillStyle = ball;
  c.beginPath(); c.arc(x, y, radius, 0, Math.PI * 2); c.fill();
  c.save();
  c.beginPath(); c.arc(x, y, radius * .98, 0, Math.PI * 2); c.clip();
  for (let wrap = 0; wrap < 5; wrap++) {
    c.strokeStyle = wrap % 2 ? tone(base, .28) : tone(base, -.26);
    c.globalAlpha = .55;
    c.lineWidth = Math.max(1, radius * .035);
    c.beginPath();
    c.ellipse(x, y, radius * .94, radius * (.24 + wrap * .15), wrap * .62, 0, Math.PI * 2);
    c.stroke();
  }
  c.globalAlpha = 1;
  if (colours[1]) {
    c.strokeStyle = colours[1]; c.lineWidth = radius * .16; c.globalAlpha = .9;
    c.beginPath(); c.ellipse(x, y + radius * .18, radius * .78, radius * .2, -.5, Math.PI * .12, Math.PI * .98); c.stroke();
    c.globalAlpha = 1;
  }
  c.restore();
  c.strokeStyle = tone(base, -.18); c.lineWidth = Math.max(1.4, radius * .055); c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x + radius * .82, y + radius * .42);
  c.bezierCurveTo(x + radius * 1.35, y + radius * .75, x + radius * 1.05, y + radius * 1.45, x + radius * 1.7, y + radius * 1.25);
  c.stroke();
  c.restore();
}
function paintCrochetHook(c, x, y, size) {
  const width = Math.max(1.2, size * .03);
  c.save();
  c.translate(x, y); c.rotate(-0.46);
  c.lineCap = 'round';
  c.strokeStyle = '#7b5d4a'; c.lineWidth = width * 4.4;
  c.beginPath(); c.moveTo(-size * .44, 0); c.lineTo(0, 0); c.stroke();
  c.strokeStyle = '#b7b1a6'; c.lineWidth = width * 1.7;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(size * .46, 0); c.stroke();
  c.strokeStyle = '#ded8cc'; c.lineWidth = width * .6;
  c.beginPath(); c.moveTo(0, -width * .42); c.lineTo(size * .44, -width * .42); c.stroke();
  c.strokeStyle = '#b7b1a6'; c.lineWidth = width * 1.7;
  c.beginPath(); c.arc(size * .46, -width * 2.2, width * 2.2, Math.PI * .5, Math.PI * 1.75, true); c.stroke();
  c.restore();
}
function drawCrochetShowcase(dpr) {
  const w = fabric.width, h = fabric.height;
  paintCrochetBackdrop(ctx, w, h, true);
  const table = ctx.createRadialGradient(w * .5, h * .72, 0, w * .5, h * .72, w * .52);
  table.addColorStop(0, 'rgba(122,92,76,0.13)');
  table.addColorStop(1, 'rgba(122,92,76,0)');
  ctx.fillStyle = table;
  ctx.save(); ctx.translate(w * .5, h * .72); ctx.scale(1, .32);
  ctx.beginPath(); ctx.arc(0, 0, w * .52, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  const fit = Math.min(w * .58 / tile.width, h * .6 / tile.height);
  const scale = fit * crochetState.scale * zoom;
  const dw = tile.width * scale, dh = tile.height * scale;
  const x = w * .44 - dw / 2 + pan.x * dpr, y = h * .46 - dh / 2 + pan.y * dpr;
  drawCrochetSlice(ctx, tile, 0, 0, tile.width, tile.height, x, y, dw, dh, dpr, 1.1);
  const radius = Math.min(w, h) * .082;
  paintYarnBall(ctx, w * .8, h * .71, radius, crochetState.yarns);
  paintCrochetHook(ctx, w * .17, h * .77, Math.min(w, h) * .3);
  const ink = '#8d7772';
  ctx.fillStyle = ink;
  ctx.font = `${Math.max(9, Math.min(w, h) * .016)}px 'Microsoft YaHei', sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillText('整件试样', w * .06, h * .09);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a28c85';
  ctx.fillText(`${crochetStats(crochetState).total} 目 · ${crochetState.rows.length} ${crochetState.rows.some(entry => entry.kind === 'round') ? '圈' : '行'}`, w * .8, h * .71 + radius * 1.65);
  ctx.textAlign = 'left';
}
function drawCrochetPreview(dpr) {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const shape = crochetPreviewShape();
  if (previewMode === 'showcase') drawCrochetShowcase(dpr);
  else if (previewMode === 'avatar') {
    previewIs3d = crochet3d.draw(ctx, { project: crochetState, zoom, scale: crochetState.scale });
    if (!previewIs3d) {
      drawCrochetCard(dpr);
      $('view-caption').textContent = '3D 不可用 · 当前显示平放试样';
    }
  }
  else if (shape.strip) drawCrochetRibbon(dpr);
  else drawCrochetCard(dpr);
}
function bandLayout(direction = axis) {
  const s = activeFabric();
  return axisLayout(s.linked ? s.warp : s[direction], s.mirror);
}
function draftMetrics(direction = axis) {
  const vertical = direction === 'warp', { x, y, w, h } = draftBounds;
  const count = Number(vertical ? tile.dataset.warpThreads : tile.dataset.weftThreads);
  return { start: vertical ? x : y, unit: (vertical ? w : h) / count };
}
function draftGrain(c, s) {
  if (!s.texture) return null;
  const grain = document.createElement('canvas'); grain.width = grain.height = 2;
  const g = grain.getContext('2d');
  g.fillStyle = `rgba(0,0,0,${s.texture * .06})`; g.fillRect(0, 0, 1, 1);
  g.fillStyle = `rgba(255,255,255,${s.texture * .05})`; g.fillRect(1, 0, 1, 1);
  g.fillStyle = `rgba(255,255,255,${s.texture * .04})`; g.fillRect(0, 1, 1, 1);
  g.fillStyle = `rgba(0,0,0,${s.texture * .05})`; g.fillRect(1, 1, 1, 1);
  return c.createPattern(grain, 'repeat');
}
function drawGeometricWings(c) {
  const s = activeFabric(), { x, y, w, h, dpr } = draftBounds;
  const W = c.canvas.width, H = c.canvas.height;
  const tw = tile.width, th = tile.height, yarn = Math.max(1, Math.round(Number(tile.dataset.yarnPixels) || 1));
  const pixels = tile.getContext('2d').getImageData(0, 0, tw, th).data;
  const grain = draftGrain(c, s), seam = Math.max(1, dpr * .5);
  const yarnColor = (tx, ty) => { const at = (ty * tw + tx) * 4; return `rgb(${pixels[at]},${pixels[at + 1]},${pixels[at + 2]})`; };
  const paint = (color, left, top, width, height) => {
    if (width < 1 || height < 1) return;
    c.fillStyle = color; c.fillRect(left, top, width, height);
    if (grain) { c.fillStyle = grain; c.fillRect(left, top, width, height); }
  };
  // Edge yarns keep the color they meet at the unit's rim and run straight out, so the cross is the unit's own yarns pulled loose.
  c.save(); c.beginPath(); c.rect(x, 0, w, H); c.clip();
  for (let tx = 0; tx < tw; tx += yarn) {
    const sample = Math.min(tw - 1, tx + (yarn >> 1));
    const left = x + Math.round(tx / tw * w), right = x + Math.round(Math.min(tw, tx + yarn) / tw * w);
    paint(yarnColor(sample, 0), left, 0, right - left, y);
    paint(yarnColor(sample, th - 1), left, y + h, right - left, H - y - h);
  }
  c.fillStyle = 'rgba(30,22,26,.12)';
  for (let tx = yarn; tx < tw; tx += yarn) c.fillRect(x + Math.round(tx / tw * w), 0, seam, H);
  c.restore();
  c.save(); c.beginPath(); c.rect(0, y, W, h); c.clip();
  for (let ty = 0; ty < th; ty += yarn) {
    const sample = Math.min(th - 1, ty + (yarn >> 1));
    const top = y + Math.round(ty / th * h), bottom = y + Math.round(Math.min(th, ty + yarn) / th * h);
    paint(yarnColor(0, sample), 0, top, x, bottom - top);
    paint(yarnColor(tw - 1, sample), x + w, top, W - x - w, bottom - top);
  }
  c.fillStyle = 'rgba(30,22,26,.12)';
  for (let ty = yarn; ty < th; ty += yarn) c.fillRect(0, y + Math.round(ty / th * h), W, seam);
  c.restore();
}
function drawYarnWings(c) {
  const s = activeFabric();
  if (s.geometry) { drawGeometricWings(c); return; }
  const { x, y, w, h } = draftBounds;
  const warpThreads = Number(tile.dataset.warpThreads), weftThreads = Number(tile.dataset.weftThreads);
  if (!(warpThreads > 0) || !(weftThreads > 0)) return;
  const W = c.canvas.width, H = c.canvas.height;
  const texture = draftGrain(c, s);
  // Cross layout: every warp/weft yarn runs straight out from its own cell in the unit block,
  // so the arms stay aligned with the weave and the four corners stay empty.
  for (const direction of ['warp', 'weft']) {
    const vertical = direction === 'warp', bands = s.linked ? s.warp : s[direction];
    const count = vertical ? warpThreads : weftThreads, total = threadCount(bands, s.mirror);
    const { start, unit } = draftMetrics(direction), layout = bandLayout(direction);
    c.save();
    c.beginPath();
    if (vertical) c.rect(x, 0, w, H); else c.rect(0, y, W, h);
    c.clip();
    for (let offset = 0; offset < count; offset += total) for (const segment of layout) {
      const at = start + (offset + segment.start) * unit, size = segment.width * unit + 1;
      c.fillStyle = bands[segment.index].color;
      if (vertical) c.fillRect(at, 0, size, H); else c.fillRect(0, at, W, size);
      if (texture) { c.fillStyle = texture; if (vertical) c.fillRect(at, 0, size, H); else c.fillRect(0, at, W, size); }
    }
    // Hairline per yarn so every extended thread stays countable against the unit block.
    const seam = Math.max(1, draftBounds.dpr * .5);
    c.fillStyle = 'rgba(30,22,26,.12)';
    for (let index = 1; index < count; index++) {
      const edge = Math.round(start + index * unit);
      if (vertical) c.fillRect(edge, 0, seam, H); else c.fillRect(0, edge, W, seam);
    }
    c.restore();
  }
}
function craftProfile() { return CRAFTS.find(entry => entry.key === chartCraft) ?? CRAFTS[0]; }
function contrastInk(color) {
  const [r, g, b] = [1, 3, 5].map(at => parseInt(color.slice(at, at + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? '#231d21' : '#f6f1ea';
}
function drawGlyph(c, symbol, size, ink) {
  c.strokeStyle = ink; c.fillStyle = ink;
  glyphPath(c, symbol, size);
  if (glyphFilled(symbol)) c.fill(); else c.stroke();
}
function drawChart(canvas, c, dpr) {
  let chart;
  try { chart = buildChart(currentProject(), chartCraft); }
  catch (error) { chartData = null; $('chart-legend').replaceChildren(); $('draft-size').textContent = error.message; return; }
  chartData = chart;
  const { columns, rows, cells, craft, legend } = chart;
  const fit = Math.min(canvas.width / columns, canvas.height * craft.aspect / rows) * 0.9;
  const cw = fit * draftZoom, ch = cw / craft.aspect;
  const w = columns * cw, h = rows * ch;
  const x = Math.round((canvas.width - w) / 2 + draftPan.x * dpr), y = Math.round((canvas.height - h) / 2 + draftPan.y * dpr);
  draftBounds = { x, y, w, h, dpr };
  c.clearRect(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < rows; row++) {
    let column = 0;
    while (column < columns) {
      const value = cells[row * columns + column];
      let span = 1;
      while (column + span < columns && cells[row * columns + column + span] === value) span++;
      const left = Math.round(x + column * cw), top = Math.round(y + row * ch);
      c.fillStyle = legend[value]?.color ?? '#ffffff';
      c.fillRect(left, top, Math.round(x + (column + span) * cw) - left, Math.round(y + (row + 1) * ch) - top);
      column += span;
    }
  }
  const thin = Math.max(1, Math.round(dpr * 0.5)), thick = Math.max(1, Math.round(dpr));
  // Minor line每格, medium every 5, bold every 10 — only as dense as the cells can carry.
  const rule = (index, limit) => index % craft.emphasis === 0 || index === limit ? { color: '#2b262ad0', size: thick }
    : index % craft.subEmphasis === 0 ? { color: '#2b262a80', size: thin }
      : cw >= 7 * dpr ? { color: '#2b262a2e', size: thin } : null;
  for (let column = 0; column <= columns; column++) {
    const line = rule(column, columns); if (!line) continue;
    c.fillStyle = line.color; c.fillRect(Math.round(x + column * cw) - (line.size >> 1), y, line.size, Math.round(h));
  }
  for (let row = 0; row <= rows; row++) {
    const line = rule(row, rows); if (!line) continue;
    c.fillStyle = line.color; c.fillRect(x, Math.round(y + row * ch) - (line.size >> 1), Math.round(w), line.size);
  }
  if (cw >= 9 * dpr && ch >= 9 * dpr) {
    c.save(); c.lineWidth = Math.max(1, dpr * 0.9); c.lineJoin = 'round'; c.lineCap = 'round';
    const size = Math.min(cw, ch) * 0.64;
    for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
      const at = row * columns + column, value = cells[at];
      const symbol = craft.symbolRole === 'face' ? (chart.face?.[at] ? 'cross' : null) : legend[value]?.symbol;
      if (!symbol) continue;
      c.save(); c.translate(x + (column + 0.5) * cw, y + (row + 0.5) * ch);
      drawGlyph(c, symbol, size, contrastInk(legend[value]?.color ?? '#ffffff'));
      c.restore();
    }
    c.restore();
  }
  const tick = Math.max(4, Math.round(5 * dpr));
  c.fillStyle = '#54253e';
  if (craft.center) {
    const mx = x + Math.floor(columns / 2) * cw, my = y + Math.floor(rows / 2) * ch;
    c.beginPath(); c.moveTo(mx - tick, y - tick * 1.7); c.lineTo(mx + tick, y - tick * 1.7); c.lineTo(mx, y - tick * 0.3); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(x - tick * 1.7, my - tick); c.lineTo(x - tick * 1.7, my + tick); c.lineTo(x - tick * 0.3, my); c.closePath(); c.fill();
  }
  // Where the first stitch starts, which is the corner the craft is read from.
  c.beginPath(); c.arc(craft.origin === 'bottom-right' ? x + w : x, craft.origin === 'bottom-right' ? y + h : y, tick * 0.7, 0, Math.PI * 2); c.fill();
  renderChartLegend(chart);
  $('selected-color').style.background = legend[0]?.color ?? '#ffffff';
  $('selected-band-label').textContent = `${craft.name} · ${columns} × ${rows} ${craft.unit}`;
  $('draft-size').textContent = `${Math.round(draftZoom * 100)}% / 共 ${chart.total} ${craft.unit}${chart.step > 1 ? ` · 每 ${chart.step} 根取 1` : ''}`;
  $('draft-footnote').textContent = `${craft.gauge} · ${craft.origin === 'bottom-right' ? '自右下起读' : '自左上起读'}`;
}
function renderChartLegend(chart) {
  const items = chart.legend.map(entry => {
    const item = document.createElement('span'); item.className = 'chart-swatch';
    const swatch = document.createElement('i'); swatch.style.background = entry.color;
    item.append(swatch);
    if (chart.craft.symbolRole !== 'face') item.append(glyphChip(entry.symbol));
    const name = document.createElement('b'); name.textContent = entry.name;
    const count = document.createElement('small'); count.textContent = `${entry.count} ${chart.craft.unit}${entry.skeins ? ` · 约 ${entry.skeins} 支` : ''}`;
    item.append(name, count);
    item.dataset.tip = `${legendLine(entry, chart.craft)}\n占 ${(entry.count / chart.total * 100).toFixed(1)}%`;
    return item;
  });
  if (chart.craft.symbolRole === 'face') {
    const note = document.createElement('span'); note.className = 'chart-swatch';
    const name = document.createElement('b'); name.textContent = '经线在上';
    note.append(glyphChip('cross'), name);
    items.push(note);
  }
  $('chart-legend').replaceChildren(...items);
}
function glyphChip(symbol) {
  const mark = document.createElement('canvas'); mark.className = 'chart-glyph'; mark.width = mark.height = 22;
  const g = mark.getContext('2d');
  g.translate(11, 11); g.lineWidth = 1.8; g.lineJoin = 'round'; g.lineCap = 'round';
  drawGlyph(g, symbol, 13, '#342d32');
  return mark;
}
const DESIGN_VIEWS = {
  weave: ['woven', 'bands', 'chart'],
  geometry: ['woven', 'bands'],
  patch: ['woven', 'bands', 'chart'],
  crochet: ['woven', 'chart'],
};
const DESIGN_LABELS = {
  weave: { woven: '交织', bands: '色板', chart: '上机图解' },
  geometry: { woven: '交织', bands: '色板' },
  patch: { woven: '整幅拼布', bands: '当前裁片', chart: '裁片排布' },
  crochet: { woven: '织物试样', chart: '符号图解' },
};
/** Each craft reads its cloth through its own views, so hide the ones it cannot use. */
function applyViewChrome() {
  const key = previewKey(), views = DESIGN_VIEWS[key];
  if (!views.includes(designView)) designView = 'woven';
  document.querySelectorAll('[data-design-view]').forEach(button => {
    const view = button.dataset.designView, allowed = views.includes(view);
    button.hidden = !allowed;
    if (allowed) button.textContent = DESIGN_LABELS[key][view];
    const on = view === designView;
    button.classList.toggle('selected', on); button.setAttribute('aria-pressed', String(on));
  });
  document.querySelector('.view-pair').setAttribute('aria-label', key === 'patch' ? '整幅与裁片' : key === 'crochet' ? '织物试样' : '交织与色板');
}
function renderCraftRow() {
  if (workspaceMode === 'crochet') { crochetStudio.renderStrip(); return; }
  const craftView = workspaceMode === 'weave' && !state.geometry && designView === 'chart';
  if (craftView) chartCraft = 'weaving';
  $('craft-row').hidden = !craftView; $('chart-legend').hidden = !craftView;
  if (!craftView) { $('craft-row').replaceChildren(); $('chart-legend').replaceChildren(); return; }
  $('craft-row').replaceChildren(Object.assign(document.createElement('span'), { textContent: `梭织上机图 · ${craftProfile().name} · 蓝白为经线浮点` }));
}
function patchStripeGradient(c, panel, y, height) {
  const fabric = panel.fabric;
  const bands = expandedBands(fabric.linked ? fabric.warp : fabric.weft, fabric.mirror);
  const total = bands.reduce((sum, band) => sum + band.width, 0);
  const gradient = c.createLinearGradient(0, y, 0, y + height);
  let position = 0;
  for (const band of bands) {
    gradient.addColorStop(position / total, band.color);
    position += band.width;
    gradient.addColorStop(position / total, band.color);
  }
  return gradient;
}
/** Patchwork's third view is a cutting layout, not a stitch chart. */
function drawPatchChart(canvas, c, dpr) {
  const panels = patchState.panels, total = panels.reduce((sum, panel) => sum + panel.width, 0);
  const horizontal = patchState.axis === 'horizontal';
  c.clearRect(0, 0, canvas.width, canvas.height);
  const inset = 26 * dpr, header = 40 * dpr, footerGap = 16 * dpr;
  const areaTop = header;
  const areaBottom = horizontal ? canvas.height * .54 : canvas.height - inset;
  const areaW = horizontal ? canvas.width - inset * 2 : canvas.width * .44 - inset * 2;
  let w, h;
  if (horizontal) { w = Math.min(areaW, (areaBottom - areaTop) * 5) * draftZoom; h = w / 5; }
  else { h = Math.min(areaBottom - areaTop, areaW * 4.6) * draftZoom; w = h / 4.6; }
  const x = (horizontal ? (canvas.width - w) / 2 : inset) + draftPan.x * dpr;
  const y = areaTop + (areaBottom - areaTop - h) / 2 + draftPan.y * dpr;
  draftBounds = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), dpr };
  c.save();
  c.fillStyle = '#6f5a51';
  c.font = `600 ${11 * dpr}px 'Microsoft YaHei', sans-serif`; c.textAlign = 'left';
  c.fillText('裁片排布', inset, 22 * dpr);
  c.font = `400 ${9 * dpr}px 'Microsoft YaHei', sans-serif`; c.fillStyle = 'rgba(111,90,81,.64)'; c.textAlign = 'right';
  c.fillText(`${horizontal ? '左右' : '上下'}拼接 · 共 ${total.toFixed(2)} 份`, canvas.width - inset, 22 * dpr);
  // Each panel is painted with its own weft sequence; the seam marks sit between cuts.
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  let along = 0;
  panels.forEach((panel, index) => {
    const span = panel.width / total;
    const px = horizontal ? x + along * w : x, py = horizontal ? y : y + along * h;
    const pw = horizontal ? span * w : w, ph = horizontal ? h : span * h;
    c.fillStyle = patchStripeGradient(c, panel, py, ph);
    c.fillRect(px, py, pw, ph);
    c.fillStyle = index === selectedPanel ? 'rgba(255,246,233,.20)' : 'rgba(255,246,233,.07)';
    c.fillRect(px, py, pw, ph);
    if (index > 0) {
      const seam = Math.max(1.5 * dpr, patchState.seam * dpr * .7);
      c.fillStyle = 'rgba(54,40,36,.55)';
      if (horizontal) c.fillRect(px - seam / 2, y, seam, h); else c.fillRect(x, py - seam / 2, w, seam);
      c.fillStyle = 'rgba(248,238,222,.5)';
      for (let at = 4 * dpr; at < (horizontal ? h : w); at += 9 * dpr) {
        if (horizontal) c.fillRect(px - .5 * dpr, y + at, dpr, 3 * dpr);
        else c.fillRect(x + at, py - .5 * dpr, 3 * dpr, dpr);
      }
    }
    if (span * (horizontal ? w : h) > 24 * dpr) {
      const badge = Math.min(10 * dpr, span * (horizontal ? w : h) * .26);
      const cx = px + pw / 2, cy = py + ph / 2;
      c.fillStyle = 'rgba(255,248,238,.86)'; c.beginPath(); c.arc(cx, cy, badge, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#6f5a51'; c.font = `600 ${Math.round(badge * 1.05)}px 'Microsoft YaHei', sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(String(index + 1), cx, cy + .5 * dpr);
      c.textBaseline = 'alphabetic';
    }
    along += span;
  });
  c.restore();
  c.strokeStyle = 'rgba(88,68,58,.55)'; c.lineWidth = dpr; c.strokeRect(x, y, w, h);
  c.strokeStyle = '#8d5a6d'; c.lineWidth = 2 * dpr;
  let before = 0;
  for (const panel of panels.slice(0, selectedPanel)) before += panel.width;
  const selStart = before / total, selSize = panels[selectedPanel].width / total;
  if (horizontal) c.strokeRect(x + selStart * w, y, selSize * w, h);
  else c.strokeRect(x, y + selStart * h, w, selSize * h);
  // A numbered legend keeps narrow strips readable.
  const columns = horizontal ? 2 : 1;
  const legendX = horizontal ? inset : x + w + 24 * dpr;
  const legendTop = horizontal ? y + h + 26 * dpr : y + 2 * dpr;
  const columnW = horizontal ? (canvas.width - inset * 2) / 2 : canvas.width - legendX - inset;
  const rowH = horizontal ? 30 * dpr : 34 * dpr;
  c.textAlign = 'left';
  panels.forEach((panel, index) => {
    const column = index % columns, row = Math.floor(index / columns);
    const lx = legendX + column * columnW, ly = legendTop + row * rowH;
    if (ly > canvas.height - inset) return;
    const swatch = 13 * dpr;
    c.fillStyle = patchStripeGradient(c, panel, ly, swatch);
    c.fillRect(lx, ly, swatch, swatch);
    c.strokeStyle = index === selectedPanel ? '#8d5a6d' : 'rgba(88,68,58,.35)'; c.lineWidth = dpr;
    c.strokeRect(lx + .5, ly + .5, swatch - 1, swatch - 1);
    c.fillStyle = index === selectedPanel ? '#5c3c4e' : '#6f5a51';
    c.font = `${index === selectedPanel ? 600 : 400} ${9.5 * dpr}px 'Microsoft YaHei', sans-serif`;
    c.fillText(`${index + 1} ${panel.name}`, lx + swatch + 6 * dpr, ly + 9.5 * dpr);
    c.fillStyle = 'rgba(111,90,81,.6)'; c.font = `400 ${8 * dpr}px 'Microsoft YaHei', sans-serif`;
    c.fillText(`${panel.width.toFixed(2)} 份 · 错位 ${panel.offset} · ${panel.type === 'stripe' ? '彩条' : '格纹'}`, lx + swatch + 6 * dpr, ly + 20 * dpr);
  });
  c.restore();
  $('selected-color').style.background = currentBands()[selectedBand].color;
  $('selected-band-label').textContent = `${panels[selectedPanel].name} · ${panels.length} 片排布`;
  $('draft-size').textContent = `${horizontal ? '左右' : '上下'}拼接 / ${total.toFixed(2)} 份 / 缝 ${patchState.seam} px`;
  $('draft-footnote').textContent = '裁片排布 · 色序与错位 · 缝线示意';
}
function drawDraft() {
  const s = activeFabric(), canvas = $('draft'), c = canvas.getContext('2d'), rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2), woven = workspaceMode === 'weave';
  canvas.width = Math.max(1, Math.round(rect.width * dpr)); canvas.height = Math.max(1, Math.round(rect.height * dpr));
  c.imageSmoothingEnabled = false;
  if (workspaceMode === 'crochet') {
    const shown = crochetStudio.draw(canvas, c, dpr, { zoom: draftZoom, pan: draftPan, guides, woven: designView !== 'chart' });
    draftBounds = shown.bounds;
    $('selected-band-label').textContent = shown.label;
    $('draft-size').textContent = shown.size;
    $('draft-footnote').textContent = shown.footnote;
    return;
  }
  if (designView === 'chart') {
    if (workspaceMode === 'patch') drawPatchChart(canvas, c, dpr);
    else drawChart(canvas, c, dpr);
    return;
  }
  let source = tile;
  if (designView === 'bands') {
    if (workspaceMode === 'patch') {
      // The current-cut view crops the selected panel instead of repeating the whole assembly.
      const full = makePatchwork(patchState, false);
      const region = JSON.parse(full.dataset.panelRegions).find(entry => entry.index === selectedPanel) ?? { start: 0, size: 1 };
      const horizontalPatch = patchState.axis === 'horizontal';
      const sx = horizontalPatch ? region.start * full.width : 0, sy = horizontalPatch ? 0 : region.start * full.height;
      const sw = horizontalPatch ? region.size * full.width : full.width, sh = horizontalPatch ? full.height : region.size * full.height;
      source = document.createElement('canvas');
      source.width = Math.max(1, Math.round(sw)); source.height = Math.max(1, Math.round(sh));
      source.getContext('2d').drawImage(full, sx, sy, sw, sh, 0, 0, source.width, source.height);
    } else source = makeTile(s, false);
  }
  const indexed=s.geometry?.gap!==undefined;
  const scale = Math.min(canvas.width / source.width, canvas.height / source.height) * (woven && !indexed ? (rect.width < 420 ? .8 : .56) : .8) * draftZoom;
  const w = Math.max(1, Math.round(source.width * scale)), h = Math.max(1, Math.round(source.height * scale));
  const x = Math.round((canvas.width - w) / 2 + draftPan.x * dpr), y = Math.round((canvas.height - h) / 2 + draftPan.y * dpr);
  draftBounds = { x, y, w, h, dpr };
  c.clearRect(0, 0, canvas.width, canvas.height);
  if (woven && !indexed && designView !== 'bands') drawYarnWings(c);
  c.drawImage(source, x, y, w, h);
  if (workspaceMode === 'patch') {
    if (designView === 'bands') {
      const panel = patchState.panels[selectedPanel];
      $('selected-color').style.background = currentBands()[selectedBand].color;
      $('selected-band-label').textContent = `${panel.name} · ${panel.type === 'stripe' ? '彩条' : '格纹'}裁片`;
      $('draft-size').textContent = `${source.width} × ${source.height} px / 当前裁片`;
      return;
    }
    if (guides) {
      const horizontal = patchState.axis === 'horizontal';
      for (const region of JSON.parse(tile.dataset.panelRegions).slice(1)) {
        const at = (horizontal ? x : y) + region.start * (horizontal ? w : h);
        c.strokeStyle = region.index === selectedPanel ? '#f4e8edb0' : '#ffffff40'; c.lineWidth = dpr;
        c.beginPath(); c.moveTo(horizontal ? at : x, horizontal ? y : at); c.lineTo(horizontal ? at : x + w, horizontal ? y + h : at); c.stroke();
      }
    }
    const panel = patchState.panels[selectedPanel];
    $('selected-color').style.background = currentBands()[selectedBand].color;
    $('selected-band-label').textContent = `${panel.name} · ${panel.width.toFixed(2)} 份`;
    $('draft-size').textContent = `${tile.width} × ${tile.height} px / ${patchState.panels.length} 片拼接`;
    return;
  }
  if (s.geometry) {
    $('selected-color').style.background = s.warp[selectedBand].color;
    $('selected-band-label').textContent = `${geometryColorLabel(s.geometry, selectedBand)} · 点击图形选色`;
    $('draft-size').textContent = `${tile.width} × ${tile.height} px / ${indexed ? '逐格配色 · 单循环' : designView === 'bands' ? '纯色单元' : '几何单元 · 四周纱线延展'}`;
    return;
  }
  if (guides) for (const direction of ['warp', 'weft']) {
    const vertical = direction === 'warp', bands = s.linked ? s.warp : s[direction], total = threadCount(bands, s.mirror);
    const count = Number(vertical ? tile.dataset.warpThreads : tile.dataset.weftThreads);
    const { start, unit } = draftMetrics(direction);
    for (let offset = 0; offset < count; offset += total) for (const segment of bandLayout(direction)) {
      if (!segment.edge) continue;
      const selected = direction === axis && (segment.index === selectedBand || segment.edge.right === selectedBand);
      const hovered = hoveredEdge?.direction === direction && hoveredEdge.left === segment.edge.left && hoveredEdge.right === segment.edge.right;
      c.strokeStyle = hovered ? '#fff' : selected ? '#f8edf3b0' : '#ffffff35'; c.lineWidth = selected ? 1.5 * dpr : dpr;
      const boundary = start + (offset + segment.edge.thread) * unit;
      c.beginPath();
      c.moveTo(vertical ? boundary : 0, vertical ? 0 : boundary);
      c.lineTo(vertical ? boundary : canvas.width, vertical ? canvas.height : boundary);
      c.stroke();
    }
  }
  const bands = currentBands();
  $('selected-color').style.background = bands[selectedBand].color;
  $('selected-band-label').textContent = `${axis === 'warp' ? '经线' : '纬线'} ${String(selectedBand + 1).padStart(2, '0')} · ${bands[selectedBand].width} 根`;
  $('draft-size').textContent = `${Math.round(draftZoom * 100)}% / ${designView === 'bands' ? '色板 · 纯色单元' : '单元交织 · 四周纱线延展'}`;
}
function fabricScale() { return workspaceMode === 'weave' ? state.scale : workspaceMode === 'crochet' ? crochetState.scale : 1; }
function draw(now = performance.now(), animationOnly = false) {
  const previewVisible = fabric.getClientRects().length > 0, draftVisible = $('draft').getClientRects().length > 0;
  const has3d = (previewMode === 'avatar' && previewVisible) || (workspaceMode === 'crochet' && designView !== 'chart' && draftVisible);
  const moving = has3d && preview3d().step(now);
  if (!has3d) preview3d().endOrbit(true, now);
  const rect = fabric.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const unitScale = fabricScale() * zoom * 0.85 * 2 / Number(tile.dataset.yarnPixels);
  previewIs3d = false;
  if (previewVisible) {
    fabric.width = Math.max(1, Math.round(rect.width * dpr)); fabric.height = Math.max(1, Math.round(rect.height * dpr));
    ctx.imageSmoothingEnabled = false;
    if (workspaceMode === 'crochet') drawCrochetPreview(dpr);
    else if (previewMode === 'flat') drawPattern(fabric, tile, unitScale * dpr, { x: pan.x * dpr, y: pan.y * dpr });
    else if (previewMode === 'showcase') drawShowcase(unitScale * dpr, dpr);
    else {
      previewIs3d = fabric3d.draw(ctx, { source: tile, zoom });
      if (!previewIs3d) drawClothFallback();
    }
  }
  if (draftVisible && (!animationOnly || (workspaceMode === 'crochet' && designView !== 'chart'))) drawDraft();
  $('zoom-label').textContent = `${Math.round(zoom * 100)}%`;
  $('zoom-in').disabled = zoom >= 3; $('zoom-out').disabled = zoom <= 0.35;
  $('repeat-outline').hidden = !showRepeat || previewMode !== 'flat' || workspaceMode === 'crochet';
  const stageRect = $('stage').getBoundingClientRect();
  const outline = $('repeat-outline');
  const previewWidth = tile.width * unitScale, previewHeight = tile.height * unitScale;
  const visibleX = ((pan.x % previewWidth) + previewWidth) % previewWidth;
  const visibleY = ((pan.y % previewHeight) + previewHeight) % previewHeight;
  outline.style.left = `${rect.left - stageRect.left + visibleX}px`;
  outline.style.top = `${rect.top - stageRect.top + visibleY}px`;
  outline.style.width = `${Math.min(previewWidth, rect.width - visibleX)}px`;
  outline.style.height = `${Math.min(previewHeight, rect.height - visibleY)}px`;
  $('repeat-size').textContent = workspaceMode === 'patch' ? `${patchState.panels.length} 片 / ${patchState.axis === 'horizontal' ? '左右' : '上下'}拼接`
    : workspaceMode === 'crochet' ? `${crochetStats(crochetState).total} 目 / ${crochetState.rows.length} ${crochetState.rows.some(entry => entry.kind === 'round') ? '圈连片' : '行往返'}`
    : state.geometry ? `${tile.width} × ${tile.height} px / 几何重复` : `${threadCount(state.warp, state.mirror)} × ${threadCount(state.linked ? state.warp : state.weft, state.mirror)} 根纱线`;
  if (moving) frame = requestAnimationFrame(time => draw(time, true));
}
function geometryColorLabel(geometry, index) { return geometry.type === 'quilt' ? `格子用色 ${index + 1}` : geometry.type === 'argyle' ? ['底色', '菱形 A', '菱形 B', '覆盖细线'][index] : ['色块 A', '色块 B'][index]; }
function fitSettPaper() {
  const paper = $('sett-code');
  if (!paper.getClientRects().length) return;
  paper.style.height = 'auto'; paper.style.height = `${paper.scrollHeight + 2}px`;
}
function renderStructure() {
  const s = activeFabric(), info = originInfo(s), geometric = !!s.geometry;
  $('structure-title').textContent = geometric ? '几何结构' : '结构与配方';
  $('structure-summary').textContent = info ? `${info.entry.name} · ${info.unchanged ? info.type !== 'template' ? '公开配方示意' : '模板结构' : '已编辑的衍生设计'}` : geometric ? '自由几何配色' : `${weaveLabel(s)} · ${s.linked ? '经纬同组' : '经纬独立'} · ${s.mirror ? '折返' : '重复'}`;
  $('structure-provenance').textContent = ['clan','folio'].includes(info?.type) ? `${info.unchanged ? `公开配方示意 · ${info.entry.countSource}` : `已改动，不代表${info.entry.ref ? '原登记纹样' : '文献原配方'}。`} 商业使用须核实权利。` : '';
  $('structure-provenance').hidden = !['clan','folio'].includes(info?.type);
  $('structure-summary').dataset.tip = ['clan','folio'].includes(info?.type) ? '' : info?.entry.description ?? '经纬轴序定义条带与格子；织法决定交织，几何按格子分色。';
  $('sett-editor').hidden = geometric; $('geometry-editor').hidden = !geometric;
  $('sett-code').value = compactCode(currentBands()); $('sett-expanded').textContent = expandedCode(s, axis); fitSettPaper();
  if (geometric) {
    for (const [id, value] of (s.geometry.type === 'argyle' ? [['geometry-cell', s.geometry.cell], ['geometry-line', s.geometry.line]] : [['geometry-cell', s.geometry.cell]])) { $(id).value = value; $(`${id}-value`).textContent = value; $(id).style.setProperty('--fill', `${(value - Number($(id).min)) / (Number($(id).max) - Number($(id).min)) * 100}%`); }
    const grid=s.geometry;
    $('weave-spacing').hidden=grid.type!=='quilt';
    $('geometry-cell').max=grid.type==='quilt'?Math.min(128,4*Math.floor(1024/Math.max(grid.columns*(grid.pitchX??1),grid.rows))):128;
    for(const [id,value] of [['column-gap',grid.gap??0],['column-pitch',grid.pitchX??1]]){
      $(id).value=value*100;
      $(id+'-value').textContent=Number((value*100).toFixed(1))+'%';
      $(id).style.setProperty('--fill',100*($(id).value-$(id).min)/($(id).max-$(id).min)+'%');
    }
    $('geometry-line-row').hidden = s.geometry.type !== 'argyle';
  }
}
function renderBands() {
  finishListSort(true);
  const bands = currentBands();
  $('bands').innerHTML = bands.map((b, index) => `<div class="band ${index === selectedBand ? 'selected' : ''}" data-index="${index}"><button class="band-drag" data-action="drag" aria-label="拖动第 ${index + 1} 条带排序" title="拖动排序 · 方向键上下移动" ${activeFabric().geometry || bands.length === 1 ? 'disabled' : ''}>${icon('grip')}</button><button class="band-color" data-color="${b.color}" aria-label="修改第 ${index + 1} 条颜色" title="打开取色面板" data-action="color"></button><button class="band-hex" data-action="select" aria-label="选中第 ${index + 1} 条带"><span class="band-name">${String(index + 1).padStart(2, '0')}</span><span class="band-code">${b.color.toUpperCase()}</span></button><input class="band-width" type="number" min="1" max="256" step="1" value="${b.width}" aria-label="第 ${index + 1} 条纱线数" data-action="width"><button class="band-delete" data-action="delete" aria-label="删除第 ${index + 1} 条带" ${bands.length === 1 ? 'disabled' : ''}>${icon('trash')}</button></div>`).join('');
  syncBands();
}
function syncBands() {
  const bands = currentBands(), geometry = activeFabric().geometry;
  document.querySelectorAll('.band').forEach((row, i) => {
    row.classList.toggle('selected', i === selectedBand);
    row.querySelector('.band-color').style.background = bands[i].color;
    row.querySelector('.band-color').dataset.color = bands[i].color;
    row.querySelector('.band-name').textContent = geometry ? geometryColorLabel(geometry, i) : String(i + 1).padStart(2, '0');
    row.querySelector('.band-code').textContent = bands[i].color.toUpperCase();
    if (document.activeElement !== row.querySelector('.band-width')) row.querySelector('.band-width').value = bands[i].width;
  });
  colorPicker.refresh();
}
function syncTabs() {
  for (const key of WORKSPACES) {
    const button = $(`mode-${key}`);
    button.classList.toggle('current', key === workspaceMode);
    button.setAttribute('aria-pressed', String(key === workspaceMode));
  }
  document.querySelectorAll('.tab-shell').forEach(shell => shell.classList.toggle('current', shell.dataset.tab === workspaceMode));
}
function renderPalette(themeIndex) {
  const index = Number.isInteger(themeIndex) ? themeIndex : 0, palette = PALETTES[index];
  $('palette-themes').innerHTML = PALETTES.map((entry, at) => `<button class="palette-theme${at === index ? ' selected' : ''}" data-theme="${at}" aria-pressed="${at === index}">${entry.name}</button>`).join('');
  $('palette').replaceChildren(...palette.colors.map(color => {
    const btn = document.createElement('button');
    btn.dataset.color = color;
    btn.style.background = color;
    btn.setAttribute('aria-label', `使用颜色 ${color}`);
    btn.title = color.toUpperCase();
    return btn;
  }));
  $('palette-hint').textContent = `${palette.name} · ${palette.colors.length} 色`;
}
function syncSelectedColor() {
  $('selected-color').style.background = currentBands()[selectedBand].color;
}
function renderTabDetails() {
  const weaveDetail = document.querySelector('#mode-weave .tab-detail');
  if (weaveDetail) weaveDetail.textContent = state.geometry ? '几何配色' : `${state.warp.length} 条 · ${weaveLabel(state)}`;
}
/** Crochet owns its inspector, chart strip and legend, so it renders a separate column of labels. */
function renderCrochet() {
  document.body.dataset.mode = 'crochet'; document.body.dataset.stripePanel = 'false'; document.body.dataset.geometry = 'false';
  if (designView === 'bands') designView = 'woven';
  document.querySelectorAll('[data-design-view]').forEach(b => {
    const on = b.dataset.designView === designView;
    b.classList.toggle('selected', on); b.setAttribute('aria-pressed', String(on));
  });
  syncTabs();
  const stats = crochetStats(crochetState), rounds = crochetState.rows.some(entry => entry.kind === 'round');
  document.querySelector('.document-type').textContent = '针目与连线';
  $('workspace-title').textContent = '钩织结构图制作';
  document.querySelector('.design-panel .preview-heading .subtle').textContent = '针目连接 / 3D 试样';
  applyViewChrome();
  document.querySelector('.design-toolrow .subtle').textContent = '点选针目 · 试样拖动旋转';
  $('draft').setAttribute('aria-label', '钩织织物试样与符号图解，点击或方向键选中一针；试样拖动旋转，图解拖动平移，滚轮缩放');
  document.querySelector('#repeat-outline span').textContent = '整件试样';
  $('draft-footnote').textContent = footerNote();
  $('open-export').title = '导出钩织图解与试样'; $('download').lastChild.textContent = '下载试样';
  renderCraftRow();
  syncPreviewChrome();
  crochetStudio.render();
  syncSelectedColor();
  renderPalette(crochetState.palette);
  colorPicker.refresh();
  $('swatch-spec').textContent = `${stats.total} 目 / ${crochetState.rows.length} ${rounds ? '圈不断线' : '行往返'}`;
  $('undo').disabled = !past.length; $('redo').disabled = !future.length;
  renderTabDetails();
  scheduleDraw();
  $('view-caption').textContent = previewCaption();
  updateTabFills();
}
function render(bands = true) {
  if (workspaceMode === 'crochet') { renderCrochet(); return; }
  const state = activeFabric(), project = workspaceMode === 'patch' ? patchState : state;
  $('open-loom').textContent=state.draft?'上机图　'+weaveLabel(state):'编辑上机图';
  $('open-loom').classList.toggle('active',!!state.draft);
  const stripePanel = workspaceMode === 'patch' && patchState.panels[selectedPanel].type === 'stripe';
  if (stripePanel) axis = 'weft';
  if (state.geometry) axis = 'warp';
  selectedBand = Math.min(selectedBand, currentBands().length - 1);
  document.body.dataset.mode = workspaceMode; document.body.dataset.stripePanel = String(stripePanel); document.body.dataset.geometry = String(!!state.geometry);
  renderStructure();
  syncTabs();
  $('workspace-title').textContent = workspaceMode === 'patch' ? '单向拼接 · L1' : state.geometry?.type === 'quilt' ? '格子纹样' : '色织编辑器';
  $('open-block').textContent = state.geometry?.type === 'quilt' ? '编辑格子' : '格子单元';
  $('bands-title').textContent = state.geometry ? '几何用色' : workspaceMode === 'patch' ? `${stripePanel ? '裁片色条' : '裁片经纬'} · ${selectedPanel + 1}` : '经纬条带';
  if ($('patch-controls')) $('patch-controls').hidden = workspaceMode !== 'patch';
  document.querySelector('.document-type').textContent = workspaceMode === 'patch' ? '裁片与拼缝' : '经纬与织造';
  document.querySelector('.design-panel .preview-heading .subtle').textContent = workspaceMode === 'patch' ? '完整拼布 / 裁片编辑' : state.geometry ? '单个几何单元' : '单元交织 / 经纬延展';
  applyViewChrome();
  document.querySelector('.design-toolrow .subtle').textContent = workspaceMode === 'patch' ? '点选裁片 · 色序分界线可拖动' : state.geometry ? '点选颜色 · 拖动平移' : '上下经线 · 左右纬线 · 拖分界线';
  $('draft').setAttribute('aria-label', workspaceMode === 'patch' ? '单个拼布纹样，点击或方向键选中裁片，拖动平移' : state.geometry ? '单个几何纹样，点击或方向键选中颜色，拖动平移' : '十字形经纬工艺展示，中央单元交织，上下未交织经线，左右未交织纬线；点击选中，拖分界线调宽，空白处拖动平移，滚轮缩放');
  document.querySelector('#repeat-outline span').textContent = workspaceMode === 'patch' ? '完整拼布' : '一个循环';
  $('draft-footnote').textContent = footerNote();
  renderCraftRow();
  syncPreviewChrome();
  $('open-export').title = '导出布料图片'; $('download').lastChild.textContent = '下载布料';
  if (workspaceMode === 'patch') renderPatchControls();
  if (bands) renderBands(); else syncBands();
  $('band-count').textContent = `${currentBands().length} 条`;
  $('warp-tab').setAttribute('aria-selected', String(axis === 'warp')); $('weft-tab').setAttribute('aria-selected', String(axis === 'weft'));
  $('link-axes').checked = state.linked; $('mirror').checked = state.mirror;
  const expanded = expandedBands(currentBands(), state.mirror);
  $('stripe-preview').replaceChildren(...expanded.map(b => {
    const span = document.createElement('span');
    span.style.background = b.color;
    span.style.flex = String(b.width);
    return span;
  }));
  $('stripe-preview').setAttribute('aria-label', '条带色序，点击选择，拖动分界线调整纱线数');
  $('add-band').disabled = !!state.geometry || currentBands().length >= MAX_BANDS;
  $('texture').value = Math.round(state.texture * 100); $('texture-value').value = Math.round(state.texture * 100);
  $('texture').style.setProperty('--fill', `${state.texture * 100}%`);
  $('pattern-scale').value = Math.round(state.scale * 100); $('scale-value').value = Number(state.scale.toFixed(2));
  $('pattern-scale').style.setProperty('--fill', `${(state.scale - 0.4) / 2 * 100}%`);
  $('undo').disabled = !past.length; $('redo').disabled = !future.length;
  renderTabDetails();
  const info = originInfo(state);
  $('swatch-spec').textContent = workspaceMode === 'patch' ? `${patchState.panels.length} 片 / 单向拼布` : ['clan','folio'].includes(info?.type) ? `${info.entry.ref ? `SRT ${info.entry.ref}` : info.entry.name} / ${info.unchanged ? '公开配方示意' : '衍生设计'}` : state.geometry ? '几何配色 / 非织造模拟' : `${weaveLabel(state)} / 色织样本`;
  document.querySelectorAll('[data-weave]').forEach(b => { b.classList.toggle('selected', !state.draft && b.dataset.weave === state.weave); b.setAttribute('aria-pressed', String(!state.draft && b.dataset.weave === state.weave)); });
  renderPalette(state.palette);
  scheduleDraw();
  $('view-caption').textContent = previewCaption();
  updateTabFills();
}
const openAtlas = createAtlas(project => {
  colorPicker.close(); remember(); state = project; workspaceMode = 'weave'; selectedBand = 0; axis = 'warp'; sliderGroup = null; zoom = 1; pan = { x: 0, y: 0 }; resetDraft(); persist(); render();
  toast('已载入，可以继续编辑、导出或保存；原设计可撤销恢复');
});
$('inspect-origin').onclick = () => openAtlas(activeFabric().origin);
$('apply-sett').onclick = () => {
  try { const bands = parseBandCode($('sett-code').value); editBands(current => current.splice(0, current.length, ...bands)); toast('条带配方已应用'); }
  catch (error) { toast(error.message); }
};
for(const [id,key] of [['column-gap','gap'],['column-pitch','pitchX']]){
  $(id).oninput=e=>mutate(s=>{
    const grid=s.geometry;
    grid.gap??=0;grid.pitchX??=1;
    grid[key]=Number(e.target.value)/100;
    grid.cell=Math.min(grid.cell,4*Math.floor(1024/Math.max(grid.columns*grid.pitchX,grid.rows)));
  },{bands:false,group:id});
  $(id).onchange=()=>{sliderGroup=null};
}
for (const [id, property] of [['geometry-cell', 'cell'], ['geometry-line', 'line']]) {
  $(id).oninput = e => mutate(s => { s.geometry[property] = Number(e.target.value); }, { bands: false, group: id });
  $(id).onchange = () => { sliderGroup = null; };
}
$('sett-code').addEventListener('input', fitSettPaper);
$('structure-section').addEventListener('toggle', fitSettPaper);
let settPaperWidth = 0;
new ResizeObserver(entries => {
  const width = entries[0].contentRect.width;
  if (width !== settPaperWidth) { settPaperWidth = width; fitSettPaper(); }
}).observe($('sett-editor'));

let listSort = null, listSortFrame = 0;
function reorderBand(from, to) {
  if (from === to || to < 0 || to >= currentBands().length) return;
  editBands(bands => { bands.splice(to, 0, bands.splice(from, 1)[0]); selectedBand = to; });
  $('bands').querySelector(`[data-index="${to}"] .band-drag`).focus({ preventScroll: true });
}
function reorderPanel(from, to) {
  if (from === to || to < 0 || to >= patchState.panels.length) return;
  mutatePatch(s => {
    const selected = s.panels[selectedPanel];
    s.panels.splice(to, 0, s.panels.splice(from, 1)[0]);
    selectedPanel = s.panels.indexOf(selected);
  });
  $('patch-panels').querySelector(`[data-index="${to}"] .patch-drag`).focus({ preventScroll: true });
}
function positionListSort() {
  const rows = [...listSort.list.children];
  rows.forEach(row => row.classList.remove('drop-before', 'drop-after'));
  const others = rows.filter(row => row !== listSort.row);
  const before = others.find(row => { const box = row.getBoundingClientRect(); return listSort.y < box.top + box.height / 2; });
  const insertion = before ? Number(before.dataset.index) : rows.length;
  listSort.to = insertion > listSort.from ? insertion - 1 : insertion;
  if (listSort.to !== listSort.from) (before ?? others.at(-1))?.classList.add(before ? 'drop-before' : 'drop-after');
  listSort.row.style.transform = `translateY(${listSort.y - listSort.startY + listSort.pane.scrollTop - listSort.startScroll}px)`;
}
function scrollListSort(now) {
  if (!listSort) return;
  if (!listSort.row.isConnected) { finishListSort(true); return; }
  const { pane, y } = listSort, box = pane.getBoundingClientRect();
  const step = Math.min(2, (now - listSort.time) / 16.67); listSort.time = now;
  const speed = y < box.top + 40 ? -Math.min(14, (box.top + 40 - y) * .3) : y > box.bottom - 40 ? Math.min(14, (y - box.bottom + 40) * .3) : 0;
  if (speed) { pane.scrollTop += speed * step; positionListSort(); }
  listSortFrame = requestAnimationFrame(scrollListSort);
}
function finishListSort(cancelled = false) {
  if (!listSort) return;
  const saved = listSort; listSort = null; cancelAnimationFrame(listSortFrame);
  saved.row.style.transform = ''; saved.row.classList.remove('dragging');
  [...saved.list.children].forEach(row => row.classList.remove('drop-before', 'drop-after'));
  if (saved.list.hasPointerCapture(saved.pointer)) saved.list.releasePointerCapture(saved.pointer);
  if (!cancelled && saved.row.isConnected && saved.items === saved.getItems()) saved.reorder(saved.from, saved.to);
}
function bindListSort(list, getItems, reorder, select) {
  list.addEventListener('pointerdown', event => {
    const grip = event.target.closest('[data-action="drag"]');
    if (!grip || grip.disabled || event.button !== 0 || event.isPrimary === false || listSort) return;
    event.preventDefault(); colorPicker.close();
    const row = grip.parentElement, from = Number(row.dataset.index), pane = list.closest('.inspector');
    select?.(from);
    listSort = { list, pane, row, from, to: from, pointer: event.pointerId, startY: event.clientY, y: event.clientY, startScroll: pane.scrollTop, items: getItems(), getItems, reorder, time: performance.now() };
    row.classList.add('dragging'); list.setPointerCapture(event.pointerId);
    listSortFrame = requestAnimationFrame(scrollListSort);
  });
  list.addEventListener('pointermove', event => {
    if (listSort?.list !== list || event.pointerId !== listSort.pointer) return;
    listSort.y = event.clientY; positionListSort();
  });
  list.addEventListener('pointerup', event => {
    if (listSort?.list !== list || event.pointerId !== listSort.pointer) return;
    listSort.y = event.clientY; positionListSort(); finishListSort();
  });
  for (const type of ['pointercancel', 'lostpointercapture']) list.addEventListener(type, event => {
    if (listSort?.list === list && event.pointerId === listSort.pointer) finishListSort(true);
  });
  list.addEventListener('keydown', event => {
    const grip = event.target.closest('[data-action="drag"]');
    if (!grip || grip.disabled || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault(); finishListSort(true);
    const from = Number(grip.parentElement.dataset.index);
    reorder(from, from + (event.key === 'ArrowUp' ? -1 : 1));
  });
}
bindListSort($('bands'), currentBands, reorderBand, from => { selectedBand = from; syncBands(); scheduleDraw(false); });
if ($('patch-panels')) bindListSort($('patch-panels'), () => patchState.panels, reorderPanel);
document.querySelector('.inspector').addEventListener('scroll', () => { if (listSort) positionListSort(); }, { passive: true });
$('bands').addEventListener('click', e => {
  const target = e.target.closest('[data-action]'); const row = target?.closest('.band'); if (!row) return;
  const index = Number(row.dataset.index); selectedBand = index;
  const action = target.dataset.action;
  if (action === 'select') { syncBands(); renderStructure(); scheduleDraw(false); }
  if (action === 'color') { syncBands(); colorPicker.open(target); scheduleDraw(false); }
  if (action === 'delete' && currentBands().length > 1) editBands(b => b.splice(index, 1));
});
$('bands').addEventListener('focusin', e => {
  const row = e.target.closest('.band'); if (!row) return;
  selectedBand = Number(row.dataset.index); document.querySelectorAll('.band').forEach(b => b.classList.toggle('selected', b === row)); scheduleDraw(false);
});
$('bands').addEventListener('change', e => {
  const input = e.target; const row = input.closest('.band'); if (!row) return;
  const index = Number(row.dataset.index);
  if (input.dataset.action === 'color') editBands(b => { b[index].color = input.value; });
  if (input.dataset.action === 'width') {
    const width = Math.round(Number(input.value));
    if (!Number.isFinite(width) || width < 1 || width > 256) { input.value = currentBands()[index].width; toast('每条带的纱线数应在 1–256 之间'); return; }
    editBands(b => { b[index].width = width; }, { bands: false, group: input.dataset.wheelGroup });
  }
});
$('selected-color').onclick = () => colorPicker.open($('selected-color'));
$('bands').addEventListener('dblclick', e => { const button = e.target.closest('.band-hex'); if (button) colorPicker.open(button); });
$('add-band').onclick = () => { if (activeFabric().geometry || currentBands().length >= MAX_BANDS) return; editBands(b => { const colors = (PALETTES[activeFabric().palette] || PALETTES[0]).colors; b.push({ color: colors[b.length % colors.length], width: 8 }); selectedBand = b.length - 1; }); };
$('palette').onclick = e => {
  const button = e.target.closest('[data-color]'); if (!button) return;
  if (workspaceMode === 'crochet') { crochetStudio.setYarn(button.dataset.color); return; }
  editBands(b => { b[selectedBand].color = button.dataset.color; });
};
function paletteOf() { return workspaceMode === 'crochet' ? crochetState.palette : activeFabric().palette; }
function applyTheme(index) {
  const theme = PALETTES[index];
  if (!theme) return;
  if (workspaceMode === 'crochet') {
    mutateCrochet(s => { s.palette = index; s.yarns = s.yarns.map((_, at) => theme.colors[at % theme.colors.length]); });
    toast(`主题配色 · ${theme.name}`);
    return;
  }
  mutate(s => {
    s.palette = index;
    (s.linked ? [s.warp] : [s.warp, s.weft]).forEach(bands => bands.forEach((band, position) => { band.color = theme.colors[position % theme.colors.length]; }));
  });
  toast(`主题配色 · ${theme.name}`);
}
$('palette-themes').onclick = e => { const button = e.target.closest('[data-theme]'); if (button) applyTheme(Number(button.dataset.theme)); };
$('next-palette').onclick = () => { const current = paletteOf(); applyTheme(((Number.isInteger(current) ? current : 0) + 1) % PALETTES.length); };
function switchAxis(value) { colorPicker.close(); axis = value; selectedBand = Math.min(selectedBand, currentBands().length - 1); hoveredEdge = null; sliderGroup = null; render(); }
$('warp-tab').onclick = () => switchAxis('warp'); $('weft-tab').onclick = () => switchAxis('weft');
for (const id of ['warp-tab', 'weft-tab']) $(id).onkeydown = e => { if (['ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); const next = axis === 'warp' ? 'weft' : 'warp'; switchAxis(next); $(`${next}-tab`).focus(); } };
$('link-axes').onchange = e => mutate(s => { s.linked = e.target.checked; if (s.linked && axis === 'weft') s.warp = clone(s.weft); });
$('mirror').onchange = e => mutate(s => { s.mirror = e.target.checked; });
$('open-loom').onclick=()=>editLoom(activeFabric(),draft=>mutate(s=>{s.draft=draft}));
document.querySelectorAll('[data-weave]').forEach(b => b.onclick = () => mutate(s => { delete s.draft; s.weave = b.dataset.weave; }));
for (const [id, property] of [['texture', 'texture'], ['pattern-scale', 'scale']]) {
  const field=$(id==='texture'?'texture-value':'scale-value');
  field.onchange=()=>{
    if(field.value===''){field.value=id==='texture'?$(id).value:$(id).value/100;return}
    $(id).value=Math.round(field.valueAsNumber*(id==='texture'?1:100));
    $(id).dispatchEvent(new Event('input'));
    $(id).dispatchEvent(new Event('change'));
  };
  $(id).oninput = e => mutate(s => { s[property] = Number(e.target.value) / 100; }, { bands: false, group: id });
  $(id).onchange = () => { sliderGroup = null; };
}
$('project-name').onchange = e => {
  const name = e.target.value.trim().slice(0, 80) || '未命名设计';
  if (workspaceMode === 'patch') mutatePatch(s => { s.name = name; });
  else if (workspaceMode === 'crochet') mutateCrochet(s => { s.name = name; });
  else mutate(s => { s.name = name; });
};
$('undo').onclick = () => history('undo'); $('redo').onclick = () => history('redo');
$('randomize').onclick = () => {
  mutate(s => { delete s.geometry; delete s.origin; const paletteIndex = Math.floor(Math.random() * PALETTES.length); s.palette = paletteIndex; const colors = PALETTES[paletteIndex].colors; s.warp = Array.from({ length: 5 }, (_, i) => ({ color: colors[i], width: [4, 8, 12, 20, 32][Math.floor(Math.random() * 5)] })); s.weft = clone(s.warp); s.name = '偶然的配色'; selectedBand = 0; });
  toast('新配色已织好，不喜欢可以撤销');
};
$('showcase-tools').onclick = event => {
  const button = event.target.closest('[data-showcase]'); if (!button) return;
  const items = showcaseItems[activeShowcaseKind()], key = button.dataset.showcase;
  if (items.has(key)) items.delete(key); else items.add(key);
  renderShowcaseTools(); $('view-caption').textContent = previewCaption(); scheduleDraw(false);
};
function updatePreviewMaterial() {
  previewAppearance.material = $('preview-material').value;
  previewAppearance.thickness = Number($('preview-thickness').value) / 100;
  $('preview-thickness-value').textContent = `${previewAppearance.thickness.toFixed(1)}×`;
  $('preview-thickness').style.setProperty('--fill', `${(previewAppearance.thickness - .4) / 2 * 100}%`);
  fabric3d.setAppearance(previewAppearance); crochet3d.setAppearance(previewAppearance); scheduleDraw(false);
}
$('preview-material').onchange = updatePreviewMaterial;
$('preview-thickness').oninput = updatePreviewMaterial;
function setZoom(value) { zoom = Math.max(0.35, Math.min(3, value)); scheduleDraw(false); }
$('zoom-in').onclick = () => setZoom(zoom + 0.15); $('zoom-out').onclick = () => setZoom(zoom - 0.15);
$('fit').onclick = () => { zoom = 1; pan = { x: 0, y: 0 }; preview3d().reset(workspaceMode === 'crochet'); scheduleDraw(false); };
$('repeat').onclick = () => { showRepeat = !showRepeat; $('repeat').classList.toggle('active', showRepeat); $('repeat').setAttribute('aria-pressed', String(showRepeat)); scheduleDraw(false); };
$('pan').onclick = () => { toast(previewMode === 'avatar' ? '拖动旋转 · 滚轮缩放' : '在布料上拖动可以平移，滚轮可以缩放'); };
guardPreview($('stage'), {enabled: () => previewIs3d});
guardPreview($('draft'), {enabled: () => workspaceMode === 'crochet' && crochetStudio.is3d});
$('stage').onpointerdown = e => {
  if (e.button !== 0 || e.isPrimary === false || dragging) return;
  if (previewIs3d) {
    preview3d().beginOrbit();
    dragging = { orbit: true, pointer: e.pointerId, x: e.clientX, y: e.clientY };
    $('stage').setPointerCapture(e.pointerId); $('stage').classList.add('panning');
    return;
  }
  dragging = { pointer: e.pointerId, x: e.clientX, y: e.clientY, pan: { ...pan } }; $('stage').setPointerCapture(e.pointerId); $('stage').classList.add('panning');
};
$('stage').onpointermove = e => {
  if (!dragging || e.pointerId !== dragging.pointer) return;
  if (dragging.orbit) { preview3d().orbit(e.clientX - dragging.x, e.clientY - dragging.y); dragging.x = e.clientX; dragging.y = e.clientY; scheduleDraw(false); return; }
  pan = { x: dragging.pan.x + e.clientX - dragging.x, y: dragging.pan.y + e.clientY - dragging.y }; scheduleDraw(false);
};
function endDrag(event) {
  if (event?.pointerId != null && event.pointerId !== dragging?.pointer) return;
  if (dragging?.orbit) preview3d().endOrbit(event?.type !== 'pointerup');
  else if (dragging && !['pointerup', 'pinch'].includes(event?.type)) pan = dragging.pan;
  const pointer = dragging?.pointer;
  dragging = null; $('stage').classList.remove('panning');
  if (pointer != null && $('stage').hasPointerCapture(pointer)) $('stage').releasePointerCapture(pointer);
  scheduleDraw(false);
}
$('stage').onpointerup = endDrag; $('stage').onpointercancel = endDrag; $('stage').onlostpointercapture = endDrag;
$('stage').addEventListener('wheel', e => { e.preventDefault(); setZoom(zoom * (e.deltaY > 0 ? 0.92 : 1.08)); }, { passive: false });
new ResizeObserver(() => scheduleDraw(false)).observe(fabric);
function safeFilename() { const info = workspaceMode === 'weave' ? originInfo(state) : null; const name = currentProject().name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').slice(0, 60) || '布料'; return `${name}${['clan','folio'].includes(info?.type) && !info.unchanged ? '-衍生设计' : ''}`; }
// The live tile is painted small for texture; a file keeps the whole piece at a readable gauge.
function exportTile() {
  return workspaceMode === 'crochet'
    ? makeSwatch(crochetState, { unit: 26, margin: 1, background: '#f6efe3', shadow: true })
    : tile;
}
function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 15000);
}
function saveProject() {
  const suffix = workspaceMode === 'patch' ? '拼布' : workspaceMode === 'crochet' ? '钩织' : '格纹';
  downloadBlob(new Blob([JSON.stringify(currentProject(), null, 2)], { type: 'application/json' }), `${safeFilename()}.${suffix}.json`);
  toast('已下载可继续编辑的项目');
}
$('save-project').onclick = saveProject;
$('open-project').onclick = () => $('project-file').click();
$('project-file').onchange = async e => {
  const file = e.target.files[0]; if (!file) return;
  try {
    if (file.size > 1500000) throw new Error('项目文件过大，请选择格纹设计 JSON 文件');
    const raw = JSON.parse(await file.text());
    const value = raw?.kind === 'textile-grid-unit' ? readExchange(raw) : raw;
    if (value?.kind === 'structural-crochet' || value?.kind === 'bangdian-patchwork') {
      throw new Error('当前工作台仅支持格纹与格子单元 JSON 文件');
    }
    const next = validateProject(value);
    remember();
    state = next;
    colorPicker.close(); workspaceMode = 'weave'; selectedPanel = 0; sliderGroup = null; selectedBand = 0; axis = 'warp'; zoom = 1; pan = { x: 0, y: 0 }; resetDraft(); persist(); render(); toast('项目已打开');
  } catch (err) { toast(err instanceof SyntaxError ? '无法读取项目：请选择有效的 JSON 文件' : err.message); }
  e.target.value = '';
};
const CHART_FORMATS = new Set(['chart-svg', 'oxs', 'wif', 'chart-text']);
const CROCHET_FORMATS = new Set(['png', 'svg', 'chart-svg', 'chart-text']);
$('export-craft').replaceChildren(...CRAFTS.map(craft => Object.assign(document.createElement('option'), { value: craft.key, textContent: craft.name })));
function chartFormatNote(format) {
  if (workspaceMode === 'crochet') {
    const stats = crochetStats(crochetState);
    const rounds = crochetState.rows.some(entry => entry.kind === 'round');
    const size = `${crochetState.rows.length} ${rounds ? '圈' : '行'} · ${stats.total} 目。`;
    if (format === 'chart-svg') return `${size} 符号图解 SVG：行投影按带、环形投影按同心环排布，连线即入针位置，附图例与用量。矢量线条可在剪纸编辑器用钢笔继续编辑。`;
    if (format === 'chart-text') return `${size} 逐${rounds ? '圈' : '行'}写出针法、入针位置与用色，按当前 US / UK 术语；用线量为估算，不是厂商数据。`;
    const label = { wif: 'WIF 梭织草图', oxs: 'OXS 十字绣', unit: '格子单元 JSON' }[format] ?? format;
    return `钩织图解是针目连接图，不是方格组织，无法导出${label}；请改用图解 SVG、说明 TXT 或试样图片。`;
  }
  if (format === 'wif' && !wifSupported(currentProject())) return 'WIF 导出需要经纬格纹；几何与拼布请改用图解 SVG、OXS 或图片。';
  const craft = CRAFTS.find(entry => entry.key === (format === 'wif' ? 'weaving' : $('export-craft').value)) ?? CRAFTS[0];
  let size = '';
  try { const chart = buildChart(currentProject(), craft.key); size = `${chart.columns} × ${chart.rows}，共 ${chart.total} ${craft.unit}。${chart.step > 1 ? `超出 200 格，已按每 ${chart.step} 根取 1 取样。` : ''}`; }
  catch (error) { return error.message; }
  if (format === 'oxs') return `${size} OXS 1.0（Open Cross Stitch 公开规范）：调色板 0 号为布底，每格一个全针，可被 MacStitch / WinStitch 等软件导入。线号用本工坊色值，不是 DMC 编号。`;
  if(format==='wif'&&state.origin==='folio:hickman-22'&&state.weave==='plain')return '仅导出平纹配色示意。原书未露出六踏板绑综图。';
  if (format === 'wif') return `${size} WIF 1.1（1997 公开规范）：按当前织法输出穿综、组织图与踏板，上开口。几何与拼布无法表示为梭织草图。`;
  if (format === 'chart-svg') return `${size} 符号图纸：每 5 格中线、每 10 格粗线，附图例与用量。矢量线条可在剪纸编辑器用钢笔继续编辑。`;
  return `${size} 按该工艺的读序逐行列出色段与用量；支数为估算值，不是厂商数据。`;
}
function updateExport() {
  const crochet = workspaceMode === 'crochet';
  if (crochet) $('export-mode').value = 'repeat';
  for (const option of $('export-format').options) option.disabled = crochet && !CROCHET_FORMATS.has(option.value);
  if (crochet && !CROCHET_FORMATS.has($('export-format').value)) $('export-format').value = 'chart-svg';
  const format = $('export-format').value, chartFormat = CHART_FORMATS.has(format);
  const repeat = $('export-mode').value === 'repeat', patch = workspaceMode === 'patch', unit = format === 'unit';
  $('export-resolution').disabled = repeat || unit || chartFormat;
  $('export-mode').disabled = unit || chartFormat || crochet;
  $('export-craft-row').hidden = !chartFormat || format === 'wif' || crochet;
  $('export-mode').options[0].textContent = crochet ? '整件试样' : patch ? '完整拼布裁片' : '一个无缝循环';
  const sample = exportTile();
  $('export-note').textContent = repeat ? `${crochet ? '整件钩织试样' : patch ? '完整拼布' : '完整无缝循环'} ${sample.width} × ${sample.height} px。${patch ? '保留全部裁片及接缝；不代表传统纹样复刻。' : crochet ? '整件平放，不是无缝循环；针脚按同一织物渲染器绘制。' : '可首尾相接平铺。'} SVG 内嵌位图，不是矢量纱线。` : '按所选尺寸重复铺满画面，保留设计中的纱线大小。';
  if (unit) $('export-note').textContent = '经纬轴序 + 完整可编辑项目。本地 JSON 交换，可通过打开项目回读；尚未直连剪纸编辑器。';
  if (chartFormat) $('export-note').textContent = chartFormatNote(format);
  const info = workspaceMode === 'weave' ? originInfo(state) : null;
  if (['clan','folio'].includes(info?.type)) $('export-note').textContent += ` ${info.unchanged ? `公开配方示意 · ${info.entry.countSource}。` : `此图为已改动的衍生设计，不代表${info.entry.ref ? '原登记纹样' : '文献原配方'}。`} 此工具不授予生产或商业使用权，请核实原设计权利。`;
  $('project-name').value = currentProject().name;
  $('export-name').textContent = `${currentProject().name}${['clan','folio'].includes(info?.type) && !info.unchanged ? ' / 衍生设计' : ''}`;
  const canvas = $('export-preview'); canvas.width = 700; canvas.height = 264;
  if ((patch || crochet) && repeat) { const c = canvas.getContext('2d'), factor = Math.min(canvas.width / sample.width, canvas.height / sample.height); c.clearRect(0, 0, canvas.width, canvas.height); c.drawImage(sample, (canvas.width - sample.width * factor) / 2, (canvas.height - sample.height * factor) / 2, sample.width * factor, sample.height * factor); }
  else drawPattern(canvas, tile, 0.75);
}
$('open-export').onclick = () => { $('export-craft').value = chartCraft; updateExport(); $('export-dialog').showModal(); };
$('export-mode').onchange = updateExport; $('export-format').onchange = updateExport; $('export-craft').onchange = updateExport;
$('download').onclick = async () => {
  const button = $('download'); button.disabled = true;
  try {
    if ($('export-format').value === 'unit') {
      downloadBlob(new Blob([JSON.stringify(makeExchange(currentProject()), null, 2)], { type: 'application/json' }), `${safeFilename()}.单元.json`);
      toast('可编辑单元已下载'); $('export-dialog').close(); return;
    }
    if (CHART_FORMATS.has($('export-format').value)) { downloadChart($('export-format').value); return; }
    const repeat = $('export-mode').value === 'repeat';
    let output = exportTile();
    if (!repeat) { output = document.createElement('canvas'); output.width = output.height = Number($('export-resolution').value); drawPattern(output, tile, fabricScale() * 2 / Number(tile.dataset.yarnPixels)); }
    const format = $('export-format').value;
    let blob;
    if (format === 'png') blob = await new Promise(resolve => output.toBlob(resolve, 'image/png'));
    else { const data = output.toDataURL('image/png'); blob = new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="${output.width}" height="${output.height}" viewBox="0 0 ${output.width} ${output.height}"><image width="${output.width}" height="${output.height}" href="${data}"/></svg>`], { type: 'image/svg+xml' }); }
    if (!blob) throw new Error('图片生成失败，请重试');
    const label = workspaceMode === 'crochet' ? (repeat ? '整件试样' : '钩织试样') : workspaceMode === 'patch' ? (repeat ? '完整拼布' : '布料') : repeat ? '无缝循环' : '布料';
    downloadBlob(blob, `${safeFilename()}-${label}-${output.width}x${output.height}.${format}`);
    toast(workspaceMode === 'crochet' ? '钩织试样图片已下载' : '布料图片已下载'); $('export-dialog').close();
  } catch (err) { toast(err.message); }
  finally { button.disabled = false; }
};
function downloadChart(format) {
  const project = currentProject(), base = safeFilename();
  const text = (content, type, suffix) => { downloadBlob(new Blob([content], { type }), `${base}${suffix}`); };
  if (workspaceMode === 'crochet') {
    if (format === 'chart-svg') text(crochetSvg(project, project.name), 'image/svg+xml', '-钩织图解.svg');
    else if (format === 'chart-text') text(crochetInstructions(project, project.name), 'text/plain;charset=utf-8', '-钩织说明.txt');
    else { toast(chartFormatNote(format)); return; }
    toast('钩织图解文件已下载'); $('export-dialog').close(); return;
  }
  if (format === 'wif') text(chartWif(project, project.name), 'text/plain;charset=utf-8', '.wif');
  else {
    const chart = buildChart(project, $('export-craft').value);
    if (format === 'oxs') text(chartOxs(chart, project.name), 'application/xml', `-${chart.craft.name}.oxs`);
    else if (format === 'chart-svg') text(chartSvg(chart, project.name), 'image/svg+xml', `-${chart.craft.name}图解.svg`);
    else text(chartInstructions(chart, project.name), 'text/plain;charset=utf-8', `-${chart.craft.name}说明.txt`);
  }
  toast('图解文件已下载'); $('export-dialog').close();
}
function showInfo(title, html) { $('info-title').textContent = title; $('info-content').innerHTML = html; $('info-dialog').showModal(); }
$('help').onclick = () => showInfo('快捷操作', '<p>悬停或聚焦控件查看技巧；触屏点 <kbd>?</kbd>。</p><p><kbd>Ctrl / ⌘ Z</kbd> 撤销<br><kbd>Ctrl / ⌘ Shift Z</kbd> 重做<br><kbd>Ctrl / ⌘ S</kbd> 保存项目</p><h3>文件边界</h3><p>项目与单元 JSON 可继续编辑。格子台 SVG 为矢量多边形；布料 SVG 内嵌位图。剪纸编辑器目前通过本地文件交换，尚未直连。工艺预览不代表真实织物尺寸。</p>');
$('about').onclick = () => showInfo('关于格物', `<p>一间在浏览器里工作的色织小工坊。织造和几何图形分开生成，项目和图片在本地处理，不上传布料设计。</p><h3>开源结构研究</h3><p>${OPEN_REFERENCES.map(source => `<a href="${source.url}" target="_blank" rel="noopener noreferrer">${source.name}</a>`).join('<br>')}</p><p>参考结构概念，源码与图像均未复制；本工坊独立实现条带展开、交织、几何着色及编辑界面。</p><h3>图鉴的数据边界</h3><p>通用结构模板与原有工坊配色不是历史原版。Clan 页区分 SRT 登记版本与历史文献版本，保留精确名称、编号、年代与来源。公开数值配方可直接载入：半 sett 按全根数 pivot 展开，完整 sett 按序重复；每条分别列出配方与配色出处，工坊显示色不当作来源色码。尚无可核实配方的条目仅供查阅；受限 Homecoming 不内置配方。</p><p>登记图片、协会照片均未复制；公开可查不等于自由授权。图鉴不会替任何来源授予生产、版权或商业使用许可。</p>`);
window.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey)) return;
  const editing = e.target.matches('input,textarea,select'), modal = !!document.querySelector('dialog[open]');
  if (e.key.toLowerCase() === 's') { e.preventDefault(); saveProject(); }
  if (!editing && !modal && e.key.toLowerCase() === 'z') { e.preventDefault(); history(e.shiftKey ? 'redo' : 'undo'); }
  if (!editing && !modal && e.key.toLowerCase() === 'y') { e.preventDefault(); history('redo'); }
});
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', e => { const r = dialog.getBoundingClientRect(); if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dialog.close(); });
  for (const closeBtn of dialog.querySelectorAll('form[method="dialog"] button')) closeBtn.addEventListener('click', e => { e.preventDefault(); dialog.close(); });
}
$('mode-weave').onclick = () => switchMode('weave');
if ($('show-library')) $('show-library').onclick = openLibrary;
document.body.dataset.mobileView = 'draft';
document.querySelectorAll('[data-mobile-view]').forEach(button => {
  button.setAttribute('aria-pressed', String(button.dataset.mobileView === 'draft'));
  button.onclick = () => {
    cancelGestures(); document.body.dataset.mobileView = button.dataset.mobileView;
    document.querySelectorAll('[data-mobile-view]').forEach(b => { b.classList.toggle('selected', b === button); b.setAttribute('aria-pressed', String(b === button)); });
    fitSettPaper(); scheduleDraw(false);
  };
});
matchMedia('(min-width:640px)').addEventListener('change', event => {
  if (event.matches && document.body.dataset.mobileView === 'controls') document.querySelector('[data-mobile-view="draft"]').click();
});
function openLibrary() { openAtlas(); }
$('quick-library').onclick = openLibrary;
$('randomize').addEventListener('click', () => $('library-dialog').close());
$('fullscreen').onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch { toast('当前预览不支持全屏，可在浏览器里打开'); } };
$('reset-preview').onclick = () => $('fit').click();
document.querySelectorAll('[data-design-view]').forEach(button => button.onclick = () => {
  const view = button.dataset.designView;
  if (view === designView || !DESIGN_VIEWS[previewKey()].includes(view)) return;
  // Interlace and palette render the same unit in the same framing, so only chart switches refit.
  const refit = view === 'chart' || designView === 'chart';
  cancelGestures(); designView = view; applyViewChrome(); syncPreviewChrome(); renderCraftRow();
  if (refit) resetDraft();
  if (designView !== 'chart') $('draft-footnote').textContent = footerNote();
  scheduleDraw(false);
});
document.querySelectorAll('[data-preview-mode]').forEach(button => button.onclick = () => {
  cancelGestures(); previewMode = button.dataset.previewMode;
  document.querySelectorAll('[data-preview-mode]').forEach(b => { b.classList.toggle('selected', b === button); b.setAttribute('aria-pressed', String(b === button)); });
  if (previewMode === 'avatar') preview3d().reset(workspaceMode === 'crochet');
  syncPreviewChrome();
  $('view-caption').textContent = previewCaption();
  scheduleDraw(false);
});
$('toggle-guides').onclick = () => { guides = !guides; $('toggle-guides').textContent = guides ? '隐藏辅助线' : '显示辅助线'; $('toggle-guides').setAttribute('aria-pressed', String(guides)); scheduleDraw(false); };
function draftPoint(event) {
  const rect = $('draft').getBoundingClientRect(), bounds = draftBounds;
  return localPoint((event.clientX - rect.left) * bounds.dpr, (event.clientY - rect.top) * bounds.dpr, bounds);
}
function draftDirection(event) {
  const { u, v } = draftPoint(event), { x, y, w, h } = draftBounds;
  if (u >= 0 && u < 1 && v >= 0 && v < 1) return axis;
  for (const direction of ['warp', 'weft']) {
    const vertical = direction === 'warp', across = vertical ? x + u * w : y + v * h, along = vertical ? y + v * h : x + u * w;
    const near = vertical ? y : x, far = near + (vertical ? h : w);
    if (along >= near && along < far) continue;
    const metrics = draftMetrics(direction), count = Number(vertical ? tile.dataset.warpThreads : tile.dataset.weftThreads);
    if (across >= metrics.start && across < metrics.start + metrics.unit * count) return direction;
  }
  return null;
}
function surfaceMetrics(surface, event, direction = axis) {
  const rect = surface.getBoundingClientRect(), ribbon = surface.id === 'stripe-preview', s = activeFabric();
  const total = threadCount(s.linked ? s.warp : s[direction], s.mirror);
  if (ribbon) return { coordinate: event.clientX - rect.left, start: 0, unit: rect.width / total, total, count: total };
  const vertical = direction === 'warp';
  const metrics = draftMetrics(direction), count = Number(vertical ? tile.dataset.warpThreads : tile.dataset.weftThreads);
  return { coordinate: vertical ? event.clientX - rect.left : event.clientY - rect.top, start: metrics.start / draftBounds.dpr, unit: metrics.unit / draftBounds.dpr, total, count };
}
function hitBoundary(surface, event) {
  if (designView === 'chart' || workspaceMode === 'crochet' || activeFabric().geometry || (surface.id === 'draft' && workspaceMode === 'patch')) return null;
  const direction = surface.id === 'draft' ? draftDirection(event) : axis;
  if (!direction) return null;
  const metrics = surfaceMetrics(surface, event, direction), thread = (metrics.coordinate - metrics.start) / metrics.unit;
  const tolerance = event.pointerType === 'touch' ? 14 : 7, candidates = [];
  for (let offset = 0; offset < metrics.count; offset += metrics.total) for (const segment of bandLayout(direction)) {
    if (segment.edge) candidates.push({ ...segment.edge, direction, distance: Math.abs(offset + segment.edge.thread - thread) * metrics.unit, unit: metrics.unit });
  }
  return candidates.sort((a, b) => a.distance - b.distance).find(edge => edge.distance <= tolerance) ?? null;
}
function selectDraft(event) {
  if (workspaceMode === 'crochet') return crochetStudio.pick(event);
  if (designView === 'chart') return false;
  const { u, v } = draftPoint(event), inside = u >= 0 && u < 1 && v >= 0 && v < 1;
  if (workspaceMode === 'patch') {
    if (!inside) return false;
    const fraction = patchState.axis === 'horizontal' ? u : v;
    const region = JSON.parse(tile.dataset.panelRegions).find(r => fraction >= r.start && fraction < r.start + r.size);
    selectPanel(region.index); return true;
  }
  if (state.geometry) {
    if (!inside) return false;
    selectedBand = geometricRole(state.geometry, u * (state.geometry.pitchX?state.geometry.columns*state.geometry.cell*state.geometry.pitchX:tile.width), v * tile.height);
  } else {
    const direction = draftDirection(event);
    if (!direction) return false;
    if (direction !== axis) switchAxis(direction);
    const { coordinate, start, unit, total } = surfaceMetrics($('draft'), event);
    const thread = modulo((coordinate - start) / unit, total);
    selectedBand = bandLayout().find(s => thread >= s.start && thread < s.start + s.width).index;
  }
  syncBands(); renderStructure(); scheduleDraw(false); return true;
}
function startBoundary(surface, event, edge) {
  if (edge.direction !== axis) switchAxis(edge.direction);
  selectedBand = edge.left; syncBands();
  const metrics = surfaceMetrics(surface, event, edge.direction);
  bandDrag = { surface, pointer: event.pointerId, edge, start: (metrics.coordinate - metrics.start) / metrics.unit, bands: clone(currentBands()), before: snapshot(), future: clone(future), changed: false };
  sliderGroup = null; surface.setPointerCapture(event.pointerId); surface.classList.add('resizing'); event.preventDefault(); scheduleDraw(false);
}
function moveBoundary(event) {
  const drag = bandDrag, { left, right, leftStep, rightStep, coefficient } = drag.edge;
  const min = Math.max(Math.ceil((1 - drag.bands[left].width) / leftStep), Math.ceil((drag.bands[right].width - 256) / rightStep));
  const max = Math.min(Math.floor((256 - drag.bands[left].width) / leftStep), Math.floor((drag.bands[right].width - 1) / rightStep));
  const metrics = surfaceMetrics(drag.surface, event, drag.edge.direction), thread = (metrics.coordinate - metrics.start) / metrics.unit;
  const delta = Math.max(min, Math.min(max, Math.round((thread - drag.start) / coefficient)));
  const width = drag.bands[left].width + delta * leftStep, other = drag.bands[right].width - delta * rightStep;
  if (currentBands()[left].width === width && currentBands()[right].width === other) return;
  editBands(b => { b[left].width = width; b[right].width = other; }, { bands: false, group: 'boundary-drag' }); drag.changed = true;
}
function finishBoundary(cancel = false) {
  const drag = bandDrag; if (!drag) return;
  bandDrag = null; sliderGroup = null; drag.surface.classList.remove('resizing');
  if (drag.surface.hasPointerCapture(drag.pointer)) drag.surface.releasePointerCapture(drag.pointer);
  if (cancel && drag.changed) {
    state = drag.before.state; patchState = drag.before.patchState; workspaceMode = drag.before.workspaceMode; selectedPanel = drag.before.selectedPanel;
    past.pop(); future.splice(0, future.length, ...drag.future); persist(); render();
  }
}
function sampleColor(canvas, event) {
  if (!sampling) return false;
  const rect = canvas.getBoundingClientRect(), x = Math.min(canvas.width - 1, Math.max(0, Math.floor((event.clientX - rect.left) / rect.width * canvas.width))), y = Math.min(canvas.height - 1, Math.max(0, Math.floor((event.clientY - rect.top) / rect.height * canvas.height)));
  const pixel = canvas.getContext('2d').getImageData(x, y, 1, 1).data;
  if (!pixel[3]) { toast('请点击有颜色的布料区域'); return true; }
  sampling = false; document.body.classList.remove('sampling');
  const hex = `#${[...pixel].slice(0, 3).map(channel => channel.toString(16).padStart(2, '0')).join('')}`;
  if (workspaceMode === 'crochet') crochetStudio.setYarn(hex); else editBands(b => { b[selectedBand].color = hex; });
  colorPicker.open($('selected-color')); event.preventDefault(); return true;
}
$('fabric').addEventListener('pointerdown', event => { if (sampleColor(fabric, event)) event.stopPropagation(); });
$('draft').onpointerdown = event => {
  if (event.isPrimary === false || (event.button !== 0 && event.button !== 1)) return;
  if (sampleColor($('draft'), event)) return;
  const edge = event.button === 0 && !event.altKey ? hitBoundary($('draft'), event) : null;
  if (edge) { startBoundary($('draft'), event, edge); return; }
  const orbit = workspaceMode === 'crochet' && crochetStudio.is3d;
  if (orbit) crochet3d.beginOrbit();
  if (!orbit && event.button === 0 && !event.altKey) selectDraft(event);
  draftDrag = { pointer: event.pointerId, orbit, moved: false, x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY, pan: { ...draftPan } };
  $('draft').setPointerCapture(event.pointerId); $('draft').classList.add('panning'); event.preventDefault();
};
$('draft').onpointermove = event => {
  if (bandDrag?.surface === $('draft')) { if (event.pointerId === bandDrag.pointer) moveBoundary(event); return; }
  if (draftDrag) {
    if (event.pointerId !== draftDrag.pointer) return;
    if (draftDrag.orbit) {
      if (Math.hypot(event.clientX - draftDrag.x, event.clientY - draftDrag.y) > 3) draftDrag.moved = true;
      if (draftDrag.moved) crochet3d.orbit(event.clientX - draftDrag.lastX, event.clientY - draftDrag.lastY);
      draftDrag.lastX = event.clientX; draftDrag.lastY = event.clientY;
    } else draftPan = { x: draftDrag.pan.x + event.clientX - draftDrag.x, y: draftDrag.pan.y + event.clientY - draftDrag.y };
    scheduleDraw(false); return;
  }
  hoveredEdge = hitBoundary($('draft'), event); $('draft').style.cursor = hoveredEdge ? hoveredEdge.direction === 'warp' ? 'col-resize' : 'row-resize' : 'grab'; scheduleDraw(false);
};
function finishDraft(event) {
  if (event.pointerId != null && event.pointerId !== (draftDrag?.pointer ?? bandDrag?.pointer)) return;
  if (bandDrag?.surface === $('draft')) finishBoundary(event.type !== 'pointerup');
  if (draftDrag && !['pointerup', 'pinch'].includes(event.type)) draftPan = draftDrag.pan;
  if (draftDrag?.orbit && !draftDrag.moved && event.type === 'pointerup') selectDraft(event);
  if (draftDrag?.orbit) crochet3d.endOrbit(event.type !== 'pointerup');
  const pointer = draftDrag?.pointer;
  draftDrag = null; $('draft').classList.remove('panning');
  if (pointer != null && $('draft').hasPointerCapture(pointer)) $('draft').releasePointerCapture(pointer);
  scheduleDraw(false);
}
$('draft').onpointerup = finishDraft; $('draft').onpointercancel = finishDraft; $('draft').onlostpointercapture = finishDraft;
$('draft').onclick = event => { if (event.detail === 0 && !sampling) selectDraft(event); };
$('draft').ondblclick = event => { if (selectDraft(event)) colorPicker.open($('selected-color')); };
$('draft').addEventListener('wheel', event => {
  if (event.ctrlKey || bandDrag) return;
  event.preventDefault(); const rect = $('draft').getBoundingClientRect(), old = draftZoom;
  draftZoom = Math.max(.3, Math.min(8, old * (event.deltaY > 0 ? .92 : 1.08)));
  const x = event.clientX - rect.left - rect.width / 2, y = event.clientY - rect.top - rect.height / 2;
  draftPan = { x: x + (draftPan.x - x) * draftZoom / old, y: y + (draftPan.y - y) * draftZoom / old }; scheduleDraw(false);
}, { passive: false });
$('draft-fit').onclick = () => { resetDraft(); scheduleDraw(false); };
function bindPinch(surface, getZoom, applyZoom, cancelSingle) {
  const points = new Map(); let pinch = null, consuming = false;
  const rebase = () => {
    const ids = [...points.keys()].slice(0, 2);
    if (ids.length < 2) { pinch = null; return; }
    const [a, b] = ids.map(id => points.get(id));
    pinch = { ids, distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), zoom: getZoom() };
  };
  surface.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch') return;
    points.set(event.pointerId, { x: event.clientX, y: event.clientY }); surface.setPointerCapture(event.pointerId);
    if (points.size >= 2) {
      if (!consuming) {
        consuming = true; cancelSingle();
        for (const pointer of points.keys()) surface.setPointerCapture(pointer);
      }
      if (!pinch) rebase();
      event.preventDefault(); event.stopImmediatePropagation();
    }
  }, true);
  surface.addEventListener('pointermove', event => {
    if (!points.has(event.pointerId)) return;
    points.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (!consuming) return;
    event.preventDefault(); event.stopImmediatePropagation();
    if (!pinch) return;
    const [a, b] = pinch.ids.map(id => points.get(id));
    applyZoom(pinch.zoom * Math.hypot(a.x - b.x, a.y - b.y) / pinch.distance, (a.x + b.x) / 2, (a.y + b.y) / 2);
  }, true);
  const release = event => {
    if (!points.has(event.pointerId)) return;
    points.delete(event.pointerId);
    if (consuming) { event.preventDefault(); event.stopImmediatePropagation(); }
    if (pinch?.ids.includes(event.pointerId)) rebase();
    if (!points.size) { pinch = null; consuming = false; }
  };
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) surface.addEventListener(name, release, true);
  return () => {
    const pointers = [...points.keys()]; points.clear(); pinch = null; consuming = false;
    for (const pointer of pointers) if (surface.hasPointerCapture(pointer)) surface.releasePointerCapture(pointer);
  };
}
const stopPinch = [
  bindPinch($('stage'), () => zoom, (value, clientX, clientY) => {
    const old = zoom; setZoom(value);
    if (previewMode === 'flat' && workspaceMode !== 'crochet') {
      const box = fabric.getBoundingClientRect(), x = clientX - box.left, y = clientY - box.top;
      pan = { x: x + (pan.x - x) * zoom / old, y: y + (pan.y - y) * zoom / old };
    }
  }, () => endDrag({ type: 'pinch' })),
  bindPinch($('draft'), () => draftZoom, (value, clientX, clientY) => {
    const old = draftZoom, box = $('draft').getBoundingClientRect(); draftZoom = Math.max(.3, Math.min(8, value));
    const x = clientX - box.left - box.width / 2, y = clientY - box.top - box.height / 2;
    draftPan = { x: x + (draftPan.x - x) * draftZoom / old, y: y + (draftPan.y - y) * draftZoom / old }; scheduleDraw(false);
  }, () => finishDraft({ type: 'pinch' })),
];
function cancelGestures() {
  finishListSort(true); finishBoundary(true);
  endDrag({ type: 'pointercancel' }); finishDraft({ type: 'pointercancel' });
  for (const stop of stopPinch) stop();
  fabric3d.endOrbit(true); crochet3d.endOrbit(true);
}
window.addEventListener('blur', cancelGestures);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { cancelGestures(); cancelAnimationFrame(frame); }
  else scheduleDraw(false);
});
$('stripe-preview').onpointerdown = event => {
  if (event.isPrimary === false || event.button !== 0 || activeFabric().geometry) return;
  const edge = hitBoundary($('stripe-preview'), event);
  if (edge) startBoundary($('stripe-preview'), event, edge);
  else { const m = surfaceMetrics($('stripe-preview'), event), thread = Math.min(m.total - .001, m.coordinate / m.unit); selectedBand = bandLayout().find(s => thread >= s.start && thread < s.start + s.width).index; syncBands(); scheduleDraw(false); }
};
$('stripe-preview').onpointermove = event => { if (bandDrag?.surface === $('stripe-preview')) moveBoundary(event); else $('stripe-preview').style.cursor = hitBoundary($('stripe-preview'), event) ? 'col-resize' : 'pointer'; };
$('stripe-preview').onpointerup = () => finishBoundary(); $('stripe-preview').onpointercancel = () => finishBoundary(true); $('stripe-preview').onlostpointercapture = () => finishBoundary();
window.addEventListener('keydown', event => { if (event.key === 'Escape') { cancelGestures(); sampling = false; document.body.classList.remove('sampling'); } }, true);
$('draft').onkeydown = e => { if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); const delta = ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1; if (workspaceMode === 'crochet') { crochetStudio.step(delta); return; } if (workspaceMode === 'patch') { selectPanel((selectedPanel + delta + patchState.panels.length) % patchState.panels.length); return; } selectedBand = (selectedBand + delta + currentBands().length) % currentBands().length; renderBands(); scheduleDraw(false); };
new ResizeObserver(() => scheduleDraw(false)).observe($('draft'));
let wheelTimer;
document.addEventListener('wheel', event => {
  if (event.ctrlKey || !event.deltaY || bandDrag) return;
  let input = event.target.closest('input[type="number"],input[type="range"]');
  if (!input && event.target.closest('output')) input = $(event.target.closest('label')?.htmlFor);
  if (!input || input.disabled || !input.getClientRects().length) return;
  event.preventDefault();
  const step = (Number(input.step) || 1) * (event.shiftKey ? 10 : 1), min = input.min === '' ? -Infinity : Number(input.min), max = input.max === '' ? Infinity : Number(input.max);
  const value = Number(input.value); if (!Number.isFinite(value)) return;
  const next = Math.max(min, Math.min(max, value + (event.deltaY < 0 ? step : -step)));
  if (value === next) return;
  const group = input.id || `wheel-${workspaceMode}-${selectedPanel}-${axis}-${input.closest('.band')?.dataset.index}`;
  input.value = String(next); input.dataset.wheelGroup = group;
  wheelDispatch = true;
  try { input.dispatchEvent(new Event(input.type === 'range' ? 'input' : 'change', { bubbles: true })); }
  finally { wheelDispatch = false; delete input.dataset.wheelGroup; }
  clearTimeout(wheelTimer); const activeGroup = sliderGroup;
  wheelTimer = setTimeout(() => { if (sliderGroup === activeGroup) sliderGroup = null; }, 400);
}, { passive: false });
const openBlock = createBlockEditor({
  getProject: activeFabric,
  applyProject: project => {
    colorPicker.close(); selectedBand = 0; axis = 'warp'; sliderGroup = null; resetDraft();
    if (workspaceMode === 'patch') mutatePatch(s => { s.panels[selectedPanel].fabric = project; s.panels[selectedPanel].type = 'fabric'; s.panels[selectedPanel].name = project.name.slice(0, 40); });
    else { remember(); state = project; zoom = 1; pan = { x: 0, y: 0 }; persist(); render(); }
    toast('格子单元已应用');
  },
  download: downloadBlob,
  notify: toast,
});
$('open-block').onclick = () => { $('block-apply').textContent = workspaceMode === 'patch' ? '应用为当前裁片' : '应用为纹样'; openBlock(); };
setupTooltips();
updatePreviewMaterial();
render(); persist();
