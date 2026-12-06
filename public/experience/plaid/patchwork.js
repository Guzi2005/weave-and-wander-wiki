import { fromPreset, makeTile, expandedBands, validateProject } from './weave.js';
import { axisRegions, modulo } from './grid.js';

export const PATCH_PRESETS = [
  { name: '藏蓝与赭金', description: '藏蓝、砖红、姜黄与白绿紫的三片横条配色。邦典式数字拼接练习，不宣称传统图样复刻。' },
  { name: '暖灰蓝橙', description: '暖灰、灰蓝与橙色的错位横条。邦典式数字拼接练习，不宣称传统图样复刻。' },
  { name: '亮色黑白', description: '黑白间隔与明亮彩条的三片拼接。邦典式数字拼接练习，不宣称传统图样复刻。' },
];

const presetColors = [
  ['#203451', '#a44738', '#d2a02f', '#eee8dc', '#203451', '#3c7155', '#eee8dc', '#76517d', '#a44738', '#d2a02f'],
  ['#b8afa3', '#506d84', '#d58348', '#eee6d9', '#738494', '#b8afa3', '#344b60', '#e7b47a', '#eee6d9', '#d58348'],
  ['#202124', '#f4f1e8', '#ed526b', '#f2c93e', '#202124', '#39a99c', '#f4f1e8', '#8661c6', '#3388c8', '#f2c93e'],
];
const presetWidths = [18, 3, 7, 3, 14, 5, 9, 4, 12, 5];

export function fromPatchPreset(index) {
  if (!Number.isInteger(index) || index < 0 || index >= PATCH_PRESETS.length) throw new Error('拼接预设索引无效');
  const preset = PATCH_PRESETS[index];
  return {
    kind: 'bangdian-patchwork',
    version: 1,
    name: preset.name,
    axis: 'horizontal',
    seam: 2,
    panels: [0, 3, 7].map((offset, i) => ({
      name: `裁片 ${i + 1}`,
      width: 1,
      offset,
      type: 'stripe',
      fabric: {
        ...fromPreset(0),
        name: `${preset.name} · 裁片 ${i + 1}`,
        weft: presetColors[index].map((color, j) => ({ color, width: presetWidths[j] })),
        linked: false,
        mirror: false,
        texture: 0.42,
        scale: 1,
        palette: 0,
        weave: 'plain',
      },
    })),
  };
}

export function validatePatchProject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || value.kind !== 'bangdian-patchwork' || value.version !== 1) throw new Error('不是有效的邦典式数字拼接项目');
  if (typeof value.name !== 'string' || value.name.length > 80) throw new Error('拼接项目名称应为不超过 80 字符的字符串');
  if (!['horizontal', 'vertical'].includes(value.axis)) throw new Error('拼接方向只能为 horizontal 或 vertical');
  if (!Number.isFinite(value.seam) || value.seam < 0 || value.seam > 6) throw new Error('接缝宽度应为 0–6');
  if (!Array.isArray(value.panels) || value.panels.length < 1 || value.panels.length > 8) throw new Error('裁片数量应为 1–8');
  const panels = Array.from(value.panels, (panel, index) => {
    const label = `第 ${index + 1} 片`;
    if (!panel || typeof panel !== 'object' || Array.isArray(panel)) throw new Error(`${label}裁片无效`);
    if (typeof panel.name !== 'string' || panel.name.length > 40) throw new Error(`${label}名称应为不超过 40 字符的字符串`);
    if (!Number.isFinite(panel.width) || panel.width < 0.25 || panel.width > 4) throw new Error(`${label}拼接份数应为 0.25–4`);
    if (!Number.isInteger(panel.offset) || panel.offset < 0 || panel.offset > 128) throw new Error(`${label}纱线偏移应为 0–128 的整数`);
    if (!['stripe', 'fabric'].includes(panel.type)) throw new Error(`${label}类型只能为 stripe 或 fabric`);
    let fabric;
    try {
      if (!panel.fabric || typeof panel.fabric !== 'object' || Array.isArray(panel.fabric)) throw new Error('织物快照无效');
      for (const axis of ['warp', 'weft']) {
        if (!Array.isArray(panel.fabric[axis])) throw new Error('织物条带无效');
        for (const band of panel.fabric[axis]) {
          if (!band || typeof band !== 'object' || Array.isArray(band) || typeof band.color !== 'string') throw new Error('织物条带无效');
        }
      }
      fabric = validateProject(panel.fabric);
      if (panel.type === 'stripe' && fabric.geometry) throw new Error('几何纹样只能作为完整布料裁片');
    } catch (error) {
      throw new Error(`${label}织物无效：${error.message}`);
    }
    return { name: panel.name, width: panel.width, offset: panel.offset, type: panel.type, fabric };
  });
  return { kind: 'bangdian-patchwork', version: 1, name: value.name, axis: value.axis, seam: value.seam, panels };
}

function paintStripe(ctx, panel, x, y, width, height, textured) {
  const threads = expandedBands(panel.fabric.linked ? panel.fabric.warp : panel.fabric.weft, panel.fabric.mirror).flatMap(band => {
    const rgb = [1, 3, 5].map(start => parseInt(band.color.slice(start, start + 2), 16));
    return Array.from({ length: band.width }, () => rgb);
  });
  const image = ctx.createImageData(width, height);
  const yarnSize = 2 * panel.fabric.scale;
  const amount = textured ? panel.fabric.texture : 0;
  for (let row = 0; row < height; row++) {
    const sourceRow = (row + 0.5) / yarnSize + panel.offset;
    const thread = Math.floor(sourceRow);
    const rgb = threads[modulo(thread, threads.length)];
    const rib = (sourceRow - thread < 0.5 ? 0.055 : -0.065) * amount;
    for (let col = 0; col < width; col++) {
      const sourceCol = Math.floor((col + 0.5) / yarnSize);
      const grain = (((sourceCol * 17 + thread * 31) % 19) / 19 - 0.5) * amount * 0.05;
      const shade = 1 + rib + grain;
      const at = (row * width + col) * 4;
      for (let channel = 0; channel < 3; channel++) image.data[at + channel] = rgb[channel] * shade;
      image.data[at + 3] = 255;
    }
  }
  ctx.putImageData(image, x, y);
}

function paintFabric(ctx, panel, x, y, width, height, textured) {
  const tile = makeTile(panel.fabric, textured);
  const yarnPixels = Number(tile.dataset.yarnPixels);
  if (!Number.isFinite(yarnPixels) || yarnPixels <= 0) throw new Error('织物纱线像素比例无效');
  const pattern = ctx.createPattern(tile, 'repeat');
  if (!pattern) throw new Error('无法创建织物重复图案');
  const factor = 2 / yarnPixels * panel.fabric.scale;
  const offset = panel.offset * yarnPixels;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(x, y);
  ctx.scale(factor, factor);
  ctx.translate(0, -offset);
  ctx.fillStyle = pattern;
  ctx.fillRect(0, offset, width / factor, height / factor);
  ctx.restore();
}

function paintSeam(ctx, boundary, horizontal, length, seam) {
  ctx.fillStyle = 'rgba(24, 21, 22, 0.38)';
  if (horizontal) ctx.fillRect(boundary - seam / 2, 0, seam, length);
  else ctx.fillRect(0, boundary - seam / 2, length, seam);
  const stitch = Math.max(2, seam + 2);
  ctx.fillStyle = 'rgba(244, 232, 207, 0.52)';
  for (let position = 5; position < length; position += 12) {
    if (horizontal) ctx.fillRect(boundary - stitch / 2, position, stitch, 1);
    else ctx.fillRect(position, boundary - stitch / 2, 1, stitch);
  }
}

export function makePatchwork(patch, textured = true) {
  const state = validatePatchProject(patch);
  const horizontal = state.axis === 'horizontal';
  const total = Math.round(state.panels.reduce((sum, panel) => sum + panel.width, 0) * 128);
  if (total < 1 || total > 4096) throw new Error('拼接输出尺寸应为 1–4096 像素');
  const canvas = document.createElement('canvas');
  canvas.width = horizontal ? total : 640;
  canvas.height = horizontal ? 640 : total;
  canvas.dataset.yarnPixels = '2';
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法创建拼接画布');
  const regions = [];
  axisRegions(state.panels, total, 128).forEach(({ index, start, size }) => {
    const panel = state.panels[index];
    const x = horizontal ? start : 0;
    const y = horizontal ? 0 : start;
    const width = horizontal ? size : 640;
    const height = horizontal ? 640 : size;
    if (panel.type === 'stripe') paintStripe(ctx, panel, x, y, width, height, textured);
    else paintFabric(ctx, panel, x, y, width, height, textured);
    regions.push({ index, start: start / total, size: size / total });
  });
  if (textured && state.seam > 0) {
    for (let i = 1; i < regions.length; i++) paintSeam(ctx, Math.round(regions[i].start * total), horizontal, 640, state.seam);
  }
  canvas.dataset.panelRegions = JSON.stringify(regions);
  return canvas;
}
