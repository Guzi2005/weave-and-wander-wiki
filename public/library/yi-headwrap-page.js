// 彝族头帕节点样式页：千层人字布节点 + 盘辫节点合成，参数实时重建。
import { breadcrumbHTML } from './breadcrumb.js';
import { WRAP_DEFAULTS, buildYiHeadwrap, attachCrownBraid } from './yi-headwrap-model.js';

const safe = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&quot;', "'": '&#39;' }[c]));

// 节点树：头帕由两个节点合成，各自可单独开关。
const NODES = [
  { id: 'tiles', name: 'WrapTiles', title: '千层瓦片', note: '长布在前后交替折回，端部形成连续 U 形折口；正面与侧面都成人字坡，最下层为红色。' },
  { id: 'braid', name: 'CrownBraid', title: '头冠式盘辫', note: '复用发辫页的头冠式路径与编织节点，从额前和两侧压住瓦片，把层叠头帕固定住。' },
];

const SLIDERS = [
  { key: 'frontLength', label: '前坡长度 / m', min: 0.18, max: 0.42, step: 0.01 },
  { key: 'backLength', label: '后坡长度 / m', min: 0.18, max: 0.42, step: 0.01 },
  { key: 'layerThickness', label: '单层厚度 / m', min: 0.004, max: 0.014, step: 0.001 },
  { key: 'layerGap', label: '层间缝隙 / m', min: 0, max: 0.008, step: 0.001 },
  { key: 'layers', label: '叠压层数', min: 4, max: 12, step: 1 },
  { key: 'gableHeight', label: '正面人字坡高差 / m', min: 0.02, max: 0.16, step: 0.005 },
  { key: 'pitchHeight', label: '侧面人字坡高差 / m', min: 0.02, max: 0.16, step: 0.005 },
  { key: 'backLift', label: '后缘上翘 / m', min: 0, max: 0.20, step: 0.005 },
  { key: 'braidWidth', label: '盘辫半宽 / m', min: 0.03, max: 0.08, step: 0.002 },
];

export function yiHeadwrapPage() {
  const nodeRows = NODES.map(node => `<li class="yi-node-row">
      <label><input type="checkbox" data-yi-node="${safe(node.id)}" checked>
        <span class="yi-node-name">${safe(node.name)}</span> ${safe(node.title)}</label>
      <p>${safe(node.note)}</p>
    </li>`).join('');
  const sliders = SLIDERS.map(row => `<label>${safe(row.label)}
      <input type="range" data-yi-param="${safe(row.key)}" min="${row.min}" max="${row.max}" step="${row.step}" value="${WRAP_DEFAULTS[row.key]}">
      <output data-yi-out="${safe(row.key)}">${WRAP_DEFAULTS[row.key]}</output>
    </label>`).join('');
  return `<article class="shell-band-page modern-acc-page yi-headwrap-page">
  ${breadcrumbHTML(['服饰图鉴', '#/assets'], ['节点样式', '#/assets?type=nodes'], ['帽子', '#/asset/node-hats'], '彝族头帕')}
  <header class="ap-detail-heading">
    <div class="ap-heading-copy">
      <h1>彝族头帕</h1>
      <p class="modern-acc-lead">厚瓦片逐层叠成双向人字坡，最下层为红色；头冠式盘辫从额前与两侧压住固定。</p>
    </div>
  </header>
  <div class="shell-band-editor modern-acc-editor">
    <div class="ap-stage" data-yi-stage></div>
    <div class="modern-acc-controls">
      <fieldset>
        <legend>节点合成</legend>
        <ul class="yi-node-list">${nodeRows}</ul>
      </fieldset>
      <fieldset>
        <legend>布面</legend>
        <label>表面颜色<input type="color" data-yi-color="surfaceColor" value="${safe(WRAP_DEFAULTS.surfaceColor)}"></label>
        <label>内衬颜色<input type="color" data-yi-color="liningColor" value="${safe(WRAP_DEFAULTS.liningColor)}"></label>
        ${sliders}
      </fieldset>
      <fieldset>
        <legend>盘辫</legend>
        <label>发色<input type="color" data-yi-color="braidColor" value="${safe(WRAP_DEFAULTS.braidColor)}"></label>
      </fieldset>
      <fieldset>
        <legend>观察角度</legend>
        <div class="hair-view-angles">
          <button type="button" data-yi-yaw="-35">斜侧</button>
          <button type="button" data-yi-yaw="-90">侧面</button>
          <button type="button" data-yi-yaw="180">背面</button>
          <button type="button" data-yi-yaw="0">正面</button>
        </div>
      </fieldset>
    </div>
  </div>
  </article>`;
}

export async function mountYiHeadwrap(root, signal) {
  const stage = root.querySelector('[data-yi-stage]');
  if (!stage) return;
  const params = { ...WRAP_DEFAULTS };
  const visible = { tiles: true, braid: true };
  try {
    const [{ mountViewer }, { GLTFLoader }, T] = await Promise.all([
      import('../viewer.js'),
      import('../vendor/three/addons/loaders/GLTFLoader.js'),
      import('../vendor/three/build/three.module.js'),
    ]);
    if (signal.aborted) return;
    let head = null;
    let viewer = null;
    let pending = 0;

    const rebuild = () => {
      pending = 0;
      if (!head) return;
      const previous = head.getObjectByName('YiHeadwrap');
      if (previous) {
        previous.traverse(node => node.geometry?.dispose?.());
        previous.removeFromParent();
      }
      if (visible.tiles) head.add(buildYiHeadwrap(params));
      if (visible.braid) {
        attachCrownBraid(head, params, signal)
          .then(() => viewer?.invalidate())
          .catch(error => { stage.textContent = '盘辫加载失败：' + error.message; });
      }
      viewer?.invalidate();
    };
    const schedule = () => { if (!pending) pending = requestAnimationFrame(rebuild); };

    viewer = mountViewer(stage, {
      root: stage,
      modelUrl: '/experience/profile-granddaughter.glb',
      allowStatic: true,
      staticPose: true,
      initialYaw: -35,
      portraitHeight: 1.30,
      target: new T.Vector3(0, 2.38, 0.02),
      prepareModel(loaded) {
        head = loaded.getObjectByName('Head');
        loaded.traverse(node => {
          if (node.isMesh && /^(LowBun\d*|_MeshInstance3D_8)$/.test(node.name)) node.visible = false;
        });
        rebuild();
      },
      onError: error => { stage.textContent = '预览加载失败：' + error.message; },
    });

    for (const input of root.querySelectorAll('[data-yi-param]')) {
      const key = input.dataset.yiParam;
      const out = root.querySelector(`[data-yi-out="${key}"]`);
      input.addEventListener('input', () => {
        params[key] = Number(input.value);
        if (out) out.textContent = input.value;
        schedule();
      });
    }
    for (const input of root.querySelectorAll('[data-yi-color]')) {
      input.addEventListener('input', () => { params[input.dataset.yiColor] = input.value; schedule(); });
    }
    for (const input of root.querySelectorAll('[data-yi-node]')) {
      input.addEventListener('change', () => { visible[input.dataset.yiNode] = input.checked; schedule(); });
    }
    const frame = new T.Vector3(0, 2.38, 0.02);
    const angleButtons = [...root.querySelectorAll('[data-yi-yaw]')];
    for (const button of angleButtons) {
      button.addEventListener('click', () => {
        viewer?.setPortraitFrame(1.30, frame, Number(button.dataset.yiYaw));
        for (const other of angleButtons) other.setAttribute('aria-pressed', String(other === button));
      });
    }
    angleButtons[0]?.setAttribute('aria-pressed', 'true');
    signal.addEventListener('abort', () => { cancelAnimationFrame(pending); viewer?.cleanup(); }, { once: true });
  } catch (error) {
    if (!signal.aborted) stage.textContent = '预览加载失败：' + error.message;
  }
}
