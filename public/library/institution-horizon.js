import {fitScene} from './institution-bounds.js';
export function wrapOffset(offset, span) {
  if (!Number.isFinite(span) || span <= 0) return 0;
  return ((offset % span) + span) % span;
}

export function shouldSuppressHorizonClick(travelDistance, threshold = 6) {
  return Number.isFinite(travelDistance) && travelDistance > threshold;
}

/**
 * 为「人文机构」横向天际线画廊装配自动无缝轮播、滚轮横移、鼠标/触屏拖拽与键盘导航。
 */
export function mountInstitutionHorizon(viewport, signal) {
  if (!viewport) return () => {};
  const track = viewport.querySelector('[data-horizon-track]');
  const primary = viewport.querySelector('[data-horizon-primary]');
  if (!track || !primary || !primary.children.length) return () => {};

  const existingClone = track.querySelector('[data-horizon-clone]');
  if (existingClone) existingClone.remove();

  const clone = primary.cloneNode(true);
  clone.removeAttribute('data-horizon-primary');
  clone.setAttribute('data-horizon-clone', 'true');
  clone.setAttribute('aria-hidden', 'true');
  for (const el of clone.querySelectorAll('a, button, [tabindex]')) {
    el.setAttribute('tabindex', '-1');
  }
  for(const scene of clone.querySelectorAll('svg.institution-composite')){
    fitScene(scene,[...scene.querySelectorAll('image[data-crop]')]);
  }
  track.append(clone);
  for (const img of track.querySelectorAll('img')) {
    img.loading = 'eager';
  }

  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let offset = 0;
  let hovered = false;
  let focused = false;
  let resumeAt = 0;
  let dragging = null;
  let suppressClick = false;
  let rafId = 0;
  let lastTime = performance.now();

  const spanWidth = () => primary.getBoundingClientRect().width || primary.scrollWidth || 0;

  function applyTransform() {
    const span = spanWidth();
    if (span <= 0) return;
    offset = wrapOffset(offset, span);
    track.style.transform = `translate3d(${(-offset).toFixed(2)}px, 0, 0)`;
  }

  function step(now) {
    if (signal?.aborted || !viewport.isConnected) return;
    const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.08);
    lastTime = now;
    const span = spanWidth();
    if (span > 0 && !reduced?.matches && !hovered && !focused && !dragging?.moved && now >= resumeAt) {
      offset = wrapOffset(offset + dt * 26, span);
      track.style.transform = `translate3d(${(-offset).toFixed(2)}px, 0, 0)`;
    }
    rafId = requestAnimationFrame(step);
  }

  const ac = new AbortController();
  const opts = { signal: ac.signal };

  viewport.addEventListener('pointerenter', () => { hovered = true; }, opts);
  viewport.addEventListener('pointerleave', () => { hovered = false; }, opts);
  viewport.addEventListener('focusin', () => { focused = true; }, opts);
  viewport.addEventListener('focusout', () => { focused = false; }, opts);

  viewport.addEventListener('wheel', event => {
    const raw = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (!raw) return;
    event.preventDefault();
    const scale = event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? viewport.clientWidth * 0.6 : 1;
    offset += raw * scale;
    resumeAt = performance.now() + 1200;
    applyTransform();
  }, { ...opts, passive: false });

  viewport.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    dragging = { id: event.pointerId, startX: event.clientX, lastX: event.clientX, travel: 0, moved: false };
    suppressClick = false;
  }, opts);

  viewport.addEventListener('pointermove', event => {
    if (!dragging || dragging.id !== event.pointerId) return;
    const dx = event.clientX - dragging.lastX;
    dragging.lastX = event.clientX;
    dragging.travel += Math.abs(dx);
    if (!dragging.moved && shouldSuppressHorizonClick(Math.abs(event.clientX - dragging.startX), 5)) {
      dragging.moved = true;
      suppressClick = true;
      viewport.classList.add('is-dragging');
      try { viewport.setPointerCapture(event.pointerId); } catch {}
    }
    if (dragging.moved) {
      offset -= dx;
      resumeAt = performance.now() + 1200;
      applyTransform();
    }
  }, opts);

  const endDrag = event => {
    if (!dragging || dragging.id !== event.pointerId) return;
    if (dragging.moved) {
      try {
        if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
      } catch {}
    }
    viewport.classList.remove('is-dragging');
    dragging = null;
  };
  viewport.addEventListener('pointerup', endDrag, opts);
  viewport.addEventListener('pointercancel', endDrag, opts);

  viewport.addEventListener('dragstart', event => {
    event.preventDefault();
  }, opts);

  viewport.addEventListener('click', event => {
    if (!suppressClick) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, { ...opts, capture: true });

  viewport.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      offset += 240;
      resumeAt = performance.now() + 1200;
      applyTransform();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      offset -= 240;
      resumeAt = performance.now() + 1200;
      applyTransform();
    }
  }, opts);

  const cleanup = () => {
    cancelAnimationFrame(rafId);
    ac.abort();
  };
  signal?.addEventListener('abort', cleanup, { once: true });

  rafId = requestAnimationFrame(step);
  return cleanup;
}
