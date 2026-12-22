import {spunStrand} from '../../library/yarn-strand.js';
import {yarnBundle} from '../../library/yarn-physics.js';
import * as T from '../../vendor/three/build/three.module.js';
import {
  BEAD_MATERIALS,
  BEAD_RAMPS,
  computeAigalaLayout,
  cutYarnProfile,
  cornerPompomIndexes,
  cordSpread,
  beadColor,
  eyeVertices,
  eyeWinding,
  miniEyeConfig,
  pompomBackColorAt,
  pompomColorAt,
} from './model.js';
import { flock } from './flock.js';
import { noiseSource, woolNap } from './wool.js';

const TAU = Math.PI * 2;
const UP = new T.Vector3(0, 1, 0);

const woolTextures = new Map();

function getWoolTextures(twist = .06) {
  const level = Math.round(twist * 10);
  if (woolTextures.has(level)) return woolTextures.get(level);
  const rand = noiseSource(17);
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
      // Aperiodic-looking longitudinal fibres, with a separately controlled
      // ply. All frequencies close on both texture seams.
      const wave = v + .012 * Math.sin(TAU * (u * 2 + v * 4)) + .006 * Math.sin(TAU * (3*u - v*8));
      const grain = Math.sin(TAU * (wave * 23 + u)) * .12 + Math.cos(TAU * (wave * 39 - u * 2)) * .09;
      const ply = Math.cos(TAU * (v * 3 + u * level)) * level * .029;
      heightField[y * w + x] = T.MathUtils.clamp(.5 + grain + ply + (rand() - .5) * .27, 0, 1);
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

      const shade = T.MathUtils.clamp(.74 + height * .43, 0, 1);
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

  const maps = {
    bumpMap: setupTex(bumpData),
    normalMap: setupTex(normalData),
    albedoMap: setupTex(albedoData),
  };
  woolTextures.set(level, maps);
  return maps;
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

export function makeYarnMaterial(hex, roughness = 0.99, bumpScale = 0.0024, normalStrength = .26, wool) {
  const col = new T.Color(hex);
  const { bumpMap, normalMap, albedoMap } = getWoolTextures(wool?.twist);
  return new T.MeshPhysicalMaterial({
    color: col,
    roughness,
    metalness: 0.0,
    specularIntensity: 0.02,
    sheen: .27 + (wool?.softness ?? .72) * .6,
    sheenRoughness: 0.85,
    sheenColor: col.clone().lerp(new T.Color('#fff1e7'), .16),
    map: wool?.texture === 0 ? null : albedoMap,
    normalMap,
    normalScale: new T.Vector2(1, 1).multiplyScalar(wool ? wool.texture * .92 : normalStrength),
    bumpMap,
    bumpScale: wool ? .0006 * wool.texture : bumpScale * .2,
    vertexColors: true,
    side: T.DoubleSide,
  });
}

function makeBeadMaterial(hex, materialKey = 'glass') {
  const spec = BEAD_MATERIALS[materialKey] || BEAD_MATERIALS.glass;
  const color = new T.Color(beadColor(hex, materialKey));
  const mat = new T.MeshPhysicalMaterial({
    color, clearcoat: spec.clearcoat ?? .18, roughness: spec.roughness,
    metalness: spec.metalness, sheen: materialKey === 'pearl' ? .65 : 0,
    sheenColor: 0xffdcec, toneMapped: false,
  });
  // Sample the same four stops as the button, in view space. Keep the
  // diffuse dye and the studio lights live, including on metal finishes.
  const ramp = (BEAD_RAMPS[materialKey] || BEAD_RAMPS.glass).map(c=>new T.Color(c));
  const dye = new T.Color(hex);
  const tint = {glass:.72,jade:.34,wood:.17,ceramic:.32,pearl:.2,gold:.12,silver:.1}[materialKey] ?? .5;
  for (let i=0;i<4;i++) {
    const dyed = dye.clone().multiplyScalar([.24,.82,1.1,1.2][i]);
    if (i>1) dyed.lerp(new T.Color('#fff8ea'), i===2 ? .29 : .66);
    ramp[i].lerp(dyed,tint);
  }
  const sheen = ['glass','gold','pearl','silver'].includes(materialKey);
  mat.customProgramCacheKey = ()=>'aigala-'+materialKey;
  mat.onBeforeCompile = shader => {
    shader.uniforms.agRamp = {value:ramp};
    shader.vertexShader = 'varying vec3 agLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nagLocal = position;');
    shader.fragmentShader = 'uniform vec3 agRamp[4]; varying vec3 agLocal;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 n = normalize(normal);
      float t = clamp(length(n.xy - vec2(-.34,.45)) / 1.34,0.,1.);
      vec3 col = mix(agRamp[3],agRamp[2],smoothstep(0.,.32,t));
      col = mix(col,agRamp[1],smoothstep(.32,.74,t));
      col = mix(col,agRamp[0],smoothstep(.74,1.,t));
      ${sheen ? `float ribbon = n.y - .34*n.x;
        col = mix(col,agRamp[3],.32*exp(-22.*pow(abs(ribbon-.33),2.)));
        col *= 1.0-.21*exp(-35.*pow(abs(ribbon+.12),2.));` : ''}
      ${materialKey==='wood' ? `vec3 q = normalize(agLocal);
        float phase = 48.*length(q.xy+vec2(.83,.71)) + 1.4*sin(q.y*7.+q.z);
        float grain = smoothstep(.48,.98,sin(phase));
        col *= 1.0-.34*mix(grain,.3,smoothstep(.4,3.2,fwidth(phase)));` : ''}
      vec3 illumination = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse)
                        / max(diffuseColor.rgb,vec3(.001));
      outgoingLight = col * min(illumination,vec3(2.5)) + .16 * (reflectedLight.directSpecular + reflectedLight.indirectSpecular);
      #include <opaque_fragment>`);
  };
  return mat;
}

function setUniformColor(geometry, shade = 1.0) {
  const count = geometry.attributes.position.count;
  const colors = new Float32Array(count * 3);
  colors.fill(shade);
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
  return geometry;
}

function createYarnTuftsGeometry(radiusM, fluff = 0.52, seed = 1, yarnThicknessM = 0.0012, density = .38) {
  const strandBaseR = yarnThicknessM * .5;
  const { width, count, trim } = cutYarnProfile(radiusM, yarnThicknessM, density, fluff);
  const tuftR = width / 2;
  const spread = Math.min(.08, tuftR / radiusM) * fluff;
  const sides = count > 1200 ? 4 : 7;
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

  const r0 = 0;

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
      .addScaledVector(tangent, j1 * spread)
      .addScaledVector(bitangent, j2 * spread)
      .normalize();

    const rTip = radiusM * (1 + Math.sin(k * 9.7 + seed * 3.1) * trim) - tuftR * .25;
    const rMid = rTip * .52;
    const toneVar = 0.94 + j1 * 0.055;

    const ringSpecs = [
      { r: r0, w: tuftR * .18, shade: .46, d: dir, v: 0 },
      { r: rMid, w: tuftR * .78, shade: .65 * toneVar, d: dir, v: .55 },
      { r: rTip - tuftR * .28, w: tuftR * .94, shade: .9 * toneVar, d: splay, v: 1 },
      { r: rTip + tuftR * .06, w: tuftR * .8, shade: toneVar, d: splay, v: 1.1 },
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
    center.copy(splay).multiplyScalar(rTip + tuftR * .14);
    const tipIdx = positions.length / 3;
    positions.push(center.x, center.y, center.z);
    const tipShade = T.MathUtils.clamp(1.0 * toneVar, 0.88, 1.0);
    colors.push(tipShade, tipShade, tipShade);
    uvs.push(0.5, 1.2);

    for (let ring = 0; ring < ringSpecs.length - 1; ring++) {
      const a0 = baseV + ring * sides;
      const b0 = baseV + (ring + 1) * sides;
      for (let s = 0; s < sides; s++) {
        const sn = (s + 1) % sides;
        indices.push(a0 + s, b0 + sn, b0 + s, a0 + s, a0 + sn, b0 + sn);
      }
    }
    const topRing = baseV + (ringSpecs.length - 1) * sides;
    for (let s = 0; s < sides; s++) {
      const sn = (s + 1) % sides;
      indices.push(topRing + s, topRing + sn, tipIdx);
    }
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  // Blend end-fibre normals toward the bundle envelope, retaining the
  // cut silhouette without tiny black pits between neighbouring tips.
  const normal = geo.attributes.normal, outward = new T.Vector3(), fibre = new T.Vector3();
  for (let i=0;i<normal.count;i++) {
    outward.fromBufferAttribute(geo.attributes.position,i).normalize();
    fibre.fromBufferAttribute(normal,i).lerp(outward,.68).normalize();
    normal.setXYZ(i,fibre.x,fibre.y,fibre.z);
  }
  geo.userData.yarnRadiusM = strandBaseR;
  geo.userData.tuftCount = count;
  return geo;
}

export function buildPompomObject(radiusM, hex, fluff = 0.52, style = 'flocked', seed = 1, name = 'Pompom', yarnThicknessM = 0.0012, pile = {}) {
  const group = new T.Group();
  group.name = name;
  if (style === 'yarn') {
    const tuftsGeo = createYarnTuftsGeometry(radiusM, fluff, seed, yarnThicknessM, pile.density);
    const tufts = new T.Mesh(tuftsGeo, makeYarnMaterial(hex, 0.98, 0.0016, .1));
    tufts.material.side = T.FrontSide;
    tufts.name = `${name}Tufts`;
    group.add(tufts);
    return group;
  }

  flock(group, radiusM, hex, fluff, seed, pile, style);
  return group;
}

// Sweep the entire thread before splitting at colour changes. A transported
// frame keeps the cross section perpendicular even on the back of a skewer.
function yarnSections(points, radius, cmToM, softness = 0) {
  const raw = points.map(p => new T.Vector3(...p).multiplyScalar(cmToM));
  // Ease abrupt changes of direction by up to one thread radius. Let the
  // wool compress into the skewer and neighbouring strands at crossings.
  const centers = raw.map((p, i) => {
    if (!softness || !i || i === raw.length - 1) return p;
    const a = raw[i - 1].clone().sub(p), b = raw[i + 1].clone().sub(p);
    const reach = Math.min(radius * cmToM, a.length() * .43, b.length() * .43);
    return p.clone().addScaledVector(a.normalize().add(b.normalize()), reach * softness * .75);
  });
  const normal = new T.Vector3(), turn = new T.Quaternion();
  let previous, length = 0;
  return centers.map((center, i) => {
    const incoming = center.clone().sub(centers[i - 1] ?? center);
    length += incoming.length();
    const outgoing = (centers[i + 1] ?? center).clone().sub(center);
    const tangent = incoming.normalize().add(outgoing.normalize()).normalize();
    if (!previous) {
      normal.crossVectors(tangent, Math.abs(tangent.z) < .9 ? new T.Vector3(0, 0, 1) : UP).normalize();
    } else {
      normal.applyQuaternion(turn.setFromUnitVectors(previous, tangent)).normalize();
    }
    previous = tangent;
    const binormal = new T.Vector3().crossVectors(tangent, normal);
    return { center, normal: normal.clone(), binormal, u: length / (radius * cmToM * 12) };
  });
}

function windingTube(sections, radiusM, turns, capStart = true, capEnd = true) {
  const sides = 8, dir = new T.Vector3();
  const count = sections.length * (sides + 1);
  const positions = new Float32Array(count * 3), normals = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3), uvs = new Float32Array(count * 2);
  const indices = new (count > 65535 ? Uint32Array : Uint16Array)(
    (sections.length - 1) * sides * 6 + (Number(capStart) + Number(capEnd)) * (sides - 2) * 3,
  );
  let index = 0;
  sections.forEach(({ center, normal, binormal, u, pole }, i) => {
    for (let j = 0; j <= sides; j++) {
      const vertex = i * (sides + 1) + j;
      const a = TAU * j / sides;
      dir.copy(normal).multiplyScalar(Math.cos(a)).addScaledVector(binormal, Math.sin(a));
      // The fibres fan out along the skewer under tension. A taut span
      // keeps its circular section, including at loose density settings.
      const spread = pole ? .34 * (pole.x * dir.x + pole.y * dir.y) : 0;
      positions[vertex * 3] = center.x + (dir.x + (pole ? pole.x * spread : 0)) * radiusM;
      positions[vertex * 3 + 1] = center.y + (dir.y + (pole ? pole.y * spread : 0)) * radiusM;
      positions[vertex * 3 + 2] = center.z + dir.z * radiusM;
      dir.toArray(normals, vertex * 3);
      const shade = .69 + .3 * Math.abs(dir.z);
      colors.fill(shade, vertex * 3, vertex * 3 + 3);
      uvs[vertex * 2] = u;
      uvs[vertex * 2 + 1] = j / sides;
      if (i && j < sides) {
        const a = vertex - sides - 1;
        indices[index++] = a;
        indices[index++] = a + 1;
        indices[index++] = vertex;
        indices[index++] = vertex;
        indices[index++] = a + 1;
        indices[index++] = vertex + 1;
      }
    }
  });
  const geo = new T.BufferGeometry();
  // Seal only the free ends. Adjacent colour bands share their full rim.
  for (let j = 1; j < sides - 1; j++) {
    const end = count - sides - 1;
    if (capStart) { indices.set([0, j + 1, j], index); index += 3; }
    if (capEnd) { indices.set([end, end + j, end + j + 1], index); index += 3; }
  }
  geo.setAttribute('position', new T.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new T.BufferAttribute(normals, 3));
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new T.BufferAttribute(uvs, 2));
  geo.setIndex(new T.BufferAttribute(indices, 1));
  geo.userData.strandCount = turns;
  return geo;
}

function buildEyeCoreGroup(eyeConfig, cmToM, namePrefix = 'Eye') {
  const group = new T.Group();
  group.name = namePrefix;
  const stickRadM = eyeConfig.stickRadius * cmToM;
  const stickMat = makeStickMaterial(eyeConfig.stickColor);
  let frontDepth = 0;
  const buildLayer = (rotAngle, scale) => {
    const layer = new T.Group();
    layer.rotation.z = rotAngle;
    const { poles, runs, finish, radius, ties, thread, tieTurns, depth, bandTurns } = eyeWinding(eyeConfig, scale);
    if (frontDepth) layer.position.z = -(frontDepth + depth) * cmToM;
    frontDepth = depth;
    for (let i = 0; i < poles.length / 2; i++) {
      const p = poles[i];
      const len = (p.length + eyeConfig.stickOverhang) * 2 * cmToM;
      const stickGeo = setUniformColor(new T.CylinderGeometry(stickRadM, stickRadM, len, 12), .96);
      const stick = new T.Mesh(stickGeo, stickMat);
      stick.name = `${namePrefix}Stick${i}`;
      stick.position.z = p.z * cmToM;
      stick.quaternion.setFromUnitVectors(UP, new T.Vector3(p.x, p.y, 0));
      layer.add(stick);
    }

    // Cross-bind the hub in the gaps between the skewers.
    const knot = new T.Group();
    knot.name = namePrefix + 'CenterKnot';
    const binding = makeYarnMaterial(eyeConfig.rings[0].color, .99, .001, .25, eyeConfig);
    for (const [i, tie] of ties.entries()) {
      const strip = yarnSections(tie, thread, cmToM, eyeConfig.softness);
      knot.add(new T.Mesh(windingTube(strip, thread * cmToM, tieTurns), binding));
      const nap = woolNap(strip, thread * cmToM, eyeConfig.rings[0].color, eyeConfig, i + 27);
      if (nap) {
        nap.name = namePrefix + 'KnotFuzz' + i;
        knot.add(nap);
      }
    }
    layer.add(knot);

    const path = [], starts = [];
    for (const { band, wrap, span } of runs) {
      if (starts[band] === undefined) starts.push(path.length);
      path.push(...wrap, ...span.slice(1, -1));
    }
    path.push(...finish);
    const sections = yarnSections(path, radius, cmToM, eyeConfig.softness);
    let cursor = 0;
    for (const { arm, wrap, span } of runs) {
      for (let k = 0; k < wrap.length; k++) sections[cursor++].pole = poles[arm];
      cursor += span.length - 2;
    }
    for (; cursor < sections.length; cursor++) sections[cursor].pole = poles[0];
    eyeConfig.rings.forEach((ring, idx) => {
      const end = starts[idx + 1] ?? sections.length - 1;
      const strip = sections.slice(starts[idx], end + 1);
      const geo = windingTube(strip, radius * cmToM, bandTurns[idx], !idx, end === sections.length - 1);
      const mesh = new T.Mesh(geo, makeYarnMaterial(ring.color, .99, .001, .25, eyeConfig));
      const nap = woolNap(strip, radius * cmToM, ring.color, eyeConfig, idx + 3);
      if (nap) {
        nap.name = namePrefix + 'Fuzz' + idx;
        layer.add(nap);
      }
      mesh.name = `${namePrefix}Ring${idx}`;
      layer.add(mesh);
    });
    group.add(layer);
  };

  buildLayer(0, 1);
  if (eyeConfig.doubleLayer) buildLayer(Math.PI / eyeConfig.arms, .94);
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

// Parallel-transport the cross section along the cord so a bend or a
// rotating suspension doesn't flip the two plies at a world-axis crossing.
function braidedCord(cord, length, name) {
  const radius = cord.thickness * .005;
  const turns = Math.max(1, Math.round(length / (cord.thickness * 3.6)));
  const segments = turns * 12;
  const mesh = new T.Group();
  mesh.name = name;
  const plies = [cord.color,cord.braidColor].map((hex,i) => {
    const tube = createDynamicTube(segments,8,radius*.55,makeYarnMaterial(hex),name+'Ply'+i);
    mesh.add(tube.mesh);
    return {tube,points:Array.from({length:segments+1},()=>new T.Vector3())};
  });
  const normal = new T.Vector3(), side = new T.Vector3(), tangent = new T.Vector3();
  const center = new T.Vector3(), offset = new T.Vector3();
  function updatePoints(path, yaw=0) {
    const distances = [0];
    for (let i=1;i<path.length;i++) distances.push(distances[i-1]+path[i].distanceTo(path[i-1]));
    normal.set(Math.cos(yaw),0,-Math.sin(yaw));
    for (let i=0,j=1;i<=segments;i++) {
      const s = i/segments * distances.at(-1);
      while (j<path.length-1 && distances[j]<s) j++;
      center.copy(path[j-1]).lerp(path[j],(s-distances[j-1])/Math.max(1e-9,distances[j]-distances[j-1]));
      tangent.subVectors(path[j],path[j-1]).normalize();
      side.crossVectors(tangent,normal);
      if (side.lengthSq()<1e-8) side.set(0,0,1).cross(tangent);
      side.normalize();
      normal.crossVectors(side,tangent).normalize();
      const angle=TAU*turns*i/segments;
      offset.copy(normal).multiplyScalar(Math.cos(angle)).addScaledVector(side,Math.sin(angle));
      plies[0].points[i].copy(center).addScaledVector(offset,radius*.47);
      plies[1].points[i].copy(center).addScaledVector(offset,-radius*.47);
    }
    for(const ply of plies) ply.tube.updatePoints(ply.points);
  }
  return {mesh,updatePoints};
}

function createBeadGeometry(shape, sizeCm, cmToM) {
  const r = sizeCm * 0.5 * cmToM;
  if (shape === 'oval') {
    const g = new T.SphereGeometry(r, 32, 24);
    g.scale(0.86, 1.32, 0.86);
    return g;
  }
  if (shape === 'rice') {
    const g = new T.SphereGeometry(r, 28, 20);
    g.scale(0.74, 1.24, 0.74);
    return g;
  }
  if (shape === 'facet') {
    const g = new T.IcosahedronGeometry(r, 0);
    g.scale(1, 1 / .8506508, 1);
    g.computeVertexNormals();
    return g;
  }
  if (['disc', 'barrel', 'bicone'].includes(shape)) {
    const h = shape === 'disc' ? .42 : .875;
    const profile = shape === 'bicone'
      ? [[.2,-1.16],[.32,-1.16],[1,0],[.32,1.16],[.2,1.16]]
      : [[.2,-h],[.82,-h],[.96,-h+.06],[1,-h+.18],[1,h-.18],[.96,h-.06],[.82,h],[.2,h]];
    profile.push(profile[0]);
    const geometry = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x*r, y*r)), shape === 'bicone' ? 10 : 20);
    if (shape !== 'bicone') return geometry;
    const flat = geometry.toNonIndexed();
    flat.computeVertexNormals();
    return flat;
  }
  return new T.SphereGeometry(r, 32, 24);
}

export function buildAigalaMesh(rawDesign) {
  const layout = computeAigalaLayout(rawDesign);
  const { design, cmToM, activeCorners, branches } = layout;
  const { cord, eye, pompoms } = design;

  const root = new T.Group();
  root.name = 'DeangAigala';

  // In the bare loop the bight lies in the picture plane. On a ring it
  // passes through the opening and folds over the bottom rail in depth.
  const anchorGroup = new T.Group();
  anchorGroup.name = 'TopAnchor';
  root.add(anchorGroup);
  const { start, rise, beads } = layout.suspension;
  if (cord.ring) {
    const brass = new T.MeshStandardMaterial({ color: '#cc9450', roughness: .32, metalness: .56 });
    const ring = new T.Mesh(new T.TorusGeometry(.0064, .00105, 12, 48), brass);
    ring.position.y = -.0074;
    ring.name = 'SuspensionRing';
    anchorGroup.add(ring);
  }
  const cordRadM = cord.thickness * .5 * cmToM;
  const arc = Array.from({ length: 25 }, (_, i) => {
    const a = Math.PI * i / 24, offset = rise * Math.cos(a);
    return [cord.ring ? 0 : -offset, -start + rise * Math.sin(a), cord.ring ? offset : 0];
  });
  let topCordLeft, topCordRight, braid;
  if (cord.style === 'braided') {
    braid = braidedCord(cord,2*(cord.length-start)+Math.PI*rise,'CordFold');
    braid.arc = arc.slice(1,-1).map(()=>new T.Vector3());
    braid.updateFold = yaw => {
      const c=Math.cos(yaw), s=Math.sin(yaw);
      braid.arc.forEach((v,i)=>{
        const [x,y,z]=arc[i+1];
        v.set((x*c+z*s)*cmToM,y*cmToM,(z*c-x*s)*cmToM);
      });
      braid.updatePoints([...tmpPtsA].reverse().concat(braid.arc,tmpPtsB),yaw);
    };
    root.add(braid.mesh);
  } else {
    const mat = makeYarnMaterial(cord.color, .96, .0018);
    const bight = new T.Mesh(windingTube(yarnSections(arc, cordRadM, cmToM), cordRadM, 1), mat);
    bight.name = 'CordFold';
    anchorGroup.add(bight);
    topCordLeft = createDynamicTube(TOP_CORD_SAMPLES - 1, 8, cordRadM, mat, 'TopCordL');
    topCordRight = createDynamicTube(TOP_CORD_SAMPLES - 1, 8, cordRadM, mat, 'TopCordR');
    root.add(topCordLeft.mesh, topCordRight.mesh);
  }

  const topCordBeads = [];
  if (beads.length) {
    const group = new T.Group();
    group.name = 'TopCordBeads';
    root.add(group);
    const geo = createBeadGeometry(cord.beadShape, cord.beadSize, cmToM);
    const mat = makeBeadMaterial(cord.braidColor, cord.beadMaterial);
    for (const side of [-1, 1]) for (const frac of beads) {
      const mesh = new T.Mesh(geo, mat);
      mesh.name = 'TopCordBead' + topCordBeads.length;
      group.add(mesh);
      topCordBeads.push({ mesh, side, frac });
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
        pYarnM, pompoms,
      );
      pomFront.position.set(vx * cmToM, vy * cmToM, zOff);
      const pomBack = buildPompomObject(
        pRadM,
        pompomBackColorAt(pompoms, i, eye.arms),
        pompoms.fluff,
        pompoms.style,
        i + 19.3,
        `CornerPompom${i}Back`,
        pYarnM, pompoms,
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
        pYarnM, pompoms,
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
        const tube = att.node.style === 'braided'
          ? braidedCord(att.node,att.node.length,`TailCord_${branch.index}_${att.nodeIndex}`)
          : createDynamicTube(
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
          att.node.threadSize * cmToM * .5,
          makeYarnMaterial(att.node.threadColor, 0.94, 0.0012),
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
          const front = buildPompomObject(radM, att.node.color, att.node.fluff, att.node.style, 7 + branch.index * 3 + att.nodeIndex, `TailPompomFront_${branch.index}_${att.nodeIndex}`, tYarnM, att.node);
          front.position.z = zOff;
          const back = buildPompomObject(radM, att.node.backColor, att.node.fluff, att.node.style, 29 + branch.index * 3 + att.nodeIndex, `TailPompomBack_${branch.index}_${att.nodeIndex}`, tYarnM, att.node);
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
            tYarnM, att.node,
          );
        }
        branchGroup.add(pomObj);
        return { kind: 'pompom', att, mesh: pomObj, linkCord };
      }

      if (att.kind === 'miniEye') {
        const linkCord = createDynamicTube(2, 5, 0.001, makeYarnMaterial('#dcd4c4', 0.94), `MiniLink_${branch.index}_${att.nodeIndex}`);
        branchGroup.add(linkCord.mesh);
        const miniConfig = miniEyeConfig(att.node, eye);
        const miniGroup = buildEyeCoreGroup(miniConfig, cmToM, `MiniEye_${branch.index}_${att.nodeIndex}`);
        branchGroup.add(miniGroup);
        return { kind: 'miniEye', att, group: miniGroup, linkCord };
      }

      // tassel
      const linkCord = createDynamicTube(2, 5, 0.001, makeYarnMaterial(att.node.capColor, 0.95), `TasselLink_${branch.index}_${att.nodeIndex}`);
      branchGroup.add(linkCord.mesh);
      const {group:tasselGroup,strands,tick}=buildAigalaTassel(att.node,branch.index,att.nodeIndex);
      branchGroup.add(tasselGroup);
      return { kind: 'tassel', att, group: tasselGroup, strands, tick, baseSpread: att.node.spread, linkCord };
    });

    return { branchIndex: branch.index, group: branchGroup, attachments: attachmentRigs };
  });

  const rig = {
    layout,
    cordRadM,
    anchorGroup,
    topCordLeft,
    topCordRight,
    braid,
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

const TOP_CORD_SAMPLES = 49;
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

export function applyAigalaPhysics(rig, snap, dt=0) {
  if (!rig || !snap) return;
  const { anchorGroup, topCordLeft, topCordRight, topCordBeads, diamondGroup, tailRigs } = rig;

  anchorGroup.rotation.y = snap.anchorYaw;
  diamondGroup.position.set(snap.diamondPos[0], snap.diamondPos[1], snap.diamondPos[2]);
  diamondGroup.quaternion.set(snap.diamondQuat[0], snap.diamondQuat[1], snap.diamondQuat[2], snap.diamondQuat[3]);

  const { design: { cord }, suspension, cmToM } = rig.layout;
  const bx = snap.cordAttachWorld[0];
  const by = snap.cordAttachWorld[1];
  const bz = snap.cordAttachWorld[2];
  const twistRad = snap.diamondYaw - snap.anchorYaw;
  const absTwist = Math.abs(twistRad);
  const minSep = Math.max(0.0014, (rig.cordRadM || 0.0015) * 1.15);
  const maxIdx = TOP_CORD_SAMPLES - 1;

  for (let i = 0; i < TOP_CORD_SAMPLES; i++) {
    const f = i / maxIdx;
    const fold = cord.ring ? Math.PI * .5 * Math.max(0, 1 - f * 6) : 0;
    const midAngle = snap.anchorYaw + twistRad * f + fold;
    const baseSpread = cordSpread(cord, f) * cmToM;
    const pinch = 1 / (1 + absTwist * .24 * Math.sin(f * Math.PI));
    const separation = cord.style === 'beaded' ? Math.max(minSep, cord.beadSize * cmToM * .5) : minSep;
    const loopSpread = Math.min(baseSpread, Math.max(separation, baseSpread * pinch));
    const ox = Math.cos(midAngle) * loopSpread;
    const oz = -Math.sin(midAngle) * loopSpread;
    const y = T.MathUtils.lerp(-suspension.start * cmToM, by, f);
    const cx = T.MathUtils.lerp(0, bx, f);
    const cz = T.MathUtils.lerp(0, bz, f);
    tmpPtsA[i].set(cx - ox, y, cz - oz);
    tmpPtsB[i].set(cx + ox, y, cz + oz);
  }
  if (rig.braid) rig.braid.updateFold(snap.anchorYaw);
  else {
    topCordLeft.updatePoints(tmpPtsA, snap.anchorYaw, snap.diamondYaw);
    topCordRight.updatePoints(tmpPtsB, snap.anchorYaw, snap.diamondYaw);
  }

  for (const tb of topCordBeads) {
    const src = tb.side < 0 ? tmpPtsA : tmpPtsB;
    const exact = tb.frac * maxIdx;
    const i0 = Math.min(maxIdx - 1, Math.floor(exact));
    tmpV0.copy(src[i0]).lerp(src[i0 + 1], exact - i0);
    tb.mesh.position.copy(tmpV0);
    tmpDir.subVectors(src[i0 + 1], src[i0]).normalize();
    tb.mesh.quaternion.setFromUnitVectors(DOWN, tmpDir);
  }

  applyAigalaTails(tailRigs,snap.tails,snap.diamondYaw,{dt,reset:!dt});
}

// Both the workshop and the worn model map their simulated particles to
// the same cords, beads, knots and tassel geometry.
export function applyAigalaTails(tailRigs,tails,yaw=0,{dt=0,reset=false,contactFor}={}){
  let moving=false;
  for (let b = 0; b < tailRigs.length; b++) {
    const tr = tailRigs[b];
    const tState = tails[b];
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
        item.tube.updatePoints(segPts, yaw, twist, att.node.style === 'braided');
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
        const tip = tState.tasselDirections?.[att.tipParticle] ?? pts[att.tipParticle];
        item.linkCord?.updatePoints([new T.Vector3(prev[0], prev[1], prev[2]), new T.Vector3(cap[0], cap[1], cap[2])], 0, 0, false);
        item.group.position.set(cap[0], cap[1], cap[2]);
        tmpDir.set(tip[0] - cap[0], tip[1] - cap[1], tip[2] - cap[2]);
        if (tmpDir.lengthSq() < 1e-10) tmpDir.set(0, -1, 0);
        else tmpDir.normalize();
        tmpQuat.setFromUnitVectors(DOWN, tmpDir);
        tmpYawQuat.setFromAxisAngle(UP, twist);
        item.group.quaternion.copy(tmpQuat).multiply(tmpYawQuat);

        moving=item.tick(dt,0,reset,contactFor?.(item),flare)||moving;
      }
    }
  }
  return moving;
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
        baseColorFactor: [color.r, color.g, color.b, part.userData.opacity ?? 1],
        metallicFactor: matSrc?.metalness ?? 0,
        roughnessFactor: matSrc?.roughness ?? 0.85,
      },
      doubleSided: !part.userData.singleSided,
      ...(part.userData.opacity ? { alphaMode: 'BLEND' } : {}),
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

export function buildAigalaTassel(node,branchIndex=0,nodeIndex=0){
  const tasselGroup = new T.Group();
  tasselGroup.name = `TailTassel_${branchIndex}_${nodeIndex}`;
  const capGeo = setUniformColor(new T.CylinderGeometry(0.0036, 0.0044, 0.0068, 12), 0.94);
  const capMesh = new T.Mesh(capGeo, makeYarnMaterial(node.capColor, 0.96, 0.0016));
  capMesh.name = `TasselCap_${branchIndex}_${nodeIndex}`;
  tasselGroup.add(capMesh);

  const lenM = node.length * .01;
  const classic=node.tuftStyle==='classic';
  const strandCount = node.strandCount;
  const strands = [];
  for (let s = 0; s < strandCount; s++) {
    const ringRing = s < Math.ceil(strandCount * 0.4) ? 0.45 : 0.95;
    const inner=Math.ceil(strandCount*.4);
    const az=classic?s/strandCount*TAU+(s%2)*.15:s<inner?s/inner*TAU:(s-inner+.5)/(strandCount-inner)*TAU;
    const sColor = node.colors[s % node.colors.length];
    const length=lenM*(1+.026*Math.sin(2.4*s));
    const sGeo = classic
      ? setUniformColor(new T.CylinderGeometry(.0011,.00145,lenM,6,4),.94).translate(0,-lenM*.5,0)
      : spunStrand(length,node.gauge??1,s,node.segments??16);
    const sMesh = new T.Mesh(sGeo, makeYarnMaterial(sColor, 0.96, 0.0014));
    sMesh.name = `TasselStrand_${branchIndex}_${nodeIndex}_${s}`;
    sMesh.position.set(Math.cos(az)*.00345*ringRing,-.0025,Math.sin(az)*.00345*ringRing);
    tasselGroup.add(sMesh);
    strands.push({ mesh: sMesh, az, radialWeight: ringRing });
  }
  if(!classic)return yarnBundle(tasselGroup,strands,{...node,short:true});
  // The original workshop rotates each four-section thread as a unit.
  // Only the standalone viewer needs to derive flare from turn speed.
  const axis=new T.Vector3();
  let open=0;
  function tick(dt,turn,reset,contact,flare){
    const target=Math.min(1,Math.abs(turn)/Math.max(.001,dt)*.14*(node.swing??1));
    open=flare??(reset?0:T.MathUtils.lerp(open,target,1-Math.exp(-dt*8)));
    const angle=Math.min(1.05,node.spread*(.38+open*1.45));
    for(const {mesh,az,radialWeight:r} of strands){
      axis.set(-Math.sin(az),0,Math.cos(az)).normalize();
      mesh.quaternion.setFromAxisAngle(axis,angle*r);
      mesh.position.set(Math.cos(az)*.0022*r,-.0025,Math.sin(az)*.0022*r);
    }
    return open>.0001;
  }
  tick(0,0,true);
  return {group:tasselGroup,strands,tick};
}
