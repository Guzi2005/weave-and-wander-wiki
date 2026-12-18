import {braidMaterial} from './avatar-flat.js';
import {buildBraidAssembly} from './braid-assembly.js';
import {simunaBraid} from './braid-catalog.js';
import {brocadeMaterial} from './simuna-damask.js';
import {headDrape} from './simuna-drape.js';
import {applyHatFit,normalizeHatFit} from './hat-fit.js';
import * as T from '../vendor/three/build/three.module.js';
import {
  SCALP_CENTER,
  scalpRadius,
  scalpSurfaceNormal,
  scalpSurfacePoint,
} from './scalp-surface.js';

// Simuna female festive headdress: a high, sloping brocade crown with a flat,
// gently arched silver brow band, points above the ears, and a pink satin bow
// at the back whose two wide ribbons fall to the waist. The optional single
// plait is a real three-strand weave and hangs behind the neck/back.
//
// Everything is built in the Wiki avatar's Head-local space (the same space
// used by scalp-surface.js), so callers only have to do:
//   head.add(buildSimunaHead({ ... }));
// The original HairCap and the front hair are deliberately left alone; only
// enable the braid after hiding the avatar's LowBun meshes if desired.

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const { clamp, lerp, smoothstep } = T.MathUtils;

const CROWN_CLEARANCE = 0.024;
const CROWN_THICKNESS = 0.0095;
const LINING_CLEARANCE = CROWN_CLEARANCE - CROWN_THICKNESS;
const RIM_CLEARANCE = CROWN_CLEARANCE + 0.0012;
const EAR_PEAK_AZIMUTH = 1.39; // ≈ 79.6°, directly above the ears

export const simunaHeadDefaults = Object.freeze({
  hat: true,
  braid: true,
  hatColor: '#183961',
  ribbonColor: '#c75b77',
  ribbonLength: 1,
  ribbonWidth: 1,
  crownHeight: 1,
  crownSlope: 21,
  rimWidth: 1,
  ...normalizeHatFit(),
  braidLength: 1,
  hairColor: simunaBraid.发色,
});

const HEX = /^#[0-9a-f]{6}$/i;

function normalizeHex(value, fallback) {
  return typeof value === 'string' && HEX.test(value) ? value.toLowerCase() : fallback;
}

function normalizeMultiplier(value, fallback, min, max) {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  return Number(clamp(Number.isFinite(n) ? n : fallback, min, max).toFixed(3));
}

function normalizeFlag(value, fallback) {
  if (value === undefined || value === null) return fallback;
  if (typeof value === 'string') {
    return !['', '0', 'off', 'false', 'none'].includes(value.trim().toLowerCase());
  }
  return Boolean(value);
}

// Public parameter normalization. ribbonLength and braidLength are multipliers
// (1 = the default "to the waist" / mid-back length), not metres.
export function normalizeSimunaHead(input = {}) {
  input = input && typeof input === 'object' ? input : {};
  return {
    hat: normalizeFlag(input.hat, simunaHeadDefaults.hat),
    braid: normalizeFlag(input.braid, simunaHeadDefaults.braid),
    hatColor: normalizeHex(input.hatColor, simunaHeadDefaults.hatColor),
    ribbonColor: normalizeHex(input.ribbonColor, simunaHeadDefaults.ribbonColor),
    hairColor: normalizeHex(input.hairColor, simunaHeadDefaults.hairColor),
    ribbonLength: normalizeMultiplier(input.ribbonLength, simunaHeadDefaults.ribbonLength, 0.35, 1.8),
    ribbonWidth: normalizeMultiplier(input.ribbonWidth, simunaHeadDefaults.ribbonWidth, .7, 1.3),
    crownHeight: normalizeMultiplier(input.crownHeight, simunaHeadDefaults.crownHeight, .85, 1.2),
    crownSlope: normalizeMultiplier(input.crownSlope, simunaHeadDefaults.crownSlope, 8, 30),
    rimWidth: normalizeMultiplier(input.rimWidth, simunaHeadDefaults.rimWidth, .6, 1.5),
    ...normalizeHatFit(input),
    braidLength: normalizeMultiplier(input.braidLength, simunaHeadDefaults.braidLength, 0.35, 1.9),
  };
}

// ---------------------------------------------------------------------------
// Small texture helpers. Canvas is browser-only; Node tests exercise the same
// geometry and material setup with map = null instead of failing on document.
// ---------------------------------------------------------------------------

function hexToRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function mixRgb(a, b, t) {
  return {
    r: lerp(a.r, b.r, t),
    g: lerp(a.g, b.g, t),
    b: lerp(a.b, b.b, t),
  };
}

function rgba(c, alpha = 1) {
  return `rgba(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)},${alpha})`;
}

function colorOf(c) {
  return new T.Color(c.r / 255, c.g / 255, c.b / 255);
}

function makeCanvasTexture(width, height, paint, srgb = true) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  paint(ctx, width, height);
  const texture = new T.CanvasTexture(canvas);
  if (srgb) texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = T.RepeatWrapping;
  texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function paintSatin(ctx, width, height, ribbonColor) {
  const base = hexToRgb(ribbonColor);
  ctx.fillStyle=rgba(base);
  ctx.fillRect(0,0,width,height);
  for (let x = 0; x < width; x += 2) {
    ctx.strokeStyle = x % 6 === 0 ? 'rgba(255,246,250,.13)' : 'rgba(70,18,38,.055)';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 3) {
    ctx.strokeStyle = 'rgba(255,248,250,.07)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  // Deterministic slubs make the satin feel like a real Ribbon rather than a gradient.
  let seed = 0x9e3779b1;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 90; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const len = 1.5 + rand() * 5;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(255,247,250,.11)' : 'rgba(85,24,45,.08)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(Math.min(width, x + len), y + rand() * 1.4);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(70,18,38,.20)';
  ctx.fillRect(0, 0, 3, height);
  ctx.fillRect(width - 3, 0, 3, height);
}

function paintSatinHeight(ctx, width, height) {
  ctx.fillStyle = '#858585';
  ctx.fillRect(0, 0, width, height);
  for (let x = 0; x < width; x += 2) {
    ctx.strokeStyle = x % 6 === 0 ? 'rgba(225,225,225,.28)' : 'rgba(45,45,45,.16)';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 3) {
    ctx.strokeStyle = 'rgba(220,220,220,.18)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(25,25,25,.32)';
  ctx.fillRect(0, 0, 3, height);
  ctx.fillRect(width - 3, 0, 3, height);
}

function makeSatinTextures(ribbonColor) {
  return {
    map: makeCanvasTexture(256, 512, (ctx, w, h) => paintSatin(ctx, w, h, ribbonColor), true),
    bumpMap: makeCanvasTexture(256, 512, (ctx, w, h) => paintSatinHeight(ctx, w, h), false),
  };
}

// Brushed-metal micro-normal-ish bump; DataTexture is safe in Node as well.
function makeSilverBump() {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = 128
        + 19 * Math.sin(((y + 0.5) * TAU) / 4)
        + 5 * Math.sin((x + y) * 0.91)
        + 3 * Math.sin(y * 2.71 + x * 0.37);
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = clamp(Math.round(v), 0, 255);
      data[i + 3] = 255;
    }
  }
  const texture = new T.DataTexture(data, size, size);
  texture.wrapS = T.RepeatWrapping;
  texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function createMaterials(p) {
  const satin = makeSatinTextures(p.ribbonColor);
  const silverBump = makeSilverBump();

  const fabric = brocadeMaterial(p.hatColor);

  const lining = new T.MeshStandardMaterial({
    color: '#101a36',
    roughness: 0.84,
    metalness: 0.02,
    side: T.FrontSide,
  });
  lining.name = 'SimunaCrownLining';

  const silver = new T.MeshStandardMaterial({
    color: '#d9dee6',
    metalness: 0.94,
    roughness: 0.23,
    bumpMap: silverBump,
    bumpScale: 0.00055,
  });
  silver.name = 'SimunaSilver';
  silver.userData.finish = 'polished-silver';

  const silverGroove = new T.MeshStandardMaterial({
    color: '#8f97a2',
    metalness: 0.9,
    roughness: 0.34,
  });

  const satinMaterial = new T.MeshPhysicalMaterial({
    color: satin.map ? '#ffffff' : p.ribbonColor,
    map: satin.map,
    bumpMap: satin.bumpMap,
    bumpScale: 0.0009,
    roughness: 0.32,
    metalness: 0.04,
    sheen: 1,
    sheenRoughness: 0.4,
    sheenColor: colorOf(mixRgb(hexToRgb(p.ribbonColor), { r: 255, g: 246, b: 250 }, 0.5)),
    clearcoat: 0.14,
    clearcoatRoughness: 0.42,
    side: T.DoubleSide,
  });
  satinMaterial.name = 'SimunaSatin';
  satinMaterial.userData.ribbonColor = p.ribbonColor;
  satinMaterial.userData.finish = 'satin';

  const satinEdge = satinMaterial.clone();
  satinEdge.name = 'SimunaSatinEdge';
  if (!satin.map) satinEdge.color.copy(colorOf(mixRgb(hexToRgb(p.ribbonColor), { r: 70, g: 20, b: 36 }, 0.28)));
  satinEdge.roughness = 0.4;

  return { fabric, lining, silver, silverGroove, satin: satinMaterial, satinEdge };
}

// ---------------------------------------------------------------------------
// Crown silhouette and fitted surfaces
// ---------------------------------------------------------------------------

function crownBottom(az) {
  const a = Math.abs(az);
  // A nearly level forehead edge turns down at the temple, then rises
  // behind the ear to meet the folded ribbon (photographs 31027/31033).
  const fall = smoothstep(a, .80, 1.48);
  const back = smoothstep(a, 1.43, 2.26);
  return (20 - 3*smoothstep(a, 0, .64) - 23*fall + 27*back) * DEG;
}

function crownPoint(az, v, clearance, p) {
  const lo = crownBottom(az);
  const el = lerp(lo, Math.PI/2, v/2);
  const point = scalpSurfacePoint(az, el, clearance);
  // Intersect a ray with a stiff, rounded rectangular section. The roof
  // plane drops towards the nape. Blend into the fitted lower binding.
  const c = Math.cos(el), s = Math.sin(el), front = Math.cos(az);
  const wall = c / (.313 + clearance);
  const roof = Math.max(0, s - Math.tan(p.crownSlope*DEG) * c * front) / (.389*p.crownHeight + clearance);
  const r = 1 / Math.pow(wall**6 + roof**6, 1/6);
  const radius = scalpRadius(az, el) + clearance;
  point.sub(SCALP_CENTER).setLength(lerp(radius, Math.max(radius,r),smoothstep(v,0,.68))).add(SCALP_CENTER);
  return {point,el,lo};
}

function buildCrownSurface(inner, p) {
  const columns = 192;
  const rows = 52;
  const position = [];
  const uv = [];
  const indices = [];
  for (let i = 0; i <= columns; i++) {
    const az = -Math.PI + (TAU * i) / columns;
    for (let j = 0; j <= rows; j++) {
      const { point, el, lo } = crownPoint(
        az,
        2*j / rows,
        inner ? LINING_CLEARANCE : CROWN_CLEARANCE,
        p,
      );
      position.push(point.x, point.y, point.z);
      // Align the brow and ear tip with the photographed edge. The hidden
      // side is mirrored around the front seam. Fade into plain satin above.
      const a=Math.abs(az),u=.082+.68*a/1.48;
      const lower=.42-.045*smoothstep(a,0,.8)-.34*smoothstep(a,.8,1.48)+.29*smoothstep(a,1.48,2.26);
      uv.push(u,lower+(el-lo)*.73);
    }
  }
  for (let i = 0; i < columns; i++) {
    for (let j = 0; j < rows; j++) {
      const a = i * (rows + 1) + j;
      const b = (i + 1) * (rows + 1) + j;
      const c = a + 1;
      const d = b + 1;
      if (inner) indices.push(a, c, b, b, c, d);
      else indices.push(a, b, c, b, d, c);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

// The silver brow band is a real solid section: a beveled ridge with a flat
// seating face against the brocade, not a flat card. Its front centre sits a
// little higher than its ends, giving the "微拱" brow line.
const RIM_PROFILE = [
  [-0.0062, 0],
  [-0.0054, 0.0026],
  [-0.0040, 0.0042],
  [0, 0.0060],
  [0.0040, 0.0042],
  [0.0054, 0.0026],
  [0.0062, 0],
];

function orientOutward(geometry, center) {
  geometry.computeVertexNormals();
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const index = geometry.index;
  const rel = new T.Vector3();
  let score = 0;
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i);
    rel.fromBufferAttribute(position, a).sub(center);
    score += normal.getX(a) * rel.x + normal.getY(a) * rel.y + normal.getZ(a) * rel.z;
  }
  if (score >= 0) return;
  const array = index.array;
  for (let i = 0; i < array.length; i += 3) {
    const swap = array[i + 1];
    array[i + 1] = array[i + 2];
    array[i + 2] = swap;
  }
  index.needsUpdate = true;
  geometry.computeVertexNormals();
}

function buildSilverRim(materials, p) {
  const samples = 288;
  const profile = RIM_PROFILE;
  const position = [];
  const uv = [];
  const indices = [];
  const out = new T.Vector3();
  const up = new T.Vector3();
  const ridge = [];
  for (let i = 0; i < samples; i++) {
    const az = -Math.PI + (TAU * i) / samples;
    const el = crownBottom(az);
    const base = scalpSurfacePoint(az, el, RIM_CLEARANCE);
    out.copy(scalpSurfaceNormal(az, el));
    up.copy(scalpSurfacePoint(az, el + 0.025, RIM_CLEARANCE))
      .sub(scalpSurfacePoint(az, el - 0.025, RIM_CLEARANCE))
      .normalize();
    for (let j = 0; j < profile.length; j++) {
      const u = profile[j][0]*p.rimWidth, v = profile[j][1];
      position.push(
        base.x + up.x * u + out.x * v,
        base.y + up.y * u + out.y * v,
        base.z + up.z * u + out.z * v,
      );
      uv.push((i / samples) * 10, j / (profile.length - 1));
    }
    const centerIndex = 3;
    ridge.push(base.clone().addScaledVector(out, profile[centerIndex][1]));
  }
  for (let i = 0; i < samples; i++) {
    const ni = (i + 1) % samples;
    for (let j = 0; j < profile.length; j++) {
      const jn = (j + 1) % profile.length;
      const a = i * profile.length + j;
      const b = ni * profile.length + j;
      const c = i * profile.length + jn;
      const d = ni * profile.length + jn;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  orientOutward(geometry, SCALP_CENTER);

  const rim = new T.Mesh(geometry, materials.silver);
  rim.name = 'SimunaSilverRim';
  rim.userData.section = { height: 0.0124*p.rimWidth, depth: 0.006 };

  const grooveCurve = new T.CatmullRomCurve3(ridge, true, 'centripetal');
  const groove = new T.Mesh(
    new T.TubeGeometry(grooveCurve, samples * 2, 0.0009, 5, true),
    materials.silverGroove,
  );
  groove.name = 'SimunaSilverRimGroove';

  const group = new T.Group();
  group.name = 'SimunaSilverRimGroup';
  group.add(rim, groove);
  return group;
}

function crownSeam(materials, p) {
  const points = Array.from({length:97}, (_,i) =>
    crownPoint(i<48?0:Math.PI, 2-Math.abs(i-48)/24, CROWN_CLEARANCE+.001,p).point);
  const seam = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),128,.0019,6), materials.fabric);
  seam.name = 'SimunaCrownSeam';
  return seam;
}

// ---------------------------------------------------------------------------
// Ribbon / bow geometry
// ---------------------------------------------------------------------------

// From one cut end to the other. Guides carry the centre, gathered half
// width and warp orientation through both hairpin folds and the centre wrap.
function buildBow(p, materials) {
  const tailRows=84, lateral=16, cols=lateral+1, thickness=.003;
  const frames=[];
  const add=(center,width,axis,fold)=>frames.push({center,width,axis,fold});
  function tail(sign) {
    const outer=sign>0;
    const length=(outer ? .91 : .986)*p.ribbonLength;
    for(let i=0;i<=tailRows;i++){
      const t=(outer ? i : tailRows-i)/tailRows;
      const d=length*t;
      const release=1-Math.exp(-d/.117);
      const x=outer
        ? .017-.157*release+.025*Math.sin(6*d)*release
        : -.016+.09*release+.017*Math.sin(5*d+.3)*release;
      const y=(outer ? -.035 : -.047)-d;
      // Clear the nape and braid before approaching the upper back.
      const z=(outer ? -.077-.009*release : -.046)-.036*smoothstep(d,.04,.31)
        +.077*smoothstep(d,.36,.82)+.008*Math.sin(9*d)*release;
      const twist=outer ? -.46+.82*release-.5*Math.sin(7*d)
        : .42-.45*release+.25*Math.sin(6*d);
      const width = lerp(outer?.022:.032, .098*p.ribbonWidth, release);
      add(new T.Vector3(x,y,z),width,
        new T.Vector3(Math.cos(twist),0,Math.sin(twist)),.011-.004*release);
    }
  }
  tail(-1);
  // x, y, z, half width, crosswise direction. The near return passes
  // over the gathered centre, the opposite return runs under the wrap.
  const guides=[
    [-.016,-.047,-.046,.032,1,0,.46],
    [-.022,.005,-.037,.025,1,.4,-.4],
    [-.068,.027,-.007,.048,.26,1,0],
    [-.137,.035,.027,.065,.16,1,.16],
    [-.166,.028,.007,.065,.18,1,.1],
    [-.141,.021,-.023,.062,.16,1,0],
    [-.084,.009,-.057,.052,.11,1,-.1],
    [-.009,.001,-.064,.029,0,1,.04],
    [.082,.014,-.054,.054,-.12,1,.12],
    [.148,.029,-.026,.069,-.28,1,.04],
    [.159,.023,.004,.069,-.23,1,0],
    [.132,.029,.025,.06,-.21,1,-.1],
    [.057,.005,-.009,.037,-.3,1,0],
    [.011,-.029,-.021,.024,-1,.6,0],
    [-.006,-.045,-.044,.03,-1,.08,0],
    [-.012,-.026,-.082,.033,-1,-.16,0],
    [-.006,.021,-.091,.036,-1,-.21,0],
    [.005,.049,-.055,.033,-1,-.15,0],
    [.01,.037,-.024,.029,-1,.1,0],
    [.018,-.008,-.028,.025,-1,.1,-.2],
    [.017,-.012,-.045,.02,-1,0,-.4],
    [.018,-.017,-.063,.021,-1,.2,.1],
    [.017,-.035,-.077,.022,-1,0,.5],
  ];
  const path=new T.CatmullRomCurve3(guides.map(g=>new T.Vector3(...g.slice(0,3))));
  const steps=(guides.length-1)*7;
  for(let i=1;i<steps;i++){
    const k=Math.floor(i/7), f=i/7-k, a=guides[k], b=guides[k+1];
    const val=j=>lerp(a[j],b[j],f);
    add(path.getPoint(i/steps),val(3),new T.Vector3(val(4),val(5),val(6)),.003+.004*smoothstep(val(3),.025,.067));
  }
  tail(1);
  const count=frames.length;
  const positions=[],uvs=[],indices=[];
  let distance=0;
  for(let i=0;i<count;i++){
    const {center,width,axis,fold}=frames[i];
    if(i)distance+=center.distanceTo(frames[i-1].center);
    const tangent=frames[Math.min(count-1,i+1)].center.clone()
      .sub(frames[Math.max(0,i-1)].center).normalize();
    const side=axis.addScaledVector(tangent,-axis.dot(tangent)).normalize();
    if(i&&side.dot(frames[i-1].axis)<0)side.negate();
    const normal=tangent.clone().cross(side);
    const end=smoothstep(Math.abs(i-(count-1)/2),(count-1)/2-6,(count-1)/2);
    for(const layer of [-1,1]){
      for(let j=0;j<=lateral;j++){
        const s=2*j/lateral-1;
        const ripple=fold*(Math.cos(s*4.6+1.1*Math.sin(distance*9))+.42*Math.sin(s*8+distance*5));
        const q=center.clone().addScaledVector(side,width*s)
          .addScaledVector(normal,ripple+layer*thickness/2)
          .addScaledVector(tangent,Math.sign((count-1)/2-i)*end*.018*(1-Math.abs(s)));
        positions.push(q.x,q.y,q.z);
        uvs.push(j/lateral,distance/.46);
      }
    }
  }
  const front = (i, j) => 2 * i * cols + j;
  const back = (i, j) => (2*i+1) * cols + j;
  for (let i = 0; i < count-1; i++) {
    const ni = i+1;
    for (let j = 0; j < lateral; j++) {
      indices.push(
        front(i, j), front(i, j + 1), front(ni, j),
        front(i, j + 1), front(ni, j + 1), front(ni, j),
      );
      indices.push(
        back(i, j), back(ni, j), back(i, j + 1),
        back(i, j + 1), back(ni, j), back(ni, j + 1),
      );
    }
    indices.push(
      front(i,0), front(ni,0), back(i,0),
      front(ni,0), back(ni,0), back(i,0),
      front(ni,lateral), front(i,lateral), back(i,lateral),
      back(ni,lateral), front(ni,lateral), back(i,lateral),
    );
  }
  {
    const last = count - 1;
    for (let j = 0; j < lateral; j++) {
      indices.push(
        front(0, j), back(0, j), front(0, j + 1),
        front(0, j + 1), back(0, j), back(0, j + 1),
        front(last, j), front(last, j + 1), back(last, j),
        front(last, j + 1), back(last, j + 1), back(last, j),
      );
    }
  }

  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  const mesh=new T.Mesh(geometry,materials.satin);
  mesh.name='SimunaRibbon';
  mesh.userData={width:.196*p.ribbonWidth,thickness,tailRows,cols,lengthMultiplier:p.ribbonLength};
  mesh.frustumCulled=false;
  const bow=new T.Group();
  bow.name='SimunaBow';
  bow.position.copy(crownPoint(Math.PI,.47,CROWN_CLEARANCE+.003,p).point);
  bow.add(mesh);
  return bow;
}

function buildBraid(p) {
  const parameters = {...simunaBraid, length:simunaBraid.length*p.braidLength, 发色:p.hairColor};
  const mesh = new T.Mesh(buildBraidAssembly(parameters), braidMaterial());
  mesh.name = 'SimunaBraid';
  mesh.userData = {parameters, length:parameters.length, braidLength:p.braidLength, tieT:parameters.tie_position};
  return mesh;
}

// Public builder
// ---------------------------------------------------------------------------

export function buildSimunaHead(p = {}) {
  const params = normalizeSimunaHead(p);
  const root = new T.Group();
  root.name = 'SimunaHead';
  root.userData = {
    kind: 'simuna-head',
    ownsClothMotion: true,
    parameters: { ...params },
    coordinateSpace: 'Head-local',
    hat: params.hat,
    braid: params.braid,
    // The caller owns the avatar: hide LowBun/LowBun1/... to clear the nape but
    // keep HairCap and the front hair for this braid.
    hideOriginalBun: params.braid,
  };

  if (!params.hat && !params.braid) return root;
  if (params.hat) {
    const materials = createMaterials(params);
    const hat = new T.Group();
    hat.name = 'SimunaHat';
    const outside = new T.Mesh(buildCrownSurface(false,params), materials.fabric);
    outside.name = 'SimunaCrown';
    const lining = new T.Mesh(buildCrownSurface(true,params), materials.lining);
    lining.name = 'SimunaCrownLining';
    const silverRim = buildSilverRim(materials,params);
    const bow=buildBow(params,materials);
    hat.add(outside, lining, silverRim, crownSeam(materials,params), bow);
    hat.userData = {
      crown: {
        clearance: CROWN_CLEARANCE,
        thickness: CROWN_THICKNESS,
        earPeakAzimuth: EAR_PEAK_AZIMUTH / DEG,
        frontBrowY: crownPoint(0, 0, CROWN_CLEARANCE,params).point.y,
        earTipY: crownPoint(EAR_PEAK_AZIMUTH, 0, CROWN_CLEARANCE,params).point.y,
      },
    };
    root.add(hat);
    root.userData.applyHatFit = values => {
      const fit = normalizeHatFit(values);
      Object.assign(root.userData.parameters,fit);
      applyHatFit(hat,fit);
      root.userData.advance.refit();
    };
  }

  if (params.braid) root.add(buildBraid(params));
  root.userData.advance=headDrape(root);
  root.userData.applyHatFit?.(params);
  return root;
}
