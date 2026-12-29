import {stopperGeometry} from './cord-knot.js';
import * as T from '../vendor/three/build/three.module.js';

const tau = Math.PI * 2;
const clamp = T.MathUtils.clamp;
const lerp = T.MathUtils.lerp;
const smoothstep = T.MathUtils.smoothstep;
const num = (v, fallback, min, max) => clamp(Number.isFinite(Number(v)) ? Number(v) : fallback, min, max);
const isHex = s => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);

import {ballFlowers,fromBallFlower} from '../experience/plaid/ball-flower.js';
import {makeTile,threadCount} from '../experience/plaid/weave.js';

export const homespuns=ballFlowers.map(row=>{
  const width=threadCount(row.warp,false)/row.draft.ends;
  const height=threadCount(row.weft,false)/row.draft.picks;
  return {id:row.preset,label:row.title,url:row.cover,pattern:row.id,baseHex:row.warp[0].color,
    repeatX:80/width,repeatY:96/height,borderBottom:false};
});
export const fabricCatalog = {
  ...Object.fromEntries(homespuns.map(f=>[f.id,f])),
  'qipao-floral-red': {
    id: 'qipao-floral-red',
    label: '朱红散点碎花绉绸',
    url: '/assets/node-styles/fabrics/qipao-floral-red.webp',
    baseHex: '#9a272a',
    repeatX: 2.4,
    repeatY: 2.2,
    borderBottom: false,
  },
  'aoqun-brocade-apricot': {
    id: 'aoqun-brocade-apricot',
    label: '杏黄织锦云花缎',
    url: '/assets/node-styles/fabrics/aoqun-brocade-apricot.webp',
    baseHex: '#e1a333',
    repeatX: 2.2,
    repeatY: 1.8,
    borderBottom: false,
  },
  'aoqun-brocade-ivory': {
    id: 'aoqun-brocade-ivory',
    label: '米白暗花织锦缎',
    url: '/assets/node-styles/fabrics/aoqun-brocade-ivory.webp',
    baseHex: '#efeadd',
    repeatX: 2.2,
    repeatY: 1.8,
    borderBottom: false,
  },
  'aoqun-brocade-royal': {
    id: 'aoqun-brocade-royal',
    label: '宝蓝凤尾牡丹织锦',
    url: '/assets/node-styles/fabrics/aoqun-brocade-royal.webp',
    baseHex: '#1b40a6',
    repeatX: 2.2,
    repeatY: 1.8,
    borderBottom: false,
  },
  'aoqun-brocade-ginger': {
    id: 'aoqun-brocade-ginger',
    label: '姜黄横纹暗花锦',
    url: '/assets/node-styles/fabrics/aoqun-brocade-ginger.webp',
    baseHex: '#c89a2c',
    repeatX: 2.4,
    repeatY: 2.0,
    borderBottom: false,
  },
  'aoqun-skirt-black-jacquard': {
    id: 'aoqun-skirt-black-jacquard',
    label: '玄黑提花花卉裙襕',
    url: '/assets/node-styles/fabrics/aoqun-skirt-black-jacquard.webp',
    baseHex: '#191b1e',
    repeatX: 3.0,
    repeatY: 1.0,
    borderBottom: true,
  },
  'aoqun-skirt-silver-stripe': {
    id: 'aoqun-skirt-silver-stripe',
    label: '银灰竖纹提花缎',
    url: '/assets/node-styles/fabrics/aoqun-skirt-silver-stripe.webp',
    baseHex: '#bcc6c1',
    repeatX: 2.6,
    repeatY: 2.0,
    borderBottom: false,
  },
  plain: {
    id: 'plain',
    label: '纯色素缎（无花纹）',
    url: '',
    baseHex: '#ffffff',
    repeatX: 1.0,
    repeatY: 1.0,
    borderBottom: false,
  },
};

export const qipaoPalette = {
  baseColor: ['#9c292b', '#28475c', '#2c4c3f', '#f0ece0', '#5b3248', '#222428'],
  pipingColor: ['#3d191b', '#ece4d2', '#d9c08a', '#6d9e89', '#1c1d21'],
  frogColor: ['#263532', '#7e5d38', '#ece4d2', '#a84438', '#1b1d20'],
};

export const aoqunPalette = {
  topColor: ['#e1a333', '#efeadd', '#1b40a6', '#c89a2c', '#8c3b3c', '#3c6e5e'],
  skirtColor: ['#191b1e', '#bcc6c1', '#27384c', '#3b242a', '#263830'],
  trimColor: ['#f4f0e6', '#6cb293', '#cf859e', '#2f7d4a', '#d8b664', '#222428'],
  liningColor: ['#ede6d8', '#5aa385', '#dce3f0', '#d9cfbe', '#f2e8df'],
};

export const qipaoPresets = [
  {
    id: 'crimson-floral',
    label: '朱红散花',
    fabric: 'qipao-floral-red',
    useOriginalFabric: true,
    baseColor: '#9c292b',
    pipingColor: '#3d191b',
    frogColor: '#263532',
    liningColor: '#7a2022',
  },
  {
    id: 'indigo-floral',
    label: '黛青碎花',
    fabric: 'qipao-floral-red',
    useOriginalFabric: false,
    baseColor: '#28475c',
    pipingColor: '#ece4d2',
    frogColor: '#7e5d38',
    liningColor: '#1f3747',
  },
  {
    id: 'pine-floral',
    label: '松烟墨花',
    fabric: 'qipao-floral-red',
    useOriginalFabric: false,
    baseColor: '#2c4c3f',
    pipingColor: '#d9c08a',
    frogColor: '#232825',
    liningColor: '#213a30',
  },
  {
    id: 'ivory-damask',
    label: '月白暗锦',
    fabric: 'aoqun-brocade-ivory',
    useOriginalFabric: true,
    baseColor: '#efeadd',
    pipingColor: '#6d9e89',
    frogColor: '#4d7d69',
    liningColor: '#dfe6df',
  },
];

qipaoPresets.push(...homespuns.map(f=>({
  id:f.id,label:f.label,fabric:f.id,useOriginalFabric:true,baseColor:f.baseHex,
  pipingColor:'#18254a',frogColor:'#f5e6c9',liningColor:'#e6e3d7'
})));

export const aoqunPresets = [
  {
    id: 'apricot-black',
    label: '杏黄 · 黑提花裙',
    topFabric: 'aoqun-brocade-apricot',
    skirtFabric: 'aoqun-skirt-black-jacquard',
    useOriginalTop: true,
    useOriginalSkirt: true,
    topColor: '#e1a333',
    skirtColor: '#191b1e',
    trimColor: '#f4f0e6',
    frogColor: '#f0e7d4',
    liningColor: '#ede6d8',
    trimStyle: 'lace',
  },
  {
    id: 'ivory-silver',
    label: '米白 · 银灰条纹',
    topFabric: 'aoqun-brocade-ivory',
    skirtFabric: 'aoqun-skirt-silver-stripe',
    useOriginalTop: true,
    useOriginalSkirt: true,
    topColor: '#efeadd',
    skirtColor: '#bcc6c1',
    trimColor: '#6cb293',
    frogColor: '#5da688',
    liningColor: '#5aa385',
    trimStyle: 'piping',
  },
  {
    id: 'royal-black',
    label: '宝蓝 · 黑提花裙',
    topFabric: 'aoqun-brocade-royal',
    skirtFabric: 'aoqun-skirt-black-jacquard',
    useOriginalTop: true,
    useOriginalSkirt: true,
    topColor: '#1b40a6',
    skirtColor: '#191b1e',
    trimColor: '#cf859e',
    frogColor: '#5ca389',
    liningColor: '#dce3f0',
    trimStyle: 'piping',
  },
  {
    id: 'ginger-black',
    label: '姜黄 · 黑提花裙',
    topFabric: 'aoqun-brocade-ginger',
    skirtFabric: 'aoqun-skirt-black-jacquard',
    useOriginalTop: true,
    useOriginalSkirt: true,
    topColor: '#c89a2c',
    skirtColor: '#191b1e',
    trimColor: '#2f7d4a',
    frogColor: '#246b3d',
    liningColor: '#d9cfbe',
    trimStyle: 'piping',
  },
];

export const qipaoDefaults = {
  preset: 'crimson-floral',
  fabric: 'qipao-floral-red',
  useOriginalFabric: true,
  baseColor: '#9c292b',
  pipingColor: '#3d191b',
  frogColor: '#263532',
  liningColor: '#7a2022',
  collarHeight: 0.075,
  sleeveLength: 0.21,
  waistPinch: 0.55,
  hemHeight: 0.45,
  slitHeight: 0.24,
  hemFlare: 0.25,
  patternScale: 1.25,
};

export const qipaoSpecs = [
  ['collarHeight', '元宝领高度', 0.045, 0.110, 0.005, ' m'],
  ['sleeveLength', '袖长', 0.14, 0.44, 0.01, ' m'],
  ['waistPinch', '收腰幅度', 0.0, 1.0, 0.05, ''],
  ['hemHeight', '裙摆离地高度', 0.30, 0.82, 0.01, ' m'],
  ['slitHeight', '侧开衩高度', 0.00, 0.42, 0.01, ' m'],
  ['hemFlare', '下摆微喇度', 0.0, 1.0, 0.05, ''],
  ['patternScale', '图案密度', 0.6, 2.4, 0.05, '×'],
];

export const aoqunDefaults = {
  preset: 'apricot-black',
  topFabric: 'aoqun-brocade-apricot',
  skirtFabric: 'aoqun-skirt-black-jacquard',
  useOriginalTop: true,
  useOriginalSkirt: true,
  topColor: '#e1a333',
  skirtColor: '#191b1e',
  trimColor: '#f4f0e6',
  frogColor: '#f0e7d4',
  liningColor: '#ede6d8',
  trimStyle: 'lace',
  collarHeight: 0.072,
  topHemHeight: 1.21,
  sleeveLength: 0.41,
  sleeveFlare: 1.08,
  skirtHemHeight: 0.44,
  skirtFlare: 0.45,
  patternScale: 1.15,
};

export const aoqunSpecs = [
  ['collarHeight', '元宝领高度', 0.045, 0.105, 0.005, ' m'],
  ['topHemHeight', '上袄下摆高度', 1.12, 1.32, 0.01, ' m'],
  ['sleeveLength', '七分阔袖长度', 0.30, 0.50, 0.01, ' m'],
  ['sleeveFlare', '袖口阔度倍率', 0.75, 1.35, 0.05, '×'],
  ['skirtHemHeight', '裙摆离地高度', 0.32, 0.72, 0.01, ' m'],
  ['skirtFlare', '裙身展开度', 0.0, 1.0, 0.05, ''],
  ['patternScale', '图案密度', 0.6, 2.4, 0.05, '×'],
];

// Texture cache for interactive browser & headless WebGL cover rendering
const textureCache = new Map();
let texLoader = null;

function getFabricTexture(fabricId, scale, onReady) {
  const entry = fabricCatalog[fabricId];
  if (!entry || !entry.url || typeof document === 'undefined') return null;
  const rx = entry.repeatX * scale;
  const ry = entry.borderBottom ? 1.0 : entry.repeatY * scale;
  const key = `${entry.url}|${rx.toFixed(3)}|${ry.toFixed(3)}|${entry.borderBottom}`;
  if (textureCache.has(key)) {
    const tex = textureCache.get(key);
    if (tex.image) return tex;
    // Trigger invalidate once already-pending image finishes
    if (onReady && !tex.userData._waiters.includes(onReady)) tex.userData._waiters.push(onReady);
    return tex;
  }
  if(entry.pattern){
    const tex=new T.CanvasTexture(makeTile(fromBallFlower(entry.id),false));
    tex.colorSpace=T.SRGBColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.repeat.set(rx,ry);
    textureCache.set(key,tex);
    return tex;
  }
  texLoader ||= new T.TextureLoader();
  const waiters = onReady ? [onReady] : [];
  const tex = texLoader.load(entry.url, () => {
    tex.needsUpdate = true;
    for (const cb of waiters) cb?.();
  });
  tex.userData._waiters = waiters;
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  tex.wrapT = entry.borderBottom ? T.ClampToEdgeWrapping : T.RepeatWrapping;
  tex.repeat.set(rx, ry);
  textureCache.set(key, tex);
  return tex;
}

function makeFabricMaterial(fabricId, hexColor, useOriginal, patternScale, onReady) {
  const entry = fabricCatalog[fabricId] || fabricCatalog.plain;
  const fallbackHex = isHex(hexColor) ? hexColor : entry.baseHex;
  const tex = entry.id !== 'plain' ? getFabricTexture(entry.id, patternScale, onReady) : null;
  if (!tex) {
    return new T.MeshBasicMaterial({ color: fallbackHex, side: T.DoubleSide });
  }
  if (useOriginal || fallbackHex.toLowerCase() === entry.baseHex.toLowerCase()) {
    return new T.MeshBasicMaterial({ map: tex, color: '#ffffff', side: T.DoubleSide });
  }
  // Recolor fabric motif while preserving woven petal/leaf highlights & weave contrast
  const mat = new T.MeshBasicMaterial({ map: tex, color: '#ffffff', side: T.DoubleSide });
  const targetCol = new T.Color(fallbackHex);
  const srcCol = new T.Color(entry.baseHex);
  const srcLum = Math.max(0.12, Math.max(srcCol.r, srcCol.g, srcCol.b));
  mat.onBeforeCompile = shader => {
    shader.uniforms.dyeTarget = { value: targetCol };
    shader.uniforms.dyeSrcLum = { value: srcLum };
    shader.fragmentShader = 'uniform vec3 dyeTarget;\nuniform float dyeSrcLum;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      float mx = max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b);
      float mn = min(min(diffuseColor.r, diffuseColor.g), diffuseColor.b);
      float sat = mx > 1e-4 ? (mx - mn) / mx : 0.0;
      vec3 redyed = dyeTarget * clamp(mx / dyeSrcLum, 0.35, 1.55);
      float motifMask = smoothstep(0.55, 0.14, sat);
      diffuseColor.rgb = mix(redyed, diffuseColor.rgb, motifMask * 0.88);`
    );
  };
  mat.customProgramCacheKey = () => `ww-garment-dye-${entry.id}`;
  return mat;
}

// Smooth tapered bare arms & subtle inner torso core so VolumeDoll looks seamless under short/7-point sleeves
const DEFAULT_CLOTHING = /^(TailoredShell|LongSkirt|HemRibbon|FineHemRibbon|WaistRibbon|StandingCollar|Petal\d+|FlowerCenter|Button\d+|CuffBinding\d*|CuffThickness\d*|SleeveLining\d*)$/;

// Lofted tube whose rings are perpendicular to an arbitrary axis (not forced parallel to the ground).
// rings: [centerVector3, ru, rv]; u/v axes come from a stable frame around `axis`.
function axisLoft(rings, axis, segs = 28, uScale = 1, vScale = 1) {
  const pos = [], uv = [], idx = [];
  const n = axis.clone().normalize();
  // Stable frame: prefer world Z as the "v" reference, fall back to X when nearly parallel.
  const ref = Math.abs(n.z) < 0.92 ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0);
  const uAxis = new T.Vector3().crossVectors(n, ref).normalize();
  const vAxis = new T.Vector3().crossVectors(n, uAxis).normalize();
  for (let r = 0; r < rings.length; r++) {
    const [c, ru, rv] = rings[r];
    const v = (r / Math.max(1, rings.length - 1)) * vScale;
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs) * tau;
      const su = Math.sin(a) * ru, sv = Math.cos(a) * rv;
      pos.push(c.x + uAxis.x * su + vAxis.x * sv, c.y + uAxis.y * su + vAxis.y * sv, c.z + uAxis.z * su + vAxis.z * sv);
      uv.push((j / segs) * uScale, v);
    }
  }
  for (let r = 0; r < rings.length - 1; r++) {
    for (let j = 0; j < segs; j++) {
      const a = r * (segs + 1) + j, b = a + segs + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Closed ring of points in the plane perpendicular to `axis`, for cuff piping.
function axisRingPoints(center, axis, ru, rv, segs = 28) {
  const n = axis.clone().normalize();
  const ref = Math.abs(n.z) < 0.92 ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0);
  const uAxis = new T.Vector3().crossVectors(n, ref).normalize();
  const vAxis = new T.Vector3().crossVectors(n, uAxis).normalize();
  const pts = [];
  for (let j = 0; j <= segs; j++) {
    const a = (j / segs) * tau;
    const su = Math.sin(a) * ru, sv = Math.cos(a) * rv;
    pts.push(new T.Vector3(
      center.x + uAxis.x * su + vAxis.x * sv,
      center.y + uAxis.y * su + vAxis.y * sv,
      center.z + uAxis.z * su + vAxis.z * sv,
    ));
  }
  return pts;
}

function latheProfile(rings, segs = 28, uScale = 1, vScale = 1) {
  const pos = [], uv = [], idx = [];
  for (let r = 0; r < rings.length; r++) {
    const [y, cx, cz, rx, rz] = rings[r];
    const v = (r / Math.max(1, rings.length - 1)) * vScale;
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs) * tau;
      pos.push(cx + rx * Math.sin(a), y, cz + rz * Math.cos(a));
      uv.push((j / segs) * uScale, v);
    }
  }
  for (let r = 0; r < rings.length - 1; r++) {
    for (let j = 0; j < segs; j++) {
      const a = r * (segs + 1) + j, b = a + segs + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Bare-arm centreline shared by attachSmoothUnderbody and the sleeve builders, so sleeves
// wrap the actual arm instead of cutting through it. Rows: [y, cx, cz, rx, rz].
const ARM_PROFILE = [
  [1.880, 0.111, 0.004, 0.011, 0.024],
  [1.857, 0.125, 0.004, 0.027, 0.044],
  [1.832, 0.139, 0.004, 0.038, 0.056],
  [1.800, 0.150, 0.004, 0.047, 0.063],
  [1.760, 0.161, 0.005, 0.055, 0.070],
  [1.710, 0.177, 0.006, 0.060, 0.072],
  [1.640, 0.198, 0.008, 0.065, 0.072],
  [1.500, 0.253, 0.014, 0.066, 0.069],
  [1.420, 0.276, 0.018, 0.067, 0.069],
  [1.360, 0.292, 0.022, 0.068, 0.068],
  [1.300, 0.304, 0.026, 0.067, 0.067],
  [1.260, 0.310, 0.029, 0.065, 0.065],
  [1.210, 0.315, 0.031, 0.064, 0.064],
];

// Interpolate the arm centreline + radii at height y (clamped to the profile range).
export function armSectionAt(y) {
  const rows = ARM_PROFILE;
  if (y >= rows[0][0]) return rows[0];
  if (y <= rows[rows.length - 1][0]) return rows[rows.length - 1];
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i], b = rows[i + 1];
    if (y <= a[0] && y >= b[0]) {
      const t = (a[0] - y) / Math.max(1e-6, a[0] - b[0]);
      return [y, lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t), lerp(a[4], b[4], t)];
    }
  }
  return rows[0];
}

// Oblique sections run from the clavicle over the deltoid to the axilla.
// [outer x/y, inner x/y, depth radius, outer/inner upper-arm influence].
// The medial edge starts inside the rib cage and drops below the shoulder
// pivot. A horizontal ring there would pinch to a point on abduction.
// Blend into the shared neck mesh before rounding into the upper arm.
// The old cap projected beyond the shoulder slope even in the bind pose.
const shoulderSections=[
  [.101,1.918, .108,1.670, .049, 0,0],
  [.120,1.898, .119,1.662, .059, .01,.035],
  [.153,1.870, .128,1.654, .066, .025,.10],
  [.213,1.791, .138,1.652, .071, .99,.56],
  [.229,1.753, .143,1.647, .071, .98,.78],
  [.249,1.700, .151,1.618, .071, .99,.92],
  [.269,1.641, .164,1.572, .071, 1,1],
  [.292,1.573, .175,1.548, .070, 1,1]
];

export function addBareArms(group,skinMat){
  const segments=32;
  for(const sign of [-1,1]){
    const sections=shoulderSections;
    const upper=sections.map(([x,y,ix,iy,r])=>[(y+iy)/2,(x+ix)/2,.006,(x-ix)/2,r]);
    const rings=upper.concat(ARM_PROFILE.filter(row=>row[0]<=1.5));
    const geometry=latheProfile(rings.map(([y,x,z,r,d])=>[y,sign*x,z,r,d]),segments);
    const pos=geometry.attributes.position,influence=[];
    sections.forEach(([,y,,iy,,outer,inner],row)=>{
      for(let j=0;j<=segments;j++){
        const i=row*(segments+1)+j,t=(1+sign*Math.sin(tau*j/segments))*.5;
        pos.setY(i,lerp(iy,y,t));
        influence.push(lerp(inner,outer,t));
      }
    });
    geometry.computeVertexNormals();
    const arm=new T.Mesh(geometry,skinMat);
    arm.userData.shoulderWeights=influence;
    arm.name='PreviewArm'+(sign<0?'L':'R');
    group.add(arm);
  }
}

export function attachSmoothUnderbody(avatar) {
  if (!avatar) return null;
  const existing = avatar.getObjectByName('SmoothUnderbody');
  if (existing) existing.removeFromParent();

  let skinColor = new T.Color('#f0c8b0');
  avatar.traverse(node => {
    if (!node.isMesh) return;
    if (DEFAULT_CLOTHING.test(node.name)) node.visible = false;
    if (node.name === 'Neck') {
      const mat = Array.isArray(node.material) ? node.material[0] : node.material;
      if (mat?.color) skinColor = mat.color.clone();
    }
  });

  const group = new T.Group();
  group.name = 'SmoothUnderbody';
  const skinMat = new T.MeshBasicMaterial({ color: skinColor, side: T.DoubleSide });

  addBareArms(group,skinMat);
  addWaistCore(group,avatar,skinMat);
  avatar.add(group);
  return group;
}

export function addWaistCore(group,avatar,skinMat,extendToHip=false){
  // Smooth lower torso / waist skin core so boxy Aoqun hems look solid from below
  // The updated thighs include the pelvis. Keep the old depth for legacy avatars.
  const pelvis = avatar.getObjectByName('PreviewThigh')?.geometry;
  if (pelvis && !pelvis.boundingBox) pelvis.computeBoundingBox();
  const highHip = pelvis?.boundingBox?.max.y > 1.34;
  const torsoRings = [
    [1.52, 0, 0.004, 0.190, 0.125],
    [1.34, 0, 0.012, 0.172, 0.116],
    highHip && !extendToHip ? [1.28, 0, 0.016, 0.165, 0.108] : [1.14, 0, 0.020, 0.188, 0.124],
  ];
  const core = new T.Mesh(latheProfile(torsoRings, 28), skinMat);
  core.name = 'PreviewTorsoCore';
  group.add(core);
}

// Extra cross sections let a worn skirt bend around the hip and knee.
// Interpolate the existing cut, including its pleats and texture coordinates.
function drapeRings(rings){
  const out=[];
  for(let i=0;i<rings.length-1;i++){
    const a=rings[i],b=rings[i+1];
    for(let j=0;j<4;j++){
      const t=j/4;
      out.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t),lerp(a[3],b[3],t),
        angle=>lerp(a[4]?.(angle)??0,b[4]?.(angle)??0,t)]);
    }
  }
  return [...out,rings.at(-1)];
}

// Double-walled closed lofted garment shell over an array of [y, cz, rx, rz, rippleFn]
function buildClosedShell(rings, { thickness = 0.004, segs = 56, capTop = false, vBottomFirst = true } = {}) {
  const pos = [], uv = [], idx = [];
  const rows = rings.length;
  function emitRing(r, dr) {
    const [y, cz, rx, rz, ripple] = rings[r];
    const rawV = r / Math.max(1, rows - 1);
    const v = vBottomFirst ? rawV : 1 - rawV;
    for (let j = 0; j <= segs; j++) {
      const a = (j / segs) * tau;
      const d = ripple ? ripple(a, r, rawV) : 0;
      const yy = typeof y === 'function' ? y(a) : y;
      pos.push((rx + d + dr) * Math.sin(a), yy, cz + (rz + d + dr) * Math.cos(a));
      uv.push(j / segs, v);
    }
  }
  for (let r = 0; r < rows; r++) emitRing(r, 0);
  for (let r = rows - 1; r >= 0; r--) emitRing(r, -thickness);

  const totalRings = rows * 2;
  for (let r = 0; r < totalRings; r++) {
    if (!capTop && r === rows - 1) continue;
    const nextR = (r + 1) % totalRings;
    if (nextR === 0) {
      // Stitch bottom edge thickness lip (outer ring 0 -> inner last ring)
      for (let j = 0; j < segs; j++) {
        const a = r * (segs + 1) + j, b = j;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
      continue;
    }
    for (let j = 0; j < segs; j++) {
      const a = r * (segs + 1) + j, b = nextR * (segs + 1) + j;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Qipao skirt body with clean left & right side slits (左右开衩) below slitTopY
function buildSlitSheath(rings, slitTopY, slitMaxGapRad = 0.085, segsPerPanel = 28) {
  // Two vertical strips (Front: -PI/2 .. +PI/2, Back: +PI/2 .. 3*PI/2), inset at y < slitTopY
  const pos = [], uv = [], idx = [];
  const rows = rings.length;
  const lowY = rings[0][0];
  const slitSpan = Math.max(0.02, slitTopY - lowY);

  for (const [isBack, startBase, endBase, uOffset] of [
    [false, -Math.PI * 0.5, Math.PI * 0.5, 0.0],
    [true, Math.PI * 0.5, Math.PI * 1.5, 0.5],
  ]) {
    const baseVertex = pos.length / 3;
    for (let r = 0; r < rows; r++) {
      const [y, cz, rx, rz] = rings[r];
      const v = r / Math.max(1, rows - 1);
      const slitT = clamp((slitTopY - y) / slitSpan, 0, 1);
      const gap = slitT > 0 ? smoothstep(0, 1, slitT) * slitMaxGapRad : 0;
      const a0 = startBase + gap;
      const a1 = endBase - gap;
      for (let j = 0; j <= segsPerPanel; j++) {
        const f = j / segsPerPanel;
        const a = lerp(a0, a1, f);
        // Subtle natural slit outward flutter at lower corners
        const cornerFlutter = (slitT > 0 ? Math.pow(Math.abs(f - 0.5) * 2, 3) * slitT * 0.012 : 0);
        const rrX = rx + cornerFlutter;
        const rrZ = rz + (isBack ? -0.5 : 1.0) * cornerFlutter * 0.4;
        pos.push(rrX * Math.sin(a), y, cz + rrZ * Math.cos(a));
        uv.push(uOffset + f * 0.5, v);
      }
    }
    for (let r = 0; r < rows - 1; r++) {
      for (let j = 0; j < segsPerPanel; j++) {
        const a = baseVertex + r * (segsPerPanel + 1) + j;
        const b = a + segsPerPanel + 1;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function tubeFromPoints(points, radius, tubularSegments = 48, radialSegments = 10) {
  const curve = new T.CatmullRomCurve3(points);
  return new T.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
}

// Sculpted 3D Chinese frog button (盘扣：两枚对称如意线圈 + 中央纽扣珠)
function addFrogButton(parent, center, mat, rightVec = new T.Vector3(1, 0, 0), outNormal = new T.Vector3(0, 0, 1), scale = 1.0) {
  const g = new T.Group();
  g.position.copy(center);
  const basis = new T.Matrix4().makeBasis(rightVec.clone().normalize(), rightVec.clone().cross(outNormal).negate().normalize(), outNormal.clone().normalize());
  g.quaternion.setFromRotationMatrix(basis);

  const cordLeft = new T.Mesh(new T.TorusGeometry(0.0055 * scale, 0.0018 * scale, 6, 16), mat);
  cordLeft.position.set(-0.008 * scale, 0, 0);
  cordLeft.scale.set(1.25, 0.72, 1);
  const cordRight = new T.Mesh(new T.TorusGeometry(0.0055 * scale, 0.0018 * scale, 6, 16), mat);
  cordRight.position.set(0.008 * scale, 0, 0);
  cordRight.scale.set(1.25, 0.72, 1);
  const knot = new T.Mesh(stopperGeometry(0.0042 * scale), mat);
  knot.position.set(0, 0, 0.002 * scale);
  g.add(cordLeft, cordRight, knot);
  parent.add(g);
}

function yuanbaoCollarPoint(angle, v, collarHeight, y0 = 1.915, gap = 0.036) {
  const frontDist = Math.min(angle, tau - angle);
  const cFront = Math.max(0, Math.cos(angle));
  const cSide = Math.sin(angle) * Math.sin(angle);
  // Subtle collarbone dip along front base so collar nests smoothly on bodice
  const yBase = y0 - 0.009 * cFront * cFront;
  // Classic 元宝领 (ingot collar): higher along sides/ears & back, curving gracefully downward
  // across the front with true quarter-ellipse rounded front corners (no flat priest-collar notch!)
  const cornerSpan = 0.56; // ~32° smooth rounded front arc on each side of center-front
  const uCorner = clamp((frontDist - gap) / Math.max(0.01, cornerSpan - gap), 0, 1);
  const cornerRound = Math.sqrt(Math.max(0, 1 - (1 - uCorner) * (1 - uCorner)));
  const frontScoop = 0.26 * cFront * cFront;
  const sideLift = 0.12 * cSide;
  const localH = collarHeight * (1.0 - frontScoop + sideLift) * (0.14 + 0.86 * cornerRound);
  const y = yBase + localH * v;
  // Gentle ergonomic taper at mid-neck with subtle Yuanbao upper flare along the sides
  const flareOut = Math.pow(v, 1.6) * (0.006 * cSide + 0.002);
  const rx = lerp(0.115, 0.106, v) + flareOut;
  const rz = lerp(0.098, 0.092, v) + flareOut * 0.65;
  return new T.Vector3(rx * Math.sin(angle), y, 0.002 + rz * Math.cos(angle));
}

function buildYuanbaoCollar(collarHeight, pipingMat, bodyMat) {
  const g = new T.Group();
  g.name = 'CollarGroup';
  const y0 = 1.915;
  const gap = 0.032;
  const segs = 64;
  const vRows = 8;
  const pos = [], uv = [], idx = [];

  for (let r = 0; r <= vRows; r++) {
    const v = r / vRows;
    for (let j = 0; j <= segs; j++) {
      const f = j / segs;
      const a = lerp(gap, tau - gap, f);
      const pt = yuanbaoCollarPoint(a, v, collarHeight, y0, gap);
      pos.push(pt.x, pt.y, pt.z);
      uv.push(f * 0.45, v * (collarHeight / 1.25));
    }
  }
  for (let r = 0; r < vRows; r++) {
    for (let j = 0; j < segs; j++) {
      const a = r * (segs + 1) + j, b = a + segs + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const cg = new T.BufferGeometry();
  cg.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  cg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  cg.setIndex(idx);
  cg.computeVertexNormals();
  const collarMesh = new T.Mesh(cg, bodyMat);
  collarMesh.name = 'CollarShell';
  g.add(collarMesh);

  // Continuous curved Yuanbao top piping wrapping smoothly down both rounded front corners
  const topPts = [];
  const basePts = [];
  const startMeet = yuanbaoCollarPoint(gap, 0, collarHeight, y0, gap);
  const endMeet = yuanbaoCollarPoint(tau - gap, 0, collarHeight, y0, gap);
  topPts.push(startMeet.clone().add(new T.Vector3(0, 0, 0.0012)));
  for (let j = 0; j <= 64; j++) {
    const a = lerp(gap, tau - gap, j / 64);
    const tp = yuanbaoCollarPoint(a, 1, collarHeight, y0, gap);
    const bp = yuanbaoCollarPoint(a, 0, collarHeight, y0, gap);
    const radial = new T.Vector3(tp.x, 0, tp.z - 0.002).normalize();
    topPts.push(tp.addScaledVector(radial, 0.0012));
    basePts.push(bp.addScaledVector(radial, 0.0014));
  }
  topPts.push(endMeet.clone().add(new T.Vector3(0, 0, 0.0012)));

  const topRim = new T.Mesh(tubeFromPoints(topPts, 0.0031, 72, 8), pipingMat);
  topRim.name = 'CollarPiping';
  g.add(topRim);

  const baseRim = new T.Mesh(tubeFromPoints(basePts, 0.0031, 64, 8), pipingMat);
  baseRim.name = 'CollarBasePiping';
  g.add(baseRim);
  return g;
}

export function buildQipao(input = {}, opts = {}) {
  const p = { ...qipaoDefaults, ...input };
  const collarH = num(p.collarHeight, qipaoDefaults.collarHeight, 0.04, 0.12);
  const sleeveLen = num(p.sleeveLength, qipaoDefaults.sleeveLength, 0.12, 0.46);
  const pinch = num(p.waistPinch, qipaoDefaults.waistPinch, 0.0, 1.0);
  const hemY = num(p.hemHeight, qipaoDefaults.hemHeight, 0.28, 0.90);
  const slitH = num(p.slitHeight, qipaoDefaults.slitHeight, 0.0, 0.45);
  const flare = num(p.hemFlare, qipaoDefaults.hemFlare, 0.0, 1.2);
  const patScale = num(p.patternScale, qipaoDefaults.patternScale, 0.5, 2.5);
  const baseHex = isHex(p.baseColor) ? p.baseColor : qipaoDefaults.baseColor;
  const pipeHex = isHex(p.pipingColor) ? p.pipingColor : qipaoDefaults.pipingColor;
  const frogHex = isHex(p.frogColor) ? p.frogColor : qipaoDefaults.frogColor;

  const root = new T.Group();
  root.name = 'Qipao';

  const bodyMat = makeFabricMaterial(p.fabric, baseHex, Boolean(p.useOriginalFabric), patScale, opts.onTextureReady);
  const pipeMat = new T.MeshBasicMaterial({ color: pipeHex });
  const frogMat = new T.MeshBasicMaterial({ color: frogHex });

  // Contoured Qipao sheath rings: strictly clear VolumeDoll Neck, PreviewThigh (±0.265), Calf (±0.231)
  const wRx = lerp(0.246, 0.204, pinch);
  const wRz = lerp(0.165, 0.142, pinch);
  const baseRings = [
    [hemY, 0.044, 0.254 + flare * 0.072, 0.152 + flare * 0.056],
    [lerp(hemY, 0.72, 0.45), 0.044, 0.258 + flare * 0.055, 0.154 + flare * 0.042],
    [0.72, 0.044, 0.266 + flare * 0.042, 0.160 + flare * 0.032],
    [0.95, 0.040, 0.282 + flare * 0.025, 0.170 + flare * 0.018],
    [1.16, 0.035, 0.286, 0.172],
    [1.36, 0.018, wRx, wRz],
    [1.54, 0.012, lerp(wRx, 0.236, 0.65), lerp(wRz, 0.158, 0.65)],
    [1.70, 0.010, 0.242, 0.164],
    [1.83, 0.006, 0.214, 0.140],
    [1.915, 0.002, 0.118, 0.098],
  ].filter((row, idx, arr) => idx === 0 || row[0] > arr[0][0] + 0.03);
  // Keep ordered from bottom hemY upward
  baseRings.sort((a, b) => a[0] - b[0]);

  const slitTopY = Math.min(hemY + slitH, 1.10);
  const bodyGeo = buildSlitSheath(opts.drape?drapeRings(baseRings):baseRings, slitTopY, slitH > 0.02 ? 0.088 : 0.0, 28);
  const bodyMesh = new T.Mesh(bodyGeo, bodyMat);
  bodyMesh.name = 'QipaoBody';
  root.add(bodyMesh);

  // Curved Yuanbao collar (元宝领：前领口圆弧下凹，无牧师领直角缺口)
  const collar = buildYuanbaoCollar(collarH, pipeMat, bodyMat);
  collar.name = 'QipaoCollar';
  root.add(collar);

  // Cap / short sleeves following the bare-arm centreline (平肩连袖顺滑过渡).
  // Rings are perpendicular to the local arm tangent, so the cuff hangs across the arm
  // instead of being cut flat parallel to the ground, and the sleeve never cuts into the arm.
  const shoulderY = 1.80;
  const sleeveDrop = sleeveLen * 0.62;
  const sleeveTotalLen = sleeveLen + 0.055;
  const sleeveMeshes = [];
  for (const sign of [-1, 1]) {
    const sRings = [];
    const steps = 7;
    let cuffCenter = null, cuffAxis = null, cuffRu = 0, cuffRv = 0;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const y = shoulderY - f * sleeveDrop;
      const sec = armSectionAt(y);
      // Local arm tangent from the centreline, so the ring plane tilts with the arm.
      const above = armSectionAt(Math.min(1.78, y + 0.03));
      const below = armSectionAt(Math.max(1.21, y - 0.03));
      const tangent = new T.Vector3(
        sign * (below[1] - above[1]),
        below[0] - above[0],
        below[2] - above[2],
      ).normalize();
      const center = new T.Vector3(sign * sec[1], y, sec[2]);
      // Ease: shoulder cap wide enough to cover the deltoid, tightening to a fitted cuff
      // that still clears the arm by a fixed margin.
      const ease = smoothstep(0.15, 1.0, f);
      const ru = lerp(0.066, sec[3] + 0.014, ease);
      const rv = lerp(0.108, sec[4] + 0.016, ease);
      sRings.push([center, ru, rv, tangent]);
      if (i === steps) { cuffCenter = center; cuffAxis = tangent; cuffRu = ru; cuffRv = rv; }
    }
    // axisLoft needs one frame; use the cuff tangent so the whole tube leans with the arm.
    const sleeveGeo = axisLoft(sRings.map(([c, ru, rv]) => [c, ru, rv]), cuffAxis, 28, 0.40, sleeveTotalLen / 1.35);
    const sleeve = new T.Mesh(sleeveGeo, bodyMat);
    sleeve.name = 'QipaoSleeve' + (sign < 0 ? 'L' : 'R');
    root.add(sleeve);
    sleeveMeshes.push(sleeve);

    // Cuff piping ring in the same perpendicular plane as the sleeve mouth
    const cPts = axisRingPoints(cuffCenter, cuffAxis, cuffRu, cuffRv, 28);
    const cuffPipe = new T.Mesh(tubeFromPoints(cPts, 0.0032, 28, 8), pipeMat);
    cuffPipe.name = 'QipaoSleevePiping' + (sign < 0 ? 'L' : 'R');
    root.add(cuffPipe);
  }

  // Curved right-side placket piping (右衽S形斜襟) + hem/slit piping
  const placketPts = [
    new T.Vector3(-0.006, 1.906, 0.102),
    new T.Vector3(-0.075, 1.852, 0.132),
    new T.Vector3(-0.155, 1.785, 0.128),
    new T.Vector3(-0.195, 1.705, 0.112),
    new T.Vector3(-0.205, 1.560, 0.098),
    new T.Vector3(-0.202, 1.400, 0.092),
  ];
  const placket = new T.Mesh(tubeFromPoints(placketPts, 0.0032, 36, 8), pipeMat);
  placket.name = 'QipaoPlacketPiping';
  root.add(placket);

  // Lower hem + side slit trim piping
  const slitRings = baseRings[0];
  for (const [a0, a1] of [[-Math.PI * 0.5 + (slitH > 0.02 ? 0.088 : 0), Math.PI * 0.5 - (slitH > 0.02 ? 0.088 : 0)], [Math.PI * 0.5 + (slitH > 0.02 ? 0.088 : 0), Math.PI * 1.5 - (slitH > 0.02 ? 0.088 : 0)]]) {
    const hPts = [];
    for (let j = 0; j <= 24; j++) {
      const a = lerp(a0, a1, j / 24);
      hPts.push(new T.Vector3(slitRings[2] * Math.sin(a), slitRings[0], slitRings[1] + slitRings[3] * Math.cos(a)));
    }
    const hemPipe = new T.Mesh(tubeFromPoints(hPts, 0.0030, 24, 8), pipeMat);
    hemPipe.name = 'QipaoHemPiping';
    root.add(hemPipe);
  }

  // Frog buttons along collar + slanted placket
  const frogs = new T.Group();
  frogs.name = 'QipaoFrogButtons';
  addFrogButton(frogs, new T.Vector3(0.0, 1.907 + collarH * 0.18, 0.099), frogMat, new T.Vector3(1, 0, 0), new T.Vector3(0, 0, 1), 0.90);
  addFrogButton(frogs, new T.Vector3(-0.082, 1.845, 0.136), frogMat, new T.Vector3(0.85, 0.45, 0.2), new T.Vector3(-0.25, 0.15, 0.95), 0.90);
  addFrogButton(frogs, new T.Vector3(-0.165, 1.772, 0.128), frogMat, new T.Vector3(0.70, 0.50, 0.50), new T.Vector3(-0.48, 0.12, 0.86), 0.90);
  addFrogButton(frogs, new T.Vector3(-0.204, 1.655, 0.108), frogMat, new T.Vector3(0.25, 0.0, 0.95), new T.Vector3(-0.85, 0.0, 0.52), 0.88);
  root.add(frogs);

  root.userData.garmentMotion = {
    targets: [bodyMesh],
    twist: 0,
    vel: 0,
    cloth: [
      ...sleeveMeshes.map(mesh => createClothSolve(mesh, { pinRows: 2, stiffness: 0.70, gravity: 0.30, collider: 0.20 })),
      !opts.drape && createClothSolve(bodyMesh, { pinRows: 3, stiffness: 0.66, gravity: 0.42, collider: 0.26 }),
    ],
  };
  return root;
}

export function buildAoqun(input = {}, opts = {}) {
  const p = { ...aoqunDefaults, ...input };
  const collarH = num(p.collarHeight, aoqunDefaults.collarHeight, 0.04, 0.11);
  const topHemY = num(p.topHemHeight, aoqunDefaults.topHemHeight, 1.10, 1.35);
  const sleeveLen = num(p.sleeveLength, aoqunDefaults.sleeveLength, 0.28, 0.54);
  const sleeveFlare = num(p.sleeveFlare, aoqunDefaults.sleeveFlare, 0.7, 1.4);
  const skirtHemY = num(p.skirtHemHeight, aoqunDefaults.skirtHemHeight, 0.30, 0.78);
  const skirtFlare = num(p.skirtFlare, aoqunDefaults.skirtFlare, 0.0, 1.0);
  const patScale = num(p.patternScale, aoqunDefaults.patternScale, 0.5, 2.5);

  const topHex = isHex(p.topColor) ? p.topColor : aoqunDefaults.topColor;
  const skirtHex = isHex(p.skirtColor) ? p.skirtColor : aoqunDefaults.skirtColor;
  const trimHex = isHex(p.trimColor) ? p.trimColor : aoqunDefaults.trimColor;
  const frogHex = isHex(p.frogColor) ? p.frogColor : aoqunDefaults.frogColor;
  const liningHex = isHex(p.liningColor) ? p.liningColor : aoqunDefaults.liningColor;
  const isLace = p.trimStyle === 'lace';

  const root = new T.Group();
  root.name = 'Aoqun';

  const topMat = makeFabricMaterial(p.topFabric, topHex, Boolean(p.useOriginalTop), patScale, opts.onTextureReady);
  const skirtMat = makeFabricMaterial(p.skirtFabric, skirtHex, Boolean(p.useOriginalSkirt), patScale, opts.onTextureReady);
  const trimMat = new T.MeshBasicMaterial({ color: trimHex });
  const frogMat = new T.MeshBasicMaterial({ color: frogHex });
  const liningMat = new T.MeshBasicMaterial({ color: liningHex, side: T.DoubleSide });

  // 1. Boxy A-Line Cropped Jacket with Scalloped Rounded Front/Back Hem (弧形下摆倒大袖短袄)
  const hemCurve = angle => 0.032 * (1 - Math.cos(2 * angle)) * 0.5; // +3.2cm higher on sides, lower rounded front/back
  const topRings = [
    [a => topHemY + hemCurve(a), 0.022, 0.312, 0.204, a => 0.005 * Math.cos(a * 6)],
    [lerp(topHemY, 1.56, 0.45), 0.016, 0.288, 0.190, null],
    [1.58, 0.012, 0.266, 0.178, null],
    [1.75, 0.008, 0.246, 0.162, null],
    [1.86, 0.005, 0.195, 0.132, null],
    [1.915, 0.002, 0.120, 0.098, null],
  ];
  const topGeo = buildClosedShell(topRings, { thickness: 0.0045, segs: 56, vBottomFirst: true });
  const topMesh = new T.Mesh(topGeo, topMat);
  topMesh.name = 'AoqunTop';
  root.add(topMesh);

  // Lower hem piping (+ delicate lace scallops if trimStyle === 'lace')
  const hemPts = [];
  for (let j = 0; j <= 56; j++) {
    const a = (j / 56) * tau;
    const yy = topHemY + hemCurve(a);
    const dr = 0.005 * Math.cos(a * 6);
    hemPts.push(new T.Vector3((0.312 + dr) * Math.sin(a), yy, 0.022 + (0.204 + dr) * Math.cos(a)));
  }
  const hemPipe = new T.Mesh(tubeFromPoints(hemPts, isLace ? 0.0045 : 0.0034, 60, 8), trimMat);
  hemPipe.name = 'AoqunHemTrim';
  root.add(hemPipe);
  if (isLace) {
    const laceGeo = new T.TorusGeometry(0.0055, 0.0022, 5, 10);
    for (let j = 0; j < 44; j++) {
      const a = (j / 44) * tau;
      const bead = new T.Mesh(laceGeo, trimMat);
      bead.name = 'AoqunHemLace';
      const dr = 0.005 * Math.cos(a * 6);
      bead.position.set((0.312 + dr) * Math.sin(a), topHemY + hemCurve(a) - 0.004, 0.022 + (0.204 + dr) * Math.cos(a));
      bead.rotation.y = a;
      root.add(bead);
    }
  }

  // Curved Yuanbao collar & Right Placket + Frog buttons
  const collar = buildYuanbaoCollar(collarH, trimMat, topMat);
  collar.name = 'AoqunCollar';
  root.add(collar);

  const placketPts = [
    new T.Vector3(-0.006, 1.906, 0.102),
    new T.Vector3(-0.088, 1.848, 0.145),
    new T.Vector3(-0.175, 1.765, 0.142),
    new T.Vector3(-0.228, 1.620, 0.118),
    new T.Vector3(-0.256, 1.440, 0.102),
    new T.Vector3(-0.285, topHemY + 0.04, 0.095),
  ];
  const placket = new T.Mesh(tubeFromPoints(placketPts, 0.0036, 40, 8), trimMat);
  placket.name = 'AoqunPlacketPiping';
  root.add(placket);

  const frogs = new T.Group();
  frogs.name = 'AoqunFrogButtons';
  addFrogButton(frogs, new T.Vector3(0.0, 1.907 + collarH * 0.18, 0.100), frogMat, new T.Vector3(1, 0, 0), new T.Vector3(0, 0, 1), 0.92);
  addFrogButton(frogs, new T.Vector3(-0.085, 1.848, 0.146), frogMat, new T.Vector3(0.86, 0.44, 0.22), new T.Vector3(-0.25, 0.15, 0.95), 0.95);
  addFrogButton(frogs, new T.Vector3(-0.172, 1.762, 0.140), frogMat, new T.Vector3(0.72, 0.45, 0.52), new T.Vector3(-0.48, 0.10, 0.87), 0.92);
  root.add(frogs);

  // 2. Signature Wide 7-Point Bell Sleeves following the bare-arm centreline (平肩连袖倒大袖).
  // Rings are perpendicular to the local arm tangent, so the wide cuff hangs across the arm
  // instead of being cut flat parallel to the ground, and the sleeve clears the arm.
  const shoulderY = 1.80;
  const sleeveDrop = sleeveLen * 0.70;
  const sleeveTotalLen = sleeveLen + 0.060;
  const aoqunSleeves = [];
  for (const sign of [-1, 1]) {
    const sRings = [];
    const liningRings = [];
    const steps = 9;
    let cuffCenter = null, cuffAxis = null, cuffRu = 0, cuffRv = 0;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const y = shoulderY - f * sleeveDrop;
      const sec = armSectionAt(y);
      const above = armSectionAt(Math.min(1.78, y + 0.03));
      const below = armSectionAt(Math.max(1.21, y - 0.03));
      const tangent = new T.Vector3(
        sign * (below[1] - above[1]),
        below[0] - above[0],
        below[2] - above[2],
      ).normalize();
      const center = new T.Vector3(sign * sec[1], y, sec[2]);
      const flareEase = Math.pow(f, 0.92);
      // Bell sleeve: starts as a fitted cap around the deltoid, flares toward the cuff.
      const ru = lerp(0.072, 0.148 * sleeveFlare, flareEase);
      const rv = lerp(0.114, 0.172 * sleeveFlare, flareEase);
      sRings.push([center, ru, rv]);
      if (f >= 0.42) liningRings.push([center.clone(), ru - 0.0035, rv - 0.0035]);
      if (i === steps) { cuffCenter = center; cuffAxis = tangent; cuffRu = ru; cuffRv = rv; }
    }
    const sleeve = new T.Mesh(axisLoft(sRings, cuffAxis, 32, 0.56, sleeveTotalLen / 1.15), topMat);
    sleeve.name = 'AoqunSleeve' + (sign < 0 ? 'L' : 'R');
    root.add(sleeve);

    const lining = new T.Mesh(axisLoft(liningRings, cuffAxis, 32, 0.56, 0.4), liningMat);
    lining.name = 'AoqunSleeveLining' + (sign < 0 ? 'L' : 'R');
    root.add(lining);
    aoqunSleeves.push({sleeve,lining});

    const cPts = axisRingPoints(cuffCenter, cuffAxis, cuffRu, cuffRv, 32);
    const cuffPipe = new T.Mesh(tubeFromPoints(cPts, isLace ? 0.0044 : 0.0036, 36, 8), trimMat);
    cuffPipe.name = 'AoqunCuffTrim' + (sign < 0 ? 'L' : 'R');
    root.add(cuffPipe);

    if (isLace) {
      const cLaceGeo = new T.TorusGeometry(0.0052, 0.0020, 5, 10);
      const n = cuffAxis.clone().normalize();
      const ref = Math.abs(n.z) < 0.92 ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0);
      const uAxis = new T.Vector3().crossVectors(n, ref).normalize();
      const vAxis = new T.Vector3().crossVectors(n, uAxis).normalize();
      for (let j = 0; j < 26; j++) {
        const a = (j / 26) * tau;
        const su = Math.sin(a) * cuffRu, sv = Math.cos(a) * cuffRv;
        const bead = new T.Mesh(cLaceGeo, trimMat);
        bead.name = 'AoqunCuffLace' + (sign < 0 ? 'L' : 'R');
        bead.position.set(
          cuffCenter.x + uAxis.x * su + vAxis.x * sv,
          cuffCenter.y + uAxis.y * su + vAxis.y * sv,
          cuffCenter.z + uAxis.z * su + vAxis.z * sv,
        );
        bead.rotation.y = a;
        root.add(bead);
      }
    }
  }

  // 3. High-Waisted Mid-Calf Jacquard Skirt (v=0 at bottom hem -> v=1 at waist so hem floral border aligns cleanly!)
  const skirtRings = [
    [skirtHemY, 0.042, 0.342 + skirtFlare * 0.105, 0.246 + skirtFlare * 0.072, a => 0.009 * Math.cos(a * 14)],
    [lerp(skirtHemY, 0.85, 0.45), 0.042, 0.326 + skirtFlare * 0.070, 0.228 + skirtFlare * 0.050, a => 0.006 * Math.cos(a * 14)],
    [0.85, 0.040, 0.308 + skirtFlare * 0.036, 0.205 + skirtFlare * 0.025, a => 0.004 * Math.cos(a * 14)],
    [1.12, 0.036, 0.290, 0.184, null],
    [1.34, 0.024, 0.258, 0.168, null],
  ];
  const skirtGeo = buildClosedShell(opts.drape?drapeRings(skirtRings):skirtRings, { thickness: 0.004, segs: 56, vBottomFirst: true });
  const skirtMesh = new T.Mesh(skirtGeo, skirtMat);
  skirtMesh.name = 'AoqunSkirt';
  root.add(skirtMesh);

  root.userData.garmentMotion = {
    targets: [skirtMesh],
    twist: 0,
    vel: 0,
    cloth: [
      ...aoqunSleeves.map(({sleeve,lining}) => createClothSolve(sleeve, { lining, pinRows: 2, stiffness: 0.68, gravity: 0.46, collider: 0.18 })),
      !opts.drape && createClothSolve(skirtMesh, { pinRows: 3, stiffness: 0.64, gravity: 0.50, collider: 0.24 }),
    ],
  };
  return root;
}

// Cloth solve state for one garment: a pinned top row plus free rows below it.
// Particles carry position/previous/rest; distance constraints keep the weave from stretching,
// and a soft body collider keeps cloth outside the mannequin.
function createClothSolve(mesh, { lining, pinRows = 1, stiffness = 0.62, damping = 0.94, gravity = 0.55, collider = null, restBend = 0.18 } = {}) {
  const geo = mesh.geometry;
  const posAttr = geo.attributes.position;
  const count = posAttr.count;
  const index = geo.index;
  if (!index || !count) return null;

  const rest = new Float32Array(count * 3);
  const prev = new Float32Array(count * 3);
  const cur = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const x = posAttr.getX(i), y = posAttr.getY(i), z = posAttr.getZ(i);
    rest[i * 3] = prev[i * 3] = cur[i * 3] = x;
    rest[i * 3 + 1] = prev[i * 3 + 1] = cur[i * 3 + 1] = y;
    rest[i * 3 + 2] = prev[i * 3 + 2] = cur[i * 3 + 2] = z;
  }

  // Vertex adjacency from the index buffer drives structural + bend constraints.
  const neighbours = Array.from({ length: count }, () => new Set());
  const tri = index.array;
  for (let f = 0; f < tri.length; f += 3) {
    const a = tri[f], b = tri[f + 1], c = tri[f + 2];
    neighbours[a].add(b); neighbours[a].add(c);
    neighbours[b].add(a); neighbours[b].add(c);
    neighbours[c].add(a); neighbours[c].add(b);
  }
  const constraints = [];
  const seen = new Set();
  for (let i = 0; i < count; i++) {
    for (const j of neighbours[i]) {
      if (j <= i) continue;
      const key = i * count + j;
      if (seen.has(key)) continue;
      seen.add(key);
      const dx = rest[i * 3] - rest[j * 3], dy = rest[i * 3 + 1] - rest[j * 3 + 1], dz = rest[i * 3 + 2] - rest[j * 3 + 2];
      constraints.push([i, j, Math.hypot(dx, dy, dz)]);
    }
  }

  // Pinned rows = the highest vertices (shoulder / waist), found by scanning unique Y values.
  const ys = Array.from(new Set(Array.from({ length: count }, (_, i) => +rest[i * 3 + 1].toFixed(4)))).sort((a, b) => b - a);
  const pinSet = new Set();
  for (let r = 0; r < Math.min(pinRows, ys.length); r++) {
    const y = ys[r];
    for (let i = 0; i < count; i++) if (Math.abs(rest[i * 3 + 1] - y) < 1e-4) pinSet.add(i);
  }
  // Free weight per vertex: 0 at the pin, ramping to 1 lower down, so cloth hangs instead of popping.
  const lowest = ys[ys.length - 1] ?? 0, highest = ys[0] ?? 1;
  const span = Math.max(1e-4, highest - lowest);
  const weight = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    weight[i] = pinSet.has(i) ? 0 : clamp((highest - rest[i * 3 + 1]) / span, 0, 1);
  }

  // The sleeve and the arm are skinned with the same joint transforms.
  // Project in their shared bind space before the elbow bends.
  const sleeve=mesh.name.includes('Sleeve');
  const arm=sleeve?Array.from({length:count},(_,i)=>armSectionAt(rest[3*i+1])):null;
  const inner=lining?.geometry.attributes.position;
  const innerRest=inner?.array.slice();
  // The first ring is sewn to the shoulder and the last to the cuff trim.
  let stride=0;
  if(sleeve){
    while(stride<count && geo.attributes.uv.getY(stride)===0)stride++;
    weight.fill(0,0,stride);
    weight.fill(0,count-stride);
  }
  return { mesh, geo, posAttr, count, rest, prev, cur, constraints, weight, stiffness, damping, gravity, collider, arm, stride, inner, innerRest, restBend, settled: false };
}

// One Verlet step. `sway` is the showcase turn rate, injected as a tangential push.
function stepClothSolve(state, h, sway = 0) {
  const { count, cur, prev, rest, weight, constraints, stiffness, damping, gravity, collider } = state;
  const push = clamp(sway, -6, 6) * 0.004;
  for (let i = 0; i < count; i++) {
    const w = weight[i];
    if (w <= 0) continue;
    const o = i * 3;
    const vx = (cur[o] - prev[o]) * damping;
    const vy = (cur[o + 1] - prev[o + 1]) * damping;
    const vz = (cur[o + 2] - prev[o + 2]) * damping;
    prev[o] = cur[o]; prev[o + 1] = cur[o + 1]; prev[o + 2] = cur[o + 2];
    // Tangential push perpendicular to the garment axis (x/z plane) plus gravity.
    const rx = cur[o], rz = cur[o + 2];
    const len = Math.hypot(rx, rz) || 1;
    cur[o] += vx + (-rz / len) * push * w;
    cur[o + 1] += vy - gravity * h * h * w;
    cur[o + 2] += vz + (rx / len) * push * w;
  }
  for (let iter = 0; iter < 3; iter++) {
    for (const [i, j, restLen] of constraints) {
      const wi = weight[i], wj = weight[j];
      if (wi <= 0 && wj <= 0) continue;
      const oi = i * 3, oj = j * 3;
      const dx = cur[oj] - cur[oi], dy = cur[oj + 1] - cur[oi + 1], dz = cur[oj + 2] - cur[oi + 2];
      const d = Math.hypot(dx, dy, dz) || 1e-6;
      const diff = (d - restLen) / d;
      const k = stiffness * (wi + wj > 0 ? 1 : 0);
      const si = wi / (wi + wj || 1), sj = wj / (wi + wj || 1);
      cur[oi] += dx * diff * k * si; cur[oi + 1] += dy * diff * k * si; cur[oi + 2] += dz * diff * k * si;
      cur[oj] -= dx * diff * k * sj; cur[oj + 1] -= dy * diff * k * sj; cur[oj + 2] -= dz * diff * k * sj;
    }
    if (collider) {
      // Soft pull back toward the rest surface keeps the solved cloth off the body.
      for (let i = 0; i < count; i++) {
        const w = weight[i];
        if (w <= 0) continue;
        const o = i * 3;
        cur[o] = lerp(cur[o], rest[o], collider * (1 - w * 0.5));
        cur[o + 1] = lerp(cur[o + 1], rest[o + 1], collider * (1 - w * 0.5));
        cur[o + 2] = lerp(cur[o + 2], rest[o + 2], collider * (1 - w * 0.5));
        if(state.arm){
          const [,cx,cz,rx,rz]=state.arm[i];
          const dx=cur[o]-Math.sign(rest[o])*cx,dz=cur[o+2]-cz;
          const r=Math.hypot(dx/(rx+.005),dz/(rz+.005));
          if(r>1e-6&&r<1){
            cur[o]+=dx*(1/r-1);
            cur[o+2]+=dz*(1/r-1);
          }
        }
      }
    }
  }
  // Both sides of the UV seam and the matching lining share motion.
  const {stride,inner,innerRest}=state;
  if(stride){
    for(let i=0;i<count;i+=stride){
      const seam=3*(i+stride-1);
      cur.copyWithin(seam,3*i,3*i+3);
      prev.copyWithin(seam,3*i,3*i+3);
    }
  }
  if(inner){
    const start=cur.length-innerRest.length;
    for(let i=0;i<innerRest.length;i++)inner.array[i]=innerRest[i]+cur[start+i]-rest[start+i];
    inner.needsUpdate=true;
  }
  state.posAttr.array.set(cur);
  state.posAttr.needsUpdate = true;
}

// Gentle inertia lag on lower garment hem when rotating the showcase model
export function updateGarmentPhysics(root, dt, turn = 0) {
  const m = root?.userData?.garmentMotion;
  if (!m || !Number.isFinite(dt) || dt <= 0) return false;
  const h = Math.min(dt, 0.04);
  const omega = clamp((Number.isFinite(turn) ? turn : 0) / Math.max(dt, 1e-4), -10, 10);
  const target = clamp(-omega * 0.018, -0.16, 0.16);
  m.vel += ((target - m.twist) * 28 - m.vel * 7.2) * h;
  m.twist = clamp(m.twist + m.vel * h, -0.22, 0.22);
  for (const mesh of m.targets) {
    if (mesh) mesh.rotation.y = m.twist;
  }
  // Solve the hanging cloth (sleeves + skirt) with the same turn rate as the twist.
  let moving = Math.abs(m.vel) + Math.abs(m.twist) > 1e-4;
  if (m.cloth?.length) {
    const sway = omega * 0.5;
    for (const state of m.cloth) {
      if (!state) continue;
      const energy = Math.abs(sway) + (state.settled ? 0 : 1);
      if (energy < 1e-3) continue;
      stepClothSolve(state, h, sway);
      state.settled = Math.abs(sway) < 1e-3;
      moving = true;
    }
  }
  return moving;
}

// Self-contained binary glTF 2.0 exporter preserving UVs & base colors
export function garmentPatternGLB(kind, parameters = {}) {
  const model = kind === 'aoqun' ? buildAoqun(parameters) : buildQipao(parameters);
  return wearableGLB(model,kind,parameters);
}

export function wearableGLB(model,kind,parameters = {}) {
  model.updateMatrixWorld(true);
  const doc = {
    asset: { version: '2.0', generator: 'W&W extracted garment pattern nodes' },
    scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [],
    accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }],
  };
  if(kind==='atayal-coat'||kind==='seediq-shirt'){
    doc.asset.copyright='織紋取樣 © 國立臺灣史前文化博物館 CC BY-NC '+(kind==='atayal-coat'?'20051700036':'20060300008');
  }
  const chunks = [];
  let length = 0;
  function appendView(array) {
    const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
    const offset = length;
    chunks.push(bytes);
    length += bytes.length;
    const pad = (4 - length % 4) % 4;
    if (pad) { chunks.push(new Uint8Array(pad)); length += pad; }
    return doc.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length }) - 1;
  }
  const textures = new Map();
  function accessor(array, type, componentType, min, max) {
    const vi=appendView(array);
    const compCount = type === 'VEC3' ? 3 : type === 'VEC2' ? 2 : 1;
    return doc.accessors.push({ bufferView: vi, componentType, count: array.length / compCount, type, ...(min ? { min, max } : {}) }) - 1;
  }
  const defaults = kind === 'aoqun' ? aoqunDefaults : qipaoDefaults;
  model.traverseVisible(part => {
    if (!part.isMesh) return;
    const g = part.geometry.clone();
    if(!part.isInstancedMesh)g.applyMatrix4(part.matrixWorld);
    if(!g.attributes.normal)g.computeVertexNormals();
    if(part.material.side===T.BackSide){
      for(let i=0;i<g.attributes.normal.array.length;i++)g.attributes.normal.array[i]*=-1;
    }
    g.computeBoundingBox();
    const pos = accessor(g.attributes.position.array, 'VEC3', 5126, g.boundingBox.min.toArray(), g.boundingBox.max.toArray());
    const normal = accessor(g.attributes.normal.array, 'VEC3', 5126);
    const uvAttr = g.attributes.uv;
    const woven=(part.name.startsWith('Qipao')||kind==='atayal-coat'||kind==='seediq-shirt')&&part.material.map?.isCanvasTexture;
    const patch = (woven||['YiPleatedSkirt','YudenMotif','EstonianSkirt','EstonianBelt','KaisedLinen','KaisedBack','Kiutkuub'].includes(part.name) ||
      ((part.name.startsWith('Simuna')||part.name.startsWith('RearApron'))&&part.material.map?.isCanvasTexture)) && part.material.map;
    if(patch && uvAttr){
      if(woven)for(let i=0;i<uvAttr.count;i++)uvAttr.setXY(i,uvAttr.getX(i)*patch.repeat.x,uvAttr.getY(i)*patch.repeat.y);
      if(patch.flipY)for(let i=0;i<uvAttr.count;i++)uvAttr.setY(i,1-uvAttr.getY(i));
      if(!textures.has(patch)){
        const bytes=Uint8Array.from(atob(patch.image.toDataURL('image/png').split(',')[1]),ch=>ch.charCodeAt(0));
        const source=(doc.images??=[]).push({mimeType:'image/png',bufferView:appendView(bytes)})-1;
        textures.set(patch,(doc.textures??=[]).push({source})-1);
      }
    }
    const uv = uvAttr ? accessor(uvAttr.array, 'VEC2', 5126) : null;
    const idxArray = g.index ? new Uint32Array(g.index.array) : Uint32Array.from({ length: g.attributes.position.count }, (_, i) => i);
    if(part.material.side===T.BackSide){
      for(let i=0;i<idxArray.length;i+=3)[idxArray[i],idxArray[i+1]]=[idxArray[i+1],idxArray[i]];
    }
    const index = accessor(idxArray, 'SCALAR', 5125);
    const fallbackColor = new T.Color(
      part.name.includes('Skirt') ? (parameters.skirtColor || defaults.skirtColor || '#191b1e')
        : part.name.includes('Frog') ? (parameters.frogColor || defaults.frogColor || '#263532')
          : part.name.includes('Piping') || part.name.includes('Trim') || part.name.includes('Lace')
            ? (parameters.pipingColor || parameters.trimColor || defaults.pipingColor || defaults.trimColor || '#3d191b')
            : part.name.includes('Lining') ? (parameters.liningColor || defaults.liningColor || '#ede6d8')
              : (parameters.baseColor || parameters.topColor || defaults.baseColor || defaults.topColor || '#9c292b')
    );
    const color = part.material?.map && !patch ? fallbackColor : (part.material?.color || fallbackColor);
    const mat = doc.materials.push({
      name: part.name,
      pbrMetallicRoughness: { baseColorFactor: [color.r, color.g, color.b, 1], metallicFactor: part.material.metalness??0, roughnessFactor: part.material.roughness??0.92 },
      doubleSided: part.material.side===T.DoubleSide,
    }) - 1;
    if(patch){
      if(part.name==='YudenMotif')doc.materials[mat].alphaMode='BLEND';
      if(part.material.alphaTest>0)Object.assign(doc.materials[mat],{alphaMode:'MASK',alphaCutoff:part.material.alphaTest});
      doc.materials[mat].pbrMetallicRoughness.baseColorTexture={index:textures.get(patch)};
    }
    const attrs = { POSITION: pos, NORMAL: normal, ...(uv !== null ? { TEXCOORD_0: uv } : {}) };
    if(g.attributes.color)attrs.COLOR_0=accessor(g.attributes.color.array,'VEC3',5126);
    const primitives = Array.isArray(part.material) ? g.groups.map(group=>{
      const m=part.material[group.materialIndex];
      const material=doc.materials.push({doubleSided:m.side===T.DoubleSide,pbrMetallicRoughness:{
        baseColorFactor:[...m.color.toArray(),1],metallicFactor:m.metalness,roughnessFactor:m.roughness
      }})-1;
      return {attributes:attrs,indices:accessor(idxArray.slice(group.start,group.start+group.count),'SCALAR',5125),material};
    }) : [{ attributes: attrs, indices: index, material: mat }];
    // Reuse geometry per bead shape. glTF nodes carry individual placement and tint.
    const variants=new Map();
    for(let i=0;i<(part.isInstancedMesh?part.count:1);i++){
      const node={name:part.name};
      const tint=new T.Color();
      if(part.isInstancedMesh){
        const transform=new T.Matrix4();
        part.getMatrixAt(i,transform);
        node.matrix=transform.premultiply(part.matrixWorld).toArray();
        if(part.instanceColor)part.getColorAt(i,tint);
      }
      const key=tint.getHex();
      if(!variants.has(key)){
        if(part.instanceColor){
          const rgb=tint.multiply(color);
          const material=doc.materials.push({...doc.materials[mat],pbrMetallicRoughness:{
            ...doc.materials[mat].pbrMetallicRoughness,baseColorFactor:[...rgb.toArray(),1]
          }})-1;
          variants.set(key,doc.meshes.push({primitives:[{...primitives[0],material}]})-1);
        }else variants.set(key,doc.meshes.push({primitives})-1);
      }
      node.mesh=variants.get(key);
      doc.scenes[0].nodes.push(doc.nodes.length);
      doc.nodes.push(node);
    }
    g.dispose();
  });
  doc.buffers[0].byteLength = length;
  const raw = new TextEncoder().encode(JSON.stringify(doc));
  const jsonLength = Math.ceil(raw.length / 4) * 4;
  const output = new ArrayBuffer(12 + 8 + jsonLength + 8 + length);
  const view = new DataView(output);
  const bytes = new Uint8Array(output);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, output.byteLength, true);
  view.setUint32(12, jsonLength, true);
  view.setUint32(16, 0x4e4f534a, true);
  bytes.fill(32, 20, 20 + jsonLength);
  bytes.set(raw, 20);
  view.setUint32(20 + jsonLength, length, true);
  view.setUint32(24 + jsonLength, 0x004e4942, true);
  let offset = 28 + jsonLength;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  model.traverse(part => {
    part.geometry?.dispose();
    for(const material of [].concat(part.material||[]))material.dispose();
  });
  return output;
}
