import './library/control-hint.js';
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
  form.elements.password.autocomplete = register ? 'new-password' : 'current-password';
  document.querySelector('#submit-account').textContent = register ? '注册' : '登录';
  const switcher = document.querySelector('#switch-account');
  switcher.textContent = register ? '已有账户，去登录' : '使用邀请码注册';
  switcher.href = register ? '#login' : '#register';
}
window.addEventListener('hashchange', () => { message.textContent = ''; showMode(); });
const profileForm = document.querySelector('#profile-form');
const profileFields = document.querySelector('#profile-fields');
const saveProfile = document.querySelector('#save-profile');
let avatar = '';
function showAvatar(value) {
  const img = document.querySelector('#avatar-preview');
  img.hidden = !value;
  if (value) img.src = value;
  else img.removeAttribute('src');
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
    if (profileViewer || document.querySelector('#profile').hidden) return;
    status.textContent = '正在载入小人…';
    profileViewer = mountViewer(profileStage, {
      modelUrl:'/experience/profile-granddaughter.glb',
      allowStatic:true, staticPose:true,
      onError:() => { status.textContent = '个人形象载入失败，请刷新重试'; }
    });
  } catch {
    status.textContent = '无法显示三维形象，请检查浏览器的图形加速设置';
  }
}
function display(user) {
  form.hidden = Boolean(user);
  form.closest('.account-leaf').hidden = Boolean(user);
  if (!user) document.querySelector('.profile-edit').open = false;
  showMode();
  document.querySelector('#profile').hidden = !user;
  showModel(Boolean(user));
  document.querySelector('#admin-link').hidden = user?.role !== 'admin';
  document.querySelector('#reviews-link').hidden = user?.role !== 'admin';
  avatar = user?.avatar || '';
  showAvatar(avatar);
  profileForm.reset();
  if (user) {
    profileForm.elements.username.value = user.username || '';
    profileForm.elements.city.value = user.city || '';
    const name = user.username || user.email.split('@')[0];
    document.querySelector('#profile-name').textContent = name;
    document.querySelector('#monogram').textContent = Array.from(name)[0]?.toUpperCase() || '我';
    document.querySelector('#profile-city').textContent = user.city || '';
    document.querySelector('#profile-city').hidden = !user.city;
    document.querySelector('#identity').textContent = user.email;
    document.querySelector('#account-role').textContent = user.role === 'admin' ? '管理员' : '用户';
    document.querySelector('#identifier').textContent = user.id;
  }
}
const avatarFile = document.querySelector('#avatar-file');
avatarFile.onchange = async () => {
  const file = avatarFile.files[0];
  if (!file) return;
  let bitmap;
  profileFields.disabled = saveProfile.disabled = true;
  document.querySelector('#logout').disabled = true;
  try {
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024)
      throw new Error('请选择 10 MB 以内的 JPG、PNG 或 WebP 图片');
    bitmap = await createImageBitmap(file);
    const size = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.min(256, size);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f5f1e7';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, (bitmap.width-size)/2, (bitmap.height-size)/2, size, size, 0, 0, canvas.width, canvas.height);
    avatar = canvas.toDataURL('image/jpeg', .84);
    showAvatar(avatar);
    message.textContent = '头像已选好，保存资料后生效';
  } catch (error) {
    avatarFile.value = '';
    message.textContent = error.message || '图片读取失败';
  } finally {
    bitmap?.close();
    profileFields.disabled = saveProfile.disabled = document.querySelector('#logout').disabled = false;
  }
};
profileForm.onsubmit = async event => {
  event.preventDefault();
  const fields = {username:profileForm.elements.username.value.trim(),city:profileForm.elements.city.value.trim(),avatar};
  profileFields.disabled = saveProfile.disabled = document.querySelector('#logout').disabled = true;
  try {
    display(await request('profile', fields));
    message.textContent = '个人资料已保存';
  } catch (error) { message.textContent = error.message; }
  finally { profileFields.disabled = saveProfile.disabled = document.querySelector('#logout').disabled = false; }
};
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
  try { await request('logout', {}); display(null); message.textContent = '已退出'; }
  catch (error) { message.textContent = error.message; }
};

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
