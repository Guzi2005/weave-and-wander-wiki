import * as T from '../vendor/three/build/three.module.js';
import { scalpSurfaceNormal, scalpSurfacePoint } from './scalp-surface.js';

export const shellForeheadBandDefaults = {
  count: 59,
  plaqueHeight: 1.8, // cm (馆藏实测 1.8 cm)
  plaqueWidth: 0.8,  // cm (馆藏实测 0.8 cm)
  overlap: 0.24,     // 叠瓦交叠度
  arcSpan: 214,      // ° 额前弧包角
  shellColor: '#f5efe3',
  cordColor: '#6b5340',
  redFiberColor: '#9e3c2c',
};

const clamp = T.MathUtils.clamp;
const degToRad = T.MathUtils.degToRad;
const UNIT_PER_CM = 0.032; // 与 profile-granddaughter.glb 头围尺幅适配

export function normalizeShellForeheadBand(input = {}) {
  const count = Math.round(clamp(Number(input.count ?? shellForeheadBandDefaults.count) || 59, 24, 72));
  const plaqueHeight = Number(clamp(Number(input.plaqueHeight ?? shellForeheadBandDefaults.plaqueHeight) || 1.8, 1.2, 2.6).toFixed(2));
  const plaqueWidth = Number(clamp(Number(input.plaqueWidth ?? shellForeheadBandDefaults.plaqueWidth) || 0.8, 0.5, 1.3).toFixed(2));
  const overlap = Number(clamp(Number(input.overlap ?? shellForeheadBandDefaults.overlap), 0.05, 0.45).toFixed(2));
  const arcSpan = Math.round(clamp(Number(input.arcSpan ?? shellForeheadBandDefaults.arcSpan) || 214, 150, 260));
  const isHex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
  const shellColor = isHex(input.shellColor) ? input.shellColor : shellForeheadBandDefaults.shellColor;
  const cordColor = isHex(input.cordColor) ? input.cordColor : shellForeheadBandDefaults.cordColor;
  const redFiberColor = isHex(input.redFiberColor) ? input.redFiberColor : shellForeheadBandDefaults.redFiberColor;
  return { count, plaqueHeight, plaqueWidth, overlap, arcSpan, shellColor, cordColor, redFiberColor };
}

function hash01(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// 矩形略微弧曲、中心穿孔的鹦鹉螺贝片（含珠母贝光泽与琥珀斑纹顶点色）
function createNautilusPlaqueGeometry(w, h, shellColor) {
  const cols = 6;
  const rows = 8;
  const thickness = Math.min(w, h) * 0.11;
  const positions = [];
  const colors = [];
  const indices = [];

  const base = new T.Color(shellColor);
  const amber = new T.Color('#d7b180');
  const holeShade = new T.Color('#47392e');

  // 正反两面网格点生成，边缘略收圆角
  function pushFace(zSign, offsetVerts) {
    for (let r = 0; r <= rows; r++) {
      const v = r / rows; // 0..1 bottom..top
      const yNorm = v * 2 - 1;
      for (let c = 0; c <= cols; c++) {
        const u = c / cols; // 0..1 left..right
        const xNorm = u * 2 - 1;
        const corner = Math.max(0, (Math.abs(xNorm) - 0.72) * (Math.abs(yNorm) - 0.78));
        const taper = 1 - corner * 0.75;
        const x = xNorm * (w * 0.5) * taper;
        const y = yNorm * (h * 0.5) * taper;
        // 鹦鹉螺壳片纵向微拱贴额，中心孔位微凹
        const distCenter = Math.hypot(xNorm * 0.6, yNorm);
        const holeDip = Math.max(0, 1 - distCenter / 0.28);
        const arch = -0.0018 * (yNorm * yNorm) + 0.0008 * (1 - xNorm * xNorm);
        const z = zSign * (thickness * 0.5 * (1 - 0.35 * holeDip) * (1 - 0.18 * corner)) + arch;
        positions.push(x, y, z);

        const edgeAmber = Math.max(0, (Math.abs(yNorm) - 0.62) / 0.38) * 0.22;
        const sheen = 0.88 + 0.14 * (1 - Math.abs(xNorm * 0.4)) + 0.06 * Math.sin(yNorm * 3.1 + 0.5);
        const col = base.clone().multiplyScalar(sheen).lerp(amber, edgeAmber);
        if (holeDip > 0.38) col.lerp(holeShade, clamp((holeDip - 0.38) / 0.62, 0, 0.85));
        colors.push(col.r, col.g, col.b);
      }
    }
    const stride = cols + 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = offsetVerts + r * stride + c;
        const b = a + 1;
        const d = a + stride;
        const e = d + 1;
        if (zSign > 0) indices.push(a, b, d, b, e, d);
        else indices.push(a, d, b, b, d, e);
      }
    }
  }

  pushFace(1, 0);
  const backOffset = (rows + 1) * (cols + 1);
  pushFace(-1, backOffset);

  // 闭合四周厚边
  const stride = cols + 1;
  const ring = [];
  for (let c = 0; c < cols; c++) ring.push(c);
  for (let r = 0; r < rows; r++) ring.push(r * stride + cols);
  for (let c = cols; c > 0; c--) ring.push(rows * stride + c);
  for (let r = rows; r > 0; r--) ring.push(r * stride);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const fa = a;
    const fb = b;
    const ba = a + backOffset;
    const bb = b + backOffset;
    indices.push(fa, ba, fb, fb, ba, bb);
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function browAngleForAzimuth(azRad) {
  // 眉心正前（az=0）位于约 +16° 额头正中，经太阳穴向耳后轻缓落至约 +4°
  const frontFactor = Math.cos(clamp(azRad, -Math.PI * 0.72, Math.PI * 0.72));
  return degToRad(4 + 12.5 * Math.pow(Math.max(0, frontFactor), 0.75));
}

function addTwineTube(group, points, radius, color, name = 'Cord') {
  if (points.length < 2) return null;
  const curve = new T.CatmullRomCurve3(points, false, 'centripetal');
  const tubularSegments = Math.max(12, Math.min(220, points.length * 3));
  const geo = new T.TubeGeometry(curve, tubularSegments, radius, 6, false);
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const base = new T.Color(color);
  const dark = base.clone().multiplyScalar(0.68);
  const shades = new Float32Array(pos.count * 3);
  const n = new T.Vector3();
  const c = new T.Color();
  for (let i = 0; i < pos.count; i++) {
    n.fromBufferAttribute(norm, i);
    const light = clamp(0.62 + 0.38 * (n.y * 0.55 + n.z * 0.45 + 0.35), 0.35, 1.0);
    c.copy(dark).lerp(base, light);
    shades[i * 3] = c.r;
    shades[i * 3 + 1] = c.g;
    shades[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new T.BufferAttribute(shades, 3));
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const mesh = new T.Mesh(geo, mat);
  mesh.name = name;
  group.add(mesh);
  return mesh;
}

export function buildShellForeheadBand(input = {}) {
  const p = normalizeShellForeheadBand(input);
  const group = new T.Group();
  group.name = 'ShellForeheadBand';

  const w = p.plaqueWidth * UNIT_PER_CM;
  const h = p.plaqueHeight * UNIT_PER_CM;
  const spanRad = degToRad(p.arcSpan);
  const halfSpan = spanRad * 0.5;

  const plaqueGeo = createNautilusPlaqueGeometry(w, h, p.shellColor);
  const plaqueMat = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  const plaques = new T.InstancedMesh(plaqueGeo, plaqueMat, p.count);
  plaques.name = 'ShellPlaques';

  const upRef = new T.Vector3(0, 1, 0);
  const dummy = new T.Object3D();
  const baseColor = new T.Color('#ffffff');
  const warmTint = new T.Color('#f7ead7');

  const centerTrack = [];
  const innerSkinTrack = [];
  const stitchUpper = [];
  const stitchLower = [];
  const stitchOffsets = [-0.0024, 0.0024];

  for (let i = 0; i < p.count; i++) {
    const u = p.count === 1 ? 0.5 : i / (p.count - 1);
    const az = (u - 0.5) * spanRad;
    const el = browAngleForAzimuth(az);
    const normal = scalpSurfaceNormal(az, el);
    const rightDir = new T.Vector3().crossVectors(upRef, normal).normalize();
    const localUp = new T.Vector3().crossVectors(normal, rightDir).normalize();

    // 叠瓦倾角与逐片贴合高度微阶差，让前后贝片自然搭叠不穿插
    const stepShift = (i % 2 === 0 ? 0.0005 : -0.0005) + 0.0032 * p.overlap;
    const radialClearance = 0.0068 + (u * 0.0004) + (i % 2) * 0.00045;
    const pos = scalpSurfacePoint(az, el, radialClearance);

    const pitch = p.overlap * 0.58; // 围绕 localUp 略微倾斜形成叠瓦搭接
    const yawJitter = (hash01(i + 1) - 0.5) * 0.045;
    const basis = new T.Matrix4().makeBasis(rightDir, localUp, normal);
    dummy.position.copy(pos).addScaledVector(normal, stepShift * 0.2);
    dummy.quaternion.setFromRotationMatrix(basis);
    dummy.rotateY(pitch);
    dummy.rotateZ(yawJitter);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    plaques.setMatrixAt(i, dummy.matrix);

    const chipTint = baseColor.clone().lerp(warmTint, hash01(i * 3.7 + 5) * 0.65);
    plaques.setColorAt(i, chipTint);

    const holeOuter = scalpSurfacePoint(az, el, radialClearance + 0.0022);
    const holeInner = scalpSurfacePoint(az, el, 0.0026);
    centerTrack.push(holeOuter);
    innerSkinTrack.push(holeInner);

    // 照相可见穿在贝片正面的双股树皮绳缝线（每片上下微偏且沿法向略起伏）
    const pulse = (i % 2 === 0 ? 0.0014 : 0.0005);
    stitchUpper.push(
      holeOuter.clone().addScaledVector(localUp, stitchOffsets[1]).addScaledVector(normal, pulse),
    );
    stitchLower.push(
      holeOuter.clone().addScaledVector(localUp, stitchOffsets[0]).addScaledVector(normal, pulse),
    );
  }
  plaques.instanceMatrix.needsUpdate = true;
  if (plaques.instanceColor) plaques.instanceColor.needsUpdate = true;
  group.add(plaques);

  // 正面可见双股树皮绳
  addTwineTube(group, stitchUpper, 0.0018, p.cordColor, 'TwineStitchUpper');
  addTwineTube(group, stitchLower, 0.0018, p.cordColor, 'TwineStitchLower');

  // 贴肤侧防磨红植物纤维缠绕内绳（仅保留于前额至颞部内侧紧贴绳段）
  const innerRedPoints = [];
  for (let i = 1; i < innerSkinTrack.length - 1; i += 2) {
    innerRedPoints.push(innerSkinTrack[i]);
  }
  addTwineTube(group, innerRedPoints, 0.0020, p.redFiberColor, 'RedInnerFiberWrap');

  // 两侧从末端贝片延伸至后脑系结的树皮绑绳 + 近端红植纤缠绕段
  for (const sign of [-1, 1]) {
    const startAz = sign * halfSpan;
    const redSeg = [];
    const cordSeg = [];
    const redEndAz = startAz + sign * degToRad(26);
    for (let s = 0; s <= 6; s++) {
      const t = s / 6;
      const az = T.MathUtils.lerp(startAz, redEndAz, t);
      const el = T.MathUtils.lerp(browAngleForAzimuth(startAz), degToRad(1), t);
      redSeg.push(scalpSurfacePoint(az, el, 0.0052));
    }
    cordSeg.push(redSeg[redSeg.length - 1].clone());
    const napeAz = sign * Math.PI * 0.985;
    for (let s = 1; s <= 10; s++) {
      const t = s / 10;
      const az = T.MathUtils.lerp(redEndAz, napeAz, t);
      const el = T.MathUtils.lerp(degToRad(1), degToRad(-3), t);
      cordSeg.push(scalpSurfacePoint(az, el, 0.0046));
    }
    // 后脑收结与轻垂绳尾
    const knotBase = cordSeg[cordSeg.length - 1].clone();
    cordSeg.push(
      knotBase.clone().add(new T.Vector3(sign * 0.014, -0.042, -0.024)),
      knotBase.clone().add(new T.Vector3(sign * 0.028, -0.105, -0.032)),
      knotBase.clone().add(new T.Vector3(sign * 0.034, -0.155, -0.022)),
    );
    addTwineTube(group, redSeg, 0.0026, p.redFiberColor, `RedTransitionWrap${sign > 0 ? 'R' : 'L'}`);
    addTwineTube(group, cordSeg, 0.0020, p.cordColor, `RearBarkCord${sign > 0 ? 'R' : 'L'}`);
  }

  // 后脑结节小球体，收束左右绳端
  const napeCenter = scalpSurfacePoint(Math.PI, degToRad(-3), 0.0056);
  const knotMesh = new T.Mesh(
    new T.IcosahedronGeometry(0.0062, 1),
    new T.MeshBasicMaterial({ color: p.cordColor }),
  );
  knotMesh.name = 'NapeKnot';
  knotMesh.position.copy(napeCenter);
  group.add(knotMesh);

  return group;
}

export function shellForeheadBandGLB(input = {}) {
  const model = buildShellForeheadBand(input);
  model.updateMatrixWorld(true);
  const doc = {
    asset: { version: '2.0', generator: 'W&W shell-forehead-band nodes' },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    materials: [],
    accessors: [],
    bufferViews: [],
    buffers: [{ byteLength: 0 }],
  };
  const chunks = [];
  let length = 0;

  function accessor(array, type, componentType, min, max) {
    const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
    const offset = length;
    chunks.push(bytes);
    length += bytes.length;
    const pad = (4 - (length % 4)) % 4;
    if (pad) {
      chunks.push(new Uint8Array(pad));
      length += pad;
    }
    const vi = doc.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length }) - 1;
    return doc.accessors.push({
      bufferView: vi,
      componentType,
      count: array.length / (type === 'VEC3' ? 3 : 1),
      type,
      ...(min ? { min, max } : {}),
    }) - 1;
  }

  function pushMesh(name, geometry, material, extraMatrix = null) {
    const g = geometry.clone();
    if (extraMatrix) g.applyMatrix4(extraMatrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    g.computeBoundingBox();
    const pos = accessor(
      new Float32Array(g.attributes.position.array),
      'VEC3',
      5126,
      g.boundingBox.min.toArray(),
      g.boundingBox.max.toArray(),
    );
    const normal = accessor(new Float32Array(g.attributes.normal.array), 'VEC3', 5126);
    const indexArr = g.index
      ? new Uint32Array(g.index.array)
      : Uint32Array.from({ length: g.attributes.position.count }, (_, i) => i);
    const index = accessor(indexArr, 'SCALAR', 5125);
    const color = material.color || new T.Color('#ffffff');
    const matIdx = doc.materials.push({
      name,
      pbrMetallicRoughness: {
        baseColorFactor: [color.r, color.g, color.b, 1],
        metallicFactor: material.metalness ?? 0,
        roughnessFactor: material.roughness ?? 0.7,
      },
      doubleSided: true,
    }) - 1;
    const meshIdx = doc.meshes.push({
      primitives: [{ attributes: { POSITION: pos, NORMAL: normal }, indices: index, material: matIdx }],
    }) - 1;
    doc.scenes[0].nodes.push(doc.nodes.length);
    doc.nodes.push({ name, mesh: meshIdx });
    g.dispose();
  }

  const instMat = new T.Matrix4();
  const worldMat = new T.Matrix4();
  model.traverse(part => {
    if (!part.isMesh) return;
    if (part.isInstancedMesh) {
      for (let i = 0; i < part.count; i++) {
        part.getMatrixAt(i, instMat);
        worldMat.copy(part.matrixWorld).multiply(instMat);
        const tinted = part.material.clone();
        if (part.instanceColor) {
          const c = new T.Color();
          part.getColorAt(i, c);
          tinted.color.copy(c);
        }
        pushMesh(`${part.name}_${i}`, part.geometry, tinted, worldMat);
        tinted.dispose();
      }
    } else {
      pushMesh(part.name || 'Part', part.geometry, part.material, part.matrixWorld);
    }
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
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }

  model.traverse(part => {
    if (part.isMesh) {
      part.geometry?.dispose();
      part.material?.dispose();
    }
  });
  return output;
}
