(() => {
  const indicator = document.querySelector('#page-loading');
  const message = indicator.querySelector('span');
  const refresh = indicator.querySelector('button');
  let show, slow;
  function finish() {
    clearTimeout(show);
    clearTimeout(slow);
    indicator.hidden = true;
  }
  function start() {
    finish();
    message.textContent = '正在加载页面';
    refresh.hidden = true;
    show = setTimeout(() => { indicator.hidden = false; }, 200);
    slow = setTimeout(() => {
      message.textContent = '加载时间较长';
      refresh.hidden = false;
    }, 16000);
  }
  refresh.onclick = () => location.reload();
  window.addEventListener('wiki-route-loading', start);
  window.addEventListener('wiki-route-ready', finish);
  document.addEventListener('error', event => {
    if (event.target.id !== 'wiki-app') return;
    finish();
    indicator.hidden = false;
    message.textContent = '页面加载失败';
    refresh.hidden = false;
  }, true);
  start();
})();
