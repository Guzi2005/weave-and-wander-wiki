export const dockControls = `
  <button type="button" class="ag-dock-handle" aria-label="显示底部工具栏" aria-expanded="false" aria-controls="ag-toolbar"></button>
  <section class="ag-environment" id="ag-environment" aria-label="预览环境" hidden>
    <label class="ag-color-inline">背景色<input type="color" data-env="background" value="#161617"></label>
    <label class="ag-color-inline">光照色<input type="color" data-env="tint" value="#ffffff"></label>
    <label class="ag-light-level">光照强度<input type="range" data-env="intensity" min="0" max="200" step="5" value="100"><output>100%</output></label>
    <button type="button" data-env-reset>恢复默认</button>
    <button type="button" data-env-close>完成</button>
  </section>`;

export function bindDock(studio, preview, signal) {
  const dock = studio.querySelector('.ag-dock');
  const handle = studio.querySelector('.ag-dock-handle');
  const toggle = dock.querySelector('[aria-controls="ag-environment"]');
  const panel = studio.querySelector('.ag-environment');
  const { background, tint, intensity } = Object.fromEntries(
    [...panel.querySelectorAll('[data-env]')].map(el => [el.dataset.env, el]),
  );
  let custom = false;
  function apply() {
    const [r, g, b] = background.value.slice(1).match(/../g).map(part => parseInt(part, 16));
    studio.classList.toggle('light-env', custom ? .299*r + .587*g + .114*b > 148 : studio.dataset.backdrop === 'paper');
    panel.querySelector('output').value = intensity.value + '%';
    preview.setEnvironment({ background: custom ? background.value : '', tint: tint.value, intensity: intensity.valueAsNumber });
  }
  function preset(theme) {
    custom = false;
    background.value = theme === 'paper' ? '#f6f7f4' : '#161617';
    apply();
  }
  panel.addEventListener('input', event => {
    if (event.target === background) custom = true;
    apply();
  }, { signal });
  panel.querySelector('[data-env-reset]').addEventListener('click', () => {
    tint.value = '#ffffff';
    intensity.value = '100';
    preset(studio.dataset.backdrop);
  }, { signal });

  let timer, pending, near = false, dragging = false;
  function clear() {
    clearTimeout(timer);
    pending = undefined;
  }
  function show(open) {
    clear();
    studio.classList.toggle('dock-open', open);
    handle.setAttribute('aria-expanded', String(open));
    handle.setAttribute('aria-label', open ? '收起底部工具栏' : '显示底部工具栏');
    dock.inert = !open;
  }
  function schedule(open) {
    if (!open && (!panel.hidden || dragging || dock.querySelector(':focus-visible'))) return;
    if (pending === open) return;
    clear();
    if (open === studio.classList.contains('dock-open')) return;
    pending = open;
    timer = setTimeout(() => show(open), open ? 180 : 580);
  }
  function environment(open) {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) {
      show(true);
      if (toggle.matches(':focus-visible')) background.focus({ preventScroll: true });
    } else if (!near) schedule(false);
  }
  show(false);
  handle.addEventListener('click', () => {
    const open = dock.inert;
    environment(false);
    show(open);
  }, { signal });
  toggle.addEventListener('click', () => environment(panel.hidden), { signal });
  panel.querySelector('[data-env-close]').addEventListener('click', () => {
    toggle.focus({ preventScroll: true });
    environment(false);
  }, { signal });
  studio.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || event.buttons) return;
    const box = dock.getBoundingClientRect();
    near = event.clientX >= box.left - 16 && event.clientX <= box.right + 16 &&
      event.clientY >= studio.getBoundingClientRect().bottom - (dock.inert ? 44 : dock.offsetHeight + 42);
    schedule(near);
  }, { signal });
  studio.addEventListener('pointerleave', () => { near = false; schedule(false); }, { signal });
  document.addEventListener('pointerdown', event => {
    dragging = dock.contains(event.target);
    if (!dragging && !panel.contains(event.target) && !handle.contains(event.target)) {
      environment(false);
      near = false;
      schedule(false);
    }
  }, { signal });
  const release = () => { dragging = false; if (!near) schedule(false); };
  window.addEventListener('pointerup', release, { signal });
  window.addEventListener('pointercancel', release, { signal });
  dock.addEventListener('focusin', () => show(true), { signal });
  dock.addEventListener('focusout', () => queueMicrotask(() => { if (!near) schedule(false); }), { signal });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || dock.inert) return;
    event.stopPropagation();
    if (!panel.hidden) {
      toggle.focus({ preventScroll: true });
      environment(false);
    } else {
      handle.focus({ preventScroll: true });
      show(false);
    }
  }, { capture: true, signal });
  signal.addEventListener('abort', clear, { once: true });
  return preset;
}
