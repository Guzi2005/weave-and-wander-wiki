const GROUP = 'color-picker';
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const wrapHue = hue => ((hue % 360) + 360) % 360;
const validHex = value => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value.trim()) ? value.trim().toLowerCase() : null;
const toHex = rgb => `#${rgb.map(value => Math.round(clamp(value, 0, 255)).toString(16).padStart(2, '0')).join('')}`;
const fromHex = hex => [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16));

function rgbToHsv(rgb, previousHue) {
  const [r, g, b] = rgb.map(value => value / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
  let h = previousHue;
  if (delta) {
    if (max === r) h = 60 * ((g - b) / delta);
    else if (max === g) h = 60 * ((b - r) / delta + 2);
    else h = 60 * ((r - g) / delta + 4);
  }
  return { h: wrapHue(h), s: max ? delta / max : 0, v: max };
}

function hsvToRgb({ h, s, v }) {
  const chroma = v * s, sector = wrapHue(h) / 60;
  const x = chroma * (1 - Math.abs(sector % 2 - 1)), m = v - chroma;
  const components = sector < 1 ? [chroma, x, 0] : sector < 2 ? [x, chroma, 0] : sector < 3 ? [0, chroma, x] : sector < 4 ? [0, x, chroma] : sector < 5 ? [x, 0, chroma] : [chroma, 0, x];
  return components.map(value => (value + m) * 255);
}

function rgbToHsl(rgb, previousHue) {
  const hsv = rgbToHsv(rgb, previousHue);
  const min = Math.min(...rgb) / 255, max = Math.max(...rgb) / 255;
  const l = (max + min) / 2;
  return [Math.round(hsv.h) % 360, Math.round((max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1))) * 100), Math.round(l * 100)];
}

function hslToRgb([h, s, l]) {
  s /= 100;
  l /= 100;
  const v = l + s * Math.min(l, 1 - l);
  return hsvToRgb({ h, s: v ? 2 * (1 - l / v) : 0, v });
}

export function createColorPicker({ getColor, applyColor, endGesture, sampleCanvas }) {
  const $ = id => document.getElementById(id);
  const picker = $('color-picker'), sv = $('color-sv'), cursor = $('color-cursor');
  const hue = $('color-hue'), native = $('color-native'), hex = $('color-hex'), space = $('color-space');
  const channels = [1, 2, 3].map(index => $(`color-c${index}`));
  const labels = [1, 2, 3].map(index => $(`color-l${index}`));
  const currentSwatches = $('color-current'), recentSwatches = $('color-recent');
  const screen = $('color-screen'), error = $('color-error'), preview = $('color-preview');
  const context = sv.getContext('2d');
  const dirty = new Set(), recent = [];
  let color = validHex(getColor()) || '#000000', hsv = rgbToHsv(fromHex(color), 0);
  let gesture = null, anchor = null, anchorRect = null, fallbackOpen = false, drawHue = null;
  let currentKey = null, recentKey = null, positionFrame = 0, screenController = null;
  const canSampleScreen = window.isSecureContext && typeof window.EyeDropper === 'function';

  picker.setAttribute('aria-labelledby', 'color-title');
  sv.tabIndex = 0;
  sv.style.touchAction = 'none';
  sv.setAttribute('role', 'slider');
  sv.setAttribute('aria-label', '饱和度与明度：方向键微调，Shift 加速');
  sv.setAttribute('aria-valuemin', '0');
  sv.setAttribute('aria-valuemax', '100');
  cursor.setAttribute('aria-hidden', 'true');
  hue.min = '0';
  hue.max = '359';
  hue.step = '1';
  hue.setAttribute('aria-label', '色相');
  hex.maxLength = 7;
  hex.spellcheck = false;
  screen.disabled = !canSampleScreen;
  screen.title = canSampleScreen ? '从屏幕选取颜色（Esc 取消）' : !window.isSecureContext ? '屏幕取色需要安全环境（HTTPS 或 localhost）；可使用画布取色' : '此浏览器不支持屏幕取色；可使用画布取色';

  function setError(message = '', fields = []) {
    error.textContent = message;
    for (const input of [hex, ...channels]) {
      if (fields.includes(input)) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }
    if (isOpen()) schedulePosition();
  }

  function isOpen() {
    try { return picker.matches(':popover-open') || fallbackOpen; }
    catch { return fallbackOpen; }
  }

  function rememberColor(value) {
    const index = recent.indexOf(value);
    if (index >= 0) recent.splice(index, 1);
    recent.unshift(value);
    recent.length = Math.min(recent.length, 10);
  }

  function finishGesture(cancel = false) {
    if (!gesture) return;
    const previous = gesture;
    gesture = null;
    try {
      if (cancel) {
        hsv = { ...previous.hsv };
        color = previous.color;
        if (validHex(getColor()) !== previous.color) applyColor(previous.color, GROUP);
      } else {
        const selected = validHex(getColor());
        if (previous.changed && selected && selected !== previous.color) rememberColor(selected);
      }
    } finally {
      endGesture();
      if (previous.pointerId != null && previous.element.hasPointerCapture?.(previous.pointerId)) previous.element.releasePointerCapture(previous.pointerId);
      refresh();
    }
  }

  function beginGesture(kind, element, pointerId = null) {
    if (gesture?.kind === kind && gesture.element === element) return;
    finishGesture();
    endGesture();
    gesture = { kind, element, pointerId, color: validHex(getColor()) || color, hsv: { ...hsv }, changed: false };
  }

  function apply(value) {
    const next = validHex(value);
    if (!next) return;
    color = next;
    if (validHex(getColor()) !== next) {
      if (gesture) gesture.changed = true;
      applyColor(next, GROUP);
    }
    // App rendering may call refresh synchronously; it never commits another color.
    refresh();
  }

  function commitHex(value, element = hex) {
    const next = validHex(value);
    if (!next) {
      setError('请输入完整的六位十六进制颜色，例如 #A24E68。', [element]);
      return false;
    }
    beginGesture('hex', element);
    hsv = rgbToHsv(fromHex(next), hsv.h);
    dirty.delete(element);
    setError();
    apply(next);
    finishGesture();
    return true;
  }

  function updateChannels(report) {
    const rgb = space.value !== 'hsl';
    const max = rgb ? [255, 255, 255] : [359, 100, 100];
    const invalid = channels.filter((input, index) => {
      const text = input.value.trim();
      return !(rgb ? /^\d+$/ : /^(?:\d+(?:\.\d*)?|\.\d+)$/).test(text) || !Number.isFinite(Number(text)) || Number(text) < 0 || Number(text) > max[index] || input.validity?.badInput;
    });
    if (invalid.length) {
      if (report) setError(rgb ? 'RGB 通道必须是 0–255 的整数。' : 'H 必须为 0–359，S 和 L 必须为 0–100。', invalid);
      return false;
    }
    const values = channels.map(input => Number(input.value));
    const next = toHex(rgb ? values : hslToRgb(values));
    hsv = rgbToHsv(fromHex(next), rgb ? hsv.h : values[0]);
    if (!rgb) hsv.h = values[0];
    setError();
    apply(next);
    return true;
  }

  function drawField() {
    if (!context || drawHue === hsv.h) return;
    drawHue = hsv.h;
    context.fillStyle = toHex(hsvToRgb({ h: hsv.h, s: 1, v: 1 }));
    context.fillRect(0, 0, sv.width, sv.height);
    const white = context.createLinearGradient(0, 0, sv.width, 0);
    white.addColorStop(0, '#ffffff');
    white.addColorStop(1, '#ffffff00');
    context.fillStyle = white;
    context.fillRect(0, 0, sv.width, sv.height);
    const black = context.createLinearGradient(0, 0, 0, sv.height);
    black.addColorStop(0, '#00000000');
    black.addColorStop(1, '#000000');
    context.fillStyle = black;
    context.fillRect(0, 0, sv.width, sv.height);
  }

  function renderSwatches(container, colors, key, current) {
    if (key !== (current ? currentKey : recentKey)) {
      container.replaceChildren(...colors.map(value => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'color-swatch';
        button.dataset.color = value;
        button.style.backgroundColor = value;
        button.title = value.toUpperCase();
        button.setAttribute('aria-label', `使用颜色 ${value.toUpperCase()}`);
        return button;
      }));
      if (current) currentKey = key;
      else recentKey = key;
    }
    for (const button of container.children) {
      const selected = button.dataset.color === color;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    }
  }

  function configureChannels() {
    const rgb = space.value !== 'hsl';
    const names = rgb ? ['R', 'G', 'B'] : ['H', 'S', 'L'];
    const max = rgb ? [255, 255, 255] : [359, 100, 100];
    channels.forEach((input, index) => {
      labels[index].textContent = names[index];
      input.min = '0';
      input.max = String(max[index]);
      input.step = rgb ? '1' : 'any';
      input.setAttribute('aria-label', `${names[index]} 通道，0–${max[index]}`);
    });
  }

  function refresh() {
    const selected = validHex(getColor());
    if (selected && selected !== color) {
      color = selected;
      hsv = rgbToHsv(fromHex(color), hsv.h);
    }
    drawField();
    cursor.style.left = `${hsv.s * 100}%`;
    cursor.style.top = `${(1 - hsv.v) * 100}%`;
    sv.setAttribute('aria-valuenow', String(Math.round(hsv.s * 100)));
    sv.setAttribute('aria-valuetext', `饱和度 ${Math.round(hsv.s * 100)}%，明度 ${Math.round(hsv.v * 100)}%，${color.toUpperCase()}`);
    hue.value = String(Math.round(hsv.h) % 360);
    hue.style.setProperty('--fill', `${Number(hue.value) / 359 * 100}%`);
    if (native.value !== color) native.value = color;
    preview.style.backgroundColor = color;
    preview.title = color.toUpperCase();
    preview.setAttribute('aria-label', `当前颜色 ${color.toUpperCase()}`);
    if (!dirty.has(hex) && document.activeElement !== hex) hex.value = color.toUpperCase();
    const values = space.value === 'hsl' ? rgbToHsl(fromHex(color), hsv.h) : fromHex(color);
    channels.forEach((input, index) => {
      if (!dirty.has(input) && document.activeElement !== input) input.value = String(values[index]);
    });
    const colors = [...new Set([...document.querySelectorAll('button.band-color[data-color],button.crochet-yarn[data-color]')]
      .map(button => validHex(button.dataset.color)).filter(Boolean))];
    renderSwatches(currentSwatches, colors, colors.join(','), true);
    renderSwatches(recentSwatches, recent, recent.join(','), false);
  }

  function position() {
    positionFrame = 0;
    if (!isOpen()) return;
    const viewport = window.visualViewport;
    const leftEdge = viewport?.offsetLeft || 0, topEdge = viewport?.offsetTop || 0;
    const width = viewport?.width || document.documentElement.clientWidth || window.innerWidth;
    const height = viewport?.height || window.innerHeight;
    const margin = Math.min(8, width / 4, height / 4), gap = 8;
    picker.style.position = 'fixed';
    picker.style.margin = '0';
    picker.style.right = 'auto';
    picker.style.bottom = 'auto';
    picker.style.maxWidth = `${Math.max(1, width - margin * 2)}px`;
    picker.style.maxHeight = `${Math.max(1, height - margin * 2)}px`;
    if (anchor?.isConnected) anchorRect = anchor.getBoundingClientRect();
    const bounds = picker.getBoundingClientRect();
    const minLeft = leftEdge + margin, minTop = topEdge + margin;
    const maxLeft = Math.max(minLeft, leftEdge + width - bounds.width - margin);
    const maxTop = Math.max(minTop, topEdge + height - bounds.height - margin);
    let left = anchorRect ? anchorRect.left : leftEdge + (width - bounds.width) / 2;
    let top = anchorRect ? anchorRect.bottom + gap : topEdge + (height - bounds.height) / 2;
    if (anchorRect && top + bounds.height > topEdge + height - margin && anchorRect.top - gap - bounds.height >= minTop) top = anchorRect.top - gap - bounds.height;
    picker.style.left = `${clamp(left, minLeft, maxLeft)}px`;
    picker.style.top = `${clamp(top, minTop, maxTop)}px`;
  }

  function schedulePosition() {
    if (!positionFrame && isOpen()) positionFrame = requestAnimationFrame(position);
  }

  function dismissed() {
    fallbackOpen = false;
    finishGesture();
    screenController?.abort();
    anchor?.setAttribute('aria-expanded', 'false');
    if (positionFrame) cancelAnimationFrame(positionFrame);
    positionFrame = 0;
  }

  function close() {
    finishGesture();
    if (isOpen()) {
      if (typeof picker.hidePopover === 'function') picker.hidePopover();
      else picker.hidden = true;
    }
    dismissed();
    if (anchor?.isConnected) anchor.focus({ preventScroll: true });
  }

  function open(nextAnchor) {
    finishGesture();
    if (anchor !== nextAnchor) anchor?.setAttribute('aria-expanded', 'false');
    anchor = nextAnchor || anchor;
    anchorRect = anchor?.getBoundingClientRect() || null;
    anchor?.setAttribute('aria-controls', picker.id);
    anchor?.setAttribute('aria-expanded', 'true');
    dirty.clear();
    setError();
    configureChannels();
    refresh();
    hex.value = color.toUpperCase();
    const values = space.value === 'hsl' ? rgbToHsl(fromHex(color), hsv.h) : fromHex(color);
    channels.forEach((input, index) => { input.value = String(values[index]); });
    // Override the UA's centered popover inset before measuring its real, constrained size.
    picker.style.left = '0px';
    picker.style.top = '0px';
    picker.style.margin = '0';
    picker.style.right = 'auto';
    picker.style.bottom = 'auto';
    if (!isOpen()) {
      if (typeof picker.showPopover === 'function') picker.showPopover();
      else { picker.hidden = false; fallbackOpen = true; }
    }
    picker.scrollTop = 0;
    position();
    sv.focus({ preventScroll: true });
  }

  function updatePoint(event) {
    const bounds = sv.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    hsv.s = clamp((event.clientX - bounds.left) / bounds.width, 0, 1);
    hsv.v = 1 - clamp((event.clientY - bounds.top) / bounds.height, 0, 1);
    setError();
    apply(toHex(hsvToRgb(hsv)));
  }

  sv.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.isPrimary === false) return;
    event.preventDefault();
    sv.focus({ preventScroll: true });
    beginGesture('sv-pointer', sv, event.pointerId);
    sv.setPointerCapture(event.pointerId);
    updatePoint(event);
  });
  sv.addEventListener('pointermove', event => {
    if (gesture?.kind === 'sv-pointer' && gesture.pointerId === event.pointerId) updatePoint(event);
  });
  sv.addEventListener('pointerup', event => {
    if (gesture?.kind !== 'sv-pointer' || gesture.pointerId !== event.pointerId) return;
    updatePoint(event);
    finishGesture();
  });
  sv.addEventListener('pointercancel', event => {
    if (gesture?.kind === 'sv-pointer' && gesture.pointerId === event.pointerId) finishGesture(true);
  });
  sv.addEventListener('lostpointercapture', event => {
    if (gesture?.kind === 'sv-pointer' && gesture.pointerId === event.pointerId) finishGesture();
  });
  sv.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    beginGesture('sv-key', sv);
    const step = event.shiftKey ? 0.1 : 0.01;
    if (event.key === 'ArrowLeft') hsv.s = clamp(hsv.s - step, 0, 1);
    if (event.key === 'ArrowRight') hsv.s = clamp(hsv.s + step, 0, 1);
    if (event.key === 'ArrowUp') hsv.v = clamp(hsv.v + step, 0, 1);
    if (event.key === 'ArrowDown') hsv.v = clamp(hsv.v - step, 0, 1);
    setError();
    apply(toHex(hsvToRgb(hsv)));
  });
  sv.addEventListener('keyup', event => {
    if (event.key.startsWith('Arrow') && gesture?.kind === 'sv-key') finishGesture();
  });
  sv.addEventListener('blur', () => {
    if (gesture?.kind === 'sv-key') finishGesture();
  });

  hue.addEventListener('pointerdown', event => {
    if (event.button === 0 && event.isPrimary !== false) beginGesture('hue', hue, event.pointerId);
  });
  hue.addEventListener('input', () => {
    const value = Number(hue.value);
    if (!Number.isFinite(value) || value < 0 || value > 359) return;
    beginGesture('hue', hue);
    hsv.h = value;
    setError();
    apply(toHex(hsvToRgb(hsv)));
  });
  hue.addEventListener('change', () => {
    const value = Number(hue.value);
    if (Number.isFinite(value) && value >= 0 && value <= 359) {
      beginGesture('hue', hue);
      hsv.h = value;
      apply(toHex(hsvToRgb(hsv)));
    }
    finishGesture();
  });
  hue.addEventListener('keyup', event => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key) && gesture?.kind === 'hue') finishGesture();
  });
  hue.addEventListener('blur', () => { if (gesture?.kind === 'hue') finishGesture(); });
  window.addEventListener('pointerup', event => {
    if (gesture?.kind === 'hue' && gesture.pointerId === event.pointerId) finishGesture();
  });
  window.addEventListener('pointercancel', event => {
    if (gesture?.kind === 'hue' && gesture.pointerId === event.pointerId) finishGesture(true);
  });

  native.addEventListener('input', () => {
    const next = validHex(native.value);
    if (!next) return;
    beginGesture('native', native);
    hsv = rgbToHsv(fromHex(next), hsv.h);
    setError();
    apply(next);
  });
  native.addEventListener('change', () => {
    const next = validHex(native.value);
    if (next) {
      beginGesture('native', native);
      hsv = rgbToHsv(fromHex(next), hsv.h);
      apply(next);
    }
    finishGesture();
  });
  native.addEventListener('blur', () => { if (gesture?.kind === 'native') finishGesture(); });

  hex.addEventListener('input', () => { dirty.add(hex); setError(); });
  hex.addEventListener('change', () => commitHex(hex.value));
  hex.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); commitHex(hex.value); }
    if (event.key === 'Escape') { dirty.delete(hex); hex.value = color.toUpperCase(); setError(); }
  });
  hex.addEventListener('blur', () => { if (!dirty.has(hex)) refresh(); });

  channels.forEach(input => {
    input.addEventListener('input', () => {
      dirty.add(input);
      beginGesture('channel', input);
      updateChannels(false);
    });
    input.addEventListener('change', () => {
      beginGesture('channel', input);
      if (updateChannels(true)) channels.forEach(channel => dirty.delete(channel));
      finishGesture();
    });
    input.addEventListener('keydown', event => {
      if (event.key === 'Enter') {
        event.preventDefault();
        beginGesture('channel', input);
        if (updateChannels(true)) channels.forEach(channel => dirty.delete(channel));
        finishGesture();
      }
      if (event.key === 'Escape') {
        channels.forEach(channel => dirty.delete(channel));
        finishGesture();
        const values = space.value === 'hsl' ? rgbToHsl(fromHex(color), hsv.h) : fromHex(color);
        channels.forEach((channel, index) => { channel.value = String(values[index]); });
        setError();
      }
    });
    input.addEventListener('blur', () => {
      if (gesture?.kind === 'channel' && gesture.element === input) finishGesture();
      if (!dirty.has(input)) refresh();
    });
  });
  space.addEventListener('change', () => {
    finishGesture();
    channels.forEach(input => dirty.delete(input));
    configureChannels();
    setError();
    refresh();
  });

  for (const container of [currentSwatches, recentSwatches]) {
    container.addEventListener('click', event => {
      const button = event.target.closest('button[data-color]');
      if (button && container.contains(button)) commitHex(button.dataset.color, button);
    });
  }
  $('color-close').addEventListener('click', close);
  $('color-sample').addEventListener('click', () => { close(); sampleCanvas(); });
  screen.addEventListener('click', async () => {
    if (!canSampleScreen || screenController) return;
    finishGesture();
    setError();
    const controller = new AbortController();
    screenController = controller;
    screen.disabled = true;
    try {
      const result = await new window.EyeDropper().open({ signal: controller.signal });
      if (!controller.signal.aborted) commitHex(result.sRGBHex, screen);
    } catch (failure) {
      if (failure?.name !== 'AbortError' && !controller.signal.aborted) setError('屏幕取色未完成，请重试或使用画布取色。');
    } finally {
      if (screenController === controller) screenController = null;
      screen.disabled = !canSampleScreen;
    }
  });
  picker.addEventListener('toggle', event => {
    if (event.newState === 'closed') dismissed();
    else schedulePosition();
  });
  picker.addEventListener('keydown', event => {
    if (event.key === 'Escape' && fallbackOpen) close();
  });
  window.addEventListener('resize', schedulePosition);
  window.addEventListener('scroll', event => {
    if (!(event.target instanceof Node) || (event.target !== picker && !picker.contains(event.target))) schedulePosition();
  }, true);
  window.visualViewport?.addEventListener('resize', schedulePosition);
  window.visualViewport?.addEventListener('scroll', schedulePosition);
  configureChannels();
  refresh();
  return { open, refresh, close };
}
