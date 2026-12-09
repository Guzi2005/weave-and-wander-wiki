import * as T from '../../vendor/three/build/three.module.js';
import {
  BEAD_MATERIALS,
  computeAigalaLayout,
  cornerPompomIndexes,
  eyeVertices,
  pompomBackColorAt,
  pompomColorAt,
} from './model.js';

const TAU = Math.PI * 2;
const UP = new T.Vector3(0, 1, 0);

let cachedWoolTextures = null;

function getWoolTextures() {
  if (cachedWoolTextures) return cachedWoolTextures;
  const w = 256;
  const h = 128;
  const heightField = new Float32Array(w * h);
  const bumpData = new Uint8Array(w * h * 4);
  const normalData = new Uint8Array(w * h * 4);
  const albedoData = new Uint8Array(w * h * 4);

  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      // Strong 3-ply Z-twist diagonal yarn ridges along tube axis (u) & circumference (v)
      const ply3 = Math.pow(0.5 + 0.5 * Math.sin((u * 10 + v * 3) * TAU), 0.72);
      const plySub = 0.5 + 0.5 * Math.sin((u * 26 + v * 7) * TAU);
      const wrapMicro = 0.5 + 0.5 * Math.cos((v * 14 - u * 4) * TAU);
      // Deterministic spun wool fuzz grain
      const fuzz = 0.5 + 0.5 * Math.sin((u * 53 + v * 31) * TAU) * Math.cos((u * 71 - v * 43) * TAU);
      heightField[y * w + x] = T.MathUtils.clamp(
        ply3 * 0.58 + plySub * 0.22 + wrapMicro * 0.08 + fuzz * 0.12,
        0,
        1,
      );
    }
  }

  for (let y = 0; y < h; y++) {
    const yPrev = (y - 1 + h) % h;
    const yNext = (y + 1) % h;
    for (let x = 0; x < w; x++) {
      const xPrev = (x - 1 + w) % w;
      const xNext = (x + 1) % w;
      const idx = (y * w + x) * 4;
      const height = heightField[y * w + x];

      const dHdu = (heightField[y * w + xNext] - heightField[y * w + xPrev]) * 2.8;
      const dHdv = (heightField[yNext * w + x] - heightField[yPrev * w + x]) * 2.4;
      const invLen = 1 / Math.hypot(-dHdu, -dHdv, 1);
      const nx = -dHdu * invLen;
      const ny = -dHdv * invLen;
      const nz = 1 * invLen;

      const shade = T.MathUtils.clamp(0.74 + height * 0.26, 0, 1);
      const bv = Math.round(height * 255);
      const av = Math.round(shade * 255);

      bumpData[idx] = bv;
      bumpData[idx + 1] = bv;
      bumpData[idx + 2] = bv;
      bumpData[idx + 3] = 255;

      normalData[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      normalData[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normalData[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normalData[idx + 3] = 255;

      albedoData[idx] = av;
      albedoData[idx + 1] = av;
      albedoData[idx + 2] = av;
      albedoData[idx + 3] = 255;
    }
  }

  const setupTex = (data) => {
    const tex = new T.DataTexture(data, w, h, T.RGBAFormat);
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  };

  cachedWoolTextures = {
    bumpMap: setupTex(bumpData),
    normalMap: setupTex(normalData),
    albedoMap: setupTex(albedoData),
  };
  return cachedWoolTextures;
}

function makeStickMaterial(hex) {
  return new T.MeshStandardMaterial({
    color: new T.Color(hex),
    roughness: 0.78,
    metalness: 0.0,
    vertexColors: true,
    side: T.DoubleSide,
  });
}

export function makeYarnMaterial(hex, roughness = 0.99, bumpScale = 0.0024, normalStrength = 1.45) {
  const col = new T.Color(hex);
  const { bumpMap, normalMap, albedoMap } = getWoolTextures();
  return new T.MeshPhysicalMaterial({
    color: col,
    roughness,
    metalness: 0.0,
    specularIntensity: 0.02,
    sheen: 0.95,
    sheenRoughness: 0.85,
    sheenColor: col.clone().lerp(new T.Color('#ffffff'), 0.30),
    map: albedoMap,
    normalMap,
    normalScale: new T.Vector2(normalStrength, normalStrength),
    bumpMap,
    bumpScale,
    vertexColors: true,
    side: T.DoubleSide,
  });
}

function makeBeadMaterial(hex, materialKey = 'glass') {
  const spec = BEAD_MATERIALS[materialKey] || BEAD_MATERIALS.glass;
  return new T.MeshStandardMaterial({
    color: new T.Color(hex),
    roughness: spec.roughness,
    metalness: spec.metalness,
  });
}

function setUniformColor(geometry, shade = 1.0) {
  const count = geometry.attributes.position.count;
  const colors = new Float32Array(count * 3);
  colors.fill(shade);
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
  return geometry;
}

function makeVelvetMaterial(hex) {
  const col = new T.Color(hex);
  return new T.MeshPhysicalMaterial({
    color: col,
    roughness: 0.96,
    metalness: 0.0,
    sheen: 0.95,
    sheenRoughness: 0.78,
    sheenColor: col.clone().lerp(new T.Color('#ffffff'), 0.48),
    vertexColors: true,
  });
}

function createFlockedPompomGeometry(radiusM, fluff = 0.52, seed = 1) {
  const geo = new T.SphereGeometry(radiusM, 28, 20);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const v = new T.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const dir = v.clone().normalize();
    const soft = (Math.sin(dir.x * 3.1 + seed) * Math.cos(dir.y * 2.7 - seed) + Math.sin(dir.z * 3.5 + seed * 1.3)) * 0.012 * fluff;
    const scale = 1 + soft;
    pos.setXYZ(i, v.x * scale, v.y * scale, v.z * scale);
    const vel = T.MathUtils.clamp(0.95 + Math.sin(dir.x * 19 + dir.y * 23 + dir.z * 17) * 0.035, 0.9, 1.0);
    colors[i * 3] = vel;
    colors[i * 3 + 1] = vel;
    colors[i * 3 + 2] = vel;
  }
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function createYarnTuftsGeometry(radiusM, fluff = 0.52, seed = 1, yarnThicknessM = 0.0024) {
  const strandBaseR = Math.max(0.00045, yarnThicknessM * 0.5);
  const count = Math.max(48, Math.min(180, Math.round((4 * Math.PI * radiusM * radiusM * 0.42) / (Math.PI * strandBaseR * strandBaseR))));
  const sides = 5;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];

  const dir = new T.Vector3();
  const splay = new T.Vector3();
  const tangent = new T.Vector3();
  const bitangent = new T.Vector3();
  const ref = new T.Vector3();
  const center = new T.Vector3();

  const r0 = radiusM * 0.42;

  for (let k = 0; k < count; k++) {
    const y = 1 - (k / (count - 1)) * 2;
    const radXZ = Math.sqrt(Math.max(0, 1 - y * y));
    const phi = golden * k + seed * 1.37;
    dir.set(Math.cos(phi) * radXZ, y, Math.sin(phi) * radXZ).normalize();

    ref.set(Math.abs(dir.y) < 0.9 ? 0 : 1, Math.abs(dir.y) < 0.9 ? 1 : 0, 0);
    tangent.crossVectors(dir, ref).normalize();
    bitangent.crossVectors(dir, tangent).normalize();

    // Slight splay & hand-trimmed radial jitter
    const j1 = Math.sin(k * 12.9898 + seed * 78.233);
    const j2 = Math.cos(k * 43.123 + seed * 19.7);
    splay.copy(dir)
      .addScaledVector(tangent, j1 * 0.12)
      .addScaledVector(bitangent, j2 * 0.12)
      .normalize();

    const rTip = radiusM * (0.87 + (0.5 + 0.5 * Math.sin(k * 9.7 + seed * 3.1)) * (0.08 + fluff * 0.22));
    const rMid = (r0 + rTip) * 0.54;
    const toneVar = 0.94 + j1 * 0.055;

    const ringSpecs = [
      { r: r0, w: strandBaseR * 0.85, shade: 0.46, d: dir, v: 0 },
      { r: rMid, w: strandBaseR * 1.08, shade: T.MathUtils.clamp(0.86 * toneVar, 0.72, 1.0), d: splay, v: 0.55 },
      { r: rTip, w: strandBaseR * 0.8, shade: T.MathUtils.clamp(0.98 * toneVar, 0.85, 1.0), d: splay, v: 1.0 },
    ];

    const baseV = positions.length / 3;
    for (const rs of ringSpecs) {
      center.copy(rs.d).multiplyScalar(rs.r);
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * TAU + j2 * 0.5;
        const ca = Math.cos(a), sa = Math.sin(a);
        positions.push(
          center.x + (tangent.x * ca + bitangent.x * sa) * rs.w,
          center.y + (tangent.y * ca + bitangent.y * sa) * rs.w,
          center.z + (tangent.z * ca + bitangent.z * sa) * rs.w,
        );
        colors.push(rs.shade, rs.shade, rs.shade);
        uvs.push(s / sides, rs.v);
      }
    }
    // Rounded wool strand tip vertex
    center.copy(splay).multiplyScalar(rTip + strandBaseR * 0.25);
    const tipIdx = positions.length / 3;
    positions.push(center.x, center.y, center.z);
    const tipShade = T.MathUtils.clamp(1.0 * toneVar, 0.88, 1.0);
    colors.push(tipShade, tipShade, tipShade);
    uvs.push(0.5, 1.2);

    for (let ring = 0; ring < 2; ring++) {
      const a0 = baseV + ring * sides;
      const b0 = baseV + (ring + 1) * sides;
      for (let s = 0; s < sides; s++) {
        const sn = (s + 1) % sides;
        indices.push(a0 + s, b0 + s, b0 + sn, a0 + s, b0 + sn, a0 + sn);
      }
    }
    const topRing = baseV + 2 * sides;
    for (let s = 0; s < sides; s++) {
      const sn = (s + 1) % sides;
      indices.push(topRing + s, tipIdx, topRing + sn);
    }
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.userData.yarnRadiusM = strandBaseR;
  geo.userData.tuftCount = count;
  return geo;
}

export function buildPompomObject(radiusM, hex, fluff = 0.52, style = 'flocked', seed = 1, name = 'Pompom', yarnThicknessM = 0.0024) {
  const group = new T.Group();
  group.name = name;
  if (style === 'yarn') {
    const coreGeo = setUniformColor(new T.SphereGeometry(radiusM * 0.62, 16, 12), 0.5);
    const core = new T.Mesh(coreGeo, makeYarnMaterial(hex, 0.99, 0.0012));
    core.name = `${name}Core`;
    const tuftsGeo = createYarnTuftsGeometry(radiusM, fluff, seed, yarnThicknessM);
    const tufts = new T.Mesh(tuftsGeo, makeYarnMaterial(hex, 0.98, 0.0016));
    tufts.name = `${name}Tufts`;
    group.add(core, tufts);
    return group;
  }

  const sphere = new T.Mesh(createFlockedPompomGeometry(radiusM, fluff, seed), makeVelvetMaterial(hex));
  sphere.name = `${name}Velvet`;
  const haloGeo = new T.SphereGeometry(radiusM * (1 + 0.045 * fluff), 24, 16);
  const haloMat = new T.MeshBasicMaterial({
    color: new T.Color(hex),
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: T.BackSide,
  });
  const halo = new T.Mesh(haloGeo, haloMat);
  halo.name = `${name}Halo`;
  halo.userData.skipGlbExport = true;
  group.add(sphere, halo);
  return group;
}

function buildRingShellGeometry(vertsCm, f0, f1, turns, stickRadM, cmToM, ringSeed = 0) {
  const arms = vertsCm.length;
  const avgRadiusM = (vertsCm.reduce((s, v) => s + Math.hypot(v[0], v[1]), 0) / Math.max(1, arms)) * cmToM;
  const bandSpanM = Math.max(0.002, (f1 - f0) * avgRadiusM);
  // One visible wrap per declared turn. A real aigala is wound with thick wool, so the
  // coils stay legible at thumbnail size instead of blurring into a flat panel.
  const baseStrands = Math.max(1, Math.round(turns));
  const rStrandM = T.MathUtils.clamp((bandSpanM / (baseStrands * 2)) * 1.02, 0.0016, 0.0046);
  const segPerEdge = 6;
  const perimPts = arms * segPerEdge;
  const radialSegs = 8;
  const vertsPerRing = radialSegs + 1;

  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];

  for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
    const sign = sideIdx === 0 ? 1 : -1;

    // Near the centre a coil has very little perimeter, so a full-thickness wrap would
    // bunch up at the corners. Thin the yarn there and add wraps to keep the band filled.
    const fMid = (f0 + f1) / 2;
    const thin = T.MathUtils.clamp(fMid / 0.2, 0.42, 1);
    const strandCount = Math.max(1, Math.min(9, Math.round(baseStrands / thin)));
    const rLocalM = rStrandM * thin;

    for (let k = 0; k < strandCount; k++) {
      const fBase = T.MathUtils.lerp(f0, f1, (k + 0.5) / strandCount);
      const toneShift = 0.93 + Math.sin(k * 7.3 + ringSeed * 3.1 + sign) * 0.07;
      // Alternate coils ride slightly proud of their neighbours so each wrap reads as
      // a separate length of yarn rather than a groove in one sheet.
      const lap = (k % 2 === 0 ? 1 : -1) * rLocalM * 0.24;
      const baseZ = stickRadM * (1.22 - 0.14 * fBase) + rLocalM * 0.42 + lap;

      // Sample center polyline around this concentric wool coil
      const loopPts = [];
      const loopOut = [];
      const loopR = [];
      const loopLen = [];
      let accLen = 0;

      for (let e = 0; e < arms; e++) {
        const a = vertsCm[e];
        const b = vertsCm[(e + 1) % arms];
        const edgeDx = (b[0] - a[0]) * fBase * cmToM;
        const edgeDy = (b[1] - a[1]) * fBase * cmToM;
        const edgeLen = Math.max(1e-5, Math.hypot(edgeDx, edgeDy));
        const mx = (a[0] + b[0]) * 0.5;
        const my = (a[1] + b[1]) * 0.5;
        let ox = -edgeDy / edgeLen;
        let oy = edgeDx / edgeLen;
        if (ox * mx + oy * my < 0) {
          ox = -ox;
          oy = -oy;
        }

        for (let s = 0; s < segPerEdge; s++) {
          const u = s / segPerEdge;
          const jitter = Math.sin((k * 13 + e * 7 + s * 5 + ringSeed) * 1.73) * 0.00014;
          const fLocal = fBase + jitter / Math.max(0.01, avgRadiusM);
          const sag = Math.sin(u * Math.PI) * 0.00018;
          const x = T.MathUtils.lerp(a[0], b[0], u) * fLocal * cmToM - ox * sag;
          const y = T.MathUtils.lerp(a[1], b[1], u) * fLocal * cmToM - oy * sag;
          const nearStick = Math.exp(-Math.pow(Math.min(u, 1 - u) * 7.2, 2));
          const z = (baseZ + nearStick * stickRadM * 0.52) * sign;
          const localR = rLocalM * (1 + nearStick * 0.14);

          if (loopPts.length > 0) {
            const prev = loopPts[loopPts.length - 1];
            accLen += Math.hypot(x - prev[0], y - prev[1], z - prev[2]);
          }
          loopPts.push([x, y, z]);
          loopOut.push([ox, oy]);
          loopR.push(localR);
          loopLen.push(accLen);
        }
      }

      const startVert = positions.length / 3;
      const totalPts = loopPts.length;
      for (let pi = 0; pi < totalPts; pi++) {
        const pPrev = loopPts[(pi - 1 + totalPts) % totalPts];
        const pCurr = loopPts[pi];
        const pNext = loopPts[(pi + 1) % totalPts];
        const tdx = pNext[0] - pPrev[0];
        const tdy = pNext[1] - pPrev[1];
        const tLen = Math.max(1e-6, Math.hypot(tdx, tdy));
        let nx = -tdy / tLen;
        let ny = tdx / tLen;
        if (nx * pCurr[0] + ny * pCurr[1] < 0) {
          nx = -nx;
          ny = -ny;
        }
        loopOut[pi] = [nx, ny];
      }
      const closeSegLen = Math.hypot(
        loopPts[0][0] - loopPts[totalPts - 1][0],
        loopPts[0][1] - loopPts[totalPts - 1][1],
        loopPts[0][2] - loopPts[totalPts - 1][2],
      );

      for (let p = 0; p <= perimPts; p++) {
        const pi = p % totalPts;
        const [cx, cy, cz] = loopPts[pi];
        const [ox, oy] = loopOut[pi];
        const r = loopR[pi];
        const uTex = (p === perimPts ? accLen + closeSegLen : loopLen[pi]) / 0.0125;

        for (let j = 0; j <= radialSegs; j++) {
          const a = (j / radialSegs) * TAU;
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          positions.push(cx + ox * ca * r, cy + oy * ca * r, cz + sa * r * sign);
          // Deepen the underside so the gap between two coils stays dark at any zoom.
          const creaseAo = T.MathUtils.clamp((0.36 + 0.64 * Math.pow(0.5 + 0.5 * sa, 0.8)) * toneShift, 0.26, 1.0);
          colors.push(creaseAo, creaseAo, creaseAo);
          uvs.push(uTex, j / radialSegs);
        }
      }

      for (let p = 0; p < perimPts; p++) {
        const rowA = startVert + p * vertsPerRing;
        const rowB = startVert + (p + 1) * vertsPerRing;
        for (let j = 0; j < radialSegs; j++) {
          if (sign > 0) {
            indices.push(rowA + j, rowB + j, rowB + j + 1, rowA + j, rowB + j + 1, rowA + j + 1);
          } else {
            indices.push(rowA + j, rowB + j + 1, rowB + j, rowA + j, rowA + j + 1, rowB + j + 1);
          }
        }
      }
    }
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.userData.strandCount = baseStrands;
  return geo;
}

function buildEyeCoreGroup(eyeConfig, cmToM, namePrefix = 'Eye') {
  const group = new T.Group();
  group.name = namePrefix;
  const verts = eyeVertices(eyeConfig);
  const stickRadM = eyeConfig.stickRadius * cmToM;
  const stickMat = makeStickMaterial(eyeConfig.stickColor);

  const buildLayer = (rotAngle, zOffset, scale) => {
    const layer = new T.Group();
    layer.rotation.z = rotAngle;
    layer.position.z = zOffset;

    // Cross sticks
    const arms = eyeConfig.arms;
    for (let i = 0; i < Math.floor(arms / 2); i++) {
      const [vx0, vy0] = verts[i];
      const [vx1, vy1] = verts[i + Math.floor(arms / 2)];
      const p0 = new T.Vector3(vx0, vy0, 0).multiplyScalar(scale * cmToM);
      const p1 = new T.Vector3(vx1, vy1, 0).multiplyScalar(scale * cmToM);
      const dir = p0.clone().sub(p1);
      const ext = (eyeConfig.stickOverhang * cmToM) * 2;
      const len = dir.length() + ext;
      const stickGeo = setUniformColor(new T.CylinderGeometry(stickRadM * 0.92, stickRadM, len, 10), 0.96);
      const stick = new T.Mesh(stickGeo, stickMat);
      stick.name = `${namePrefix}Stick${i}`;
      stick.position.copy(p0).add(p1).multiplyScalar(0.5);
      stick.quaternion.setFromUnitVectors(UP, dir.normalize());
      layer.add(stick);
    }

    // Center lashing knot
    const knotGeo = setUniformColor(new T.SphereGeometry(stickRadM * 1.45, 10, 8), 0.94);
    const knot = new T.Mesh(knotGeo, makeYarnMaterial(eyeConfig.rings[0].color, 0.98, 0.002));
    knot.name = `${namePrefix}CenterKnot`;
    layer.add(knot);

    // Concentric yarn rings
    const totalTurns = eyeConfig.rings.reduce((s, r) => s + r.turns, 0);
    let acc = 0;
    const scaledVerts = verts.map(([vx, vy, a]) => [vx * scale, vy * scale, a]);
    eyeConfig.rings.forEach((ring, idx) => {
      const f0 = acc === 0 ? 0.02 : acc / totalTurns;
      acc += ring.turns;
      const f1 = acc / totalTurns;
      const geo = buildRingShellGeometry(scaledVerts, f0, f1, ring.turns, stickRadM, cmToM, idx * 1.9);
      const mesh = new T.Mesh(geo, makeYarnMaterial(ring.color, 0.99, 0.0042, 1.95));
      mesh.name = `${namePrefix}Ring${idx}`;
      layer.add(mesh);
    });
    group.add(layer);
  };

  buildLayer(0, 0, 1.0);
  if (eyeConfig.doubleLayer) {
    buildLayer(Math.PI / eyeConfig.arms, -stickRadM * 2.1, 0.94);
  }
  return group;
}

function createDynamicTube(segments, radialSegs, radiusM, material, name) {
  const vertsPerRing = radialSegs + 1;
  const pos = new Float32Array((segments + 1) * vertsPerRing * 3);
  const colors = new Float32Array((segments + 1) * vertsPerRing * 3);
  const uvs = new Float32Array((segments + 1) * vertsPerRing * 2);
  colors.fill(0.95);
  for (let i = 0; i <= segments; i++) {
    const u = (i / segments) * 4;
    for (let j = 0; j <= radialSegs; j++) {
      const k = (i * vertsPerRing + j) * 2;
      uvs[k] = u;
      uvs[k + 1] = j / radialSegs;
    }
  }
  const idx = [];
  for (let i = 0; i < segments; i++) {
    const rowA = i * vertsPerRing;
    const rowB = (i + 1) * vertsPerRing;
    for (let j = 0; j < radialSegs; j++) {
      idx.push(rowA + j, rowB + j, rowB + j + 1, rowA + j, rowB + j + 1, rowA + j + 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new T.BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  const mesh = new T.Mesh(geo, material);
  mesh.name = name;
  mesh.frustumCulled = false;

  const pA = new T.Vector3();
  const pB = new T.Vector3();
  const tangent = new T.Vector3();
  const normal = new T.Vector3();
  const binormal = new T.Vector3();
  const ref = new T.Vector3(0, 0, 1);

  function updatePoints(points, twistStart = 0, twistEnd = 0, stripeMod = false) {
    if (points.length < 2) return;
    const attr = geo.attributes.position;
    const colAttr = geo.attributes.color;
    for (let i = 0; i <= segments; i++) {
      const f = i / segments;
      const exact = f * (points.length - 1);
      const i0 = Math.min(points.length - 2, Math.floor(exact));
      const t = exact - i0;
      pA.copy(points[i0]).lerp(points[i0 + 1], t);
      if (i < segments) {
        const nextF = (i + 1) / segments * (points.length - 1);
        const n0 = Math.min(points.length - 2, Math.floor(nextF));
        pB.copy(points[n0]).lerp(points[n0 + 1], nextF - n0);
        tangent.subVectors(pB, pA);
      }
      if (tangent.lengthSq() < 1e-10) tangent.set(0, -1, 0);
      tangent.normalize();
      normal.crossVectors(tangent, ref);
      if (normal.lengthSq() < 1e-6) normal.set(1, 0, 0);
      normal.normalize();
      binormal.crossVectors(tangent, normal).normalize();
      const twist = T.MathUtils.lerp(twistStart, twistEnd, f);

      for (let j = 0; j <= radialSegs; j++) {
        const a = (j / radialSegs) * TAU + twist;
        const ca = Math.cos(a), sa = Math.sin(a);
        const vx = pA.x + (normal.x * ca + binormal.x * sa) * radiusM;
        const vy = pA.y + (normal.y * ca + binormal.y * sa) * radiusM;
        const vz = pA.z + (normal.z * ca + binormal.z * sa) * radiusM;
        const vi = i * vertsPerRing + j;
        attr.setXYZ(vi, vx, vy, vz);
        if (stripeMod) {
          const rib = 0.86 + 0.14 * Math.sin(f * 18 + (j / radialSegs) * TAU * 2);
          colAttr.setXYZ(vi, rib, rib, rib);
        }
      }
    }
    attr.needsUpdate = true;
    if (stripeMod) colAttr.needsUpdate = true;
    geo.computeVertexNormals();
  }

  return { mesh, updatePoints };
}

function createBeadGeometry(shape, sizeCm, cmToM) {
  const r = sizeCm * 0.5 * cmToM;
  if (shape === 'oval') {
    const g = new T.SphereGeometry(r, 14, 10);
    g.scale(0.86, 1.32, 0.86);
    return g;
  }
  if (shape === 'rice') {
    const g = new T.SphereGeometry(r, 12, 10);
    g.scale(0.74, 1.24, 0.74);
    return g;
  }
  if (shape === 'barrel') {
    const g = new T.CylinderGeometry(r * 0.9, r * 0.9, r * 1.75, 14);
    return g;
  }
  return new T.SphereGeometry(r, 14, 10);
}

export function buildAigalaMesh(rawDesign) {
  const layout = computeAigalaLayout(rawDesign);
  const { design, cmToM, activeCorners, branches } = layout;
  const { cord, eye, pompoms } = design;

  const root = new T.Group();
  root.name = 'DeangAigala';

  // Top brass suspension ring & anchor group
  const anchorGroup = new T.Group();
  anchorGroup.name = 'TopAnchor';
  const hookMat = new T.MeshStandardMaterial({ color: '#c8a962', roughness: 0.35, metalness: 0.75 });
  const hookRing = new T.Mesh(new T.TorusGeometry(0.0048, 0.0012, 8, 18), hookMat);
  hookRing.name = 'SuspensionRing';
  anchorGroup.add(hookRing);
  root.add(anchorGroup);

  // Top hanging loop (2 helical strands from anchor ring down to diamond top attach)
  const cordRadM = cord.thickness * 0.5 * cmToM;
  const cordMatA = makeYarnMaterial(cord.color, 0.96, 0.0018);
  const cordMatB = makeYarnMaterial(cord.style === 'braided' ? cord.braidColor : cord.color, 0.96, 0.0018);
  const topCordLeft = createDynamicTube(24, 6, cordRadM, cordMatA, 'TopCordL');
  const topCordRight = createDynamicTube(24, 6, cordRadM, cordMatB, 'TopCordR');
  root.add(topCordLeft.mesh, topCordRight.mesh);

  const topCordBeads = [];
  if (cord.style === 'beaded') {
    const beadGeo = new T.SphereGeometry(cordRadM * 2.1, 10, 8);
    const beadMat = makeBeadMaterial(cord.braidColor, 'glass');
    for (let s = 0; s < 4; s++) {
      const m = new T.Mesh(beadGeo, beadMat);
      m.name = `TopCordBead${s}`;
      root.add(m);
      topCordBeads.push({ mesh: m, side: s < 2 ? -1 : 1, frac: s % 2 === 0 ? 0.32 : 0.65 });
    }
  }

  // Main diamond assembly
  const diamondGroup = new T.Group();
  diamondGroup.name = 'MainDiamond';
  diamondGroup.position.set(0, layout.eyeCenterY, 0);
  diamondGroup.add(buildEyeCoreGroup(eye, cmToM, 'MainEye'));

  // Corner pompoms on main diamond
  const verts = eyeVertices(eye);
  const pYarnM = pompoms.yarnThickness * cmToM;
  for (let i = 0; i < verts.length; i++) {
    if (!activeCorners.has(i)) continue;
    const [vx, vy] = verts[i];
    const pRadM = pompoms.radius * cmToM;
    if (pompoms.arrangement === 'paired') {
      const zOff = Math.max(eye.stickRadius * cmToM * 0.85, pRadM * 0.56);
      const pomFront = buildPompomObject(
        pRadM,
        pompomColorAt(pompoms, i, eye.arms),
        pompoms.fluff,
        pompoms.style,
        i + 1.5,
        `CornerPompom${i}Front`,
        pYarnM,
      );
      pomFront.position.set(vx * cmToM, vy * cmToM, zOff);
      const pomBack = buildPompomObject(
        pRadM,
        pompomBackColorAt(pompoms, i, eye.arms),
        pompoms.fluff,
        pompoms.style,
        i + 19.3,
        `CornerPompom${i}Back`,
        pYarnM,
      );
      pomBack.position.set(vx * cmToM, vy * cmToM, -zOff);
      diamondGroup.add(pomFront, pomBack);
    } else {
      const pom = buildPompomObject(
        pRadM,
        pompomColorAt(pompoms, i, eye.arms),
        pompoms.fluff,
        pompoms.style,
        i + 1.5,
        `CornerPompom${i}`,
        pYarnM,
      );
      pom.position.set(vx * cmToM, vy * cmToM, 0);
      diamondGroup.add(pom);
    }
  }
  root.add(diamondGroup);

  // Hanging tail branches (world-space driven by Verlet particles)
  const tailsGroup = new T.Group();
  tailsGroup.name = 'HangingTails';
  root.add(tailsGroup);

  const tailRigs = branches.map(branch => {
    const branchGroup = new T.Group();
    branchGroup.name = `TailBranch${branch.index}`;
    tailsGroup.add(branchGroup);

    const attachmentRigs = branch.attachments.map(att => {
      if (att.kind === 'cord') {
        const tube = createDynamicTube(
          Math.max(4, (att.endParticle - att.startParticle) * 2),
          6,
          att.node.thickness * 0.5 * cmToM,
          makeYarnMaterial(att.node.color, 0.96, 0.0018),
          `TailCord_${branch.index}_${att.nodeIndex}`,
        );
        branchGroup.add(tube.mesh);
        return { kind: 'cord', att, tube };
      }

      if (att.kind === 'beads') {
        const innerCord = createDynamicTube(
          Math.max(2, (att.endParticle - att.startParticle) * 2),
          5,
          0.0009,
          makeYarnMaterial('#dcd4c4', 0.94, 0.0012),
          `BeadThread_${branch.index}_${att.nodeIndex}`,
        );
        branchGroup.add(innerCord.mesh);
        const beads = att.beadPositions.map((bp, bIdx) => {
          const bGeo = createBeadGeometry(bp.shape, bp.sizeCm, cmToM);
          const bMat = makeBeadMaterial(bp.color, att.node.material);
          const mesh = new T.Mesh(bGeo, bMat);
          mesh.name = `TailBead_${branch.index}_${att.nodeIndex}_${bIdx}`;
          branchGroup.add(mesh);
          return { mesh, t: bp.t };
        });
        return { kind: 'beads', att, innerCord, beads };
      }

      if (att.kind === 'pompom') {
        const linkCord = createDynamicTube(2, 5, 0.001, makeYarnMaterial('#dcd4c4', 0.92), `PomLink_${branch.index}_${att.nodeIndex}`);
        branchGroup.add(linkCord.mesh);
        const radM = att.node.radius * cmToM;
        const tYarnM = att.node.yarnThickness * cmToM;
        let pomObj;
        if (att.node.paired) {
          const zOff = radM * 0.56;
          pomObj = new T.Group();
          pomObj.name = `TailPompomPair_${branch.index}_${att.nodeIndex}`;
          const front = buildPompomObject(radM, att.node.color, att.node.fluff, att.node.style, 7 + branch.index * 3 + att.nodeIndex, `TailPompomFront_${branch.index}_${att.nodeIndex}`, tYarnM);
          front.position.z = zOff;
          const back = buildPompomObject(radM, att.node.backColor, att.node.fluff, att.node.style, 29 + branch.index * 3 + att.nodeIndex, `TailPompomBack_${branch.index}_${att.nodeIndex}`, tYarnM);
          back.position.z = -zOff;
          pomObj.add(front, back);
        } else {
          pomObj = buildPompomObject(
            radM,
            att.node.color,
            att.node.fluff,
            att.node.style,
            7 + branch.index * 3 + att.nodeIndex,
            `TailPompom_${branch.index}_${att.nodeIndex}`,
            tYarnM,
          );
        }
        branchGroup.add(pomObj);
        return { kind: 'pompom', att, mesh: pomObj, linkCord };
      }

      if (att.kind === 'miniEye') {
        const linkCord = createDynamicTube(2, 5, 0.001, makeYarnMaterial('#dcd4c4', 0.94), `MiniLink_${branch.index}_${att.nodeIndex}`);
        branchGroup.add(linkCord.mesh);
        const miniConfig = {
          arms: 4,
          size: att.node.size,
          aspect: 1.0,
          stickRadius: 0.11,
          stickOverhang: 0.28,
          stickColor: att.node.stickColor,
          doubleLayer: false,
          rings: att.node.colors.map(c => ({ color: c, turns: 1 })),
        };
        const miniGroup = buildEyeCoreGroup(miniConfig, cmToM, `MiniEye_${branch.index}_${att.nodeIndex}`);
        branchGroup.add(miniGroup);
        return { kind: 'miniEye', att, group: miniGroup, linkCord };
      }

      // tassel
      const linkCord = createDynamicTube(2, 5, 0.001, makeYarnMaterial(att.node.capColor, 0.95), `TasselLink_${branch.index}_${att.nodeIndex}`);
      branchGroup.add(linkCord.mesh);
      const tasselGroup = new T.Group();
      tasselGroup.name = `TailTassel_${branch.index}_${att.nodeIndex}`;
      const capGeo = setUniformColor(new T.CylinderGeometry(0.0036, 0.0044, 0.0068, 12), 0.94);
      const capMesh = new T.Mesh(capGeo, makeYarnMaterial(att.node.capColor, 0.96, 0.0016));
      capMesh.name = `TasselCap_${branch.index}_${att.nodeIndex}`;
      tasselGroup.add(capMesh);

      const lenM = att.node.length * cmToM;
      const strandCount = att.node.strandCount;
      const strands = [];
      for (let s = 0; s < strandCount; s++) {
        const ringRing = s < Math.ceil(strandCount * 0.4) ? 0.45 : 0.95;
        const az = (s / strandCount) * TAU + (s % 2) * 0.15;
        const sColor = att.node.colors[s % att.node.colors.length];
        const sGeo = setUniformColor(new T.CylinderGeometry(0.0011, 0.00145, lenM, 6), 0.94);
        sGeo.translate(0, -lenM * 0.5, 0);
        const sMesh = new T.Mesh(sGeo, makeYarnMaterial(sColor, 0.96, 0.0014));
        sMesh.name = `TasselStrand_${branch.index}_${att.nodeIndex}_${s}`;
        tasselGroup.add(sMesh);
        strands.push({ mesh: sMesh, az, radialWeight: ringRing });
      }
      branchGroup.add(tasselGroup);
      return { kind: 'tassel', att, group: tasselGroup, strands, baseSpread: att.node.spread, linkCord };
    });

    return { branchIndex: branch.index, group: branchGroup, attachments: attachmentRigs };
  });

  const rig = {
    layout,
    cordRadM,
    anchorGroup,
    topCordLeft,
    topCordRight,
    topCordBeads,
    diamondGroup,
    tailRigs,
  };

  // Initialize resting positions
  const restTails = branches.map(b => ({
    branchIndex: b.index,
    worldPoints: b.particles.map(p => [...p.worldInit]),
    twist: 0,
    tasselFlare: 0,
  }));
  applyAigalaPhysics(rig, {
    anchorYaw: 0,
    diamondYaw: 0,
    cordAttachWorld: [0, layout.eyeTopAttachY, 0],
    diamondPos: [0, layout.eyeCenterY, 0],
    diamondQuat: [0, 0, 0, 1],
    tails: restTails,
  });

  function dispose() {
    root.removeFromParent();
    const geos = new Set();
    const mats = new Set();
    root.traverse(node => {
      if (!node.isMesh) return;
      if (node.geometry) geos.add(node.geometry);
      for (const m of [].concat(node.material || [])) if (m) mats.add(m);
    });
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
  }

  return { root, rig, dispose };
}

const tmpV0 = new T.Vector3();
const tmpV1 = new T.Vector3();
const tmpDir = new T.Vector3();
const tmpQuat = new T.Quaternion();
const tmpYawQuat = new T.Quaternion();
const tmpStrandQuat = new T.Quaternion();
const tmpAxis = new T.Vector3();
const TOP_CORD_SAMPLES = 16;
const tmpPtsA = Array.from({ length: TOP_CORD_SAMPLES }, () => new T.Vector3());
const tmpPtsB = Array.from({ length: TOP_CORD_SAMPLES }, () => new T.Vector3());
const DOWN = new T.Vector3(0, -1, 0);

function samplePolyline(points, startIdx, endIdx, t, outPos, outDir) {
  const span = Math.max(1, endIdx - startIdx);
  const exact = startIdx + clamp01(t) * span;
  const i0 = Math.min(endIdx - 1, Math.max(startIdx, Math.floor(exact)));
  const i1 = Math.min(points.length - 1, i0 + 1);
  const f = exact - i0;
  const a = points[i0];
  const b = points[i1];
  outPos.set(
    a[0] + (b[0] - a[0]) * f,
    a[1] + (b[1] - a[1]) * f,
    a[2] + (b[2] - a[2]) * f,
  );
  outDir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  if (outDir.lengthSq() < 1e-10) outDir.set(0, -1, 0);
  else outDir.normalize();
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function applyAigalaPhysics(rig, snap) {
  if (!rig || !snap) return;
  const { anchorGroup, topCordLeft, topCordRight, topCordBeads, diamondGroup, tailRigs } = rig;

  anchorGroup.rotation.y = snap.anchorYaw;
  diamondGroup.position.set(snap.diamondPos[0], snap.diamondPos[1], snap.diamondPos[2]);
  diamondGroup.quaternion.set(snap.diamondQuat[0], snap.diamondQuat[1], snap.diamondQuat[2], snap.diamondQuat[3]);

  // Top hanging loop connects anchor ring (r ~ 0.0052 m) down to diamond top apex
  // Uses unwrapped yaw delta so multi-turn twists form a smooth double helix and visibly unwind
  const topR = 0.0052;
  const ax = Math.cos(snap.anchorYaw) * topR;
  const az = -Math.sin(snap.anchorYaw) * topR;
  const bx = snap.cordAttachWorld[0];
  const by = snap.cordAttachWorld[1];
  const bz = snap.cordAttachWorld[2];
  const twistRad = snap.diamondYaw - snap.anchorYaw;
  const absTwist = Math.abs(twistRad);
  const minSep = Math.max(0.0014, (rig.cordRadM || 0.0015) * 1.15);
  const maxIdx = TOP_CORD_SAMPLES - 1;

  for (let i = 0; i < TOP_CORD_SAMPLES; i++) {
    const f = i / maxIdx;
    const midAngle = snap.anchorYaw + twistRad * f;
    const baseSpread = Math.sin((1 - f * 0.86) * Math.PI * 0.5) * 0.0068;
    const pinch = 1 / (1 + absTwist * 0.24 * Math.sin(f * Math.PI));
    const loopSpread = i === 0 ? topR : Math.max(minSep, baseSpread * pinch);
    const ox = Math.cos(midAngle) * loopSpread;
    const oz = -Math.sin(midAngle) * loopSpread;
    const y = T.MathUtils.lerp(-0.002, by, f);
    const cx = T.MathUtils.lerp(0, bx, f);
    const cz = T.MathUtils.lerp(0, bz, f);
    tmpPtsA[i].set(cx - ox, y, cz - oz);
    tmpPtsB[i].set(cx + ox, y, cz + oz);
  }
  tmpPtsA[0].set(-ax, -0.002, -az);
  tmpPtsB[0].set(ax, -0.002, az);
  topCordLeft.updatePoints(tmpPtsA, snap.anchorYaw, snap.diamondYaw, false);
  topCordRight.updatePoints(tmpPtsB, snap.anchorYaw, snap.diamondYaw, false);

  for (const tb of topCordBeads) {
    const src = tb.side < 0 ? tmpPtsA : tmpPtsB;
    const exact = tb.frac * maxIdx;
    const i0 = Math.min(maxIdx - 1, Math.floor(exact));
    tmpV0.copy(src[i0]).lerp(src[i0 + 1], exact - i0);
    tb.mesh.position.copy(tmpV0);
  }

  for (let b = 0; b < tailRigs.length; b++) {
    const tr = tailRigs[b];
    const tState = snap.tails[b];
    if (!tState) continue;
    const pts = tState.worldPoints;
    const twist = tState.twist || 0;
    const flare = tState.tasselFlare || 0;

    for (const item of tr.attachments) {
      const att = item.att;
      if (item.kind === 'cord') {
        const segPts = [];
        for (let i = att.startParticle; i <= att.endParticle; i++) {
          const p = pts[i];
          segPts.push(new T.Vector3(p[0], p[1], p[2]));
        }
        item.tube.updatePoints(segPts, snap.diamondYaw, twist, att.node.style === 'braided');
      } else if (item.kind === 'beads') {
        const segPts = [];
        for (let i = att.startParticle; i <= att.endParticle; i++) {
          const p = pts[i];
          segPts.push(new T.Vector3(p[0], p[1], p[2]));
        }
        item.innerCord.updatePoints(segPts, 0, 0, false);
        for (const bead of item.beads) {
          samplePolyline(pts, att.startParticle, att.endParticle, bead.t, tmpV0, tmpDir);
          bead.mesh.position.copy(tmpV0);
          tmpQuat.setFromUnitVectors(DOWN, tmpDir);
          tmpYawQuat.setFromAxisAngle(UP, twist);
          bead.mesh.quaternion.copy(tmpQuat).multiply(tmpYawQuat);
        }
      } else if (item.kind === 'pompom') {
        const p = pts[att.particle];
        const prev = pts[att.prevParticle];
        item.linkCord?.updatePoints([new T.Vector3(prev[0], prev[1], prev[2]), new T.Vector3(p[0], p[1], p[2])], 0, 0, false);
        item.mesh.position.set(p[0], p[1], p[2]);
        tmpDir.set(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]);
        if (tmpDir.lengthSq() > 1e-10) {
          tmpDir.normalize();
          tmpQuat.setFromUnitVectors(DOWN, tmpDir);
          tmpYawQuat.setFromAxisAngle(UP, twist);
          item.mesh.quaternion.copy(tmpQuat).multiply(tmpYawQuat);
        }
      } else if (item.kind === 'miniEye') {
        const p = pts[att.particle];
        const prev = pts[att.prevParticle];
        item.linkCord?.updatePoints([new T.Vector3(prev[0], prev[1], prev[2]), new T.Vector3(p[0], p[1], p[2])], 0, 0, false);
        item.group.position.set(p[0], p[1], p[2]);
        tmpDir.set(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]);
        if (tmpDir.lengthSq() > 1e-10) {
          tmpDir.normalize();
          tmpQuat.setFromUnitVectors(DOWN, tmpDir);
          tmpYawQuat.setFromAxisAngle(UP, twist);
          item.group.quaternion.copy(tmpQuat).multiply(tmpYawQuat);
        }
      } else if (item.kind === 'tassel') {
        const prev = pts[att.prevParticle];
        const cap = pts[att.capParticle];
        const tip = pts[att.tipParticle];
        item.linkCord?.updatePoints([new T.Vector3(prev[0], prev[1], prev[2]), new T.Vector3(cap[0], cap[1], cap[2])], 0, 0, false);
        item.group.position.set(cap[0], cap[1], cap[2]);
        tmpDir.set(tip[0] - cap[0], tip[1] - cap[1], tip[2] - cap[2]);
        if (tmpDir.lengthSq() < 1e-10) tmpDir.set(0, -1, 0);
        else tmpDir.normalize();
        tmpQuat.setFromUnitVectors(DOWN, tmpDir);
        tmpYawQuat.setFromAxisAngle(UP, twist);
        item.group.quaternion.copy(tmpQuat).multiply(tmpYawQuat);

        const openAngle = Math.min(1.05, item.baseSpread * (0.38 + flare * 1.45));
        for (const st of item.strands) {
          const tilt = openAngle * st.radialWeight;
          tmpAxis.set(-Math.sin(st.az), 0, Math.cos(st.az)).normalize();
          tmpStrandQuat.setFromAxisAngle(tmpAxis, tilt);
          st.mesh.quaternion.copy(tmpStrandQuat);
          st.mesh.position.set(Math.cos(st.az) * 0.0022 * st.radialWeight, -0.0025, Math.sin(st.az) * 0.0022 * st.radialWeight);
        }
      }
    }
  }
}

export function exportAigalaGLB(rawDesign) {
  const { root, dispose } = buildAigalaMesh(rawDesign);
  root.updateMatrixWorld(true);
  const doc = {
    asset: { version: '2.0', generator: 'W&W ethnic-pendants nodes' },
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

  root.traverse(part => {
    if (!part.isMesh || part.userData?.skipGlbExport) return;
    const g = part.geometry.clone().applyMatrix4(part.matrixWorld);
    g.computeBoundingBox();
    const pos = accessor(g.attributes.position.array, 'VEC3', 5126, g.boundingBox.min.toArray(), g.boundingBox.max.toArray());
    if (!g.attributes.normal) g.computeVertexNormals();
    const normal = accessor(g.attributes.normal.array, 'VEC3', 5126);
    const attributes = { POSITION: pos, NORMAL: normal };
    if (g.attributes.color) {
      const colArr = g.attributes.color.array;
      const rgba = colArr instanceof Float32Array ? colArr : new Float32Array(colArr);
      attributes.COLOR_0 = accessor(rgba, 'VEC3', 5126);
    }
    const idxArray = g.index
      ? new Uint32Array(g.index.array)
      : Uint32Array.from({ length: g.attributes.position.count }, (_, i) => i);
    const index = accessor(idxArray, 'SCALAR', 5125);
    const matSrc = Array.isArray(part.material) ? part.material[0] : part.material;
    const color = matSrc?.color || new T.Color('#ffffff');
    const mat = doc.materials.push({
      name: part.name || 'Material',
      pbrMetallicRoughness: {
        baseColorFactor: [color.r, color.g, color.b, 1],
        metallicFactor: matSrc?.metalness ?? 0,
        roughnessFactor: matSrc?.roughness ?? 0.85,
      },
      doubleSided: true,
    }) - 1;
    const mesh = doc.meshes.push({
      primitives: [{ attributes, indices: index, material: mat }],
    }) - 1;
    doc.scenes[0].nodes.push(doc.nodes.length);
    doc.nodes.push({ name: part.name || `Node${mesh}`, mesh });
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
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }

  dispose();
  return output;
}
