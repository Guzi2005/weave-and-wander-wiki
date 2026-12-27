import {nodeDownloads,nodeActions,editorButton} from './asset-detail-ui.js';
import { sample } from '../experience/aigala/samples.js';
import { breadcrumbHTML } from './breadcrumb.js';
import {
  AIGALA_PRESETS,
  POMPOM_STYLES,
  CUT_YARN_SAMPLES,
  setPompomStyle,
  computeAigalaLayout,
  defaultAigala,
  exportAigalaSvg,
  makeAigalaPreset,
  parseAigala,
} from '../experience/aigala/model.js';
import { exportAigalaGLB } from '../experience/aigala/mesh.js';
import { ensureRunYuanFont, mountAigalaPreview, openAigalaArDialog } from '../experience/aigala/preview.js';

const escape = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function downloadFile(filename, payload, type) {
  const blob = new Blob([payload], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function deangAigalaPage() {
  const d = defaultAigala();
  const layout = computeAigalaLayout(d);
  return `<article class="shell-band-page modern-acc-page ag-node-detail-page">
    ${breadcrumbHTML(['服饰图鉴', '#/assets'], ['节点样式', '#/assets?type=nodes'], ['民族挂件', '#/asset/node-ethnic-pendants'], '德昂族爱情之眼（艾格拉）')}
    <header class="ap-detail-heading">
      <div class="ap-heading-copy">
        <h1>德昂族爱情之眼（艾格拉）</h1>
        <p class="modern-acc-lead">德昂族 · 德昂语 Aigala · 云南德宏芒市三台山乡传统手工定情挂件。由十字竹骨、同心彩线绕织、角点绒球与下垂串珠流苏节点构成。</p>
      </div>
      <div class="ap-downloads">
        <a href="#" data-ag-node-ar>AR 试戴</a>
        ${nodeActions(editorButton('aigala','data-ag-workshop'),nodeDownloads('data-ag-node-dl', '', true))}
      </div>
    </header>
    <div class="mp-asset-links"><a class="ap-bookmark-tag ap-community-tag" data-primary-tag href="#/ethnic/ethnic-46">德昂族</a><a class="ap-bookmark-tag" href="#/asset/node-aigala-tassel">艾格拉散穗</a></div>
    <div class="ag-node-detail-editor">
      <div class="ag-node-detail-stage-wrap">
        <div class="ag-node-detail-stage" data-ag-detail-stage></div>
        <div class="ag-telemetry">
          <span>转速 <strong data-ag-tel="omega">0°/s</strong></span>
          <span>滞后 <strong data-ag-tel="lag">0°</strong></span>
          <span>张角 <strong data-ag-tel="flare">0%</strong></span>
        </div>
        <div class="ag-stage-tools" role="toolbar" aria-label="角速度物理预览控制">
          <button type="button" data-ag-node-spin aria-pressed="false">恒速旋转</button>
          <button type="button" data-ag-node-act="flick">轻拨</button>
          <button type="button" data-ag-node-act="burst">疾转</button>
          <button type="button" data-ag-node-act="stop">静止</button>
          <button type="button" data-ag-node-act="reset">复位</button>
        </div>
      </div>
      <div class="ag-node-detail-controls">
        <fieldset>
          <legend>三台山图谱</legend>
          <div class="ag-node-presets">
            ${AIGALA_PRESETS.map(p => `<button type="button" data-ag-node-preset="${p.id}" aria-pressed="${String(p.id === d.presetId)}"><span aria-hidden="true">${exportAigalaSvg(p.design)}</span>${escape(p.name)}</button>`).join('')}
          </div>

        </fieldset>
        <fieldset>
          <legend>尺寸与工艺</legend>
          <div class="ag-radio-row" data-tuft-row><span>流苏</span><div><button type="button" data-ag-tuft="fine">细纱</button><button type="button" data-ag-tuft="classic">原版</button></div></div>
          <label class="ag-slider"><span>菱形半径</span><input type="range" data-ag-node-param="eye.size" min="3.2" max="10.0" step="0.2" value="${d.eye.size}"><output data-ag-node-out="eye.size">${d.eye.size} cm</output></label>
          <label class="ag-slider"><span>绒球半径</span><input type="range" data-ag-node-param="pompoms.radius" min="0.7" max="2.5" step="0.05" value="${d.pompoms.radius}"><output data-ag-node-out="pompoms.radius">${d.pompoms.radius} cm</output></label>
          <label class="ag-slider"><span>挂绳长度</span><input type="range" data-ag-node-param="cord.length" min="4.5" max="16.0" step="0.5" value="${d.cord.length}"><output data-ag-node-out="cord.length">${d.cord.length} cm</output></label>
          <div class="ag-radio-row">
            <span>绒球工艺</span>
            <div>${Object.entries(POMPOM_STYLES).map(([v, l]) => `<button type="button" data-ag-node-pomstyle="${v}" aria-pressed="${String(d.pompoms.style === v)}">${l}</button>`).join('')}</div>
          </div>
          <div class="ag-radio-row" data-cut-options hidden>
            <span>捆剪</span>
            <div>${Object.keys(CUT_YARN_SAMPLES).map(name => `<button type="button" data-cut-sample="${name}">${name}</button>`).join('')}</div>
          </div>
          <div class="ag-radio-row">
            <span>下垂分支</span>
            <div>${[0, 1, 2, 3].map(n => `<button type="button" data-ag-node-branches="${n}" aria-pressed="${String(d.tails.branches.length === n)}">${n === 0 ? '无穗' : `${n} 股`}</button>`).join('')}</div>
          </div>
          <label class="ag-slider"><span>角速度</span><input type="range" data-ag-node-omega min="-360" max="360" step="10" value="120"><output data-ag-node-omega-out>120°/s</output></label>
          <p class="ag-meta-line" data-ag-node-summary>${layout.nodeCount} 个节点 · 总高约 ${layout.totalHeightCm} cm</p>
        </fieldset>
      </div>
    </div>
    <details class="ap-detail-section" data-ai-section="node-deang-aigala:notes">
      <summary>文化背景与参数化节点说明</summary>
      <p><strong>语源与民俗寓意</strong>：「艾格拉」（Aigala）在德昂语中由“眼睛”与“盯上、看中”组合而成，意喻“我的眼里只有你”。在云南省德宏州芒市三台山德昂族乡（全国唯一的德昂族乡）出冬瓜村等地，青年男女与非遗传承人常以木签或竹条搭建十字骨架，用高饱和度的红、黑、绿、黄、蓝彩线由内向外逐圈缠绕成同心菱形“眼睛”，并于四角与下端坠饰绒球、彩珠和流苏。</p>
      <p><strong>节点化构成与物理链</strong>：本节点样式将挂件拆解为「顶部悬绳 → 竹木骨架与同心绕线主菱 → 角点绒球 → 可变分支下垂链（编绳 / 串珠 / 绒球 / 子菱形 / 流苏）」。三维预览通过顶绳扭转弹簧、主菱复合摆以及多分支 Verlet/PBD 粒子链与分支间绒球软碰撞，实时还原旋转角速度驱动下的扭转滞后与流苏离心张开效果。</p>
    </details>
  </article>`;
}

export async function mountDeangAigala(root, signal) {
  const stage = root.querySelector('[data-ag-detail-stage]');
  if (!stage) return;
  ensureRunYuanFont();

  for (const button of root.querySelectorAll('[data-ag-node-pomstyle]')) {
    button.prepend(sample(button.dataset.agNodePomstyle));
  }
  let design = defaultAigala();
  let spinMode = 'manual';
  let spinDeg = 120;

  const preview = mountAigalaPreview(stage, design, {
    framing: 'full',
    frame: stage,
    spinMode,
    spinDegPerSec: spinDeg,
    onTelemetry(tel) {
      const o = root.querySelector('[data-ag-tel="omega"]');
      const l = root.querySelector('[data-ag-tel="lag"]');
      const f = root.querySelector('[data-ag-tel="flare"]');
      if (o) o.textContent = `${tel.omegaDeg}°/s`;
      if (l) l.textContent = `${tel.twistLagDeg}°`;
      if (f) f.textContent = `${tel.maxFlare}%`;
    },
  });

  const tufts=d=>d.tails.branches.flatMap(b=>b.nodes.filter(n=>n.type==='tassel'));
  function syncUI() {
    const tassels=tufts(design);
    root.querySelector('[data-tuft-row]').hidden=!tassels.length;
    for(const b of root.querySelectorAll('[data-ag-tuft]'))b.setAttribute('aria-pressed',String(tassels.every(n=>n.tuftStyle===b.dataset.agTuft)));
    const layout = computeAigalaLayout(design);
    root.querySelectorAll('[data-ag-node-preset]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.agNodePreset === design.presetId)));
    root.querySelectorAll('[data-ag-node-pomstyle]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.agNodePomstyle === design.pompoms.style)));
    root.querySelectorAll('[data-ag-node-branches]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.agNodeBranches) === design.tails.branches.length)));
    const options = root.querySelector('[data-cut-options]');
    options.hidden = design.pompoms.style !== 'yarn';
    for (const button of options.querySelectorAll('[data-cut-sample]')) {
      const sample = CUT_YARN_SAMPLES[button.dataset.cutSample];
      button.setAttribute('aria-pressed', String(Object.entries(sample).every(([key,value]) => design.pompoms[key] === value)));
    }
    const spinBtn = root.querySelector('[data-ag-node-spin]');
    if (spinBtn) spinBtn.setAttribute('aria-pressed', String(spinMode === 'spin'));
    const omegaOut = root.querySelector('[data-ag-node-omega-out]');
    if (omegaOut) omegaOut.textContent = `${spinDeg}°/s`;
    const omegaIn = root.querySelector('[data-ag-node-omega]');
    if (omegaIn) omegaIn.value = String(spinDeg);
    const sizeOut = root.querySelector('[data-ag-node-out="eye.size"]');
    const sizeIn = root.querySelector('[data-ag-node-param="eye.size"]');
    if (sizeOut) sizeOut.textContent = `${design.eye.size} cm`;
    if (sizeIn) sizeIn.value = String(design.eye.size);
    const pomOut = root.querySelector('[data-ag-node-out="pompoms.radius"]');
    const pomIn = root.querySelector('[data-ag-node-param="pompoms.radius"]');
    if (pomOut) pomOut.textContent = `${design.pompoms.radius} cm`;
    if (pomIn) pomIn.value = String(design.pompoms.radius);
    const cordOut = root.querySelector('[data-ag-node-out="cord.length"]');
    const cordIn = root.querySelector('[data-ag-node-param="cord.length"]');
    if (cordOut) cordOut.textContent = `${design.cord.length} cm`;
    if (cordIn) cordIn.value = String(design.cord.length);
    const summary = root.querySelector('[data-ag-node-summary]');
    if (summary) summary.textContent = `${layout.nodeCount} 个节点 · 总高约 ${layout.totalHeightCm} cm`;
  }

  root.addEventListener('input', event => {
    const t = event.target;
    if (t.matches('[data-ag-node-omega]')) {
      spinDeg = t.valueAsNumber;
      spinMode = Math.abs(spinDeg) < 1 ? 'manual' : 'spin';
      preview.setSpin({ mode: spinMode, degPerSec: spinDeg });
      syncUI();
      return;
    }
    if (t.dataset.agNodeParam) {
      const [sec, key] = t.dataset.agNodeParam.split('.');
      const draft = structuredClone(design);
      draft[sec][key] = t.valueAsNumber;
      design = parseAigala(draft);
      preview.updateDesign(design);
      syncUI();
    }
  }, { signal });

  root.addEventListener('click', event => {
    const workshop = event.target.closest('[data-ag-workshop]');
    if (workshop && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      try {
        sessionStorage.setItem('ww.aigala.entry', JSON.stringify(design));
        event.preventDefault();
        location.hash = '#/experience/aigala?preset=entry';
      } catch { /* The plain link still opens the workshop. */ }
      return;
    }

    const arLink = event.target.closest('[data-ag-node-ar]');
    if (arLink) {
      event.preventDefault();
      openAigalaArDialog(() => parseAigala(design), signal);
      return;
    }
    const dl = event.target.closest('[data-ag-node-dl]');
    if (dl) {
      event.preventDefault();
      const fmt = dl.dataset.agNodeDl;
      if (fmt === 'glb') downloadFile('deang-aigala.glb', exportAigalaGLB(design), 'model/gltf-binary');
      else if (fmt === 'svg') downloadFile('deang-aigala.svg', exportAigalaSvg(design), 'image/svg+xml');
      else downloadFile('deang-aigala.json', JSON.stringify({
        schema: 'ww-node-recipe-v1',
        id: 'deang-aigala',
        label: '德昂族爱情之眼（艾格拉）',
        model: 'deang_aigala',
        parameters: design,
      }, null, 2), 'application/json');
      return;
    }

    const btn = event.target.closest('button');
    if (!btn) return;
    if(btn.dataset.agTuft){
      const draft=structuredClone(design);
      for(const n of tufts(draft))n.tuftStyle=btn.dataset.agTuft;
      design=parseAigala(draft);
      preview.updateDesign(design);
      syncUI();
      return;
    }
    if (btn.dataset.agNodePreset) {
      const preset = AIGALA_PRESETS.find(p => p.id === btn.dataset.agNodePreset);
      if (!preset) return;
      design = makeAigalaPreset(preset.id);
      preview.updateDesign(design, { refit: true });
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        preview.flick({ torque: 2.6, swingX: .22, swingZ: .94 });
      }
      syncUI();
      return;
    }
    if (btn.dataset.agNodePomstyle || btn.dataset.cutSample) {
      const style = btn.dataset.agNodePomstyle || 'yarn';
      const draft = structuredClone(design);
      setPompomStyle(draft.pompoms, style, btn.dataset.cutSample);
      for (const b of draft.tails.branches) {
        for (const n of b.nodes) {
          if (n.type === 'pompom') setPompomStyle(n, style, btn.dataset.cutSample);
        }
      }
      design = parseAigala(draft);
      preview.updateDesign(design);
      syncUI();
      return;
    }
    if (btn.dataset.agNodeBranches !== undefined) {
      const count = Number(btn.dataset.agNodeBranches);
      const draft = structuredClone(design);
      const cur = draft.tails.branches;
      const fallback = makeAigalaPreset(0).tails.branches[0];
      while (cur.length < count) cur.push(structuredClone(cur[0] || fallback));
      if (cur.length > count) cur.length = count;
      design = parseAigala(draft);
      preview.updateDesign(design, { refit: true });
      syncUI();
      return;
    }
    if (btn.hasAttribute('data-ag-node-spin')) {
      spinMode = spinMode === 'spin' ? 'manual' : 'spin';
      if (spinMode === 'spin' && Math.abs(spinDeg) < 10) spinDeg = 120;
      preview.setSpin({ mode: spinMode, degPerSec: spinDeg });
      syncUI();
      return;
    }
    const act = btn.dataset.agNodeAct;
    if (act === 'flick') preview.flick({ torque: 7.0, swingX: 0.65, swingZ: 1.5 });
    else if (act === 'burst') {
      spinMode = 'spin';
      spinDeg = 280;
      preview.setSpin({ mode: 'spin', degPerSec: 280 });
      preview.flick({ torque: 11.5, swingX: 0.45, swingZ: 1.7 });
      syncUI();
    } else if (act === 'stop') {
      spinMode = 'manual';
      preview.resetPhysics();
      syncUI();
    } else if (act === 'reset') {
      preview.resetView();
    }
  }, { signal });

  signal.addEventListener('abort', () => preview.dispose(), { once: true });
}
