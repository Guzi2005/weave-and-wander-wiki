import {previewModes} from './library/preview-actions.js';
import {startShelfSync} from './experience/shelf-sync.js';
import {decorateArchive} from './library/archive-badge.js';
import {authority,routeMapping,archiveRoute,gbPath,wnsPath} from './library/authority.js';
import {routeSystem} from './library/authority-systems.js';
import {loadMappings} from './library/authority-register.js';
import {renderExternalStandard,mountAuthority,mountSubjects,renderLanguage,renderGbStandard,renderWnsStandard} from './library/authority-view.js';
import {canonicalBookRoute} from './library/book-identifiers.js';
import {readNameLines,nameFieldLabel,nameFieldExample} from './library/web-reference.js';
import './library/control-hint.js';
import {lineIcon} from './library/line-icons.js';
import {assetImagePath} from '/library/asset-color-source.js';
import {hasPermission,readerUser} from './library/account-permissions.js';
import {mountViewSwitch} from './library/account-corner.js';
import {headRatio} from './library/head-scale.js';
import {retiredTopicRoutes} from './library/library-management.js';
import {readPageJSON} from './library/read-page-json.js';
import {mountPageHistory} from '/library/page-history.js';
import {mountEntryFavorite} from '/library/entry-favorite.js';
import {renderPractice,renderHome,renderGuide,renderContribute} from '/player-pages.js';
// W&W Wiki 前端：hash 路由 + 原生 DOM。所有记录字段经 textContent 渲染，不注入 HTML。
const cleanupViewer = handle => handle?.cleanup();
import { pickThumbMedia } from '/archive-layout.js';

const view = document.getElementById('view');
function showEntryBanner() {
  const banner = document.querySelector('.test-banner');
  if (!banner) return;

  const storageKey = 'ww.entry-banner.seen';
  try {
    if (sessionStorage.getItem(storageKey)) return;
    sessionStorage.setItem(storageKey, '1');
  } catch {
    // The banner still works when the browser blocks storage.
  }

  banner.addEventListener('animationend', () => { banner.hidden = true; }, {once: true});
  banner.hidden = false;
}

showEntryBanner();

import {linkToAccount,saveReadingPosition,restoreReadingPosition} from './library/wiki-return.js';

const staticExport = document.querySelector('meta[name="ww-public"]')?.content === 'true';
let currentUser = null;
let PUBLIC_SITE = true;
let canReview = false;
let accountLink = null;

function updateAccountLink(user) {
  if (!accountLink) return;
  accountLink.setAttribute('aria-label', user ? '个人主页' : '登录');
  accountLink.innerHTML = `<span class="account-reel" aria-hidden="true"><span class="account-track"><span>${lineIcon('needle')}</span><span>${user ? '我' : '登录'}</span></span></span>`;
}
function showAccountLink() {
  const account = document.createElement('a');
  account.className = 'wiki-account-link';
  linkToAccount(account);
  accountLink = account;
  updateAccountLink(currentUser);
  const header = document.querySelector('.site-header');
  const corner=document.createElement('div');
  corner.className='wiki-account-corner';
  corner.append(account);
  header.append(corner);
  const brand = header.querySelector('.brand');
  const portrait = matchMedia('(orientation:portrait)');
  function sizeAccountCorner() {
    const bounds = header.getBoundingClientRect();
    const height = portrait.matches ? brand.getBoundingClientRect().bottom - bounds.top : bounds.height;
    header.style.setProperty('--account-corner-size', height + 'px');
    header.style.setProperty('--account-border-top', getComputedStyle(header).borderTopWidth);
  }
  const cornerSize = new ResizeObserver(sizeAccountCorner);
  for (const element of [brand, header]) cornerSize.observe(element, {box:'border-box'});
  portrait.addEventListener('change', sizeAccountCorner);
}
showAccountLink();
document.documentElement.classList.add('public-site');
void import('/library/global-search.js').then(({mountGlobalSearch}) => mountGlobalSearch()).catch(console.error);

let reviewTools;
function applyReader(user){
  currentUser=user??null;
  PUBLIC_SITE=staticExport||!hasPermission(user,'content');
  canReview=hasPermission(user,'reviews');
  document.documentElement.classList.toggle('public-site',PUBLIC_SITE);
  reviewTools?.abort();
  reviewTools=new AbortController();
  const {signal}=reviewTools;
  if(canReview)void import('./library/ai-reviews.js').then(({mountAiReviews})=>{
    if(!signal.aborted)mountAiReviews(view,signal);
  }).catch(console.error);
  void import('./library/content-origins.js').then(({mountContentOrigins})=>{
    if(!signal.aborted)mountContentOrigins(view,canReview,signal);
  }).catch(console.error);
}

const authReady = readPageJSON('/api/auth/session', {cache:'no-store'}, 3500)
  .then(result => result.user)
  .catch(() => undefined)
  .then(sessionUser => {
    const user=readerUser(sessionUser);
    applyReader(user);
    if(sessionUser!==undefined)startShelfSync(sessionUser,user!==sessionUser);
    updateAccountLink(sessionUser);
    mountViewSwitch(accountLink,sessionUser,async guest=>{
      if(currentUser)sessionUser=currentUser;
      applyReader(guest?null:sessionUser);
      startShelfSync(sessionUser,guest);
      const deck=view.querySelector('.deck-page.deck-directory');
      const detail={canEdit:hasPermission(currentUser,'content')};
      (deck||view).dispatchEvent(new CustomEvent('wiki-view-change',{bubbles:true,detail}));
      if(deck&&!view.inert){
        mountFavorites();
        return;
      }
      // Some routes generate different markup for editors. Rebuild only the
      // article and keep the surrounding page, history and reading position.
      saveReadingPosition(true);
      await route({switchView:true});
    });
    mountFavorites();
    // 发布时和资料库共用版本目录，避免著录候选表被加载成两个独立实例。
    // A direct practice visit needs no article edits. Mount them when leaving practice.
    function startEdits(){
      if(location.hash.split('?')[0]==='#/practice')return;
      window.removeEventListener('hashchange',startEdits);
      void import('/library/section-edits.js').then(({mountSectionEdits}) => mountSectionEdits(view, hasPermission(currentUser, 'content'))).catch(console.error);
    }
    window.addEventListener('hashchange',startEdits);
    startEdits();
    if (hasPermission(user, 'content') && /^#\/research\/(?:item\/|[^/]+\/entries\/)/.test(location.hash)) {
      void route();
    }
  });

function updateReaderProfile(user){
  if(currentUser?.id===user?.id)currentUser=user;
}
function mountFavorites(){
  mountEntryFavorite({view,getUser:()=>currentUser,setUser:updateReaderProfile});
}
const contentReady=()=>authReady.then(()=>hasPermission(currentUser,'content'));

let readingStylesLoaded = false;
function ensureReadingStyles() {
  if (readingStylesLoaded) return;
  readingStylesLoaded = true;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = document.querySelector('meta[name="ww-reading-css"]')?.content || '/library/article-reading.css';
  document.head.append(link);
}

let projectLibrary;
let libraryMode;
const libraries=new Map();
async function getProjectLibrary(){
  const [{createProjectLibrary},editable]=await Promise.all([import('/library/app-controller.js'),contentReady()]);
  const mode=editable?'editor':'reader';
  if(mode!==libraryMode){
    projectLibrary?.leave();
    libraryMode=mode;
    if(!libraries.has(mode))libraries.set(mode,createProjectLibrary(view,{
      readOnly:PUBLIC_SITE,canEditTags:editable
    }));
    projectLibrary=libraries.get(mode);
  }
  return projectLibrary;
}
mountPageHistory(view);
let activeViewer = null;
let activeExperience = null;
let leaveRelations;
let leaveAtlas,leaveProps;
// 路由令牌：异步渲染完成前若已切换路由，丢弃过期结果，避免旧视图覆盖新视图。
let routeToken = 0;

const CATEGORIES = ['服装', '饰品', '布艺', '玩具', '工具', '其他', '纹样', '待分类'];

// 档案记录 ↔ 游戏资产（GLB 模型）的已知映射。模型位于 /assets/models/。
let GAME_ASSETS = {};
async function loadAssets(){const data=await api('/assets/catalog.json');GAME_ASSETS=data.assets||{};}

function isStale(token) {
  return token !== routeToken;
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'text') node.textContent = value;
    else if (key === 'class') node.className = value;
    else if (key === 'for') node.htmlFor = value;
    else if (key === 'value') node.value = value;
    else if (key === 'checked') node.checked = Boolean(value);
    else node.setAttribute(key, value);
  }
  for (const child of [].concat(children)) {
    if (child == null) continue;
    node.append(child);
  }
  return node;
}

function safeImgSrc(path) {
  return typeof path === 'string' && /^\/(media|assets)\/[A-Za-z0-9._-]+$/.test(path) ? path : null;
}

// 缩略图允许 CSS object-position 聚焦裁切；详情主图不裁切，另附完整原图链接。
// 只取原始证据媒体；生成概念图不进入列表缩略位，避免冒充原图。
function thumb(item, className) {
  const media = pickThumbMedia(item.media);
  const src = media && safeImgSrc(media.path);
  const box = el('div', { class: className });
  if (src) {
    const img = el('img', { src, alt: media.label || item.title || '记录图像', loading:'lazy', decoding:'async' });
    const focus = media.focus || { x: 50, y: 50 };
    img.style.objectPosition = `${focus.x}% ${focus.y}%`;
    box.append(img);
  } else {
    box.append(el('span', { class: 'hint', text: '暂无图像' }));
  }
  const asset=GAME_ASSETS[item.id];
  if(asset?.cover && src){
    box.classList.add('cover-switch');
    const model = el('img', {src:asset.cover, alt:'', class:'model-cover', loading:'lazy'});
    model.onerror = () => model.remove();
    box.append(model);
  } else if (!src && asset?.cover) {
    box.replaceChildren(el('img', {src:asset.cover, alt:item.title + ' · 游戏模型', loading:'lazy'}));
  }
  return box;
}

async function api(path, options = {}) {
  if ((options.method || 'GET').toUpperCase() === 'GET' && !options.signal) return readPageJSON(path, options);
  const res = await fetch(path, options);
  let body = null;
  try { body = await res.json(); } catch { /* 非 JSON 响应 */ }
  if (!res.ok) {
    throw new Error((body && body.error) || `请求失败（${res.status}）`);
  }
  if (/^\/api\/(research|records|library|relations|admin\/section-edits)(\/|$)/.test(path) && !['GET','HEAD'].includes((options.method||'GET').toUpperCase())) {
    if(body?.resource&&path.startsWith('/api/research'))projectLibrary?.updateResearch(body.resource);
    try { localStorage.setItem('ww-catalog-change',String(Date.now())); } catch { /* 后台回到前台时也会重新读取 */ }
  }
  return body;
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('读取文件失败'));
    reader.readAsDataURL(file);
  });
}

function tag(text, extraClass = '') {
  return el('span', { class: `tag ${extraClass}`, text });
}

function questionStateTags(q) {
  const tags = [q.status === 'approved' ? tag('已审定', 'q-approved') : tag('草稿', 'q-draft')];
  if (q.needs_review) tags.push(tag('需复核：记录已变更', 'q-stale'));
  return tags;
}

let pendingNav;
function setNavCurrent(name) {
  if(view.getAttribute('aria-busy')==='true'){pendingNav=name;return;}
  document.querySelectorAll('[data-nav]').forEach((a) => {
    if (a.dataset.nav === name) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

function field(labelText, control) {
  return el('div', { class: 'form-field' }, [el('label', { for: control.id, text: labelText }), control]);
}

function renderRouteError(err) {
  const refresh = el('button', {type:'button', class:'btn', text:'刷新本页'});
  refresh.onclick = () => location.reload();
  view.replaceChildren(
    el('h1', { class: 'page-title', text: '页面加载失败' }),
    el('div', { class: 'panel route-error' }, [
      el('p', { text: err.message }),
      refresh,
      el('a', { class: 'btn btn-quiet', href: '#/archive', text: '返回资料库' }),
    ]),
  );
}

// 卡片文案只保留名称与考证状态；ID 与文化归属模板文案移至详情页。
function atlasImage(record, thumbClass, linkClass = '') {
  const model = GAME_ASSETS[record.id]?.model;
  const action = model ? '预览模型' : '查看档案';
  const href = model ? '#/workshop?model=' + encodeURIComponent(model) : '#/record/' + encodeURIComponent(record.id);
  const image = thumb(record, thumbClass);
  const cue = model && !pickThumbMedia(record.media) ? '模型图 · 3D' : model ? '3D' : '档案';
  image.append(el('span', {class:'atlas-action', text:cue}));
  return el('a', {class:'atlas-image ' + linkClass, href, 'aria-label':action + ' · ' + record.title}, [image]);
}

function articleLink(record, classes) {
  return el('a', {class:'atlas-caption ' + classes, href:'#/record/' + encodeURIComponent(record.id), text:record.title});
}

function recordCard(record) {
  return el('article', {class:'card'}, [
    atlasImage(record, 'card-thumb'),
    el('div', {class:'card-body'}, [articleLink(record, 'card-title')]),
  ]);
}

function ensembleCard({record, components}) {
  return el('article', {class:'card card-ensemble'}, [
    atlasImage(record, 'card-thumb ensemble-whole-thumb', 'ensemble-whole'),
    el('div', {class:'ensemble-side'}, [
      articleLink(record, 'ensemble-title card-title'),
      el('div', {class:'ensemble-components'}, components.map(component =>
        el('div', {class:'ensemble-component', 'data-record-id':component.id}, [
          atlasImage(component, 'component-thumb'),
          articleLink(component, 'component-title'),
        ])
      )),
    ]),
  ]);
}

// ---------- 快速收录 ----------
function renderIntake() {
  setNavCurrent('intake');
  const fileInput = el('input', { type: 'file', id: 'i-file', accept: 'image/png,image/jpeg,image/gif,image/webp' });
  const urlInput = el('input', { type: 'url', id: 'i-url', placeholder: 'https://…（无出处请留空）' });
  const titleInput = el('input', { type: 'text', id: 'i-title', placeholder: '描述性暂名，可留空' });
  const namesInput = el('textarea',{id:'i-names',rows:2,placeholder:nameFieldExample});
  const catSel = el('select', { id: 'i-category' },
    ['待分类', ...CATEGORIES.filter((c) => c !== '待分类')].map((c) => el('option', { value: c, text: c })));
  const notesInput = el('textarea', { id: 'i-notes', placeholder: '随手记：来源线索、可见内容、待办…' });
  const msg = el('span', { class: 'form-msg', role: 'status' });
  const submitBtn = el('button', { class: 'btn', type: 'button', text: '收录' });
  const tools=el('button',{class:'btn btn-quiet',type:'button',text:'编辑图片'});
  tools.hidden=true;
  fileInput.onchange=()=>{tools.hidden=!fileInput.files.length||fileInput.files[0].type==='image/gif';};
  tools.onclick=async()=>{
    const {editImage}=await import('./library/image-tools.js');
    const url=URL.createObjectURL(fileInput.files[0]);
    try{
      await editImage(url,file=>{
        const transfer=new DataTransfer();
        transfer.items.add(file);
        fileInput.files=transfer.files;
      },msg);
    }finally{URL.revokeObjectURL(url);}
  };

  submitBtn.addEventListener('click', async () => {
    msg.className = 'form-msg';
    msg.textContent = '提交中…';
    submitBtn.disabled = true;
    try {
      const names=readNameLines(namesInput.value);
      const media = [];
      const file = fileInput.files && fileInput.files[0];
      if (file) {
        if (file.size > 8 * 1024 * 1024) throw new Error('图片超过 8MB 上限');
        const dataUrl = await readFileAsDataURL(file);
        const base64 = String(dataUrl).split(',')[1];
        const saved = await api('/api/media', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data_base64: base64, mime: file.type }),
        });
        media.push({ path: saved.path, role: 'source', label: file.name.slice(0, 120), focus: { x: 50, y: 50 } });
      }
      const { record } = await api('/api/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: titleInput.value,
          names,
          category: catSel.value,
          notes: notesInput.value,
          source_url: urlInput.value,
          media,
        }),
      });
      msg.classList.add('ok');
      msg.textContent = `已收录为 ${record.id}，正在打开…`;
      location.hash = `#/record/${encodeURIComponent(record.id)}`;
    } catch (err) {
      msg.classList.add('err');
      msg.textContent = err.message;
    } finally {
      submitBtn.disabled = false;
    }
  });

  view.replaceChildren(
    el('h1', { class: 'page-title', text: '快速收录' }),
    el('a', { class: 'btn btn-quiet', href: '/admin-ai.html', text: '用 AI 整理关联条目' }),
    el('p', { class: 'page-sub', text: '最小输入是一张图或一个链接；其余字段可以之后补。不为了通过校验伪造网址。' }),
    el('div', { class: 'intake-form' }, [
      field('图片（可选，PNG/JPEG/GIF/WebP，≤8MB）', fileInput),tools,
      field('来源网址（可选）', urlInput),
      field('暂名（可选）', titleInput),
      field(nameFieldLabel,namesInput),
      field('大体类别', catSel),
      field('笔记（可选）', notesInput),
      el('div', { class: 'form-actions' }, [submitBtn, msg]),
    ]),
  );
}

// ---------- 工坊 ----------


async function renderWorkshop(params, token) {
  function section(title, children, open = true) {
    return el('details', { class: 'section', ...(open ? { open: '' } : {}) }, [
      el('summary', { text: title }),
      el('div', { class: 'section-body' }, children),
    ]);
  }
  const {mountViewer}=await import('/viewer.js');
  if(isStale(token))return;
  await loadAssets();
  if(isStale(token))return;
  const WORKSHOP_MODELS=Object.values(GAME_ASSETS).map(a=>[a.model,a.label]);
  if(!WORKSHOP_MODELS.length){view.replaceChildren(el('p',{text:'尚无数字资产。'}));return;}
  setNavCurrent('workshop');

  const requested = params.get('model');
  const initialModel = WORKSHOP_MODELS.some(([v]) => v === requested) ? requested : WORKSHOP_MODELS[0][0];

  const refImg = el('div');

  const modelSel = el('select', { id: 'asset-model' },
    WORKSHOP_MODELS.map(([v, label]) => el('option', { value: v, text: label })));
  modelSel.value = initialModel;
  const waistEditor = el('a', { href: '#/asset/node-waist-band', text: '编辑白色腰带' });

  const viewerBox = el('div', { id: 'model-viewer', class: 'model-viewer' });

  const modeSel = el('select', { id: 'motion-mode', 'aria-label': '动作模式' },
    previewModes.map(([value,text])=>el('option',{value,text})));
  const paceInput = el('input', { type: 'range', id: 'pace', min: '0.25', max: '2', step: '0.05', value: '1' });
  const paceOut = el('output', { text: '1.00×' });
  const pauseBtn = el('button', { id: 'pause-motion', class: 'btn btn-quiet', type: 'button', text: '暂停动作' });
  const replayBtn = el('button', { id: 'replay-motion', class: 'btn btn-quiet', type: 'button', text: '重播动作' });
  const stepBtn = el('button', { id: 'step-motion', class: 'btn btn-quiet', type: 'button', text: '单步 1/60 秒' });
  const resetBtn = el('button', { id: 'reset-view', class: 'btn btn-quiet', type: 'button', text: '重置视图' });
  const progressInput = el('input', { id: 'motion-progress', type: 'range', min: '0', max: '1', step: '0.001', value: '0' });
  const statusLine = el('p', { id: 'motion-status', class: 'motion-status', role: 'status', text: '' });

  // 情境分组：行走节奏仅在行走模式显示。
  // 查看器对 #motion-mode 的 change 有自己的状态监听；这里只切换分组可见性，
  // 节奏预设按钮会让查看器把模式切到 walk，因此点击后同步显示节奏组。
  function syncModeGroups(mode) {
    paceGroup.hidden = mode !== 'walk';
  }

  // 节奏预设：写入 #pace 并派发 input，由查看器统一响应。
  const pacePresets = el('div', { class: 'seg-row', role: 'group', 'aria-label': '节奏预设' },
    [['0.55', '慢速'], ['1', '常速'], ['1.65', '快速']].map(([pace, label]) => {
      const btn = el('button', { type: 'button', class: 'seg-btn', 'data-pace': pace, text: label });
      btn.addEventListener('click', () => {
        paceInput.value = pace;
        paceInput.dispatchEvent(new Event('input'));
        syncModeGroups('walk');
      });
      return btn;
    }));

  const paceGroup = el('div', { class: 'mode-group', 'data-mode-group': 'walk' }, [
    el('label', { for: 'pace', text: '行走节奏（0.25–2 倍）' }),
    el('div', { class: 'control-row' }, [paceInput, paceOut]),
    pacePresets,
  ]);
  syncModeGroups(modeSel.value);
  modeSel.addEventListener('change', () => syncModeGroups(modeSel.value));

  // 视角预设：在容器上记录 data-angle 并派发 viewer-angle 事件，供查看器实现接管。
  const anglePresets = el('div', { class: 'seg-row', role: 'group', 'aria-label': '视角预设' },
    [['0', '正面'], ['90', '侧面'], ['180', '背面']].map(([angle, label], i) => {
      const btn = el('button', { type: 'button', class: 'seg-btn', 'data-angle': angle, text: label, 'aria-pressed': String(i === 0) });
      btn.addEventListener('click', () => {
        [...anglePresets.children].forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        viewerBox.dataset.angle = angle;
        viewerBox.dispatchEvent(new CustomEvent('viewer-angle', { bubbles: true, detail: { angle: Number(angle) } }));
      });
      return btn;
    }));
  viewerBox.dataset.angle = '0';

  // 珠串物理参数：写入容器 data 属性并派发事件，查看器同时监听控件
  // 本身，因此重挂载模型时也能从同一组输入恢复当前参数。
  const dampingInput = el('input', { type: 'range', id: 'physics-damping', min: '0.01', max: '0.16', step: '0.01', value: '0.08' });
  const dampingOut = el('output', { text: '0.08' });
  const gravityInput = el('input', { type: 'range', id: 'physics-gravity', min: '0.5', max: '1.5', step: '0.05', value: '1' });
  const gravityOut = el('output', { text: '1.00×' });
  const beadInput = el('input', { type: 'range', id: 'bead-size', min: '0.006', max: '0.012', step: '0.001', value: '0.008' });
  const beadOut = el('output', { text: headRatio(.008)+'x' });
  const resetPhysicsBtn = el('button', { id: 'reset-physics', class: 'btn btn-quiet', type: 'button', text: '重置物理参数' });

  function publishPhysics() {
    viewerBox.dataset.physicsDamping = dampingInput.value;
    viewerBox.dataset.physicsGravity = gravityInput.value;
    viewerBox.dataset.beadSize = beadInput.value;
    viewerBox.dispatchEvent(new CustomEvent('physics-params', {
      bubbles: true,
      detail: {
        damping: Number(dampingInput.value),
        gravity: Number(gravityInput.value),
        beadSize: Number(beadInput.value),
      },
    }));
  }
  dampingInput.addEventListener('input', () => { dampingOut.textContent = Number(dampingInput.value).toFixed(2); publishPhysics(); });
  gravityInput.addEventListener('input', () => { gravityOut.textContent = `${Number(gravityInput.value).toFixed(2)}×`; publishPhysics(); });
  beadInput.addEventListener('input', () => { beadOut.textContent = headRatio(beadInput.value)+'x'; publishPhysics(); });
  resetPhysicsBtn.addEventListener('click', () => {
    dampingInput.value = '0.08';
    gravityInput.value = '1';
    beadInput.value = '0.008';
    dampingOut.textContent = '0.08';
    gravityOut.textContent = '1.00×';
    beadOut.textContent = headRatio(.008)+'x';
    publishPhysics();
  });
  publishPhysics();

  view.replaceChildren(
    el('h1', { class: 'page-title', text: '数字工坊' }),

    el('div', { class: 'workshop-layout' }, [
      el('div', { class: 'panel workshop-stage' }, [
        el('h2', { text: '三维预览' }),
        field('资产模型', modelSel),
        waistEditor,
        viewerBox,
        el('div', { class: 'transport-bar' }, [
          el('div', { class: 'transport-timeline' }, [
            el('label', { for: 'motion-progress', text: '动作进度' }),
            progressInput,
          ]),
          pauseBtn,
          replayBtn,
          stepBtn,
        ]),
        statusLine,
        el('p', { class: 'hint', text: '坐下、躺下和原地起跳时可观察衣摆与身体的接触。单步检查惯性与接触；拖动进度会重新初始化饰物，连续播放才保留物理历史。' }),
      ]),
      el('aside', { class: 'workshop-side' }, [
        section('参考资料与出处', [
          refImg,
        ]),
        section('动作', [
          field('动作模式', modeSel),
          paceGroup,
        ]),
        section('视角', [
          el('label', { text: '视角预设' }),
          anglePresets,
          el('div', { class: 'form-actions' }, [resetBtn]),
        ]),
        section('珠串物理', [
          el('label', { for: 'physics-damping', text: '阻尼' }),
          el('div', { class: 'control-row' }, [dampingInput, dampingOut]),
          el('label', { for: 'physics-gravity', text: '重力倍率' }),
          el('div', { class: 'control-row' }, [gravityInput, gravityOut]),
          el('label', { for: 'bead-size', text: '珠径 / x' }),
          el('div', { class: 'control-row' }, [beadInput, beadOut]),
          el('div', { class: 'form-actions' }, [resetPhysicsBtn]),
          el('p', { class: 'hint', text: '珠串从头饰绕过肩头，垂在身前。播放动作可观察肩头两侧的珠串如何随重力落下。' }),
          el('p', { class: 'hint', text: '紫色米珠串属于头饰。几何参数在 Godot 原生研究台调节：珠径、重复单元、紧密度、辫冠、朝上头花及挂点；本页查看导出的模型。' }),
        ], false),
        el('div', { class: 'form-actions' }, [
          el('a', { class: 'btn btn-quiet', href: '#/node-styles', text: '发型节点样式对比' }),
          el('a', { class: 'btn btn-quiet', href: '#/motifs', text: 'motif 参数资产' }),
        ]),
      ]),
    ]),
  );

  let referenceRequest=0;
  async function showReference(model){
    const serial=++referenceRequest;
    const id=Object.keys(GAME_ASSETS).find(id=>GAME_ASSETS[id].model===model);
    refImg.replaceChildren();
    if(!id)return;
    try{const {record}=await api('/api/records/'+encodeURIComponent(id));
      if(isStale(token)||serial!==referenceRequest)return;
      const source = pickThumbMedia(record.media);
      const src = safeImgSrc(source?.path);
      const entry = el('a', {href:'#/record/'+encodeURIComponent(id),class:'workshop-source-link'}, [
        src ? el('img', {src, alt:source.label || record.title, class:'workshop-source-photo'}) : null,
        el('span', {text:'查看档案 · ' + record.title}),
      ]);
      refImg.append(entry);
    }catch{if(!isStale(token)&&serial===referenceRequest)refImg.append(el('p',{text:'关联资料暂不可用。'}));}
  }
  function mount(model) {
    waistEditor.hidden = !['mosuo_sash_001', 'mosuo_top_001'].includes(model);
    showReference(model);
    if (activeViewer) {
      cleanupViewer(activeViewer);
      activeViewer = null;
    }
    activeViewer = mountViewer(viewerBox, {
      modelUrl: `/assets/models/${model}.glb`,
      root: view,
      outputs: { pace: paceOut },
    });
  }

  modelSel.addEventListener('change', () => {
    history.replaceState(null, '', '#/workshop?model=' + encodeURIComponent(modelSel.value));
    mount(modelSel.value);
  });
  mount(initialModel);
}

// ---------- 路由 ----------
async function route({switchView=false}={}) {
  // A turn inside a mounted sticker book keeps its fullscreen element, scroll and controls.
  const turn=!switchView&&!view.inert&&view.querySelector('.sb-reader')?.turnTo?.(location.hash);
  if(turn)return turn;
  const token=++routeToken;
  if(!switchView)window.dispatchEvent(new Event('wiki-route-loading'));
  const routePath=location.hash.slice(1).split('?')[0];
  const registered=routeMapping(location.hash)||routeSystem(routePath)||/^\/id\/WW-/.test(routePath);
  const loaded=registered?await loadMappings():false;
  if(isStale(token))return;
  let canonical=archiveRoute(canonicalBookRoute(location.hash));
  if(/^#\/id\/WW-/i.test(canonical)){
    try{
      const {loadSiteIndex}=await import('./library/global-search.js');
      canonical=archiveRoute(canonical,await loadSiteIndex());
    }catch(err){
      if(!isStale(token)){
        renderRouteError(err);
        view.inert=false;
        view.removeAttribute('aria-busy');
        window.dispatchEvent(new Event('wiki-route-ready'));
      }
      return;
    }
    if(isStale(token))return;
  }
  if(canonical!==location.hash)history.replaceState(history.state,'',canonical);
  pendingNav=null;
  const withinWorldMap=projectLibrary?.updatesWorldMap(location.hash);
  const fade=!switchView&&!withinWorldMap && view.hasChildNodes() && view.getAttribute('aria-busy')!=='true' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!withinWorldMap){
    if(!switchView)view.setAttribute('aria-busy','true');
    view.inert=true;
  }
  if(fade)await new Promise(resolve=>setTimeout(resolve,150));
  if(isStale(token))return;
  leaveAtlas?.();leaveAtlas=null;
  leaveProps?.();leaveProps=null;
  leaveRelations?.();leaveRelations=null;
  activeExperience?.cleanup();activeExperience=null;

  if (activeViewer) {
    cleanupViewer(activeViewer);
    activeViewer = null;
  }
  const oldTopic = /^#\/culture\/([^?]+)(\?.*)?$/.exec(location.hash);
  const directory = oldTopic && retiredTopicRoutes.get(oldTopic[1]);
  if (directory) {
    location.replace(directory + (oldTopic[2] || ''));
    return;
  }
  const hash = location.hash || '#/';
  const [pathPart, queryPart] = hash.slice(1).split('?');
  const params = new URLSearchParams(queryPart || '');

  const isReading = pathPart==='/model-assets' || pathPart.startsWith('/model-assets/') || !!routeSystem(pathPart) || pathPart===wnsPath || pathPart===gbPath || (pathPart==='/assets' && params.get('type')==='images' && (!params.has('topic') || ['stamps','cards','illustrations'].includes(params.get('topic')) || (params.get('topic')==='tools' && params.get('category')==='textile-tools'))) || /^\/(?:asset|record|region|ethnic|culture)\/[^/]+/.test(pathPart) || /^\/research\/(?:item\/|[^/]+\/entries\/|techniques\/[^/]+\/)/.test(pathPart);
  view.classList.toggle('wiki-entry-reading', isReading);
  if (isReading) ensureReadingStyles();

  const needsAuth = pathPart.startsWith('/experience') || pathPart.startsWith('/research/') || pathPart === '/contribute' || pathPart === '/admin/reviews' || pathPart === '/intake' || pathPart === '/questions' || pathPart === '/contribute/library' || pathPart === '/research/edit' || pathPart.startsWith('/research/edit/') || params.has('review');
  if (needsAuth) {
    await authReady;
    if (isStale(token)) return;
  }

  const libraryPath=['/archive','/assets','/regions','/region','/ethnic','/culture','/asset','/record'].some(prefix=>pathPart===prefix||pathPart.startsWith(prefix+'/'))||(pathPart==='/contribute/library'&&!PUBLIC_SITE);
  if(!libraryPath)projectLibrary?.leave();
  const dispatch = async () => {
    const entry=authority('#'+pathPart);
    const system=routeSystem(pathPart);
    if(system){
      setNavCurrent('research');
      renderExternalStandard(view,el,system,params.get('code'),hasPermission(currentUser,'content'),loaded);
      return;
    }
    if(pathPart===gbPath||pathPart===wnsPath){
      setNavCurrent('research');
      (pathPart===wnsPath?renderWnsStandard:renderGbStandard)(view,el,params.get('code'));
      return;
    }
    if(entry?.kind==='语言'){
      setNavCurrent('research');
      ensureReadingStyles();
      renderLanguage(view,el,entry);
      return;
    }
    if(pathPart==='/culture/topic-costume-books'){
      location.replace('#/research/books');return;
    }
    if(pathPart==='/admin/reviews'){
      document.title='待验收 · W&W Wiki';
      if(!canReview){
        view.replaceChildren(el('h1',{class:'page-title',text:'待验收'}),el('p',{text:'此页面需要章节验收权限。'}),el('a',{href:'/account.html',text:'前往账户页'}));
        return;
      }
      const {renderPendingReviews}=await import('/library/review-queue.js');
      const page=await renderPendingReviews((await getProjectLibrary()).bookReviewEntries());
      if(!isStale(token))view.replaceChildren(page);
      return;
    }
    if(libraryPath){const library=await getProjectLibrary();if(!isStale(token))await library.render(hash,{switchView});return;}
    if (pathPart === '/' || pathPart === '') {
      renderHome({view,el,setNavCurrent});
    } else if(pathPart === '/relations'){
      const {renderRelationMap}=await import('/library/relation-map.js');
      if(!isStale(token))leaveRelations=await renderRelationMap({view,el,api,setNavCurrent,params,isStale,token,readOnly:PUBLIC_SITE});
    } else if(pathPart === '/atlas' || pathPart.startsWith('/atlas/')){
      const {renderAtlas}=await import('/atlas.js');
      if(!isStale(token)){
        const cleanup=await renderAtlas({view,el,api,setNavCurrent,params,pathPart,isStale,token,loadAssets,ensembleCard,recordCard});
        if(isStale(token))cleanup?.();else leaveAtlas=cleanup;
      }
    } else if (pathPart === '/research/metadata' || pathPart.startsWith('/research/metadata/')) {
      setNavCurrent('research');
      if (pathPart !== '/research/metadata') history.replaceState(history.state,'','#/research/metadata');
      const {renderMetadata} = await import('/library/metadata/reader.js');
      if (!isStale(token)) await renderMetadata({view,el,params,isStale,token});
    } else if(pathPart.startsWith('/research/techniques/entries/')){
      const {renderTechnique}=await import('/library/ich/yanchuan.js');
      if(!isStale(token)){renderTechnique({view,el,setNavCurrent,pathPart});mountAuthority(view,entry);}
    } else if(pathPart === '/research/calendar' || pathPart.startsWith('/research/calendar/')){
      const {renderCalendar}=await import('/library/calendar-pages.js');
      if(!isStale(token))await renderCalendar({view,el,api,setNavCurrent,params,pathPart,isStale,token});
    } else if(pathPart === '/research/techniques' || pathPart.startsWith('/research/techniques/')){
      const {renderHeritage}=await import('/library/ich/pages.js');
      if(!isStale(token))await renderHeritage({view,el,api,setNavCurrent,params,pathPart,isStale,token});
    } else if(pathPart === '/research' || pathPart.startsWith('/research/')){
      const {renderResearch}=await import('/research.js');
      if(!isStale(token))await renderResearch({view,el,api,setNavCurrent,params,pathPart,isStale,token,canEditComposition:hasPermission(currentUser,'content'),readOnly:!hasPermission(currentUser,'content')});
    } else if(pathPart === '/practice'){
      renderPractice({view,el,api,setNavCurrent,isStale,token,published:staticExport,canEdit:contentReady()});
    } else if(pathPart==='/model-assets'||pathPart.startsWith('/model-assets/')){
      setNavCurrent('guide');
      const {renderProps}=await import('/library/prop-pages.js');
      if(!isStale(token))leaveProps=renderProps(view,pathPart,params);
    } else if(pathPart === '/guide'){
      renderGuide({view,el,setNavCurrent,params});
    } else if(pathPart === '/experience/receipt'){
      location.replace('/experience/receipt/');
    } else if(pathPart === '/experience' || pathPart.startsWith('/experience/')){
      setNavCurrent('experience');
      const {mountExperience}=await import('/experience/desktop.js');
      if(isStale(token))return;
      activeExperience=mountExperience(view,{
        user:currentUser, onUserChange:updateReaderProfile,
        app:pathPart.split('/')[2]||'home', drawing:params.get('drawing'), skirtBands:params.get('bands'), preset:(params.get('preset')||'').trim().slice(0,40),
        sourceImage:assetImagePath(params.get('source')), sourceName:(params.get('name')||'').trim().slice(0,100),
        onNavigate:app=>{location.hash='#/experience/'+app;}
      });
    } else if(pathPart === '/contribute/library' && PUBLIC_SITE){
      setNavCurrent('contribute');view.replaceChildren(el('h1',{class:'page-title',text:'资料库管理'}),el('p',{text:'资料库管理请在本地工程中打开。'}),el('a',{href:'#/contribute',text:'返回参与共创'}));
    } else if(pathPart === '/questions' && hasPermission(currentUser,'content') && (PUBLIC_SITE||params.get('mode')==='stamp')){
      setNavCurrent('contribute');
      const {manageMasks}=await import('/library/practice-mask.js');
      if(!isStale(token))await manageMasks({view,el,api,isStale,token,params});
    } else if(pathPart === '/questions' && PUBLIC_SITE){
      setNavCurrent('contribute');view.replaceChildren(el('h1',{class:'page-title',text:'题库编辑'}),el('p',{text:'题库编辑请在本地工程中打开。'}),el('a',{href:'#/contribute',text:'返回参与共创'}));
    } else if(pathPart === '/contribute'){
      renderContribute({view,el,setNavCurrent,readOnly:!hasPermission(currentUser,'content')});
    } else if (pathPart === '/intake' && PUBLIC_SITE) {
      setNavCurrent('contribute');
      document.title='快速收录 · W&W Wiki';
      view.replaceChildren(el('h1',{class:'page-title',text:'快速收录'}),
        el('p',{text:'快速收录需要在本地工程中使用有内容编辑权限的管理员账户。'}),
        el('a',{href:'#/contribute',text:'返回参与共创'}));
    } else if (pathPart === '/intake') {
      renderIntake();
    } else if (pathPart === '/workshop') {
      await renderWorkshop(params,token);
    } else if (pathPart === '/node-styles') {
      const {renderNodeStyles}=await import('/node-styles.js');
      if(isStale(token))return;
      await renderNodeStyles(params, { view, el, tag, setNavCurrent, isStale, token });
    } else if (pathPart === '/motifs') {
      const {renderMotifs}=await import('/motifs.js');
      if(isStale(token))return;
      await renderMotifs(params, { view, el, tag, setNavCurrent, isStale, token });
    } else if (pathPart === '/questions' && !PUBLIC_SITE) {
      const {renderQuestions}=await import('/questions.js');
      if(isStale(token))return;
      await renderQuestions(params, { view, el, api, tag, field, setNavCurrent, questionStateTags, isStale, token });
    } else {
      document.title = '404 · W&W Wiki';
      view.replaceChildren(el('h1',{text:'404 · 页面未找到'}),el('a',{href:'#/',text:'返回首页'}));
    }
  };

  // 路由错误必须可见，不静默吞掉。
  await dispatch().catch((err) => {
    if (!isStale(token)) renderRouteError(err);
  });
  if(isStale(token))return;
  view.inert=false;
  view.removeAttribute('aria-busy');
  if(canReview && pathPart.startsWith('/asset/') && params.has('review')){
    const section=[...view.querySelectorAll('[data-ai-section]')].find(node=>node.dataset.aiSection===params.get('review'));
    if(section){
      if(section.matches('details'))section.open=true;
      section.tabIndex=-1;
      section.focus({preventScroll:true});
      section.scrollIntoView({block:'start'});
      const back=el('a',{href:'#/admin/reviews',class:'review-return',text:'返回待验收'});
      section.after(back);
    }
  }
  if(pendingNav)setNavCurrent(pendingNav);
  if(!libraryPath){
    decorateArchive(view,location.hash);
    mountSubjects(view,routeMapping(location.hash));
  }
  if(loaded&&routeMapping(location.hash)){
    void contentReady().then(async allowed=>{
      if(!allowed)return;
      const {mappingEditor}=await import('./library/authority-editor.js');
      if(!isStale(token))view.querySelector('[data-authority],dl.research-info')?.after(mappingEditor(el,routeMapping(location.hash)));
    }).catch(console.error);
  }
  mountFavorites();
  if(!switchView)window.dispatchEvent(new Event('wiki-route-ready'));
  restoreReadingPosition();
}

window.addEventListener('hashchange', route);
route();
