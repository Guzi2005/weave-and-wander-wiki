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
  document.querySelector('.page-title').textContent = form.hidden ? '我的账户' : register ? '注册读者账户' : '读者登录';
  document.querySelector('#invite-field').hidden = !register;
  document.querySelector('#register-note').hidden = !register;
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
    document.querySelector('#identity').textContent = user.email+' · '+(user.role === 'admin' ? '管理员' : '读者');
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
