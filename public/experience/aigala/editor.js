import { nameDrawing } from '../drawing-name.js';
import { structureView, placeNode, bindStructureDrag } from './structure.js';
import { illustrateChoices } from './samples.js';
import { bandDrawing, bindBandDrag, moveBand } from './bands.js';
import { bindDock, dockControls } from './dock.js';
import {
  AIGALA_PRESETS,
  CUT_YARN_SAMPLES,
  setPompomStyle,
  BEAD_MATERIALS,
  BEAD_SHAPES,
  DEANG_YARN_PALETTE,
  POMPOM_ARRANGEMENTS,
  POMPOM_STYLES,
  TAIL_NODE_TYPES,
  YARN_SAMPLES,
  computeAigalaLayout,
  defaultAigala,
  eyeWindingPlan,
  hangingCord,
  minCordBead,
  exportAigalaSvg,
  makeAigalaPreset,
  parseAigala,
  randomDesign,
  pompomColorAt,
  pompomBackColorAt,
} from './model.js';
import { exportAigalaGLB } from './mesh.js';
import { ensureRunYuanFont, mountAigalaPreview, openAigalaArDialog } from './preview.js';
import { parsePalette } from '../skirt-model.js';

const escape = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const RAIL_ICONS = {
  nodes: '<svg class="xp-tool-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="9" cy="18" r="2"/></svg>',
  presets: '<svg class="xp-tool-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><path d="M16.75 13.5L20 16.75 16.75 20 13.5 16.75z"/></svg>',
  eye: '<svg class="xp-tool-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18"/><path d="M12 5.2L18.8 12 12 18.8 5.2 12z"/><path d="M12 9.2L14.8 12 12 14.8 9.2 12z"/></svg>',
  pompoms: '<svg class="xp-tool-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5.5"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2.2 2.2M15.8 15.8L18 18M18 6l-2.2 2.2M8.2 15.8L6 18"/></svg>',
  tails: '<svg class="xp-tool-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5.5" r="2.2"/><path d="M12 7.7v3M12 10.7c-2.6 1.2-4 2.8-4 4.8M12 10.7c2.6 1.2 4 2.8 4 4.8"/><circle cx="8" cy="17.5" r="2"/><circle cx="16" cy="17.5" r="2"/></svg>',
  physics: '<svg class="xp-tool-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v5"/><circle cx="12" cy="11.5" r="2.5"/><path d="M5 13.5c0 3 3.1 5.2 7 5.2s7-2.2 7-5.2"/><path d="M17.2 11.2L19.5 13.5l-2.8 1.4"/></svg>',
  undo: '<svg class="xp-tool-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
  redo: '<svg class="xp-tool-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg>',
  ar: '<svg class="xp-tool-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><circle cx="12" cy="12" r="3.2"/></svg>',
  dice: '<svg class="xp-tool-icon" viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(-14 12 12)"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path stroke-width="2.8" stroke-linecap="round" d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/></g></svg>',
  reset: '<svg class="xp-tool-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 10.5a7.5 7.5 0 1 1 1.6 6.2"/><path d="M4.5 5v5.5H10"/></svg>',
  download: '<svg class="xp-tool-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>',
};

const TAB_META = [
  ['tails', '节点结构', '结构'],
  ['presets', '预设图谱', '预设'],
  ['eye', '同心绕线', '绕线'],
  ['pompoms', '角点绒球', '绒球'],
  ['physics', '角速度物理', '物理'],
];

function downloadBlob(filename, payload, type) {
  const blob = new Blob([payload], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function paletteDots(targetAttr, activeColor, extra = '') {
  return `<div class="ag-swatches">${DEANG_YARN_PALETTE.map(p =>
    `<button type="button" class="ag-swatch" ${targetAttr} data-hex="${p.color}" title="${escape(p.name)}" aria-label="${escape(p.name)}" aria-pressed="${String(activeColor?.toLowerCase() === p.color)}" ${extra}></button>`
  ).join('')}</div>`;
}

function slider(path, label, min, max, step, val, unit = '') {
  return `<label class="ag-slider"><span>${label}</span><input type="range" data-ag="${path}" min="${min}" max="${max}" step="${step}" value="${val}"><output data-ag-out="${path}">${val}${unit}</output></label>`;
}

const pileSamples = {
  '短密绒': { pileLength: .85, density: .94, mottling: .38, fluff: .43 },
  '细平绒': { pileLength: .35, density: .82, mottling: .13, fluff: .17 },
  '蓬松长绒': { pileLength: 2, density: .74, mottling: .56, fluff: .77 },
};

function matchesCut(pom, sample) {
  return Object.entries(sample).every(([key, value]) => pom[key] === value);
}

function pileControls(prefix, p) {
  if (p.style === 'yarn') {
    return [
      `<div class="ag-radio-row"><span>捆剪</span><div>${Object.entries(CUT_YARN_SAMPLES).map(([name, values]) =>
        `<button type="button" data-ag-pile="${prefix}" data-val="${name}" aria-pressed="${matchesCut(p, values)}">${name}</button>`
      ).join('')}</div></div>`,
      slider(prefix + '.yarnThickness', '毛线直径', .1, 5.5, .1, +(p.yarnThickness * 10).toFixed(1), ' mm'),
      slider(prefix + '.density', '捆剪密度', .01, 1, .01, p.density),
      slider(prefix + '.fluff', '蓬松度', 0, 1, .01, p.fluff),
    ].join('');
  }
  const fluff = slider(prefix + '.fluff', '蓬松度', .15, .85, .01, p.fluff);
  if (p.style !== 'flocked') return fluff;
  return [
    fluff,
    `<div class="ag-radio-row"><span>绒面</span><div>${Object.keys(pileSamples).map(name =>
      `<button type="button" data-ag-pile="${prefix}" data-val="${name}">${name}</button>`
    ).join('')}</div></div>`,
    slider(prefix + '.pileLength', '绒毛长度', .15, 2.5, .05, p.pileLength, ' mm'),
    slider(prefix + '.density', '植绒密度', .1, 1, .01, p.density),
    slider(prefix + '.mottling', '毛色深浅差', 0, 1, .01, p.mottling),
  ].join('');
}

function beadChoices(bead, top = false) {
  return [['shape', '珠形', BEAD_SHAPES], ['material', '材质', BEAD_MATERIALS]].map(([key, label, choices]) => {
    const field = top ? (key === 'shape' ? 'beadShape' : 'beadMaterial') : key;
    return `<div class="ag-radio-row"><span>${label}</span><div>${Object.entries(choices).map(([k, spec]) =>
      `<button type="button" data-ag-${top ? 'cord' : 'node'}-field="${field}" data-val="${k}" aria-pressed="${bead[field] === k}">${spec.label ?? spec}</button>`
    ).join('')}</div></div>`;
  }).join('');
}

export function mountAigala({ root, frame, shelf, drawing, preset, signal, notice }) {
  ensureRunYuanFont();

  let design = defaultAigala();
  let name = AIGALA_PRESETS[0].name;
  let savedId = null;

  if (!drawing && preset === 'entry') {
    try {
      design = parseAigala(JSON.parse(sessionStorage.getItem('ww.aigala.entry')));
      name = AIGALA_PRESETS.find(p => p.id === design.presetId)?.name || '艾格拉';
    } catch { notice('未找到条目中的试调图纸，已打开默认图谱。', true); }
  }
  if (drawing) {
    try {
      const entry = shelf.list().find(r => r.id === drawing);
      if (!entry) throw new Error('抽屉中找不到这份挂件图纸。');
      design = parseAigala(entry.payload);
      name = entry.name;
      savedId = entry.id;
    } catch (error) {
      frame('<p class="ag-error-back"><a href="#/experience/aigala">新建德昂族爱情之眼挂件</a></p>');
      notice(error.message, true);
      return;
    }
  }

  let tab = 'tails';
  let cordSelected = false;
  let toolsOpen = false;
  let moveBranch = true;
  let selectedCorner = 0;
  let selectedBand = 0;
  let viewMode = '3d'; // '3d' | 'svg'
  let backdrop = 'studio';
  let spinMode = 'manual';
  let spinDeg = 120;
  let selectedBranch = 0;
  let selectedNode = 0;
  const past = [];
  const future = [];
  let preview = null;
  let liveTyping = false;

  const initialLayout = computeAigalaLayout(design);

  frame(`<div class="ag-studio" data-backdrop="${backdrop}" data-view="${viewMode}" data-tab="${tab}">
    <div class="ag-stage-3d" data-ag-stage></div>
    <div class="ag-frame"><div class="ag-stage-svg" data-ag-svg hidden></div></div>

    <div class="ag-caption">
      <div class="ag-subline" data-ag-telemetry>
        <span data-ag-summary>${initialLayout.nodeCount} 节点 · ${initialLayout.totalHeightCm} cm</span>
        <span>悬轴 ω <strong data-tel="omega">0°/s</strong></span>
        <span>挂绳扭转 <strong data-tel="lag">0°</strong></span>
        <span>流苏 <strong data-tel="flare">0%</strong></span>
      </div>
    </div>

    ${dockControls}
    <div class="ag-dock" id="ag-toolbar" role="toolbar" aria-label="视角与角速度物理控制">
      <div class="ag-seg" role="group" aria-label="视图模式">
        <button type="button" data-ag-view="3d" aria-pressed="true">立体</button>
        <button type="button" data-ag-view="svg" aria-pressed="false">节点图</button>
      </div>
      <span class="ag-dock-sep" aria-hidden="true"></span>
      <div class="ag-seg" role="group" aria-label="背景">
        <button type="button" data-ag-bg="studio" aria-pressed="true">影棚</button>
        <button type="button" data-ag-bg="paper" aria-pressed="false">宣纸</button>
        <button type="button" aria-controls="ag-environment" aria-expanded="false">环境</button>
      </div>
      <span class="ag-dock-sep" aria-hidden="true"></span>
      <div class="ag-spin-bar">
        <button type="button" data-ag-spin-toggle aria-pressed="false">恒速</button>
        <label class="ag-spin-slider" title="调节悬轴角速度">
          <span>ω</span>
          <input type="range" data-ag-omega min="-360" max="360" step="10" value="${spinDeg}">
          <output data-ag-omega-out>${spinDeg}°/s</output>
        </label>
      </div>
      <span class="ag-dock-sep" aria-hidden="true"></span>
      <div class="ag-impulse-bar">
        <button type="button" data-ag-action="flick" title="轻拨主菱与流苏">轻拨</button>
        <button type="button" data-ag-action="twist" title="拧转挂绳并观察自动散开回正">拧绳</button>
        <button type="button" data-ag-action="stop" title="停止并归位">静止</button>
        <button type="button" class="ag-dock-icon" data-ag-action="reset-view" aria-label="复位视角" title="复位视角">${RAIL_ICONS.reset}</button>
      </div>
      <span class="ag-dock-sep" aria-hidden="true"></span>
      <button type="button" class="ag-dock-ar" data-ag-action="ar" title="开启摄像头体验项链佩戴或手捏拎起">AR 试戴</button>
    </div>

    <aside class="ag-plan" aria-label="结构图纸"></aside>
    <aside class="ag-drawer" id="ag-node-menu" aria-label="参数化节点面板" inert>
      <nav class="ag-tabs" aria-label="节点分类">
        ${TAB_META.map(([id, label, shortLabel]) => `
          <button type="button" data-ag-tab="${id}" aria-label="${label}" title="${label}" aria-pressed="false">${RAIL_ICONS[id]}<span>${shortLabel}</span></button>
        `).join('')}
      </nav>
      <div class="ag-panel-scroll" data-ag-body></div>
      <footer class="ag-save-tools">
        <button type="button" class="ag-primary" data-ag-action="save" data-ag-save-main>存入抽屉</button>
        <details class="ag-export-menu ag-random-menu" name="ag-menu">
          <summary aria-label="随机生成" title="随机生成">${RAIL_ICONS.dice}</summary>
          <div class="ag-export-popover">
            <button type="button" data-ag-action="randomize">随机配色</button>
            <button type="button" data-ag-action="random-structure">随机结构</button>
            <button type="button" data-ag-action="random-both">随机组合</button>
          </div>
        </details>
        <details class="ag-export-menu" name="ag-menu">
          <summary aria-label="下载" title="下载">${RAIL_ICONS.download}</summary>
          <div class="ag-export-popover">
            <button type="button" data-ag-action="export-glb">导出三维模型 .glb</button>
            <button type="button" data-ag-action="export-json">导出节点配方 .json</button>
            <button type="button" data-ag-action="export-svg">导出矢量节点图 .svg</button>

          </div>
        </details>
      </footer>
    </aside>
  </div>`);

  const studioEl = root.querySelector('.ag-studio');
  const hud = root.querySelector('.xp-hud');
  hud.querySelector('.xp-hud-caption').insertAdjacentHTML('afterend', `
    <nav class="ag-history" aria-label="编辑历史">
      <button type="button" data-ag-action="undo" title="撤销" aria-label="撤销" disabled>${RAIL_ICONS.undo}</button>
      <button type="button" data-ag-action="redo" title="重做" aria-label="重做" disabled>${RAIL_ICONS.redo}</button>
    </nav>
    <button type="button" class="ag-nodes" aria-label="节点" title="节点" data-ag-action="nodes" aria-expanded="false" aria-controls="ag-node-menu">${RAIL_ICONS.nodes}<span>节点</span></button>`);
  const nodesButton = hud.querySelector('.ag-nodes');
  const drawer = studioEl.querySelector('.ag-drawer');
  const stageEl = root.querySelector('[data-ag-stage]');
  const svgEl = root.querySelector('[data-ag-svg]');
  const bodyEl = root.querySelector('[data-ag-body]');
  const plan = root.querySelector('.ag-plan');
  const summaryEl = root.querySelector('[data-ag-summary]');
  const undoBtn = root.querySelector('[data-ag-action="undo"]');
  const redoBtn = root.querySelector('[data-ag-action="redo"]');
  const saveMainBtn = root.querySelector('[data-ag-save-main]');
  const menus = [...drawer.querySelectorAll('details.ag-export-menu')];

  function syncTelemetry(tel) {
    const o = root.querySelector('[data-tel="omega"]');
    const l = root.querySelector('[data-tel="lag"]');
    const f = root.querySelector('[data-tel="flare"]');
    if (o) o.textContent = `${tel.omegaDeg}°/s`;
    if (l) {
      const turns = Math.abs(tel.cordTurns || 0);
      l.textContent = turns >= 0.9 ? `${tel.twistLagDeg}° (${turns.toFixed(1)} 圈)` : `${tel.twistLagDeg}°`;
    }
    if (f) f.textContent = `${tel.maxFlare}%`;
  }

  preview = mountAigalaPreview(stageEl, design, {
    frame: studioEl.querySelector('.ag-frame'),
    backdrop,
    spinMode,
    spinDegPerSec: spinDeg,
    onTelemetry: syncTelemetry,
  });
  const selectBackdrop = bindDock(studioEl, preview, signal);

  function commit(nextDesign, { record = true, refit = false, rebuildPanel = true } = {}) {
    if (record) {
      past.push(structuredClone(design));
      if (past.length > 40) past.shift();
      future.length = 0;
    }
    design = parseAigala(nextDesign);
    preview?.updateDesign(design, { refit });
    if (viewMode === 'svg') renderSvgStage();
    if (rebuildPanel) renderPanel();
    else renderPlan();
    syncToolbar();
    notice('');
  }

  function switchDesign(next, refit) {
    commit(next, {refit});
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (viewMode === '3d') {
      preview?.flick({torque: 2.6, swingX: .22, swingZ: .94});
    } else {
      svgEl.querySelector('svg')?.animate(
        [0, -3, 2, -1, .4, 0].map(angle => ({transform: `rotate(${angle}deg)`, transformOrigin: '50% 0'})),
        {duration: 620, easing: 'ease-out'}
      );
    }
  }

  function renderSvgStage() {
    svgEl.innerHTML = exportAigalaSvg(design);
  }

  function syncToolbar() {
    const layout = computeAigalaLayout(design);
    const windingCount = bodyEl.querySelector('[data-ag-winding-count]');
    if (windingCount) {
      const { turns, bandTurns } = eyeWindingPlan(design.eye);
      windingCount.textContent = design.eye.doubleSided ? `每面 ${turns} 匝` : `正面 ${turns} 匝`;
      const diagram = bodyEl.querySelector('[data-ag-bands]');
      diagram.innerHTML = bandDrawing(design.eye,selectedBand,{turns,bandTurns});
      bodyEl.querySelector('[data-ag-band-width]').textContent = bandTurns[selectedBand] + ' 匝';
      for (const b of bodyEl.querySelectorAll('button[data-ag-band]')) {
        b.style.backgroundColor = design.eye.rings[+b.dataset.agBand].color;
      }
    }
    const count = bodyEl.querySelector('[data-ag="cord.beadCount"]');
    if (count) {
      const c = design.cord;
      const size = bodyEl.querySelector('[data-ag="cord.beadSize"]');
      count.max = layout.suspension.capacity;
      count.value = layout.suspension.beads.length;
      size.min = minCordBead(c.thickness, c.beadShape);
      size.value = c.beadSize;
      bodyEl.querySelector('[data-ag-out="cord.beadCount"]').textContent = count.value + ' 颗';
      bodyEl.querySelector('[data-ag-out="cord.beadSize"]').textContent = size.value + ' cm';
    }
    if (summaryEl) summaryEl.textContent = `${layout.nodeCount} 节点 · ${layout.totalHeightCm} cm`;

    studioEl.classList.toggle('tools-open', toolsOpen);
    nodesButton.setAttribute('aria-expanded', String(toolsOpen));
    drawer.inert = !toolsOpen;
    studioEl.dataset.backdrop = backdrop;
    studioEl.dataset.view = viewMode;
    studioEl.dataset.tab = tab;

    undoBtn.disabled = past.length === 0;
    redoBtn.disabled = future.length === 0;
    const saveText = savedId ? '保存修改' : '存入抽屉';
    if (saveMainBtn) saveMainBtn.textContent = saveText;
    root.querySelectorAll('[data-ag-tab]').forEach(b => {
      b.setAttribute('aria-pressed', String(toolsOpen && b.dataset.agTab === tab));
    });
    root.querySelectorAll('[data-ag-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.agView === viewMode)));
    root.querySelectorAll('[data-ag-bg]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.agBg === backdrop)));
    stageEl.hidden = viewMode !== '3d';
    svgEl.hidden = viewMode !== 'svg';
    const spinBtn = root.querySelector('[data-ag-spin-toggle]');
    if (spinBtn) spinBtn.setAttribute('aria-pressed', String(spinMode === 'spin'));
    const omegaInput = root.querySelector('[data-ag-omega]');
    const omegaOut = root.querySelector('[data-ag-omega-out]');
    if (omegaInput) omegaInput.value = String(spinDeg);
    if (omegaOut) omegaOut.textContent = `${spinDeg}°/s`;
  }

  function clampSelection() {
    const branches = design.tails.branches;
    if (!branches.length) {
      selectedBranch = 0;
      selectedNode = 0;
      return;
    }
    selectedBranch = Math.max(0, Math.min(selectedBranch, branches.length - 1));
    const nodes = branches[selectedBranch].nodes;
    selectedNode = Math.max(0, Math.min(selectedNode, nodes.length - 1));
  }

  function shelfPalettes() {
    try {
      return shelf.list().filter(r => r.kind === 'palette');
    } catch {
      return [];
    }
  }

  function paintSwatches() {
    bodyEl.querySelectorAll('.ag-swatch[data-hex]').forEach(btn => {
      btn.style.backgroundColor = btn.dataset.hex;
    });
  }

  function renderPlan() {
    plan.innerHTML = structureView(design, selectedBranch, selectedNode,
      cordSelected || !design.tails.branches.length, tab, selectedCorner);
  }

  function renderPanel() {
    clampSelection();
    renderPlan();
    renderPanelContent();
    paintSwatches();
    illustrateChoices(bodyEl, newTailNode, design.eye);
    for (const key of bodyEl.querySelectorAll('button[data-ag-band]')) key.style.backgroundColor = design.eye.rings[+key.dataset.agBand].color;
  }

  function reorderBand(from,to) {
    const draft = cloneForMutate();
    if (!draft.eye.rings[to] || !draft.eye.rings[from]) return;
    draft.eye.rings = moveBand(draft.eye.rings,from,to);
    selectedBand = to;
    commit(draft);
  }
  bindBandDrag(bodyEl,signal,()=>design.eye,reorderBand);

  function renderPanelContent() {
    if (tab === 'presets') {
      bodyEl.innerHTML = `
        <div class="ag-section">
          <div class="ag-preset-grid">
            ${AIGALA_PRESETS.map(p => `
              <button type="button" class="ag-preset-card" data-ag-preset="${p.id}" aria-pressed="${String(design.presetId === p.id)}">
                <span class="ag-preset-thumb">${exportAigalaSvg(p.design)}</span>
                <strong>${escape(p.name)}</strong>

              </button>
            `).join('')}
          </div>
        </div>
        <div class="ag-section">
          <button type="button" class="ag-random-wide" data-ag-action="randomize">随机配色</button>
        </div>`;
      return;
    }

    if (tab === 'eye') {
      const e = design.eye;
      const savedPalettes = shelfPalettes();
      const { turns, bandTurns } = eyeWindingPlan(e);
      selectedBand = Math.min(selectedBand, e.rings.length - 1);
      const r = e.rings[selectedBand];
      bodyEl.innerHTML = `
        <div class="ag-section">
          <div class="ag-row-head">
            <h3>色带</h3>
            <div>
              <button type="button" data-ag-ring-op="reverse">反转</button>
              <button type="button" data-ag-ring-op="add" ${e.rings.length >= 10 ? 'disabled' : ''}>+ 加一圈</button>
            </div>
          </div>
          <div class="ag-bands">
            <svg viewBox="-51 -51 102 102" data-ag-bands aria-hidden="true">${bandDrawing(e,selectedBand,{turns,bandTurns})}</svg>
            <div>
              <div class="ag-band-tools">
                <input type="color" data-ag-ring-color="${selectedBand}" value="${r.color}" aria-label="色带颜色">
                <button type="button" data-ag-shift="-1" ${!selectedBand?'disabled':''}>内移</button>
                <button type="button" data-ag-shift="1" ${selectedBand===e.rings.length-1?'disabled':''}>外移</button>
                <button type="button" data-ag-ring-del="${selectedBand}" ${e.rings.length<=2?'disabled':''}>删除</button>
              </div>
              <label class="ag-slider"><span>宽度</span>
                <input type="range" data-ag-ring-turns="${selectedBand}" min="1" max="8" step="1" value="${r.turns}">
                <output data-ag-band-width>${bandTurns[selectedBand]} 匝</output>
              </label>
              ${paletteDots(`data-ag-ring-pick="${selectedBand}"`, r.color)}
            </div>
          </div>
          <div class="ag-band-keys">${e.rings.map((band,i)=>`<button type="button" data-ag-band="${i}" aria-label="色带 ${i+1}" aria-pressed="${i===selectedBand}"></button>`).join('')}</div>
          ${savedPalettes.length ? `
            <div class="ag-shelf-palettes">
              <span>套用抽屉色卡：</span>
              <select data-ag-apply-palette>
                <option value="">选择色卡…</option>
                ${savedPalettes.map(p => `<option value="${escape(p.id)}">${escape(p.name)}</option>`).join('')}
              </select>
            </div>` : ''}
        </div>
        <div class="ag-section">
          <div class="ag-row-head">
            <span data-ag-winding-count>${e.doubleSided ? '每面' : '正面'} ${turns} 匝</span>
            <button type="button" data-ag-flip>翻面查看</button>
          </div>
          <div class="ag-radio-row">
            <div>
              <button type="button" data-ag-sided="single" aria-pressed="${!e.doubleSided}">单面露骨架</button>
              <button type="button" data-ag-sided="double" aria-pressed="${e.doubleSided}">双面绕线</button>
            </div>
          </div>
          ${slider('eye.yarnDiameter', '毛线直径', .7, 3.4, .1, e.yarnDiameter, ' mm')}
          ${slider('eye.density', '排线密度', 50, 135, 1, e.density, '%')}

        </div>
        <div class="ag-section">
          <h3>毛线质感</h3>
          <div class="ag-action-row">${Object.keys(YARN_SAMPLES).map(name =>
            `<button type="button" data-ag-yarn="${name}">${name}</button>`).join('')}</div>
          ${slider('eye.texture', '纤维纹理', 0, 1, .01, e.texture)}
          ${slider('eye.twist', '捻度', 0, 1, .1, e.twist)}
          ${slider('eye.softness', '柔软度', 0, 1, .01, e.softness)}
          ${slider('eye.fuzzLength', '绒毛长度', 0, 1.5, .01, e.fuzzLength, ' mm')}
          ${slider('eye.fuzzDensity', '绒毛密度', 0, 1, .01, e.fuzzDensity)}
        </div>
        <div class="ag-section">
          <div class="ag-radio-row">
            <span>骨架臂数 <b>${e.arms}</b></span>
            <div>${[4, 6, 8].map(n => `<button type="button" data-ag-arms="${n}" aria-label="${n} 臂骨架" aria-pressed="${String(e.arms === n)}"></button>`).join('')}</div>
          </div>
          <label class="ag-toggle"><span>双层错位叠加骨架</span><input type="checkbox" data-ag="eye.doubleLayer" ${e.doubleLayer ? 'checked' : ''}></label>
          ${slider('eye.size', '菱形半径', 3.0, 10.5, 0.2, e.size, ' cm')}
          ${slider('eye.aspect', '纵横长宽比', 0.75, 1.35, 0.02, e.aspect, '×')}
          ${slider('eye.stickRadius', '竹签直径', .8, 4, .1, +(e.stickRadius * 20).toFixed(1), ' mm')}
          ${slider('eye.stickOverhang', '竹尖外露', 0.0, 1.6, 0.05, e.stickOverhang, ' cm')}
          <label class="ag-color-inline"><span>竹骨颜色</span><input type="color" data-ag="eye.stickColor" value="${e.stickColor}"></label>
        </div>`;
      return;
    }

    if (tab === 'pompoms') {
      const p = design.pompoms;
      const arms = design.eye.arms;
      const cornerNames = arms === 4 ? ['顶角', '右角', '底角', '左角'] : Array.from({length:arms}, (_,i)=>`第 ${i+1} 角`);
      const corner = selectedCorner % arms;
      bodyEl.innerHTML = `
        <div class="ag-section">
          <label class="ag-color-inline"><span>${cornerNames[corner]}球色</span><input type="color" data-ag-corner-color="${corner}" value="${pompomColorAt(p,corner,arms)}"></label>
          ${p.arrangement === 'paired' ? `<label class="ag-color-inline"><span>${cornerNames[corner]}背面</span><input type="color" data-ag-corner-back="${corner}" value="${pompomBackColorAt(p,corner,arms)}"></label>` : ''}
          <div class="ag-radio-row">
            <span>制作工艺</span>
            <div>${Object.entries(POMPOM_STYLES).map(([v, l]) =>
              `<button type="button" data-ag-pom-style="${v}" aria-pressed="${String(p.style === v)}">${l}</button>`
            ).join('')}</div>
          </div>
          <div class="ag-radio-row">
            <span>排列样式</span>
            <div>${Object.entries(POMPOM_ARRANGEMENTS).map(([v, l]) =>
              `<button type="button" data-ag-pom-arrange="${v}" aria-pressed="${String(p.arrangement === v)}">${l}</button>`
            ).join('')}</div>
          </div>
          <div class="ag-radio-row">
            <span>分布位置</span>
            <div>${[['all', '各角全配'], ['vertical', '上下双球'], ['sides', '左右双球'], ['none', '无角球']].map(([v, l]) =>
              `<button type="button" data-ag-pom-place="${v}" aria-pressed="${String(p.placement === v)}">${l}</button>`
            ).join('')}</div>
          </div>
          ${slider('pompoms.radius', '绒球半径', 0.7, 2.5, 0.05, p.radius, ' cm')}
          ${pileControls('pompoms', p)}
          <div class="ag-action-row">
            <button type="button" data-ag-pom-sync>同步工艺与排布至下垂绒球</button>
          </div>
        </div>
        <div class="ag-section">
          <div class="ag-radio-row">
            <div class="ag-row-head">
              <span>配色方式</span>
              ${p.arrangement === 'paired' ? `<button type="button" data-ag-pom-swap>前后对调</button>` : ''}
            </div>
            <div>${[['uniform', '统一单色'], ['axis', '纵横撞色'], ['custom', '各角独立']].map(([v, l]) =>
              `<button type="button" data-ag-pom-mode="${v}" aria-pressed="${String(p.colorMode === v)}">${l}</button>`
            ).join('')}</div>
          </div>
          ${p.colorMode === 'uniform' ? `
            <label class="ag-color-inline"><span>${p.arrangement === 'paired' ? '正面球色' : '统一球色'}</span><input type="color" data-ag-pom-color="0" value="${p.colors[0]}"></label>
            ${paletteDots('data-ag-pom-pick="0"', p.colors[0])}
            ${p.arrangement === 'paired' ? `
              <label class="ag-color-inline"><span>背面撞色</span><input type="color" data-ag-pom-back-color="0" value="${p.backColors[0]}"></label>
              ${paletteDots('data-ag-pom-back-pick="0"', p.backColors[0])}
            ` : ''}
          ` : p.colorMode === 'axis' ? `
            <label class="ag-color-inline"><span>${p.arrangement === 'paired' ? '正面纵轴' : '纵轴球色（上下）'}</span><input type="color" data-ag-pom-color="0" value="${p.colors[0]}"></label>
            ${paletteDots('data-ag-pom-pick="0"', p.colors[0])}
            <label class="ag-color-inline"><span>${p.arrangement === 'paired' ? '正面横轴' : '横轴球色（左右）'}</span><input type="color" data-ag-pom-color="1" value="${p.colors[1]}"></label>
            ${paletteDots('data-ag-pom-pick="1"', p.colors[1])}
            ${p.arrangement === 'paired' ? `
              <label class="ag-color-inline"><span>背面纵轴撞色</span><input type="color" data-ag-pom-back-color="0" value="${p.backColors[0]}"></label>
              ${paletteDots('data-ag-pom-back-pick="0"', p.backColors[0])}
              <label class="ag-color-inline"><span>背面横轴撞色</span><input type="color" data-ag-pom-back-color="1" value="${p.backColors[1]}"></label>
              ${paletteDots('data-ag-pom-back-pick="1"', p.backColors[1])}
            ` : ''}
          ` : cornerNames.map((cn, idx) => `
            <label class="ag-color-inline"><span>${cn}${p.arrangement === 'paired' ? ' · 正面' : ''}</span><input type="color" data-ag-pom-color="${idx}" value="${pompomColorAt(p,idx,arms)}"></label>
            ${paletteDots(`data-ag-pom-pick="${idx}"`, pompomColorAt(p,idx,arms))}
            ${p.arrangement === 'paired' ? `
              <label class="ag-color-inline"><span>${cn} · 背面</span><input type="color" data-ag-pom-back-color="${idx}" value="${pompomBackColorAt(p,idx,arms)}"></label>
              ${paletteDots(`data-ag-pom-back-pick="${idx}"`, pompomBackColorAt(p,idx,arms))}
            ` : ''}
          `).join('')}
        </div>`;
      return;
    }

    if (tab === 'tails') {
      const c = design.cord;
      const t = design.tails;
      const branches = t.branches;
      const curBranch = branches[selectedBranch];
      const curNode = curBranch?.nodes[selectedNode];
      const suspension = hangingCord(c);
      bodyEl.innerHTML = `
        <div class="ag-section">
          ${!cordSelected && curNode ? renderNodeActions(curNode, curBranch.nodes.length) : ''}
          <div class="ag-switches">
            <label><input type="checkbox" data-ag-follow ${moveBranch ? 'checked':''}>整支拖动</label>
            ${branches.length > 1 ? `<label><input type="checkbox" data-ag="tails.symmetric" ${t.symmetric ? 'checked':''}>各股同步</label>` : ''}
          </div>
          ${!cordSelected && curNode ? renderNodeInspector(curNode) : `
          <label class="ag-toggle"><span>附件 · 铜挂环</span><input type="checkbox" data-ag="cord.ring" ${c.ring ? 'checked' : ''}></label>
          <div class="ag-radio-row">
            <span>挂绳式样</span>
            <div>${[['braided', '双股麻花'], ['single', '纯色双线'], ['beaded', '穿珠挂绳']].map(([v, l]) =>
              `<button type="button" data-ag-cord-style="${v}" aria-pressed="${String(c.style === v)}">${l}</button>`
            ).join('')}</div>
          </div>
          ${slider('cord.length', '挂绳长度', 4.5, 18.0, 0.5, c.length, ' cm')}
          ${slider('cord.thickness', '挂绳粗细', 0.14, 0.50, 0.02, c.thickness, ' cm')}
          <label class="ag-color-inline"><span>主绳色</span><input type="color" data-ag="cord.color" value="${c.color}"></label>
          ${c.style !== 'single' ? `<label class="ag-color-inline"><span>${c.style === 'beaded' ? '绳珠色' : '副股绞色'}</span><input type="color" data-ag="cord.braidColor" value="${c.braidColor}"></label>` : ''}
          ${c.style === 'beaded' ? `
            ${slider('cord.beadCount', '每侧珠数', 1, suspension.capacity, 1, suspension.beads.length, ' 颗')}
            ${slider('cord.beadSize', '珠径', minCordBead(c.thickness,c.beadShape), 1.2, .01, c.beadSize, ' cm')}
            ${slider('cord.beadGap', '珠间距', 0, 1.5, .01, c.beadGap, ' cm')}
            ${beadChoices(c, true)}
          ` : ''}
          `}
          <div class="ag-radio-row"><span>并排</span><div>
            ${[0,1,2,3].map(n => `<button type="button" data-ag-branch-count="${n}" aria-pressed="${branches.length === n}">${n ? n+' 股' : '无'}</button>`).join('')}
          </div></div>
          ${branches.length > 1 ? `
            <div class="ag-radio-row"><span>挂点</span><div>
              <button type="button" data-ag-corners="bottom" aria-pressed="${!t.corners}">集中底角</button>
              <button type="button" data-ag-corners="sides" aria-pressed="${t.corners}">分挂各角</button>
            </div></div>
            ${t.corners ? '' : slider('tails.forkSpread', '分支间距', .5, 4.8, .1, t.forkSpread, ' cm')}
          ` : ''}
          ${!cordSelected || !branches.length ? `
            <div class="ag-add-nodes">
              ${Object.entries(TAIL_NODE_TYPES).map(([k,lbl]) => `<button type="button" title="插到所选节点下方" data-ag-add-node="${k}" ${curBranch?.nodes.length >= 8 ? 'disabled' : ''}>+ ${lbl}</button>`).join('')}
            </div>
          ` : ''}
        </div>`;
      return;
    }

    // physics tab
    const ph = design.physics;
    bodyEl.innerHTML = `
      <div class="ag-section">
        ${slider('physics.gravity', '重力倍率', 0.4, 2.0, 0.05, ph.gravity, '×')}
        ${slider('physics.damping', '空气阻尼', 0.02, 0.32, 0.01, ph.damping, '')}
        ${slider('physics.cordStiffness', '悬绳回弹', 0.3, 2.4, 0.05, ph.cordStiffness, '×')}
        <label class="ag-toggle"><span>分支碰撞排斥</span><input type="checkbox" data-ag="physics.chainCollision" ${ph.chainCollision ? 'checked' : ''}></label>
      </div>
      <div class="ag-section">
        <div class="ag-motion-grid">
          <button type="button" data-ag-motion="manual:0" aria-pressed="${String(spinMode === 'manual')}">自由手拨</button>
          <button type="button" data-ag-motion="breeze:0" aria-pressed="${String(spinMode === 'breeze')}">山风微晃</button>
          <button type="button" data-ag-motion="spin:90" aria-pressed="${String(spinMode === 'spin' && Math.abs(spinDeg) <= 130)}">慢速 90°/s</button>
          <button type="button" data-ag-motion="spin:260" aria-pressed="${String(spinMode === 'spin' && Math.abs(spinDeg) > 130)}">疾速 260°/s</button>
          <button type="button" data-ag-motion="oscillate:180" aria-pressed="${String(spinMode === 'oscillate')}">往复扭转摆</button>
          <button type="button" data-ag-action="twist">拧绳回正</button>
        </div>

      </div>`;
  }

  function renderNodeActions(node, totalNodes) {
    return `<div class="ag-row-head">
      <strong>${selectedBranch + 1} 股 · ${escape(TAIL_NODE_TYPES[node.type])}</strong>
      <div>
        <button type="button" data-ag-copy ${totalNodes >= 8 ? 'disabled' : ''}>复制</button>
        <button type="button" data-ag-parallel ${design.tails.branches.length >= 3 ? 'disabled' : ''}>并排复制</button>
        <button type="button" data-ag-node-move="-1" ${selectedNode === 0 ? 'disabled' : ''}>上移</button>
        <button type="button" data-ag-node-move="1" ${selectedNode >= totalNodes - 1 ? 'disabled' : ''}>下移</button>
        <button type="button" data-ag-node-del>${totalNodes === 1 ? '删此股' : '删除'}</button>
      </div>
    </div>`;
  }

  function renderNodeInspector(node) {
    if (node.type === 'cord') {
      return `<div class="ag-node-box">
        <div class="ag-radio-row"><span>绳体</span><div>
          <button type="button" data-ag-node-field="style" data-val="braided" aria-pressed="${String(node.style === 'braided')}">麻花双色</button>
          <button type="button" data-ag-node-field="style" data-val="single" aria-pressed="${String(node.style === 'single')}">单色</button>
        </div></div>
        ${slider('node.length', '绳段长度', 0.8, 10.0, 0.2, node.length, ' cm')}
        ${slider('node.thickness', '绳径', 0.14, 0.55, 0.02, node.thickness, ' cm')}
        <label class="ag-color-inline"><span>绳色</span><input type="color" data-ag-node="color" value="${node.color}"></label>
        ${node.style === 'braided' ? `<label class="ag-color-inline"><span>副股色</span><input type="color" data-ag-node="braidColor" value="${node.braidColor}"></label>` : ''}
      </div>`;
    }

    if (node.type === 'beads') {
      return `<div class="ag-node-box">
        ${slider('node.count', '珠子颗数', 1, 24, 1, node.count, ' 颗')}
        ${slider('node.size', '珠径', .25, 1.25, .01, node.size, ' cm')}
        ${slider('node.spacing', '珠间距', 0, 1.5, .01, node.spacing, ' cm')}
        ${beadChoices(node)}
        ${slider('node.threadSize', '串线粗细', .04, .25, .01, node.threadSize, ' cm')}
        <label class="ag-color-inline"><span>串线颜色</span><input type="color" data-ag-node="threadColor" value="${node.threadColor}"></label>
        <label class="ag-toggle"><span>居中点缀异形大主珠</span><input type="checkbox" data-ag-node-check="accentCenter" ${node.accentCenter ? 'checked' : ''}></label>
        ${node.accentCenter ? `
          ${slider('node.accentSize', '主珠直径', 0.50, 1.60, 0.05, node.accentSize, ' cm')}
          <label class="ag-color-inline"><span>主珠颜色</span><input type="color" data-ag-node="accentColor" value="${node.accentColor}"></label>
        ` : ''}
        <div class="ag-bead-colors">
          <span>循环配色序列</span>
          <div>${node.colors.map((hex, ci) => `
            <span class="ag-seq-chip">
              <input type="color" data-ag-node-seq="${ci}" value="${hex}">
              ${node.colors.length > 1 ? `<button type="button" data-ag-seq-del="${ci}" title="删色">×</button>` : ''}
            </span>
          `).join('')}
          ${node.colors.length < 8 ? `<button type="button" data-ag-seq-add>+</button>` : ''}</div>
        </div>
      </div>`;
    }

    if (node.type === 'pompom') {
      return `<div class="ag-node-box">
        <div class="ag-radio-row"><span>制作工艺</span><div>${Object.entries(POMPOM_STYLES).map(([v, l]) =>
          `<button type="button" data-ag-node-field="style" data-val="${v}" aria-pressed="${String(node.style === v)}">${l}</button>`
        ).join('')}</div></div>
        ${slider('node.radius', '绒球半径', 0.6, 2.4, 0.05, node.radius, ' cm')}
        ${pileControls('node', node)}
        <label class="ag-color-inline"><span>${node.paired ? '正面球色' : '绒球颜色'}</span><input type="color" data-ag-node="color" value="${node.color}"></label>
        ${paletteDots('data-ag-node-pick="color"', node.color)}
        <label class="ag-toggle"><span>前后双球撞色</span><input type="checkbox" data-ag-node-check="paired" ${node.paired ? 'checked' : ''}></label>
        ${node.paired ? `
          <label class="ag-color-inline"><span>背面撞色</span><input type="color" data-ag-node="backColor" value="${node.backColor}"></label>
          ${paletteDots('data-ag-node-pick="backColor"', node.backColor)}
        ` : ''}
      </div>`;
    }

    if (node.type === 'miniEye') {
      return `<div class="ag-node-box">
        ${slider('node.size', '子菱半径', 1.2, 3.8, 0.1, node.size, ' cm')}
        <label class="ag-color-inline"><span>竹骨颜色</span><input type="color" data-ag-node="stickColor" value="${node.stickColor}"></label>
        <div class="ag-bead-colors">
          <span>内→外彩线</span>
          <div>${node.colors.map((hex, ci) => `
            <span class="ag-seq-chip">
              <input type="color" data-ag-node-seq="${ci}" value="${hex}">
              ${node.colors.length > 2 ? `<button type="button" data-ag-seq-del="${ci}">×</button>` : ''}
            </span>
          `).join('')}
          ${node.colors.length < 5 ? `<button type="button" data-ag-seq-add>+</button>` : ''}</div>
        </div>
      </div>`;
    }

    // tassel
    return `<div class="ag-node-box">
      ${slider('node.length', '流苏长度', 2.2, 10.5, 0.2, node.length, ' cm')}
      ${slider('node.strandCount', '丝束股数', 8, 26, 2, node.strandCount, ' 股')}
      <div class="ag-radio-row"><span>流苏</span><div>${[['fine','细纱'],['classic','原版']].map(([v,l])=>`<button type="button" data-ag-node-field="tuftStyle" data-val="${v}" aria-pressed="${node.tuftStyle===v}">${l}</button>`).join('')}</div></div>
      ${node.tuftStyle==='classic'?'':slider('node.softness','柔软度',0,1,.01,node.softness??.78,'')}
      ${node.tuftStyle==='classic'?'':slider('node.damping','阻尼',2,14,.5,node.damping??7,'')}
      ${slider('node.spread', '静止散开度', 0.15, 0.85, 0.02, node.spread, '')}
      <label class="ag-color-inline"><span>绕线帽色</span><input type="color" data-ag-node="capColor" value="${node.capColor}"></label>
      <div class="ag-bead-colors">
        <span>丝线混色</span>
        <div>${node.colors.map((hex, ci) => `
          <span class="ag-seq-chip">
            <input type="color" data-ag-node-seq="${ci}" value="${hex}">
            ${node.colors.length > 1 ? `<button type="button" data-ag-seq-del="${ci}">×</button>` : ''}
          </span>
        `).join('')}
        ${node.colors.length < 8 ? `<button type="button" data-ag-seq-add>+</button>` : ''}</div>
      </div>
    </div>`;
  }

  function cloneForMutate() {
    const draft = structuredClone(design);
    for (const key of ['colors','backColors']) {
      const colors = draft.pompoms[key];
      if (colors.length < draft.eye.arms) draft.pompoms[key] = Array.from({length:draft.eye.arms}, (_,i)=>colors[i%colors.length]);
    }
    return draft;
  }

  function syncBranchSymmetry(draft, sourceBranchIdx) {
    if (!draft.tails.symmetric || draft.tails.branches.length <= 1) return;
    const src = draft.tails.branches[sourceBranchIdx];
    for (const branch of draft.tails.branches) if (branch !== src) branch.nodes = structuredClone(src.nodes);
  }

  function applyPathValue(obj, path, value) {
    const [sec, key] = path.split('.');
    if (sec === 'node') {
      const branch = obj.tails.branches[selectedBranch];
      if (!branch) return;
      branch.nodes[selectedNode][key] = value;
      syncBranchSymmetry(obj, selectedBranch);
      return;
    }
    obj[sec][key] = value;
  }

  function movePiece(from, index, to, slot, copy = false, branchMove = false) {
    const draft = cloneForMutate();
    const selected = placeNode(draft.tails, from, index, to, slot, copy, branchMove);
    if (!selected) {
      if (from !== to) notice('每股最多放 8 个节点。', true);
      return;
    }
    [selectedBranch, selectedNode] = selected;
    cordSelected = false;
    tab = 'tails';
    toolsOpen = true;
    commit(draft, { refit: from !== to || copy });
    bodyEl.scrollTop = 0;
  }
  bindStructureDrag(plan, signal, movePiece, () => moveBranch);

  function newTailNode(type) {
    if (type === 'cord') return { type: 'cord', length: 3.2, thickness: 0.26, style: 'braided', color: '#b7d922', braidColor: '#f7d017' };
    if (type === 'beads') return { type: 'beads', threadColor:'#d4b886', count: 4, size: 0.5, shape: 'round', material: 'glass', colors: ['#52b9e8', '#f7d017', '#f05a1a', '#e31c79'], accentCenter: false, accentColor: '#25b55a', accentSize: 0.9 };
    if (type === 'pompom') {
      const { style, yarnThickness, fluff, pileLength, density, mottling, arrangement } = design.pompoms;
      return { type, style, yarnThickness, fluff, pileLength, density, mottling,
        radius: 1.35, color: '#df1720', paired: arrangement === 'paired', backColor: '#f7d017' };
    }
    if (type === 'miniEye') return { type: 'miniEye', size: 2.1, colors: ['#f7d017', '#1626a8', '#df1720'], stickColor: '#d4b886' };
    return { type: 'tassel', length: 4.6, strandCount: 16, spread: 0.42, colors: ['#df1720', '#f7d017', '#0c8c42', '#1299c2'], capColor: '#df1720' };
  }

  function showNodes(open) {
    toolsOpen = open;
    if (open) renderPanel();
    else nodesButton.focus({ preventScroll: true });
    syncToolbar();
  }

  renderPlan();
  syncToolbar();

  // Rebuilding a node can remove the focused input and return focus to body.
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('dialog[open]')) {
      if (menus.some(menu => menu.open)) {
        menus.forEach(menu => menu.open = false);
        return;
      }
      if (toolsOpen) {
        event.preventDefault();
        showNodes(false);
      }
    }
  }, { signal });

  root.addEventListener('input', event => {
    const target = event.target;
    if (target.matches('[data-ag-follow]')) {
      moveBranch = target.checked;
      return;
    }
    if (target.matches('[data-ag-omega]')) {
      spinDeg = target.valueAsNumber;
      spinMode = Math.abs(spinDeg) < 1 ? 'manual' : 'spin';
      preview?.setSpin({ mode: spinMode, degPerSec: spinDeg });
      syncToolbar();
      return;
    }
    if (target.dataset.ag) {
      const path = target.dataset.ag;
      const val = target.type === 'checkbox' ? target.checked : target.type === 'range' ? target.valueAsNumber : target.value;
      const isRange = target.type === 'range';
      const draft = cloneForMutate();
      // The bamboo is stored as a radius in cm and edited as a diameter in mm.
      applyPathValue(draft, path, path === 'eye.stickRadius' ? Math.round(val * 10) / 200 : path.endsWith('.yarnThickness') ? Math.round(val * 10) / 100 : val);
      if (path === 'tails.symmetric' && val) syncBranchSymmetry(draft, selectedBranch);
      const out = root.querySelector(`[data-ag-out="${path}"]`);
      if (out) {
        const unit = out.textContent.replace(/^-?\d+(?:\.\d+)?/, '');
        out.textContent = `${val}${unit}`;
      }
      if (path.startsWith('physics.') && isRange) {
        design = parseAigala(draft);
        preview?.setPhysicsParams(design.physics);
        return;
      }
      commit(draft, { record: !isRange || !liveTyping, rebuildPanel: !isRange });
      if (isRange) {
        liveTyping = true;
        const [prefix, key] = path.split('.');
        if (['density', 'fluff', 'yarnThickness'].includes(key)) {
          const pom = prefix === 'node' ? design.tails.branches[selectedBranch].nodes[selectedNode] : design[prefix];
          for (const button of root.querySelectorAll(`[data-ag-pile="${prefix}"]`)) {
            const sample = CUT_YARN_SAMPLES[button.dataset.val];
            if (sample) button.setAttribute('aria-pressed', String(matchesCut(pom, sample)));
          }
        }
      }
      return;
    }
    if (target.dataset.agRingColor !== undefined) {
      const idx = Number(target.dataset.agRingColor);
      const draft = cloneForMutate();
      draft.eye.rings[idx].color = target.value;
      commit(draft, { record: !liveTyping, rebuildPanel: false });
      liveTyping = true;
      return;
    }
    if (target.dataset.agRingTurns !== undefined) {
      const idx = Number(target.dataset.agRingTurns);
      const draft = cloneForMutate();
      draft.eye.rings[idx].turns = target.valueAsNumber;
      commit(draft, { record: !liveTyping, rebuildPanel: false });
      liveTyping = true;
      return;
    }
    if (target.matches('[data-ag-corner-color],[data-ag-corner-back]')) {
      const draft = cloneForMutate();
      const p = draft.pompoms, arms = draft.eye.arms;
      const front = Array.from({length:arms},(_,i)=>pompomColorAt(p,i,arms));
      const back = Array.from({length:arms},(_,i)=>pompomBackColorAt(p,i,arms));
      if (target.dataset.agCornerColor !== undefined) front[+target.dataset.agCornerColor] = target.value;
      else back[+target.dataset.agCornerBack] = target.value;
      Object.assign(p,{colors:front,backColors:back,colorMode:'custom'});
      commit(draft,{record:!liveTyping,rebuildPanel:false});
      liveTyping = true;
      return;
    }
    if (target.dataset.agPomColor !== undefined) {
      const idx = Number(target.dataset.agPomColor);
      const draft = cloneForMutate();
      draft.pompoms.colors[idx] = target.value;
      commit(draft, { record: false, rebuildPanel: false });
      return;
    }
    if (target.dataset.agPomBackColor !== undefined) {
      const idx = Number(target.dataset.agPomBackColor);
      const draft = cloneForMutate();
      draft.pompoms.backColors[idx] = target.value;
      commit(draft, { record: false, rebuildPanel: false });
      return;
    }
    if (target.dataset.agNode !== undefined) {
      const key = target.dataset.agNode;
      const draft = cloneForMutate();
      const branch = draft.tails.branches[selectedBranch];
      if (branch) {
        branch.nodes[selectedNode][key] = target.value;
        syncBranchSymmetry(draft, selectedBranch);
        commit(draft, { record: false, rebuildPanel: false });
      }
      return;
    }
    if (target.dataset.agNodeCheck !== undefined) {
      const key = target.dataset.agNodeCheck;
      const draft = cloneForMutate();
      const branch = draft.tails.branches[selectedBranch];
      if (branch) {
        branch.nodes[selectedNode][key] = target.checked;
        syncBranchSymmetry(draft, selectedBranch);
        commit(draft, { refit: true });
      }
      return;
    }
    if (target.dataset.agNodeSeq !== undefined) {
      const ci = Number(target.dataset.agNodeSeq);
      const draft = cloneForMutate();
      const branch = draft.tails.branches[selectedBranch];
      if (branch) {
        branch.nodes[selectedNode].colors[ci] = target.value;
        syncBranchSymmetry(draft, selectedBranch);
        commit(draft, { record: false, rebuildPanel: false });
      }
    }
  }, { signal });

  root.addEventListener('change', event => {
    liveTyping = false;
    const target = event.target;
    if (target.closest('.ag-panel-scroll') && target.type === 'color') renderPanel();
    if (target.matches('[data-ag-apply-palette]') && target.value) {
      try {
        const entry = shelf.list().find(r => r.id === target.value);
        if (!entry) return;
        const colors = entry.payload?.schema === 'ww-color-set'
          ? entry.payload.colors
          : parsePalette(entry.payload).stripes.map(s => s.color);
        if (colors.length >= 2) {
          shelf.use(entry);
          const draft = cloneForMutate();
          draft.eye.rings = colors.slice(0, 8).map(c => ({ color: c, turns: 2 }));
          commit(draft, { record: true });
        }
      } catch (error) {
        notice(error.message, true);
      }
    }
  }, { signal });

  root.addEventListener('click', event => {
    for (const menu of menus) if (!menu.contains(event.target)) menu.open = false;
    const band = event.target.closest('[data-ag-band]');
    if (band) {
      selectedBand = +band.dataset.agBand;
      renderPanel();
      if (band.tagName === 'BUTTON') bodyEl.querySelector('button[data-ag-band][aria-pressed=true]').focus({preventScroll:true});
      return;
    }
    const btn = event.target.closest('button, .ag-plan g[role=button]');
    if (!btn) return;

    if (btn.dataset.agAction === 'nodes') {
      showNodes(!toolsOpen);
      return;
    }
    if (btn.dataset.agTab) {
      tab = btn.dataset.agTab;
      if (tab === 'tails') cordSelected = false;
      bodyEl.scrollTop = 0;
      showNodes(true);
      return;
    }
    if (btn.dataset.agView) {
      viewMode = btn.dataset.agView;
      if (viewMode === 'svg') renderSvgStage();
      syncToolbar();
      return;
    }
    if (btn.getAttribute('aria-controls') === 'ag-environment' && viewMode === 'svg') {
      viewMode = '3d';
      syncToolbar();
      return;
    }
    if (btn.dataset.agBg) {
      backdrop = btn.dataset.agBg;
      preview?.setBackdrop(backdrop);
      syncToolbar();
      selectBackdrop(backdrop);
      return;
    }
    if (btn.hasAttribute('data-ag-spin-toggle')) {
      spinMode = spinMode === 'spin' ? 'manual' : 'spin';
      if (spinMode === 'spin' && Math.abs(spinDeg) < 10) spinDeg = 120;
      preview?.setSpin({ mode: spinMode, degPerSec: spinDeg });
      syncToolbar();
      if (tab === 'physics') renderPanel();
      return;
    }
    if (btn.dataset.agMotion) {
      const [m, deg] = btn.dataset.agMotion.split(':');
      spinMode = m;
      if (Number(deg)) spinDeg = Number(deg);
      preview?.setSpin({ mode: spinMode, degPerSec: spinDeg });
      syncToolbar();
      renderPanel();
      return;
    }
    if (btn.dataset.agPreset) {
      const preset = AIGALA_PRESETS.find(p => p.id === btn.dataset.agPreset);
      if (!preset) return;
      if (!savedId) name = preset.name;
      selectedBand = 0;
      switchDesign(makeAigalaPreset(preset.id), true);
      return;
    }
    if (btn.hasAttribute('data-ag-flip')) {
      viewMode = '3d';
      syncToolbar();
      preview.flip();
      return;
    }
    if (btn.dataset.agSided) {
      const draft = cloneForMutate();
      draft.eye.doubleSided = btn.dataset.agSided === 'double';
      if (draft.eye.doubleSided !== design.eye.doubleSided) commit(draft);
      return;
    }
    if (btn.dataset.agArms) {
      const draft = cloneForMutate();
      draft.eye.arms = Number(btn.dataset.agArms);
      commit(draft);
      return;
    }
    if (btn.dataset.agRingOp) {
      const draft = cloneForMutate();
      if (btn.dataset.agRingOp === 'reverse') {
        draft.eye.rings.reverse();
        selectedBand = draft.eye.rings.length - 1 - selectedBand;
      } else if (btn.dataset.agRingOp === 'add' && draft.eye.rings.length < 10) {
        const nextCol = DEANG_YARN_PALETTE[(draft.eye.rings.length * 3) % DEANG_YARN_PALETTE.length].color;
        draft.eye.rings.push({ color: nextCol, turns: 2 });
        selectedBand = draft.eye.rings.length - 1;
      }
      commit(draft);
      return;
    }
    if (btn.dataset.agShift) {
      reorderBand(selectedBand,selectedBand + Number(btn.dataset.agShift));
      return;
    }
    if (btn.dataset.agRingDel !== undefined) {
      const i = Number(btn.dataset.agRingDel);
      if (design.eye.rings.length > 2) {
        const draft = cloneForMutate();
        draft.eye.rings.splice(i, 1);
        commit(draft);
      }
      return;
    }
    if (btn.dataset.agRingPick !== undefined) {
      const i = Number(btn.dataset.agRingPick);
      const draft = cloneForMutate();
      draft.eye.rings[i].color = btn.dataset.hex;
      commit(draft);
      return;
    }
    if (btn.dataset.agPomStyle) {
      const draft = cloneForMutate();
      setPompomStyle(draft.pompoms, btn.dataset.agPomStyle);
      commit(draft);
      return;
    }
    if (btn.dataset.agPomArrange) {
      const draft = cloneForMutate();
      draft.pompoms.arrangement = btn.dataset.agPomArrange;
      commit(draft);
      return;
    }
    if (btn.hasAttribute('data-ag-pom-swap')) {
      const draft = cloneForMutate();
      const tmp = [...draft.pompoms.colors];
      draft.pompoms.colors = [...draft.pompoms.backColors];
      draft.pompoms.backColors = tmp;
      commit(draft);
      return;
    }
    if (btn.hasAttribute('data-ag-pom-sync')) {
      const draft = cloneForMutate();
      const paired = draft.pompoms.arrangement === 'paired';
      for (const b of draft.tails.branches) {
        for (const n of b.nodes) {
          if (n.type === 'pompom') {
            n.style = draft.pompoms.style;
            for (const key of ['yarnThickness', 'fluff', 'pileLength', 'density', 'mottling']) {
              n[key] = draft.pompoms[key];
            }
            n.paired = paired;
            if (paired && (!n.backColor || n.backColor === n.color)) {
              n.backColor = draft.pompoms.backColors[0] || '#f7d017';
            }
          }
        }
      }
      commit(draft);
      notice(`已同步为「${POMPOM_STYLES[draft.pompoms.style]} · ${POMPOM_ARRANGEMENTS[draft.pompoms.arrangement]}」。`);
      return;
    }
    if (btn.dataset.agPomPlace) {
      const draft = cloneForMutate();
      draft.pompoms.placement = btn.dataset.agPomPlace;
      commit(draft);
      return;
    }
    if (btn.dataset.agPomMode) {
      const draft = cloneForMutate();
      draft.pompoms.colorMode = btn.dataset.agPomMode;
      commit(draft);
      return;
    }
    if (btn.dataset.agPomPick !== undefined) {
      const idx = Number(btn.dataset.agPomPick);
      const draft = cloneForMutate();
      draft.pompoms.colors[idx] = btn.dataset.hex;
      commit(draft);
      return;
    }
    if (btn.dataset.agPomBackPick !== undefined) {
      const idx = Number(btn.dataset.agPomBackPick);
      const draft = cloneForMutate();
      draft.pompoms.backColors[idx] = btn.dataset.hex;
      commit(draft);
      return;
    }
    if (btn.dataset.agPile) {
      const draft = cloneForMutate();
      for (const [key, value] of Object.entries(CUT_YARN_SAMPLES[btn.dataset.val] || pileSamples[btn.dataset.val])) {
        applyPathValue(draft, btn.dataset.agPile + '.' + key, value);
      }
      commit(draft);
      return;
    }
    if (btn.dataset.agCordField) {
      const draft = cloneForMutate();
      draft.cord[btn.dataset.agCordField] = btn.dataset.val;
      commit(draft);
      return;
    }
    if (btn.dataset.agCordStyle) {
      const draft = cloneForMutate();
      draft.cord.style = btn.dataset.agCordStyle;
      commit(draft);
      return;
    }
    if (btn.dataset.agYarn) {
      const draft = cloneForMutate();
      Object.assign(draft.eye, YARN_SAMPLES[btn.dataset.agYarn]);
      commit(draft);
      return;
    }
    if (btn.dataset.agPart) {
      tab = btn.dataset.agPart;
      selectedCorner = Number(btn.dataset.corner || 0);
      bodyEl.scrollTop = 0;
      showNodes(true);
      return;
    }
    if (btn.hasAttribute('data-ag-cord-select')) {
      cordSelected = true;
      tab = 'tails';
      bodyEl.scrollTop = 0;
      showNodes(true);
      return;
    }
    if (btn.dataset.agCorners) {
      const draft = cloneForMutate();
      draft.tails.corners = btn.dataset.agCorners === 'sides';
      commit(draft, { refit: true });
      return;
    }
    if (btn.hasAttribute('data-ag-copy')) {
      movePiece(selectedBranch, selectedNode, selectedBranch, selectedNode + 1, true);
      return;
    }
    if (btn.hasAttribute('data-ag-parallel')) {
      const draft = cloneForMutate();
      const branches = draft.tails.branches;
      if (branches.length >= 3) return;
      const node = structuredClone(branches[selectedBranch].nodes[selectedNode]);
      draft.tails.symmetric = false;
      branches.splice(++selectedBranch, 0, { nodes: [node] });
      selectedNode = 0;
      commit(draft, { refit: true });
      return;
    }
    if (btn.dataset.agBranchCount !== undefined) {
      cordSelected = false;
      const targetCount = Number(btn.dataset.agBranchCount);
      const draft = cloneForMutate();
      const cur = draft.tails.branches;
      while (cur.length < targetCount) {
        const template = cur[0] ? structuredClone(cur[0]) : { nodes: [newTailNode('beads'), newTailNode('pompom'), newTailNode('tassel')] };
        cur.push(template);
      }
      if (cur.length > targetCount) cur.length = targetCount;
      commit(draft, { refit: true });
      return;
    }
    if (btn.dataset.agSelNode !== undefined) {
      cordSelected = false;
      selectedBranch = Number(btn.dataset.col);
      selectedNode = Number(btn.dataset.agSelNode);
      tab = 'tails';
      bodyEl.scrollTop = 0;
      showNodes(true);
      return;
    }
    if (btn.dataset.agAddNode) {
      const draft = cloneForMutate();
      const branch = draft.tails.branches[selectedBranch];
      if (!branch) {
        draft.tails.branches.push({ nodes: [newTailNode(btn.dataset.agAddNode)] });
        cordSelected = false;
        commit(draft, { refit: true });
      } else if (branch.nodes.length < 8) {
        selectedNode++;
        branch.nodes.splice(selectedNode, 0, newTailNode(btn.dataset.agAddNode));
        syncBranchSymmetry(draft, selectedBranch);
        commit(draft, { refit: true });
      }
      return;
    }
    if (btn.dataset.agNodeMove) {
      const down = Number(btn.dataset.agNodeMove) > 0;
      movePiece(selectedBranch, selectedNode, selectedBranch, selectedNode + (down ? 2 : -1));
      return;
    }
    if (btn.hasAttribute('data-ag-node-del')) {
      const draft = cloneForMutate();
      const branch = draft.tails.branches[selectedBranch];
      if (branch?.nodes.length === 1) {
        draft.tails.branches.splice(selectedBranch, 1);
        commit(draft, { refit: true });
      } else if (branch) {
        branch.nodes.splice(selectedNode, 1);
        selectedNode = Math.max(0, selectedNode - 1);
        syncBranchSymmetry(draft, selectedBranch);
        commit(draft, { refit: true });
      }
      return;
    }
    if (btn.dataset.agNodeField) {
      const draft = cloneForMutate();
      const branch = draft.tails.branches[selectedBranch];
      if (branch) {
        const node = branch.nodes[selectedNode];
        if (node.type === 'pompom' && btn.dataset.agNodeField === 'style') setPompomStyle(node, btn.dataset.val);
        else node[btn.dataset.agNodeField] = btn.dataset.val;
        syncBranchSymmetry(draft, selectedBranch);
        commit(draft);
      }
      return;
    }
    if (btn.dataset.agNodePick) {
      const draft = cloneForMutate();
      const branch = draft.tails.branches[selectedBranch];
      if (branch) {
        branch.nodes[selectedNode][btn.dataset.agNodePick] = btn.dataset.hex;
        syncBranchSymmetry(draft, selectedBranch);
        commit(draft);
      }
      return;
    }
    if (btn.hasAttribute('data-ag-seq-add')) {
      const draft = cloneForMutate();
      const branch = draft.tails.branches[selectedBranch];
      const node = branch?.nodes[selectedNode];
      if (node?.colors && node.colors.length < 8) {
        node.colors.push(DEANG_YARN_PALETTE[(node.colors.length * 4) % DEANG_YARN_PALETTE.length].color);
        syncBranchSymmetry(draft, selectedBranch);
        commit(draft);
      }
      return;
    }
    if (btn.dataset.agSeqDel !== undefined) {
      const ci = Number(btn.dataset.agSeqDel);
      const draft = cloneForMutate();
      const branch = draft.tails.branches[selectedBranch];
      const node = branch?.nodes[selectedNode];
      if (node?.colors && node.colors.length > 1) {
        node.colors.splice(ci, 1);
        syncBranchSymmetry(draft, selectedBranch);
        commit(draft);
      }
      return;
    }

    const action = btn.dataset.agAction;
    if (!action) return;
    if (action === 'undo' && past.length) {
      future.push(structuredClone(design));
      commit(past.pop(), { record: false, refit: true });
    } else if (action === 'redo' && future.length) {
      past.push(structuredClone(design));
      commit(future.pop(), { record: false, refit: true });
    } else if (action === 'save') {
      nameDrawing(root, signal, name, cleanName => {
        const row = shelf.put({ id: savedId || undefined, kind: 'drawing', name: cleanName, payload: parseAigala(design) });
        name = row.name;
        savedId = row.id;
        syncToolbar();
        notice('已保存到本机抽屉，可在个人主页或抽屉继续编辑。');
      });
    } else if (action === 'ar') {
      openAigalaArDialog(() => parseAigala(design), signal);
    } else if (['randomize','random-structure','random-both'].includes(action)) {
      menus.forEach(menu => menu.open = false);
      switchDesign(randomDesign(design, action), action !== 'randomize');
    } else if (action === 'flick') {
      preview?.flick({ torque: 7.5, swingX: 0.55, swingZ: 1.4 });
    } else if (action === 'twist') {
      spinMode = 'manual';
      spinDeg = 0;
      preview?.setSpin({ mode: 'manual', degPerSec: 0 });
      preview?.flick({ twist: Math.PI * 3.5, torque: 4.5, swingX: 0.3, swingZ: 0.8 });
      syncToolbar();
      if (tab === 'physics') renderPanel();
    } else if (action === 'stop') {
      spinMode = 'manual';
      preview?.resetPhysics();
      syncToolbar();
      if (tab === 'physics') renderPanel();
    } else if (action === 'reset-view') {
      preview?.resetView();
    } else if (action === 'export-glb') {
      menus.forEach(menu => menu.open = false);
      downloadBlob(`${(name || 'aigala').trim()}.glb`, exportAigalaGLB(design), 'model/gltf-binary');
    } else if (action === 'export-json') {
      menus.forEach(menu => menu.open = false);
      downloadBlob(`${(name || 'aigala').trim()}.json`, JSON.stringify(design, null, 2), 'application/json');
    } else if (action === 'export-svg') {
      menus.forEach(menu => menu.open = false);
      downloadBlob(`${(name || 'aigala').trim()}.svg`, exportAigalaSvg(design), 'image/svg+xml');
    }
  }, { signal });

  signal.addEventListener('abort', () => {
    preview?.dispose();
    preview = null;
  }, { once: true });
}
