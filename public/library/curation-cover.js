import {curationRows,curationTimeline} from './curation-layout.js';

export function mountCurationCover(page) {
  const viewport = page.querySelector('.curation-viewport');
  const cover = page.querySelector('.curation-cover');
  const gallery = page.querySelector('.curation-masonry');
  if (!viewport || !cover || !gallery) return;
  const cards = [...gallery.querySelectorAll('.curation-exhibit')];
  const events = new AbortController();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, layoutFrame = 0;
  let header = 0, height = window.innerHeight, distance = 0;
  let pointerX = 0, pointerY = 0;

  function timeline() {
    return curationTimeline(window.scrollY, header, height, distance);
  }
  function paint() {
    frame = 0;
    if (!page.isConnected) return dispose();
    const state = timeline();
    page.style.setProperty('--cover-height', state.coverHeight + 'px');
    cover.style.setProperty('--cover-scale', state.coverScale);
    cover.style.setProperty('--cover-exit', state.exit + '%');
    cover.style.setProperty('--magnet-x', pointerX + 'px');
    cover.style.setProperty('--magnet-y', pointerY + 'px');
    gallery.style.setProperty('--gallery-opacity', state.opacity);
    gallery.style.setProperty('--gallery-x', -state.x + 'px');
    const entered = window.scrollY >= state.galleryStart - 1;
    cover.inert = !reduced.matches && entered;
    cover.style.visibility = !reduced.matches && entered ? 'hidden' : '';
    gallery.inert = !reduced.matches && !entered;
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function fit() {
    layoutFrame = 0;
    if (!page.isConnected) return dispose();
    header = Math.max(0, page.getBoundingClientRect().top + window.scrollY);
    height = window.innerHeight;
    if (cards.length) {
      const layout = curationRows(cards.map(card => {
        const image = card.querySelector('img');
        return image?.naturalWidth / image?.naturalHeight || 1;
      }), height, viewport.clientWidth);
      const lanes = layout.rows.map(row => {
        const lane = document.createElement('div');
        lane.className = 'curation-lane';
        for (const {index, width} of row) {
          cards[index].style.setProperty('--exhibit-width', width + 'px');
          lane.append(cards[index]);
        }
        return lane;
      });
      gallery.replaceChildren(...lanes);
      gallery.style.setProperty('--curation-row-height', layout.rowHeight + 'px');
      distance = Math.max(0, layout.width - viewport.clientWidth);
    }
    page.style.setProperty('--curation-height', timeline().sceneHeight + 'px');
    schedule();
  }
  function scheduleFit() {
    if (!layoutFrame) layoutFrame = requestAnimationFrame(fit);
  }
  function dispose() {
    events.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
    cancelAnimationFrame(layoutFrame);
  }
  cover.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reduced.matches) return;
    const rect = cover.getBoundingClientRect();
    pointerX = (event.clientX - rect.left - rect.width / 2) * .018;
    pointerY = (event.clientY - rect.top - rect.height / 2) * .018;
    schedule();
  }, {signal: events.signal});
  cover.addEventListener('pointerleave', () => {
    pointerX = pointerY = 0;
    schedule();
  }, {signal: events.signal});
  viewport.addEventListener('wheel', event => {
    if (reduced.matches || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    event.preventDefault();
    window.scrollBy(0, event.deltaX);
  }, {passive: false, signal: events.signal});
  gallery.addEventListener('keydown', event => {
    if (reduced.matches || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const state = timeline();
    const x = event.key === 'Home' ? 0 : event.key === 'End' ? distance
      : Math.max(0, Math.min(distance, state.x + (event.key === 'ArrowRight' ? 1 : -1) * viewport.clientWidth * .6));
    window.scrollTo({top: state.galleryStart + x, behavior: 'smooth'});
  }, {signal: events.signal});
  gallery.addEventListener('focusin', event => {
    if (reduced.matches) return;
    const card = event.target.closest('.curation-exhibit');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const state = timeline();
    const shift = rect.left < 0 ? rect.left : Math.max(0, rect.right - viewport.clientWidth);
    if (shift) window.scrollTo({top: state.galleryStart + Math.max(0, Math.min(distance, state.x + shift)), behavior: 'instant'});
  }, {signal: events.signal});
  gallery.addEventListener('load', scheduleFit, {capture: true, signal: events.signal});
  window.addEventListener('scroll', schedule, {passive: true, signal: events.signal});
  window.addEventListener('resize', scheduleFit, {signal: events.signal});
  window.addEventListener('hashchange', dispose, {once: true, signal: events.signal});
  reduced.addEventListener('change', scheduleFit, {signal: events.signal});
  const observer = new ResizeObserver(scheduleFit);
  for (const bar of document.querySelectorAll('.site-header,#section-nav')) observer.observe(bar);
  fit();
}
