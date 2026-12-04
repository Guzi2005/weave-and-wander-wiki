import {loadSiteIndex, pickWanderItems} from './global-search.js';
import {lineIcon} from './line-icons.js';

const BUCKETS = [
  ['all', '全部'],
  ['costume', '服饰与模型'],
  ['motifs', '纹样与家纹'],
  ['research', '书目与研究'],
  ['region', '地域风土'],
];

export function mountHomeWander(container, el) {
  let bucket = 'all';
  let seen = new Set();
  let items = null;

  const titleRow = el('div', {class: 'home-wander-head'}, [
    el('div', {class: 'home-wander-copy'}, [
      el('h2', {text: '漫游模式'}),
      el('p', {text: '沿着一根针线，随机落入一件服饰、一枚家纹、一部图录或一处风土。'}),
    ]),
  ]);

  const filterBar = el('div', {class: 'home-wander-filters', role: 'group', 'aria-label': '漫游范围'});
  const filterBtns = BUCKETS.map(([key, label]) => {
    const btn = el('button', {type: 'button', 'aria-pressed': String(key === bucket), text: label});
    btn.onclick = () => {
      if (bucket === key) return;
      bucket = key;
      seen.clear();
      filterBtns.forEach(([k, b]) => b.setAttribute('aria-pressed', String(k === bucket)));
      renderCards();
    };
    filterBar.append(btn);
    return [key, btn];
  });

  const reroll = el('button', {type: 'button', class: 'home-wander-btn', text: '换一组'});
  const jump = el('button', {type: 'button', class: 'home-wander-btn is-primary'});
  jump.innerHTML = `${lineIcon('compass')}<span>随机漫游 ↗</span>`;

  const actions = el('div', {class: 'home-wander-actions'}, [reroll, jump]);
  titleRow.append(actions);
  const controls = el('div', {class: 'home-wander-bar'}, [filterBar]);
  const cards = el('div', {class: 'home-wander-cards', 'aria-live': 'polite'});
  const status = el('p', {class: 'home-wander-status', role: 'status', text: '正在整理漫游标本…'});

  container.replaceChildren(titleRow, controls, status, cards);

  function renderCards() {
    if (!items || !container.isConnected) return;
    let picks = pickWanderItems(items, {bucket, count: 3, exclude: seen});
    if (picks.length < 3) {
      seen.clear();
      picks = pickWanderItems(items, {bucket, count: 3});
    }
    picks.forEach(p => seen.add(p.href));
    status.textContent = '';
    status.hidden = true;
    cards.replaceChildren(...picks.map(item => {
      const thumb = el('div', {class: 'home-wander-thumb' + (item.cover ? '' : ' is-text')});
      if (item.cover) {
        thumb.append(el('img', {src: item.cover, alt: '', loading: 'lazy', decoding: 'async'}));
      } else {
        thumb.append(el('span', {text: item.title.slice(0, 2)}));
      }
      return el('a', {class: 'home-wander-card', href: item.href}, [
        thumb,
        el('div', {class: 'home-wander-meta'}, [
          el('small', {text: item.group}),
          el('strong', {text: item.title}),
          item.sub ? el('span', {text: item.sub}) : null,
        ]),
      ]);
    }));
  }

  reroll.onclick = () => renderCards();
  jump.onclick = () => {
    if (!items) return;
    const [pick] = pickWanderItems(items, {bucket, count: 1, exclude: seen});
    if (pick) {
      seen.add(pick.href);
      location.hash = pick.href;
    }
  };

  loadSiteIndex().then(loaded => {
    items = loaded;
    renderCards();
  }).catch(() => {
    if (!container.isConnected) return;
    status.hidden = false;
    status.textContent = '漫游索引暂不可用，请刷新页面重试。';
  });
}
