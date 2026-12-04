import {hasPermission} from './library/account-permissions.js';
import './library/control-hint.js';
import {linkBackToWiki} from './library/wiki-return.js';
linkBackToWiki(document.querySelector('.account-return'));
import {mountProfileAvatar} from './library/profile-avatar.js';
const form = document.querySelector('#credentials');
const message = document.querySelector('#message');
async function request(action, body) {
  const options = body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {};
  const response = await fetch('/api/auth/'+action, options);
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
function updateFields(changes) {
  const uid = profileUser?.id;
  const job = writes.then(async () => {
    if (!uid || uid !== profileUser?.id) throw new Error('请重新登录');
    const user = await request('profile',changes);
    if (profileUser?.id === uid) display(user);
    return user;
  });
  writes = job.catch(() => {});
  return job;
}
const profileStage = document.querySelector('#profile-stage');
let profileViewer;
async function showModel(signedIn) {
  if (!signedIn) {
    profileViewer?.cleanup();
    profileViewer = null;
    delete profileStage.dataset.modelReady;
    return;
  }
  const status = profileStage.nextElementSibling;
  try {
    const {mountViewer} = await import('./viewer.js');
    if (profileViewer || !profileUser || !profileStage.offsetWidth) return;
    status.textContent = '正在载入小人…';
    profileViewer = mountViewer(profileStage, {
      modelUrl:'/experience/profile-granddaughter.glb',
      allowStatic:true, staticPose:true, bustPortrait:true, initialYaw:-30,
      onError:() => { status.textContent = '个人形象载入失败，请刷新重试'; }
    });
  } catch {
    status.textContent = '无法显示三维形象，请检查浏览器的图形加速设置';
  }
}
const home = document.querySelector('#profile');
const settings = document.querySelector('#settings');
const contributionsPage = document.querySelector('#contribution-list');
const figure = profileStage.closest('figure');
let loadVersion = 0;
function contributionLink(row) {
  const anchor = document.createElement('a');
  const url = new URL(row.href,location.origin);
  if (url.origin !== location.origin || !url.hash.startsWith('#/')) throw new Error('无效词条地址');
  anchor.href = url.href;
  anchor.textContent = row.title;
  return anchor;
}
async function loadContributions(page,version) {
  const list = contributionsPage.querySelector('ul');
  const status = contributionsPage.querySelector('[role=status]');
  const rows = home.querySelectorAll('[data-latest]');
  list.replaceChildren();
  status.textContent = '正在读取贡献…';
  for (const row of rows) row.textContent = '正在读取…';
  try {
    const response = await fetch('/api/auth/contributions',{cache:'no-store'});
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
function renderAccountPage(){
  const version = ++loadVersion;
  showMode();
  const page = profileUser ? (['#settings','#created','#revised'].includes(location.hash) ? location.hash.slice(1) : 'profile') : 'auth';
  home.hidden = page !== 'profile';
  settings.hidden = page !== 'settings';
  contributionsPage.hidden = !['created','revised'].includes(page);
  const showFigure = !home.hidden || !settings.hidden;
  if (showFigure) {
    const target = home.hidden ? document.querySelector('#settings-model') : home;
    if (figure.parentElement !== target) target.prepend(figure);
  }
  showModel(showFigure);
  import('./library/profile-review-count.js').then(({syncReviewCount})=>{
    if (version === loadVersion) syncReviewCount(home.hidden ? null : profileUser);
  }).catch(()=>{document.querySelector('#pending-review-count').hidden = true;});
  if (!contributionsPage.hidden) {
    const name = profileUser.username || profileUser.email.split('@')[0];
    contributionsPage.querySelector('h1').textContent = name + (page === 'created' ? '创建的词条' : '修订的词条');
  }
  if (!contributionsPage.hidden || !home.hidden) void loadContributions(page,version);
  const title = page === 'auth' ? document.querySelector('.page-title').textContent : !contributionsPage.hidden ? contributionsPage.querySelector('h1').textContent : settings.hidden ? '个人主页' : '个人设置';
  document.title = title + ' · W&W Wiki';
}
const applyAdmin = document.querySelector('#apply-admin');
const applicationStatus = document.querySelector('#application-status');
let submittingApplicationFor = null;
function showPermissions(user) {
  const staff = hasPermission(user,'users');
  const content = hasPermission(user,'content');
  const invites = hasPermission(user,'invites');
  const reviews = hasPermission(user,'reviews');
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
    const response = await fetch('/api/admin-applications',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || '申请提交失败，请重试');
    if (profileUser?.id === user.id) {
      profileUser.pendingAdminApplication = true;
      showPermissions(profileUser);
    }
  } catch(error) {
    if (profileUser?.id === user.id) {
      applyAdmin.disabled = false;
      applicationStatus.textContent = error.message;
    }
  } finally { submittingApplicationFor = null; }
};
function display(user) {
  form.hidden = Boolean(user);
  form.closest('.account-leaf').hidden = Boolean(user);
  if (profileUser?.id !== user?.id) {
    for (const editor of document.querySelectorAll('.inline-editor')) {
      editor.parentElement.classList.remove('editing');
      editor.remove();
    }
  }
  profileUser = user;
  renderAccountPage();
  showPermissions(user);
  if (user) {
    document.querySelector('#profile-name').textContent = user.username || user.email.split('@')[0];
    const values = {username:user.username, city:user.city,
      education:[user.degree,user.university].filter(Boolean).join(' · ')};
    for (const [field,value] of Object.entries(values)) {
      for (const label of document.querySelectorAll(`[data-field="${field}"] > span`)) label.textContent = value || '';
    }
    document.querySelector('#identity').textContent = user.email;
    document.querySelector('#identifier').textContent = user.id;
  }
  avatarPicker.refresh();
}
const fieldNames = {username:'用户名',city:'城市',degree:'学位',university:'大学'};
for (const row of document.querySelectorAll('[data-field]')) {
  const field = row.dataset.field;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'edit-icon';
  button.title = '编辑'+(fieldNames[field] || '学历');
  button.setAttribute('aria-label',button.title);
  button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m4 16-1 5 5-1L20 8l-4-4L4 16Zm10-10 4 4"/></svg>';
  row.append(button);
  button.onclick = () => {
    const editor = document.createElement('form');
    editor.className = 'inline-editor';
    const keys = field === 'education' ? ['degree','university'] : [field];
    for (const key of keys) {
      const input = document.createElement('input');
      input.name = key; input.placeholder = fieldNames[key]; input.setAttribute('aria-label',fieldNames[key]);
      input.maxLength = {username:48, city:80, degree:48, university:120}[key];
      input.required = key === 'username'; input.value = profileUser[key] || '';
      editor.append(input);
    }
    const save = document.createElement('button'), cancel = document.createElement('button');
    save.textContent = '保存'; cancel.textContent = '取消'; cancel.type = 'button';
    editor.append(save,cancel);
    row.classList.add('editing'); row.append(editor); editor.elements[0].focus();
    const close = () => { editor.remove(); row.classList.remove('editing'); button.focus(); };
    cancel.onclick = close;
    editor.onkeydown = e => { if(e.key==='Escape' && !save.disabled) close(); };
    editor.onsubmit = async e => {
      e.preventDefault(); save.disabled = cancel.disabled = true;
      try {await updateFields(Object.fromEntries(new FormData(editor))); close(); message.textContent='已保存';}
      catch(error){message.textContent=error.message; save.disabled=cancel.disabled=false;}
    };
  };
}
const avatarPicker = mountProfileAvatar({
  stage: profileStage, button: profileStage,
  getViewer: () => profileViewer, getUser: () => profileUser,
  saveAvatar: (avatar, {initial = false} = {}) => updateFields({avatar, initialAvatar: initial})
});
document.querySelector('#choose-avatar').onclick = () => profileStage.click();
try { display(await request('session')); } catch { message.textContent = '无法连接账户服务，请刷新重试'; }
form.onsubmit = async event => {
  event.preventDefault();
  try {
    display(await request(registering() ? 'register' : 'login', Object.fromEntries(new FormData(form))));
    form.reset();
    message.textContent = '已登录';
  } catch (error) { message.textContent = error.message; }
};
document.querySelector('#logout').onclick = async () => {
  try { await request('logout', {}); history.replaceState(null,'','#login'); display(null); message.textContent = '已退出'; }
  catch (error) { message.textContent = error.message; }
};

const passwordForm = document.querySelector('#change-password');
if (passwordForm) {
  passwordForm.onsubmit = async event => {
    event.preventDefault();
    message.textContent = '';
    const currentPassword = passwordForm.elements.currentPassword.value;
    const newPassword = passwordForm.elements.newPassword.value;
    const confirmPassword = passwordForm.elements.confirmPassword.value;
    if (newPassword !== confirmPassword) {
      message.textContent = '两次输入的新密码不一致';
      return;
    }
    try {
      await request('password', {currentPassword, newPassword});
      passwordForm.reset();
      passwordForm.closest('details').open = false;
      message.textContent = '密码已更新，其余设备已退出登录';
    } catch (error) {
      message.textContent = error.message;
    }
  };
}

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
  const domains = ['qq.com','gmail.com','163.com','126.com','outlook.com'];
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
