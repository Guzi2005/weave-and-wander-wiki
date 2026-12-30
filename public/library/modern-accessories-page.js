import {eyewear,eyeFields,disabledEyeField,defaultsFor} from './eyewear.js';
import {readerUser} from './account-permissions.js';
import {eyewearIcon} from './eyewear-icons.js';
import {updateEyewear} from './eyewear-model.js';
import {nodeDownloads} from './asset-detail-ui.js';
import { breadcrumbHTML } from './breadcrumb.js';
import {
  modernAccessoryPalette,
  staffBadgeDefaults,
  staffBadgeSpecs,
  buildGlasses, glassesSpecs,
  armbandDefaults,
  armbandSpecs,
  buildStaffBadge,
  updateBadgePhysics,
  buildArmband,
  modernAccessoryGLB,
} from './modern-accessories-model.js';

const escape = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function colorField(key, label, value, palette) {
  const swatches = (palette || []).map(hex =>
    `<button type="button" class="modern-acc-swatch" data-acc-swatch="${key}" data-val="${hex}" title="${hex}" aria-label="${label} ${hex}" aria-pressed="${String(value).toLowerCase() === hex.toLowerCase()}"></button>`
  ).join('');
  return `<div class="modern-acc-color-row modern-acc-color-aligned"><span class="modern-acc-field-label">${label}</span><div class="modern-acc-swatches">${swatches}</div><input type="color" class="modern-acc-color-input" data-acc="${key}" value="${escape(value)}" aria-label="${label}"></div>`;
}

function radioField(key, label, options, current) {
  const items = options.map(([val, text]) =>
    `<label class="modern-acc-seg"><input type="radio" name="acc-${key}" data-acc="${key}" value="${val}" ${current === val ? 'checked' : ''}><span>${text}</span></label>`
  ).join('');
  return `<div class="modern-acc-radios"><span class="modern-acc-field-label">${label}</span><div class="modern-acc-switch" role="radiogroup" aria-label="${label}">${items}</div></div>`;
}

function sliderField([key, label, min, max, step, unit], current) {
  const value = current ?? min;
  return `<label class="modern-acc-range-row"><span class="modern-acc-field-label">${label}</span><input type="range" data-acc="${key}" min="${min}" max="${max}" step="${step}" value="${value}"><output data-acc-out="${key}">${value}${unit || ''}</output></label>`;
}

function disposeAccessory(group) {
  if (!group) return;
  group.removeFromParent();
  const geometries = new Set();
  const materials = new Set();
  group.traverse(node => {
    if (!node.isMesh) return;
    if (node.geometry) geometries.add(node.geometry);
    for (const mat of [].concat(node.material || [])) {
      if (!mat) continue;
      if (mat.map) mat.map.dispose();
      materials.add(mat);
    }
  });
  for (const g of geometries) g.dispose();
  for (const m of materials) m.dispose();
}

export function staffBadgePage() {
  const d = staffBadgeDefaults;
  return `<article class="shell-band-page modern-acc-page">
    ${breadcrumbHTML(['服饰图鉴', '#/assets'], ['节点样式', '#/assets?type=nodes'], ['现代配饰', '#/asset/node-modern-accessories'], '工牌')}
    <header class="ap-detail-heading">
      <div class="modern-acc-title-row">
        <h1>工牌</h1>
        <span class="modern-acc-admin-pill">管理员only</span>
      </div>
      ${nodeDownloads('data-acc-download', '/assets/models/modern_accessories.blend')}
    </header>
    <div class="shell-band-editor modern-acc-editor">
      <div class="ap-stage" data-acc-stage="staff-badge"></div>
      <div class="modern-acc-controls">
        <fieldset>
          <legend>版式与卡面文本</legend>
          ${radioField('orientation', '卡面方向', [['vertical', '竖版'], ['horizontal', '横版']], d.orientation)}
          <label>卡面称谓 <input type="text" data-acc="badgeTitle" maxlength="10" value="${escape(d.badgeTitle)}"></label>
          <label>职务副标 <input type="text" data-acc="badgeRole" maxlength="12" value="${escape(d.badgeRole)}"></label>
        </fieldset>
        <fieldset>
          <legend>挂带与卡套配色</legend>
          ${colorField('lanyardColor', '挂绳颜色', d.lanyardColor, modernAccessoryPalette.lanyardColor)}
          ${colorField('holderColor', '卡套颜色', d.holderColor, modernAccessoryPalette.holderColor)}
          ${colorField('cardAccent', '卡面主题色', d.cardAccent, modernAccessoryPalette.cardAccent)}
          ${colorField('claspColor', '扣件金属色', d.claspColor, modernAccessoryPalette.claspColor)}
        </fieldset>
        <fieldset>
          <legend>佩挂几何参数</legend>
          ${staffBadgeSpecs.map(spec => sliderField(spec, d[spec[0]])).join('')}
        </fieldset>
        <div class="modern-acc-actions">
          <button type="button" data-acc-reset>恢复默认参数</button>
        </div>
      </div>
    </div>
  </article>`;
}

export function armbandPage() {
  const d = armbandDefaults;
  return `<article class="shell-band-page modern-acc-page">
    ${breadcrumbHTML(['服饰图鉴', '#/assets'], ['节点样式', '#/assets?type=nodes'], ['现代配饰', '#/asset/node-modern-accessories'], '袖章')}
    <header class="ap-detail-heading">
      <div class="modern-acc-title-row">
        <h1>袖章</h1>
        <span class="modern-acc-admin-pill">管理员only</span>
      </div>
      ${nodeDownloads('data-acc-download', '/assets/models/modern_accessories.blend')}
    </header>
    <div class="shell-band-editor modern-acc-editor">
      <div class="ap-stage" data-acc-stage="armband"></div>
      <div class="modern-acc-controls">
        <fieldset>
          <legend>佩戴与款式</legend>
          ${radioField('side', '佩戴位置', [['left', '左臂'], ['right', '右臂'], ['both', '双臂']], d.side)}
          ${radioField('style', '织带式样', [['plain', '纯色款'], ['stripe', '双条纹'], ['emblem', '徽章款']], d.style)}
          ${radioField('pin', '别针', [['on', '加别针'], ['off', '不加别针']], d.pin)}
        </fieldset>
        <fieldset>
          <legend>布料与饰边配色</legend>
          ${colorField('armbandColor', '袖章底色', d.armbandColor, modernAccessoryPalette.armbandColor)}
          ${colorField('trimColor', '饰边配色', d.trimColor, modernAccessoryPalette.trimColor)}
        </fieldset>
        <fieldset>
          <legend>袖围与高度参数</legend>
          ${armbandSpecs.map(spec => sliderField(spec, d[spec[0]])).join('')}
        </fieldset>
        <div class="modern-acc-actions">
          <button type="button" data-acc-reset>恢复默认参数</button>
        </div>
      </div>
    </div>
  </article>`;
}

// Use the shared footnote renderer and the same source data as the image record.
export function eyeCitation(record,fragment,history=false){
  const ref=history&&record.citations?.length?record.citations[0]:record.source;
  if(!ref?.url)return '';
  const source={id:record.id+'-'+(history?'history':'object'),title:[ref.author,ref.title].filter(Boolean).join(' · '),url:ref.url,locator:''};
  return `<sup data-section-cite="${escape(JSON.stringify(source))}" data-fragment="${escape(fragment)}"></sup>`;
}

export function glassesPage(entry=eyewear[0],record) {
  const d=defaultsFor(entry.shape);
  const links=eyewear.map(item=>{
    return `<a href="#/asset/node-${item.id}" data-acc="frameShape" aria-current="${item.id===entry.id?'page':'false'}" title="${item.label}">
      ${eyewearIcon(item.shape)}<span>${item.label.split(' · ')[0]}</span></a>`;
  }).join('');
  return `<article class="shell-band-page modern-acc-page eyewear-page">
    ${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['眼镜','#/asset/node-eyewear'],entry.label)}
    <header class="ap-detail-heading"><h1>${entry.label}</h1>${nodeDownloads('data-acc-download')}</header>
    <div class="shell-band-editor modern-acc-editor">
      <div class="ap-stage" data-acc-stage="glasses" data-eyewear="${entry.id}"></div>
      <div class="modern-acc-controls">
        <nav class="eye-shapes" aria-label="眼镜款式">${links}</nav>
        ${eyeFields(d,{
          choices:([k,title,items])=>radioField(k,title,items,d[k]),
          colors:([k,title,items])=>colorField(k,title,d[k],items),
          specs:spec=>sliderField(spec,d[spec[0]])
        })}
        <div class="modern-acc-actions"><button type="button" data-acc-reset>恢复默认参数</button></div>
      </div>
    </div>
    ${entry.record&&record?`<section class="ap-detail-section" data-ai-section="node-${entry.id}:notes" data-content-origin="original-edited" data-origin-url="${escape(record.source.url)}"><h2>形制与佩戴</h2>
      <p>${entry.era}。${eyeCitation(record,entry.era,entry.shape!=='snow')}</p>
      <p>${entry.description}${eyeCitation(record,entry.description)}</p>
      ${entry.modelNote?`<p>${escape(entry.modelNote)}</p>`:''}
      <p><a href="#/asset/${entry.record}">查看影像与著录</a></p>
    </section>`:''}
  </article>`;
}

export function mountGlasses(root,signal) {
  return mountAccessoryEditor('glasses',root,signal);
}

async function mountAccessoryEditor(kind, root, signal) {
  const stage = root.querySelector('[data-acc-stage]');
  if (!stage) return;
  const isBadge = kind === 'staff-badge';
  const isGlasses = kind === 'glasses';
  const entry = eyewear.find(item=>item.id===stage.dataset.eyewear);
  const defaults = isGlasses ? defaultsFor(entry.shape) : isBadge ? staffBadgeDefaults : armbandDefaults;
  const specs = isGlasses ? glassesSpecs : isBadge ? staffBadgeSpecs : armbandSpecs;
  const unitByKey = new Map(specs.map(([key, , , , , unit]) => [key, unit]));
  let params = { ...defaults, attachMode: 'world' };
  let avatar = null;
  let accessory = null;
  let viewer = null;

  function syncUI() {
    if(entry)for(const field of root.querySelectorAll('[data-eye-field]')){
      field.disabled=disabledEyeField(field.dataset.eyeField,params);
    }
    for (const [key, val] of Object.entries(params)) {
      if(key==='frameShape')continue;
      const inputs = root.querySelectorAll(`[data-acc="${key}"]`);
      for (const input of inputs) {
        if (input.type === 'radio') input.checked = input.value === val;
        else input.value = val;
      }
      const out = root.querySelector(`[data-acc-out="${key}"]`);
      if (out) out.textContent = `${val}${unitByKey.get(key) || ''}`;
      root.querySelectorAll(`[data-acc-swatch="${key}"]`).forEach(btn => {
        btn.style.backgroundColor = btn.dataset.val;
        btn.setAttribute('aria-pressed', String(btn.dataset.val.toLowerCase() === String(val).toLowerCase()));
      });
    }
  }

  syncUI();

  function rebuild() {
    if (!avatar) return;
    disposeAccessory(accessory);
    const head = isGlasses && avatar.getObjectByName('Head');
    accessory = isGlasses ? buildGlasses({ ...params, attachMode: head ? 'bone' : 'world' }) : isBadge
      ? buildStaffBadge({ ...params, onTextureUpdate: () => viewer?.invalidate() })
      : buildArmband(params);
    (head || avatar).add(accessory);
    viewer?.invalidate();
  }

  async function syncAdminSessionAvatar() {
    if (!isBadge || typeof fetch !== 'function' || signal.aborted) return;
    try {
      const res = await fetch('/api/auth/session', { cache: 'no-store', signal });
      if (!res.ok || signal.aborted) return;
      const data = await res.json();
      const user = readerUser(data?.user);
      if (!user || user.role !== 'admin' || signal.aborted) return;
      const nextAvatar = user.avatar || '';
      if (params.avatarUrl !== nextAvatar) {
        params.avatarUrl = nextAvatar;
        if (accessory?.userData?.updateBadgeAvatar) {
          accessory.userData.updateBadgeAvatar(nextAvatar);
        } else {
          rebuild();
        }
      }
    } catch {
      // Offline / static build: keep fallback emblem
    }
  }

  if (isBadge) {
    void syncAdminSessionAvatar();
    globalThis.addEventListener?.('focus', () => void syncAdminSessionAvatar(), { signal });
    globalThis.document?.addEventListener?.('visibilitychange', () => {
      if (globalThis.document.visibilityState === 'visible') void syncAdminSessionAvatar();
    }, { signal });
  }

  root.addEventListener('input', event => {
    const field = event.target;
    const key = field.dataset?.acc;
    if (!key) return;
    if (field.type === 'radio' && !field.checked) return;
    params[key] = field.type === 'range' ? field.valueAsNumber : field.value;
    syncUI();
    rebuild();
  }, { signal });

  root.addEventListener('click', event => {
    const swatch = event.target.closest('[data-acc-swatch]');
    if (swatch) {
      const key = swatch.dataset.accSwatch;
      params[key] = swatch.dataset.val;
      syncUI();
      rebuild();
      return;
    }
    if (event.target.closest('[data-acc-reset]')) {
      const preservedAvatar = params.avatarUrl || '';
      params = { ...defaults, ...(isBadge ? {avatarUrl:preservedAvatar} : {}), attachMode: 'world' };
      syncUI();
      rebuild();
      return;
    }
    const dl = event.target.closest('[data-acc-download]');
    if (dl) {
      event.preventDefault();
      const format = dl.dataset.accDownload;
      const isGlb = format === 'glb';
      const payload = isGlb
        ? modernAccessoryGLB(kind, { ...params, attachMode: 'world' })
        : JSON.stringify({
            schema: 'ww-node-recipe-v1',
            id: entry?.id ?? kind,
            ...(entry?{group:'eyewear',record_id:entry.record}:{}),
            label: isGlasses ? entry.label : isBadge ? '工牌' : '袖章',
            model: isBadge ? 'staff_badge' : (entry?.id ?? kind),
            parameters: params,
          }, null, 2);
      const blob = new Blob([payload], { type: isGlb ? 'model/gltf-binary' : 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${entry?.id ?? kind}.${isGlb ? 'glb' : 'json'}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      const menu = dl.closest('details');
      if (menu) menu.open = false;
      return;
    }
    const blendDl = event.target.closest('.ap-download-menu a[download]');
    if (blendDl) {
      const menu = blendDl.closest('details');
      if (menu) menu.open = false;
    }
  }, { signal });

  try {
    const [{ mountViewer }, { Vector3, HemisphereLight, DirectionalLight }] = await Promise.all([
      import('../viewer.js'),
      import('../vendor/three/build/three.module.js'),
    ]);
    if (signal.aborted) return;
    viewer = mountViewer(stage, {
      root: stage,
      modelUrl: '/experience/profile-granddaughter.glb',
      allowStatic: true,
      staticPose: true,
      initialYaw: isGlasses ? 12 : isBadge ? -8 : 26,
      portraitHeight: isGlasses ? .75 : 1.05,
      target: isGlasses ? new Vector3(0, 2.27, .05) : new Vector3(0, 1.62, 0),
      prepareModel(model) {
        model.traverse(node => {
          if (!node.isMesh) return;
          if (/^PreviewThigh/i.test(node.name)) {
            node.visible = false;
            return;
          }
          for (const m of [].concat(node.material || [])) {
            if (m) m.toneMapped = false;
          }
        });
        if(isGlasses){
          const key=new DirectionalLight(0xfffaf4,1.8);
          key.position.set(-2,4,3);
          model.add(new HemisphereLight(0xfff9ef,0xbac5c4,2),key);
        }
        avatar = model;
        rebuild();
      },
      onFrame: isGlasses ? (dt,_yaw,turn)=>updateEyewear(accessory,dt,turn) : isBadge ? (delta, _yaw, turn) => updateBadgePhysics(accessory, delta, turn) : undefined,
      onError: error => { stage.textContent = '预览加载失败：' + error.message; },
    });
    signal.addEventListener('abort', () => {
      disposeAccessory(accessory);
      accessory = null;
      viewer?.cleanup();
    }, { once: true });
  } catch (error) {
    if (!signal.aborted) stage.textContent = '预览加载失败：' + error.message;
  }
}

export function mountStaffBadge(root, signal) {
  return mountAccessoryEditor('staff-badge', root, signal);
}

export function mountArmband(root, signal) {
  return mountAccessoryEditor('armband', root, signal);
}
