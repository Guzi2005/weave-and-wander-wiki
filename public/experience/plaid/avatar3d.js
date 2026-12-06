
const VERTEX = `
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec3 aOffset;
attribute vec2 aUv;
attribute vec3 aColor;
varying vec3 vColor;
uniform mat4 uProjection;
uniform mat4 uView;
uniform float uOffsetScale;
uniform vec3 uResponse;
uniform vec2 uHeightRange;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec2 vUv;
void main() {
  vec3 p = aPosition + aOffset * uOffsetScale;
  float t = clamp((uHeightRange.x - p.y) * uHeightRange.y, 0.0, 1.0);
  float weight = t * t;
  float gradient = t > 0.0 && t < 1.0 ? -2.0 * t * uHeightRange.y : 0.0;
  float angle = uResponse.z * weight;
  float c = cos(angle), s = sin(angle);
  vec2 rotated = vec2(c * p.x + s * p.z, -s * p.x + c * p.z);
  vec2 slope = gradient * (uResponse.xy + uResponse.z * vec2(rotated.y, -rotated.x));
  vec2 n = vec2(c * aNormal.x + s * aNormal.z, -s * aNormal.x + c * aNormal.z);
  // Inverse-transpose of the bend/torsion Jacobian, not the rest-pose normal.
  vNormal = normalize(vec3(n.x, aNormal.y - dot(slope, n), n.y));
  vWorld = vec3(rotated.x + uResponse.x * weight, p.y, rotated.y + uResponse.y * weight);
  vColor = aColor;
  vUv = aUv;
  gl_Position = uProjection * uView * vec4(vWorld, 1.0);
}`;

const FRAGMENT = `
precision mediump float;
uniform sampler2D uTexture;
uniform float uUseTexture;
uniform float uYarn;
uniform vec3 uMaterial;
varying vec3 vColor;
uniform vec2 uUvScale;
uniform vec3 uColor;
uniform vec3 uCamera;
uniform vec3 uKeyDir;
uniform vec3 uKeyColor;
uniform vec3 uFillDir;
uniform vec3 uFillColor;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec2 vUv;
void main() {
  vec3 normal = normalize(vNormal);
  if (!gl_FrontFacing) normal = -normal;
  vec3 base = uUseTexture > .5 ? texture2D(uTexture, vUv * uUvScale).rgb : uColor;
  if (uYarn > .5) {
    float ply = sin(vUv.y * 18.84956 - vUv.x * 3.8);
    float fibre = sin(vUv.y * 100.53096 - vUv.x * 19.0);
    base = vColor * (.965 + .025 * ply + .01 * fibre);
  } else {
    float edgeDistance = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
    base *= mix(.86, 1.0, smoothstep(0.0, .012, edgeDistance));
    if (!gl_FrontFacing) base *= .9;
  }
  vec3 view = normalize(uCamera - vWorld);
  float key = max(dot(normal, uKeyDir), 0.0);
  float fill = max(dot(normal, uFillDir), 0.0);
  float rim = pow(1.0 - max(dot(normal, view), 0.0), mix(3.8, 2.05, uMaterial.x));
  vec3 light = vec3(.42, .405, .39) + uKeyColor * key * .72 + uFillColor * fill * .34;
  vec3 halfVector = normalize(uKeyDir + view);
  float spec = pow(max(dot(normal, halfVector), 0.0), mix(60.0, 10.0, uMaterial.x * uMaterial.x)) * uMaterial.y;
  vec3 color = base * light + uKeyColor * spec + vec3(.62, .47, .4) * rim * uMaterial.z;
  gl_FragColor = vec4(color, 1.0);
}`;

const CLOTH_WIDTH = 2.16;
const CLOTH_HEIGHT = 2.44;
const CLOTH_HALF_THICKNESS = .008;
const CLOTH_RANGE = [CLOTH_HEIGHT / 2, 1 / (CLOTH_HEIGHT + .075)];
const MATERIALS = {
  cotton: { surface: [.8, .025, .12], stiffness: 42, damping: 8.5, mass: 1 },
  wool: { surface: [.96, .009, .16], stiffness: 28, damping: 11, mass: 1.18 },
  silk: { surface: [.5, .042, .19], stiffness: 22, damping: 3.6, mass: .62 },
};
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const yarnOffsetScale = thickness => clamp((thickness - 1) * .5, -.3, .45);

// CPU counterpart of VERTEX, used for deformed picking positions and facing tests.
function deformPoint(position, normal, response, range, offset = 0) {
  const p = position.map((value, i) => value + normal[i] * offset);
  const t = clamp((range[0] - p[1]) * range[1], 0, 1), weight = t * t;
  const gradient = t > 0 && t < 1 ? -2 * t * range[1] : 0;
  const angle = response[2] * weight, c = Math.cos(angle), s = Math.sin(angle);
  const x = c * p[0] + s * p[2], z = -s * p[0] + c * p[2];
  const nx = c * normal[0] + s * normal[2], nz = -s * normal[0] + c * normal[2];
  const ny = normal[1] - gradient * ((response[0] + response[2] * z) * nx + (response[1] - response[2] * x) * nz);
  const length = Math.hypot(nx, ny, nz) || 1;
  return { position: [x + response[0] * weight, p[1], z + response[1] * weight], normal: [nx / length, ny / length, nz / length] };
}

// Recover each swept ring's radius once from the existing seam UVs. Using local radii
// keeps compressed bends and fine chain links from inflating into neighbouring yarns.
function yarnOffsets({ positions, normals, uvs }) {
  const count = positions.length / 3, offsets = new Float32Array(positions.length);
  let radiusSum = 0, samples = 0, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < count; i++) {
    minY = Math.min(minY, positions[i * 3 + 1]); maxY = Math.max(maxY, positions[i * 3 + 1]);
  }
  for (let start = 0; start < count;) {
    let end = start + 1;
    while (end < count && uvs[end * 2 + 1] > uvs[(end - 1) * 2 + 1] && Math.abs(uvs[end * 2] - uvs[start * 2]) < 1e-5) end++;
    const unique = end - start - 1;
    if (unique >= 3 && uvs[start * 2 + 1] < 1e-5 && uvs[(end - 1) * 2 + 1] > .999) {
      const center = [0, 0, 0];
      for (let i = start; i < end - 1; i++) for (let axis = 0; axis < 3; axis++) center[axis] += positions[i * 3 + axis] / unique;
      for (let i = start; i < end; i++) {
        const radius = Math.hypot(positions[i * 3] - center[0], positions[i * 3 + 1] - center[1], positions[i * 3 + 2] - center[2]);
        for (let axis = 0; axis < 3; axis++) offsets[i * 3 + axis] = normals[i * 3 + axis] * radius;
        radiusSum += radius; samples++;
      }
    }
    start = end;
  }
  return { offsets, radiusSum, samples, minY, maxY };
}

function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}

function lookAt(eye, target) {
  const [ex, ey, ez] = eye, [tx, ty, tz] = target;
  let zx = ex - tx, zy = ey - ty, zz = ez - tz;
  let length = Math.hypot(zx, zy, zz) || 1;
  zx /= length; zy /= length; zz /= length;
  let xx = zz, xy = 0, xz = -zx;
  length = Math.hypot(xx, xy, xz) || 1;
  xx /= length; xy /= length; xz /= length;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * ex + xy * ey + xz * ez), -(yx * ex + yy * ey + yz * ez), -(zx * ex + zy * ey + zz * ez), 1,
  ]);
}

function clothPoint(u, v) {
  const across = u * 2 - 1;
  const width = CLOTH_WIDTH * .5 * (1 - .07 * v + .018 * Math.sin(Math.PI * v));
  const centerSag = .075 * (1 - across * across) * v;
  const hemCurve = .035 * across * across * v * v;
  const x = across * width + .018 * Math.sin(v * Math.PI) * across;
  const y = CLOTH_HEIGHT * (.5 - v) - centerSag + hemCurve;
  const folds = Math.sin(across * Math.PI * 4 + .22 * v) * (.025 + .085 * v)
    + Math.sin(across * Math.PI * 7 - .55 * v) * .016 * v * v;
  const billow = .045 * Math.cos(across * Math.PI * .5) * Math.sin(Math.PI * v);
  const z = folds + billow + .025 * across * v * v;
  return [x, y, z];
}

function buildCloth(columns = 88, rows = 104) {
  const positions = [], normals = [], uvs = [], indices = [];
  const epsilon = .0005;
  for (let row = 0; row <= rows; row++) for (let column = 0; column <= columns; column++) {
    const u = column / columns, v = row / rows;
    const point = clothPoint(u, v);
    const left = clothPoint(Math.max(0, u - epsilon), v), right = clothPoint(Math.min(1, u + epsilon), v);
    const above = clothPoint(u, Math.max(0, v - epsilon)), below = clothPoint(u, Math.min(1, v + epsilon));
    const du = right.map((value, index) => value - left[index]);
    const dv = below.map((value, index) => value - above[index]);
    let nx = dv[1] * du[2] - dv[2] * du[1];
    let ny = dv[2] * du[0] - dv[0] * du[2];
    let nz = dv[0] * du[1] - dv[1] * du[0];
    const length = Math.hypot(nx, ny, nz) || 1;
    nx /= length; ny /= length; nz /= length;
    positions.push(...point); normals.push(nx, ny, nz); uvs.push(u, v);
  }
  const stride = columns + 1;
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const a = row * stride + column, b = a + 1, c = a + stride, d = c + 1;
    indices.push(a, c, b, b, c, d);
  }
  // Two offset skins plus separately shaded sidewalls make the hem a closed profile.
  // Thickness remains a uniform: changing it never rebuilds or reuploads geometry.
  const frontCount = positions.length / 3, frontIndices = indices.length, offsets = [];
  for (let i = 0; i < frontCount; i++) {
    const at = i * 3;
    offsets.push(normals[at] * CLOTH_HALF_THICKNESS, normals[at + 1] * CLOTH_HALF_THICKNESS, normals[at + 2] * CLOTH_HALF_THICKNESS);
  }
  for (let i = 0; i < frontCount; i++) {
    const at = i * 3;
    positions.push(positions[at], positions[at + 1], positions[at + 2]);
    normals.push(-normals[at], -normals[at + 1], -normals[at + 2]);
    offsets.push(-offsets[at], -offsets[at + 1], -offsets[at + 2]);
    uvs.push(uvs[i * 2], uvs[i * 2 + 1]);
  }
  for (let i = 0; i < frontIndices; i += 3) indices.push(indices[i] + frontCount, indices[i + 2] + frontCount, indices[i + 1] + frontCount);
  const boundary = [];
  for (let row = 0; row < rows; row++) boundary.push(row * stride);
  for (let column = 0; column < columns; column++) boundary.push(rows * stride + column);
  for (let row = rows; row > 0; row--) boundary.push(row * stride + columns);
  for (let column = columns; column > 0; column--) boundary.push(column);
  for (let i = 0; i < boundary.length; i++) {
    const a = boundary[i], b = boundary[(i + 1) % boundary.length], base = positions.length / 3;
    const tangent = [0, 1, 2].map(axis => positions[b * 3 + axis] - positions[a * 3 + axis]);
    const n = [0, 1, 2].map(axis => normals[a * 3 + axis] + normals[b * 3 + axis]);
    const wall = [tangent[1] * n[2] - tangent[2] * n[1], tangent[2] * n[0] - tangent[0] * n[2], tangent[0] * n[1] - tangent[1] * n[0]];
    const length = Math.hypot(...wall) || 1;
    for (const vertex of [a, a + frontCount, b, b + frontCount]) {
      const at = vertex * 3;
      positions.push(positions[at], positions[at + 1], positions[at + 2]);
      offsets.push(offsets[at], offsets[at + 1], offsets[at + 2]);
      normals.push(wall[0] / length, wall[1] / length, wall[2] / length);
      uvs.push(uvs[vertex * 2], uvs[vertex * 2 + 1]);
    }
    indices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
  }
  return { positions, normals, offsets, uvs, indices };
}

function paintStage(ctx, width, height, zoom) {
  const wash = ctx.createLinearGradient(0, 0, 0, height);
  wash.addColorStop(0, '#f6f0e7'); wash.addColorStop(.6, '#eee5d9'); wash.addColorStop(1, '#e2d7c9');
  ctx.fillStyle = wash; ctx.fillRect(0, 0, width, height);
  const light = ctx.createRadialGradient(width * .46, height * .3, 0, width * .5, height * .48, Math.max(width, height) * .78);
  light.addColorStop(0, 'rgba(255,253,247,.55)'); light.addColorStop(.62, 'rgba(255,250,242,.08)'); light.addColorStop(1, 'rgba(255,250,242,0)');
  ctx.fillStyle = light; ctx.fillRect(0, 0, width, height);
  const floor = ctx.createLinearGradient(0, height * .72, 0, height);
  floor.addColorStop(0, 'rgba(84,62,50,0)'); floor.addColorStop(1, 'rgba(84,62,50,.09)');
  ctx.fillStyle = floor; ctx.fillRect(0, height * .72, width, height * .28);
  const lift = Math.max(.5, Math.min(1.6, zoom));
  const cx = width * .5, cy = height * .91, rx = width * .145 * (1 / Math.sqrt(lift)), ry = height * .019;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(Math.max(1, rx), Math.max(1, ry));
  const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  shadow.addColorStop(0, 'rgba(56,40,34,.24)'); shadow.addColorStop(.5, 'rgba(56,40,34,.09)'); shadow.addColorStop(1, 'rgba(56,40,34,0)');
  ctx.fillStyle = shadow; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  const vignette = ctx.createRadialGradient(width * .5, height * .45, Math.min(width, height) * .3, width * .5, height * .5, Math.max(width, height) * .78);
  vignette.addColorStop(0, 'rgba(78,56,48,0)'); vignette.addColorStop(1, 'rgba(78,56,48,.08)');
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, width, height);
}

export function createFabric3D() {
  const canvas = document.createElement('canvas');
  let gl = null;
  try {
    gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true }) ||
      canvas.getContext('experimental-webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  } catch { gl = null; }
  let program = null, uniforms = {}, cloth = null, texture = null, textureSource = null, textureReady = false;
  let yaw = .28, pitch = .075, crochet = null, crochetKey = '', yarnMeshes = [];
  let lastView, lastProjection, lastEye, lastWidth = 1, lastHeight = 1, yarnMode = false;
  let thickness = 1, material = 'cotton';
  let yarnRange = [1.2, 1 / 2.4], yarnRadius = 0;
  let lastResponse = [0, 0, 0], lastRange = yarnRange, lastOffset = 0;
  const motionPreference = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const reducedMotion = () => !!motionPreference?.matches;
  const response = [0, 0, 0], responseSpeed = [0, 0, 0];
  const inputVelocity = [0, 0], coastVelocity = [0, 0], driveVelocity = [0, 0];
  let dragging = false, lastStep = null, lastSample = 0, lastMove = -Infinity, releasedAt = 0;
  const pitchLimits = () => yarnMode ? [-1.4, 1.4] : [-.18, .42];
  const heldVelocityScale = now => now - lastMove >= 120 ? 0 : Math.exp(-Math.max(0, now - lastMove - 28) / 45);
  const moving = () => response.some(value => Math.abs(value) > .0001) || responseSpeed.some(value => Math.abs(value) > .0006)
    || driveVelocity.some(value => Math.abs(value) > .002) || coastVelocity.some(value => Math.abs(value) > .002)
    || dragging && inputVelocity.some(value => Math.abs(value) > .002);

  function clearMotion() {
    for (const values of [response, responseSpeed, inputVelocity, coastVelocity, driveVelocity]) values.fill(0);
  }

  function setAppearance(options = {}) {
    const previousThickness = thickness, previousMaterial = material;
    if (options.thickness !== undefined && Number.isFinite(Number(options.thickness))) thickness = clamp(Number(options.thickness), .4, 2.4);
    if (Object.hasOwn(MATERIALS, options.material)) material = options.material;
    return thickness !== previousThickness || material !== previousMaterial;
  }

  function beginOrbit(now = performance.now()) {
    if (!Number.isFinite(now)) return;
    inputVelocity.fill(0); coastVelocity.fill(0);
    if (reducedMotion()) clearMotion();
    dragging = true; lastSample = now; lastMove = -Infinity; lastStep = now;
  }

  function orbit(dx, dy, now = performance.now()) {
    if (![dx, dy, now].every(Number.isFinite)) return;
    if (!dragging) beginOrbit(now);
    const limits = pitchLimits(), previousPitch = pitch;
    const yawDelta = dx * .0065;
    yaw = (yaw + yawDelta) % (Math.PI * 2);
    pitch = clamp(pitch - dy * (yarnMode ? .0065 : .0035), ...limits);
    const pitchDelta = pitch - previousPitch;
    if (reducedMotion()) { clearMotion(); lastSample = now; return; }
    const elapsed = Math.max(0, now - lastSample);
    if (elapsed > 120) inputVelocity.fill(0);
    const dt = clamp(elapsed / 1000, 1 / 240, .08), blend = 1 - Math.exp(-dt / .035);
    for (const [axis, delta] of [yawDelta, pitchDelta].entries()) {
      inputVelocity[axis] += (clamp(delta / dt, -10, 10) - inputVelocity[axis]) * blend;
    }
    // A blocked pitch drag must not accumulate velocity against the pitch stop.
    if (pitch === limits[0] || pitch === limits[1]) inputVelocity[1] = 0;
    lastSample = now;
    if (Math.abs(yawDelta) + Math.abs(pitchDelta) > 1e-8) lastMove = now;
  }

  function endOrbit(cancelled = false, now = performance.now()) {
    if (!Number.isFinite(now)) return;
    if (cancelled || reducedMotion()) { clearMotion(); dragging = false; lastStep = now; return; }
    if (!dragging) return;
    const retained = heldVelocityScale(now);
    for (let axis = 0; axis < 2; axis++) coastVelocity[axis] = inputVelocity[axis] * retained;
    inputVelocity.fill(0); dragging = false; releasedAt = now;
  }

  function step(now = performance.now()) {
    if (!Number.isFinite(now)) return moving();
    if (reducedMotion()) { clearMotion(); lastStep = now; return false; }
    if (lastStep === null) { lastStep = now; return moving(); }
    const elapsed = (now - lastStep) / 1000;
    if (elapsed <= 0) return moving();
    lastStep = now;
    // A suspended tab should resume at rest, not integrate an old fling in one jump.
    if (elapsed > .25) { clearMotion(); return false; }
    const dt = Math.min(.064, elapsed), steps = Math.ceil(dt * 120), h = dt / steps, start = now - dt * 1000;
    if (!dragging && elapsed > dt) for (let axis = 0; axis < 2; axis++) coastVelocity[axis] *= Math.exp(-3.8 * (elapsed - dt));
    const properties = MATERIALS[material], mass = properties.mass * thickness;
    const rigidity = .55 + .45 * thickness ** 3;
    const stiffness = properties.stiffness * rigidity;
    const damping = properties.damping * Math.sqrt(thickness * rigidity);
    const limits = pitchLimits();
    for (let substep = 0; substep < steps; substep++) {
      const time = start + (substep + 1) * h * 1000;
      const omega = [0, 0];
      if (dragging) {
        const retained = heldVelocityScale(time);
        for (let axis = 0; axis < 2; axis++) omega[axis] = inputVelocity[axis] * retained;
      } else {
        const coastDt = clamp((time - Math.max(time - h * 1000, releasedAt)) / 1000, 0, h);
        const decay = Math.exp(-3.8 * coastDt), travel = (1 - decay) / 3.8;
        yaw = (yaw + coastVelocity[0] * travel) % (Math.PI * 2);
        const nextPitch = pitch + coastVelocity[1] * travel;
        pitch = clamp(nextPitch, ...limits);
        if (pitch !== nextPitch) coastVelocity[1] = 0;
        for (let axis = 0; axis < 2; axis++) {
          coastVelocity[axis] *= decay;
          if (Math.abs(coastVelocity[axis]) < .002) coastVelocity[axis] = 0;
          omega[axis] = coastVelocity[axis];
        }
      }
      const acceleration = [0, 0], follow = 1 - Math.exp(-h / .025);
      for (let axis = 0; axis < 2; axis++) {
        const previous = driveVelocity[axis];
        driveVelocity[axis] += (omega[axis] - previous) * follow;
        acceleration[axis] = clamp((driveVelocity[axis] - previous) / h, -60, 60);
      }
      const [wy, wp] = driveVelocity, [ay, ap] = acceleration;
      // Three phenomenological mass-spring DOFs: lateral bend, depth bend, torsion.
      // Angular acceleration gives the initial lag; speed sustains drag/centrifugal bow.
      const force = [-1.6 * wy - .1 * ay, -1.45 * wp - .11 * ap + .08 * (wy * wy + wp * wp), -1.5 * wy - .13 * ay];
      for (let axis = 0; axis < 3; axis++) {
        const k = stiffness * [1, .85, 1.35][axis], limit = [.24, .28, .28][axis];
        responseSpeed[axis] += (mass * force[axis] - k * response[axis] - damping * responseSpeed[axis]) / mass * h;
        response[axis] += responseSpeed[axis] * h;
        if (Math.abs(response[axis]) > limit) {
          response[axis] = clamp(response[axis], -limit, limit);
          if (response[axis] * responseSpeed[axis] > 0) responseSpeed[axis] = 0;
        }
      }
    }
    if (dragging && heldVelocityScale(now) === 0) inputVelocity.fill(0);
    if (!moving()) { clearMotion(); return false; }
    return true;
  }

  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || 'shader');
    return shader;
  };
  if (gl) {
    try {
      program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'link');
      uniforms = {};
      for (const name of ['uProjection', 'uView', 'uTexture', 'uUseTexture', 'uYarn', 'uUvScale', 'uColor', 'uCamera', 'uKeyDir', 'uKeyColor', 'uFillDir', 'uFillColor', 'uOffsetScale', 'uResponse', 'uHeightRange', 'uMaterial']) {
        uniforms[name] = gl.getUniformLocation(program, name);
      }
      for (const name of ['aPosition', 'aNormal', 'aOffset', 'aUv', 'aColor']) uniforms[name] = gl.getAttribLocation(program, name);
      texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
      gl.generateMipmap(gl.TEXTURE_2D);
    } catch { gl = null; program = null; }
  }

  const disposeMesh = mesh => {
    for (const field of ['position', 'normal', 'offset', 'uv', 'color', 'index']) if (mesh[field]) gl.deleteBuffer(mesh[field]);
  };
  const uploadMesh = ({ positions, normals, offsets, uvs, colors, indices }) => {
    if (positions.length / 3 > 65535) throw new Error('mesh too large');
    const mesh = { count: indices.length };
    try {
      for (const [field, data] of [['position', positions], ['normal', normals], ['offset', offsets], ['uv', uvs], ['color', colors], ['index', indices]]) {
        if (!data) continue;
        const buffer = gl.createBuffer();
        if (!buffer) throw new Error('mesh buffer');
        mesh[field] = buffer;
        const target = field === 'index' ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER;
        gl.bindBuffer(target, buffer);
        gl.bufferData(target, field === 'index' ? new Uint16Array(data) : new Float32Array(data), gl.STATIC_DRAW);
      }
      return mesh;
    } catch (error) { disposeMesh(mesh); throw error; }
  };
  if (gl) {
    try { cloth = uploadMesh(buildCloth()); }
    catch { gl = null; program = null; }
  }

  function uploadTexture(source) {
    if (!gl || !texture || !source || textureSource === source) return;
    textureSource = source;
    try {
      const size = 512, pot = document.createElement('canvas');
      pot.width = pot.height = size;
      const c = pot.getContext('2d');
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(source, 0, 0, size, size);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pot);
      gl.generateMipmap(gl.TEXTURE_2D);
      textureReady = true;
    } catch { textureReady = false; textureSource = null; }
  }

  function uploadCrochet() {
    // Crochet 3D yarn rendering is excluded in the plaid-only Wiki integration.
  }

  function drawMesh(mesh) {
    for (const [attribute, field, size] of [['aPosition', 'position', 3], ['aNormal', 'normal', 3], ['aOffset', 'offset', 3], ['aUv', 'uv', 2]]) {
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh[field]);
      gl.enableVertexAttribArray(uniforms[attribute]); gl.vertexAttribPointer(uniforms[attribute], size, gl.FLOAT, false, 0, 0);
    }
    if (mesh.color) {
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.color);
      gl.enableVertexAttribArray(uniforms.aColor); gl.vertexAttribPointer(uniforms.aColor, 3, gl.FLOAT, false, 0, 0);
    } else {
      gl.disableVertexAttribArray(uniforms.aColor); gl.vertexAttrib3f(uniforms.aColor, 1, 1, 1);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.index);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  }

  function draw(ctx, { source, project, zoom = 1, scale = 1 }) {
    if (!gl || !program || !cloth) return false;
    yarnMode = !!project;
    const width = Math.max(1, ctx.canvas.width), height = Math.max(1, ctx.canvas.height);
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    try {
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
      gl.useProgram(program);
      if (project) uploadCrochet(project);
      const fit = Math.max(1, height / width) * (yarnMode ? 1.12 : 1);
      const distance = 5.65 * fit / Math.sqrt(Math.max(.3, Math.min(8, zoom)) * scale);
      const cosPitch = Math.cos(pitch), targetY = .015;
      const eye = [Math.sin(yaw) * cosPitch * distance, targetY + Math.sin(pitch) * distance, Math.cos(yaw) * cosPitch * distance];
      lastProjection = perspective(.52, width / height, .1, 40); lastView = lookAt(eye, [0, targetY, 0]);
      lastEye = eye; lastWidth = width; lastHeight = height;
      gl.uniformMatrix4fv(uniforms.uProjection, false, lastProjection);
      gl.uniformMatrix4fv(uniforms.uView, false, lastView);
      gl.uniform3fv(uniforms.uCamera, eye);
      gl.uniform3fv(uniforms.uKeyDir, new Float32Array([-.44, .58, .69]));
      gl.uniform3fv(uniforms.uKeyColor, new Float32Array([1, .95, .87]));
      gl.uniform3fv(uniforms.uFillDir, new Float32Array([.72, .18, .6]));
      gl.uniform3fv(uniforms.uFillColor, new Float32Array([.34, .4, .48]));
      gl.uniform1f(uniforms.uYarn, yarnMode ? 1 : 0);
      gl.uniform3fv(uniforms.uMaterial, MATERIALS[material].surface);
      lastResponse = response.map(value => reducedMotion() ? 0 : value * (yarnMode ? .22 : 1));
      lastRange = yarnMode ? yarnRange : CLOTH_RANGE;
      lastOffset = yarnMode ? yarnRadius * yarnOffsetScale(thickness) : 0;
      gl.uniform3fv(uniforms.uResponse, lastResponse);
      gl.uniform2f(uniforms.uHeightRange, ...lastRange);
      gl.uniform1f(uniforms.uOffsetScale, yarnMode ? yarnOffsetScale(thickness) : thickness);
      gl.activeTexture(gl.TEXTURE0); gl.uniform1i(uniforms.uTexture, 0);
      if (yarnMode) {
        gl.uniform1f(uniforms.uUseTexture, 0);
        gl.uniform2f(uniforms.uUvScale, 1, 1);
        for (const mesh of yarnMeshes) drawMesh(mesh);
      } else {
        const yarnPixels = Number(source.dataset?.yarnPixels) || 1;
        const warpThreads = Number(source.dataset?.warpThreads) || Math.max(1, source.width / yarnPixels);
        const weftThreads = Number(source.dataset?.weftThreads) || Math.max(1, source.height / yarnPixels);
        const repeatX = Math.max(1, 112 / warpThreads, weftThreads / warpThreads * CLOTH_WIDTH / CLOTH_HEIGHT);
        const repeatY = repeatX * CLOTH_HEIGHT / CLOTH_WIDTH * warpThreads / weftThreads;
        gl.uniform2f(uniforms.uUvScale, repeatX, repeatY);
        uploadTexture(source); gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1f(uniforms.uUseTexture, textureReady ? 1 : 0);
        gl.uniform3f(uniforms.uColor, .78, .72, .65);
        drawMesh(cloth);
      }
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      paintStage(ctx, width, height, zoom);
      ctx.drawImage(canvas, 0, 0, width, height);
      ctx.restore();
      return true;
    } catch { return false; }
  }

  function projectedTargets(dpr = 1) {
    if (!yarnMode || !crochet || !lastView) return [];
    dpr = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
    const transform = (m, p) => [0, 1, 2, 3].map(row => m[row] * p[0] + m[row + 4] * p[1] + m[row + 8] * p[2] + m[row + 12] * p[3]);
    return crochet.targets.flatMap(target => {
      // Targets describe stitches, not individual tube rings: use the cached mean
      // radius for their small thickness correction and the exact vertex deformation.
      const deformed = deformPoint(target.position, target.normal, lastResponse, lastRange, lastOffset);
      const toward = lastEye.map((v, i) => v - deformed.position[i]);
      const facing = deformed.normal.reduce((sum, v, i) => sum + v * toward[i], 0);
      if (['ball', 'limb', 'cone'].includes(crochet.kind) && facing < 0) return [];
      const viewPoint = transform(lastView, [...deformed.position, 1]);
      const clip = transform(lastProjection, viewPoint);
      if (clip[3] <= 0) return [];
      return [{ row: target.row, index: target.index, cx: (clip[0] / clip[3] + 1) * lastWidth / (2 * dpr), cy: (1 - clip[1] / clip[3]) * lastHeight / (2 * dpr), depth: -viewPoint[2], reach: Math.max(7, lastHeight / dpr / Math.sqrt(crochet.stitchCount) * .28) }];
    });
  }

  return {
    draw, projectedTargets, setAppearance, beginOrbit, orbit, endOrbit, step,
    reset(crochetView = false) {
      yaw = .28; pitch = crochetView ? .24 : .075; yarnMode = !!crochetView;
      dragging = false; clearMotion(); lastStep = null; lastMove = -Infinity;
    },
    get available() { return !!gl; },
  };
}
