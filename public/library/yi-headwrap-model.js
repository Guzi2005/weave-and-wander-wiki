// 彝族头帕：一条长布前后交替折回叠成的厚摞（千层瓦片）+ 头冠式盘辫绑固。
// Head-local：+Z 朝脸、+Y 朝上。
// 形态要点：
//   1. 侧面看是人字形——前坡短而陡，脊顶偏前，后坡长，后缘再上翘（后翘）。
//   2. 正面看也是人字形——脊线沿前后走，左右两侧向下收成檐口。
//   3. 层与层之间不是断开的板，而是端部的连续 U 形折口。
//   4. 最下面一层是红色内衬，比其余各层略大一圈，从外缘露出来。
//   5. 盘辫是头冠式绑带：前方压住前檐，绕到后脑落在后翘下方。
import * as T from '../vendor/three/build/three.module.js';
import { loadKnots, centerPath, CROWN_BRAID_DEFAULTS } from './braid-crown-path.js';
import { buildBraidAssembly } from './braid-assembly.js';

const clamp01 = x => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b);

export const WRAP_DEFAULTS = {
  surfaceColor: '#1d2b23',
  liningColor: '#b51231',
  frontLength: 0.31,
  backLength: 0.34,
  halfWidth: 0.29,
  rimHeight: 0.43,
  frontRidge: 0.52,
  peakHeight: 0.66,
  peakV: 0.28,
  backRidge: 0.46,
  backLift: 0.12,
  layerThickness: 0.011,
  layerGap: 0.002,
  layers: 9,
  layerStep: 0.004,
  bottomExtra: 0.030,
  cornerRound: 3.2,
  braidColor: '#262228',
  braidWidth: 0.064,
  braidDepth: 0.038,
  braidFrontY: 0.565,
  braidBackY: 0.490,
  braidOutset: 0.045,
};

function emptyBuffer() {
  return { positions: [], colors: [], indices: [] };
}

function pushVertex(buf, p, c) {
  buf.positions.push(p.x, p.y, p.z);
  buf.colors.push(c.r, c.g, c.b);
  return buf.positions.length / 3 - 1;
}

function pushGrid(buf, rows, reverse = false) {
  const start = buf.positions.length / 3;
  const width = rows[0].length;
  for (const row of rows) for (const cell of row) pushVertex(buf, cell.p, cell.c);
  for (let v = 0; v < rows.length - 1; v++) {
    for (let u = 0; u < width - 1; u++) {
      const a = start + v * width + u;
      const b = a + 1;
      const c = a + width;
      const d = c + 1;
      if (reverse) buf.indices.push(a, c, b, b, c, d);
      else buf.indices.push(a, b, c, b, d, c);
    }
  }
}

function pushQuad(buf, a, b, c, d, color) {
  const ia = pushVertex(buf, a, color);
  const ib = pushVertex(buf, b, color);
  const ic = pushVertex(buf, c, color);
  const id = pushVertex(buf, d, color);
  buf.indices.push(ia, ib, ic, ib, id, ic);
}

function toGeometry(buf) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(buf.positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(buf.colors, 3));
  geometry.setIndex(buf.indices);
  geometry.computeVertexNormals();
  return geometry;
}

// 布折过脊线时是圆折而不是尖角，所以坡线在脊顶处斜率归零、坡脚处保持直坡。
const ease = t => 1 - Math.pow(1 - clamp01(t), 1.4);

// 脊线高度。侧面看的人字形由它决定：前坡短陡、脊顶偏前、后坡长，尾部再微扬。
export function ridgeHeight(P, v) {
  const peak = P.peakV;
  const front = P.frontRidge + (P.peakHeight - P.frontRidge) * ease((1 - v) / (1 - peak));
  const back = P.backRidge + (P.peakHeight - P.backRidge) * ease((v + 1) / (peak + 1));
  const base = v >= peak ? front : back;
  return base + P.backLift * Math.pow(smooth(0.50, 1, -v), 1.2);
}

// 檐口高度：四周下沿基本齐平，后缘随脊线一起上翘，布尾是翘起来而不是竖着切一刀。
export function rimHeight(P, v) {
  return P.rimHeight + P.backLift * 0.85 * Math.pow(smooth(0.50, 1, -v), 1.2);
}

// 底面是圆角矩形而不是方板：方形网格在四角处向内收，
// 布边成弧，四角不会戳出盘辫圈外把辫子挡住。
function footprintScale(P, u, v) {
  const n = P.cornerRound;
  const norm = Math.pow(Math.pow(Math.abs(u), n) + Math.pow(Math.abs(v), n), 1 / n);
  return 1 / Math.max(1, norm);
}

// 头帕轮廓在某个水平方向上的半径，盘辫沿它走。
export function outlineRadius(P, dirX, dirZ) {
  const n = P.cornerRound;
  const len = Math.hypot(dirX, dirZ) || 1;
  const a = P.halfWidth;
  const b = dirZ >= 0 ? P.frontLength : P.backLength;
  const cx = Math.abs(dirX) / len;
  const cz = Math.abs(dirZ) / len;
  return Math.pow(Math.pow(cx / a, n) + Math.pow(cz / b, n), -1 / n);
}

// 一层布的中面上的点。u 左右、v 前后；两个方向各自形成人字坡。
// side = +1 上表面，-1 下表面。
export function tilePoint(P, u, v, layer, side = 0) {
  const shrink = (1 + (layer === 0 ? P.bottomExtra : 0) - layer * P.layerStep) * footprintScale(P, u, v);
  const x = u * P.halfWidth * shrink;
  const depth = v >= 0 ? P.frontLength : P.backLength;
  const z = v * depth * shrink;
  const ridge = ridgeHeight(P, v);
  const rim = rimHeight(P, v);
  // 人字坡：脊线处圆折，向檐口方向越来越陡，边缘贴着头而不是外翻成帽檐。
  const gable = 1 - Math.pow(Math.abs(u), 1.35);
  const lift = layer * (P.layerThickness + P.layerGap);
  const y = rim + (ridge - rim) * gable + lift + side * P.layerThickness / 2;
  return new T.Vector3(x, y, z);
}

function buildTile(P, layer) {
  const buf = emptyBuffer();
  const surface = new T.Color(P.surfaceColor);
  const lining = new T.Color(P.liningColor);
  const isBottom = layer === 0;
  const body = isBottom ? lining : surface;
  const N = 28;
  const topRows = [];
  const bottomRows = [];
  for (let vi = 0; vi <= N; vi++) {
    const v = -1 + 2 * vi / N;
    const topRow = [];
    const bottomRow = [];
    for (let ui = 0; ui <= N; ui++) {
      const u = -1 + 2 * ui / N;
      // 朝脊线略亮、朝檐口略暗，让坡面在无贴图时也能读出朝向。
      const slope = 0.86 + 0.14 * (1 - Math.abs(u));
      topRow.push({ p: tilePoint(P, u, v, layer, 1), c: body.clone().multiplyScalar(slope) });
      bottomRow.push({ p: tilePoint(P, u, v, layer, -1), c: body.clone().multiplyScalar(0.58) });
    }
    topRows.push(topRow);
    bottomRows.push(bottomRow);
  }
  pushGrid(buf, topRows);
  pushGrid(buf, bottomRows, true);

  // 端面交替明暗：叠起来能一层一层数出来，而不是糊成一块厚板。
  const edge = isBottom
    ? lining.clone().multiplyScalar(1.10)
    : surface.clone().lerp(new T.Color('#8a948c'), layer % 2 === 0 ? 0.34 : 0.14);
  for (let i = 0; i < N; i++) {
    pushQuad(buf, topRows[0][i].p, bottomRows[0][i].p, topRows[0][i + 1].p, bottomRows[0][i + 1].p, edge);
    pushQuad(buf, topRows[N][i + 1].p, bottomRows[N][i + 1].p, topRows[N][i].p, bottomRows[N][i].p, edge);
    pushQuad(buf, topRows[i + 1][0].p, bottomRows[i + 1][0].p, topRows[i][0].p, bottomRows[i][0].p, edge);
    pushQuad(buf, topRows[i][N].p, bottomRows[i][N].p, topRows[i + 1][N].p, bottomRows[i + 1][N].p, edge);
  }
  return toGeometry(buf);
}

// 相邻两层之间不是断开的板缝，而是端部的 U 形布弯：
// 偶数层在前缘折回，奇数层在后缘折回，形成一条连续折返的长布。
function buildFold(P, layer, front) {
  const buf = emptyBuffer();
  const surface = new T.Color(P.surfaceColor);
  const lining = new T.Color(P.liningColor);
  const dir = front ? 1 : -1;
  const v = front ? 1 : -1;
  const A = 12;
  const U = 32;
  const bulge = (P.layerThickness + P.layerGap) * 0.55;
  const rows = [];
  for (let ai = 0; ai <= A; ai++) {
    const theta = Math.PI * ai / A;
    const t = (1 - Math.cos(theta)) / 2;
    const row = [];
    for (let ui = 0; ui <= U; ui++) {
      const u = -1 + 2 * ui / U;
      const lower = tilePoint(P, u, v, layer, 1);
      const upper = tilePoint(P, u, v, layer + 1, -1);
      const p = lower.lerp(upper, t);
      p.z += dir * Math.sin(theta) * bulge;
      const c = layer === 0
        ? lining.clone().lerp(surface, t)
        : surface.clone();
      c.multiplyScalar(0.72 + 0.28 * Math.sin(theta));
      row.push({ p, c });
    }
    rows.push(row);
  }
  pushGrid(buf, rows);
  return toGeometry(buf);
}

export function buildYiHeadwrap(input = {}) {
  const params = { ...WRAP_DEFAULTS, ...input };
  const root = new T.Group();
  root.name = 'YiHeadwrap';
  const stack = new T.Group();
  stack.name = 'WrapTiles';
  // viewer 是扁平着色管线（applyFlatMaterials 把网格统一转成不受光照的
  // MeshBasicMaterial），头帕在 prepareModel 之后才加入，必须自己用同一类材质，
  // 否则 MeshStandardMaterial 在无光照场景里渲染不出来。
  const material = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  const layers = Math.max(2, Math.round(params.layers));
  for (let layer = 0; layer < layers; layer++) {
    const tile = new T.Mesh(buildTile(params, layer), material);
    tile.name = `TileLayer_${String(layer).padStart(2, '0')}${layer === 0 ? '_RedLining' : ''}`;
    stack.add(tile);
    if (layer < layers - 1) {
      const front = layer % 2 === 0;
      const fold = new T.Mesh(buildFold(params, layer, front), material);
      fold.name = `Fold_${String(layer).padStart(2, '0')}_${front ? 'Front' : 'Back'}`;
      stack.add(fold);
    }
  }
  root.add(stack);
  root.userData.params = params;
  return root;
}

// 头冠式盘辫绑固：复用发辫页的冠圈路径与编织节点。
// 前高后低——前方压在前檐上，绕到后脑落在高后翘之下。
export async function attachCrownBraid(head, params = {}, signal) {
  const merged = { ...WRAP_DEFAULTS, ...params };
  const knots = await loadKnots('legacy-single', signal);
  const braidParams = {
    ...CROWN_BRAID_DEFAULTS,
    style: 'crown',
    braid_count: 1,
    '发色': merged.braidColor,
    '辫半宽 / m': Number(merged.braidWidth) || WRAP_DEFAULTS.braidWidth,
    '径向厚度 / m': Number(merged.braidDepth) || WRAP_DEFAULTS.braidDepth,
    '交叉节距 / m': 0.15,
    '纤维纹理强度': 0.85,
    puffiness: 0,
  };
  const source = centerPath(knots.slice(0, 11), 1).getSpacedPoints(120);
  if (source.length > 2 && source[0].distanceTo(source[source.length - 1]) < 1e-4) source.pop();
  // 源冠圈是一条近圆的环（半径约 0.32、y 均值约 0.56）。
  // 保留它的走向与起伏，把半径换成头帕轮廓半径，让辫子贴着布边走一整圈。
  let sumY = 0;
  for (const p of source) sumY += p.y;
  const meanY = sumY / source.length;
  const midY = (merged.braidFrontY + merged.braidBackY) / 2;
  const tilt = (merged.braidFrontY - merged.braidBackY) / (merged.frontLength + merged.backLength);
  const points = source.map(p => {
    const target = outlineRadius(merged, p.x, p.z) + merged.braidOutset;
    const scale = target / (Math.hypot(p.x, p.z) || 1);
    const x = p.x * scale;
    const z = p.z * scale;
    return new T.Vector3(
      x,
      (p.y - meanY) * 0.35 + midY + tilt * z,
      z,
    );
  });
  const path = new T.CatmullRomCurve3(points, true, 'centripetal');
  const geometry = buildBraidAssembly(braidParams, path);
  const previous = head.getObjectByName('YiCrownBraid');
  if (previous) previous.removeFromParent();
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  }));
  mesh.name = 'YiCrownBraid';
  head.add(mesh);
  return mesh;
}
