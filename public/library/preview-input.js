// Leave camera controls, picking and touch gestures to each viewer. Suppress
// browser gestures only on the preview or during a drag that started there.
export function guardPreview(surface, {signal, enabled = () => true} = {}) {
  const win = surface.ownerDocument.defaultView;
  const events = new AbortController();
  const local = {capture:true, signal:events.signal};
  const prevent = event => event.preventDefault();
  let drag;

  for (const type of ['contextmenu', 'dragstart', 'selectstart', 'auxclick']) {
    surface.addEventListener(type, event => {
      if (enabled()) prevent(event);
    }, local);
  }

  function finish() {
    drag?.events.abort();
    drag = null;
  }
  function cancel() {
    if (!drag) return;
    const {pointerId, pointerType} = drag;
    finish();
    // OrbitControls tracks movement on document until pointerup/cancel.
    // Also clear the viewer's own rotation, tap and part-drag state.
    surface.dispatchEvent(new win.PointerEvent('pointercancel', {
      pointerId, pointerType, isPrimary:true, bubbles:true
    }));
    if (surface.hasPointerCapture(pointerId)) surface.releasePointerCapture(pointerId);
  }
  surface.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button > 2 || !enabled()) return;
    prevent(event);
    if (drag) cancel();
    const {pointerId, pointerType} = event;
    const owner = event.target.closest('button, [tabindex]') ?? surface;
    if (surface.contains(owner) && owner.tabIndex >= 0) owner.focus({preventScroll:true});
    drag = {pointerId, pointerType, events:new AbortController()};
    const active = {signal:drag.events.signal, capture:true};
    for (const type of ['dragstart', 'selectstart', 'contextmenu']) {
      win.addEventListener(type, prevent, active);
    }
    win.addEventListener('blur', cancel, {signal:active.signal});
    win.addEventListener('pointermove', e => {
      if (e.pointerId === pointerId && !e.buttons) cancel();
    }, active);
    for (const type of ['pointerup', 'pointercancel']) {
      win.addEventListener(type, e => {
        if (e.pointerId !== pointerId) return;
        if (!surface.contains(e.target)) return cancel();
        finish();
        // Windows may send contextmenu to the element under the release
        // point after capture has ended, outside the original canvas.
        if (type === 'pointerup' && e.button === 2) {
          const menu = e => e.preventDefault();
          win.addEventListener('contextmenu', menu, {capture:true, once:true, signal:events.signal});
          win.setTimeout(() => win.removeEventListener('contextmenu', menu, true), 0);
        }
      }, active);
    }
    surface.addEventListener('lostpointercapture', e => {
      if (e.pointerId === pointerId) cancel();
    }, active);
  }, local);

  function dispose() {
    if (drag && surface.hasPointerCapture(drag.pointerId)) surface.releasePointerCapture(drag.pointerId);
    finish();
    events.abort();
  }
  signal?.addEventListener('abort', dispose, {once:true});
  return dispose;
}
