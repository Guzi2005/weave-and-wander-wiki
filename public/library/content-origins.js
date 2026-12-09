import {reviewHash} from './ai-reviews.js';

// 内容性质标：与紫色 AI 标同一挂载点（data-ai-section 的首个 h2 / summary）。
export const ORIGIN_OPTIONS = [
  {value: 'original', label: '原文'},
  {value: 'original-edited', label: '原文·改'},
  {value: 'repost', label: '转载'},
  {value: 'original-work', label: '原创'},
];

/**
 * 为带 data-ai-section 的小节挂内容性质标。
 * 未标注时管理员看到淡色「标」占位；单击当前标展开其余三项成一排，点选即切换。
 * 只读访客只看得到已标注的标。服务端不可用时静默降级，不打断阅读。
 */
export function mountContentOrigins(view, editable = false) {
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
      if (!response.ok) throw Error();
      const {origin} = await response.json();
      if (cache) cache[digest] = origin || '';
      host.dataset.originValue = origin || '';
      render(host, origin || '');
    } catch {
      render(host, host.dataset.originValue || '');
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
      button.textContent = option.label;

      if (!editable) {
        button.disabled = true;
        button.setAttribute('aria-label', '内容性质：' + option.label);
        button.title = '内容性质：' + option.label;
        group.append(button);
        continue;
      }

      if (!option.value) {
        button.classList.add('is-empty');
        button.setAttribute('aria-label', '尚未标注内容性质，点击选择');
        button.title = '标注内容性质';
      } else {
        button.title = '点击改标';
      }

      button.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        if (group.classList.contains('is-expanded')) { render(host, current); return; }
        group.classList.add('is-expanded');
        // 展开成一排：当前标之后补上其余三项，末尾给一个「取消」。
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
          group.append(item);
        }
        const clear = document.createElement('button');
        clear.type = 'button';
        clear.className = 'origin-mark is-clear';
        clear.textContent = '取消';
        clear.setAttribute('aria-label', '取消内容性质标注');
        clear.addEventListener('click', async clickEvent => {
          clickEvent.preventDefault();
          clickEvent.stopPropagation();
          await save(host, '');
        });
        group.append(clear);
      });
      group.append(button);
    }
    host.replaceChildren(group);
  }

  async function attach(section) {
    const heading = section.querySelector(':scope > h2, :scope > summary');
    if (!heading || pending.has(section) || heading.querySelector('.origin-marks-host')) return;
    pending.add(section);
    try {
      const digest = await reviewHash(section);
      if (!section.isConnected) return;
      const origins = await loadAll();
      const current = origins[digest] || '';
      if (!editable && !current) return;
      const host = document.createElement('span');
      host.className = 'origin-marks-host';
      host.dataset.originDigest = digest;
      host.dataset.originValue = current;
      render(host, current);
      heading.append(host);
    } finally {
      pending.delete(section);
    }
  }

  const scan = node => {
    if (node.nodeType !== 1) return;
    if (node.matches('[data-ai-section]')) attach(node);
    node.querySelectorAll('[data-ai-section]').forEach(attach);
  };

  new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(scan)))
    .observe(view, {childList: true, subtree: true});
  view.addEventListener('section-saved', event => {
    const section = event.target.closest('[data-ai-section]');
    if (!section) return;
    section.querySelector('.origin-marks-host')?.remove();
    attach(section);
  });
  scan(view);
}
