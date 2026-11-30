const form = document.querySelector('#credentials');
const message = document.querySelector('#message');
async function request(action, body) {
  const options = body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {};
  const response = await fetch('/api/auth/'+action, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || '账户请求失败');
  return result.user;
}
function display(user) {
  form.hidden = Boolean(user);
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
    display(await request(event.submitter?.value || 'login', Object.fromEntries(new FormData(form))));
    form.reset();
    message.textContent = '已登录';
  } catch (error) { message.textContent = error.message; }
};
document.querySelector('#logout').onclick = async () => {
  try { await request('logout', {}); display(null); message.textContent = '已退出'; }
  catch (error) { message.textContent = error.message; }
};
