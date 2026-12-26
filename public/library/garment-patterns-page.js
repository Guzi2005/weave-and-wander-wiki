import {nodeDownloads} from './asset-detail-ui.js';
import { breadcrumbHTML } from './breadcrumb.js';
import {
  fabricCatalog, homespuns,
  qipaoPalette,
  aoqunPalette,
  qipaoPresets,
  aoqunPresets,
  qipaoDefaults,
  qipaoSpecs,
  aoqunDefaults,
  aoqunSpecs,
  attachSmoothUnderbody,
  buildQipao,
  buildAoqun,
  updateGarmentPhysics,
  garmentPatternGLB,
} from './garment-patterns-model.js';

const escape = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function presetButtonsHTML(presets, currentId) {
  return `<div class="garment-preset-grid">${presets.map(p => {
    const dots = p.topColor
      ? [p.topColor, p.skirtColor, p.trimColor, p.liningColor]
      : [p.baseColor, p.pipingColor, p.frogColor];
    const dotsHTML = dots.map((hex, i) => `<i class="garment-preset-dot" data-preset-dot="${i}" data-hex="${escape(hex)}"></i>`).join('');
    return `<button type="button" class="garment-preset-btn" data-gp-preset="${escape(p.id)}" aria-pressed="${currentId === p.id}">
      <span class="garment-preset-dots" aria-hidden="true">${dotsHTML}</span>
      <span class="garment-preset-label">${escape(p.label)}</span>
    </button>`;
  }).join('')}</div>`;
}

function fabricSelectHTML(key, label, currentId, filterIds) {
  const options = filterIds
    .map(id => fabricCatalog[id])
    .filter(Boolean)
    .map(f => `<option value="${escape(f.id)}" ${f.id === currentId ? 'selected' : ''}>${escape(f.label)}</option>`)
    .join('');
  return `<div class="garment-fabric-row">
    <label>${label}<select data-gp="${key}">${options}</select></label>
    <img class="garment-fabric-thumb" data-gp-thumb="${key}" alt="${label}纹理预览" width="48" height="48">
  </div>`;
}

function colorField(key, label, value, palette) {
  const swatches = (palette || []).map(hex =>
    `<button type="button" class="modern-acc-swatch" data-gp-swatch="${key}" data-val="${hex}" title="${hex}" aria-label="${label} ${hex}" aria-pressed="${String(value).toLowerCase() === hex.toLowerCase()}"></button>`
  ).join('');
  return `<div class="modern-acc-color-row"><label>${label}<input type="color" data-gp="${key}" value="${escape(value)}"></label><div class="modern-acc-swatches">${swatches}</div></div>`;
}

function radioField(key, label, options, current) {
  const items = options.map(([val, text]) =>
    `<label class="modern-acc-radio"><input type="radio" name="gp-${key}" data-gp="${key}" value="${val}" ${current === val ? 'checked' : ''}><span>${text}</span></label>`
  ).join('');
  return `<div class="modern-acc-radios"><span>${label}</span><div>${items}</div></div>`;
}

function sliderField([key, label, min, max, step, unit], current) {
  const value = current ?? min;
  return `<label>${label}<input type="range" data-gp="${key}" min="${min}" max="${max}" step="${step}" value="${value}"><output data-gp-out="${key}">${value}${unit || ''}</output></label>`;
}

function disposeGroup(group) {
  if (!group) return;
  group.removeFromParent();
  const geometries = new Set();
  const materials = new Set();
  group.traverse(node => {
    if (!node.isMesh) return;
    if (node.geometry) geometries.add(node.geometry);
    for (const mat of [].concat(node.material || [])) {
      if (!mat) continue;
      // Do not dispose shared cached fabric textures here; only dispose uncached materials
      materials.add(mat);
    }
  });
  for (const g of geometries) g.dispose();
  for (const m of materials) m.dispose();
}

export function qipaoPage() {
  const d = qipaoDefaults;
  return `<article class="shell-band-page modern-acc-page garment-pattern-page">
    ${breadcrumbHTML(['服饰图鉴', '#/assets'], ['节点样式', '#/assets?type=nodes'], ['服装版型', '#/asset/node-garment-patterns'], '旗袍')}
    <header class="ap-detail-heading">
      <div class="ap-heading-copy">
        <h1>旗袍</h1>
        <p class="modern-acc-lead">民国风格元宝领右衽修身旗袍（提取版型）。采用包络裁片、前领圆弧元宝领、左右高开衩、右衽滚边与立体盘扣；支持朱红散点碎花绉绸及暗花织锦等布料生成贴图，并可微调开衩、腰省与裙长参数。</p>
      </div>
      ${nodeDownloads('data-gp-download', '/assets/models/republican_garments.blend')}
    </header>
    <div class="shell-band-editor modern-acc-editor">
      <div class="ap-stage" data-gp-stage="qipao"></div>
      <div class="modern-acc-controls">
        <fieldset>
          <legend>配色方案</legend>
          ${presetButtonsHTML(qipaoPresets.filter(p=>!fabricCatalog[p.fabric].pattern), d.preset)}
        </fieldset>
        <fieldset>
          <legend>布料图案与色彩微调</legend>
          ${fabricSelectHTML('fabric', '主身布料图案', d.fabric, ['qipao-floral-red', 'aoqun-brocade-ivory', 'aoqun-brocade-apricot', 'aoqun-brocade-royal', 'aoqun-brocade-ginger', 'plain', ...homespuns.map(f=>f.id)])}
          <div class="gp-homespun"><span>江南土布</span><div class="garment-preset-grid">
          ${homespuns.map(f=>`<button type="button" class="garment-preset-btn" data-gp-cloth="${f.id}" aria-pressed="false"><img src="${f.url}" width="48" height="48" alt="">${f.label}</button>`).join('')}
          </div><a data-gp-source hidden>查看织样与配方</a></div>
          ${colorField('baseColor', '主身染底色', d.baseColor, qipaoPalette.baseColor)}
          ${colorField('pipingColor', '滚边颜色', d.pipingColor, qipaoPalette.pipingColor)}
          ${colorField('frogColor', '盘扣颜色', d.frogColor, qipaoPalette.frogColor)}
        </fieldset>
        <fieldset>
          <legend>提取版型裁剪参数</legend>
          ${qipaoSpecs.map(spec => sliderField(spec, d[spec[0]])).join('')}
        </fieldset>
        <div class="modern-acc-actions">
          <button type="button" data-gp-reset>恢复默认参数</button>
        </div>
      </div>
    </div>
  </article>`;
}

export function aoqunPage() {
  const d = aoqunDefaults;
  return `<article class="shell-band-page modern-acc-page garment-pattern-page">
    ${breadcrumbHTML(['服饰图鉴', '#/assets'], ['节点样式', '#/assets?type=nodes'], ['服装版型', '#/asset/node-garment-patterns'], '民国袄裙')}
    <header class="ap-detail-heading">
      <div class="ap-heading-copy">
        <h1>民国袄裙</h1>
        <p class="modern-acc-lead">民国七分倒大袖短袄配高腰及踝提花筒裙（提取版型）。上袄带元宝领、圆弧下摆与撞色里袖镶边，下裙支持玄黑提花花卉裙襕与银灰竖纹暗花缎，复刻四组经典民国配色方案并可自由改色。</p>
      </div>
      ${nodeDownloads('data-gp-download', '/assets/models/republican_garments.blend')}
    </header>
    <div class="shell-band-editor modern-acc-editor">
      <div class="ap-stage" data-gp-stage="aoqun"></div>
      <div class="modern-acc-controls">
        <fieldset>
          <legend>配色方案（对照图鉴四款）</legend>
          ${presetButtonsHTML(aoqunPresets, d.preset)}
        </fieldset>
        <fieldset>
          <legend>布料图案与镶边配饰</legend>
          ${fabricSelectHTML('topFabric', '短袄面料', d.topFabric, ['aoqun-brocade-apricot', 'aoqun-brocade-ivory', 'aoqun-brocade-royal', 'aoqun-brocade-ginger', 'qipao-floral-red', 'plain'])}
          ${fabricSelectHTML('skirtFabric', '下裙面料', d.skirtFabric, ['aoqun-skirt-black-jacquard', 'aoqun-skirt-silver-stripe', 'plain'])}
          ${radioField('trimStyle', '袖口下摆缘饰', [['lace', '蕾丝花边'], ['piping', '双道镶滚']], d.trimStyle)}
          ${colorField('topColor', '短袄主色', d.topColor, aoqunPalette.topColor)}
          ${colorField('skirtColor', '筒裙主色', d.skirtColor, aoqunPalette.skirtColor)}
          ${colorField('trimColor', '缘饰 / 滚边色', d.trimColor, aoqunPalette.trimColor)}
          ${colorField('liningColor', '袖口里衬色', d.liningColor, aoqunPalette.liningColor)}
        </fieldset>
        <fieldset>
          <legend>提取版型裁剪参数</legend>
          ${aoqunSpecs.map(spec => sliderField(spec, d[spec[0]])).join('')}
        </fieldset>
        <div class="modern-acc-actions">
          <button type="button" data-gp-reset>恢复默认参数</button>
        </div>
      </div>
    </div>
  </article>`;
}

async function mountGarmentEditor(kind, root, signal) {
  const stage = root.querySelector('[data-gp-stage]');
  if (!stage) return;
  const isAoqun = kind === 'aoqun';
  const defaults = isAoqun ? aoqunDefaults : qipaoDefaults;
  const specs = isAoqun ? aoqunSpecs : qipaoSpecs;
  const presets = isAoqun ? aoqunPresets : qipaoPresets;
  const unitByKey = new Map(specs.map(([key, , , , , unit]) => [key, unit]));
  let params = { ...defaults };
  let avatar = null;
  let garment = null;
  let viewer = null;

  function syncUI() {
    for (const dot of root.querySelectorAll('.garment-preset-dot')) {
      if (dot.dataset.hex) dot.style.backgroundColor = dot.dataset.hex;
    }
    for (const btn of root.querySelectorAll('[data-gp-preset]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.gpPreset === params.preset));
    }
    for(const btn of root.querySelectorAll('[data-gp-cloth]'))btn.setAttribute('aria-pressed',String(btn.dataset.gpCloth===params.fabric));
    const source=root.querySelector('[data-gp-source]');
    if(source){
      const pattern=fabricCatalog[params.fabric]?.pattern;
      source.hidden=!pattern;
      if(pattern)source.href='#/asset/'+pattern;
    }
    for (const thumb of root.querySelectorAll('[data-gp-thumb]')) {
      const f = fabricCatalog[params[thumb.dataset.gpThumb]];
      if (f?.url) {
        thumb.src = f.url;
        thumb.hidden = false;
      } else {
        thumb.removeAttribute('src');
        thumb.hidden = true;
      }
    }
    for (const [key, val] of Object.entries(params)) {
      const inputs = root.querySelectorAll(`[data-gp="${key}"]`);
      for (const input of inputs) {
        if (input.type === 'radio') input.checked = input.value === val;
        else input.value = val;
      }
      const out = root.querySelector(`[data-gp-out="${key}"]`);
      if (out) out.textContent = `${val}${unitByKey.get(key) || ''}`;
      for (const btn of root.querySelectorAll(`[data-gp-swatch="${key}"]`)) {
        btn.style.backgroundColor = btn.dataset.val;
        btn.setAttribute('aria-pressed', String(btn.dataset.val.toLowerCase() === String(val).toLowerCase()));
      }
    }
  }

  syncUI();

  function rebuild() {
    if (!avatar) return;
    disposeGroup(garment);
    const onTextureReady = () => viewer?.invalidate();
    garment = isAoqun
      ? buildAoqun(params, { onTextureReady })
      : buildQipao(params, { onTextureReady });
    avatar.add(garment);
    viewer?.invalidate();
  }

  function applyPreset(presetId) {
    const preset = presets.find(p => p.id === presetId);
    if (!preset) return;
    params = { ...params, ...preset, preset: preset.id };
    syncUI();
    rebuild();
  }

  root.addEventListener('input', event => {
    const field = event.target;
    const key = field.dataset?.gp;
    if (!key) return;
    if (field.type === 'radio' && !field.checked) return;
    const val = field.type === 'range' ? field.valueAsNumber : field.value;
    params[key] = val;
    if (key === 'baseColor') params.useOriginalFabric = false;
    if (key === 'fabric') {
      params.preset='';
      const entry = fabricCatalog[val];
      if (entry && entry.id !== 'plain') {
        params.baseColor = entry.baseHex;
        params.useOriginalFabric = true;
      }
    }
    if (key === 'topColor') params.useOriginalTop = false;
    if (key === 'skirtColor') params.useOriginalSkirt = false;
    if (key === 'topFabric') {
      const entry = fabricCatalog[val];
      if (entry && entry.id !== 'plain') {
        params.topColor = entry.baseHex;
        params.useOriginalTop = true;
      }
    }
    if (key === 'skirtFabric') {
      const entry = fabricCatalog[val];
      if (entry && entry.id !== 'plain') {
        params.skirtColor = entry.baseHex;
        params.useOriginalSkirt = true;
      }
    }
    syncUI();
    rebuild();
  }, { signal });

  root.addEventListener('click', event => {
    const cloth=event.target.closest('[data-gp-cloth]');
    if(cloth){
      const field=root.querySelector('select[data-gp="fabric"]');
      field.value=cloth.dataset.gpCloth;
      field.dispatchEvent(new Event('input',{bubbles:true}));
      return;
    }
    const presetBtn = event.target.closest('[data-gp-preset]');
    if (presetBtn) {
      applyPreset(presetBtn.dataset.gpPreset);
      return;
    }
    const swatch = event.target.closest('[data-gp-swatch]');
    if (swatch) {
      const key = swatch.dataset.gpSwatch;
      params[key] = swatch.dataset.val;
      if (key === 'baseColor') {
        const entry = fabricCatalog[params.fabric];
        params.useOriginalFabric = Boolean(entry && swatch.dataset.val.toLowerCase() === entry.baseHex.toLowerCase());
      }
      if (key === 'topColor') {
        const entry = fabricCatalog[params.topFabric];
        params.useOriginalTop = Boolean(entry && swatch.dataset.val.toLowerCase() === entry.baseHex.toLowerCase());
      }
      if (key === 'skirtColor') {
        const entry = fabricCatalog[params.skirtFabric];
        params.useOriginalSkirt = Boolean(entry && swatch.dataset.val.toLowerCase() === entry.baseHex.toLowerCase());
      }
      syncUI();
      rebuild();
      return;
    }
    if (event.target.closest('[data-gp-reset]')) {
      params = { ...defaults };
      syncUI();
      rebuild();
      return;
    }
    const dl = event.target.closest('[data-gp-download]');
    if (dl) {
      event.preventDefault();
      const format = dl.dataset.gpDownload;
      const isGlb = format === 'glb';
      const payload = isGlb
        ? garmentPatternGLB(kind, params)
        : JSON.stringify({
            schema: 'ww-node-recipe-v1',
            id: kind,
            label: isAoqun ? '民国袄裙' : '旗袍',
            model: kind,
            parameters: params,
          }, null, 2);
      const blob = new Blob([payload], { type: isGlb ? 'model/gltf-binary' : 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${kind}.${isGlb ? 'glb' : 'json'}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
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
      initialYaw: -14,
      portraitHeight: 2.45,
      target: new Vector3(0, 1.32, 0),
      prepareModel(model) {
        avatar = model;
        attachSmoothUnderbody(model);
        rebuild();
      },
      onFrame: (delta, _yaw, turn) => updateGarmentPhysics(garment, delta, turn),
      onError: error => { stage.textContent = '预览加载失败：' + error.message; },
    });
    signal.addEventListener('abort', () => {
      disposeGroup(garment);
      garment = null;
      viewer?.cleanup();
    }, { once: true });
  } catch (error) {
    if (!signal.aborted) stage.textContent = '预览加载失败：' + error.message;
  }
}

export function mountQipao(root, signal) {
  return mountGarmentEditor('qipao', root, signal);
}

export function mountAoqun(root, signal) {
  return mountGarmentEditor('aoqun', root, signal);
}
