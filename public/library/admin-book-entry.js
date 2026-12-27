import {detectCover,snapCorner} from './cover-detect.js';
import {mountBookMatch,reviewMatches} from './admin-book-match.js';
import {bookLanguageOptions,bookLanguages} from './book-languages.js';
import { transformCover, coverDimensions, moveCoverEdge } from './book-cover-transform.js';
import {mountDesign} from './book-cover-design.js';
import {chooseCover} from './cover-upload.js';
import { savedCover, coverKey } from './book-cover-edits.js';
import {canonicalBookId,MERGED_BOOKS} from './book-identifiers.js';
import { includeMapBooks } from './map-sources.js';
import { includePrintBook } from './uyghur-print-book.js';
import { isBookRecord } from './book-subjects.js';
import { hasPermission } from './account-permissions.js';
import {lineIcon} from './line-icons.js';
import {authorities} from './authority.js';

const requestedId = new URLSearchParams(location.search).get('book');
const bookId = canonicalBookId(requestedId);
const coverId = MERGED_BOOKS.some(pair=>pair.copy===requestedId)?requestedId:bookId;
const modal=window.parent!==window && new URLSearchParams(location.search).has('modal');
const uploading=modal && new URLSearchParams(location.search).has('upload');
let designer,historyControls,bookMatch;
let revision = 0;
const $ = selector => document.querySelector(selector);
const MAX_DIM = 1600;
for(const {name,code} of bookLanguageOptions)document.querySelector('#book-language-codes').append(new Option(name,code));
const WEBP_QUALITY = 0.88;


const state = { image: null, anchors: [], dragging: null };
const sourceCanvas = $('#source');
const sourceCtx = sourceCanvas.getContext('2d');
const previewSlot = $('#preview-slot');
const handles = [...document.querySelectorAll('.bk-handle')];
const edges = [...document.querySelectorAll('.bk-edges line')];
const cropControls = [...handles, ...edges];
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
  if (!response.ok) throw Object.assign(new Error(result.error || '操作失败，请重试'),{matches:result.matches});
  return result;
}

// The canvas is only a view. Keep target anchors atomic for save and undo.
let worker, scan, frame, captionTimer;
const auto=$('#auto');
function caption(text='智能识别'){
  clearTimeout(captionTimer);
  auto.querySelector('span').textContent=text;
  if(text!=='智能识别'&&text!=='识别中…')captionTimer=setTimeout(()=>caption(),3200);
}
function interrupt(){
  if(scan)scan.pending=false;
  if(frame){
    cancelAnimationFrame(frame);frame=0;
    drawSource();placeHandles();
  }
}
function applyQuad(){
  const target=scan.choices[scan.index], from=state.anchors;
  interrupt();
  state.anchors=target.map(p=>p.slice());
  $('#rectify').checked=true;
  redraw();
  historyControls?.remember();
  caption(scan.choices.length>1?'方案 '+(scan.index+1)+' / '+scan.choices.length:'已识别');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const start=performance.now();
  function animate(now){
    const remain=Math.max(0,1-(now-start)/250)**3;
    const q=target.map((point,i)=>point.map((v,k)=>v+(from[i][k]-v)*remain));
    drawSource(q);placeHandles(q);
    frame=remain?requestAnimationFrame(animate):0;
  }
  animate(start);
}
function scanImage(automatic){
  worker?.terminate();
  const current=scan={pending:automatic,index:-1,choices:[]};
  const source=state.source;
  function done(result){
    if(scan!==current)return;
    worker?.terminate();worker=null;
    Object.assign(current,result);
    auto.disabled=false;
    if(!current.choices.length)return caption(automatic?'未找到边缘':'智能识别');
    if(current.pending&&current.safe&&!$('#entry').inert&&!$('#submit').disabled){
      current.index=0;
      applyQuad();
    }else caption(current.pending?'手选方案':'智能识别');
  }
  function fallback(){
    if(scan!==current)return;
    try{done(detectCover(source));}
    catch{done({choices:[],safe:false});}
  }
  auto.disabled=true;
  caption('识别中…');
  try{
    worker=new Worker(new URL('./cover-worker.js',import.meta.url),{type:'module'});
    worker.onmessage=e=>done(e.data);
    worker.onerror=e=>{e.preventDefault();fallback();};
    const data=source.data.slice();
    worker.postMessage({width:source.width,height:source.height,data},[data.buffer]);
  }catch{setTimeout(fallback,0);}
}
auto.onclick=()=>{
  if(!scan?.choices.length)return caption('未找到边缘');
  scan.index=(scan.index+1)%scan.choices.length;
  applyQuad();
};


function clampAnchors() {
  const {width:w, height:h}=sourceCanvas;
  state.anchors = state.anchors.map(([x, y]) => [Math.min(w, Math.max(0, x)), Math.min(h, Math.max(0, y))]);
}

function drawSource(anchors=state.anchors) {
  const { image } = state;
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

function placeHandles(anchors=state.anchors) {
  const { image } = state;
  const {width,height}=sourceCanvas;
  handles.forEach((handle, i) => {
    handle.hidden = !image || anchors.length !== 4;
    if (handle.hidden) return;
    const [x,y]=anchors[i], [u,v]=anchors[(i+1)%4];
    const edge=edges[i];
    handle.style.left = x/width*100+'%';
    handle.style.top = y/height*100+'%';
    edge.setAttribute('x1',handle.style.left);
    edge.setAttribute('y1',handle.style.top);
    edge.setAttribute('x2',u/width*100+'%');
    edge.setAttribute('y2',v/height*100+'%');
    edge.setAttribute('aria-valuemax',i%2?width:height);
    edge.setAttribute('aria-valuenow',Math.round((i%2?x+u:y+v)/2));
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
  bookMatch?.schedule();
}
function resetRanges(selector) {
  interrupt();
  for (const slider of ranges) {
    if (slider.matches(selector)) slider.value = slider.defaultValue;
  }
  redraw();
}
$('#reset-perspective').onclick = () => resetRanges('[data-perspective]');
$('#reset-stretch').onclick = () => {targetRatio=0;resetRanges('[data-stretch]');};
$('#neutral').onclick = () => resetRanges(':not([data-stretch], [data-perspective])');
$('#corrections').oninput=()=>{interrupt();redraw();};

function setImage(image, saved, automatic=false, uncut=null) {
  interrupt();
  const scale=Math.min(1,MAX_DIM/Math.max(image.naturalWidth,image.naturalHeight));
  const w=sourceCanvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
  const h=sourceCanvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
  sourceCtx.drawImage(image,0,0,w,h);
  state.source=sourceCtx.getImageData(0,0,w,h);
  state.image=image;
  state.original=saved?.cutout||saved?.original;
  state.uncut=uncut||(saved?.cutout?{path:saved.original}:null);
  state.anchors=saved?.anchors || [[0,0],[w,0],[w,h],[0,h]];
  configure(saved?.options);
  $('#stage').style.setProperty('--source-ratio',w/h);
  $('#stage').hidden = false;
  for (const id of ['auto', 'cutout', 'reset', 'clear']) $('#' + id).disabled = false;
  redraw();
  historyControls?.reset();
  scanImage(automatic);
}

/* ---------- 交互 ---------- */

function pointerToImage(event) {
  const rect = sourceCanvas.getBoundingClientRect();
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
cropControls.forEach((handle, i) => {
  const edge=i>=handles.length, index=i%4;
  const slide=(anchors,dx,dy)=>moveCoverEdge(anchors,index,dx,dy,sourceCanvas.width,sourceCanvas.height);
  const ownsDrag=event=>state.dragging?.handle===handle && state.dragging.pointerId===event.pointerId;
  handle.addEventListener('pointerdown', event => {
    if(!event.isPrimary || event.button!==0 || state.dragging)return;
    event.preventDefault();
    interrupt();
    state.dragging={handle,pointerId:event.pointerId,start:pointerToImage(event),anchors:state.anchors};
    handle.classList.add('is-active');
    handle.setPointerCapture(event.pointerId);
    handle.focus({preventScroll:true});
    if(!edge)inspectCorner(index);
  });
  handle.addEventListener('pointermove', event => {
    if(!ownsDrag(event))return;
    const point=pointerToImage(event);
    if(edge){
      const {anchors,start}=state.dragging;
      state.anchors=slide(anchors,point[0]-start[0],point[1]-start[1]);
      redraw();
      return;
    }
    const radius=7*sourceCanvas.width/sourceCanvas.getBoundingClientRect().width;
    state.anchors[index]=event.altKey?point:snapCorner(point,index,scan?.choices||[],radius);
    redraw();
    inspectCorner(index);
  });
  const release = event => {
    if(!ownsDrag(event))return;
    if(edge && event.type==='pointercancel'){
      state.anchors=state.dragging.anchors;
      redraw();
    }
    state.dragging=null;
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
    interrupt();
    if(edge)state.anchors=slide(state.anchors,...move);
    else{
      const [x, y] = state.anchors[index];
      state.anchors[index] = [x + move[0], y + move[1]];
    }
    redraw();
  });
});

// Work on the unwarped pixels so correcting the corners later does not resample the cutout.
function sourcePixels(source){
  const canvas=document.createElement('canvas');
  canvas.width=source.width;canvas.height=source.height;
  canvas.getContext('2d').putImageData(source,0,0);
  return canvas;
}
async function decodedImage(src){
  const image=new Image();
  image.src=src;
  try{await image.decode();return image;}
  finally{if(src.startsWith('blob:'))URL.revokeObjectURL(src);}
}
async function restoreBackground(){
  const original=state.uncut;
  if(!original)return;
  try{
    const image=original.image||await decodedImage(original.path);
    if(original===state.uncut)setImage(image,{original:original.path,anchors:state.anchors,options:options()});
  }catch{fail('无法读取抠图前的原图');}
}
$('#cutout').onclick=async()=>{
  interrupt();
  const source=state.source;
  if(!source)return;
  fail('');
  const button=$('#cutout');
  button.disabled=true;
  try{
    const {editImage}=await import('./image-tools.js');
    const blob=await new Promise(resolve=>sourcePixels(source).toBlob(resolve));
    if(source!==state.source)return;
    if(!blob)throw Error('无法生成封面预览');
    const url=URL.createObjectURL(blob);
    try{
      await editImage(url,async file=>{
        const image=await decodedImage(URL.createObjectURL(file));
        if(source!==state.source)throw Error('封面已更换，请重新抠图');
        if(image.naturalWidth!==source.width||image.naturalHeight!==source.height)
          throw Error('请还原裁切，在封面编辑页调整四角');
        const uncut=state.uncut||{image:state.image,path:state.original};
        setImage(image,{anchors:state.anchors,options:options()},false,uncut);
      },$('#form-error'),{cutout:true});
    }finally{URL.revokeObjectURL(url);}
  }catch{fail('无法打开抠图工具，请重试');}
  finally{button.disabled=!state.image;}
};

$('#pick').onclick = () => chooseCover(readImage);
fileInput.onchange = async () => {
  const file = fileInput.files?.[0];
  fileInput.value = '';
  await readImage(file);
};
document.addEventListener('paste',event=>{
  if(document.querySelector('dialog.image-tools[open]'))return;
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
  interrupt();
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
    setImage(image,null,true);
    if(bookId)$('#entry').elements.coverNote.value='';
    notice('');
  } catch {
    if(request===pendingImage)fail('无法读取这张图片，请换一张 PNG / JPEG / WebP。');
  } finally {
    URL.revokeObjectURL(url);
    if(request===pendingImage)$('#submit').disabled=false;
  }
};

$('#reset').onclick = () => {
  interrupt();
  if(scan)scan.index=-1;
  caption();
  const {width:w, height:h}=sourceCanvas;
  state.anchors = [[0, 0], [w, 0], [w, h], [0, h]];
  redraw();
};

$('#clear').onclick = () => {
  interrupt();worker?.terminate();worker=null;scan=null;caption();
  pendingImage++;$('#submit').disabled=false;
  state.image = state.source = state.original = state.uncut = null;
  state.anchors = [];
  $('#stage').hidden = true;
  for (const id of ['auto', 'cutout', 'reset', 'clear']) $('#' + id).disabled = true;
  previewSlot.replaceChildren(Object.assign(document.createElement('p'), { className: 'bk-empty', textContent: '等待裁切' }));
  $('#readout').textContent = '尚未选择图片';
  bookMatch?.schedule();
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
  const { anchors } = state;
  const image=state.uncut?.image||state.image;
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
  remove.onclick = () => {row.remove();bookMatch?.schedule();};
  row.append(roleInput, nameInput, remove);
  $('#contributors').append(row);
}

$('#add-contributor').innerHTML = lineIcon('plus') + '<span>添加责任者</span>';
$('#add-contributor').onclick = () => addContributor();
$('#pick').innerHTML = lineIcon('upload');
auto.innerHTML = lineIcon('crosshair')+'<span aria-live="polite">智能识别</span>';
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
      isbn: form.isbn.value.trim().split(/[\s/;,，；、]+/).filter(Boolean),
      source: form.editionSource.value.trim(),
    },
    pages: form.pages.value.trim(),
    binding: form.binding.value.trim(),
    language: bookLanguages({language:form.bookLanguage.value}).map(l=>l.code||l.name).join('、'),
    series: form.series.value.trim(),
    volume: form.volume.value.trim(),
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
  interrupt();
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
        const basePath=state.uncut?state.uncut.path:state.original;
        const [original,path] = await Promise.all([basePath||upload(cover.original),upload(cover.cut)]);
        value={original,path,anchors:cover.anchors,options:options(),note:$('#entry').elements.coverNote.value.trim()};
        if(state.uncut){
          value.cutout=state.original||await upload(await toBase64(await toBlob(sourcePixels(state.source))));
        }
      }
      const changes = [[0,'cover',JSON.stringify(value)]];
      await api('/api/admin/section-edits','PUT',{id:coverKey(coverId),revision,changes});
      if(modal){parent.postMessage('cover-saved',location.origin);return;}
      location.replace('/#/asset/'+encodeURIComponent(bookId));
      return;
    }
    const payload = readForm();
    if (!payload.bookTitles.chinese && !payload.bookTitles.foreign) throw new Error('中文书名与外文书名至少填写一项');
    payload.cover = await exportCover();
    let result;
    while(!result){
      try{result=await api('/api/admin/books','POST',payload);}
      catch(error){
        if(!error.matches?.length||error.matches.every(row=>payload.reviewedBooks?.includes(row.id)))throw error;
        if(!await reviewMatches(error.matches,payload))return;
        payload.reviewedBooks=error.matches.map(row=>row.id);
      }
    }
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
  addContributor('著者','');
  bookMatch.refresh();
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
      const [bootstrap,rows]=await Promise.all([api('/api/library/bootstrap'),api('/api/section-edits?id='+encodeURIComponent(coverKey(coverId)))]);
      includeMapBooks(bootstrap.data);
      includePrintBook(bootstrap.data);
      const book=bootstrap.data.records.find(r=>r.id===bookId);
      if(!book || !isBookRecord({...book,tagIds:bootstrap.state?.records?.[bookId]?.tagIds||book.tagIds}))throw new Error('未找到书目条目');
      for(const section of document.querySelectorAll('.bk-section'))section.hidden=!section.contains($('#cover-title'));
      document.title=$('.page-title').textContent='编辑封面 · '+book.title;
      $('#submit').textContent='保存封面';
      $('#entry .bk-actions a').href='/#/asset/'+encodeURIComponent(bookId);
      const row=rows.find(r=>r.id===coverKey(coverId));
      const saved=savedCover(row);
      revision=row?.revision||0;
      $('#entry').elements.coverNote.value=saved?.note??book.coverNote??'';
      const alternate=coverId!==bookId;
      const photo=alternate?book.media?.find(m=>m.coverId===coverId):book.media?.[0];
      const path=saved?.cutout || saved?.original || photo?.path;
      if(alternate&&!path)throw new Error('未找到原书影，请核对书目。');
      const generated=saved?Boolean(saved.design):book.coverNote==='本站题签'||!path;
      mountCoverWorkspace(book.title+(alternate?' · 实物封面':''));
      if(modal){
        const cancel=()=>parent.postMessage('cover-cancel',location.origin);
        $('#entry .bk-actions a').onclick=e=>{e.preventDefault();cancel();};
        document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&!$('#entry').inert)cancel();});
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
    }else {
      historyControls=mountHistory();
      addContributor('著者','');
      bookMatch=mountBookMatch($('#entry'),api,()=>state.uncut?.image||state.image);
    }
    $('#entry').hidden = false;
  }
} catch (error) {
  notice(error.message);
}

// Snapshot the four corners and sliders at gesture boundaries, never the image.
function mountHistory(){
  const toolbar=document.createElement('div');
  toolbar.className='bk-history-bar';
  ($('.bk-proof strong')||$('.bk-preview figcaption')).append(toolbar);
  const button=(text,action)=>{
    const b=document.createElement('button');
    b.type='button';b.className='bk-history';b.textContent=text;
    b.onclick=action;toolbar.append(b);return b;
  };
  let steps=[],index=-1;
  const undo=button('撤销',()=>move(-1)),redo=button('重做',()=>move(1));
  const uncut=button('还原背景',restoreBackground);
  function update(){
    uncut.hidden=!state.uncut;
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
    caption();
    if(scan)scan.index=-1;
    interrupt();
    index+=by;
    const step=JSON.parse(steps[index]);
    state.anchors=step.anchors;configure(step.options);redraw();update();
  }
  for(const handle of cropControls){
    for(const type of ['lostpointercapture','keyup'])handle.addEventListener(type,remember);
  }
  $('#corrections').addEventListener('change',remember);
  for(const id of ['reset','reset-perspective','reset-stretch','neutral']){
    $('#'+id).addEventListener('click',remember);
  }
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]'))return;
    if(!(e.ctrlKey||e.metaKey)||e.target.matches('input:not([type=range]),textarea,[contenteditable]'))return;
    const key=e.key.toLowerCase();
    if(key==='z'||key==='y'){
      e.preventDefault();move(key==='y'||e.shiftKey?1:-1);
    }
  });
  update();
  return {remember,reset(){steps=[];index=-1;remember();update();}};
}
