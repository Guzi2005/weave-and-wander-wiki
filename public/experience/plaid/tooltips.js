let disposeTooltips;

/** Install delegated tooltips once; return a function that removes the installation. */
export function setupTooltips() {
  if (disposeTooltips) return disposeTooltips;

  const tooltip = document.createElement('div');
  let suffix = 1;
  while (document.getElementById(`fabric-tooltip-${suffix}`)) suffix += 1;
  tooltip.id = `fabric-tooltip-${suffix}`;
  tooltip.className = 'fabric-tooltip';
  tooltip.setAttribute('popover', 'manual');
  tooltip.setAttribute('role', 'tooltip');
  tooltip.hidden = true;
  document.body.append(tooltip);

  const titles = new Map();
  const focusable = [];
  const listeners = [];
  const supportsPopover = typeof tooltip.showPopover === 'function';
  const text = selector => document.querySelector(selector)?.textContent.trim() || '';
  const join = (...parts) => parts.filter(Boolean).join('\n');
  const editHint = () => join(
    text('.design-panel .preview-heading .subtle'),
    text('.design-toolrow .subtle')
  );
  const settHint = () => text('#sett-hint') || '#颜色:根数，以空格分隔；例如 #54253E:24 #F2F0EC:8。';
  const colorHint = () => text('#color-picker > .control-hint:last-child') || '数值上滚轮微调 · Shift 加快 · Esc 关闭';

  // Resolve these at event time: the editor changes labels, modes and ranges in place.
  const hints = [
    ['#draft', element => join(element.getAttribute('aria-label'), editHint(), '方向键选择 · 双击取色 · 滚轮缩放 · Alt + 拖动平移')],
    ['#stripe-preview', element => join(element.getAttribute('aria-label') || '条带色序：点击选择，拖动分界线调整纱线数。', '键盘编辑请使用下方条带颜色与纱线数控件。')],
    ['#fabric', () => '布料试样：拖动平移 · 滚轮缩放\n键盘缩放与复位请使用画布下方按钮。'],
    ['.design-toolrow .tool-chip, #selected-band-label, .design-panel .preview-heading > strong', editHint],
    ['#sett-code, label[for="sett-code"], #apply-sett', settHint],
    ['#color-title', colorHint],
    ['#color-sv', () => '饱和度与明度：点击或拖动取色\n←/→ 调饱和度 · ↑/↓ 调明度 · Shift 加速'],
    ['#color-hex', () => '六位 HEX 颜色，例如 #54253E\nEnter 或离开输入框应用；无效颜色不会写入。'],
    ['#color-space', () => '切换 RGB / HSL 数值空间，不改变当前颜色。'],
    ['#color-sample', () => '从纹样或布料画布点击取色 · Esc 取消'],
    ['#palette button', element => join(titles.get(element) || element.getAttribute('aria-label'), '替换选中条带的颜色；不改变其他条带。')],
    ['#color-current button, #color-recent button', element => join(titles.get(element) || element.getAttribute('aria-label'), '应用到选中的条带。')],
    ['#link-axes, label.toggle-row:has(#link-axes)', () => '经纬联动：两方向使用同一组条带，编辑会同步。'],
    ['#mirror, label.toggle-row:has(#mirror)', () => '对称循环：首尾保留所填全宽，中间条带折返。'],
    ['input[type="number"], input[type="range"]', element => {
      const label = element.getAttribute('aria-label') || element.labels?.[0]?.textContent.trim() || '数值';
      const range = element.min !== '' && element.max !== '' ? `范围 ${element.min}–${element.max}` : '';
      const step = Number(element.step) || 1;
      return join(`${label}${range ? ` · ${range}` : ''}`, `↑/↓ 微调 · 滚轮 ±${step} · Shift + 滚轮 ×10`);
    }],
    ['label.range-label', element => {
      const input = document.getElementById(element.htmlFor);
      return input ? hints.find(([selector]) => selector.startsWith('input[type='))[1](input) : '';
    }]
  ];

  // These explanatory targets need a keyboard route, not a synthetic editing action.
  for (const selector of ['#stripe-preview', 'label[for="sett-code"]', '#color-title']) {
    const element = document.querySelector(selector);
    if (element && !element.hasAttribute('tabindex')) {
      element.tabIndex = 0;
      focusable.push(element);
    }
  }

  function takeTitle(element) {
    if (!element.hasAttribute('title')) return;
    titles.set(element, element.getAttribute('title'));
    element.removeAttribute('title');
  }

  function takeTitles(root) {
    if (!(root instanceof Element)) return;
    takeTitle(root);
    root.querySelectorAll('[title]').forEach(takeTitle);
  }

  takeTitles(document.documentElement);

  function readTip(element) {
    takeTitle(element);
    // Explicit tips can also be set to an empty string to suppress a hint.
    if (element.hasAttribute('data-tip')) return element.getAttribute('data-tip').trim();
    for (const [selector, hint] of hints) {
      if (element.matches(selector)) return hint(element)?.trim() || '';
    }
    const title = titles.get(element)?.trim();
    if (title) return title;
    // Accessible names are only a fallback for icon-only buttons, never every label.
    if (element.matches('button, [role="button"]') &&
        (element.matches('.icon-button, .tab-plus') || !element.textContent.trim())) {
      return element.getAttribute('aria-label')?.trim() || '';
    }
    return '';
  }

  function findTip(target) {
    let element = target instanceof Element ? target : target?.parentElement;
    if (!element || tooltip.contains(element)) return null;
    for (; element && element !== document.documentElement; element = element.parentElement) {
      const content = readTip(element);
      if (content) return { element, content };
      if (element.hasAttribute('data-tip')) return null;
    }
    return null;
  }

  let active = null;
  let pending = null;
  let showTimer = 0;
  let leaveTimer = 0;
  let pointerFocusTarget = null;
  let pointerFocusUntil = 0;

  function cancelPending() {
    clearTimeout(showTimer);
    showTimer = 0;
    pending = null;
  }

  function restoreDescription() {
    if (!active) return;
    const { element, descriptionBefore, descriptionApplied } = active;
    const current = element.getAttribute('aria-describedby');
    if (current === descriptionApplied) {
      if (descriptionBefore === null) element.removeAttribute('aria-describedby');
      else element.setAttribute('aria-describedby', descriptionBefore);
    } else if (current !== null) {
      // Another feature may have appended an ID while this tooltip was open.
      const ids = current.split(/\s+/).filter(id => id && id !== tooltip.id);
      if (ids.length) element.setAttribute('aria-describedby', ids.join(' '));
      else element.removeAttribute('aria-describedby');
    }
  }

  function close() {
    cancelPending();
    clearTimeout(leaveTimer);
    leaveTimer = 0;
    restoreDescription();
    active = null;
    if (supportsPopover) {
      try { tooltip.hidePopover(); } catch { /* Already closed or detached. */ }
    }
    tooltip.hidden = true;
  }

  function visible(element) {
    if (!element.isConnected || !element.getClientRects().length || element.closest('[hidden], [inert]')) return false;
    const dialog = element.closest('dialog');
    if (dialog && !dialog.open) return false;
    const popover = element.closest('[popover]');
    if (popover && typeof popover.showPopover === 'function' && !popover.matches(':popover-open')) return false;
    return true;
  }

  function position(element) {
    const viewport = window.visualViewport;
    const width = viewport?.width || document.documentElement.clientWidth || window.innerWidth;
    const height = viewport?.height || window.innerHeight;
    const leftEdge = (viewport?.offsetLeft || 0) + 8;
    const topEdge = (viewport?.offsetTop || 0) + 8;
    const rightEdge = leftEdge + width - 16;
    const bottomEdge = topEdge + height - 16;
    const rect = element.getBoundingClientRect();
    if (rect.bottom < topEdge || rect.top > bottomEdge || rect.right < leftEdge || rect.left > rightEdge) return false;
    tooltip.style.maxWidth = `${Math.max(1, Math.min(300, width - 16))}px`;
    tooltip.style.maxHeight = `${Math.max(1, height - 16)}px`;
    const above = Math.max(0, rect.top - topEdge - 7);
    const below = Math.max(0, bottomEdge - rect.bottom - 7);
    let size = tooltip.getBoundingClientRect();
    const onTop = above >= size.height || above > below;
    const available = onTop ? above : below;
    if (available >= 28 && size.height > available) {
      tooltip.style.maxHeight = `${available}px`;
      size = tooltip.getBoundingClientRect();
    }
    const clamp = (value, min, max) => Math.max(min, Math.min(Math.max(min, max), value));
    tooltip.style.left = `${clamp(rect.left + rect.width / 2 - size.width / 2, leftEdge, rightEdge - size.width)}px`;
    tooltip.style.top = `${clamp(onTop ? rect.top - size.height - 7 : rect.bottom + 7, topEdge, bottomEdge - size.height)}px`;
    tooltip.dataset.side = onTop ? 'top' : 'bottom';
    return true;
  }

  function show(element, source) {
    cancelPending();
    clearTimeout(leaveTimer);
    const content = readTip(element);
    if (!content || !visible(element)) { close(); return; }
    if (active?.element === element) {
      tooltip.textContent = content;
      active.source = source;
      if (!position(element)) close();
      return;
    }
    close();
    // Keep the single popup within a modal's non-inert subtree, and above it in the top layer.
    const host = element.closest('dialog[open], [popover]') || document.body;
    if (tooltip.parentElement !== host) host.append(tooltip);
    tooltip.textContent = content;
    tooltip.style.left = '0px';
    tooltip.style.top = '0px';
    tooltip.hidden = false;
    if (supportsPopover) {
      try { tooltip.showPopover(); }
      catch { tooltip.hidden = true; return; }
    }
    if (!position(element)) { close(); return; }
    const descriptionBefore = element.getAttribute('aria-describedby');
    const ids = (descriptionBefore || '').split(/\s+/).filter(Boolean);
    const descriptionApplied = [...ids, tooltip.id].join(' ');
    active = { element, source, descriptionBefore, descriptionApplied };
    element.setAttribute('aria-describedby', descriptionApplied);
  }

  function onPointerOver(event) {
    if (event.pointerType !== 'mouse' || event.buttons) return;
    if (tooltip.contains(event.target)) { clearTimeout(leaveTimer); return; }
    const candidate = findTip(event.target);
    if (!candidate) return;
    clearTimeout(leaveTimer);
    if (candidate.element.contains(event.relatedTarget)) return;
    if (active?.element === candidate.element || pending === candidate.element) return;
    close();
    pending = candidate.element;
    showTimer = setTimeout(() => show(candidate.element, 'hover'), 350);
  }

  function onPointerOut(event) {
    if (event.pointerType !== 'mouse') return;
    const element = active?.element || pending;
    if (!element || (!element.contains(event.target) && !tooltip.contains(event.target))) return;
    const next = event.relatedTarget;
    if (element.contains(next) || tooltip.contains(next)) return;
    // A short bridge lets a mouse cross the gap to read a long, hoverable tooltip.
    cancelPending();
    clearTimeout(leaveTimer);
    leaveTimer = setTimeout(close, 80);
  }

  function onPointerDown(event) {
    const target = event.target instanceof Element ? event.target : null;
    const help = target?.closest('[data-tip-trigger]');
    if (event.pointerType !== 'mouse' || help) {
      pointerFocusTarget = target;
      pointerFocusUntil = Date.now() + 800;
    } else {
      pointerFocusTarget = null;
    }
    if (!tooltip.contains(target) && (!help || active?.element !== help)) close();
  }

  function onFocusIn(event) {
    // Tapping ordinary inputs/buttons must not summon or intercept a tooltip.
    if (Date.now() < pointerFocusUntil && pointerFocusTarget &&
        (pointerFocusTarget.contains(event.target) || event.target.contains(pointerFocusTarget))) return;
    const candidate = findTip(event.target);
    if (candidate) show(candidate.element, 'focus');
  }

  function onFocusOut(event) {
    const element = active?.element || pending;
    if (element?.contains(event.target) && !element.contains(event.relatedTarget)) close();
  }

  function onClick(event) {
    const help = event.target instanceof Element ? event.target.closest('[data-tip-trigger]') : null;
    if (!help || help.matches(':disabled, [aria-disabled="true"]')) return;
    const candidate = findTip(help);
    if (!candidate) return;
    // Only a dedicated help trigger is intercepted; all other controls keep their clicks.
    event.preventDefault();
    if (active?.element === candidate.element) close();
    else show(candidate.element, 'click');
  }

  function onKeyDown(event) {
    if (event.key !== 'Escape' || (!active && !pending)) return;
    close();
    event.preventDefault();
    event.stopPropagation(); // Dismiss the tooltip before the containing dialog.
  }

  function onToggle(event) {
    if (event.target !== tooltip && (event.newState === 'closed' || event.type === 'close') &&
        event.target.contains(active?.element || pending)) close();
  }

  function listen(target, type, handler, options) {
    target.addEventListener(type, handler, options);
    listeners.push(() => target.removeEventListener(type, handler, options));
  }

  listen(document, 'pointerover', onPointerOver);
  listen(document, 'pointerout', onPointerOut);
  listen(document, 'pointerdown', onPointerDown, { capture: true, passive: true });
  listen(document, 'pointercancel', close, { passive: true });
  listen(document, 'focusin', onFocusIn);
  listen(document, 'focusout', onFocusOut);
  listen(document, 'click', onClick);
  listen(document, 'keydown', onKeyDown, true);
  listen(document, 'scroll', close, { capture: true, passive: true });
  listen(document, 'toggle', onToggle, true);
  listen(document, 'close', onToggle, true);
  listen(document, 'visibilitychange', close);
  listen(window, 'scroll', close, { passive: true });
  listen(window, 'resize', close, { passive: true });
  listen(window, 'blur', close);
  if (window.visualViewport) {
    listen(window.visualViewport, 'resize', close, { passive: true });
    listen(window.visualViewport, 'scroll', close, { passive: true });
  }

  // Strip newly rendered or updated native titles before they can produce a second popup.
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'attributes' && record.attributeName === 'title') takeTitle(record.target);
      for (const node of record.addedNodes || []) takeTitles(node);
    }
    if (pending && !visible(pending)) cancelPending();
    if (!active) return;
    if (!visible(active.element)) { close(); return; }
    const content = readTip(active.element);
    if (!content) { close(); return; }
    if (content !== tooltip.textContent) {
      tooltip.textContent = content;
      if (!position(active.element)) close();
    }
  });
  observer.observe(document.documentElement, {
    subtree: true, childList: true, attributes: true,
    attributeFilter: ['title', 'data-tip', 'aria-label', 'hidden', 'open', 'inert']
  });

  disposeTooltips = () => {
    close();
    observer.disconnect();
    listeners.forEach(remove => remove());
    for (const [element, title] of titles) {
      if (element.isConnected && !element.hasAttribute('title')) element.setAttribute('title', title);
    }
    for (const element of focusable) {
      if (element.getAttribute('tabindex') === '0') element.removeAttribute('tabindex');
    }
    tooltip.remove();
    titles.clear();
    disposeTooltips = undefined;
  };
  return disposeTooltips;
}
