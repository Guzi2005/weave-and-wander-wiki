import {isBookFavorite} from './profile-books.js';
const ENTRY_PATTERNS = [
  [/^#\/asset\/[^?]+/, '资产'],
  [/^#\/record\/[^?]+/, '档案'],
  [/^#\/research\/websites\/entries\/[^?]+/, '站点'],
  [/^#\/research\/books\/[^?]+/, '书目'],
  [/^#\/research\/techniques\/entries\/[^?]+/, '工艺'],
  [/^#\/region\/[^?]+/, '地域'],
];

const BOOKMARK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12v17l-6-4.2L6 21V4Z"/></svg>';

function currentEntryMeta(view) {
  // Unlike record routes, the IP is in the query. Save its canonical directory link.
  const paper=view.querySelector('.doll-ip-title[data-paper-href]');
  if(paper){
    const img=view.querySelector('.paper-plates img, .doll-single img, .doll-editions img');
    const src=img?.getAttribute('src')||'';
    return {href:paper.dataset.paperHref,title:paper.textContent.trim().slice(0,120),
      cover:src.startsWith('/')&&src.length<=240?src:'',kind:'纸偶',h1:paper};
  }
  const hash = location.hash.split('?')[0];
  const overview = view.querySelector('.ap-book-overview');
  const book = Boolean(overview) || isBookFavorite({href:hash});
  const matched = ENTRY_PATTERNS.find(([re]) => re.test(hash));
  if (!matched && !book) return null;
  const h1 = view.querySelector('h1');
  if (!h1) return null;
  const clone = h1.cloneNode(true);
  clone.querySelectorAll('.wiki-fav-btn').forEach(n => n.remove());
  const title = (clone.textContent || document.title.replace(/\s*·\s*W&W Wiki$/, '')).trim().slice(0, 120);
  if (!title) return null;
  // 书目详情以 .ap-book-overview 中的主图作为封面，避免误取页面上的其他插图。
  const img = book
    ? (overview && (overview.querySelector('.ap-main-image img') || overview.querySelector('.ap-book-pages figure:first-child img') || overview.querySelector('img')))
      || view.querySelector('.research-book-cover img, .ap-main-image img')
    : view.querySelector('.site-collage-tile img, .ap-hero img, .detail-model img, .research-book-cover img, main img[src^="/"]');
  let cover = '';
  if (img) {
    const src = img.getAttribute('src') || '';
    if (src.startsWith('/') && src.length <= 240 && !src.includes('ww-logo')) cover = src;
  }
  return { href: hash, title, cover, kind: book ? '书目' : matched[1], h1 };
}

export function mountEntryFavorite({ view, getUser, setUser }) {
  view.querySelector('.wiki-fav-btn')?.remove();
  const user = getUser?.();
  if (!user && !view.querySelector('.doll-ip-title[data-paper-href]')) return;
  const meta = currentEntryMeta(view);
  if (!meta) return;

  const list = () => Array.isArray(getUser()?.favorites) ? getUser().favorites : [];
  const isSaved = () => list().some(item => item.href === meta.href);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'wiki-fav-btn';
  btn.innerHTML = BOOKMARK_SVG;

  function sync() {
    const saved = isSaved();
    btn.setAttribute('aria-pressed', String(saved));
    btn.classList.toggle('is-saved', saved);
    btn.title = !getUser?.() ? '登录后收藏' : saved ? '已收藏，点击取消' : '收藏到个人主页';
    btn.setAttribute('aria-label', btn.title);
  }
  sync();

  let busy = false;
  btn.onclick = async () => {
    if (busy) return;
    if (!getUser?.()) {
      document.querySelector('.wiki-account-link')?.click();
      return;
    }
    busy = true;
    btn.disabled = true;
    const prev = list();
    const next = isSaved()
      ? prev.filter(item => item.href !== meta.href)
      : [{ href: meta.href, title: meta.title, cover: meta.cover, kind: meta.kind }, ...prev].slice(0, 36);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ favorites: next }),
      });
      const data = await res.json();
      if (!res.ok || !data.user) throw Error('收藏未更新，请稍后重试');
      setUser?.(data.user);
      sync();
    } catch {
      btn.title = '收藏未更新，请稍后重试';
      btn.setAttribute('aria-label',btn.title);
    }
    finally {
      busy = false;
      btn.disabled = false;
    }
  };

  meta.h1.append(btn);
}
