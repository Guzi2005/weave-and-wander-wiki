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
  document.querySelector('.page-title').textContent = form.hidden ? '我的账户' : register ? '注册用户账户' : '用户登录';
  document.querySelector('#invite-field').hidden = !register;
  form.elements.invite.required = register;
  form.elements.password.autocomplete = register ? 'new-password' : 'current-password';
  document.querySelector('#submit-account').textContent = register ? '注册' : '登录';
  const switcher = document.querySelector('#switch-account');
  switcher.textContent = register ? '已有账户，去登录' : '使用邀请码注册';
  switcher.href = register ? '#login' : '#register';
}
window.addEventListener('hashchange', () => { message.textContent = ''; showMode(); });
function display(user) {
  form.hidden = Boolean(user);
  showMode();
  document.querySelector('#profile').hidden = !user;
  document.querySelector('#admin-link').hidden = user?.role !== 'admin';
  if (user) {
    document.querySelector('#identity').textContent = user.email;
    document.querySelector('#account-role').textContent = user.role === 'admin' ? '管理员' : '用户';
    document.querySelector('#identifier').textContent = user.id;
  }
}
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
