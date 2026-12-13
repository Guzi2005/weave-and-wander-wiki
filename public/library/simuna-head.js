import * as T from '../vendor/three/build/three.module.js';
import {
  SCALP_CENTER,
  scalpRadius,
  scalpSurfaceNormal,
  scalpSurfacePoint,
} from './scalp-surface.js';

// Simuna female festive headdress: a low navy brocade crown with a flat,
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

const CROWN_CLEARANCE = 0.016;
const CROWN_THICKNESS = 0.0095;
const LINING_CLEARANCE = CROWN_CLEARANCE - CROWN_THICKNESS;
const RIM_CLEARANCE = CROWN_CLEARANCE + 0.0012;
const EAR_PEAK_AZIMUTH = 1.39; // ≈ 79.6°, directly above the ears
const BOW_ELEVATION = 16 * DEG;
const BRAID_START_Y = 0.14;

export const simunaHeadDefaults = Object.freeze({
  hat: true,
  braid: true,
  hatColor: '#172a5c',
  ribbonColor: '#e7a6b8',
  ribbonLength: 1,
  braidLength: 1,
  hairColor: '#2b2320',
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

// One embossed damask tile: a central rosette, four scrolled vines and corner
// leaves. It is painted twice (offset shadow + gold) to read as metal thread.
function paintDamask(ctx, cx, cy, size, palette) {
  const s = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  const draw = (offset, stroke, fill, widthScale) => {
    ctx.save();
    ctx.translate(offset, offset * 1.15);
    ctx.lineWidth = Math.max(1, size * 0.019) * widthScale;
    ctx.strokeStyle = stroke;
    ctx.fillStyle = fill;
    for (let k = 0; k < 8; k++) {
      ctx.save();
      ctx.rotate((k * TAU) / 8);
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.29, s * 0.095, s * 0.255, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.125, 0, TAU);
    ctx.fill();
    ctx.stroke();
    for (let k = 0; k < 4; k++) {
      ctx.save();
      ctx.rotate((k * TAU) / 4 + Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.30);
      ctx.bezierCurveTo(s * 0.31, -s * 0.43, s * 0.56, -s * 0.16, s * 0.41, -s * 0.01);
      ctx.bezierCurveTo(s * 0.33, s * 0.09, s * 0.17, -s * 0.01, s * 0.235, -s * 0.14);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.56);
      ctx.quadraticCurveTo(s * 0.13, -s * 0.79, s * 0.29, -s * 0.64);
      ctx.quadraticCurveTo(s * 0.14, -s * 0.50, 0, -s * 0.56);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    for (let k = 0; k < 4; k++) {
      ctx.save();
      ctx.rotate((k * TAU) / 4);
      ctx.beginPath();
      ctx.moveTo(s * 0.47, -s * 0.46);
      ctx.quadraticCurveTo(s * 0.68, -s * 0.53, s * 0.73, -s * 0.33);
      ctx.quadraticCurveTo(s * 0.57, -s * 0.30, s * 0.47, -s * 0.46);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  };
  draw(size * 0.032, palette.shadow, 'rgba(0,0,0,0)', 0.9);
  draw(0, palette.stroke, palette.fill, 1);
  ctx.globalAlpha = 0.52;
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = Math.max(1, size * 0.009);
  for (let k = 0; k < 8; k++) {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.17 + (k % 2) * s * 0.013, k * (TAU / 8), k * (TAU / 8) + 0.22);
    ctx.stroke();
  }
  ctx.restore();
}

function paintBrocade(ctx, width, height, hatColor) {
  const base = hexToRgb(hatColor);
  const deep = mixRgb(base, { r: 4, g: 8, b: 20 }, 0.45);
  const mid = mixRgb(base, { r: 64, g: 86, b: 142 }, 0.16);
  const wash = ctx.createLinearGradient(0, 0, width, height);
  wash.addColorStop(0, rgba(mid));
  wash.addColorStop(0.48, rgba(base));
  wash.addColorStop(1, rgba(deep));
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);

  // Diagonal twill and a fine weft give the cloth its woven tooth.
  ctx.lineWidth = 1;
  for (let x = -height; x < width + height; x += 5) {
    ctx.strokeStyle = 'rgba(160,190,255,.085)';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + height * 0.52, height);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,3,14,.17)';
    ctx.beginPath();
    ctx.moveTo(x + 2, 0);
    ctx.lineTo(x + 2 + height * 0.52, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 4) {
    ctx.strokeStyle = y % 8 ? 'rgba(190,210,255,.035)' : 'rgba(0,0,0,.10)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  const gold = ctx.createLinearGradient(0, 0, width, height);
  gold.addColorStop(0, '#f7dfa2');
  gold.addColorStop(0.28, '#d9b15a');
  gold.addColorStop(0.52, '#a8792e');
  gold.addColorStop(0.76, '#e6c573');
  gold.addColorStop(1, '#f9e9b8');
  ctx.globalAlpha=.23;
  const cells = 3;
  const step = width / cells;
  for (let gy = -1; gy <= cells; gy++) {
    for (let gx = -1; gx <= cells; gx++) {
      paintDamask(
        ctx,
        (gx + 0.5) * step + (Math.abs(gy) % 2 ? step * 0.5 : 0),
        (gy + 0.5) * step,
        step * 0.86,
        { stroke: gold, fill: gold, shadow: 'rgba(52,31,6,.52)', accent: '#f9edc9' },
      );
    }
  }
  ctx.fillStyle = 'rgba(236,199,112,.68)';
  for (let gy = 0; gy < 6; gy++) {
    for (let gx = 0; gx < 6; gx++) {
      const x = (gx + 0.5 + (gy % 2) * 0.5) * (width / 6);
      const y = (gy + 0.5) * (height / 6);
      ctx.beginPath();
      ctx.arc(x, y, 1.7, 0, TAU);
      ctx.fill();
    }
  }
}

function paintBrocadeHeight(ctx, width, height) {
  ctx.fillStyle = '#7a7a7a';
  ctx.fillRect(0, 0, width, height);
  for (let x = -height; x < width + height; x += 5) {
    ctx.strokeStyle = 'rgba(210,210,210,.20)';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + height * 0.52, height);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(30,30,30,.18)';
    ctx.beginPath();
    ctx.moveTo(x + 2, 0);
    ctx.lineTo(x + 2 + height * 0.52, height);
    ctx.stroke();
  }
  ctx.globalAlpha=.23;
  const cells = 3;
  const step = width / cells;
  for (let gy = -1; gy <= cells; gy++) {
    for (let gx = -1; gx <= cells; gx++) {
      paintDamask(
        ctx,
        (gx + 0.5) * step + (Math.abs(gy) % 2 ? step * 0.5 : 0),
        (gy + 0.5) * step,
        step * 0.86,
        { stroke: '#c8c8c8', fill: '#dedede', shadow: '#5b5b5b', accent: '#f2f2f2' },
      );
    }
  }
}

function makeBrocadeTextures(hatColor) {
  return {
    map: makeCanvasTexture(512, 512, (ctx, w, h) => paintBrocade(ctx, w, h, hatColor), true),
    bumpMap: makeCanvasTexture(512, 512, (ctx, w, h) => paintBrocadeHeight(ctx, w, h), false),
  };
}

function paintSatin(ctx, width, height, ribbonColor) {
  const base = hexToRgb(ribbonColor);
  const light = mixRgb(base, { r: 255, g: 247, b: 250 }, 0.52);
  const dark = mixRgb(base, { r: 56, g: 18, b: 32 }, 0.38);
  const sheen = ctx.createLinearGradient(0, 0, width, 0);
  sheen.addColorStop(0, rgba(dark));
  sheen.addColorStop(0.1, rgba(base));
  sheen.addColorStop(0.34, rgba(light));
  sheen.addColorStop(0.52, rgba(base));
  sheen.addColorStop(0.76, rgba(light));
  sheen.addColorStop(0.9, rgba(base));
  sheen.addColorStop(1, rgba(dark));
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, width, height);

  // Satin: continuous warp, fine weft, and broad lustrous diagonal bands.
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
  for (let band = -1; band < 3; band++) {
    const x = width * (0.12 + band * 0.31);
    const g = ctx.createLinearGradient(x - width * 0.14, 0, x + width * 0.14, height);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.45, 'rgba(255,248,252,.22)');
    g.addColorStop(0.55, 'rgba(255,255,255,.06)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - width * 0.14, 0, width * 0.28, height);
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
  const brocade = makeBrocadeTextures(p.hatColor);
  const satin = makeSatinTextures(p.ribbonColor);
  const silverBump = makeSilverBump();

  const fabric = new T.MeshStandardMaterial({
    color: brocade.map ? '#ffffff' : p.hatColor,
    map: brocade.map,
    bumpMap: brocade.bumpMap,
    bumpScale: 0.0015,
    roughness: 0.62,
    metalness: 0.08,
    side: T.DoubleSide,
  });
  fabric.name = 'SimunaBrocade';
  fabric.userData.hatColor = p.hatColor;
  fabric.userData.weave = 'brocade';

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

  const gold = new T.MeshStandardMaterial({
    color: '#c9a24c',
    metalness: 0.86,
    roughness: 0.28,
  });
  gold.name = 'SimunaGold';
  gold.userData.finish = 'gold-thread';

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

  const hair = new T.MeshStandardMaterial({
    color: p.hairColor,
    vertexColors: true,
    roughness: 0.5,
    metalness: 0.02,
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

  const hairGather = new T.MeshStandardMaterial({
    color: p.hairColor,
    roughness: 0.52,
    metalness: 0.02,
    side: T.DoubleSide,
  });
  hairGather.name = 'SimunaHairGather';

  return { fabric, lining, silver, silverGroove, gold, satin: satinMaterial, satinEdge, hair, hairBand, hairGather };
}

// ---------------------------------------------------------------------------
// Crown silhouette and fitted surfaces
// ---------------------------------------------------------------------------

function crownBottom(az) {
  const a = Math.abs(az);
  const side = smoothstep(a, 0, 1.26);
  const nape = smoothstep(a, 1.55, Math.PI);
  return (20 - 20 * side + 7 * nape) * DEG;
}

function crownPeak(az) {
  const peak = Math.max(0, 1 - Math.abs(Math.abs(az) - EAR_PEAK_AZIMUTH) / 0.36);
  return Math.pow(peak, 1.12);
}

function crownTop(az) {
  const base = 40 - 5.2 * smoothstep(Math.abs(az), 1.55, Math.PI);
  return (base + 4.5 * crownPeak(az)) * DEG;
}

function crownPoint(az, v, clearance) {
  const lo = crownBottom(az);
  const hi = crownTop(az);
  // Continue the same cloth over the top instead of leaving the band open.
  const dome = Math.max(0,v-1);
  const el = lerp(lo, hi, Math.min(1,v)) + dome*(Math.PI/2-hi);
  const wing = crownPeak(az) * Math.pow(smoothstep(v, 0.42, 1), 1.7);
  const point = scalpSurfacePoint(az, el, clearance + 0.004 * wing*(1-dome));
  point.y += .045 * dome + .003 * wing*(1-dome);
  if(dome===1)point.set(0,SCALP_CENTER.y+.33+clearance+.045,SCALP_CENTER.z);
  return { point, el, lo, hi, wing };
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
      const arc = (el - lo) * scalpRadius(az, el);
      uv.push((i / columns)*8, arc/.19);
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

function makeTopEdgeCurve() {
  const samples = 240;
  const points = [];
  for (let i = 0; i < samples; i++) {
    const az = -Math.PI + (TAU * i) / samples;
    points.push(crownPoint(az, 1, CROWN_CLEARANCE).point);
  }
  return new T.CatmullRomCurve3(points, true, 'centripetal', 0.35);
}

function buildGoldEdge(materials) {
  const curve = makeTopEdgeCurve();
  const mesh = new T.Mesh(
    new T.TubeGeometry(curve, 480, 0.0032, 6, true),
    materials.gold,
  );
  mesh.name = 'SimunaGoldEdge';
  mesh.userData.finish = 'gold-thread';
  return mesh;
}

function buildEarTips(materials) {
  const group = new T.Group();
  group.name = 'SimunaEarPoints';
  for (const sign of [-1, 1]) {
    const { point } = crownPoint(sign * EAR_PEAK_AZIMUTH, 1, CROWN_CLEARANCE);
    const tip = new T.Mesh(new T.IcosahedronGeometry(0.0056, 1), materials.silver);
    tip.position.copy(point);
    tip.position.y += 0.002;
    tip.name = sign < 0 ? 'SimunaEarPointTipL' : 'SimunaEarPointTipR';
    group.add(tip);
  }
  return group;
}

// ---------------------------------------------------------------------------
// Ribbon / bow geometry
// ---------------------------------------------------------------------------

function buildRibbon(points, options = {}) {
  const {
    closed = false,
    samples = 96,
    width = 0.05,
    thickness = 0.0034,
    widthProfile = () => 1,
    twistFn = () => 0,
    crease = 0,
    wave = 0,
    notch = 0,
  } = options;
  const curve = new T.CatmullRomCurve3(points, closed, 'centripetal', 0.5);
  const count = closed ? samples : samples + 1;
  const lateral = 8;
  const cols = lateral + 1;
  const ref = new T.Vector3(0, 0, 1);
  const frames = [];
  for (let i = 0; i < count; i++) {
    const t = i / samples;
    const center = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const side = ref.clone().cross(tangent);
    if (side.lengthSq() < 1e-9) side.set(1, 0, 0);
    side.normalize();
    const out = tangent.clone().cross(side).normalize();
    const twist = twistFn(t);
    if (twist) {
      const q = new T.Quaternion().setFromAxisAngle(tangent, twist);
      side.applyQuaternion(q);
      out.applyQuaternion(q);
    }
    frames.push({ center, tangent, side, out, t });
  }

  const positions = [];
  const uvs = [];
  const indices = [];
  const along = [0];
  for (let i = 1; i < count; i++) {
    along.push(along[i - 1] + frames[i].center.distanceTo(frames[i - 1].center));
  }

  for (let i = 0; i < count; i++) {
    const frame = frames[i];
    const w = width * widthProfile(frame.t);
    for (let layer = 0; layer < 2; layer++) {
      const layerOffset = (layer === 0 ? 1 : -1) * thickness * 0.5;
      for (let j = 0; j <= lateral; j++) {
        const s = (j / lateral) * 2 - 1;
        let point = frame.center.clone()
          .addScaledVector(frame.side, w * s)
          .addScaledVector(frame.out, layerOffset - crease * (1 - Math.abs(s)) + wave * Math.sin(frame.t * TAU * 2.6 + s * 1.4) * s * s);
        if (!closed && notch) {
          // Spread the swallow-tail shortening over the last few rows so the
          // ribbon cannot fold back through itself at the cut edge.
          const endPull = smoothstep(frame.t, 0.9, 1);
          point = point.addScaledVector(frame.tangent, -notch * (1 - Math.abs(s)) * endPull);
        }
        positions.push(point.x, point.y, point.z);
        uvs.push((s + 1) * 0.5, along[i] / 0.11);
      }
    }
  }

  const front = (i, j) => i * cols + j;
  const back = (i, j) => count * cols + i * cols + j;
  const quads = closed ? count : count - 1;
  for (let i = 0; i < quads; i++) {
    const ni = (i + 1) % count;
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
    for (const edge of [0, lateral]) {
      indices.push(
        front(i, edge), front(ni, edge), back(i, edge),
        front(ni, edge), back(ni, edge), back(i, edge),
      );
    }
  }
  if (!closed) {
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

  const edgePoints = [];
  if (!closed) {
    for (let j = 0; j <= lateral; j++) {
      const s = (j / lateral) * 2 - 1;
      edgePoints.push(frames[count - 1].center.clone()
        .addScaledVector(frames[count - 1].side, width * widthProfile(1) * s)
        .addScaledVector(frames[count - 1].tangent, -notch * (1 - Math.abs(s)))
        .addScaledVector(frames[count - 1].out,
          thickness * 0.5 - crease * (1 - Math.abs(s))
          + wave * Math.sin(frames[count - 1].t * TAU * 2.6 + s * 1.4) * s * s));
    }
  }
  return { geometry, curve, edgePoints, width, thickness, closed, notch };
}

function buildBow(p, materials) {
  const group = new T.Group();
  group.name = 'SimunaBow';
  const knotBase = scalpSurfacePoint(Math.PI, BOW_ELEVATION, CROWN_CLEARANCE + 0.010);
  const knotNormal = scalpSurfaceNormal(Math.PI, BOW_ELEVATION);
  group.position.copy(knotBase.addScaledVector(knotNormal, 0.004));

  for (const sign of [-1, 1]) {
    const sideName = sign < 0 ? 'L' : 'R';
    const loopPoints = [
      [sign * 0.004, 0.004, -0.002],
      [sign * 0.042, 0.038, -0.024],
      [sign * 0.100, 0.046, -0.042],
      [sign * 0.142, 0.022, -0.038],
      [sign * 0.132, -0.016, -0.022],
      [sign * 0.080, -0.026, -0.012],
      [sign * 0.018, -0.008, -0.004],
    ].map(([x, y, z]) => new T.Vector3(x, y, z));
    const loop = buildRibbon(loopPoints, {
      closed: true,
      samples: 88,
      width: 0.048,
      thickness: 0.0036,
      crease: 0.0034,
      wave: 0.0018,
      widthProfile: t => 0.38 + 0.62 * Math.pow(Math.sin(Math.PI * t), 0.55),
      twistFn: t => Math.sin(t * TAU + (sign > 0 ? 0 : Math.PI)) * 0.11,
    });
    const loopMesh = new T.Mesh(loop.geometry, materials.satin);
    loopMesh.name = `SimunaBowLoop${sideName}`;
    loopMesh.userData = { closed: true, width: 0.048, thickness: 0.0036 };
    group.add(loopMesh);

    const tailPoints = [
      [sign * 0.004, 0, -0.006],
      [sign * 0.022, -0.10, -0.014],
      [sign * 0.038, -0.26, -0.026],
      [sign * 0.052, -0.45, -0.030],
      [sign * 0.066, -0.64, -0.024],
      [sign * 0.080, -0.84, -0.012],
      [sign * 0.090, -1.08, 0.004],
    ].map(([x, y, z]) => {
      const stretch = .80*p.ribbonLength;
      return new T.Vector3(x*.66, y * stretch, z * (0.9 + 0.1 * stretch)-.038*smoothstep(-y,.10,.35));
    });
    const tail = buildRibbon(tailPoints, {
      samples: 112,
      width: 0.096,
      thickness: 0.0034,
      crease: 0.0045,
      wave: 0.0026,
      notch: 0.018,
      widthProfile: t => 0.9 + 0.1 * Math.sin(Math.PI * t),
      twistFn: t => 0.08 * Math.sin(t * Math.PI * 2.2 + (sign > 0 ? 0.6 : 2.2)),
    });
    const tailMesh = new T.Mesh(tail.geometry, materials.satin);
    tailMesh.name = `SimunaRibbon${sideName}`;
    tailMesh.userData = {
      width: 0.096,
      thickness: 0.0034,
      notch: 0.018,
      lengthMultiplier: p.ribbonLength,
    };
    group.add(tailMesh);

    if (tail.edgePoints.length > 1) {
      const hemCurve = new T.CatmullRomCurve3(tail.edgePoints, false, 'centripetal');
      const hem = new T.Mesh(
        new T.TubeGeometry(hemCurve, 32, 0.0012, 5, false),
        materials.satinEdge,
      );
      hem.name = `SimunaRibbonHem${sideName}`;
      group.add(hem);
    }
  }

  const knot = new T.Group();
  knot.name = 'SimunaBowKnot';
  const core = new T.Mesh(new T.SphereGeometry(0.019, 20, 14), materials.satin);
  core.scale.set(1.2, 1, 0.72);
  core.name = 'SimunaBowKnotCore';
  const wrapA = new T.Mesh(new T.TorusGeometry(0.019, 0.0055, 8, 24), materials.satin);
  wrapA.position.z = 0.004;
  wrapA.rotation.z = 0.34;
  wrapA.scale.set(1.25, 1, 0.8);
  wrapA.name = 'SimunaBowWrapA';
  const wrapB = new T.Mesh(new T.TorusGeometry(0.019, 0.0055, 8, 24), materials.satin);
  wrapB.position.z = 0.001;
  wrapB.rotation.z = -0.36;
  wrapB.scale.set(1.25, 1, 0.8);
  wrapB.name = 'SimunaBowWrapB';
  const pin = new T.Mesh(new T.SphereGeometry(0.0035, 10, 8), materials.gold);
  pin.position.z = -0.017;
  pin.name = 'SimunaBowPin';
  knot.add(core, wrapA, wrapB, pin);
  group.add(knot);

  return group;
}

// ---------------------------------------------------------------------------
// Single three-strand plait
// ---------------------------------------------------------------------------

function braidPath(multiplier) {
  const base = [
    [0, 0.140, -0.352],
    [0, 0.095, -0.344],
    [0.004, 0.020, -0.320],
    [0.012, -0.075, -0.305],
    [0.024, -0.190, -0.301],
    [0.040, -0.310, -0.303],
    [0.055, -0.430, -0.314],
    [0.066, -0.540, -0.302],
    [0.075, -0.635, -0.292],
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
    const rx = 0.019 * taper;
    const rz = 0.0125 * taper;
    const depth = 0.5 + 0.5 * Math.cos(phase(t));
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
      const shade = clamp(0.62 + 0.20 * depth + 0.13 * cos + fiber, 0.45, 1.02);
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
  const turns = Math.max(5, Math.round(length / 0.082));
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
      const lift = Math.cos(phase(t));
      return center.clone()
        .addScaledVector(frames[i].side, wiggle * 0.026)
        .addScaledVector(frames[i].out, lift * 0.0125);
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
  const gatherTop = new T.Vector3(0, 0.205, -0.330);
  const gatherBottom = curve.getPointAt(0.006);
  const gatherDirection = gatherTop.clone().sub(gatherBottom);
  const gather = new T.Mesh(
    new T.CylinderGeometry(0.028, 0.019, 1, 16, 3, true),
    materials.hairGather,
  );
  gather.name = 'SimunaBraidGather';
  gather.position.copy(gatherBottom).addScaledVector(gatherDirection, 0.5);
  gather.scale.y = gatherDirection.length();
  gather.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), gatherDirection.normalize());
  group.add(gather);

  const rootCenter = curve.getPointAt(0.018);
  const rootTangent = curve.getTangentAt(0.018);
  group.add(wrapBand(rootCenter, rootTangent, 0.035, 0.0052, materials.hairBand, 'SimunaBraidRoot', [1.12, 0.82, 1]));

  const tieCenter = curve.getPointAt(tieT);
  const tieTangent = curve.getTangentAt(tieT);
  group.add(wrapBand(tieCenter, tieTangent, 0.038, 0.0046, materials.satin, 'SimunaBraidTie', [1.15, 0.85, 1]));
  const secondTie = wrapBand(
    tieCenter.clone().addScaledVector(tieTangent, 0.0055),
    tieTangent,
    0.0375,
    0.0034,
    materials.satin,
    'SimunaBraidTieWrap',
    [1.14, 0.84, 1],
  );
  group.add(secondTie);
  const tieKnot = new T.Mesh(new T.SphereGeometry(0.007, 10, 8), materials.satinEdge);
  tieKnot.name = 'SimunaBraidTieKnot';
  tieKnot.position.copy(tieCenter).addScaledVector(frames[tieIndex].side, 0.047);
  group.add(tieKnot);

  // A few loose fibres bridge the hairline so the plait reads as gathered hair
  // rather than a detached prop.
  for (let w = 0; w < 3; w++) {
    const sign = w === 1 ? -1 : 1;
    const wisps = [
      new T.Vector3(sign * (0.007 + w * 0.006), 0.188, -0.322),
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
    const goldEdge = buildGoldEdge(materials);
    const earTips = buildEarTips(materials);
    const bow = buildBow(params, materials);
    hat.add(outside, lining, silverRim, goldEdge, earTips, bow);
    hat.userData = {
      crown: {
        clearance: CROWN_CLEARANCE,
        thickness: CROWN_THICKNESS,
        earPeakAzimuth: EAR_PEAK_AZIMUTH / DEG,
        frontBrowY: crownPoint(0, 0, CROWN_CLEARANCE).point.y,
        earPeakY: crownPoint(EAR_PEAK_AZIMUTH, 1, CROWN_CLEARANCE).point.y,
      },
    };
    root.add(hat);
  }

  if (params.braid) root.add(buildBraid(params, materials));
  return root;
}
