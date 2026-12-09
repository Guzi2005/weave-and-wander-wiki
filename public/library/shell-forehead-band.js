import { breadcrumbHTML } from './breadcrumb.js';
import { mountPlacement, placementControls } from './braid-position-ui.js';
import { coordinatesFromHeadLocal, placementMatrix } from './braid-placement.js';
import {
  buildShellForeheadBand,
  shellForeheadBandDefaults,
  shellForeheadBandGLB,
} from './shell-forehead-band-model.js';

const MUSEUM_RECORD_HREF = '#/asset/WW-AM-SHELL-BAND';
const MUSEUM_PAGE_HREF = '#/research/institutions/entries/australian-museum';
const SITE_PAGE_HREF = '#/research/websites/entries/australian-museum-site';
const PHOTO_SRC = '/assets/research/australian-museum/shell-forehead-band.jpg';

function downloadFile(filename, payload, type) {
  const blob = new Blob([payload], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function shellForeheadBandPage() {
  const d = shellForeheadBandDefaults;
  return `<article class="shell-band-page modern-acc-page">
    ${breadcrumbHTML(['服饰图鉴', '#/assets'], ['节点样式', '#/assets?type=nodes'], ['头带与发带', '#/asset/node-headbands'], '贝片额带')}
    <header class="ap-detail-heading">
      <div class="ap-heading-copy">
        <h1>贝片额带</h1>
        <p class="modern-acc-lead"><a href="#/region/world-036">澳大利亚</a> · 北昆士兰古古亚兰吉（Gugu-Yalanji，「jil-nga」）。59 片 1.8 × 0.8 cm 中央钻孔矩形鹦鹉螺贝片叠瓦穿于 119 cm 双股手搓树皮纤维绳，贴肤绳侧与系结末段缠绕红植物纤维；并入「头带与发带」并与「海贝头圈」共同形成双贝壳头带对照组。</p>
      </div>
      <div class="ap-downloads">
        <a href="#" data-sfb-dl="glb">下载模型 .glb</a>
        <a href="#" data-sfb-dl="json">下载配方 .json</a>
      </div>
    </header>
    <div class="shell-band-editor">
      <div class="ap-stage" data-portrait></div>
      <fieldset>
        <legend>额带与贝片参数</legend>
        <label>贝片数量 <input type="range" data-sfb="count" min="24" max="72" step="1" value="${d.count}"><output>${d.count} 片</output></label>
        <label>贝片长度 <input type="range" data-sfb="plaqueHeight" min="1.2" max="2.6" step="0.05" value="${d.plaqueHeight}"><output>${d.plaqueHeight} cm</output></label>
        <label>贝片宽度 <input type="range" data-sfb="plaqueWidth" min="0.5" max="1.3" step="0.05" value="${d.plaqueWidth}"><output>${d.plaqueWidth} cm</output></label>
        <label>叠瓦密合度 <input type="range" data-sfb="overlap" min="0.05" max="0.45" step="0.01" value="${d.overlap}"><output>${Math.round(d.overlap * 100)}%</output></label>
        <label>额前弧包角 <input type="range" data-sfb="arcSpan" min="150" max="260" step="2" value="${d.arcSpan}"><output>${d.arcSpan}°</output></label>
        <label>鹦鹉螺贝片色 <input type="color" data-sfb="shellColor" value="${d.shellColor}"></label>
        <label>树皮纤维绳色 <input type="color" data-sfb="cordColor" value="${d.cordColor}"></label>
        <label>红植物纤维缠绕色 <input type="color" data-sfb="redFiberColor" value="${d.redFiberColor}"></label>
        ${placementControls('佩戴位置', '拖动定位点，或点选模特头部调整佩戴倾角。')}
      </fieldset>
    </div>
    <section class="ap-detail-section">
      <h2>参考对象与馆藏出处</h2>
      <div class="ap-card-grid">
        <a class="ap-card" href="${MUSEUM_RECORD_HREF}">
          <div class="ap-card-image"><img src="${PHOTO_SRC}" width="900" height="663" alt="北昆士兰古古亚兰吉贝片额带实物照片" loading="lazy"></div>
          <div class="ap-card-caption"><span>北昆士兰贝片额带（jil-nga）</span><small>澳大利亚博物馆 · 1905 年</small></div>
        </a>
        <a class="ap-card" href="${MUSEUM_PAGE_HREF}">
          <div class="ap-card-image"><img src="/assets/research/australian-museum/am-logo.png" alt="澳大利亚博物馆标志" loading="lazy"></div>
          <div class="ap-card-caption"><span>澳大利亚博物馆（机构）</span><small>悉尼 · 威廉街 1 号</small></div>
        </a>
        <a class="ap-card" href="${SITE_PAGE_HREF}">
          <div class="ap-card-image"><img src="/assets/research/australian-museum/am-logo.png" alt="澳大利亚博物馆官网" loading="lazy"></div>
          <div class="ap-card-caption"><span>澳大利亚博物馆官网（站点）</span><small>First Nations Collections</small></div>
        </a>
      </div>
    </section>
    <details class="ap-detail-section" data-ai-section="node-shell-forehead-band:notes">
      <summary>馆藏工艺与参数说明</summary>
      <p><strong>器物结构</strong>：以 59 片 1.8 × 0.8 cm 的矩形鹦鹉螺贝片正中钻孔后穿入 119 cm 双股手搓树皮纤维绳并拉紧，令贝片顺前额轮廓呈叠瓦状连续排布；在紧贴皮肤的绳段及两侧末段缠绕赤红色植物纤维，便于在额头或颈项系结。古古亚兰吉男性作额带佩戴，女性与部分邻近语群男性则将其作项链佩戴。</p>
      <p><strong>并组对照</strong>：与苗族平塘海葩苗（卡罗式）<a href="#/asset/node-shell-band">海贝头圈</a>以全枚海贝螺口朝外双排环缀发髻的形制相呼应，二者共同收录于「头带与发带」节点样式组，并支持在个人主页三维形象中直接穿戴。</p>
    </details>
  </article>`;
}

export async function mountShellForeheadBand(root, signal) {
  const stage = root.querySelector('[data-portrait]');
  if (!stage) return;
  try {
    const [{ mountViewer }, { Vector3 }] = await Promise.all([
      import('../viewer.js'),
      import('../vendor/three/build/three.module.js'),
    ]);
    if (signal.aborted) return;

    let head = null;
    let band = null;
    let viewer = null;
    const values = { ...shellForeheadBandDefaults };

    function place() {
      if (!band) return;
      placementMatrix({ style: 'shell', ...placement.parameters() }).decompose(band.position, band.quaternion, band.scale);
      viewer?.invalidate();
    }

    const placement = mountPlacement(root, signal, place);
    placement.reset('shell');

    function release() {
      if (!band) return;
      band.removeFromParent();
      const resources = new Set();
      band.traverse(mesh => {
        if (mesh.isMesh) {
          mesh.dispose?.();
          if (mesh.geometry) resources.add(mesh.geometry);
          for (const material of [].concat(mesh.material || [])) resources.add(material);
        }
      });
      for (const r of resources) r.dispose();
      band = null;
    }

    function rebuild() {
      if (!head) return;
      release();
      band = buildShellForeheadBand(values);
      head.add(band);
      place();
    }

    root.addEventListener('input', event => {
      const field = event.target;
      const key = field.dataset.sfb;
      if (!key) return;
      values[key] = /Color$/.test(key) ? field.value : field.valueAsNumber;
      const out = field.nextElementSibling;
      if (out) {
        if (key === 'count') out.textContent = `${values[key]} 片`;
        else if (key === 'overlap') out.textContent = `${Math.round(values[key] * 100)}%`;
        else if (key === 'arcSpan') out.textContent = `${values[key]}°`;
        else if (key === 'plaqueHeight' || key === 'plaqueWidth') out.textContent = `${values[key]} cm`;
      }
      rebuild();
    }, { signal });

    root.addEventListener('click', event => {
      const dl = event.target.closest('[data-sfb-dl]');
      if (!dl) return;
      event.preventDefault();
      if (dl.dataset.sfbDl === 'glb') {
        downloadFile('shell-forehead-band.glb', shellForeheadBandGLB(values), 'model/gltf-binary');
      } else {
        downloadFile('shell-forehead-band.json', JSON.stringify({
          schema: 'ww-node-recipe-v1',
          id: 'shell-forehead-band',
          label: '贝片额带',
          parameters: values,
        }, null, 2), 'application/json');
      }
    }, { signal });

    viewer = mountViewer(stage, {
      root: stage,
      modelUrl: '/experience/profile-granddaughter.glb',
      staticPose: true,
      initialYaw: 28,
      portraitHeight: 1.15,
      target: new Vector3(0, 2.31, 0),
      prepareModel(model) {
        const hw = model.getObjectByName('headwear');
        if (hw) hw.visible = false;
        model.traverse(n => {
          if (n.isMesh && /^(LowBun\d*|_MeshInstance3D_8)$/.test(n.name)) n.visible = false;
        });
        head = model.getObjectByName('Head');
        rebuild();
      },
      pickSurface: {
        armed: () => stage.dataset.pickHead === 'true',
        targets: ['Head2', 'HairCap', 'HairPart'],
        accept(model, point) {
          const detail = coordinatesFromHeadLocal(head.worldToLocal(point.clone()));
          if (detail.elevation >= -25) stage.dispatchEvent(new CustomEvent('braid-attachment-pick', { detail }));
        },
      },
      onError: error => { stage.textContent = '预览加载失败：' + error.message; },
    });

    signal.addEventListener('abort', () => {
      release();
      viewer?.cleanup();
    }, { once: true });
  } catch (error) {
    if (!signal.aborted) stage.textContent = '预览加载失败：' + error.message;
  }
}
