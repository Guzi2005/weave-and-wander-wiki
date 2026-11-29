// The cover stays in place while downward scrolling draws it to the left.
export function mountCurationCover(page) {
  const intro = page.querySelector('.curation-intro');
  const cover = page.querySelector('.curation-cover');
  if (!intro || !cover) return;
  const events = new AbortController();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let start = 0;
  let travel = 1;
  let pointerX = 0;
  let pointerY = 0;

  function paint() {
    frame = 0;
    if (!page.isConnected) return dispose();
    const offset = Math.max(0, Math.min(travel, window.scrollY - start));
    const progress = offset / travel;
    page.style.setProperty('--cover-offset', offset + 'px');
    cover.style.setProperty('--cover-exit', -progress * 105 + '%');
    cover.style.setProperty('--magnet-x', pointerX + 'px');
    cover.style.setProperty('--magnet-y', pointerY + 'px');
    cover.inert = progress >= 1;
    page.querySelector('.curation-masonry').inert = !reduced.matches && progress < 1;
    cover.style.visibility = progress >= 1 ? 'hidden' : '';
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function fit() {
    start = page.getBoundingClientRect().top + window.scrollY;
    const top = Math.max(0, Math.min(start, window.innerHeight * .45));
    const height = Math.max(240, window.innerHeight - top);
    travel = height;
    page.style.setProperty('--cover-height', height + 'px');
    page.style.setProperty('--cover-travel', travel + 'px');
    schedule();
  }
  function dispose() {
    events.abort();
    observer.disconnect();
    cancelAnimationFrame(frame);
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
  window.addEventListener('scroll', schedule, {passive: true, signal: events.signal});
  window.addEventListener('resize', fit, {signal: events.signal});
  window.addEventListener('hashchange', dispose, {once: true, signal: events.signal});
  const observer = new ResizeObserver(fit);
  for (const bar of document.querySelectorAll('.site-header,#section-nav')) observer.observe(bar);
  fit();
}
