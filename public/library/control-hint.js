const tip = document.createElement('div');
tip.id = 'wiki-control-hint';
tip.className = 'wiki-control-hint';
tip.setAttribute('role', 'tooltip');
tip.hidden = true;
document.body.append(tip);

const controls = 'a,button,summary,input,select,textarea,[role="button"],[tabindex]';
let active;
let originalTitle;

function hide() {
  if (!active) return;
  if (!active.hasAttribute('title')) active.title = originalTitle;
  const ids = (active.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && id !== tip.id);
  if (ids.length) active.setAttribute('aria-describedby', ids.join(' '));
  else active.removeAttribute('aria-describedby');
  active = null;
  tip.hidden = true;
  if (tip.parentNode !== document.body) document.body.append(tip);
}

function show(event) {
  if (event.pointerType === 'touch') return;
  const control = event.target.closest?.(controls);
  if (control === active) return;
  hide();
  if (!control?.title?.trim() || control.matches('.origin-mark[aria-expanded="true"]')) return;
  active = control;
  originalTitle = control.title;
  tip.textContent = originalTitle;
  control.removeAttribute('title');
  control.setAttribute('aria-describedby', [control.getAttribute('aria-describedby'), tip.id].filter(Boolean).join(' '));
  // A modal dialog is in the browser's top layer, above every body z-index.
  const dialog = control.closest('dialog[open]');
  if (dialog) dialog.append(tip);
  tip.hidden = false;
  const box = control.getBoundingClientRect();
  const width = document.documentElement.clientWidth;
  const left = Math.max(6, Math.min(width - tip.offsetWidth - 6, box.left + (box.width - tip.offsetWidth) / 2));
  const top = box.bottom + tip.offsetHeight + 8 <= innerHeight ? box.bottom + 5 : Math.max(5, box.top - tip.offsetHeight - 5);
  tip.style.left = left + 'px';
  tip.style.top = top + 'px';
}

document.addEventListener('close', event => { if (event.target === tip.parentNode) hide(); }, true);
document.addEventListener('pointerover', show);
document.addEventListener('focusin', show);
for (const type of ['pointerout', 'focusout']) {
  document.addEventListener(type, event => {
    if (active?.contains(event.target) && !active.contains(event.relatedTarget)) hide();
  });
}
document.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); });
document.addEventListener('click', hide);
document.addEventListener('contextmenu', hide, true);
window.addEventListener('resize', hide);
window.addEventListener('scroll', hide, true);
window.addEventListener('hashchange', hide);
