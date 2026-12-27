// Shared procedural helpers for the seed bead shape. The geometry, the
// laboratory worker and the SVG fallback all read the same parameters.
export const SEED_WIDTH = 2;
export const SEED_SECOND = '#191310';
export const seedDefaults = {seedShape:.45, hilum:.32, boundary:0, gloss:.5};
export const seedFields = {
  seedShape:['种形',0,100],
  hilum:['脐斑',0,100],
  boundary:['红黑边界',0,100],
  gloss:['光泽',0,100],
};
const clamp01 = value => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function seedParams(bead = {}) {
  const pick = (names, fallback) => {
    for (const name of names) {
      const value = bead[name];
      if (Number.isFinite(value)) return clamp01(value);
    }
    return fallback;
  };
  const form = bead.form ?? {};
  const hex = typeof bead.second === 'string' && /^#[0-9a-f]{6}$/i.test(bead.second);
  return {
    seedShape: pick(['seedShape'], seedDefaults.seedShape),
    hilum: pick(['hilum'], seedDefaults.hilum),
    boundary: pick(['boundary'], seedDefaults.boundary),
    gloss: pick(['gloss'], seedDefaults.gloss),
    variation: Number.isFinite(bead.variation) ? clamp01(bead.variation) : .12,
    seed: Number.isInteger(bead.seed) ? bead.seed : 0,
    second: hex ? bead.second.toLowerCase() : SEED_SECOND,
    form: {
      length: Number.isFinite(form.length) ? form.length : 1,
      depth: Number.isFinite(form.depth) ? form.depth : 1,
      taper: Number.isFinite(form.taper) ? form.taper : 0,
    },
  };
}

// A unit sphere point pushed into a slightly pointed oval. The strand runs
// along X, so the long axis follows the thread and the profile narrows at both
// seed tips.
export function seedPoint(bead, x, y, z) {
  const p = seedParams(bead);
  const radial = Math.max(0, 1 - x * x);
  const point = Math.pow(radial, p.seedShape * .55);
  const phase = p.seed * .00073;
  const lobe = 1 + p.variation * (
    .12 * Math.sin(3 * x + 1.7 * y + phase) +
    .085 * Math.cos(4.1 * z + 2.3 * x + phase * 1.7) +
    .06 * Math.sin(5.3 * y - 3.7 * z + phase)
  );
  const scale = point * lobe;
  return [x, y * scale, z * scale];
}

// Object-space masks for the red/black seed coat and hilum spot. Surface
// coordinates use the renderer's normalised bead units (nominal radius 1).
export function seedBands(bead, x, y, z) {
  const p = seedParams(bead);
  const span = SEED_WIDTH * p.form.length;
  const xn = span > 1e-6 ? clamp(x / span, -1, 1) : 0;
  const taper = 1 + p.form.taper * xn;
  const safeTaper = Math.abs(taper) > 1e-6 ? taper : 1;
  const yn = y / safeTaper;
  const zn = z / (safeTaper * p.form.depth);
  const t = (xn + 1) / 2;
  const wiggle = .035 * Math.sin(yn * 7 + zn * 5 + p.seed * .001) +
    .018 * Math.sin(yn * 13 - zn * 9 + p.seed * .003);
  let black = 0;
  if (p.boundary > 0) {
    const edge = clamp((t - (1 - p.boundary) + wiggle) / .035, 0, 1);
    black = edge * edge * (3 - 2 * edge);
  }
  let hilum = 0;
  if (p.hilum > 0) {
    const hx = .24, hy = -.17, hz = .955;
    const dot = xn * hx + yn * hy + zn * hz;
    const angle = Math.acos(clamp(dot, -1, 1));
    const radius = .10 + .55 * p.hilum + .015 * Math.sin(yn * 11 + zn * 7 + p.seed * .002);
    const edge = clamp((radius - angle) / Math.max(.025, radius * .38), 0, 1);
    hilum = edge * edge * (3 - 2 * edge);
  }
  return {xn, yn, zn, black, hilum, params: p};
}
