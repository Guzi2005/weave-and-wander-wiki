import { screenPoint } from '../../palm/tracking.js';

const finite = (p, axes) => axes.every(k => Number.isFinite(p?.[k]));
const visiblePt = (p, w) => finite(p, ['x', 'y']) && (p.visibility ?? 1) > 0.35 && (!w || finite(w, ['x', 'y', 'z']));
const NOMINAL_PALM_M = 0.086;
const NOMINAL_SHOULDER_M = 0.37;

function dist3(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function fitPalmScalePxPerM(uv, world, vw, vh, width, height, mirror) {
  let pixels = 0;
  let metres = 0;
  for (const [i, j] of [[5, 17], [0, 9], [0, 5], [0, 17], [9, 13]]) {
    if (!finite(uv?.[i], ['x', 'y']) || !finite(uv?.[j], ['x', 'y'])) continue;
    if (!finite(world?.[i], ['x', 'y', 'z']) || !finite(world?.[j], ['x', 'y', 'z'])) continue;
    const m = dist3(world[i], world[j]);
    if (m < 0.02) continue;
    const a = screenPoint(uv[i], vw, vh, width, height, mirror);
    const b = screenPoint(uv[j], vw, vh, width, height, mirror);
    const px = Math.hypot(a.x - b.x, a.y - b.y);
    metres += m * m;
    pixels += m * px;
  }
  if (metres > 1e-6) return pixels / metres;
  const p5 = screenPoint(uv[5], vw, vh, width, height, mirror);
  const p17 = screenPoint(uv[17], vw, vh, width, height, mirror);
  const p0 = screenPoint(uv[0], vw, vh, width, height, mirror);
  const p9 = screenPoint(uv[9], vw, vh, width, height, mirror);
  const pxSpan = Math.max(Math.hypot(p5.x - p17.x, p5.y - p17.y), Math.hypot(p0.x - p9.x, p0.y - p9.y) * 0.88);
  return pxSpan > 4 ? pxSpan / NOMINAL_PALM_M : 0;
}

/**
 * Track necklace anchor, collarbone lanyard anchors, true 1:1 scale (pxPerMeter),
 * shoulder roll, and 3D torso yaw directly from PoseLandmarker in mirror-aware viewport coordinates.
 */
export function trackNecklacePose(uv, world, vw, vh, width, height, mirror = false) {
  if (![vw, vh, width, height].every(n => n > 0)) return null;
  if (!visiblePt(uv?.[11], world?.[11]) || !visiblePt(uv?.[12], world?.[12])) return null;

  const p11 = screenPoint(uv[11], vw, vh, width, height, mirror);
  const p12 = screenPoint(uv[12], vw, vh, width, height, mirror);
  const s11First = p11.x <= p12.x;
  const leftSh = s11First ? p11 : p12;
  const rightSh = s11First ? p12 : p11;

  const shDx = rightSh.x - leftSh.x;
  const shDy = rightSh.y - leftSh.y;
  const shPx = Math.hypot(shDx, shDy);
  if (shPx < 16) return null;

  // Compensate 3D torso turn foreshortening using world-space shoulder width
  let projRatio = 1.0;
  let yaw = 0;
  if (finite(world?.[11], ['x', 'y', 'z']) && finite(world?.[12], ['x', 'y', 'z'])) {
    const wLeft = s11First ? world[11] : world[12];
    const wRight = s11First ? world[12] : world[11];
    const wSpan = dist3(wLeft, wRight);
    if (wSpan > 0.14 && wSpan < 0.72) {
      const wProjXY = Math.hypot(wRight.x - wLeft.x, wRight.y - wLeft.y);
      projRatio = clamp(wProjXY / wSpan, 0.48, 1.0);
      yaw = clamp(Math.atan2(-(wRight.z - wLeft.z), Math.max(0.06, Math.abs(wRight.x - wLeft.x))) * (mirror ? -1 : 1), -0.95, 0.95);
    }
  }

  const shPxFull = shPx / projRatio;
  const pxPerMShoulder = shPxFull / NOMINAL_SHOULDER_M;

  const roll = Math.atan2(shDy, Math.max(1e-3, shDx));
  const ax = Math.cos(roll);
  const ay = Math.sin(roll);
  // Upward perpendicular along torso/neck in screen coordinates (+Y is down)
  const ux = Math.sin(roll);
  const uy = -Math.cos(roll);

  const shMidX = (leftSh.x + rightSh.x) * 0.5;
  const shMidY = (leftSh.y + rightSh.y) * 0.5;

  let lift = shPxFull * 0.175;
  let latBlendX = 0;
  let pxPerMeter = pxPerMShoulder;

  if (visiblePt(uv?.[9]) && visiblePt(uv?.[10])) {
    const m9 = screenPoint(uv[9], vw, vh, width, height, mirror);
    const m10 = screenPoint(uv[10], vw, vh, width, height, mirror);
    const mx = (m9.x + m10.x) * 0.5;
    const my = (m9.y + m10.y) * 0.5;
    const mouthUp = (mx - shMidX) * ux + (my - shMidY) * uy;
    if (mouthUp > shPxFull * 0.16 && mouthUp < shPxFull * 1.15) {
      lift = clamp(mouthUp * 0.42, shPxFull * 0.13, shPxFull * 0.25);
      const pxPerMVert = mouthUp / 0.185;
      pxPerMeter = pxPerMShoulder * 0.72 + pxPerMVert * 0.28;
      const mouthAcross = (mx - shMidX) * ax + (my - shMidY) * ay;
      latBlendX = clamp(mouthAcross * 0.35, -shPxFull * 0.08, shPxFull * 0.08);
    }
  }

  if (!Number.isFinite(pxPerMeter) || pxPerMeter < 100 || pxPerMeter > Math.max(width, height) * 14) {
    return null;
  }

  const neckX = shMidX + ux * lift + ax * latBlendX;
  const neckY = shMidY + uy * lift + ay * latBlendX;

  const collarHalf = shPxFull * 0.175;
  const collarUp = shPxFull * 0.04;
  const collarL = {
    x: neckX - ax * collarHalf + ux * collarUp,
    y: neckY - ay * collarHalf + uy * collarUp,
  };
  const collarR = {
    x: neckX + ax * collarHalf + ux * collarUp,
    y: neckY + ay * collarHalf + uy * collarUp,
  };

  return {
    x: neckX,
    y: neckY,
    radius: shPxFull * 0.22,
    pxPerMeter,
    roll,
    yaw,
    collarL,
    collarR,
  };
}

/**
 * Detect whether a hand is pinching (thumb tip #4 & index tip #8) to hold/lift the Aigala pendant.
 */
export function detectPinchHold(uv, world, handedness, vw, vh, width, height, mirror, wasPinching = false) {
  if (![vw, vh, width, height].every(n => n > 0)) return null;
  if (![0, 4, 5, 8, 9, 17].every(i => finite(uv?.[i], ['x', 'y']))) return null;

  const pxPerMeter = fitPalmScalePxPerM(uv, world, vw, vh, width, height, mirror);
  if (!Number.isFinite(pxPerMeter) || pxPerMeter < 80 || pxPerMeter > Math.max(width, height) * 18) {
    return null;
  }

  const thumbScreen = screenPoint(uv[4], vw, vh, width, height, mirror);
  const indexScreen = screenPoint(uv[8], vw, vh, width, height, mirror);
  const p5s = screenPoint(uv[5], vw, vh, width, height, mirror);
  const p17s = screenPoint(uv[17], vw, vh, width, height, mirror);
  const p0s = screenPoint(uv[0], vw, vh, width, height, mirror);
  const p9s = screenPoint(uv[9], vw, vh, width, height, mirror);
  const screenSpan = Math.max(
    Math.hypot(p5s.x - p17s.x, p5s.y - p17s.y),
    Math.hypot(p0s.x - p9s.x, p0s.y - p9s.y) * 0.85,
    12,
  );
  const screenRatio = Math.hypot(thumbScreen.x - indexScreen.x, thumbScreen.y - indexScreen.y) / screenSpan;

  let ratio = screenRatio;
  if ([0, 4, 5, 8, 9, 17].every(i => finite(world?.[i], ['x', 'y', 'z']))) {
    const worldSpan = Math.max(dist3(world[5], world[17]), dist3(world[0], world[9]) * 0.88, 0.035);
    const worldRatio = dist3(world[4], world[8]) / worldSpan;
    ratio = Math.max(worldRatio * 0.72 + screenRatio * 0.28, Math.min(worldRatio, screenRatio));
  }

  const threshold = wasPinching ? 0.62 : 0.42;
  const pinching = ratio < threshold;
  const anchorX = (thumbScreen.x + indexScreen.x) * 0.5;
  const anchorY = (thumbScreen.y + indexScreen.y) * 0.5;

  let yaw = 0;
  if (finite(world?.[5], ['x', 'z']) && finite(world?.[17], ['x', 'z'])) {
    const dx = world[17].x - world[5].x;
    const dz = world[17].z - world[5].z;
    yaw = Math.atan2(dz, mirror ? -dx : dx);
  }

  return {
    pinching,
    ratio,
    handedness: handedness?.categoryName || 'Right',
    x: anchorX,
    y: anchorY,
    pxPerMeter,
    yaw,
  };
}

function wrapDelta(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Resolve unified AR anchor target across 'auto', 'necklace', and 'pinch' modes
 * with 1-Euro velocity-adaptive smoothing.
 */
export function resolveArTarget({
  mode = 'auto',
  hands = [],
  pose = null,
  vw,
  vh,
  width,
  height,
  mirror = false,
  prev = null,
  dt = 1 / 30,
}) {
  const safeDt = clamp(Number(dt) || 1 / 30, 0.008, 0.1);
  const wasPinching = prev?.kind === 'pinch';
  const handResults = (hands || [])
    .map(h => detectPinchHold(h.uv, h.world, h.handedness, vw, vh, width, height, mirror, wasPinching))
    .filter(Boolean);

  const pinched = handResults.find(h => h.pinching) || null;
  let candidate = null;

  if (mode !== 'necklace' && pinched) {
    candidate = {
      kind: 'pinch',
      x: pinched.x,
      y: pinched.y,
      pxPerMeter: pinched.pxPerMeter,
      yaw: pinched.yaw,
      roll: 0,
      neckRadius: 0,
      collarL: null,
      collarR: null,
    };
  } else if (mode !== 'pinch' && pose && Number.isFinite(pose.x) && Number.isFinite(pose.y)) {
    // Support both rich trackNecklacePose output (already mirrored) and legacy { x, y, radius }
    const hasRich = Number.isFinite(pose.pxPerMeter) && pose.collarL && pose.collarR;
    const pxPerMeter = hasRich ? pose.pxPerMeter : pose.radius / 0.068;
    const neckX = hasRich ? pose.x : (mirror ? width - pose.x : pose.x);
    const neckR = pose.radius || pxPerMeter * 0.082;
    const roll = pose.roll || 0;
    const yaw = pose.yaw || 0;
    const collarL = pose.collarL || { x: neckX - neckR * 0.8, y: pose.y - neckR * 0.15 };
    const collarR = pose.collarR || { x: neckX + neckR * 0.8, y: pose.y - neckR * 0.15 };
    candidate = {
      kind: 'necklace',
      x: neckX,
      y: pose.y,
      pxPerMeter,
      yaw,
      roll,
      neckRadius: neckR,
      collarL,
      collarR,
    };
  }

  if (!candidate) return null;

  const sameKind = prev && prev.kind === candidate.kind;
  const distMove = sameKind ? Math.hypot(candidate.x - prev.x, candidate.y - prev.y) : 0;
  const speed = distMove / safeDt;
  // Adaptive cutoff: calm damping when still (7 Hz), crisp zero-lag tracking when moving fast (up to 31 Hz)
  const cutoff = 7 + Math.min(24, speed * 0.036);
  const alpha = 1 - Math.exp(-safeDt * cutoff);
  const slowAlpha = 1 - Math.exp(-safeDt * 8.5);

  const x = sameKind ? lerp(prev.x, candidate.x, alpha) : candidate.x;
  const y = sameKind ? lerp(prev.y, candidate.y, alpha) : candidate.y;
  const pxPerMeter = sameKind ? lerp(prev.pxPerMeter, candidate.pxPerMeter, slowAlpha) : candidate.pxPerMeter;
  const neckRadius = sameKind ? lerp(prev.neckRadius, candidate.neckRadius, slowAlpha) : candidate.neckRadius;
  const roll = sameKind ? lerp(prev.roll || 0, candidate.roll, slowAlpha) : candidate.roll;
  const yaw = sameKind ? lerp(prev.yaw || 0, candidate.yaw, slowAlpha) : candidate.yaw;

  const collarL = candidate.collarL
    ? (sameKind && prev.collarL
      ? { x: lerp(prev.collarL.x, candidate.collarL.x, alpha), y: lerp(prev.collarL.y, candidate.collarL.y, alpha) }
      : candidate.collarL)
    : null;
  const collarR = candidate.collarR
    ? (sameKind && prev.collarR
      ? { x: lerp(prev.collarR.x, candidate.collarR.x, alpha), y: lerp(prev.collarR.y, candidate.collarR.y, alpha) }
      : candidate.collarR)
    : null;

  const deltaYaw = sameKind && candidate.kind === 'pinch'
    ? wrapDelta(candidate.yaw, prev.rawYaw ?? candidate.yaw) * 0.85
    : sameKind && candidate.kind === 'necklace'
      ? wrapDelta(yaw, prev.yaw ?? yaw) * 0.65
      : 0;
  const vx = sameKind ? (x - prev.x) / safeDt : 0;
  const vy = sameKind ? (y - prev.y) / safeDt : 0;

  return {
    kind: candidate.kind,
    x,
    y,
    pxPerMeter,
    neckRadius,
    roll,
    yaw,
    collarL,
    collarR,
    vx,
    vy,
    deltaYaw,
    rawYaw: candidate.yaw,
    handsSeen: handResults.length,
  };
}
