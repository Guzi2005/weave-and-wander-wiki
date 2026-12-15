import {stopperGeometry} from './cord-knot.js';
import {brocadeMaterial} from './simuna-damask.js';
import {headDrape} from './simuna-drape.js';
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

const BRAID_START_Y = 0.14;

export const simunaHeadDefaults = Object.freeze({
  hat: true,
  braid: true,
  hatColor: '#183961',
  ribbonColor: '#c75b77',
  ribbonLength: 1,
  braidLength: 1,
  hairColor: '#47322b',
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

  const hair = new T.MeshBasicMaterial({
    color: p.hairColor,
    vertexColors: true,
    side: T.DoubleSide,
  });
  hair.name = 'SimunaHair';
  hair.userData.hairColor = p.hairColor;

  const hairBand = new T.MeshStandardMaterial({
    color: colorOf(mixRgb(hexToRgb(p.hairColor), { r: 0, g: 0, b: 0 }, 0.22)),
    roughness: 0.56,
    metalness: 0.02,
  });
  hairBand.name = 'SimunaHairBand';

  const hairGather = new T.MeshBasicMaterial({
    color: p.hairColor,
    side: T.DoubleSide,
  });
  hairGather.name = 'SimunaHairGather';

  return { fabric, lining, silver, silverGroove, satin: satinMaterial, satinEdge, hair, hairBand, hairGather };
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

function crownPoint(az, v, clearance) {
  const lo = crownBottom(az);
  const el = lerp(lo, Math.PI/2, v/2);
  const point = scalpSurfacePoint(az, el, clearance);
  // Intersect a ray with a stiff, rounded rectangular section. The roof
  // plane drops towards the nape. Blend into the fitted lower binding.
  const c = Math.cos(el), s = Math.sin(el), front = Math.cos(az);
  const wall = c / (.313 + clearance);
  const roof = Math.max(0, s - .38 * c * front) / (.389 + clearance);
  const r = 1 / Math.pow(wall**6 + roof**6, 1/6);
  const radius = scalpRadius(az, el) + clearance;
  point.sub(SCALP_CENTER).setLength(lerp(radius, Math.max(radius,r),smoothstep(v,0,.68))).add(SCALP_CENTER);
  return {point,el,lo};
}

function buildCrownSurface(inner) {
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

function buildSilverRim(materials) {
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
      const [u, v] = profile[j];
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
  rim.userData.section = { height: 0.0124, depth: 0.006 };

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

function crownSeam(materials) {
  const points = Array.from({length:97}, (_,i) =>
    crownPoint(i<48?0:Math.PI, 2-Math.abs(i-48)/24, CROWN_CLEARANCE+.001).point);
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
      add(new T.Vector3(x,y,z),outer ? .022+.076*release : .032+.066*release,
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
  mesh.userData={width:.186,thickness,tailRows,cols,lengthMultiplier:p.ribbonLength};
  mesh.frustumCulled=false;
  const bow=new T.Group();
  bow.name='SimunaBow';
  bow.position.copy(crownPoint(Math.PI,.47,CROWN_CLEARANCE+.003).point);
  bow.add(mesh);
  return bow;
}

// Single three-strand plait
// ---------------------------------------------------------------------------

function braidPath(multiplier) {
  const base = [
    [0, 0.140, -0.337],
    [0, 0.095, -0.344],
    [0.004, 0.020, -0.320],
    [0.012, -0.075, -0.305],
    [0.016, -0.190, -0.270],
    [0.024, -0.310, -0.247],
    [0.034, -0.430, -0.260],
    [0.045, -0.540, -0.258],
    [0.051, -0.635, -0.256],
  ];
  return new T.CatmullRomCurve3(
    base.map(([x, y, z]) => new T.Vector3(
      x,
      BRAID_START_Y + (y - BRAID_START_Y) * multiplier,
      z,
    )),
    false,
    'centripetal',
    0.5,
  );
}

function braidFrames(points) {
  return points.map((point, i) => {
    const tangent = points[Math.min(points.length - 1, i + 1)].clone()
      .sub(points[Math.max(0, i - 1)])
      .normalize();
    const side = new T.Vector3(0, 0, 1).cross(tangent);
    if (side.lengthSq() < 1e-9) side.set(1, 0, 0);
    side.normalize();
    const out = tangent.clone().cross(side).normalize();
    return { tangent, side, out };
  });
}

function braidStrandGeometry(centers, frames, phase, strandIndex) {
  const sides = 10;
  const count = centers.length;
  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];
  let distance = 0;
  for (let i = 0; i < count; i++) {
    if (i > 0) distance += centers[i].distanceTo(centers[i - 1]);
    const t = i / (count - 1);
    let taper = 0.74 + 0.26 * smoothstep(t, 0, 0.08);
    taper *= 1 - 0.85 * smoothstep(t, 0.82, 1);
    const rx = 0.027 * taper;
    const rz = 0.017 * taper;
    const depth = 0.5 + 0.5 * Math.sin(2*phase(t));
    for (let j = 0; j < sides; j++) {
      const angle = (j / sides) * TAU;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const point = centers[i].clone()
        .addScaledVector(frames[i].side, cos * rx)
        .addScaledVector(frames[i].out, sin * rz);
      positions.push(point.x, point.y, point.z);
      const fiber = 0.026 * Math.sin(angle * 3.1 + distance * 38 + strandIndex * 9)
        + 0.012 * Math.sin(distance * 150 + angle);
      const shade = clamp(0.64 + 0.49 * depth + 0.19 * cos + fiber, 0.52, 1.14);
      colors.push(shade, shade, shade);
      uvs.push(j / sides, distance / 0.1);
    }
  }
  for (let i = 0; i < count - 1; i++) {
    for (let j = 0; j < sides; j++) {
      const jn = (j + 1) % sides;
      const a = i * sides + j;
      const b = i * sides + jn;
      const c = (i + 1) * sides + j;
      const d = (i + 1) * sides + jn;
      indices.push(a, b, c, b, d, c);
    }
  }
  // Close both ends with tiny fans so no hair-coloured hole is visible at the
  // root under the HairCap or at the tapered tip.
  const startCenter = positions.length / 3;
  positions.push(centers[0].x, centers[0].y, centers[0].z);
  colors.push(0.55, 0.55, 0.55);
  uvs.push(0.5, 0);
  const endCenter = positions.length / 3;
  positions.push(centers[count - 1].x, centers[count - 1].y, centers[count - 1].z);
  colors.push(0.55, 0.55, 0.55);
  uvs.push(0.5, distance / 0.1);
  for (let j = 0; j < sides; j++) {
    const jn = (j + 1) % sides;
    indices.push(startCenter, j, jn);
    indices.push(endCenter, (count - 1) * sides + jn, (count - 1) * sides + j);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function wrapBand(center, tangent, radius, tube, material, name, scale = [1, 1, 1]) {
  const mesh = new T.Mesh(new T.TorusGeometry(radius, tube, 8, 28), material);
  mesh.name = name;
  const axis = tangent.clone().normalize();
  const side = new T.Vector3(0, 0, 1).cross(axis);
  if (side.lengthSq() < 1e-9) side.set(1, 0, 0);
  side.normalize();
  const out = axis.clone().cross(side).normalize();
  // Align the torus's local x with the plait's side and local y with its
  // thickness so the flattened band wraps the elliptic braid evenly.
  mesh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(side, out, axis));
  mesh.position.copy(center);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  return mesh;
}

function buildBraid(p, materials) {
  const group = new T.Group();
  group.name = 'SimunaBraid';
  const curve = braidPath(p.braidLength);
  const samples = 180;
  const centers = curve.getSpacedPoints(samples);
  const frames = braidFrames(centers);
  const length = curve.getLength();
  const turns = Math.max(3, Math.round(length / 0.247));
  const strands = new T.Group();
  strands.name = 'SimunaBraidStrands';
  const tieT = 0.84;
  const tieIndex = Math.round(tieT * samples);

  for (let s = 0; s < 3; s++) {
    const phaseOffset = (s * TAU) / 3 + 0.38;
    const phase = t => t * turns * TAU + phaseOffset;
    const strandCenters = centers.map((center, i) => {
      const t = i / samples;
      const wiggle = Math.sin(phase(t));
      // A three-strand plait passes over and under alternately. A circular
      // helix would twist all three locks into a rope.
      const lift = Math.sin(2 * phase(t));
      const width = (1 - .32*t) * (1-.89*smoothstep(t,.77,.85));
      return center.clone()
        .addScaledVector(frames[i].side, wiggle * 0.032 * width)
        .addScaledVector(frames[i].out, lift * 0.012 * width);
    });
    const geometry = braidStrandGeometry(strandCenters, frames, phase, s);
    const mesh = new T.Mesh(geometry, materials.hair);
    mesh.name = `SimunaBraidStrand${s}`;
    mesh.userData.phaseOffset = phaseOffset;
    mesh.userData.centerline = strandCenters.map(point => point.toArray());
    strands.add(mesh);
  }
  group.add(strands);

  // The nape gather bridges the visible HairCap to the first braid crossing so
  // the plait does not look as though it floats behind the neck.
  const gatherTop = new T.Vector3(0, 0.226, -0.247);
  const gatherBottom = curve.getPointAt(0.006);
  const gatherDirection = gatherTop.clone().sub(gatherBottom);
  const gather = new T.Mesh(
    new T.CylinderGeometry(0.046, 0.041, 1, 24, 3, true),
    materials.hairGather,
  );
  gather.name = 'SimunaBraidGather';
  gather.position.copy(gatherBottom).addScaledVector(gatherDirection, 0.5);
  gather.scale.y = gatherDirection.length();
  gather.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), gatherDirection.normalize());
  group.add(gather);

  const rootCenter = curve.getPointAt(0.018);
  const rootTangent = curve.getTangentAt(0.018);
  group.add(wrapBand(rootCenter, rootTangent, 0.035, 0.0032, materials.hairGather, 'SimunaBraidRoot', [1.12, 0.82, 1]));

  const tieCenter = curve.getPointAt(tieT);
  const tieTangent = curve.getTangentAt(tieT);
  group.add(wrapBand(tieCenter, tieTangent, 0.022, 0.0046, materials.hairBand, 'SimunaBraidTie', [1.15, 0.85, 1]));
  const secondTie = wrapBand(
    tieCenter.clone().addScaledVector(tieTangent, 0.0055),
    tieTangent,
    0.0215,
    0.0034,
    materials.hairBand,
    'SimunaBraidTieWrap',
    [1.14, 0.84, 1],
  );
  group.add(secondTie);
  const tieKnot = new T.Mesh(stopperGeometry(0.007), materials.satinEdge);
  tieKnot.name = 'SimunaBraidTieKnot';
  tieKnot.position.copy(tieCenter).addScaledVector(frames[tieIndex].side, 0.024);
  group.add(tieKnot);

  // A few loose fibres bridge the hairline so the plait reads as gathered hair
  // rather than a detached prop.
  for (let w = 0; w < 3; w++) {
    const sign = w === 1 ? -1 : 1;
    const wisps = [
      new T.Vector3(sign * (0.007 + w * 0.006), 0.188, -0.295),
      new T.Vector3(sign * (0.016 + w * 0.010), 0.145, -0.336),
      new T.Vector3(sign * (0.012 + w * 0.012), 0.105, -0.348),
    ];
    const wispCurve = new T.CatmullRomCurve3(wisps, false, 'centripetal');
    const mesh = new T.Mesh(
      new T.TubeGeometry(wispCurve, 16, 0.0011, 4, false),
      materials.hairBand,
    );
    mesh.name = `SimunaBraidWisp${w}`;
    group.add(mesh);
  }

  group.userData = {
    strands: 3,
    turns,
    length,
    braidLength: p.braidLength,
    tieT,
  };
  return group;
}

// ---------------------------------------------------------------------------
// Public builder
// ---------------------------------------------------------------------------

export function buildSimunaHead(p = {}) {
  const params = normalizeSimunaHead(p);
  const root = new T.Group();
  root.name = 'SimunaHead';
  root.userData = {
    kind: 'simuna-head',
    parameters: { ...params },
    coordinateSpace: 'Head-local',
    hat: params.hat,
    braid: params.braid,
    // The caller owns the avatar: hide LowBun/LowBun1/... to clear the nape but
    // keep HairCap and the front hair for this braid.
    hideOriginalBun: params.braid,
  };

  if (!params.hat && !params.braid) return root;
  const materials = createMaterials(params);

  if (params.hat) {
    const hat = new T.Group();
    hat.name = 'SimunaHat';
    const outside = new T.Mesh(buildCrownSurface(false), materials.fabric);
    outside.name = 'SimunaCrown';
    const lining = new T.Mesh(buildCrownSurface(true), materials.lining);
    lining.name = 'SimunaCrownLining';
    const silverRim = buildSilverRim(materials);
    const bow=buildBow(params,materials);
    hat.add(outside, lining, silverRim, crownSeam(materials), bow);
    hat.userData = {
      crown: {
        clearance: CROWN_CLEARANCE,
        thickness: CROWN_THICKNESS,
        earPeakAzimuth: EAR_PEAK_AZIMUTH / DEG,
        frontBrowY: crownPoint(0, 0, CROWN_CLEARANCE).point.y,
        earTipY: crownPoint(EAR_PEAK_AZIMUTH, 0, CROWN_CLEARANCE).point.y,
      },
    };
    root.add(hat);
  }

  if (params.braid) root.add(buildBraid(params, materials));
  root.userData.advance=headDrape(root);
  return root;
}
