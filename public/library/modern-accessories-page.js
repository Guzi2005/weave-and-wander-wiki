import { breadcrumbHTML } from './breadcrumb.js';
import { lineIcon } from './line-icons.js?v=download-types';
import {
  modernAccessoryPalette,
  staffBadgeDefaults,
  staffBadgeSpecs,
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

function downloadMenuHTML() {
  return `<details class="ap-download-menu modern-acc-download-menu">
    <summary class="ap-download-icon modern-acc-download-circle" aria-label="下载" title="下载">${lineIcon('download')}</summary>
    <div class="ap-download-options">
      <a href="#" data-acc-download="glb">${lineIcon('download-model')}<span>下载模型 .glb</span></a>
      <a href="#" data-acc-download="json">${lineIcon('download-recipe')}<span>下载配方 .json</span></a>
      <a href="/assets/models/modern_accessories.blend" download>${lineIcon('download')}<span>Blender 源文件</span></a>
    </div>
  </details>`;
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
      ${downloadMenuHTML()}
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
      ${downloadMenuHTML()}
    </header>
    <div class="shell-band-editor modern-acc-editor">
      <div class="ap-stage" data-acc-stage="armband"></div>
      <div class="modern-acc-controls">
        <fieldset>
          <legend>佩戴与款式</legend>
          ${radioField('side', '佩戴位置', [['left', '左臂'], ['right', '右臂'], ['both', '双臂']], d.side)}
          ${radioField('style', '织带式样', [['plain', '纯色款'], ['stripe', '双条纹'], ['emblem', '徽章款']], d.style)}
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

async function mountAccessoryEditor(kind, root, signal) {
  const stage = root.querySelector('[data-acc-stage]');
  if (!stage) return;
  const isBadge = kind === 'staff-badge';
  const defaults = isBadge ? staffBadgeDefaults : armbandDefaults;
  const specs = isBadge ? staffBadgeSpecs : armbandSpecs;
  const unitByKey = new Map(specs.map(([key, , , , , unit]) => [key, unit]));
  let params = { ...defaults, attachMode: 'world' };
  let avatar = null;
  let accessory = null;
  let viewer = null;

  function syncUI() {
    for (const [key, val] of Object.entries(params)) {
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
    accessory = isBadge
      ? buildStaffBadge({ ...params, onTextureUpdate: () => viewer?.invalidate() })
      : buildArmband(params);
    avatar.add(accessory);
    viewer?.invalidate();
  }

  async function syncAdminSessionAvatar() {
    if (!isBadge || typeof fetch !== 'function' || signal.aborted) return;
    try {
      const res = await fetch('/api/auth/session', { cache: 'no-store', signal });
      if (!res.ok || signal.aborted) return;
      const data = await res.json();
      const user = data?.user;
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
      params = { ...defaults, avatarUrl: preservedAvatar, attachMode: 'world' };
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
            id: kind,
            label: isBadge ? '工牌' : '袖章',
            model: isBadge ? 'staff_badge' : 'armband',
            parameters: params,
          }, null, 2);
      const blob = new Blob([payload], { type: isGlb ? 'model/gltf-binary' : 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${kind}.${isGlb ? 'glb' : 'json'}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      const menu = dl.closest('details');
      if (menu) menu.open = false;
      return;
    }
    const blendDl = event.target.closest('.modern-acc-download-menu a[download]');
    if (blendDl) {
      const menu = blendDl.closest('details');
      if (menu) menu.open = false;
    }
  }, { signal });

  try {
    const [{ mountViewer }, { Vector3 }] = await Promise.all([
      import('../viewer.js'),
      import('../vendor/three/build/three.module.js'),
    ]);
    if (signal.aborted) return;
    viewer = mountViewer(stage, {
      root: stage,
      modelUrl: '/experience/profile-granddaughter.glb',
      allowStatic: true,
      staticPose: true,
      initialYaw: isBadge ? -8 : 26,
      portraitHeight: 1.05,
      target: new Vector3(0, 1.62, 0),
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
        avatar = model;
        rebuild();
      },
      onFrame: isBadge ? (delta, _yaw, turn) => updateBadgePhysics(accessory, delta, turn) : undefined,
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
