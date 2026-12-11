import {extractColors} from './extract.js';

const el = id => document.getElementById(id);
const canvas = el('source');
const ctx = canvas.getContext('2d', {willReadFrequently: true});
const embed = window.parent !== window && new URLSearchParams(location.search).get('embed') === '1';
const notify = message => { el('status').textContent = message; };
const send = message => parent.postMessage(message, location.origin);
let colors = [], selected = 0, request = 0, sourceImage = null;

function render() {
  const container = el('colors');
  container.replaceChildren(...colors.map((color, index) => {
    const btn = document.createElement('button');
    btn.style.backgroundColor = color;
    btn.title = color.toUpperCase();
    btn.setAttribute('aria-label', btn.title);
    btn.setAttribute('aria-pressed', index === selected);
    btn.onclick = () => {
      selected = index;
      updateSelection();
    };
    return btn;
  }));
  updateSelection();
}
function updateSelection() {
  const color = colors[selected];
  Array.from(el('colors').children).forEach((btn, index) => btn.setAttribute('aria-pressed', index === selected));
  el('count').textContent = colors.length + ' 色';
  el('hex').textContent = color?.toUpperCase() || '空色卡';
  el('edit').value = color || '#000000';
  for (const id of ['copy','download','png','save','remove','edit']) el(id).disabled = !color;
}
function extract() {
  const small = document.createElement('canvas');
  const scale = Math.min(1, 400 / Math.max(canvas.width, canvas.height));
  small.width = Math.max(1, Math.round(canvas.width * scale));
  small.height = Math.max(1, Math.round(canvas.height * scale));
  const mini = small.getContext('2d');
  mini.drawImage(canvas, 0, 0, small.width, small.height);
  colors = extractColors(mini.getImageData(0, 0, small.width, small.height).data, Number(el('limit').value));
  selected = 0;
  render();
  notify(colors.length ? '已按画面占比排列颜色。' : '图片完全透明。');
}
async function loadImage(url, name, {restore = false, asset = null} = {}) {
  const token = ++request;
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    if (request !== token) return;
    const scale = Math.min(1, 2048 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    sourceImage = asset;
    el('sourceName').textContent = name;
    if (restore) return;
    el('name').value = (name.replace(/\.[^.]+$/, '') + '配色').slice(0, 100);
    extract();
  } catch {
    if (request === token) notify('图片读取失败，请打开 PNG、JPEG 或 WebP 图片。');
  }
}
async function openFile(file) {
  if (!file) return;
  const url = URL.createObjectURL(file);
  try { await loadImage(url, file.name); } finally { URL.revokeObjectURL(url); }
}
el('file').onchange = event => { openFile(event.target.files[0]); event.target.value = ''; };
document.ondragover = event => event.preventDefault();
document.ondrop = event => { event.preventDefault(); openFile(event.dataTransfer.files[0]); };
canvas.onclick = event => {
  const bounds = canvas.getBoundingClientRect();
  const x = Math.min(canvas.width - 1, Math.floor((event.clientX - bounds.left) / bounds.width * canvas.width));
  const y = Math.min(canvas.height - 1, Math.floor((event.clientY - bounds.top) / bounds.height * canvas.height));
  const rgba = ctx.getImageData(x, y, 1, 1).data;
  if (!rgba[3]) return notify('这个位置完全透明。');
  const color = '#' + Array.from(rgba.slice(0, 3), n => n.toString(16).padStart(2,'0')).join('');
  if (!colors.includes(color)) {
    if (colors.length >= 512) return notify('色卡最多保存 512 色。');
    colors.push(color);
  }
  selected = colors.indexOf(color);
  render();
  notify('已选取 ' + color.toUpperCase());
};
for (const n of [4,8,12,16,20,24,32,40,48,64,80,96,128,160,200,256,320,384,448,512]) el('limit').add(new Option(n,n));
el('limit').value = '20';
el('extract').onclick = extract;
el('view').onclick = () => {
  const grid = el('colors').classList.toggle('grid');
  el('view').textContent = grid ? '条带视图' : '方格视图';
};
el('edit').onchange = event => {
  colors[selected] = event.target.value;
  colors = [...new Set(colors)];
  selected = colors.indexOf(event.target.value);
  render();
};
el('remove').onclick = () => { colors.splice(selected,1); selected = Math.max(0,selected-1); render(); };
el('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(colors[selected]); notify('已复制色值。'); }
  catch { notify('请选中右下角色值并复制。'); }
};
const payload = () => ({schema:'ww-color-set', version:1, colors:[...colors]});
el('download').onclick = () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(payload(),null,2)],{type:'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = (el('name').value.trim() || '配色卡') + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
};
el('png').onclick = () => {
  const image = document.createElement('canvas');
  const columns = Math.ceil(Math.sqrt(colors.length));
  image.width = columns * 80;
  image.height = Math.ceil(colors.length / columns) * 80;
  const brush = image.getContext('2d');
  colors.forEach((color, i) => {
    brush.fillStyle = color;
    brush.fillRect(i % columns * 80, Math.floor(i / columns) * 80, 80, 80);
  });
  const link = document.createElement('a');
  link.download = (el('name').value.trim() || '配色卡') + '.png';
  link.href = image.toDataURL('image/png');
  link.click();
};
el('save').hidden = !embed;
el('name').hidden = embed;
el('save').onclick = () => send({type:'ww-swatches-save',name:el('name').value.trim(),sourceImage, payload:payload()});

// A small woven sample gives the eyedropper a local image on first use.
canvas.width = 660; canvas.height = 440;
const yarns = ['#262b3c','#c77a62','#d8c1a4','#70978e','#e9d8aa','#88505a'];
const bands = [0,0,3,2,3,0,5,1,1,2,4,2,1,1,5,0,3,2,3,0];
for (let y = 0; y < 88; y++) {
  for (let x = 0; x < 132; x++) {
    const diamond = Math.abs((x % 32) - 16) + Math.abs((y % 32) - 16);
    const band = bands[(y + (diamond < 13 ? diamond : 0)) % bands.length];
    ctx.fillStyle = yarns[band];
    ctx.fillRect(x*5,y*5,5,5);
    ctx.fillStyle = (x+y)%2 ? '#ffffff18' : '#00000017';
    ctx.fillRect(x*5,y*5,4,2);
  }
}
extract();
if (embed) {
  window.addEventListener('message', ({origin, source, data}) => {
    if (origin !== location.origin || source !== parent || !data) return;
    if (data.type === 'ww-swatches-result') {
      if (data.ok && data.name) el('name').value = data.name;
      notify(data.message);
    }
    if (data.type === 'ww-swatches-load') {
      const values = data.payload?.colors;
      if (!Array.isArray(values) || !values.length || values.length > 512 || !values.every(c => /^#[0-9a-f]{6}$/i.test(c))) return;
      colors = [...new Set(values.map(c => c.toLowerCase()))];
      selected = 0;
      el('name').value = data.name;
      render();
      notify('已打开素材柜中的配色卡。');
      if (typeof data.sourceImage === 'string' && /^\/(assets|media)\//.test(data.sourceImage)) {
        loadImage(data.sourceImage, data.sourceName || '来源图', {restore:true, asset:data.sourceImage});
      }
    }
    if (data.type === 'ww-swatches-image' && typeof data.url === 'string') {
      const url = new URL(data.url, location.origin);
      if ((url.origin === location.origin && /^\/(assets|media)\//.test(url.pathname)) || /^data:image\/(png|jpeg|webp);base64,/i.test(data.url)) loadImage(url.href, data.name || '参考图', {asset:url.origin === location.origin ? url.pathname : null});
    }
  });
  send({type:'ww-swatches-ready'});
}
