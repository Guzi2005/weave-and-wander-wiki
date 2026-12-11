import { computeAigalaLayout } from './model.js';

const STEP = 1 / 120;
const MAX_SUBSTEPS = 8;
const ITERATIONS = 10;
const MAX_SPEED = 12;
const MAX_CORD_TWIST = Math.PI * 8;
const EPS = 1e-8;
const CORD_SEG_LEN = 0.008;
// A thick braided cord reads heavier than real cotton so its lag shows at pendant scale.
const CORD_LINEAR_MASS = 0.12;
const DIAMOND_MASS = 0.06;
const ATTACH_MASS_SHARE = 0.15;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

// Quaternion helpers [x, y, z, w]
function quatMul(a, b) {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}

function quatAxisAngle(ax, ay, az, angle) {
  const half = angle * 0.5;
  const s = Math.sin(half);
  return [ax * s, ay * s, az * s, Math.cos(half)];
}

function rotateVec(q, v) {
  const [qx, qy, qz, qw] = q;
  const [vx, vy, vz] = v;
  const tx = 2 * (qy * vz - qz * vy);
  const ty = 2 * (qz * vx - qx * vz);
  const tz = 2 * (qx * vy - qy * vx);
  return [
    vx + qw * tx + (qy * tz - qz * ty),
    vy + qw * ty + (qz * tx - qx * tz),
    vz + qw * tz + (qx * ty - qy * tx),
  ];
}

function quatFromSwingAndYaw(tiltX, tiltZ, yaw) {
  const qx = quatAxisAngle(1, 0, 0, tiltX);
  const qz = quatAxisAngle(0, 0, 1, tiltZ);
  const qSwing = quatMul(qz, qx);
  const qYaw = quatAxisAngle(0, 1, 0, yaw);
  return quatMul(qSwing, qYaw);
}

export function createAigalaPhysics(rawDesign, options = {}) {
  let layout = computeAigalaLayout(rawDesign);
  let params = { ...layout.design.physics };

  const state = {
    elapsed: 0,
    anchorYaw: 0,
    anchorOmega: 0,
    diamondYaw: 0,
    diamondOmega: 0,
    tiltX: 0,
    tiltZ: 0,
    tiltVelX: 0,
    tiltVelZ: 0,
    diamondPos: [0, layout.eyeCenterY, 0],
    diamondQuat: [0, 0, 0, 1],
    cordAttachWorld: [0, layout.eyeTopAttachY, 0],
    cord: null,
    twistLag: 0,
    tails: [],
    accumulator: 0,
  };

  // Suspension chain: pinned ring, cord particles, diamond apex and diamond centre of mass.
  function buildCord() {
    const segs = clamp(Math.round(layout.cordLenM / CORD_SEG_LEN), 3, 16);
    const segLen = layout.cordLenM / segs;
    const count = segs + 2;
    const pos = new Float64Array(count * 3);
    const prev = new Float64Array(count * 3);
    const restLen = new Float64Array(count - 1);
    const invMass = new Float64Array(count);
    for (let i = 0; i < count; i++) {
      const b = i * 3;
      pos[b + 1] = i <= segs ? -i * segLen : layout.eyeCenterY;
      prev[b + 1] = pos[b + 1];
      restLen[i] = i < segs ? segLen : Math.abs(layout.eyeCenterY - layout.eyeTopAttachY);
      if (i === 0) continue;
      invMass[i] = i < segs ? 1 / (CORD_LINEAR_MASS * segLen)
        : i === segs ? 1 / (DIAMOND_MASS * ATTACH_MASS_SHARE)
        : 1 / (DIAMOND_MASS * (1 - ATTACH_MASS_SHARE));
    }
    state.cord = { segs, count, pos, prev, restLen, invMass };
  }

  function buildChains(preserveYaw = false) {
    if (!preserveYaw) {
      state.elapsed = 0;
      state.anchorYaw = 0;
      state.anchorOmega = 0;
      state.diamondYaw = 0;
      state.diamondOmega = 0;
      state.tiltX = 0;
      state.tiltZ = 0;
      state.tiltVelX = 0;
      state.tiltVelZ = 0;
      state.twistLag = 0;
      state.accumulator = 0;
    }
    buildCord();
    state.tiltX = 0;
    state.tiltZ = 0;
    state.tiltVelX = 0;
    state.tiltVelZ = 0;
    state.diamondQuat = quatFromSwingAndYaw(0, 0, state.diamondYaw);
    state.diamondPos = [0, layout.eyeCenterY, 0];
    state.cordAttachWorld = [0, layout.eyeTopAttachY, 0];

    state.tails = layout.branches.map(branch => {
      const count = branch.particles.length;
      const pos = new Float64Array(count * 3);
      const prev = new Float64Array(count * 3);
      const restLen = new Float64Array(Math.max(0, count - 1));
      const invMass = new Float64Array(count);
      const radii = new Float64Array(count);

      const anchorW = rotateVec(state.diamondQuat, branch.anchorLocal);
      const ax = state.diamondPos[0] + anchorW[0];
      const ay = state.diamondPos[1] + anchorW[1];
      const az = state.diamondPos[2] + anchorW[2];

      for (let i = 0; i < count; i++) {
        const pt = branch.particles[i];
        const off = rotateVec(state.diamondQuat, pt.localPos);
        const b = i * 3;
        pos[b] = ax + off[0];
        pos[b + 1] = ay + off[1];
        pos[b + 2] = az + off[2];
        prev[b] = pos[b];
        prev[b + 1] = pos[b + 1];
        prev[b + 2] = pos[b + 2];
        invMass[i] = i === 0 ? 0 : 1 / Math.max(0.002, pt.mass);
        radii[i] = pt.radius;
      }
      for (let i = 0; i < count - 1; i++) {
        const a = i * 3, b = (i + 1) * 3;
        restLen[i] = Math.hypot(pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]);
      }

      const forkLocal = count > 1 ? [...branch.particles[1].localPos] : [0, 0, 0];
      return {
        branchIndex: branch.index,
        count,
        pos,
        prev,
        restLen,
        invMass,
        radii,
        anchorLocal: branch.anchorLocal,
        forkLocal,
        chainTwist: state.diamondYaw,
        chainTwistVel: 0,
        tasselFlare: 0,
        tasselFlareVel: 0,
      };
    });
  }

  buildChains(false);

  function setDesign(nextDesign) {
    layout = computeAigalaLayout(nextDesign);
    params = { ...layout.design.physics };
    buildChains(true);
  }

  function setParams(patch = {}) {
    if (Number.isFinite(Number(patch.gravity))) params.gravity = clamp(Number(patch.gravity), 0.3, 2.2);
    if (Number.isFinite(Number(patch.damping))) params.damping = clamp(Number(patch.damping), 0.02, 0.35);
    if (Number.isFinite(Number(patch.cordStiffness))) params.cordStiffness = clamp(Number(patch.cordStiffness), 0.3, 2.5);
    if (typeof patch.chainCollision === 'boolean') params.chainCollision = patch.chainCollision;
  }

  function reset() {
    buildChains(false);
  }

  function impulse({ torque = 0, swingX = 0, swingZ = 0, twist = 0 } = {}) {
    state.diamondOmega = clamp(state.diamondOmega + torque, -24, 24);
    if (Number.isFinite(Number(twist)) && twist !== 0) {
      state.diamondYaw = clamp(
        state.diamondYaw + Number(twist),
        state.anchorYaw - MAX_CORD_TWIST,
        state.anchorYaw + MAX_CORD_TWIST,
      );
      state.twistLag = state.diamondYaw - state.anchorYaw;
    }
    const reach = Math.max(0.06, Math.abs(layout.eyeCenterY));
    const vx = swingZ * reach;
    const vz = -swingX * reach;
    const cord = state.cord;
    for (let i = 1; i < cord.count; i++) {
      // The struck pendant drags the lower cord along while the ring end stays put.
      const share = i < cord.count - 1 ? 0.5 * i / cord.segs : 1;
      const b = i * 3;
      cord.prev[b] -= vx * share * STEP;
      cord.prev[b + 2] -= vz * share * STEP;
    }
    for (const tail of state.tails) {
      for (let i = 1; i < tail.count; i++) {
        const b = i * 3;
        const frac = i / Math.max(1, tail.count - 1);
        tail.prev[b] -= swingZ * 0.0012 * frac;
        tail.prev[b + 2] += swingX * 0.0012 * frac;
      }
    }
  }

  function solveBranchDistances(tail, reverse) {
    const p = tail.pos;
    const n = tail.count - 1;
    for (let s = 0; s < n; s++) {
      const i = reverse ? n - 1 - s : s;
      const j = i + 1;
      const bi = i * 3, bj = j * 3;
      const dx = p[bj] - p[bi], dy = p[bj + 1] - p[bi + 1], dz = p[bj + 2] - p[bi + 2];
      const dist = Math.hypot(dx, dy, dz);
      if (dist < EPS) continue;
      const diff = (dist - tail.restLen[i]) / dist;
      const w0 = tail.invMass[i], w1 = tail.invMass[j];
      const wSum = w0 + w1;
      if (wSum <= EPS) continue;
      const c0 = w0 / wSum, c1 = w1 / wSum;
      p[bi] += dx * diff * c0;
      p[bi + 1] += dy * diff * c0;
      p[bi + 2] += dz * diff * c0;
      p[bj] -= dx * diff * c1;
      p[bj + 1] -= dy * diff * c1;
      p[bj + 2] -= dz * diff * c1;
    }
  }

  function limitBranchStrain(tail) {
    const p = tail.pos;
    for (let i = 0; i < tail.count - 1; i++) {
      const a = i * 3, b = (i + 1) * 3;
      const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
      const dist = Math.hypot(dx, dy, dz);
      const rest = tail.restLen[i];
      if (dist <= rest * 1.005 || dist < EPS) continue;
      const scale = (rest * 1.005) / dist;
      p[b] = p[a] + dx * scale;
      p[b + 1] = p[a + 1] + dy * scale;
      p[b + 2] = p[a + 2] + dz * scale;
    }
  }

  function resolveCrossBranchCollisions() {
    if (!params.chainCollision || state.tails.length < 2) return;
    for (let a = 0; a < state.tails.length; a++) {
      const ta = state.tails[a];
      for (let b = a + 1; b < state.tails.length; b++) {
        const tb = state.tails[b];
        for (let i = 1; i < ta.count; i++) {
          const ia = i * 3;
          const ra = ta.radii[i];
          for (let j = 1; j < tb.count; j++) {
            const jb = j * 3;
            const minDist = ra + tb.radii[j];
            const dx = tb.pos[jb] - ta.pos[ia];
            const dy = tb.pos[jb + 1] - ta.pos[ia + 1];
            const dz = tb.pos[jb + 2] - ta.pos[ia + 2];
            const distSq = dx * dx + dy * dy + dz * dz;
            if (distSq >= minDist * minDist) continue;
            const dist = Math.sqrt(distSq);
            let nx, ny, nz;
            if (dist < EPS) {
              nx = 1; ny = 0; nz = 0;
            } else {
              nx = dx / dist; ny = dy / dist; nz = dz / dist;
            }
            const push = (minDist - dist) * 0.5;
            ta.pos[ia] -= nx * push;
            ta.pos[ia + 1] -= ny * push;
            ta.pos[ia + 2] -= nz * push;
            tb.pos[jb] += nx * push;
            tb.pos[jb + 1] += ny * push;
            tb.pos[jb + 2] += nz * push;
          }
        }
      }
    }
  }

  function resolveDiamondClearance(tail) {
    // A side strand hangs from its own moving corner. A shared bottom
    // plane would force its first links to stretch through the entire eye.
    const clearY = tail.pos[1];
    for (let i = 1; i < tail.count; i++) {
      const b = i * 3;
      if (tail.pos[b + 1] > clearY) {
        tail.pos[b + 1] = clearY;
      }
    }
  }

  function substep(h, drive) {
    state.elapsed += h;

    // 0. Anchor rotational velocity
    let targetOmega = 0;
    if (drive.mode === 'spin') {
      targetOmega = clamp(drive.angularVelocity, -18, 18);
      state.anchorOmega += (targetOmega - state.anchorOmega) * (1 - Math.exp(-h * 14));
      state.anchorYaw += state.anchorOmega * h;
    } else if (drive.mode === 'oscillate') {
      const amp = Math.abs(drive.angularVelocity) > 0.2 ? clamp(Math.abs(drive.angularVelocity), 0.5, 14) : 4.2;
      targetOmega = Math.cos(state.elapsed * 2.1) * amp;
      state.anchorOmega += (targetOmega - state.anchorOmega) * (1 - Math.exp(-h * 12));
      state.anchorYaw += state.anchorOmega * h;
    } else if (drive.mode === 'breeze') {
      const gust = Math.sin(state.elapsed * 1.15) * 0.7 + Math.sin(state.elapsed * 2.65) * 0.35;
      state.anchorOmega += (gust - state.anchorOmega) * (1 - Math.exp(-h * 5));
      state.anchorYaw += state.anchorOmega * h;
    } else {
      // manual: decay residual anchor omega gently
      state.anchorOmega *= Math.exp(-h * 4.5);
      state.anchorYaw += state.anchorOmega * h;
    }

    // 1. Main diamond torsion lag & compound pendulum
    const cordFactor = 0.095 / Math.max(0.04, layout.cordLenM);
    const kTorsion = 44 * params.cordStiffness * Math.min(1.8, Math.max(0.45, cordFactor));
    const cTorsion = 2.6 + params.damping * 14;
    const airDrag = 0.42 + params.damping * 4.8;

    const rawCordTwist = state.diamondYaw - state.anchorYaw;
    const absTwist = Math.abs(rawCordTwist);
    const kEff = kTorsion * (1 + 0.14 * Math.min(6, absTwist));
    const twistErr = -rawCordTwist;
    const quadDrag = state.diamondOmega * Math.abs(state.diamondOmega) * 0.14;
    const dAlpha = kEff * twistErr - cTorsion * (state.diamondOmega - state.anchorOmega) - airDrag * state.diamondOmega - quadDrag;
    state.diamondOmega = clamp(state.diamondOmega + dAlpha * h, -24, 24);
    state.diamondYaw += state.diamondOmega * h;
    const minYaw = state.anchorYaw - MAX_CORD_TWIST;
    const maxYaw = state.anchorYaw + MAX_CORD_TWIST;
    if (state.diamondYaw < minYaw) {
      state.diamondYaw = minYaw;
      if (state.diamondOmega < 0) state.diamondOmega = 0;
    } else if (state.diamondYaw > maxYaw) {
      state.diamondYaw = maxYaw;
      if (state.diamondOmega > 0) state.diamondOmega = 0;
    }
    state.twistLag = state.diamondYaw - state.anchorYaw;

    const armLen = Math.max(0.06, Math.abs(layout.eyeCenterY));
    const kPend = (9.81 * params.gravity) / armLen;
    const cPend = 1.6 + params.damping * 10;
    const breezeForceX = drive.mode === 'breeze' ? Math.sin(state.elapsed * 1.9 + 0.7) * 0.65 : 0;
    const breezeForceZ = drive.mode === 'breeze' ? Math.cos(state.elapsed * 1.45) * 0.85 : 0;

    // Slight precession coupling from spin angular acceleration
    const spinCouple = clamp(-dAlpha * 0.014, -1.8, 1.8);
    state.tiltVelX += (-kPend * state.tiltX - cPend * state.tiltVelX + breezeForceX) * h;
    state.tiltVelZ += (-kPend * state.tiltZ - cPend * state.tiltVelZ + breezeForceZ + spinCouple) * h;
    state.tiltX = clamp(state.tiltX + state.tiltVelX * h, -0.62, 0.62);
    state.tiltZ = clamp(state.tiltZ + state.tiltVelZ * h, -0.62, 0.62);

    const qSwing = quatMul(quatAxisAngle(0, 0, 1, state.tiltZ), quatAxisAngle(1, 0, 0, state.tiltX));
    state.diamondPos = rotateVec(qSwing, [0, layout.eyeCenterY, 0]);
    state.cordAttachWorld = rotateVec(qSwing, [0, layout.eyeTopAttachY, 0]);
    state.diamondQuat = quatFromSwingAndYaw(state.tiltX, state.tiltZ, state.diamondYaw);

    // 2. Branch Verlet particle chains
    const dampFactor = Math.exp(-(1.2 + params.damping * 14) * h);
    const gravStep = -9.81 * params.gravity * h * h;
    const maxDisp = MAX_SPEED * h;
    const breezeStepX = drive.mode === 'breeze' ? Math.cos(state.elapsed * 2.1) * 0.65 * h * h : 0;
    const breezeStepZ = drive.mode === 'breeze' ? Math.sin(state.elapsed * 1.7 + 1.1) * 0.65 * h * h : 0;

    for (const tail of state.tails) {
      const anchorOffset = rotateVec(state.diamondQuat, tail.anchorLocal);
      const ax = state.diamondPos[0] + anchorOffset[0];
      const ay = state.diamondPos[1] + anchorOffset[1];
      const az = state.diamondPos[2] + anchorOffset[2];
      tail.pos[0] = ax; tail.pos[1] = ay; tail.pos[2] = az;
      tail.prev[0] = ax; tail.prev[1] = ay; tail.prev[2] = az;

      for (let i = 1; i < tail.count; i++) {
        const b = i * 3;
        const px = tail.pos[b], py = tail.pos[b + 1], pz = tail.pos[b + 2];
        let vx = (px - tail.prev[b]) * dampFactor;
        let vy = (py - tail.prev[b + 1]) * dampFactor;
        let vz = (pz - tail.prev[b + 2]) * dampFactor;

        // Subtle air-drag tangential lag around diamond center when spinning
        const rx = px - state.diamondPos[0];
        const rz = pz - state.diamondPos[2];
        const tanX = state.diamondOmega * rz;
        const tanZ = -state.diamondOmega * rx;
        const dragCouple = -0.05 * h;

        let forkX = 0, forkZ = 0;
        if (i === 1 && (tail.forkLocal[0] !== 0 || tail.forkLocal[2] !== 0)) {
          const targetOff = rotateVec(state.diamondQuat, tail.forkLocal);
          const kFork = 65 * params.cordStiffness;
          forkX = (ax + targetOff[0] - px) * kFork * h * h;
          forkZ = (az + targetOff[2] - pz) * kFork * h * h;
        }

        let dx = vx + breezeStepX + tanX * dragCouple + forkX;
        let dy = vy + gravStep;
        let dz = vz + breezeStepZ + tanZ * dragCouple + forkZ;
        const disp = Math.hypot(dx, dy, dz);
        if (disp > maxDisp) {
          const s = maxDisp / disp;
          dx *= s; dy *= s; dz *= s;
        }
        tail.prev[b] = px; tail.prev[b + 1] = py; tail.prev[b + 2] = pz;
        tail.pos[b] = px + dx;
        tail.pos[b + 1] = py + dy;
        tail.pos[b + 2] = pz + dz;
      }
    }

    for (let it = 0; it < ITERATIONS; it++) {
      const rev = it % 2 === 1;
      for (const tail of state.tails) solveBranchDistances(tail, rev);
      resolveCrossBranchCollisions();
      for (const tail of state.tails) resolveDiamondClearance(tail);
    }
    for (const tail of state.tails) {
      limitBranchStrain(tail);
      resolveDiamondClearance(tail);

      // Branch twist & tassel centrifugal flare (unwrapped so chains unwind in sync)
      const twistErrChain = clamp(state.diamondYaw - tail.chainTwist, -Math.PI * 4, Math.PI * 4);
      const tAccel = 28 * params.cordStiffness * twistErrChain - (3.5 + params.damping * 10) * (tail.chainTwistVel - state.diamondOmega) - 1.4 * tail.chainTwistVel;
      tail.chainTwistVel = clamp(tail.chainTwistVel + tAccel * h, -26, 26);
      tail.chainTwist += tail.chainTwistVel * h;

      let tipSpeed = 0;
      if (tail.count >= 2) {
        const last = (tail.count - 1) * 3;
        tipSpeed = Math.hypot(tail.pos[last] - tail.prev[last], tail.pos[last + 2] - tail.prev[last + 2]) / Math.max(h, EPS);
      }
      const effectiveTipSpeed = Math.max(0, tipSpeed - 0.02);
      const targetFlare = clamp(
        (state.diamondOmega * state.diamondOmega) * 0.014 + effectiveTipSpeed * 0.28,
        0,
        0.92,
      );
      tail.tasselFlareVel += (34 * (targetFlare - tail.tasselFlare) - 7.5 * tail.tasselFlareVel) * h;
      tail.tasselFlare = clamp(tail.tasselFlare + tail.tasselFlareVel * h, 0, 0.95);
    }
  }

  function step(dt, input = {}) {
    const seconds = clamp(Number(dt) || 0, 0, STEP * MAX_SUBSTEPS);
    const mode = ['manual', 'spin', 'oscillate', 'breeze'].includes(input.mode) ? input.mode : 'manual';
    const angularVelocity = Number.isFinite(Number(input.angularVelocity)) ? Number(input.angularVelocity) : 0;

    if (mode === 'manual' && Number.isFinite(Number(input.deltaYaw)) && input.deltaYaw !== 0) {
      const dy = clamp(Number(input.deltaYaw), -0.8, 0.8);
      state.anchorYaw += dy;
      if (seconds > 1e-4) {
        const instOmega = clamp(dy / seconds, -18, 18);
        state.anchorOmega = state.anchorOmega * 0.35 + instOmega * 0.65;
      }
    }

    if (seconds <= 0) return snapshot();

    state.accumulator += seconds;
    let steps = 0;
    while (state.accumulator >= STEP - 1e-9 && steps < MAX_SUBSTEPS) {
      substep(STEP, { mode, angularVelocity });
      state.accumulator -= STEP;
      steps++;
    }
    if (steps === MAX_SUBSTEPS || state.accumulator < 0) state.accumulator = 0;
    return snapshot();
  }

  function snapshot() {
    let maxSpeed = Math.abs(state.anchorOmega) + Math.abs(state.diamondOmega) + Math.abs(state.tiltVelX) + Math.abs(state.tiltVelZ);
    const tailsOut = state.tails.map(tail => {
      const worldPoints = [];
      for (let i = 0; i < tail.count; i++) {
        const b = i * 3;
        worldPoints.push([tail.pos[b], tail.pos[b + 1], tail.pos[b + 2]]);
      }
      maxSpeed += Math.abs(tail.chainTwistVel) + Math.abs(tail.tasselFlareVel);
      return {
        branchIndex: tail.branchIndex,
        worldPoints,
        twist: tail.chainTwist,
        tasselFlare: tail.tasselFlare,
      };
    });
    const moving = maxSpeed > 0.004
      || Math.abs(state.twistLag) > 0.004
      || Math.abs(state.tiltX) > 0.002
      || Math.abs(state.tiltZ) > 0.002;
    return {
      anchorYaw: state.anchorYaw,
      diamondYaw: state.diamondYaw,
      omega: state.anchorOmega,
      diamondOmega: state.diamondOmega,
      twistLag: state.twistLag,
      cordTwist: state.twistLag,
      cordTurns: state.twistLag / (Math.PI * 2),
      tiltX: state.tiltX,
      tiltZ: state.tiltZ,
      cordAttachWorld: [...state.cordAttachWorld],
      diamondPos: [...state.diamondPos],
      diamondQuat: [...state.diamondQuat],
      tails: tailsOut,
      moving,
    };
  }

  void options;
  return {
    step,
    impulse,
    setDesign,
    setParams,
    reset,
    snapshot,
  };
}
