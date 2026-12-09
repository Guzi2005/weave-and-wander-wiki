// 方框页码导航：前后翻页箭头夹一整排页码方块，当前页高亮，首尾页常驻。
// 页数超出可用宽度时按容量折叠，窄屏自动少显示几个页码。
export function pageNavigation(el, current, total, href, {label = '项目列表分页'} = {}) {
  const nav = el('nav', {class: 'ich-number-pages', 'aria-label': label});
  function arrow(n, text, symbol) {
    return n >= 1 && n <= total
      ? el('a', {href: href(n), 'aria-label': text, text: symbol})
      : el('span', {'aria-label': text, 'aria-disabled': 'true', role: 'link', text: symbol});
  }
  const previous = arrow(current - 1, '上一页', '‹');
  const next = arrow(current + 1, '下一页', '›');
  const numbers = el('span', {class: 'ich-page-numbers'});
  nav.append(previous, numbers, next);
  let lastCapacity = 0;
  function layout() {
    const gap = parseFloat(getComputedStyle(nav).columnGap);
    const size = previous.getBoundingClientRect().width;
    const capacity = Math.max(5, Math.floor((nav.clientWidth + gap) / (size + gap)) - 2);
    if (capacity === lastCapacity) return;
    lastCapacity = capacity;
    let start = 1, end = total;
    if (total > capacity) {
      start = Math.max(2, current - Math.floor((capacity - 4) / 2));
      end = Math.min(total - 1, start + capacity - 5);
      if (start <= 3) { start = 1; end = capacity - 2; }
      else if (end >= total - 2) { start = total - capacity + 3; end = total; }
    }
    const items = [];
    function number(n) {
      items.push(el('a', {href: href(n), 'aria-label': '第 ' + n + ' 页',
        ...(n === current ? {'aria-current': 'page'} : {}), text: String(n)}));
    }
    const ellipsis = () => items.push(el('span', {class: 'ich-page-gap', 'aria-hidden': 'true', text: '…'}));
    if (start > 1) { number(1); ellipsis(); }
    for (let n = start; n <= end; n++) number(n);
    if (end < total) { ellipsis(); number(total); }
    numbers.replaceChildren(...items);
  }
  new ResizeObserver(layout).observe(nav);
  return nav;
}
