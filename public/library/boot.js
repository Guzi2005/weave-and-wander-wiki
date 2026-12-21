// 启动层脚本：接管加载中、加载缓慢、加载失败三种状态。
// 样式全部来自 /library/boot.css，与主样式表无关；主样式表缺失时仍然能显示失败卡片。
// 脚本自身加载失败时，由 boot.css 的纯 CSS 兜底在 12 秒后切到失败提示。
(() => {
  const layer = document.getElementById('boot-layer');
  if (!layer) return;
  const spinner = layer.querySelector('.boot-spinner');
  const title = layer.querySelector('#boot-title');
  const detail = layer.querySelector('#boot-detail');
  const actions = layer.querySelector('#boot-actions');
  const refresh = layer.querySelector('#boot-refresh');
  layer.classList.add('boot-managed');

  const ERROR_PAGE = '/library/error.html';
  const SLOW_AFTER = 16000;
  let ready = false;
  let failed = false;
  let slowTimer = 0;

  const progress = document.createElement('div');
  progress.className = 'wiki-route-progress';
  progress.hidden = true;
  progress.setAttribute('role', 'progressbar');
  progress.setAttribute('aria-label', '正在加载页面');
  const fill = progress.appendChild(document.createElement('div'));
  document.body.append(progress);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let movement, delay, routeDone = false;
  const pending = new Set();

  function hideProgress() {
    clearTimeout(delay);
    movement?.cancel();
    movement = null;
    progress.hidden = true;
    document.documentElement.classList.remove('wiki-progress-active');
  }

  function beginProgress() {
    pending.clear();
    routeDone = false;
    clearTimeout(delay);
    if (!progress.hidden) {
      if (movement?.id !== 'complete') return;
      hideProgress();
    }
    function show() {
      progress.hidden = false;
      document.documentElement.classList.add('wiki-progress-active');
      if (reduced.matches) return;
      // 时间曲线只估算未完成阶段，实际就绪事件才允许补满。
      movement = fill.animate([.04,.40,.69,.84,.94].map((x,i)=>({
        transform:'scaleX('+x+')', offset:[0,.025,.12,.36,1][i], easing:'ease-out'
      })), {duration:14000,fill:'both'});
    }
    if (ready) delay = setTimeout(show, 200);
    else show();
  }

  function completeProgress() {
    if (failed || !routeDone || pending.size) return;
    clearTimeout(delay);
    if (progress.hidden || reduced.matches) return hideProgress();
    const from = getComputedStyle(fill).transform;
    movement?.cancel();
    movement = fill.animate([{transform:from},{transform:'scaleX(1)'}],
      {id:'complete',duration:180,easing:'ease-out',fill:'both'});
    movement.onfinish = event => { if (movement === event.target) hideProgress(); };
  }

  window.addEventListener('wiki-route-resource', ({detail:task}) => {
    if (routeDone || failed) return;
    pending.add(task);
    const done = () => { if (pending.delete(task)) completeProgress(); };
    task.then(done,done);
  });

  function clearTimers() {
    clearTimeout(slowTimer);
    slowTimer = 0;
  }

  function isBootStylesheet(link) {
    return /\/boot\.css(?:\?|$)/.test(link.getAttribute('href') || '');
  }

  function shortName(url) {
    try {
      const path = new URL(url, location.origin).pathname;
      return path.split('/').pop() || path;
    } catch {
      return '样式表';
    }
  }

  // 入口封面是顶层 dialog，样式缺失时会盖住失败卡片。
  function dismissEntryCover() {
    for (const cover of document.querySelectorAll('dialog.entry-cover')) {
      try { cover.close(); } catch { /* 已关闭 */ }
      cover.remove();
    }
  }

  // 启动样式自身缺失时，本页无法保证可读，跳到自包含错误页。
  function toErrorPage(reason) {
    if (failed) return;
    failed = true;
    hideProgress();
    clearTimers();
    const from = location.pathname + location.search + location.hash;
    const query = '?from=' + encodeURIComponent(from) + (reason ? '&reason=' + encodeURIComponent(reason) : '');
    location.replace(ERROR_PAGE + query);
  }

  function fail(reason) {
    if (failed) return;
    failed = true;
    hideProgress();
    clearTimers();
    document.documentElement.classList.add('boot-failed');
    layer.dataset.mode = 'fail';
    layer.setAttribute('role', 'alert');
    spinner.hidden = true;
    title.textContent = '页面加载失败';
    detail.textContent = reason || '页面资源没有加载完成，请刷新重试。';
    detail.hidden = false;
    actions.hidden = false;
    layer.hidden = false;
    dismissEntryCover();
  }

  // 主样式表是否生效：styles.css 在 :root 上定义 --paper。
  function mainStylesMissing() {
    return !getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
  }

  function bootStylesMissing() {
    return getComputedStyle(layer).position !== 'fixed';
  }

  function checkStyles() {
    if (failed) return;
    if (bootStylesMissing()) {
      toErrorPage('启动样式没有加载完成');
      return;
    }
    if (mainStylesMissing()) fail('页面样式没有加载完成，请刷新重试。');
  }

  function start() {
    if (failed) return;
    beginProgress();
    clearTimers();
    spinner.hidden = false;
    title.textContent = '正在加载页面';
    detail.hidden = true;
    actions.hidden = true;
    if (ready) {
      // 路由切换：先藏起来，仅长时间等待时再显示居中提示，避免快速切换时闪一下。
      layer.dataset.mode = 'route';
      layer.hidden = true;
    } else {
      layer.dataset.mode = 'boot';
      layer.hidden = false;
    }
    slowTimer = setTimeout(() => {
      // 慢加载只换文案：带边框的操作按钮留给真正失败的 fail()，
      // 否则加载阶段会闪出带框版本。
      title.textContent = '加载时间较长';
      layer.hidden = false;
    }, SLOW_AFTER);
  }

  function finish() {
    if (failed) return;
    ready = true;
    routeDone = true;
    completeProgress();
    clearTimers();
    layer.hidden = true;
  }

  refresh.addEventListener('click', () => location.reload());
  window.addEventListener('wiki-route-loading', start);
  window.addEventListener('wiki-route-ready', finish);

  // 资源加载失败：link 与 script 的 error 事件不冒泡，用捕获阶段接。
  // 应用已经就绪后的资源缺失不接管页面，交给路由自己的错误面板。
  document.addEventListener('error', event => {
    const target = event.target;
    if (!target || target === window || !target.tagName || ready || failed) return;
    if (target.tagName === 'LINK' && target.rel === 'stylesheet') {
      if (isBootStylesheet(target)) toErrorPage('启动样式没有加载完成');
      else fail('样式表 ' + shortName(target.href) + ' 没有加载完成，请刷新重试。');
      return;
    }
    if (target.tagName === 'SCRIPT' && target.id === 'wiki-app') {
      fail('应用脚本没有加载完成，请刷新重试。');
    }
  }, true);

  // 应用脚本在模块求值阶段抛错时不会触发元素 error 事件。
  window.addEventListener('error', event => {
    if (failed || ready || !event.message) return;
    fail('应用脚本启动出错：' + event.message);
  });

  // 样式探针只在 load 之后判定：head 里的样式表可能还在下载，
  // 提前判定会把正常加载误报成失败。load 事件会等所有样式表尘埃落定，
  // 也能覆盖脚本注册监听器之前就已经失败的样式表。
  window.addEventListener('load', checkStyles);

  start();
})();
