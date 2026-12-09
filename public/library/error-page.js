// 自包含错误页脚本：把刷新目标还原为出错前的地址。
// 脚本加载失败时页面仍可用，刷新链接退回首页。
const params = new URLSearchParams(location.search);
const from = params.get('from') || '';

function safeTarget(value) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/';
  try {
    const url = new URL(value, location.origin);
    if (url.origin !== location.origin) return '/';
    if (url.pathname === '/library/error.html') return '/';
    return url.pathname + url.search + url.hash;
  } catch {
    return '/';
  }
}

const reload = document.getElementById('err-reload');
if (reload) reload.href = safeTarget(from);

const reason = document.getElementById('err-reason');
const text = (params.get('reason') || '').trim().slice(0, 120);
if (reason && text) {
  reason.textContent = text;
  reason.hidden = false;
}
