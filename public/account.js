import { hasPermission } from './library/account-permissions.js';
import { lineIcon } from './library/line-icons.js';
import './library/control-hint.js';
import { linkBackToWiki } from './library/wiki-return.js';
import { DEGREE_OPTIONS, searchUniversities } from './library/universities.js';
import { mountProfileInterests } from './library/profile-interests.js';
import { mountProfileShowcase } from './library/profile-showcase.js';
import { createProfileModelRig, mountProfileWardrobe } from './library/profile-wardrobe.js';

const IDENTITY_TAGS = ['学生', '学者', '手工艺从业者', '游戏美术', '独立工作室'];

linkBackToWiki(document.querySelector('.account-return'));

const form = document.querySelector('#credentials');
const message = document.querySelector('#message');
const home = document.querySelector('#profile');
const contributionsPage = document.querySelector('#contribution-list');
const profileStage = document.querySelector('#profile-stage');
const profileModelFigure = profileStage.closest('figure');
const avatarBtn = document.querySelector('#profile-avatar-btn');
const avatarImg = document.querySelector('#profile-avatar-img');
const avatarFallback = document.querySelector('.profile-avatar-fallback');
const wardrobeBtn = document.querySelector('#wardrobe-toggle');
const wardrobeDialog = document.querySelector('#wardrobe-dialog');
const identityTagsHost = document.querySelector('#identity-tags');
const passwordDialog = document.querySelector('#password-dialog');
const passwordForm = document.querySelector('#change-password');
const passwordStatus = document.querySelector('#password-status');

async function request(action, body) {
  const options = body
    ? { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    : { cache: 'no-store' };
  if(action==='profile'&&body?.wardrobe)options.keepalive=true;
  const response = await fetch('/api/auth/' + action, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || '账户请求失败');
  return result.user;
}

const registering = () => location.hash === '#register';
function showMode() {
  const register = registering();
  document.querySelector('.page-title').textContent = form.hidden ? '个人主页' : register ? '注册用户账户' : '用户登录';
  document.querySelector('#invite-field').hidden = !register;
  form.elements.invite.required = register;
  document.querySelector('#registration-name').hidden = !register;
  form.elements.username.disabled = !register;
  form.elements.username.required = register;
  form.elements.password.autocomplete = register ? 'new-password' : 'current-password';
  document.querySelector('#submit-account').textContent = register ? '注册' : '登录';
  const switcher = document.querySelector('#switch-account');
  switcher.textContent = register ? '已有账户，去登录' : '使用邀请码注册';
  switcher.href = register ? '#login' : '#register';
}

window.addEventListener('hashchange', () => { message.textContent = ''; renderAccountPage(); });

let profileUser = null;
let writes = Promise.resolve();
let noticeTimer = 0;
let pendingWardrobe = null;
let wardrobeSeq = 0;
let lastContributionsKey = '';
function showTransientMessage(text, duration = 2200) {
  clearTimeout(noticeTimer);
  message.textContent = text;
  if (text && duration > 0) {
    noticeTimer = setTimeout(() => { if (message.textContent === text) message.textContent = ''; }, duration);
  }
}

function updateFields(changes) {
  const uid = profileUser?.id;
  const sentWardrobeSeq = 'wardrobe' in changes ? wardrobeSeq : -1;
  const job = writes.then(async () => {
    if (!uid || uid !== profileUser?.id) throw new Error('请重新登录');
    const user = await request('profile', changes);
    if(sentWardrobeSeq===wardrobeSeq&&Object.keys(changes.wardrobe).some(key=>
      changes.wardrobe[key]!=null&&changes.wardrobe[key]!==''&&!Object.hasOwn(user.wardrobe||{},key))){
      throw new Error('部分装扮参数未能保存，请检查服务端版本。');
    }
    if (profileUser?.id === uid) {
      const merged = pendingWardrobe && sentWardrobeSeq !== wardrobeSeq
        ? { ...user, wardrobe: { ...pendingWardrobe } }
        : user;
      if (sentWardrobeSeq === wardrobeSeq) pendingWardrobe = null;
      display(merged);
    }
    return user;
  });
  writes = job.catch(() => {});
  return job;
}

// —— 圆形半身头像（裁剪半侧面半身快照 + 和谐暖纸背景） ——
function matchingBackground(ctx) {
  const pixels = ctx.getImageData(0, 0, 256, 256).data;
  const hues = Array(12).fill(0);
  for (let y = 2; y < 256; y += 5) for (let x = 2; x < 256; x += 5) {
    const i = 4 * (y * 256 + x);
    const [r, g, b, alpha] = pixels.subarray(i, i + 4);
    const max = Math.max(r, g, b), chroma = max - Math.min(r, g, b);
    if (alpha < 150 || chroma < 14 || max < 45) continue;
    const hue = max === r ? (g - b) / chroma : max === g ? 2 + (b - r) / chroma : 4 + (r - g) / chroma;
    hues[Math.round((hue + 6) * 2) % 12] += chroma * alpha;
  }
  const strongest = Math.max(...hues);
  const hue = strongest ? hues.indexOf(strongest) * 30 : 38;
  return `hsl(${hue} ${strongest ? 18 : 9}% 84%)`;
}

function captureAvatarJpeg(viewer) {
  const source = viewer?.captureFrame();
  if (!source) return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const side = Math.min(source.width, source.height);
  ctx.drawImage(source, (source.width - side) / 2, (source.height - side) / 2, side, side, 0, 0, 256, 256);
  ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = matchingBackground(ctx);
  ctx.fillRect(0, 0, 256, 256);
  return canvas.toDataURL('image/jpeg', 0.86);
}

let avatarBusy = false;
let initialCapturedFor = null;
function renderAvatarCircle(user) {
  const name = user?.username || user?.email?.split('@')[0] || '我';
  avatarFallback.textContent = name.slice(0, 1).toUpperCase();
  const src = user?.avatar || '';
  if (src) {
    if (avatarImg.getAttribute('src') !== src) avatarImg.src = src;
    avatarImg.hidden = false;
  } else {
    avatarImg.hidden = true;
    avatarImg.removeAttribute('src');
  }
}

async function captureAndSaveAvatar({ initial = false } = {}) {
  if (avatarBusy || !profileUser || !profileViewer?.state.modelReady) return;
  avatarBusy = true;
  avatarBtn.classList.add('is-busy');
  modelRig?.setFreezeLook(true);
  try {
    const dataUrl = captureAvatarJpeg(profileViewer);
    if (!dataUrl) return;
    await updateFields({ avatar: dataUrl, initialAvatar: initial });
    if (!initial) showTransientMessage('头像已更新', 1800);
  } catch (err) {
    if (!initial) showTransientMessage(err.message || '头像更新失败', 2800);
  } finally {
    modelRig?.setFreezeLook(false);
    avatarBusy = false;
    avatarBtn.classList.remove('is-busy');
  }
}

avatarBtn.onclick = () => {
  if (!profileViewer?.state.modelReady) {
    showTransientMessage('三维形象载入完成后即可更新头像', 2200);
    return;
  }
  void captureAndSaveAvatar({ initial: false });
};

// —— 右侧全身待机小人与节点样式换装 ——
let profileViewer = null;
let modelRig = null;
let wardrobeSaveTimer = 0;
let queuedWardrobe;
function flushWardrobe(){
  clearTimeout(wardrobeSaveTimer);
  const save=queuedWardrobe;
  queuedWardrobe=undefined;
  save?.();
}
wardrobeDialog.addEventListener('close',flushWardrobe);
wardrobeDialog.addEventListener('change',e=>{
  if(e.target.matches('[data-pw-color],[data-pw-range]'))flushWardrobe();
});
window.addEventListener('pagehide',flushWardrobe);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushWardrobe();});

const wardrobeUI = mountProfileWardrobe({
  button: wardrobeBtn,
  getViewer: () => profileViewer,
  getLayerParts: () => modelRig?.layerParts(),
  dialog: wardrobeDialog,
  stage: profileStage,
  homeHost: profileModelFigure,
  getState: () => profileUser?.wardrobe || {},
  isAdmin: () => profileUser?.role === 'admin',
  onChange(nextState, continuous=false) {
    const snapshot = { ...nextState };
    const look = profileUser?.workshopLook;
    if (look) {
      // Changing a wardrobe slot replaces only that workshop piece.
      for (const [slot,keys] of Object.entries({skirt:['bottom','bottomColor','pleatedPreset','garmentPreset','top'],
        bracelet:['bracelet'],necklace:['jewelry','necklacePreset'],pendant:['pendant','pendantPreset'],hand:['umbrella']})){
        if (keys.some(k=>snapshot[k]!==profileUser.wardrobe?.[k])) delete look[slot];
      }
    }
    modelRig?.apply(snapshot, { isAdmin: profileUser?.role === 'admin', user: profileUser });
    if (profileUser) profileUser.wardrobe = snapshot;
    pendingWardrobe = snapshot;
    const seq = ++wardrobeSeq;
    clearTimeout(wardrobeSaveTimer);
    queuedWardrobe = () => {
      void updateFields({ wardrobe: snapshot, ...(look ? {workshopLook:look} : {}) }).catch(err => {
        if (seq === wardrobeSeq) pendingWardrobe = null;
        showTransientMessage(err?.message || '形象装扮保存失败，请重试', 2800);
      });
    };
    if(continuous)wardrobeSaveTimer=setTimeout(flushWardrobe,350);
    else flushWardrobe();
  },
  onCaptureAvatar() {
    void captureAndSaveAvatar({ initial: false });
  },
});

const modelReadyObserver = new MutationObserver(() => {
  if (profileStage.dataset.modelReady === 'true' && profileUser && !profileUser.avatar && initialCapturedFor !== profileUser.id) {
    initialCapturedFor = profileUser.id;
    setTimeout(() => void captureAndSaveAvatar({ initial: true }), 180);
  }
});
modelReadyObserver.observe(profileStage, { attributes: true, attributeFilter: ['data-model-ready'] });

async function showModel(signedIn) {
  if (!signedIn) {
    modelRig?.dispose();
    modelRig = null;
    profileViewer?.cleanup();
    profileViewer = null;
    wardrobeUI.close();
    delete profileStage.dataset.modelReady;
    return;
  }
  const status = profileStage.nextElementSibling;
  try {
    const { mountViewer } = await import('./viewer.js');
    if (profileViewer || !profileUser || !profileStage.offsetWidth) return;
    status.textContent = '正在载入小人…';
    profileViewer = mountViewer(profileStage, {
      modelUrl: '/experience/profile-granddaughter.glb',
      allowStatic: false,
      staticPose: false,
      bustPortrait: false,
      initialYaw: -18,
      prepareModel(model) {
        modelRig?.dispose();
        modelRig = createProfileModelRig(model, {
          invalidate: () => profileViewer?.invalidate(),
          onError: () => showTransientMessage('部分服饰资源加载失败', 2400),
        });
        modelRig.apply(profileUser?.wardrobe || {}, { isAdmin: profileUser?.role === 'admin', user: profileUser });
      },
      onFrame(delta, _yaw, turn, meta) {
        return modelRig?.tickIdle(delta, meta?.paused, turn, meta?.reset) || false;
      },
      onError: () => { status.textContent = '个人形象载入失败，请刷新重试'; },
    });
  } catch {
    status.textContent = '无法显示三维形象，请检查浏览器的图形加速设置';
  }
}

// —— 兴趣主题词（多彩书签）与国别世界地图 ——
const interestsWidget = mountProfileInterests(document.querySelector('#profile-interests'), {
  getUser: () => profileUser,
  onSave: patch => updateFields(patch).catch(err => {
    showTransientMessage(err?.message || '保存失败，请稍后重试', 2800);
    throw err;
  }),
});

// —— 个人收藏与工坊作品陈列 ——
const showcaseWidget = mountProfileShowcase({
  favoritesHost: document.querySelector('#profile-favorites'),
  workshopHost: document.querySelector('#profile-workshop'),
  getUser: () => profileUser,
  onSave: patch => updateFields(patch).catch(err => {
    showTransientMessage(err?.message || '保存失败，请稍后重试', 2800);
    throw err;
  }),
});

// —— 首批身份标签 ——
// 默认只陈列已选中的胶囊；点「编辑」后才展开全部选项供点选。
const identityTagsEdit = document.querySelector('#identity-tags-edit');
let identityTagsEditing = false;

function renderIdentityTags(user) {
  if (!identityTagsHost) return;
  const active = new Set(Array.isArray(user?.identityTags) ? user.identityTags : []);
  identityTagsHost.replaceChildren();
  const tags = identityTagsEditing
    ? IDENTITY_TAGS
    : IDENTITY_TAGS.filter(tag => active.has(tag));
  if (!tags.length) {
    const none = document.createElement('span');
    none.className = 'profile-id-tag is-empty';
    none.textContent = '未选择';
    identityTagsHost.append(none);
  }
  for (const tag of tags) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'profile-id-tag';
    btn.textContent = tag;
    btn.setAttribute('aria-pressed', String(active.has(tag)));
    btn.onclick = () => {
      if (!profileUser) return;
      const next = active.has(tag)
        ? [...active].filter(t => t !== tag)
        : [...active, tag];
      void updateFields({ identityTags: next }).catch(err => showTransientMessage(err.message, 2600));
    };
    identityTagsHost.append(btn);
  }
  if (identityTagsEdit) identityTagsEdit.setAttribute('aria-expanded', String(identityTagsEditing));
}

identityTagsEdit?.addEventListener('click', () => {
  identityTagsEditing = !identityTagsEditing;
  renderIdentityTags(profileUser);
});

// —— 贡献列表 ——
let loadVersion = 0;
function contributionLink(row) {
  const anchor = document.createElement('a');
  const url = new URL(row.href, location.origin);
  if (url.origin !== location.origin || !url.hash.startsWith('#/')) throw new Error('无效词条地址');
  anchor.href = url.href;
  anchor.textContent = row.title;
  return anchor;
}

async function loadContributions(page, version) {
  const list = contributionsPage.querySelector('ul');
  const status = contributionsPage.querySelector('[role=status]');
  const rows = home.querySelectorAll('[data-latest]');
  list.replaceChildren();
  status.textContent = '正在读取贡献…';
  for (const row of rows) row.textContent = '正在读取…';
  try {
    const response = await fetch('/api/auth/contributions', { cache: 'no-store' });
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (version !== loadVersion) return;
    if (page === 'profile') {
      for (const row of rows) {
        const entries = data[row.dataset.latest];
        row.replaceChildren(entries.length ? contributionLink(entries[0]) : '暂无');
      }
    } else {
      for (const entry of data[page]) {
        const item = document.createElement('li');
        item.append(contributionLink(entry));
        list.append(item);
      }
      status.textContent = list.children.length ? '' : '暂无相关词条';
    }
  } catch {
    if (version !== loadVersion) return;
    for (const row of rows) row.textContent = '读取失败';
    status.textContent = '贡献记录读取失败，请刷新重试';
  }
}

function renderAccountPage() {
  showMode();
  const page = profileUser ? (['#created', '#revised'].includes(location.hash) ? location.hash.slice(1) : 'profile') : 'auth';
  home.hidden = page !== 'profile';
  contributionsPage.hidden = !['created', 'revised'].includes(page);
  void showModel(!home.hidden);
  const contribKey = `${profileUser?.id || ''}:${page}`;
  if (contribKey !== lastContributionsKey) {
    lastContributionsKey = contribKey;
    const version = ++loadVersion;
    import('./library/profile-review-count.js').then(({ syncReviewCount }) => {
      if (version === loadVersion) syncReviewCount(home.hidden ? null : profileUser);
    }).catch(() => { document.querySelector('#pending-review-count').hidden = true; });
    if (!contributionsPage.hidden || !home.hidden) void loadContributions(page, version);
  }
  if (!contributionsPage.hidden) {
    const name = profileUser.username || profileUser.email.split('@')[0];
    contributionsPage.querySelector('h1').textContent = name + (page === 'created' ? '创建的词条' : '修订的词条');
  }
  const title = page === 'auth'
    ? document.querySelector('.page-title').textContent
    : !contributionsPage.hidden
      ? contributionsPage.querySelector('h1').textContent
      : '个人主页';
  document.title = title + ' · W&W Wiki';
}

// —— 权限与管理员申请 ——
const applyAdmin = document.querySelector('#apply-admin');
const applicationStatus = document.querySelector('#application-status');
let submittingApplicationFor = null;
function showPermissions(user) {
  const staff = hasPermission(user, 'users');
  const content = hasPermission(user, 'content');
  const invites = hasPermission(user, 'invites');
  const reviews = hasPermission(user, 'reviews');
  document.querySelector('#admin-link').hidden = !(staff || content || invites);
  document.querySelector('#reviews-link').hidden = !reviews;
  const roles = [];
  if (staff) roles.push('站务管理员');
  else {
    if (content) roles.push('内容管理员');
    if (invites) roles.push('邀请码管理员');
    if (reviews) roles.push('验收管理员');
  }
  document.querySelector('#account-role').textContent = roles.join(' · ') || '用户';
  applyAdmin.hidden = !user || user.role === 'admin';
  applyAdmin.disabled = Boolean(user?.pendingAdminApplication || (user && submittingApplicationFor === user.id));
  applicationStatus.textContent = !applyAdmin.hidden && user?.pendingAdminApplication ? '申请待审核' : '';
}

applyAdmin.onclick = async () => {
  const user = profileUser;
  if (!user || applyAdmin.disabled || user.role === 'admin') return;
  submittingApplicationFor = user.id;
  applyAdmin.disabled = true;
  applicationStatus.textContent = '正在提交…';
  try {
    const response = await fetch('/api/admin-applications', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || '申请提交失败，请重试');
    if (profileUser?.id === user.id) {
      profileUser.pendingAdminApplication = true;
      showPermissions(profileUser);
    }
  } catch (error) {
    if (profileUser?.id === user.id) {
      applyAdmin.disabled = false;
      applicationStatus.textContent = error.message;
    }
  } finally { submittingApplicationFor = null; }
};

// —— 无布局抖动的行内编辑（绿色对勾保存，点空白处或切换编辑其他字段自动取消） ——
let activeEditorClose = null;
function closeActiveEditor() {
  if (activeEditorClose) {
    const fn = activeEditorClose;
    activeEditorClose = null;
    fn();
  }
}

document.addEventListener('pointerdown', event => {
  const editing = document.querySelector('.editable.editing');
  if (editing && !editing.contains(event.target)) closeActiveEditor();
});

const CHECK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';

function createUniversityCombobox(initialValue) {
  const wrap = document.createElement('div');
  wrap.className = 'uni-combobox';
  const input = document.createElement('input');
  input.name = 'university';
  input.type = 'text';
  input.maxLength = 120;
  input.autocomplete = 'off';
  input.placeholder = '高校名或代码（如 WHU）';
  input.setAttribute('aria-label', '大学');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');
  input.value = initialValue || '';

  const list = document.createElement('ul');
  list.className = 'uni-dropdown';
  list.setAttribute('role', 'listbox');
  list.hidden = true;

  let activeIndex = -1;
  let results = [];

  function closeList() {
    list.hidden = true;
    activeIndex = -1;
    input.setAttribute('aria-expanded', 'false');
  }

  function pick(item) {
    input.value = item.name;
    closeList();
    input.focus();
  }

  function updateList() {
    results = searchUniversities(input.value, 10);
    list.replaceChildren();
    activeIndex = -1;
    for (const item of results) {
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      const main = document.createElement('span');
      main.className = 'uni-main';
      const name = document.createElement('span');
      name.className = 'uni-name';
      name.textContent = item.name;
      const code = document.createElement('span');
      code.className = 'uni-code';
      code.textContent = item.code;
      main.append(name, code);
      const tag = document.createElement('span');
      tag.className = 'uni-tag';
      tag.textContent = item.tag;
      li.append(main, tag);
      li.onpointerdown = e => e.preventDefault();
      li.onclick = () => pick(item);
      list.append(li);
    }
    list.hidden = !results.length;
    input.setAttribute('aria-expanded', String(!list.hidden));
  }

  input.addEventListener('focus', updateList);
  input.addEventListener('input', updateList);
  input.addEventListener('keydown', e => {
    if (list.hidden) return;
    const items = [...list.children];
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIndex = (activeIndex + 1) % items.length;
      items.forEach((el, i) => el.setAttribute('aria-selected', String(i === activeIndex)));
      items[activeIndex]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIndex = activeIndex <= 0 ? items.length - 1 : activeIndex - 1;
      items.forEach((el, i) => el.setAttribute('aria-selected', String(i === activeIndex)));
      items[activeIndex]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && activeIndex >= 0 && results[activeIndex]) {
      e.preventDefault();
      pick(results[activeIndex]);
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      closeList();
    }
  });

  wrap.append(input, list);
  return { wrap, input };
}

const fieldNames = { username: '用户名', city: '城市', education: '学历' };
for (const row of document.querySelectorAll('[data-field]')) {
  const field = row.dataset.field;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'edit-icon';
  button.title = '编辑' + (fieldNames[field] || '');
  button.setAttribute('aria-label', button.title);
  button.innerHTML = lineIcon('pencil');
  row.append(button);

  button.onclick = () => {
    if (!profileUser) return;
    closeActiveEditor();

    const editor = document.createElement('form');
    editor.className = 'inline-editor';
    let focusTarget = null;

    if (field === 'education') {
      const select = document.createElement('select');
      select.name = 'degree';
      select.setAttribute('aria-label', '学位');
      const currentDegree = profileUser.degree || '';
      const hasPreset = DEGREE_OPTIONS.some(opt => opt.value === currentDegree);
      for (const opt of DEGREE_OPTIONS) select.add(new Option(opt.label, opt.value));
      if (currentDegree && !hasPreset) select.add(new Option(currentDegree, currentDegree));
      select.value = currentDegree;

      const combo = createUniversityCombobox(profileUser.university || '');
      editor.append(select, combo.wrap);
      focusTarget = combo.input;
    } else {
      const input = document.createElement('input');
      input.name = field;
      input.placeholder = fieldNames[field];
      input.setAttribute('aria-label', fieldNames[field]);
      input.maxLength = field === 'username' ? 48 : 80;
      input.required = field === 'username';
      input.value = profileUser[field] || '';
      editor.append(input);
      focusTarget = input;
    }

    const save = document.createElement('button');
    save.type = 'submit';
    save.className = 'inline-save-btn';
    save.title = '保存';
    save.setAttribute('aria-label', '保存');
    save.innerHTML = CHECK_ICON;
    editor.append(save);

    row.classList.add('editing');
    row.append(editor);
    focusTarget?.focus();
    if (focusTarget?.tagName === 'INPUT') focusTarget.select();

    const close = () => {
      editor.remove();
      row.classList.remove('editing');
      if (activeEditorClose === close) activeEditorClose = null;
    };
    activeEditorClose = close;

    editor.onkeydown = e => {
      if (e.key === 'Escape' && !save.disabled) {
        e.preventDefault();
        close();
      }
    };
    editor.onsubmit = async e => {
      e.preventDefault();
      save.disabled = true;
      try {
        await updateFields(Object.fromEntries(new FormData(editor)));
        close();
      } catch (error) {
        showTransientMessage(error.message, 2800);
        save.disabled = false;
      }
    };
  };
}

function display(user) {
  form.hidden = Boolean(user);
  form.closest('.account-leaf').hidden = Boolean(user);
  if (profileUser?.id !== user?.id) closeActiveEditor();
  profileUser = user;
  renderAccountPage();
  showPermissions(user);
  if (user) {
    document.querySelector('#profile-name').textContent = user.username || user.email.split('@')[0];
    document.querySelector('#home-city').textContent = user.city || '';
    document.querySelector('#home-education').textContent = [user.degree, user.university].filter(Boolean).join(' · ');
    document.querySelector('#identity').textContent = user.email;
    document.querySelector('#identifier').textContent = user.id;
    renderAvatarCircle(user);
    renderIdentityTags(user);
    wardrobeUI.sync(user.wardrobe || {});
    modelRig?.apply(user.wardrobe || {}, { isAdmin: user.role === 'admin', user });
    interestsWidget.refresh();
    showcaseWidget.refresh();
  }
}

try { display(await request('session')); } catch { message.textContent = '无法连接账户服务，请刷新重试'; }

form.onsubmit = async event => {
  event.preventDefault();
  try {
    display(await request(registering() ? 'register' : 'login', Object.fromEntries(new FormData(form))));
    form.reset();
    message.textContent = '';
  } catch (error) { message.textContent = error.message; }
};

document.querySelector('#logout').onclick = async () => {
  try {
    flushWardrobe();
    await writes;
    await request('logout', {});
    history.replaceState(null, '', '#login');
    display(null);
    message.textContent = '';
  } catch (error) { showTransientMessage(error.message, 2800); }
};

// —— 修改密码弹窗 ——
document.querySelector('#open-password-dialog').onclick = () => {
  passwordForm.reset();
  passwordStatus.textContent = '';
  passwordDialog.showModal();
};
document.querySelector('#close-password-dialog').onclick = () => passwordDialog.close();
passwordDialog.addEventListener('click', e => {
  if (e.target === passwordDialog) passwordDialog.close();
});
passwordForm.onsubmit = async event => {
  event.preventDefault();
  passwordStatus.textContent = '';
  const currentPassword = passwordForm.elements.currentPassword.value;
  const newPassword = passwordForm.elements.newPassword.value;
  const confirmPassword = passwordForm.elements.confirmPassword.value;
  if (newPassword !== confirmPassword) {
    passwordStatus.textContent = '两次输入的新密码不一致';
    return;
  }
  try {
    await request('password', { currentPassword, newPassword });
    passwordForm.reset();
    passwordDialog.close();
    showTransientMessage('密码已更新', 2200);
  } catch (error) {
    passwordStatus.textContent = error.message;
  }
};

// —— 登录页密码显示与邮箱联想 ——
const password = form.elements.password;
const eye = document.querySelector('#password-eye');
function revealPassword(visible) {
  password.type = visible ? 'text' : 'password';
  eye.setAttribute('aria-pressed', String(visible));
}
eye.onclick = () => revealPassword(password.type === 'password');
window.addEventListener('hashchange', () => revealPassword(false));
form.addEventListener('reset', () => revealPassword(false));

const email = form.elements.email;
const options = document.querySelector('#email-options');
let active = -1;
function closeOptions() {
  active = -1;
  options.hidden = true;
  email.setAttribute('aria-expanded', 'false');
  email.removeAttribute('aria-activedescendant');
}
function suggest() {
  closeOptions();
  options.replaceChildren();
  const parts = /^([^@\s]+)@([^@\s]*)$/.exec(email.value);
  if (!parts) return;
  const domains = ['qq.com', 'gmail.com', '163.com', '126.com', 'outlook.com'];
  for (const domain of domains.filter(name => name.startsWith(parts[2].toLowerCase()) && name !== parts[2].toLowerCase())) {
    const item = document.createElement('li');
    item.id = 'domain-' + options.childElementCount;
    item.setAttribute('role', 'option');
    item.textContent = parts[1] + '@' + domain;
    options.append(item);
  }
  options.hidden = !options.childElementCount;
  email.setAttribute('aria-expanded', String(!options.hidden));
}
function selectEmail(item) {
  email.value = item.textContent;
  email.focus();
  closeOptions();
}
email.addEventListener('input', suggest);
email.addEventListener('focus', suggest);
email.addEventListener('blur', closeOptions);
options.addEventListener('pointerdown', event => event.preventDefault());
options.addEventListener('click', event => {
  if (event.target.matches('[role=option]')) selectEmail(event.target);
});
email.addEventListener('keydown', event => {
  if (options.hidden) return;
  const items = [...options.children];
  if (event.key === 'Escape') closeOptions();
  else if (event.key === 'Enter' && active >= 0) selectEmail(items[active]);
  else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    active = event.key === 'ArrowDown' ? (active + 1) % items.length : (active <= 0 ? items.length - 1 : active - 1);
    items.forEach((item, i) => item.setAttribute('aria-selected', String(i === active)));
    email.setAttribute('aria-activedescendant', items[active].id);
  } else return;
  event.preventDefault();
});
