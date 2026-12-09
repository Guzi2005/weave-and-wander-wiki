// 彝族头帕：厚瓦片层叠 + 头冠式盘辫压固两个节点。
// Head-local：+Z 朝脸、+Y 朝上。最底层红色，其余为黑表布；盘辫压住前缘与两侧。
import * as T from '../vendor/three/build/three.module.js';
import { loadKnots, centerPath, CROWN_BRAID_DEFAULTS } from './braid-crown-path.js';
import { buildBraidAssembly } from './braid-assembly.js';

const smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b);

export const WRAP_DEFAULTS = {
  surfaceColor: '#202024',
  liningColor: '#b51231',
  frontLength: 0.30,
  backLength: 0.28,
  halfWidth: 0.29,
  gableHeight: 0.100,
  pitchHeight: 0.110,
  layerThickness: 0.006,
  layerGap: 0.006,
  layers: 8,
  backLift: 0.070,
  braidColor: '#302830',
  braidWidth: 0.052,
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

// 一片瓦的中面。u 左右、v 前后；两个方向分别形成「人」字坡。
function tilePoint(P, u, v, layer, side = 0) {
  const bottomExtra = layer === 0 ? 0.035 : 0;
  const shrink = 1 + bottomExtra - layer * 0.009;
  const x = u * P.halfWidth * shrink * (1 - 0.160 * Math.pow(Math.abs(v), 4));
  const depth = v >= 0 ? P.frontLength : P.backLength;
  const z = v * depth * shrink * (1 - 0.160 * Math.pow(Math.abs(u), 4));
  const baseY = 0.460 + layer * (P.layerThickness + P.layerGap);
  // 两个方向都是真正可读的人字陡坡，不是近乎平板的浅拱。
  const roof = P.gableHeight * (1 - Math.pow(Math.abs(u), 1.25))
    + P.pitchHeight * (1 - Math.pow(Math.abs(v), 1.25));
  const rearCurl = P.backLift * Math.pow(smooth(0.52, 1, -v), 1.5);
  const cornerEase = 0.010 * Math.pow(Math.abs(u * v), 2);
  const y = baseY + roof + rearCurl - cornerEase + side * P.layerThickness / 2;
  return new T.Vector3(x, y, z);
}

function buildTile(P, layer) {
  const buf = emptyBuffer();
  const black = new T.Color(P.surfaceColor);
  const red = new T.Color(P.liningColor);
  const isBottom = layer === 0;
  const N = 24;
  const topRows = [];
  const bottomRows = [];
  for (let vi = 0; vi <= N; vi++) {
    const v = -1 + 2 * vi / N;
    const topRow = [];
    const bottomRow = [];
    for (let ui = 0; ui <= N; ui++) {
      const u = -1 + 2 * ui / N;
      const light = 0.88 + 0.12 * (1 - Math.max(Math.abs(u), Math.abs(v)));
      const topColor = (isBottom ? red : black).clone().multiplyScalar(light);
      const bottomColor = (isBottom ? red : black).clone().multiplyScalar(0.66);
      topRow.push({ p: tilePoint(P, u, v, layer, 1), c: topColor });
      bottomRow.push({ p: tilePoint(P, u, v, layer, -1), c: bottomColor });
    }
    topRows.push(topRow);
    bottomRows.push(bottomRow);
  }
  pushGrid(buf, topRows);
  pushGrid(buf, bottomRows, true);

  // 每片瓦都有完整厚度与独立灰阶；叠起来仍能直接数出层数。
  const edge = isBottom
    ? red.clone().multiplyScalar(1.08)
    : black.clone().lerp(new T.Color('#777780'), 0.20 + 0.07 * (layer % 2));
  for (let i = 0; i < N; i++) {
    pushQuad(buf, topRows[0][i].p, bottomRows[0][i].p, topRows[0][i + 1].p, bottomRows[0][i + 1].p, edge);
    pushQuad(buf, topRows[N][i + 1].p, bottomRows[N][i + 1].p, topRows[N][i].p, bottomRows[N][i].p, edge);
    pushQuad(buf, topRows[i + 1][0].p, bottomRows[i + 1][0].p, topRows[i][0].p, bottomRows[i][0].p, edge);
    pushQuad(buf, topRows[i][N].p, bottomRows[i][N].p, topRows[i + 1][N].p, bottomRows[i + 1][N].p, edge);
  }
  return toGeometry(buf);
}

// 相邻两层之间不是断开的板缝，而是在端部折回的 U 形布弯。
// 偶数层在前缘折回，奇数层在后缘折回，形成连续的千层折布。
function buildFold(P, layer, front) {
  const buf = emptyBuffer();
  const black = new T.Color(P.surfaceColor);
  const red = new T.Color(P.liningColor);
  const U = 28;
  const A = 10;
  const v = front ? 1 : -1;
  const sign = front ? 1 : -1;
  const rows = [];
  for (let ai = 0; ai <= A; ai++) {
    const theta = Math.PI * ai / A;
    const t = (1 - Math.cos(theta)) / 2;
    const row = [];
    for (let ui = 0; ui <= U; ui++) {
      const u = -1 + 2 * ui / U;
      const lower = tilePoint(P, u, v, layer);
      const upper = tilePoint(P, u, v, layer + 1);
      const p = lower.lerp(upper, t);
      const radius = (P.layerThickness + P.layerGap) * 0.62;
      p.z += sign * Math.sin(theta) * radius * (1 - 0.10 * Math.abs(u));
      const c = red.clone().lerp(black, layer === 0 ? t : 1).multiplyScalar(0.82 + 0.18 * Math.sin(theta));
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
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.88,
    metalness: 0,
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

// 头冠式盘辫从额前与两侧压住瓦片。复用原冠圈和编织几何，不投到瓦片顶面。
export async function attachCrownBraid(head, params = {}, signal) {
  const merged = { ...WRAP_DEFAULTS, ...params };
  const knots = await loadKnots('legacy-single', signal);
  const braidParams = {
    ...CROWN_BRAID_DEFAULTS,
    style: 'crown',
    braid_count: 1,
    '发色': merged.braidColor,
    '辫半宽 / m': Number(merged.braidWidth) || WRAP_DEFAULTS.braidWidth,
    '径向厚度 / m': Number(merged.braidDepth) || 0.034,
    '交叉节距 / m': Number(merged.braidPitch) || 0.13,
    '纤维纹理强度': 0.85,
    puffiness: 0,
  };
  const source = centerPath(knots.slice(0, 11), 1).getSpacedPoints(96);
  if (source.length > 2 && source[0].distanceTo(source[source.length - 1]) < 1e-4) source.pop();
  // 头冠式绑辫水平箍在中下部：前方压住折层，后翘从辫后升起。
  // 红色底层位于辫子下方，上层瓦片位于辫子上方，因此不是托圈。
  const points = source.map(p => new T.Vector3(
    p.x * 0.94,
    p.y + 0.040,
    p.z,
  ));
  const path = new T.CatmullRomCurve3(points, true, 'centripetal');
  const geometry = buildBraidAssembly(braidParams, path);
  const previous = head.getObjectByName('YiCrownBraid');
  if (previous) previous.removeFromParent();
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.72,
    metalness: 0,
  }));
  mesh.name = 'YiCrownBraid';
  head.add(mesh);
  return mesh;
}
