// Manual paper page correction: map each output pixel back into the source quad
// (corners clockwise TL, TR, BR, BL) via a projective homography, then bilinear sample.
const EPSILON = 1e-9;

function clampTone(value, min, max) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.min(max, Math.max(min, value));
}

// Applies exposure, warmth, contrast, then saturation in one pass. All four
// channels are written to the clamped output array only once, after every
// grading step, so intermediate values are never quantized or re-clamped.
function writeTonedPixel(out, o, r, g, b, a, tone) {
  if (tone.hasExposureWarmth) {
    r = r * tone.gain + tone.warmth;
    g *= tone.gain;
    b = b * tone.gain - tone.warmth;
  }
  if (tone.hasContrast) {
    r = (r - 127.5) * tone.contrastFactor + 127.5;
    g = (g - 127.5) * tone.contrastFactor + 127.5;
    b = (b - 127.5) * tone.contrastFactor + 127.5;
  }
  if (tone.hasSaturation) {
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    r = luma + (r - luma) * tone.saturationFactor;
    g = luma + (g - luma) * tone.saturationFactor;
    b = luma + (b - luma) * tone.saturationFactor;
  }
  out[o] = r;
  out[o + 1] = g;
  out[o + 2] = b;
  out[o + 3] = a;
}

function readCorners(corners, width, height) {
  if (!corners || typeof corners.length !== 'number' || corners.length !== 4) {
    throw new Error('corners must contain four [x, y] points');
  }
  const maxX = width - 1;
  const maxY = height - 1;
  const points = [];
  for (let i = 0; i < 4; i++) {
    const point = corners[i];
    if (!point || typeof point.length !== 'number' || point.length < 2) {
      throw new Error(`corner ${i} must be an [x, y] point`);
    }
    const x = point[0];
    const y = point[1];
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error(`corner ${i} must have finite coordinates`);
    }
    if (x < 0 || x > maxX || y < 0 || y > maxY) {
      throw new Error(`corner ${i} is out of bounds`);
    }
    points.push([x, y]);
  }
  for (let i = 0; i < 4; i++) {
    const a = points[i];
    const b = points[(i + 1) % 4];
    const c = points[(i + 2) % 4];
    const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (!(cross > EPSILON)) {
      throw new Error('corners must form a strictly convex clockwise quad');
    }
  }
  return points;
}

export function rectify(input, width, height, corners, tone = {}) {
  if (!(input instanceof Uint8ClampedArray)) {
    throw new TypeError('input must be a Uint8ClampedArray');
  }
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    throw new RangeError('width and height must be positive integers');
  }
  if (input.length !== width * height * 4) {
    throw new RangeError('input length must equal width * height * 4');
  }

  const points = readCorners(corners, width, height);
  const toneOptions = tone && typeof tone === 'object' ? tone : {};
  const exposure = clampTone(toneOptions.exposure, -1, 1);
  const warmth = clampTone(toneOptions.warmth, -30, 30);
  const contrast = clampTone(toneOptions.contrast, -100, 100);
  const saturation = clampTone(toneOptions.saturation, -100, 100);
  const gain = 2 ** exposure;
  const contrastFactor = 1 + contrast / 100;
  const saturationFactor = 1 + saturation / 100;
  const hasExposureWarmth = gain !== 1 || warmth !== 0;
  const hasContrast = contrastFactor !== 1;
  const hasSaturation = saturationFactor !== 1;
  const hasTone = hasExposureWarmth || hasContrast || hasSaturation;
  const toneState = {
    gain,
    warmth,
    contrastFactor,
    saturationFactor,
    hasExposureWarmth,
    hasContrast,
    hasSaturation,
  };

  const maxX = width - 1;
  const maxY = height - 1;
  const [p0, p1, p2, p3] = points;
  const identity =
    p0[0] === 0 && p0[1] === 0 &&
    p1[0] === maxX && p1[1] === 0 &&
    p2[0] === maxX && p2[1] === maxY &&
    p3[0] === 0 && p3[1] === maxY;

  const pixels = width * height;
  const out = new Uint8ClampedArray(pixels * 4);

  if (identity) {
    if (!hasTone) {
      out.set(input);
      return out;
    }
    for (let i = 0; i < out.length; i += 4) {
      writeTonedPixel(out, i, input[i], input[i + 1], input[i + 2], input[i + 3], toneState);
    }
    return out;
  }

  // Closed-form homography from the unit square to the source quad, rescaled so
  // u and v can be output pixel coordinates directly.
  const dx1 = p1[0] - p2[0];
  const dx2 = p3[0] - p2[0];
  const dx3 = p0[0] - p1[0] + p2[0] - p3[0];
  const dy1 = p1[1] - p2[1];
  const dy2 = p3[1] - p2[1];
  const dy3 = p0[1] - p1[1] + p2[1] - p3[1];
  const det = dx1 * dy2 - dx2 * dy1;
  if (!(Math.abs(det) > 1e-12)) {
    throw new Error('corners are degenerate');
  }
  const g = (dx3 * dy2 - dx2 * dy3) / det;
  const h = (dx1 * dy3 - dx3 * dy1) / det;
  const a = p1[0] - p0[0] + g * p1[0];
  const b = p3[0] - p0[0] + h * p3[0];
  const c = p0[0];
  const d = p1[1] - p0[1] + g * p1[1];
  const e = p3[1] - p0[1] + h * p3[1];
  const f = p0[1];

  const scale = maxX * maxY;
  const ax = a * maxY;
  const bx = b * maxX;
  const cx = c * scale;
  const ay = d * maxY;
  const by = e * maxX;
  const cy = f * scale;
  const gx = g * maxY;
  const gy = h * maxX;

  for (let v = 0; v < height; v++) {
    const rowX = bx * v + cx;
    const rowY = by * v + cy;
    const rowDen = gy * v + scale;
    let o = v * width * 4;
    for (let u = 0; u < width; u++, o += 4) {
      const den = gx * u + rowDen;
      const sx = (ax * u + rowX) / den;
      const sy = (ay * u + rowY) / den;

      let x0 = Math.floor(sx);
      let y0 = Math.floor(sy);
      const fx = sx - x0;
      const fy = sy - y0;

      let ix0, ix1, wx, iy0, iy1, wy;
      if (x0 < 0) {
        ix0 = ix1 = 0;
        wx = 0;
      } else if (x0 >= maxX) {
        ix0 = ix1 = maxX;
        wx = 0;
      } else {
        ix0 = x0;
        ix1 = x0 + 1;
        wx = fx;
      }
      if (y0 < 0) {
        iy0 = iy1 = 0;
        wy = 0;
      } else if (y0 >= maxY) {
        iy0 = iy1 = maxY;
        wy = 0;
      } else {
        iy0 = y0;
        iy1 = y0 + 1;
        wy = fy;
      }

      const mx = 1 - wx;
      const my = 1 - wy;
      const w00 = mx * my;
      const w10 = wx * my;
      const w01 = mx * wy;
      const w11 = wx * wy;
      const o00 = (iy0 * width + ix0) * 4;
      const o10 = (iy0 * width + ix1) * 4;
      const o01 = (iy1 * width + ix0) * 4;
      const o11 = (iy1 * width + ix1) * 4;

      const r = input[o00] * w00 + input[o10] * w10 + input[o01] * w01 + input[o11] * w11;
      const gr = input[o00 + 1] * w00 + input[o10 + 1] * w10 + input[o01 + 1] * w01 + input[o11 + 1] * w11;
      const bl = input[o00 + 2] * w00 + input[o10 + 2] * w10 + input[o01 + 2] * w01 + input[o11 + 2] * w11;
      const al = input[o00 + 3] * w00 + input[o10 + 3] * w10 + input[o01 + 3] * w01 + input[o11 + 3] * w11;
      if (hasTone) {
        writeTonedPixel(out, o, r, gr, bl, al, toneState);
      } else {
        out[o] = r;
        out[o + 1] = gr;
        out[o + 2] = bl;
        out[o + 3] = al;
      }
    }
  }
  return out;
}
