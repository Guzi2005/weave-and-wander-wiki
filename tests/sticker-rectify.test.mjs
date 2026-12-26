import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rectify} from '../public/library/stickers/rectify.js';

const identity = (width, height) => [[0, 0], [width - 1, 0], [width - 1, height - 1], [0, height - 1]];
const pixelAt = (image, width, x, y) => {
  const i = (y * width + x) * 4;
  return Array.from(image.subarray(i, i + 4));
};

test('identity correction is exact, independent at 1080x1500', () => {
  const width = 1080, height = 1500;
  const input = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < input.length; i++) input[i] = (i * 31 + 7) & 255;
  const output = rectify(input, width, height, identity(width, height));
  assert.ok(output instanceof Uint8ClampedArray);
  assert.notEqual(output, input);
  assert.equal(output.length, input.length);
  assert.equal(Buffer.compare(Buffer.from(output.buffer), Buffer.from(input.buffer)), 0);
  output[0] = (output[0] + 1) & 255;
  assert.notEqual(output[0], input[0]);
  const neutral = rectify(input, width, height, identity(width, height), {exposure: 0, warmth: 0});
  assert.equal(Buffer.compare(Buffer.from(neutral.buffer), Buffer.from(input.buffer)), 0);
});

test('tone exposure and warmth scale rgb, clamp bytes and preserve alpha', () => {
  const input = new Uint8ClampedArray([
    100, 64, 26, 77,
    240, 250, 10, 200,
    10, 20, 30, 40,
    0, 255, 255, 255,
  ]);
  const bright = rectify(input, 2, 2, identity(2, 2), {exposure: 1});
  assert.deepEqual(pixelAt(bright, 2, 0, 0), [200, 128, 52, 77]);
  assert.deepEqual(pixelAt(bright, 2, 1, 0), [255, 255, 20, 200]);

  const dark = rectify(input, 2, 2, identity(2, 2), {exposure: -1});
  assert.deepEqual(pixelAt(dark, 2, 0, 0), [50, 32, 13, 77]);

  const warm = rectify(input, 2, 2, identity(2, 2), {warmth: 30});
  assert.deepEqual(pixelAt(warm, 2, 0, 0), [130, 64, 0, 77]);
  assert.deepEqual(pixelAt(warm, 2, 1, 0), [255, 250, 0, 200]);
});

const linearImage = (width, height) => {
  const image = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      image[i] = x * 40;
      image[i + 1] = y * 60;
      image[i + 2] = 10;
      image[i + 3] = 255;
    }
  }
  return image;
};

test('contrast adjusts around 127.5 and clamps percentages to -100..100', () => {
  const input = new Uint8ClampedArray([
    100, 64, 26, 77,
    240, 250, 10, 200,
    10, 20, 30, 40,
    0, 255, 255, 255,
  ]);
  const soften = rectify(input, 2, 2, identity(2, 2), {contrast: -50});
  assert.deepEqual(pixelAt(soften, 2, 0, 0), [114, 96, 77, 77]);

  const full = rectify(input, 2, 2, identity(2, 2), {contrast: 100});
  assert.deepEqual(pixelAt(full, 2, 0, 0), [72, 0, 0, 77]);
  assert.deepEqual(pixelAt(full, 2, 1, 0), [255, 255, 0, 200]);

  const flat = rectify(input, 2, 2, identity(2, 2), {contrast: -100});
  assert.deepEqual(pixelAt(flat, 2, 0, 0), [128, 128, 128, 77]);

  const clampedHigh = rectify(input, 2, 2, identity(2, 2), {contrast: 250});
  assert.deepEqual(pixelAt(clampedHigh, 2, 0, 0), pixelAt(full, 2, 0, 0));
  const clampedLow = rectify(input, 2, 2, identity(2, 2), {contrast: -250});
  assert.deepEqual(pixelAt(clampedLow, 2, 0, 0), pixelAt(flat, 2, 0, 0));
});

test('saturation uses sRGB luma weights, scales by percentage and clamps', () => {
  const input = new Uint8ClampedArray([
    200, 100, 50, 66,
    10, 200, 30, 88,
    0,0,0,0, 0,0,0,0,
  ]);
  const gray = rectify(input, 2, 2, identity(2, 2), {saturation: -100});
  assert.deepEqual(pixelAt(gray, 2, 0, 0), [118, 118, 118, 66]);

  const vivid = rectify(input, 2, 2, identity(2, 2), {saturation: 100});
  assert.deepEqual(pixelAt(vivid, 2, 0, 0), [255, 82, 0, 66]);
  assert.deepEqual(pixelAt(vivid, 2, 1, 0), [0, 253, 0, 88]);

  const clamped = rectify(input, 2, 2, identity(2, 2), {saturation: -400});
  assert.deepEqual(pixelAt(clamped, 2, 0, 0), [118, 118, 118, 66]);
});

test('contrast and saturation apply after exposure and warmth with one final clamp', () => {
  const input = new Uint8ClampedArray([
    120, 80, 40, 55,
    100, 64, 26, 77,
    0,0,0,0, 0,0,0,0,
  ]);
  const combined = rectify(input, 2, 2, identity(2, 2), {
    exposure: 1,
    warmth: 20,
    contrast: -50,
    saturation: -100,
  });
  assert.deepEqual(pixelAt(combined, 2, 0, 0), [151, 151, 151, 55]);

  // Intermediate channels after contrast exceed 0..255; saturation must still
  // operate on those unclamped floats before the single final clamp.
  const unclamped = rectify(input, 2, 2, identity(2, 2), {contrast: 100, saturation: 100});
  assert.deepEqual(pixelAt(unclamped, 2, 1, 0), [135, 0, 0, 77]);
});

test('neutral tone fields and non-numeric values keep the identity fast path', () => {
  const input = new Uint8ClampedArray(16).map((_,i)=>i+1);
  const variants = [
    {contrast: 0, saturation: 0},
    {exposure: 0, warmth: 0, contrast: 0, saturation: 0},
    {contrast: '50', saturation: null},
    {contrast: NaN, saturation: Infinity},
  ];
  for (const tone of variants) {
    const output = rectify(input, 2, 2, identity(2, 2), tone);
    assert.equal(Buffer.compare(Buffer.from(output.buffer), Buffer.from(input.buffer)), 0);
  }
});

test('affine zoom samples the mapped source quad with bilinear interpolation and tone', () => {
  const input = linearImage(5, 5);
  const corners = [[0, 0], [2, 0], [2, 2], [0, 2]];
  const output = rectify(input, 5, 5, corners);
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 5; x++) {
      // Output (x, y) maps to source (x / 2, y / 2).
      assert.deepEqual(pixelAt(output, 5, x, y), [x * 20, y * 30, 10, 255]);
    }
  }
  const toned = rectify(input, 5, 5, corners, {exposure: 1});
  assert.deepEqual(pixelAt(toned, 5, 2, 1), [80, 60, 20, 255]);

  const graded = rectify(input, 5, 5, corners, {contrast: -50, saturation: -100});
  assert.deepEqual(pixelAt(graded, 5, 1, 1), [77, 77, 77, 255]);
  const neutral = rectify(input, 5, 5, corners, {contrast: 0, saturation: 0});
  assert.deepEqual(pixelAt(neutral, 5, 2, 1), pixelAt(output, 5, 2, 1));
});

test('projective trapezoid maps corners exactly and bilinearly samples interiors', () => {
  const input = linearImage(5, 4);
  const output = rectify(input, 5, 4, [[0, 0], [4, 0], [3, 3], [1, 3]]);
  assert.deepEqual(pixelAt(output, 5, 0, 0), pixelAt(input, 5, 0, 0));
  assert.deepEqual(pixelAt(output, 5, 4, 0), pixelAt(input, 5, 4, 0));
  assert.deepEqual(pixelAt(output, 5, 4, 3), pixelAt(input, 5, 3, 3));
  assert.deepEqual(pixelAt(output, 5, 0, 3), pixelAt(input, 5, 1, 3));
  // Output (2,1) maps to source (2, 1.5): bilinear average of the two source rows.
  assert.deepEqual(pixelAt(output, 5, 2, 1), [80, 90, 10, 255]);
});

test('projective resampling applies contrast and saturation once after sampling and preserves alpha', () => {
  const input = linearImage(5, 4);
  input[3] = 77;
  const corners = [[0, 0], [4, 0], [3, 3], [1, 3]];
  const output = rectify(input, 5, 4, corners, {contrast: 100, saturation: 100});
  assert.deepEqual(pixelAt(output, 5, 2, 1), [28, 68, 0, 255]);
  assert.deepEqual(pixelAt(output, 5, 0, 0), [0, 0, 0, 77]);
  const neutral = rectify(input, 5, 4, corners, {contrast: 0, saturation: 0});
  assert.deepEqual(pixelAt(neutral, 5, 2, 1), [80, 90, 10, 255]);
});

test('invalid geometry and input are rejected', () => {
  const input = new Uint8ClampedArray(5 * 5 * 4);
  const invalid = [
    null,
    [[0, 0], [4, 0], [4, 4]],
    [[0, 0], [4, NaN], [4, 4], [0, 4]],
    [[0, 0], [Infinity, 0], [4, 4], [0, 4]],
    [[-1, 0], [4, 0], [4, 4], [0, 4]],
    [[0, 0], [5, 0], [4, 4], [0, 4]],
    [[0, 0], [4, 0], [4, 5], [0, 4]],
    [[0, 0], [4, 0], [4, 0], [0, 0]],
    [[0, 0], [2, 0], [4, 0], [2, 0]],
    [[0, 0], [4, 0], [1, 1], [0, 4]],
    [[0, 0], [0, 4], [4, 4], [4, 0]],
    [[0, 0], [4, 4], [4, 0], [0, 4]],
  ];
  for (const corners of invalid) {
    assert.throws(() => rectify(input, 5, 5, corners), `expected ${JSON.stringify(corners)} to throw`);
  }
  assert.throws(() => rectify(new Uint8Array(100), 5, 5, identity(5, 5)));
  assert.throws(() => rectify(input, 5, 4, identity(4, 4)));
  assert.throws(() => rectify(input, 0, 5, identity(5, 5)));
});
