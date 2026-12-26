import {isBookFavorite,renderBookshelf} from './profile-books.js';
import { createShelf } from '../experience/shelf-store.js';
import { swatchThumbnail } from '../experience/swatches.js';
import { workThumbnail } from '../experience/work-thumbnails.js';
import { weaveTitle } from './word-gloss.js';

function workHref(row) {
  const id = encodeURIComponent(row.id);
  if (row.payload?.schema === 'ww-bead-material') return `/#/experience/material-lab?drawing=${id}`;
  if (row.payload?.schema === 'ww-motif') return `/#/experience/pattern?drawing=${id}`;
  if (row.payload?.schema === 'ww-ribbon') return `/#/experience/ribbon?drawing=${id}`;
  if (row.payload?.schema === 'ww-tessellation') return `/#/experience/sansheng?drawing=${id}`;
  if (row.payload?.schema === 'ww-plaid') return `/#/experience/plaid?drawing=${id}`;
  if (['ww-bead-strand','ww-bead-weave'].includes(row.payload?.schema)) return `/#/experience/beads?drawing=${id}`;
  if (row.payload?.schema === 'ww-ethnic-pendant') return `/#/experience/aigala?drawing=${id}`;
  if (row.payload?.schema === 'ww-color-set') return `/#/experience/swatches?drawing=${id}`;
  if (row.payload?.format === 'weave-papercut') return `/#/experience/cut?drawing=${id}`;
  return '/#/experience/shelf';
}

function workKindLabel(row) {
  if (row.payload?.schema === 'ww-bead-material') return '珠子材质';
  if (row.payload?.schema === 'ww-motif') return '纹样单元';
  if (row.payload?.schema === 'ww-ribbon') return '织带';
  if (row.payload?.schema === 'ww-tessellation') return '连续纹样';
  if (row.payload?.schema === 'ww-plaid') return '格纹';
  if (row.payload?.schema === 'ww-bead-weave') return weaveTitle;
  if (row.payload?.schema === 'ww-bead-strand') return '珠串';
  if (row.payload?.schema === 'ww-ethnic-pendant') return '民族挂件';
  if (row.payload?.schema === 'ww-layered-skirt') return '百褶裙';
  if (row.payload?.schema === 'ww-color-set') return '色卡';
  if (row.payload?.format === 'weave-papercut') return '剪贴';
  if (row.kind === 'palette') return '条带纹样';
  if (row.payload?.schema === 'ww-wiki-image') return '参考图';
  return '工坊图纸';
}

function renderWorkThumb(row) {
  if (row.payload?.schema === 'ww-color-set') {
    try { return swatchThumbnail(row.payload); } catch {}
  }
  return workThumbnail(row);
}

export function mountProfileShowcase({ favoritesHost, workshopHost, getUser, onSave }) {
  let shelf = null;
  try { shelf = createShelf(); } catch { shelf = null; }

  function renderFavorites() {
    if (!favoritesHost) return;
    const list = Array.isArray(getUser()?.favorites) ? getUser().favorites : [];
    favoritesHost.innerHTML = `
      <div class="profile-section-head">
        <h2>个人收藏</h2>
        ${list.length ? `<span class="profile-section-count">${list.length} 件</span>` : ''}
      </div>
      <div class="profile-favorites-grid"></div>
    `;
    const grid = favoritesHost.querySelector('.profile-favorites-grid');
    if (!list.length) {
      const empty = document.createElement('p');
      empty.className = 'profile-empty-note';
      empty.textContent = '在任意词条页点击右上角书签即可收藏到此。';
      grid.replaceWith(empty);
      return;
    }
    renderBookshelf(favoritesHost,list,onSave);
    favoritesHost.append(grid);
    const others=list.filter(item=>!isBookFavorite(item));
    if(!others.length)grid.remove();
    for (const item of others) {
      const card = document.createElement('div');
      card.className = 'profile-fav-item';

      const link = document.createElement('a');
      link.href = '/' + item.href;
      link.className = 'profile-fav-link';

      const thumb = document.createElement('span');
      thumb.className = 'profile-fav-thumb';
      if (item.cover) {
        const img = document.createElement('img');
        img.src = item.cover;
        img.alt = '';
        img.loading = 'lazy';
        thumb.append(img);
      } else {
        const mono = document.createElement('span');
        mono.className = 'profile-fav-glyph';
        mono.textContent = (item.title || '藏').slice(0, 2);
        thumb.append(mono);
      }

      const meta = document.createElement('span');
      meta.className = 'profile-fav-meta';
      const title = document.createElement('strong');
      title.textContent = item.title;
      meta.append(title);
      if (item.kind) {
        const sub = document.createElement('small');
        sub.textContent = item.kind;
        meta.append(sub);
      }

      link.append(thumb, meta);

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'profile-fav-remove';
      remove.title = '取消收藏';
      remove.setAttribute('aria-label', `取消收藏 ${item.title}`);
      remove.textContent = '×';
      remove.onclick = () => {
        const next = list.filter(entry => entry.href !== item.href);
        void onSave({ favorites: next });
      };

      card.append(link, remove);
      grid.append(card);
    }
  }

  function renderWorkshop() {
    if (!workshopHost) return;
    let rows = [];
    try { rows = shelf ? shelf.list() : []; } catch { rows = []; }
    const pinnedSet = new Set(Array.isArray(getUser()?.pinnedWorks) ? getUser().pinnedWorks : []);

    // 置顶作品优先，其余按更新时间倒序
    const sorted = [...rows].sort((a, b) => {
      const ap = pinnedSet.has(a.id) ? 1 : 0;
      const bp = pinnedSet.has(b.id) ? 1 : 0;
      if (ap !== bp) return bp - ap;
      return Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0);
    });

    workshopHost.innerHTML = `
      <div class="profile-section-head">
        <h2>工坊作品陈列</h2>
        <a class="profile-section-more" href="/#/experience/shelf">抽屉 ↗</a>
      </div>
      <div class="profile-works-grid"></div>
    `;
    const grid = workshopHost.querySelector('.profile-works-grid');
    if (!sorted.length) {
      const empty = document.createElement('p');
      empty.className = 'profile-empty-note';
      empty.innerHTML = '尚无工坊作品，前往 <a href="/#/experience/beads">串珠</a>、<a href="/#/experience/skirt">百褶裙</a> 或 <a href="/#/experience/swatches">色彩分析</a> 工坊创作并保存后将自动陈列于此。';
      grid.replaceWith(empty);
      return;
    }

    for (const row of sorted.slice(0, 8)) {
      const pinned = pinnedSet.has(row.id);
      const card = document.createElement('div');
      card.className = 'profile-work-item' + (pinned ? ' is-pinned' : '');

      const link = document.createElement('a');
      link.href = workHref(row);
      link.className = 'profile-work-link';
      const kindText = workKindLabel(row);
      link.setAttribute('aria-label', `${row.name}（${kindText}）`);
      link.innerHTML = `${renderWorkThumb(row)}<span class="profile-work-meta"><strong></strong><small></small></span>`;
      link.querySelector('strong').textContent = row.name;
      link.querySelector('small').textContent = kindText;

      const pinBtn = document.createElement('button');
      pinBtn.type = 'button';
      pinBtn.className = 'profile-work-pin';
      pinBtn.setAttribute('aria-pressed', String(pinned));
      pinBtn.title = pinned ? '取消置顶陈列' : '置顶陈列';
      pinBtn.textContent = pinned ? '★' : '☆';
      pinBtn.onclick = () => {
        const next = pinned
          ? [...pinnedSet].filter(id => id !== row.id)
          : [...pinnedSet, row.id].slice(0, 12);
        void onSave({ pinnedWorks: next });
      };

      card.append(link, pinBtn);
      grid.append(card);
    }
  }

  return {
    refresh() {
      renderFavorites();
      renderWorkshop();
    },
  };
}
