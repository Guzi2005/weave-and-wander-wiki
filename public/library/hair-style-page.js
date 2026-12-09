// Hair node-style detail page: shows one exported in-game hairstyle on the Wiki avatar.
import { breadcrumbHTML } from './breadcrumb.js';
import { hairStyleById, hairStyles, hideBuiltinHair, attachHairStyle } from './hair-styles.js';

const safe = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function hairPage(style) {
  const options = hairStyles.map(row =>
    `<option value="${safe(row.id)}" ${row.id === style.id ? 'selected' : ''}>${safe(row.title)}</option>`
  ).join('');
  const crumbs = [['服饰图鉴', '#/assets'], ['节点样式', '#/assets?type=nodes'], ['发型', '#/asset/node-hair']];
  if (style.braid) crumbs.push(['发辫', '#/asset/node-braids']);
  return `<article class="shell-band-page modern-acc-page hair-style-page" data-hair-style="${safe(style.id)}">
  ${breadcrumbHTML(...crumbs, safe(style.title))}
  <header class="ap-detail-heading">
    <div class="ap-heading-copy">
      <h1>${safe(style.title)}</h1>
      <p class="modern-acc-lead">${safe(style.note)}</p>
    </div>
  </header>
  <div class="shell-band-editor modern-acc-editor">
    <div class="ap-stage" data-hair-stage></div>
    <div class="modern-acc-controls">
      <fieldset>
        <legend>发型款式</legend>
        <label>切换款式<select data-hair-select>${options}</select></label>
      </fieldset>
      <fieldset>
        <legend>观察角度</legend>
        <div class="hair-view-angles">
          <button type="button" data-hair-yaw="-28">斜侧</button>
          <button type="button" data-hair-yaw="-90">侧面</button>
          <button type="button" data-hair-yaw="180">背面</button>
          <button type="button" data-hair-yaw="0">正面</button>
        </div>
      </fieldset>
    </div>
  </div>
  </article>`;
}

export async function mountHair(root, signal) {
  const stage = root.querySelector('[data-hair-stage]');
  const select = root.querySelector('[data-hair-select]');
  if (!stage) return;
  const initial = hairStyleById(root.querySelector('[data-hair-style]')?.dataset.hairStyle) || hairStyles[0];
  try {
    const [{ mountViewer }, { GLTFLoader }, T] = await Promise.all([
      import('../viewer.js'),
      import('../vendor/three/addons/loaders/GLTFLoader.js'),
      import('../vendor/three/build/three.module.js'),
    ]);
    if (signal.aborted) return;
    const loader = new GLTFLoader();
    loader.register(parser => ({
      name: 'KHR_node_visibility',
      afterRoot(gltf) {
        for (const s of gltf.scenes) s.traverse(obj => {
          const idx = parser.associations.get(obj)?.nodes;
          const vis = parser.json.nodes?.[idx]?.extensions?.KHR_node_visibility?.visible;
          if (typeof vis === 'boolean') obj.visible = vis;
        });
      },
    }));
    let model = null;
    let viewer = null;
    // prepareModel is called synchronously before mountViewer returns, so queue the hair load
    // and invalidate once the viewer handle exists.
    const show = style => {
      if (!model) return;
      attachHairStyle(model, style, loader)
        .then(() => viewer?.invalidate())
        .catch(error => { stage.textContent = '发型加载失败：' + error.message; });
    };
    viewer = mountViewer(stage, {
      root: stage,
      modelUrl: '/experience/profile-granddaughter.glb',
      allowStatic: true,
      staticPose: true,
      initialYaw: -28,
      portraitHeight: 1.20,
      target: new T.Vector3(0, 2.20, 0.03),
      prepareModel(loaded) {
        model = loaded;
        hideBuiltinHair(loaded);
        show(initial);
      },
      onError: error => { stage.textContent = '预览加载失败：' + error.message; },
    });
    select?.addEventListener('change', () => {
      const style = hairStyleById(select.value);
      if (style) show(style);
    });
    // setPortraitFrame only works on static-pose viewers, which this page always uses.
    const frame = new T.Vector3(0, 2.20, 0.03);
    const angleButtons = [...root.querySelectorAll('[data-hair-yaw]')];
    for (const button of angleButtons) {
      button.addEventListener('click', () => {
        viewer?.setPortraitFrame(1.20, frame, Number(button.dataset.hairYaw));
        for (const other of angleButtons) other.setAttribute('aria-pressed', String(other === button));
      });
    }
    angleButtons[0]?.setAttribute('aria-pressed', 'true');
    signal.addEventListener('abort', () => { viewer?.cleanup(); }, { once: true });
  } catch (error) {
    if (!signal.aborted) stage.textContent = '预览加载失败：' + error.message;
  }
}
