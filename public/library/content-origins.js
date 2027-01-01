import {reviewHash,reviewHost,aiLabel,paintReview} from './ai-reviews.js';

// 内容性质标：与紫色 AI 标同一挂载点（data-ai-section 的首个 h2 / summary）。
export const ORIGIN_OPTIONS = [
  {value: 'original', label: '原文'},
  {value: 'translation', label: 'AI翻译'},
  {value: 'original-edited', label: '原文·改'},
  {value: 'repost', label: '转载'},
  {value: 'original-work', label: '原创'},
];

/**
 * 为带 data-ai-section 的小节挂内容性质标。
 * 未标注时管理员看到淡色「标」占位；右键打开标注菜单，点选即切换。
 * 只读访客只看得到已标注的标。服务端不可用时静默降级，不打断阅读。
 */
export function mountContentOrigins(view, editable = false,signal) {
  let dismiss;
  view.addEventListener('pointerdown',e=>{if(!e.target.closest('.origin-marks.is-expanded'))dismiss?.()},{signal});
  view.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss?.()},{signal});
  const pending = new WeakSet();
  let cache = null;

  async function loadAll() {
    if (cache) return cache;
    try {
      // 公开只读端点：访客也能看到已标注的标；写入仍走 /api/admin/origins。
      const response = await fetch('/api/origins', {cache: 'no-store'});
      if (!response.ok) throw Error();
      cache = (await response.json()).origins || {};
    } catch {
      cache = {};
    }
    return cache;
  }

  async function save(host, value) {
    dismiss?.();
    const digest = host.dataset.originDigest;
    if (!digest) return;
    host.setAttribute('aria-busy', 'true');
    try {
      const response = await fetch('/api/admin/origins/' + digest, {
        method: value ? 'PUT' : 'DELETE',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({origin: value}),
        cache: 'no-store',
      });
      if (!response.ok) throw Error('HTTP ' + response.status);
      const {origin} = await response.json();
      if (cache) {
        if (origin) cache[digest] = origin;
        else delete cache[digest];
      }
      host.dataset.originValue = origin || host.dataset.defaultOrigin || '';
      const review=host.querySelector('.ai-review-pill');
      if(review)paintReview(review,host.dataset.originValue);
      render(host, host.dataset.originValue);
    } catch (error) {
      // 静默回滚会让点选看起来毫无反应；把失败原因摆到标上，鼠标悬停可看详情。
      render(host, host.dataset.originValue || '');
      const group = host.querySelector('.origin-marks');
      if (group) {
        group.classList.add('is-failed');
        const reason = error?.message === 'HTTP 401' || error?.message === 'HTTP 403'
          ? '没有标注权限，请用管理员账号登录'
          : '标注未能保存，请稍后重试';
        for (const mark of group.querySelectorAll('.origin-mark')) {
          mark.title = reason;
          mark.setAttribute('aria-label', reason);
        }
      }
      console.warn('内容性质标注保存失败：', error);
    } finally {
      host.removeAttribute('aria-busy');
    }
  }

  function render(host, current) {
    const group = document.createElement('span');
    group.className = 'origin-marks';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', '内容性质');

    const options = current
      ? ORIGIN_OPTIONS.filter(option => option.value === current)
      : [{value: '', label: '标'}];

    for (const option of options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'origin-mark';
      if (option.value) button.dataset.origin = option.value;
      button.textContent = option.value==='translation'?'原文':option.label;

      if(!option.value)button.classList.add('is-empty');
      const url=host.dataset.originUrl;
      button.title=[url?'查看信息源':option.label,editable?'右键修改标注':''].filter(Boolean).join(' · ');
      button.addEventListener('click',event=>{
        event.preventDefault();event.stopPropagation();
        if(url)window.open(url,'_blank','noopener,noreferrer');
        else if(editable&&!option.value)openMenu(event);
        else host.closest('article')?.querySelector('.research-sources,.rm-reference-footer')?.scrollIntoView({block:'center'});
      });
      function openMenu(event){
        event.preventDefault();event.stopPropagation();
        dismiss?.();
        if(!group.isConnected)return;
        group.classList.add('is-expanded');
        const menu=document.createElement('span');
        menu.className='origin-menu';
        group.append(menu);
        button.setAttribute('aria-expanded', 'true');
        dismiss=()=>{
          menu.remove();
          button.removeAttribute('aria-expanded');
          group.classList.remove('is-expanded');
          dismiss=null;
        };

        for (const extra of ORIGIN_OPTIONS) {
          if (extra.value === current) continue;
          const item = document.createElement('button');
          item.type = 'button';
          item.className = 'origin-mark';
          item.dataset.origin = extra.value;
          item.textContent = extra.label;
          item.addEventListener('click', async clickEvent => {
            clickEvent.preventDefault();
            clickEvent.stopPropagation();
            await save(host, extra.value);
          });
          menu.append(item);
        }
        const clear = document.createElement('button');
        clear.type = 'button';
        clear.className = 'origin-mark is-clear';
        clear.textContent = host.dataset.defaultOrigin ? '还原' : '无';
        clear.title = host.dataset.defaultOrigin ? '还原条目预设标注' : '设为无（清除内容性质标注）';
        clear.setAttribute('aria-label', clear.title);
        clear.addEventListener('click', async clickEvent => {
          clickEvent.preventDefault();
          clickEvent.stopPropagation();
          await save(host, '');
        });
        menu.append(clear);
        const anchor = group.getBoundingClientRect();
        const below = innerHeight - anchor.bottom;
        const above = anchor.top;
        const upward = below < menu.offsetHeight + 8 && above > below;
        if (upward) {
          menu.style.top = 'auto';
          menu.style.bottom = '100%';
        }
        menu.style.maxHeight = Math.max(0, (upward ? above : below) - 8) + 'px';
        if (anchor.left + menu.offsetWidth > document.documentElement.clientWidth - 8) {
          menu.style.left = 'auto';
          menu.style.right = '0';
        }
      }
      if(editable)button.addEventListener('contextmenu',openMenu);
      group.append(button);
    }
    const previous = host.querySelector('.origin-marks');
    if (previous) previous.replaceWith(group);
    else host.append(group);
  }

  async function attach(section) {
    const heading = section.querySelector(':scope > h2, :scope > summary');
    if (!heading || pending.has(section) || heading.querySelector('.origin-marks') ||
        section.querySelector(':scope > .origin-marks-host > .origin-marks')) return;
    pending.add(section);
    try {
      const digest = await reviewHash(section);
      if (signal?.aborted||!section.isConnected) return;
      const origins = await loadAll();
      if (signal?.aborted||!section.isConnected) return;
      const current = origins[digest] ?? section.dataset.contentOrigin ?? '';
      if (!editable && !current) return;
      const host = reviewHost(section, heading);
      host.dataset.originDigest = digest;
      host.dataset.originValue = current;
      if (section.dataset.contentOrigin) host.dataset.defaultOrigin = section.dataset.contentOrigin;
      const source=section.closest('[data-origin-url]')?.dataset.originUrl||
        section.querySelector('a[href^="http"]')?.href||
        view.querySelector('[data-site-article],.research-sources a[href],.rm-reference-footer a[href]')?.href;
      if(source&&/^(https?:\/\/|#\/)/i.test(source))host.dataset.originUrl=source;
      render(host, current);
      const label=aiLabel(current);
      const review=host.querySelector('.ai-review-pill');
      if(review)paintReview(review,current);
      if (!editable && label && (section.dataset.contentOrigin||current==='translation')) {
        const badge = document.createElement('span');
        badge.className = 'ai-review-pill';
        badge.textContent = label;
        badge.title = label+'，来源见文末';
        host.prepend(badge);
      }
    } finally {
      pending.delete(section);
    }
  }

  const scan = node => {
    if (node.nodeType !== 1) return;
    if (node.matches('[data-ai-section]')) attach(node);
    node.querySelectorAll('[data-ai-section]').forEach(attach);
  };

  const observer=new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(scan)));
  observer.observe(view, {childList: true, subtree: true});
  signal?.addEventListener('abort',()=>{
    observer.disconnect();
    dismiss?.();
    view.querySelectorAll('.origin-marks-host').forEach(host=>host.remove());
  },{once:true});
  view.addEventListener('section-saved', event => {
    const section = event.target.closest('[data-ai-section]');
    if (!section) return;
    if(event.detail?.textChanged!==false)delete section.dataset.contentOrigin;
    section.querySelector('.origin-marks-host')?.remove();
    attach(section);
  },{signal});
  scan(view);
}
