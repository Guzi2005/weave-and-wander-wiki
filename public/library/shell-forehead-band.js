import {bandMetadata,bandNotes,bandTags} from './shell-forehead-catalog.js';
import {collarProfile} from './avatar-jewelry.js';
import {nodeDownloads} from './asset-detail-ui.js';
import { breadcrumbHTML } from './breadcrumb.js';
import { mountPlacement, placementControls } from './braid-position-ui.js';
import { coordinatesFromHeadLocal, placementMatrix } from './braid-placement.js';
import {
  buildShellForeheadBand,
  shellForeheadBandDefaults,
  shellForeheadBandGLB,
} from './shell-forehead-band-model.js';

function downloadFile(filename, payload, type) {
  const blob = new Blob([payload], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function shellForeheadBandPage(params,record) {
  const d = shellForeheadBandDefaults;
  const neck=params?.get('wear')==='necklace';
  return `<article class="shell-band-page modern-acc-page">
    ${breadcrumbHTML(['服饰图鉴', '#/assets'], ['节点样式', '#/assets?type=nodes'], ['绑带：头带，发带，腰带等', '#/asset/node-headbands'], '贝片额带')}
    <header class="ap-detail-heading">
      <div class="ap-heading-copy">
        <h1>贝片额带</h1>
        <div class="mp-asset-links">${bandTags()}</div>
      </div>
      ${nodeDownloads('data-sfb-dl')}
    </header>
    <div class="sfb-views"><div role="group" aria-label="佩戴方式">
      <button type="button" data-wear="forehead" aria-pressed="${!neck}">额带</button>
      <button type="button" data-wear="necklace" aria-pressed="${neck}">项链</button>
    </div><div role="group" aria-label="观察角度">
      <button type="button" data-inspect-band="front">佩戴全貌</button>
      <button type="button" data-inspect-band="stitch">穿孔细节</button>
      <button type="button" data-inspect-band="back">绳结与缠线</button>
    </div></div>
    <div class="shell-band-editor sfb-editor">
      <div class="ap-stage" data-portrait></div><div class="headwear-frame" aria-hidden="true"></div>
      <fieldset>
        <legend>贝片与绳线</legend>
        <p class="sfb-how" aria-live="polite"></p>
        <label>贝片数量 <input type="range" data-sfb="count" min="24" max="72" step="1" value="${d.count}"><output>${d.count} 片</output></label>
        <label>贝片长度 <input type="range" data-sfb="plaqueHeight" min="1.2" max="2.6" step="0.05" value="${d.plaqueHeight}"><output>${d.plaqueHeight} cm</output></label>
        <label>贝片宽度 <input type="range" data-sfb="plaqueWidth" min="0.5" max="1.3" step="0.05" value="${d.plaqueWidth}"><output>${d.plaqueWidth} cm</output></label>
        <label>叠瓦密合度 <input type="range" data-sfb="overlap" min="0.05" max="0.45" step="0.01" value="${d.overlap}"><output>${Math.round(d.overlap * 100)}%</output></label>
        <label data-on-head>额前弧包角 <input type="range" data-sfb="arcSpan" min="150" max="260" step="2" value="${d.arcSpan}"><output>${d.arcSpan}°</output></label>
        <label data-on-neck hidden>胸前垂度 <input type="range" data-sfb="drop" min=".26" max=".49" step=".005" value="${d.drop}"><output>${Math.round(d.drop/.395*100)}%</output></label>
        <label>鹦鹉螺贝片色 <input type="color" data-sfb="shellColor" value="${d.shellColor}"></label>
        <label>树皮纤维绳色 <input type="color" data-sfb="cordColor" value="${d.cordColor}"></label>
        <label>红色植物纤维 <input type="color" data-sfb="redFiberColor" value="${d.redFiberColor}"></label>
        ${placementControls('佩戴位置', '')}
      </fieldset>
    </div>
    ${bandMetadata(record)}
    ${bandNotes(true)}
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
    let spine,profile,frame;
    const trim=[];
    const values = { ...shellForeheadBandDefaults, wear:root.querySelector('[data-wear][aria-pressed=true]').dataset.wear };
    const neck=()=>values.wear==='necklace';
    const target=()=>new Vector3(0,neck()?1.94:2.26,0);
    function controls(){
      for(const button of root.querySelectorAll('[data-wear]'))button.setAttribute('aria-pressed',String(button.dataset.wear===values.wear));
      for(const el of root.querySelectorAll('[data-on-head],.braid-placement'))el.hidden=neck();
      root.querySelector('[data-on-neck]').hidden=!neck();
      root.querySelector('.sfb-how').textContent=neck()?'古古亚兰吉女性与部分邻近语群男性的戴法。':'古古亚兰吉男性的戴法。';
    }
    controls();
    function inspect(view){
      if(!viewer||!viewer.state.modelReady)return;
      const rear=view==='back',close=view==='stitch';
      const y=rear?(neck()?1.825:2.17):close?(neck()?1.96-values.drop:2.385):target().y;
      const height=rear?(neck() ? .48 : .64):close ? .22 : neck()?1.32:.95;
      const yaw=rear?154:close?8:neck()?14:28;
      viewer.setPortraitFrame(height,new Vector3(0,y,0),yaw,{center:true,fit:true,minWidth:rear?.56:close?.28:.92});
    }

    function place() {
      if (!band) return;
      if(!neck())placementMatrix({ style: 'forehead', ...placement.parameters() }).decompose(band.position, band.quaternion, band.scale);
      viewer?.invalidate();
    }

    const placement = mountPlacement(root, signal, place);
    placement.reset('forehead');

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
      for(const mesh of trim)mesh.visible=!neck();
      band = buildShellForeheadBand(values,profile);
      (neck()?spine:head).add(band);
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
        else if (key === 'drop') out.textContent = `${Math.round(values.drop/.395*100)}%`;
        else if (key === 'arcSpan') out.textContent = `${values[key]}°`;
        else if (key === 'plaqueHeight' || key === 'plaqueWidth') out.textContent = `${values[key]} cm`;
      }
      cancelAnimationFrame(frame);frame=requestAnimationFrame(rebuild);
    }, { signal });

    root.addEventListener('click', event => {
      const mode=event.target.closest('[data-wear]')?.dataset.wear;
      if(mode && values.wear!==mode){
        if(stage.dataset.pickHead==='true')root.querySelector('[data-pick-root]').click();
        values.wear=mode;
        const [route,query]=location.hash.split('?'),params=new URLSearchParams(query);
        if(neck())params.set('wear','necklace');else params.delete('wear');
        history.replaceState(history.state,'',route+(params.size?'?'+params:''));
        controls();rebuild();inspect('front');
        return;
      }
      const view=event.target.closest('[data-inspect-band]')?.dataset.inspectBand;
      if(view){inspect(view);return;}
      const dl = event.target.closest('[data-sfb-dl]');
      if (!dl) return;
      event.preventDefault();
      if (dl.dataset.sfbDl === 'glb') {
        downloadFile(neck()?'shell-necklace.glb':'shell-forehead-band.glb', shellForeheadBandGLB(values,profile), 'model/gltf-binary');
      } else {
        downloadFile(neck()?'shell-necklace.json':'shell-forehead-band.json', JSON.stringify({
          schema: 'ww-node-recipe-v1',
          id: 'shell-forehead-band',
          record_id:'WW-AM-SHELL-BAND',
          label: neck()?'贝片项链':'贝片额带',
          parameters: neck()?values:{...values,...placement.parameters()},
        }, null, 2), 'application/json');
      }
    }, { signal });

    viewer = mountViewer(stage, {
      root: stage,
      modelUrl: '/experience/profile-granddaughter.glb',
      staticPose: true,
      initialYaw: neck()?14:28,
      portraitArea: root.querySelector('.headwear-frame'),
      portraitHeight: neck()?1.32:.95,
      portraitMinWidth: .92,
      target:target(),
      onFrame:(delta,yaw,turn,{reset})=>band?.userData.advance(delta,turn,reset),
      prepareModel(model) {
        const hw = model.getObjectByName('headwear');
        if (hw) hw.visible = false;
        model.traverse(n => {
          if (n.isMesh && /^(LowBun\d*|_MeshInstance3D_8)$/.test(n.name)) n.visible = false;
        });
        head = model.getObjectByName('Head');
        spine = model.getObjectByName('Spine');
        model.traverseVisible(n=>{if(/^(Petal\d+|FlowerCenter|Button\d+)$/.test(n.name))trim.push(n)});
        profile=collarProfile(model,spine);
        rebuild();
      },
      pickSurface: {
        armed: () => !neck() && stage.dataset.pickHead === 'true',
        targets: ['Head2', 'HairCap'],
        accept(model, point) {
          const detail = coordinatesFromHeadLocal(head.worldToLocal(point.clone()));
          if (detail.elevation >= -25) stage.dispatchEvent(new CustomEvent('braid-attachment-pick', { detail }));
        },
      },
      onError: error => { stage.textContent = '预览加载失败：' + error.message; },
    });

    signal.addEventListener('abort', () => {
      cancelAnimationFrame(frame);
      release();
      viewer?.cleanup();
    }, { once: true });
  } catch (error) {
    if (!signal.aborted) stage.textContent = '预览加载失败：' + error.message;
  }
}
