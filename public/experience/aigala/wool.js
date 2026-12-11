import * as T from '../../vendor/three/build/three.module.js';

export function noiseSource(seed) {
  let state = Math.round(seed * 10939) >>> 0;
  return () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// Loose fibres follow the strand for a short distance, lift, then settle
// back into it. Sample by arc length so long spans and tight turns match.
export function woolNap(sections, radius, color, eye, seed) {
  const { fuzzLength, fuzzDensity } = eye;
  if (!fuzzDensity || !fuzzLength) return null;
  const rand = noiseSource(seed);
  const u0 = sections[0].u, range = sections.at(-1).u - u0;
  const count = Math.min(4200, Math.ceil(range * 21 * fuzzDensity));
  const pos = new Float32Array(count * 10 * 3), normals = new Float32Array(pos.length);
  const idx = new Uint16Array(count * 24);
  const center = new T.Vector3(), n = new T.Vector3(), b = new T.Vector3(), radial = new T.Vector3();
  const edge = new T.Vector3(), point = new T.Vector3();
  let start = 0;
  for (let i = 0; i < count; i++) {
    const u = u0 + (i + rand()) / count * range;
    while (start < sections.length - 2 && sections[start + 1].u < u) start++;
    let cursor = start;
    const angle = rand() * Math.PI * 2, curl = (rand() - .5) * 1.4;
    const height = Math.min(radius * 1.6, fuzzLength * .001) * (.32 + rand() * .68);
    const width = Math.min(radius * .044, .000032);
    const reach = Math.min(u0 + range - u, .12 + .28 * rand());
    for (let j = 0; j <= 4; j++) {
      const t = j / 4, at = Math.min(u + t * reach, sections.at(-1).u);
      while (cursor < sections.length - 2 && sections[cursor + 1].u < at) cursor++;
      const a = sections[cursor], z = sections[cursor + 1];
      const blend = (at - a.u) / Math.max(1e-8, z.u - a.u);
      center.lerpVectors(a.center, z.center, blend);
      n.lerpVectors(a.normal, z.normal, blend).normalize();
      b.lerpVectors(a.binormal, z.binormal, blend).normalize();
      const ca = Math.cos(angle + t * curl), sa = Math.sin(angle + t * curl);
      radial.copy(n).multiplyScalar(ca).addScaledVector(b, sa).normalize();
      edge.copy(b).multiplyScalar(ca).addScaledVector(n, -sa);
      center.addScaledVector(radial, radius * .94 + height * Math.sin(Math.PI * t));
      const k = i * 10 + j * 2;
      for (let side = 0; side < 2; side++) {
        point.copy(center).addScaledVector(edge, side ? width : -width).toArray(pos, (k + side) * 3);
        radial.toArray(normals, (k + side) * 3);
      }
      if (j < 4) idx.set([k,k+1,k+2,k+2,k+1,k+3], i*24+j*6);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.BufferAttribute(normals, 3));
  geo.setIndex(new T.BufferAttribute(idx, 1));
  const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({
    color, transparent: true, opacity: .48, depthWrite: false,
  }));
  mesh.userData.singleSided = true;
  mesh.userData.opacity = .48;
  return mesh;
}
