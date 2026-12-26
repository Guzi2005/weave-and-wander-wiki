import { expandedBands, threadSequence, warpFaceUp, geometricRole, pickPeriod, WEAVE_PERIOD } from './weave.js';
import { makePatchwork } from './patchwork.js';
import { modulo } from './grid.js';

export const MAX_SIDE = 200;
export const MAX_COLORS = 24;
// Stitch Fiddle's default: a medium line every 5 cells, a bold one every 10.
export const SUB_EMPHASIS = 5, EMPHASIS = 10;
// No vendor publishes a stitches-per-skein algorithm; this is the common 14 ct / 2 股 estimate.
export const STITCHES_PER_SKEIN = 1600;

// Craft profiles: the same colour grid is read with a different cell shape, origin and symbol role.
export const CRAFTS = [
  {
    key: 'weaving', name: '梭织组织图', english: 'Weaving drawdown', unit: '交织点',
    aspect: 1, center: false, symbolRole: 'face', serpentine: false,
    origin: 'top-left', mirrored: false, stitch: 'drawdown',
    gauge: '穿综 + 踏板 + 组织图', note: '格内标记代表经线浮于纬线之上（上开口）。',
  },
  {
    key: 'cross-stitch', name: '十字绣', english: 'Cross stitch', unit: '针',
    aspect: 1, center: true, symbolRole: 'color', serpentine: false,
    origin: 'top-left', mirrored: false, stitch: 'cross', perSkein: STITCHES_PER_SKEIN,
    gauge: '14 ct Aida · 2 股', note: '一格一个全针；回针线走格子的边。',
  },
  {
    key: 'knit-colorwork', name: '棒针提花', english: 'Knitting colourwork', unit: '针',
    aspect: 0.8, center: false, symbolRole: 'color', serpentine: true,
    origin: 'bottom-right', mirrored: false, stitch: 'knit',
    gauge: '下针 · 4:5 针高比', note: 'CYC：空格为正面下针；自右下起读。',
  },
  {
    key: 'tufting', name: '簇绒地毯', english: 'Hand tufting', unit: '簇',
    aspect: 1, center: true, symbolRole: 'color', serpentine: false,
    origin: 'top-left', mirrored: true, stitch: 'tuft',
    gauge: '簇绒布背面 · 镜像', note: '在底布背面操作，所以图解左右镜像。',
  },
].map(craft => ({ ...craft, emphasis: EMPHASIS, subEmphasis: SUB_EMPHASIS }));

// One distinct glyph per yarn, in the order charts usually introduce them.
export const SYMBOLS = ['cross', 'square', 'circle', 'triangle', 'diamond', 'dot', 'slash', 'backslash',
  'bar-v', 'bar-h', 'star', 'ring', 'box', 'caret-up', 'caret-down', 'x-small',
  'plus', 'half-left', 'half-top', 'checker', 'corner', 'tee', 'arc', 'double-bar'];

const hexToRgb = color => [1, 3, 5].map(index => parseInt(color.slice(index, index + 2), 16));

function paletteOf(colors) {
  const palette = [];
  for (const color of colors) if (!palette.includes(color)) palette.push(color);
  return palette.slice(0, MAX_COLORS);
}

function nearestIndex(palette, rgb) {
  let best = 0, bestDistance = Infinity;
  palette.forEach((color, index) => {
    const reference = hexToRgb(color);
    const distance = reference.reduce((sum, channel, k) => sum + (channel - rgb[k]) ** 2, 0);
    if (distance < bestDistance) { bestDistance = distance; best = index; }
  });
  return best;
}

function stepFor(columns, rows) {
  return Math.max(1, Math.ceil(Math.max(columns, rows) / MAX_SIDE));
}

/** Drawdown grid: one cell per thread crossing, carrying both colour and which thread floats. */
function wovenGrid(state) {
  const period = WEAVE_PERIOD[state.weave];
  const warp = threadSequence(state.warp, state.mirror, period);
  const weft = threadSequence(state.linked ? state.warp : state.weft, state.mirror, pickPeriod(state.weave));
  const step = stepFor(warp.length, weft.length);
  const columns = Math.ceil(warp.length / step), rows = Math.ceil(weft.length / step);
  const palette = paletteOf([...warp, ...weft]);
  const cells = new Int16Array(columns * rows);
  const face = new Uint8Array(columns * rows);
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const tx = column * step, ty = row * step;
    const up = warpFaceUp(state.weave, tx, ty);
    const color = up ? warp[tx] : weft[ty];
    cells[row * columns + column] = Math.max(0, palette.indexOf(color));
    face[row * columns + column] = up ? 1 : 0;
  }
  return { columns, rows, cells, face, palette, step, basis: 'warp-weft', warp, weft, weave: state.weave };
}

function geometryGrid(state) {
  const grid = state.geometry;
  const unit = grid.cell;
  const columns = (grid.columns || 2) * unit, rows = (grid.rows || 2) * unit;
  const step = stepFor(columns, rows);
  const outColumns = Math.ceil(columns / step), outRows = Math.ceil(rows / step);
  const palette = paletteOf(state.warp.map(band => band.color));
  const cells = new Int16Array(outColumns * outRows);
  for (let row = 0; row < outRows; row++) for (let column = 0; column < outColumns; column++) {
    const role = geometricRole(grid, column * step + 0.5, row * step + 0.5);
    cells[row * outColumns + column] = Math.min(palette.length - 1, Math.max(0, role));
  }
  return { columns: outColumns, rows: outRows, cells, face: null, palette, step, basis: 'geometry' };
}

/** Patchwork is charted from its own untextured render, snapped back to the panel yarn colours. */
function patchGrid(patch) {
  const source = makePatchwork(patch, false);
  const palette = paletteOf(patch.panels.flatMap(panel => {
    const fabric = panel.fabric;
    return [...expandedBands(fabric.warp, fabric.mirror), ...expandedBands(fabric.linked ? fabric.warp : fabric.weft, fabric.mirror)].map(band => band.color);
  }));
  const threadPixels = 2;
  const columns = Math.round(source.width / threadPixels), rows = Math.round(source.height / threadPixels);
  const step = stepFor(columns, rows);
  const outColumns = Math.ceil(columns / step), outRows = Math.ceil(rows / step);
  const image = source.getContext('2d').getImageData(0, 0, source.width, source.height).data;
  const cells = new Int16Array(outColumns * outRows);
  for (let row = 0; row < outRows; row++) for (let column = 0; column < outColumns; column++) {
    const x = Math.min(source.width - 1, Math.round((column * step + 0.5) * threadPixels));
    const y = Math.min(source.height - 1, Math.round((row * step + 0.5) * threadPixels));
    const at = (y * source.width + x) * 4;
    cells[row * outColumns + column] = nearestIndex(palette, [image[at], image[at + 1], image[at + 2]]);
  }
  return { columns: outColumns, rows: outRows, cells, face: null, palette, step, basis: 'patchwork' };
}

export function unitGrid(project) {
  if (project?.kind === 'bangdian-patchwork') return patchGrid(project);
  if (project?.geometry) return geometryGrid(project);
  return wovenGrid(project);
}

function mirrorColumns(grid) {
  const cells = new Int16Array(grid.cells.length);
  for (let row = 0; row < grid.rows; row++) for (let column = 0; column < grid.columns; column++) {
    cells[row * grid.columns + column] = grid.cells[row * grid.columns + (grid.columns - 1 - column)];
  }
  return { ...grid, cells, face: null };
}

/** Run-length rows in the order the craft is actually worked. */
export function chartRows(chart) {
  const { columns, rows, cells, craft } = chart;
  return Array.from({ length: rows }, (_, index) => {
    const row = craft.origin === 'bottom-right' ? rows - 1 - index : index;
    const rightToLeft = craft.origin === 'bottom-right' ? (craft.serpentine ? index % 2 === 0 : true) : false;
    const order = Array.from({ length: columns }, (_, column) => rightToLeft ? columns - 1 - column : column);
    const runs = [];
    for (const column of order) {
      const value = cells[row * columns + column];
      const last = runs[runs.length - 1];
      if (last && last.index === value) last.count += 1;
      else runs.push({ index: value, count: 1 });
    }
    return { number: index + 1, row, rightToLeft, face: craft.serpentine ? (index % 2 === 0 ? 'right' : 'wrong') : 'right', runs };
  });
}

export function buildChart(project, craftKey) {
  const craft = CRAFTS.find(entry => entry.key === craftKey) ?? CRAFTS[0];
  const base = unitGrid(project);
  const grid = craft.mirrored ? mirrorColumns(base) : base;
  const counts = new Array(grid.palette.length).fill(0);
  for (const value of grid.cells) counts[value] = (counts[value] ?? 0) + 1;
  // Snapping and panel palettes can leave colours unused; charts and palette indices only carry what is worked.
  const kept = grid.palette.map((color, index) => ({ color, count: counts[index] })).filter(entry => entry.count > 0);
  const remap = new Int16Array(grid.palette.length);
  let next = 0;
  grid.palette.forEach((_, index) => { if (counts[index] > 0) remap[index] = next++; });
  const cells = grid.cells.map(value => remap[value]);
  const legend = kept.map((entry, index) => ({
    index, color: entry.color, symbol: SYMBOLS[index % SYMBOLS.length],
    name: `${String(index + 1).padStart(2, '0')} ${entry.color.toUpperCase()}`,
    count: entry.count,
    skeins: craft.perSkein ? Math.ceil(entry.count / craft.perSkein) : null,
  }));
  return { ...grid, cells, palette: kept.map(entry => entry.color), craft, legend, total: grid.cells.length };
}

/** Draw one legend glyph inside a unit square centred on the origin. */
export function glyphPath(c, symbol, size) {
  const r = size / 2, half = r * 0.62;
  c.beginPath();
  switch (symbol) {
    case 'cross': c.moveTo(-half, -half); c.lineTo(half, half); c.moveTo(-half, half); c.lineTo(half, -half); break;
    case 'x-small': c.moveTo(-half / 2, -half / 2); c.lineTo(half / 2, half / 2); c.moveTo(-half / 2, half / 2); c.lineTo(half / 2, -half / 2); break;
    case 'plus': c.moveTo(0, -half); c.lineTo(0, half); c.moveTo(-half, 0); c.lineTo(half, 0); break;
    case 'square': c.rect(-half, -half, half * 2, half * 2); break;
    case 'box': c.rect(-half, -half, half * 2, half * 2); c.rect(-half / 2, -half / 2, half, half); break;
    case 'circle': c.arc(0, 0, half, 0, Math.PI * 2); break;
    case 'ring': c.arc(0, 0, half, 0, Math.PI * 2); c.moveTo(half / 2, 0); c.arc(0, 0, half / 2, 0, Math.PI * 2); break;
    case 'dot': c.arc(0, 0, half / 2, 0, Math.PI * 2); break;
    case 'triangle': c.moveTo(0, -half); c.lineTo(half, half); c.lineTo(-half, half); c.closePath(); break;
    case 'caret-up': c.moveTo(-half, half / 2); c.lineTo(0, -half / 2); c.lineTo(half, half / 2); break;
    case 'caret-down': c.moveTo(-half, -half / 2); c.lineTo(0, half / 2); c.lineTo(half, -half / 2); break;
    case 'diamond': c.moveTo(0, -half); c.lineTo(half, 0); c.lineTo(0, half); c.lineTo(-half, 0); c.closePath(); break;
    case 'slash': c.moveTo(-half, half); c.lineTo(half, -half); break;
    case 'backslash': c.moveTo(-half, -half); c.lineTo(half, half); break;
    case 'bar-v': c.moveTo(0, -half); c.lineTo(0, half); break;
    case 'bar-h': c.moveTo(-half, 0); c.lineTo(half, 0); break;
    case 'double-bar': c.moveTo(-half / 2, -half); c.lineTo(-half / 2, half); c.moveTo(half / 2, -half); c.lineTo(half / 2, half); break;
    case 'tee': c.moveTo(-half, -half); c.lineTo(half, -half); c.moveTo(0, -half); c.lineTo(0, half); break;
    case 'arc': c.arc(0, half / 2, half, Math.PI, Math.PI * 2); break;
    case 'corner': c.moveTo(-half, half); c.lineTo(-half, -half); c.lineTo(half, -half); break;
    case 'half-left': c.moveTo(-half, -half); c.lineTo(0, -half); c.lineTo(0, half); c.lineTo(-half, half); c.closePath(); break;
    case 'half-top': c.moveTo(-half, -half); c.lineTo(half, -half); c.lineTo(half, 0); c.lineTo(-half, 0); c.closePath(); break;
    case 'checker': c.rect(-half, -half, half, half); c.rect(0, 0, half, half); break;
    case 'star': for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 4 / 5; const fn = i ? 'lineTo' : 'moveTo'; c[fn](Math.cos(a) * half, Math.sin(a) * half); } c.closePath(); break;
    default: c.rect(-half, -half, half * 2, half * 2);
  }
}

const FILLED = new Set(['triangle', 'diamond', 'dot', 'half-left', 'half-top', 'checker', 'star', 'square', 'box']);
export const glyphFilled = symbol => FILLED.has(symbol);
