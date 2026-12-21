import {bookLanguageOptions,bookLanguages} from './book-languages.js';
import { transformCover, coverDimensions } from './book-cover-transform.js';
import {mountDesign} from './book-cover-design.js';
import {chooseCover} from './cover-upload.js';
import { savedCover, coverKey } from './book-cover-edits.js';
import { includeMapBooks } from './map-sources.js';
import { includePrintBook } from './uyghur-print-book.js';
import { isBookRecord } from './book-subjects.js';
import { hasPermission } from './account-permissions.js';
import {lineIcon} from './line-icons.js';
import {authorities} from './authority.js';

const bookId = new URLSearchParams(location.search).get('book');
const modal=window.parent!==window && new URLSearchParams(location.search).has('modal');
const uploading=modal && new URLSearchParams(location.search).has('upload');
let designer,historyControls;
let revision = 0;
const $ = selector => document.querySelector(selector);
const MAX_DIM = 1600;
for(const {name,code} of bookLanguageOptions)document.querySelector('#book-language-codes').append(new Option(name,code));
const WEBP_QUALITY = 0.88;
const TOLERANCE = 26;

const state = { image: null, anchors: [], dragging: -1 };
const sourceCanvas = $('#source');
const sourceCtx = sourceCanvas.getContext('2d');
const previewSlot = $('#preview-slot');
const handles = [...document.querySelectorAll('.bk-handle')];
const fileInput = $('#file');

const notice = message => { $('#notice').textContent = message; };
const fail = message => { $('#form-error').textContent = message; };

async function api(path, method = 'GET', body) {
  const response = await fetch(path, {
    method, cache: 'no-store',
    headers: body && { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || '操作失败，请重试');
  return result;
}

/* ---------- 颜色与几何 ---------- */

function toLab(r, g, b) {
  const lin = v => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const x = (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047;
  const y = 0.2126729 * R + 0.7151522 * G + 0.072175 * B;
  const z = (0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883;
  const f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const [fx, fy, fz] = [f(x), f(y), f(z)];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function convexHull(points) {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length < 3) return pts;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const build = list => {
    const out = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...build(pts), ...build(pts.reverse())];
}

function simplify(points, epsilon) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [first, last] = stack.pop();
    let farthest = -1, distance = 0;
    const [x1, y1] = points[first], [x2, y2] = points[last];
    const length = Math.hypot(x2 - x1, y2 - y1) || 1;
    for (let i = first + 1; i < last; i += 1) {
      const d = Math.abs((x2 - x1) * (y1 - points[i][1]) - (x1 - points[i][0]) * (y2 - y1)) / length;
      if (d > distance) { distance = d; farthest = i; }
    }
    if (farthest > 0 && distance > epsilon) {
      keep[farthest] = 1;
      stack.push([first, farthest], [farthest, last]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

function quadArea(q) {
  let area = 0;
  for (let i = 0; i < 4; i += 1) {
    const [x1, y1] = q[i], [x2, y2] = q[(i + 1) % 4];
    area += x1 * y2 - x2 * y1;
  }
  return Math.abs(area) / 2;
}

function maxAreaQuad(hull) {
  const n = hull.length;
  if (n < 4) return null;
  let best = null, bestArea = 0;
  for (let a = 0; a < n - 3; a += 1) {
    for (let b = a + 1; b < n - 2; b += 1) {
      for (let c = b + 1; c < n - 1; c += 1) {
        for (let d = c + 1; d < n; d += 1) {
          const quad = [hull[a], hull[b], hull[c], hull[d]];
          const area = quadArea(quad);
          if (area > bestArea) { bestArea = area; best = quad; }
        }
      }
    }
  }
  return best;
}

// 左上、右上、右下、左下
function orderCorners(points) {
  const sorted = [...points].sort((p, q) => (p[0] + p[1]) - (q[0] + q[1]));
  const [topLeft, bottomRight] = [sorted[0], sorted[3]];
  const rest = sorted.slice(1, 3).sort((p, q) => p[0] - q[0]);
  return [topLeft, rest[1], bottomRight, rest[0]];
}

/* ---------- 自动识别：边框背景泛洪 + 最大内接四边形 ---------- */

function autoQuad(image) {
  const scale = 420 / Math.max(image.naturalWidth, image.naturalHeight);
  const w = Math.max(8, Math.round(image.naturalWidth * scale));
  const h = Math.max(8, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const lab = new Float32Array(w * h * 3);
  for (let i = 0, p = 0; i < w * h; i += 1, p += 4) {
    const [L, A, B] = toLab(data[p], data[p + 1], data[p + 2]);
    lab[i * 3] = L; lab[i * 3 + 1] = A; lab[i * 3 + 2] = B;
  }

  // 边框像素各通道取中位数作为背景主色
  const median = values => { const s = [...values].sort((a, b) => a - b); return s[s.length >> 1]; };
  const edge = [[], [], []];
  const push = index => { for (let k = 0; k < 3; k += 1) edge[k].push(lab[index * 3 + k]); };
  for (let x = 0; x < w; x += 1) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y += 1) { push(y * w); push(y * w + w - 1); }
  const background = edge.map(median);

  const near = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i += 1) {
    const dL = lab[i * 3] - background[0], dA = lab[i * 3 + 1] - background[1], dB = lab[i * 3 + 2] - background[2];
    if (Math.hypot(dL, dA, dB) < TOLERANCE) near[i] = 1;
  }

  // 只保留与边框连通的近背景
  const reach = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0, tail = 0;
  const seed = index => { if (near[index] && !reach[index]) { reach[index] = 1; queue[tail++] = index; } };
  for (let x = 0; x < w; x += 1) { seed(x); seed((h - 1) * w + x); }
  for (let y = 0; y < h; y += 1) { seed(y * w); seed(y * w + w - 1); }
  while (head < tail) {
    const index = queue[head++];
    const x = index % w, y = (index - x) / w;
    if (x > 0) seed(index - 1);
    if (x < w - 1) seed(index + 1);
    if (y > 0) seed(index - w);
    if (y < h - 1) seed(index + w);
  }

  // 最大前景连通块
  const seen = new Uint8Array(w * h);
  let bestSize = 0, bestPoints = [];
  for (let start = 0; start < w * h; start += 1) {
    if (reach[start] || seen[start]) continue;
    head = 0; tail = 0;
    seen[start] = 1; queue[tail++] = start;
    const rows = new Map();
    let size = 0;
    while (head < tail) {
      const index = queue[head++];
      const x = index % w, y = (index - x) / w;
      size += 1;
      const row = rows.get(y);
      if (row) { if (x < row[0]) row[0] = x; if (x > row[1]) row[1] = x; } else rows.set(y, [x, x]);
      const visit = next => { if (!reach[next] && !seen[next]) { seen[next] = 1; queue[tail++] = next; } };
      if (x > 0) visit(index - 1);
      if (x < w - 1) visit(index + 1);
      if (y > 0) visit(index - w);
      if (y < h - 1) visit(index + w);
    }
    if (size > bestSize) { bestSize = size; bestPoints = [...rows.entries()].flatMap(([y, [lo, hi]]) => [[lo, y], [hi, y]]); }
  }
  if (bestPoints.length < 4) return null;

  const hull = convexHull(bestPoints);
  const reduced = hull.length > 44 ? simplify([...hull, hull[0]], 1.2).slice(0, -1) : hull;
  const quad = maxAreaQuad(reduced);
  if (!quad) return null;
  const ratio = bestSize / (w * h);
  if (ratio < 0.12) return null;
  return orderCorners(quad.map(([x, y]) => [x / scale, y / scale]));
}

/* ---------- 绘制 ---------- */

function clampAnchors() {
  const {width:w, height:h}=sourceCanvas;
  state.anchors = state.anchors.map(([x, y]) => [Math.min(w, Math.max(0, x)), Math.min(h, Math.max(0, y))]);
}

function drawSource() {
  const { image, anchors } = state;
  if (!image) return;
  sourceCtx.clearRect(0, 0, sourceCanvas.width, sourceCanvas.height);
  sourceCtx.putImageData(state.source, 0, 0);
  if (anchors.length !== 4) return;

  // 四边形之外压暗：先在离屏画布铺满半透明深色，再按四边形挖空。
  const shade = document.createElement('canvas');
  shade.width = sourceCanvas.width;
  shade.height = sourceCanvas.height;
  const shadeCtx = shade.getContext('2d');
  shadeCtx.fillStyle = 'rgba(36, 43, 43, 0.58)';
  shadeCtx.fillRect(0, 0, shade.width, shade.height);
  shadeCtx.globalCompositeOperation = 'destination-out';
  // 挖空必须用不透明色，否则只会把遮罩 alpha 乘到 (1 - 0.58)，四边形内仍残留压暗。
  shadeCtx.fillStyle = '#000';
  shadeCtx.beginPath();
  shadeCtx.moveTo(anchors[0][0], anchors[0][1]);
  for (let i = 1; i < 4; i += 1) shadeCtx.lineTo(anchors[i][0], anchors[i][1]);
  shadeCtx.closePath();
  shadeCtx.fill();
  sourceCtx.drawImage(shade, 0, 0);

  // 描边先垫一道纸白，深色封面上也能看清。
  const trace = () => {
    sourceCtx.beginPath();
    sourceCtx.moveTo(anchors[0][0], anchors[0][1]);
    for (let i = 1; i < 4; i += 1) sourceCtx.lineTo(anchors[i][0], anchors[i][1]);
    sourceCtx.closePath();
  };
  const width = Math.max(3, sourceCanvas.width / 240);
  sourceCtx.save();
  sourceCtx.lineJoin = 'round';
  sourceCtx.strokeStyle = 'rgba(250, 251, 249, 0.9)';
  sourceCtx.lineWidth = width * 2.2;
  trace();
  sourceCtx.stroke();
  sourceCtx.strokeStyle = '#314A62';
  sourceCtx.lineWidth = width;
  trace();
  sourceCtx.stroke();
  sourceCtx.restore();
}

function placeHandles() {
  const { image, anchors } = state;
  handles.forEach((handle, i) => {
    handle.hidden = !image || anchors.length !== 4;
    if (handle.hidden) return;
    handle.style.left = (anchors[i][0] / sourceCanvas.width * 100) + '%';
    handle.style.top = (anchors[i][1] / sourceCanvas.height * 100) + '%';
  });
}

const ranges = [...document.querySelectorAll('#corrections input[type=range]')];
let targetRatio=0;
const formats=[
  [2,3,'口袋本 100 × 150 mm'],[20,29,'大32开 140 × 203 mm'],
  [74,105,'A5 148 × 210 mm'],[37,52,'16开 185 × 260 mm'],
  [3,4,'画册 180 × 240 mm'],[4,5,'画册 200 × 250 mm'],[1,1,'方形']
];
for(const [w,h,title] of formats){
  const button=document.createElement('button');
  button.type='button';button.textContent=w+':'+h;
  button.title=title;button.setAttribute('aria-label',title+'，宽高比 '+button.textContent);
  if(w>=10||h>=10){
    button.classList.add('bk-long-ratio');
    button.replaceChildren(...[w,':',h].map(part=>{
      const span=document.createElement('span');
      span.textContent=part;
      if(part===':')span.className='bk-colon';
      return span;
    }));
  }
  button.style.aspectRatio=w+'/'+h;
  button.dataset.ratio=w/h;
  button.onclick=()=>{
    targetRatio=w/h;
    resetRanges('[data-stretch]');
    $('#corrections').dispatchEvent(new Event('change'));
  };
  $('.bk-ratios').append(button);
}
function configure(options={}) {
  targetRatio=options.targetRatio||0;
  $('#rectify').checked = options.rectify !== false;
  for (const slider of ranges) slider.value = options[slider.id] ?? slider.defaultValue;
}
function options() {
  return {targetRatio,rectify:$('#rectify').checked, ...Object.fromEntries(ranges.map(input=>[input.id,Number(input.value)]))};
}
function cutCanvas(limit) {
  const data = transformCover(state.source, state.anchors, options(), limit);
  const canvas = document.createElement('canvas');
  canvas.width=data.width;
  canvas.height=data.height;
  canvas.getContext('2d').putImageData(data,0,0);
  return canvas;
}
function redraw() {
  for(const button of $('.bk-ratios').children){
    const exact=targetRatio*Number($('#stretchX').value)/Number($('#stretchY').value);
    button.setAttribute('aria-pressed',Math.abs(exact-Number(button.dataset.ratio))<1e-6);
  }
  $('#perspective-controls').hidden = !$('#rectify').checked;
  for (const slider of ranges) {
    const value = slider.value + (slider.hasAttribute('data-stretch') ? '%' : slider.hasAttribute('data-perspective') ? '°' : '');
    slider.nextElementSibling.value = value;
    slider.setAttribute('aria-valuetext', value);
  }
  if (!state.image) return;
  clampAnchors();
  drawSource();
  placeHandles();
  try {
    const preview=cutCanvas(500);
    previewSlot.replaceChildren(preview);
    const {width,rows}=coverDimensions(state.anchors,options(),MAX_DIM);
    $('#readout').textContent = `原图 ${state.image.naturalWidth} × ${state.image.naturalHeight} px → 输出 ${width} × ${rows} px`;
  } catch(error) {
    previewSlot.replaceChildren();
    $('#readout').textContent=error.message;
  }
}
function resetRanges(selector) {
  for (const slider of ranges) {
    if (slider.matches(selector)) slider.value = slider.defaultValue;
  }
  redraw();
}
$('#reset-perspective').onclick = () => resetRanges('[data-perspective]');
$('#reset-stretch').onclick = () => {targetRatio=0;resetRanges('[data-stretch]');};
$('#neutral').onclick = () => resetRanges(':not([data-stretch], [data-perspective])');
$('#corrections').oninput=redraw;

function setImage(image, saved) {
  const scale=Math.min(1,MAX_DIM/Math.max(image.naturalWidth,image.naturalHeight));
  const w=sourceCanvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
  const h=sourceCanvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
  sourceCtx.drawImage(image,0,0,w,h);
  state.source=sourceCtx.getImageData(0,0,w,h);
  state.image=image;
  state.original=saved?.original;
  state.anchors=saved?.anchors || [[0,0],[w,0],[w,h],[0,h]];
  configure(saved?.options);
  $('#stage').style.setProperty('--source-ratio',w/h);
  $('#stage').hidden = false;
  for (const id of ['auto', 'reset', 'clear']) $('#' + id).disabled = false;
  redraw();
  historyControls?.reset();
}

/* ---------- 交互 ---------- */

function pointerToImage(event) {
  const rect = sourceCanvas.getBoundingClientRect();
  const { image } = state;
  return [
    (event.clientX - rect.left) / rect.width * sourceCanvas.width,
    (event.clientY - rect.top) / rect.height * sourceCanvas.height,
  ];
}

// Sample the original pixels, before drawing the crop overlay.
const loupe=document.createElement('canvas');
loupe.width=loupe.height=128;
loupe.className='bk-loupe';
loupe.hidden=true;
document.body.append(loupe);
function inspectCorner(index){
  const [x,y]=state.anchors[index];
  const rect=sourceCanvas.getBoundingClientRect();
  const scale=Math.min(8,Math.max(1,4*rect.width/sourceCanvas.width));
  const pen=loupe.getContext('2d');
  pen.fillStyle='#222';pen.fillRect(0,0,128,128);
  pen.imageSmoothingEnabled=false;
  pen.drawImage(state.image,64-x*scale,64-y*scale,sourceCanvas.width*scale,sourceCanvas.height*scale);
  for(const [color,width] of [['#0009',3],['white',1]]){
    pen.strokeStyle=color;pen.lineWidth=width;pen.beginPath();
    pen.moveTo(64,0);pen.lineTo(64,128);pen.moveTo(0,64);pen.lineTo(128,64);pen.stroke();
  }
  loupe.style.left=rect.left+x*rect.width/sourceCanvas.width<innerWidth/2?'auto':'14px';
  loupe.style.right=loupe.style.left==='auto'?'14px':'auto';
  loupe.hidden=false;
}
handles.forEach((handle, index) => {
  handle.addEventListener('pointerdown', event => {
    event.preventDefault();
    state.dragging = index;
    handle.classList.add('is-active');
    handle.setPointerCapture(event.pointerId);
    handle.focus();
    inspectCorner(index);
  });
  handle.addEventListener('pointermove', event => {
    if (state.dragging !== index) return;
    state.anchors[index] = pointerToImage(event);
    redraw();
    inspectCorner(index);
  });
  const release = event => {
    if (state.dragging !== index) return;
    state.dragging = -1;
    loupe.hidden=true;
    handle.classList.remove('is-active');
    if (handle.hasPointerCapture?.(event.pointerId)) handle.releasePointerCapture(event.pointerId);
  };
  handle.addEventListener('pointerup', release);
  handle.addEventListener('pointercancel', release);
  handle.addEventListener('lostpointercapture',release);
  handle.addEventListener('keydown', event => {
    const step = event.shiftKey ? 10 : 1;
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (!move) return;
    event.preventDefault();
    const [x, y] = state.anchors[index];
    state.anchors[index] = [x + move[0], y + move[1]];
    redraw();
  });
});

$('#pick').onclick = () => chooseCover(readImage);
fileInput.onchange = async () => {
  const file = fileInput.files?.[0];
  fileInput.value = '';
  await readImage(file);
};
document.addEventListener('paste',event=>{
  const file=[...event.clipboardData.files].find(f=>f.type.startsWith('image/'));
  if(file){event.preventDefault();readImage(file);}
});
const coverArea=$('.bk-cover');
coverArea.ondragover=event=>event.preventDefault();
coverArea.ondrop=event=>{event.preventDefault();readImage(event.dataTransfer.files[0]);};
let pendingImage=0;
async function readImage(file) {
  if (!file || $('#entry').inert || $('#entry').hidden) return;
  if(!/^image\/(png|jpeg|webp)$/.test(file.type))return fail('请使用 PNG、JPEG 或 WebP 图片。');
  const request=++pendingImage;
  fail('');
  $('#submit').disabled=true;
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if(request!==pendingImage)return;
    if(designer){
      designer.close();designer=null;
      historyControls=mountHistory();
    }
    setImage(image);
    if(bookId)$('#entry').elements.coverNote.value='';
    notice('');
  } catch {
    if(request===pendingImage)fail('无法读取这张图片，请换一张 PNG / JPEG / WebP。');
  } finally {
    URL.revokeObjectURL(url);
    if(request===pendingImage)$('#submit').disabled=false;
  }
};

$('#auto').onclick = () => {
  const quad = autoQuad(state.image);
  if (!quad) { fail('自动识别未找到明确的书本轮廓，请手动拖动四个锚点。'); return; }
  fail('');
  state.anchors = quad.map(([x,y])=>[x*sourceCanvas.width/state.image.naturalWidth,y*sourceCanvas.height/state.image.naturalHeight]);
  redraw();
};

$('#reset').onclick = () => {
  const {width:w, height:h}=sourceCanvas;
  state.anchors = [[0, 0], [w, 0], [w, h], [0, h]];
  redraw();
};

$('#clear').onclick = () => {
  state.image = state.source = state.original = null;
  state.anchors = [];
  $('#stage').hidden = true;
  for (const id of ['auto', 'reset', 'clear']) $('#' + id).disabled = true;
  previewSlot.replaceChildren(Object.assign(document.createElement('p'), { className: 'bk-empty', textContent: '等待裁切' }));
  $('#readout').textContent = '尚未选择图片';
  historyControls?.reset();
};

/* ---------- 导出 ---------- */

function toBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('封面导出失败'))), 'image/webp', WEBP_QUALITY);
  });
}

async function toBase64(blob) {
  const buffer = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < buffer.length; i += 0x8000) binary += String.fromCharCode.apply(null, buffer.subarray(i, i + 0x8000));
  return btoa(binary);
}

async function exportCover() {
  if (!state.image) return null;
  const { image, anchors } = state;
  if (anchors.length !== 4) throw new Error('请先设定封面的四个锚点');

  const original = document.createElement('canvas');
  const scale = Math.min(1, MAX_DIM / Math.max(image.naturalWidth, image.naturalHeight));
  original.width = Math.max(1,Math.round(image.naturalWidth * scale));
  original.height = Math.max(1,Math.round(image.naturalHeight * scale));
  original.getContext('2d').drawImage(image, 0, 0, original.width, original.height);

  const resized = cutCanvas(MAX_DIM);

  const slug = ($('#entry').elements.id.value || $('#entry').elements.foreign.value || $('#entry').elements.chinese.value || 'cover')
    .toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'cover';
  const name = `book-${slug}-${Date.now().toString(36)}.webp`;
  return {
    name,
    anchors: anchors.map(([x, y]) => [Math.round(x), Math.round(y)]),
    original: await toBase64(await toBlob(original)),
    cut: await toBase64(await toBlob(resized)),
  };
}

/* ---------- 表单 ---------- */

function addContributor(role = '', name = '') {
  const row = document.createElement('div');
  row.className = 'bk-row';
  const roleInput = Object.assign(document.createElement('input'), { type: 'text', value: role, maxLength: 20, placeholder: '角色', ariaLabel: '责任者角色' });
  const nameInput = Object.assign(document.createElement('input'), { type: 'text', value: name, maxLength: 120, placeholder: '姓名', ariaLabel: '责任者姓名' });
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'bk-icon-btn';
  remove.setAttribute('aria-label', '删除这一位责任者');
  remove.title = '删除这一位责任者';
  remove.innerHTML = lineIcon('trash');
  remove.onclick = () => row.remove();
  row.append(roleInput, nameInput, remove);
  $('#contributors').append(row);
}

$('#add-contributor').innerHTML = lineIcon('plus') + '<span>添加责任者</span>';
$('#add-contributor').onclick = () => addContributor();
$('#pick').innerHTML = lineIcon('upload');
$('#auto').innerHTML = lineIcon('crosshair');
$('#reset').innerHTML = lineIcon('crop');
$('#clear').innerHTML = lineIcon('trash');

for (const {id,name,kind,code} of authorities) {
  if(!['民族','支系','族群'].includes(kind))continue;
  const label = document.createElement('label');
  label.className = 'bk-chip';
  const box = Object.assign(document.createElement('input'), { type: 'checkbox', value:id, title:code });
  label.append(box, Object.assign(document.createElement('span'), { textContent: name }));
  $(kind==='族群'?'#groups':kind==='支系'?'#branches':'#ethnicities').append(label);
}

function readForm() {
  const form = $('#entry').elements;
  const lines = value => String(value || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const contributors = [...document.querySelectorAll('#contributors .bk-row')]
    .map(row => ({ role: row.children[0].value.trim(), name: row.children[1].value.trim() }))
    .filter(person => person.name);
  const toc = lines(form.toc.value).map(line => {
    const [title, level, page] = line.split(/[｜|]/).map(part => (part || '').trim());
    const item = { title };
    if (level && /^[1-3]$/.test(level)) item.level = Number(level);
    if (page) item.page = page;
    return item;
  });
  return {
    id: form.id.value.trim(),
    bookTitles: {
      chinese: form.chinese.value.trim(),
      foreign: form.foreign.value.trim(),
      subtitle: form.subtitle.value.trim(),
      language: form.language.value.trim(),
    },
    contributors,
    edition: {
      publisher: form.publisher.value.trim(),
      place: form.place.value.trim(),
      year: form.year.value.trim(),
      statement: form.statement.value.trim(),
      isbn: form.isbn.value.trim().split(/[\s/]+/).filter(Boolean),
      source: form.editionSource.value.trim(),
    },
    pages: form.pages.value.trim(),
    binding: form.binding.value.trim(),
    language: bookLanguages({language:form.bookLanguage.value}).map(l=>l.code||l.name).join('、'),
    series: form.series.value.trim(),
    ethnicities: [...document.querySelectorAll('#ethnicities input:checked,#branches input:checked')].map(box => box.value),
    culturalGroups: [...document.querySelectorAll('#groups input:checked')].map(box => box.value),
    introduction: {
      text: form.introduction.value.trim(),
      source: form.introductionSource.value.trim(),
      url: form.introductionUrl.value.trim(),
    },
    toc,
    tocSource: form.tocSource.value.trim(),
    coverNote: form.coverNote.value.trim(),
    sourceUrl: form.sourceUrl.value.trim(),
    notes: form.notes.value.trim(),
  };
}

$('#entry').onsubmit = async event => {
  event.preventDefault();
  fail('');
  const button = $('#submit');
  button.disabled = true;
  $('#entry').inert = true;
  try {
    if(bookId) {
      const upload = async data_base64 => (await api('/api/media','POST',{mime:'image/webp',data_base64})).path;
      let value;
      if(designer){
        const path=await upload(await toBase64(await toBlob(designer.canvas)));
        value={original:path,path,design:designer.design,note:'本站题签'};
      }else{
        const cover = await exportCover();
        if(!cover)throw new Error('请先选择一张封面图片');
        const [original,path] = await Promise.all([state.original||upload(cover.original),upload(cover.cut)]);
        value={original,path,anchors:cover.anchors,options:options(),note:$('#entry').elements.coverNote.value.trim()};
      }
      const changes = [[0,'cover',JSON.stringify(value)]];
      await api('/api/admin/section-edits','PUT',{id:coverKey(bookId),revision,changes});
      if(modal){parent.postMessage('cover-saved',location.origin);return;}
      location.replace('/#/asset/'+encodeURIComponent(bookId));
      return;
    }
    const payload = readForm();
    if (!payload.bookTitles.chinese && !payload.bookTitles.foreign) throw new Error('中文书名与外文书名至少填写一项');
    payload.cover = await exportCover();
    const result = await api('/api/admin/books', 'POST', payload);
    $('#entry').hidden = true;
    $('#result').hidden = false;
    $('#result-text').textContent = `《${result.record.title}》已写入档案，编号 ${result.record.id}` + (result.cover ? `，封面 ${result.cover.name} 已保存。` : '。');
    $('#result-link').href = '/#/asset/' + encodeURIComponent(result.record.id);
    notice('');
  } catch (error) {
    fail(error.message);
  } finally {
    $('#entry').inert = false;
    button.disabled = false;
  }
};

$('#again').onclick = () => {
  $('#entry').reset();
  $('#contributors').replaceChildren();
  $('#clear').onclick();
  $('#result').hidden = true;
  $('#entry').hidden = false;
};

// 独立编辑时复用新建书目的画布、控件和表单事件。
function mountCoverWorkspace(title) {
  const layout = $('#cover-workspace').content.cloneNode(true);
  const slot = selector => layout.querySelector(selector);
  slot('.bk-book-name').textContent = title;
  slot('.bk-book-name').title = title;
  slot('.bk-app-bar').append($('#entry .bk-actions'));
  slot('.bk-status').append($('#readout'), $('.bk-section:has(#cover-title) > .bk-hint'));
  const toolbar = $('.bk-toolbar');
  const caption = document.createElement('strong');
  caption.textContent = '原图';
  toolbar.prepend(caption);
  slot('.bk-original').prepend(toolbar);
  slot('.bk-fit').append($('#stage'), fileInput);
  slot('.bk-proof').append(previewSlot);
  const controls = $('#corrections');
  for (const [first, reset, label] of [
    ['rectify','reset-perspective',''], ['stretchY','reset-stretch','比例'], ['brightness','neutral','颜色']
  ]) {
    const heading = document.createElement('div');
    heading.className = 'bk-group-title';
    const row = $('#'+first).parentElement;
    (first==='stretchY'?$('.bk-ratios'):row).before(heading);
    if (label) heading.textContent = label;
    else heading.append(row);
    heading.append($('#'+reset));
  }
  slot('.bk-inspector').append(controls, $('#entry').elements.coverNote.parentElement);
  coverArea.replaceChildren(layout, $('#form-error'));
  $('#entry').prepend(coverArea);
  $('#cover-title').closest('section').hidden = true;
  document.body.classList.add('bk-editor');
}

/* ---------- 启动 ---------- */

try {
  const { user } = await api('/api/auth/session');
  if (!hasPermission(user,'content')) {
    $('#login').hidden = Boolean(user);
    notice(user ? '此账户没有编辑书目的权限。' : '请先登录管理员账户。');
  } else {
    notice('');
    if(bookId){
      const [bootstrap,rows]=await Promise.all([api('/api/library/bootstrap'),api('/api/section-edits?id='+encodeURIComponent(coverKey(bookId)))]);
      includeMapBooks(bootstrap.data);
      includePrintBook(bootstrap.data);
      const book=bootstrap.data.records.find(r=>r.id===bookId);
      if(!book || !isBookRecord({...book,tagIds:bootstrap.state?.records?.[bookId]?.tagIds||book.tagIds}))throw new Error('未找到书目条目');
      for(const section of document.querySelectorAll('.bk-section'))section.hidden=!section.contains($('#cover-title'));
      document.title=$('.page-title').textContent='编辑封面 · '+book.title;
      $('#submit').textContent='保存封面';
      $('#entry .bk-actions a').href='/#/asset/'+encodeURIComponent(bookId);
      const row=rows.find(r=>r.id===coverKey(bookId));
      const saved=savedCover(row);
      revision=row?.revision||0;
      $('#entry').elements.coverNote.value=saved?.note??book.coverNote??'';
      const path=saved?.original || book.media?.[0]?.path;
      const generated=saved?Boolean(saved.design):book.coverNote==='本站题签'||!path;
      mountCoverWorkspace(book.title);
      if(modal){
        const cancel=()=>parent.postMessage('cover-cancel',location.origin);
        $('#entry .bk-actions a').onclick=e=>{e.preventDefault();cancel();};
        document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#entry').inert)cancel();});
      }
      if(generated&&!uploading){
        designer=mountDesign(coverArea,book,saved?.design,()=>chooseCover(readImage));
      }else{
        historyControls=mountHistory();
      }
      if(uploading){
        window.addEventListener('message',function receive(e){
          if(e.origin!==location.origin||e.source!==parent||!(e.data?.file instanceof File))return;
          window.removeEventListener('message',receive);
          readImage(e.data.file);
        });
        parent.postMessage('cover-ready',location.origin);
      }else if(!designer&&path){
        try{
          const image=new Image();
          image.src=path;
          await image.decode();
          setImage(image,saved);
        }catch{fail('原图读取失败，请重新上传封面。');}
      }
    }else addContributor('著者', '');
    $('#entry').hidden = false;
  }
} catch (error) {
  notice(error.message);
}

// Snapshot the four corners and sliders at gesture boundaries, never the image.
function mountHistory(){
  const toolbar=document.createElement('div');
  toolbar.className='bk-history-bar';
  $('.bk-proof strong').append(toolbar);
  const button=(text,action)=>{
    const b=document.createElement('button');
    b.type='button';b.className='bk-history';b.textContent=text;
    b.onclick=action;toolbar.append(b);return b;
  };
  let steps=[],index=-1;
  const undo=button('撤销',()=>move(-1)),redo=button('重做',()=>move(1));
  function update(){
    undo.disabled=index<1;
    redo.disabled=index>=steps.length-1;
  }
  function remember(){
    if(!state.image)return;
    const next=JSON.stringify({anchors:state.anchors,options:options()});
    if(next===steps[index])return;
    steps.splice(index+1);
    steps.push(next);
    if(steps.length>40)steps.shift();
    index=steps.length-1;update();
  }
  function move(by){
    if(!steps[index+by])return;
    index+=by;
    const step=JSON.parse(steps[index]);
    state.anchors=step.anchors;configure(step.options);redraw();update();
  }
  for(const handle of handles){
    for(const type of ['lostpointercapture','keyup'])handle.addEventListener(type,remember);
  }
  $('#corrections').addEventListener('change',remember);
  for(const id of ['auto','reset','reset-perspective','reset-stretch','neutral']){
    $('#'+id).addEventListener('click',remember);
  }
  document.addEventListener('keydown',e=>{
    if(!(e.ctrlKey||e.metaKey)||e.target.matches('input:not([type=range]),textarea,[contenteditable]'))return;
    const key=e.key.toLowerCase();
    if(key==='z'||key==='y'){
      e.preventDefault();move(key==='y'||e.shiftKey?1:-1);
    }
  });
  update();
  return {reset(){steps=[];index=-1;remember();update();}};
}
