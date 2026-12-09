// 节点样式封面：把珠串编辑器的预设（阿伊努项链、手串）渲染成透明底贴纸。
// 需要 Node、本机 Edge（无头截图）与 Python PIL（裁切并转 WebP）。运行：node tools/render-bead-covers.mjs
import {makePreset, strandLayers, strandDrawing, layerViewBox} from '../public/experience/beads/model.js';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, '../public/assets/node-styles');
const edge = process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bead-covers-'));
const designs = Object.fromEntries(['ainu-necklace', 'ainu-bracelet'].map(key => [key, makePreset(key)]));
// 串珠图形以原点为中心；单件封面用 layerViewBox 的取景范围，家族封面手工摆放。
const drawing = (key, prefix) => strandDrawing(strandLayers(designs[key])[0], {prefix, mode: designs[key].mode, pinApex: designs[key].pinApex});
const pages = {
  'ainu-necklace': [1040, 1040 * 416 / 452.7, `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="${layerViewBox(strandLayers(designs['ainu-necklace']), 0, 'necklace')}">${drawing('ainu-necklace', 'cover-necklace')}</svg>`],
  'ainu-bracelet': [1040, 1040 * 360 / 392, `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="${layerViewBox(strandLayers(designs['ainu-bracelet']), 0, 'bracelet')}">${drawing('ainu-bracelet', 'cover-bracelet')}</svg>`],
  'ethnic-accessories-family': [1360, 1040, `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 680 520"><g transform="translate(290 262) scale(1.02)">${drawing('ainu-necklace', 'family-necklace')}</g><g transform="translate(556 300) scale(.52)">${drawing('ainu-bracelet', 'family-bracelet')}</g></svg>`],
};
const shots = {};
for (const [name, [width, height, inner]] of Object.entries(pages)) {
  const html = path.join(tmp, name + '.html'), png = path.join(tmp, name + '.png');
  fs.writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:transparent}</style></head><body>${inner}</body></html>`);
  const run = spawnSync(edge, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000',
    `--window-size=${Math.round(width)},${Math.round(height)}`, `--screenshot=${png}`, 'file:///' + html.replace(/\\/g, '/')], {encoding: 'utf8'});
  if (!fs.existsSync(png)) throw new Error(`Edge 截图失败：${name}\n${run.stderr}`);
  shots[name] = png;
}
const sizes = {'ainu-necklace': [560, 520], 'ainu-bracelet': [560, 520], 'ethnic-accessories-family': [680, 520]};
const py = spawnSync('python', ['-c', `
import json, sys
from PIL import Image
shots, sizes, out_dir = json.loads(sys.argv[1]), json.loads(sys.argv[2]), sys.argv[3]
for name, png in shots.items():
    im = Image.open(png).convert('RGBA')
    box = im.getbbox()
    if not box: raise SystemExit('封面为空：' + name)
    im = im.crop(box)
    w, h = sizes[name]
    im.thumbnail((w - 12, h - 12), Image.LANCZOS)
    canvas = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    canvas.paste(im, ((w - im.width) // 2, (h - im.height) // 2))
    canvas.save(out_dir + '/' + name + '.webp', 'WEBP', quality=92, method=6)
    print(name, canvas.size, im.size)
`, JSON.stringify(shots), JSON.stringify(sizes), outDir], {encoding: 'utf8'});
process.stdout.write(py.stdout);
process.stderr.write(py.stderr);
if (py.status !== 0) throw new Error('WebP 转换失败');
fs.rmSync(tmp, {recursive: true, force: true});
