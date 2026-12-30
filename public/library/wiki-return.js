const key = 'ww-wiki-reading-position';
const currentPath = () => location.pathname + location.search + location.hash;

function save(value) {
  try { sessionStorage.setItem(key, JSON.stringify(value)); } catch {}
}
function read() {
  try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; }
}

export function linkToAccount(link) {
  function updateLink() {
    const target = new URL('/account.html', location.origin);
    target.searchParams.set('from', currentPath());
    link.href = target.href;
  }
  updateLink();
  window.addEventListener('hashchange', updateLink);
  link.addEventListener('click', () => {
    updateLink();
    saveReadingPosition();
  });
}

export function saveReadingPosition(returning=false) {
  const panels = [];
  const view = document.querySelector('#view');
  for (const panel of view.querySelectorAll('*')) {
    if (!panel.scrollTop && !panel.scrollLeft) continue;
    const steps = [];
    for (let node = panel; node !== view; node = node.parentElement) {
      steps.unshift(Array.prototype.indexOf.call(node.parentElement.children, node));
    }
    panels.push({steps, x:panel.scrollLeft, y:panel.scrollTop});
  }
  save({path:currentPath(), x:scrollX, y:scrollY, panels,returning});
}

export function linkBackToWiki(link) {
  const from = new URLSearchParams(location.search).get('from');
  if (!from) return;
  try {
    const target = new URL(from, location.origin);
    if (target.origin !== location.origin || !['/','/index.html'].includes(target.pathname)) return;
    link.href = target.href;
    link.addEventListener('click', () => {
      const position = read();
      if (position?.path === target.pathname + target.search + target.hash) save({...position, returning:true});
    });
  } catch {}
}

export function restoreReadingPosition() {
  const position = read();
  if (!position?.returning || position.path !== currentPath()) return;
  save(null);
  const view = document.querySelector('#view');
  for (const {steps,x,y} of position.panels) {
    let panel = view;
    for (const index of steps) panel = panel?.children[index];
    panel?.scrollTo({left:x, top:y, behavior:'instant'});
  }
  window.scrollTo({left:position.x, top:position.y, behavior:'instant'});
}
