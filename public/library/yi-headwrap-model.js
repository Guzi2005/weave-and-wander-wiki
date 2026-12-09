// 彝族头帕（瓦片头帕）几何。
//
// 坐标空间与 scalp-surface.js 一致：Head 节点局部空间，+Z 朝脸、+Y 朝上、+X 朝右，
// 头皮中心 SCALP_CENTER。头帕由四类节点拼成：
//   WrapCap   帽身   —— 多层布叠缠盖住整个头顶，前低后高，带环状缠绕棱
//   WrapBrim  前檐   —— 从额前向前下方弯垂的「瓦片」叠压，折边棱朝前，下缘露出内衬
//   WrapTail  后尾   —— 从头顶后方翘起的一片弧形布，内侧朝前露出内衬
//   WrapTies  侧垂带 —— 从头顶两侧垂到耳后的两条布带
//
// 「瓦片」是本模型的核心：每层布从前缘折回，再铺下一层，于是截面呈「之」字形，
// 层与层之间形成一级级台阶和朝前的折边棱，而不是一整片平滑的帽檐。
import * as T from '../vendor/three/build/three.module.js';
import { scalpSurfacePoint, scalpSurfaceNormal } from './scalp-surface.js';

const TAU = Math.PI * 2;
const rad = T.MathUtils.degToRad;
const lerp = T.MathUtils.lerp;

export const WRAP_DEFAULTS = {
  surfaceColor: '#1d1d21',
  liningColor: '#b3142c',
  frontLength: 0.135,
  backLength: 0.25,
  layerThickness: 0.0075,
  layers: 5,
  capLayers: 3,
};

function emptyBuffer() {
  return { positions: [], colors: [], indices: [] };
}

function pushQuad(buf, a, b, c, d, colA, colB, colC, colD) {
  const base = buf.positions.length / 3;
  buf.positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z);
  buf.colors.push(colA.r, colA.g, colA.b, colB.r, colB.g, colB.b, colC.r, colC.g, colC.b, colD.r, colD.g, colD.b);
  buf.indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
}

function toGeometry(buf) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(buf.positions, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(buf.colors, 3));
  g.setIndex(buf.indices);
  g.computeVertexNormals();
  return g;
}

const shade = (tint, k) => new T.Color(tint.r * k, tint.g * k, tint.b * k);

// 沿伸出方向的弯曲：t 是归一化位移，返回径向位移与抬升。
// bend>0 向上卷（后尾），bend<0 向下垂（前檐）。
function arc(t, length, bend) {
  return { r: length * t, h: bend * length * t * t };
}

// 「之」字折叠截面。每层布从根部铺到前缘，折回，再铺下一层。
// 返回若干段：{r0,h0,r1,h1,shade,lining,layer}。
function tileProfile(layers, length, thickness, shrink, bend) {
  const segs = [];
  const CURVE_STEPS = 5;
  for (let i = 0; i < layers; i++) {
    const L = length * (1 - i * shrink);
    const base = i * thickness;
    const curve = t => {
      const a = arc(t, L, bend);
      return { r: a.r, h: base + a.h };
    };
    // 上表面（表布），分段以跟随弯曲
    for (let s = 0; s < CURVE_STEPS; s++) {
      const p0 = curve(s / CURVE_STEPS), p1 = curve((s + 1) / CURVE_STEPS);
      const edge = Math.pow((s + 1) / CURVE_STEPS, 3);
      segs.push({ r0: p0.r, h0: p0.h, r1: p1.r, h1: p1.h, shade: 0.7 + 0.24 * (s / CURVE_STEPS) + 0.14 * edge, lining: false, layer: i });
    }
    // 前缘折边棱：布在此处折回，棱朝前
    const tip = curve(1);
    segs.push({ r0: tip.r, h0: tip.h, r1: tip.r + thickness * 0.45, h1: tip.h - thickness * 0.5, shade: 1.24, lining: false, layer: i });
    // 折回后的底面（内衬）
    segs.push({ r0: tip.r + thickness * 0.45, h0: tip.h - thickness * 0.5, r1: tip.r, h1: tip.h - thickness, shade: 0.86, lining: true, layer: i });
    const under = t => {
      const a = arc(t, L, bend);
      return { r: a.r, h: base + a.h - thickness };
    };
    for (let s = CURVE_STEPS - 1; s >= 0; s--) {
      const p0 = under((s + 1) / CURVE_STEPS), p1 = under(s / CURVE_STEPS);
      segs.push({ r0: p0.r, h0: p0.h, r1: p1.r, h1: p1.h, shade: 0.74, lining: true, layer: i });
    }
  }
  return segs;
}

// 把折叠截面沿方位角扫掠成瓦片曲面。taper 让两端收窄，模拟布片在太阳穴处被收住。
function sweepTiles(buf, segs, azFrom, azTo, steps, base, outDir, lift, surface, lining, taper) {
  for (const seg of segs) {
    const cols = [];
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const az = lerp(azFrom, azTo, u);
      const wing = Math.abs(u - 0.5) * 2;
      const reach = 1 - taper * Math.pow(wing, 2.2);
      const p0 = base(az), o = outDir(az), l = lift(az);
      const a = p0.clone().addScaledVector(o, seg.r0 * (seg.r0 > 0 ? reach : 1)).addScaledVector(l, seg.h0);
      const b = p0.clone().addScaledVector(o, seg.r1 * (seg.r1 > 0 ? reach : 1)).addScaledVector(l, seg.h1);
      const tint = seg.lining ? lining : surface;
      const k = seg.shade * (1 - 0.24 * Math.pow(wing, 2.4));
      cols.push([a, b, shade(tint, k)]);
    }
    for (let s = 0; s < steps; s++) {
      const [a0, b0, c0] = cols[s];
      const [a1, b1, c1] = cols[s + 1];
      pushQuad(buf, a0, a1, b0, b1, c0, c1, c0, c1);
    }
  }
}

// 帽身：多层布叠缠盖住头顶。每层是一圈带环状缠绕棱的曲面，前低后高。
function buildCap(buf, surface, lining, params) {
  const steps = 84;
  const rows = 16;
  for (let layer = 0; layer < params.capLayers; layer++) {
    const clearance = 0.005 + layer * params.layerThickness;
    const grid = [];
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      const row = [];
      for (let i = 0; i <= steps; i++) {
        const az = (i / steps) * TAU - Math.PI;
        const front = Math.cos(az);
        // 下缘：前额压在眉毛上方，后脑收在发旋下方。
        const elLow = lerp(30, 19, (front + 1) / 2);
        const el = rad(lerp(elLow, 90, Math.pow(v, 0.86)));
        // 缠绕棱：每层布绕过太阳穴时鼓起一道棱。
        const wrapRidge = 0.0042 * Math.pow(Math.sin(v * Math.PI * 3 + layer * 1.7 + front * 1.2), 2) * (1 - v * 0.5);
        row.push({ p: scalpSurfacePoint(az, el, clearance + wrapRidge), v, front });
      }
      grid.push(row);
    }
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < steps; i++) {
        const a = grid[j][i], b = grid[j][i + 1], c = grid[j + 1][i], d = grid[j + 1][i + 1];
        const ridge = 0.5 + 0.5 * Math.sin(a.v * Math.PI * 3 + layer * 1.7 + a.front * 1.2);
        const k = (0.6 + 0.3 * ridge + 0.1 * (1 - a.v)) * (1 - 0.1 * layer);
        const col = shade(surface, k);
        pushQuad(buf, a.p, b.p, c.p, d.p, col, col, col, col);
      }
    }
  }
  // 帽身下缘的包边露出内衬。
  const top = params.capLayers * params.layerThickness + 0.005;
  for (let i = 0; i < steps; i++) {
    const az0 = (i / steps) * TAU - Math.PI, az1 = ((i + 1) / steps) * TAU - Math.PI;
    const elLow = a => rad(lerp(30, 19, (Math.cos(a) + 1) / 2));
    const a = scalpSurfacePoint(az0, elLow(az0) - 0.05, top), b = scalpSurfacePoint(az1, elLow(az1) - 0.05, top);
    const c = scalpSurfacePoint(az0, elLow(az0) - 0.14, top), d = scalpSurfacePoint(az1, elLow(az1) - 0.14, top);
    const col = shade(lining, 0.9);
    pushQuad(buf, a, b, c, d, col, col, col, col);
  }
}

// 前檐：瓦片叠压，折边棱朝前，向下弯垂，下缘露出内衬。
function buildBrim(buf, surface, lining, params) {
  const half = rad(66);
  const baseEl = rad(25);
  const off = params.layerThickness * params.capLayers + 0.006;
  const base = az => scalpSurfacePoint(az, baseEl, off);
  const outDir = az => new T.Vector3(Math.sin(az), 0, Math.cos(az))
    .multiplyScalar(Math.cos(rad(20)))
    .add(new T.Vector3(0, -Math.sin(rad(20)), 0))
    .normalize();
  const lift = az => scalpSurfaceNormal(az, baseEl).lerp(new T.Vector3(0, 1, 0), 0.6).normalize();
  const segs = tileProfile(params.layers, params.frontLength, params.layerThickness, 0.12, -0.55);
  sweepTiles(buf, segs, -half, half, 44, base, outDir, lift, surface, lining, 0.5);
}

// 后尾：从头顶后方翘起的弧形布片，内侧朝前露出内衬。
function buildTail(buf, surface, lining, params) {
  const half = rad(56);
  const baseEl = rad(74);
  const off = params.layerThickness * params.capLayers + 0.006;
  const base = az => scalpSurfacePoint(az, baseEl, off);
  const outDir = az => {
    const side = Math.sin(az);
    return new T.Vector3(side * 0.5, 0.82, -0.34 - 0.14 * Math.abs(side)).normalize();
  };
  const lift = az => {
    const side = Math.sin(az);
    return new T.Vector3(side * 0.18, 0.28, -0.94).normalize();
  };
  const segs = tileProfile(params.layers, params.backLength, params.layerThickness, 0.12, 0.3);
  sweepTiles(buf, segs, Math.PI - half, Math.PI + half, 36, base, outDir, lift, surface, lining, 0.24);
}

// 侧垂带：从头顶两侧垂到耳后。
function buildTies(buf, surface, params) {
  const thickness = params.layerThickness * 1.3;
  const width = 0.028;
  const rows = 24;
  for (const side of [-1, 1]) {
    const at = v => {
      const az = side * rad(lerp(92, 104, v));
      const el = rad(lerp(40, -24, v));
      return scalpSurfacePoint(az, el, params.layerThickness * params.capLayers + 0.008);
    };
    for (let j = 0; j < rows; j++) {
      const v0 = j / rows, v1 = (j + 1) / rows;
      const p0 = at(v0), p1 = at(v1);
      const tangent = p1.clone().sub(p0).normalize();
      const n0 = scalpSurfaceNormal(side * rad(98), rad(lerp(40, -24, v0)));
      const across = tangent.clone().cross(n0).normalize();
      const k = 0.66 + 0.28 * Math.sin(v0 * Math.PI);
      const col = shade(surface, k);
      const a = p0.clone().addScaledVector(across, -width / 2), b = p0.clone().addScaledVector(across, width / 2);
      const c = p1.clone().addScaledVector(across, -width / 2), d = p1.clone().addScaledVector(across, width / 2);
      const e = a.clone().addScaledVector(n0, thickness), f = b.clone().addScaledVector(n0, thickness);
      const g = c.clone().addScaledVector(n0, thickness), h = d.clone().addScaledVector(n0, thickness);
      pushQuad(buf, a, b, c, d, col, col, col, col);
      pushQuad(buf, e, f, g, h, col, col, col, col);
    }
  }
}

export function buildYiHeadwrap(input = {}) {
  const params = { ...WRAP_DEFAULTS, ...input };
  const surface = new T.Color(params.surfaceColor);
  const lining = new T.Color(params.liningColor);
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.93,
    metalness: 0,
  });

  const group = new T.Group();
  group.name = 'YiHeadwrap';

  const cap = emptyBuffer();
  buildCap(cap, surface, lining, params);
  const capMesh = new T.Mesh(toGeometry(cap), material);
  capMesh.name = 'WrapCap';
  group.add(capMesh);

  const brim = emptyBuffer();
  buildBrim(brim, surface, lining, params);
  const brimMesh = new T.Mesh(toGeometry(brim), material);
  brimMesh.name = 'WrapBrim';
  group.add(brimMesh);

  const tail = emptyBuffer();
  buildTail(tail, surface, lining, params);
  const tailMesh = new T.Mesh(toGeometry(tail), material);
  tailMesh.name = 'WrapTail';
  group.add(tailMesh);

  const ties = emptyBuffer();
  buildTies(ties, surface, params);
  const tiesMesh = new T.Mesh(toGeometry(ties), material);
  tiesMesh.name = 'WrapTies';
  group.add(tiesMesh);

  group.userData.params = params;
  return group;
}
