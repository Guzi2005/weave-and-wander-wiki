import { screenPoint } from '../../palm/tracking.js';

const finite = (p, axes) => axes.every(k => Number.isFinite(p?.[k]));
const NOMINAL_PALM_M = 0.086;

function dist3(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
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
  // Fallback when world landmarks are absent: estimate from 2D palm width = 0.086 m
  const p5 = screenPoint(uv[5], vw, vh, width, height, mirror);
  const p17 = screenPoint(uv[17], vw, vh, width, height, mirror);
  const p0 = screenPoint(uv[0], vw, vh, width, height, mirror);
  const p9 = screenPoint(uv[9], vw, vh, width, height, mirror);
  const pxSpan = Math.max(Math.hypot(p5.x - p17.x, p5.y - p17.y), Math.hypot(p0.x - p9.x, p0.y - p9.y) * 0.88);
  return pxSpan > 4 ? pxSpan / NOMINAL_PALM_M : 0;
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

/**
 * Resolve unified AR anchor target across 'auto', 'necklace', and 'pinch' modes.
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
  const safeDt = Math.max(0.008, Math.min(0.1, Number(dt) || 1 / 30));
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
      neckRadius: 0,
    };
  } else if (mode !== 'pinch' && pose && Number.isFinite(pose.x) && Number.isFinite(pose.y) && Number.isFinite(pose.radius)) {
    const pxPerMeter = pose.radius / 0.115;
    const neckX = mirror ? width - pose.x : pose.x;
    candidate = {
      kind: 'necklace',
      x: neckX,
      y: pose.y,
      pxPerMeter,
      yaw: 0,
      neckRadius: pose.radius,
      basis: pose.basis || null,
    };
  }

  if (!candidate) return null;

  const sameKind = prev && prev.kind === candidate.kind;
  const smooth = 1 - Math.exp(-safeDt * 18);
  const x = sameKind ? prev.x + (candidate.x - prev.x) * smooth : candidate.x;
  const y = sameKind ? prev.y + (candidate.y - prev.y) * smooth : candidate.y;
  const pxPerMeter = sameKind ? prev.pxPerMeter + (candidate.pxPerMeter - prev.pxPerMeter) * smooth : candidate.pxPerMeter;
  const deltaYaw = sameKind && candidate.kind === 'pinch' ? wrapDelta(candidate.yaw, prev.rawYaw ?? candidate.yaw) * 0.85 : 0;
  const vx = sameKind ? (x - prev.x) / safeDt : 0;
  const vy = sameKind ? (y - prev.y) / safeDt : 0;

  return {
    kind: candidate.kind,
    x,
    y,
    pxPerMeter,
    neckRadius: candidate.neckRadius,
    vx,
    vy,
    deltaYaw,
    rawYaw: candidate.yaw,
    handsSeen: handResults.length,
  };
}
