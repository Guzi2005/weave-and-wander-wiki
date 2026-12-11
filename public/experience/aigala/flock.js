import * as T from '../../vendor/three/build/three.module.js';

// Distribute tapered tufts over a dyed felt core. Keep the fibre normals
// outward so fine strands catch soft light without a white plastic rim.
export function flock(group, radius, hex, fluff, seed, { density = .78, pileLength = .85, mottling = .35 }) {
  let state = (Math.round(seed * 1009) + 1) >>> 0;
  const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
  const length = Math.min(radius * .32, pileLength * .001);
  const base = radius - length * .43;
  const material = new T.MeshStandardMaterial({
    color: hex, vertexColors: true, metalness: 0, roughness: 1, toneMapped: false,
  });
  const core = new T.SphereGeometry(base, 36, 26);
  const values = new Float32Array(core.attributes.position.count * 3);
  for (let i = 0; i < values.length; i += 3) {
    values.fill(.72 + (random() - .5) * mottling * .55, i, i + 3);
  }
  core.setAttribute('color', new T.BufferAttribute(values, 3));
  const ball = new T.Mesh(core, material);
  ball.name = group.name + 'Velvet';
  group.add(ball);

  const count = Math.round((850 + density * 4700) * T.MathUtils.clamp(radius / .015, .65, 1.6));
  const points = new Float32Array(count * 9), normals = new Float32Array(points.length);
  const colors = new Float32Array(points.length);
  const n = new T.Vector3(), side = new T.Vector3(), lean = new T.Vector3(), point = new T.Vector3();
  for (let i = 0; i < count; i++) {
    const y = 1 - 2 * (i + .5) / count, r = Math.sqrt(1 - y * y);
    const phi = i * 2.39996323 + seed + (random() - .5) * .035;
    n.set(Math.cos(phi) * r, y, Math.sin(phi) * r);
    side.set(-Math.sin(phi), 0, Math.cos(phi)).applyAxisAngle(n, random() * Math.PI * 2);
    lean.crossVectors(side, n);
    const width = radius * (.009 + .018 * random());
    const height = length * (.87 + (random() - .4) * fluff * 1.5);
    const shade = .76 + (random() - .5) * mottling * .98;
    const bend = (.35 + random()) * (fluff + .24);
    for (let j = 0; j < 3; j++) {
      const k = i * 9 + j * 3;
      point.copy(n).multiplyScalar(base + (j === 2 ? height : -.09 * length));
      if (j === 2) point.addScaledVector(lean, length * bend);
      else point.addScaledVector(side, j ? -width : width);
      point.toArray(points, k);
      point.copy(n).addScaledVector(lean, bend * .35).normalize().toArray(normals, k);
      colors.fill(Math.min(1, shade * (j === 2 ? 1.31 : .67)), k, k + 3);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(points, 3));
  geo.setAttribute('normal', new T.BufferAttribute(normals, 3));
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  // Back-facing blades would have their shading normals inverted by Three.
  const pile = new T.Mesh(geo, material);
  pile.userData.singleSided = true;
  pile.name = group.name + 'Pile';
  group.add(pile);
}
