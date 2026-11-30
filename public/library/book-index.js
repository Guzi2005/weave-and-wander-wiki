export function mountBookIndex(page, books) {
  const drawer = document.createElement('details');
  drawer.className = 'book-index';
  drawer.innerHTML = `<summary><span class="book-index-grip" aria-hidden="true"></span><span>书目检索卡</span></summary>
    <form class="book-index-card" role="search" aria-label="书目检索">
      <label>题名或责任者<input type="search" name="term" autocomplete="off" placeholder="输入书名、作者或编者"></label>
      <label>出版年代<select name="decade"><option value="">全部年代</option></select></label>
      <label class="book-index-readable"><input type="checkbox" name="readable">可在线阅读</label>
      <footer><output aria-live="polite"></output><button type="reset">清除条件</button></footer>
    </form>`;
  page.append(drawer);
  const handle = drawer.querySelector('summary');
  let startY;
  let dragged = false;
  handle.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    dragged = false;
    startY = event.clientY;
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener('pointerup', event => {
    if (!event.isPrimary || startY === undefined) return;
    const distance = event.clientY - startY;
    startY = undefined;
    if (Math.abs(distance) < 12) return;
    drawer.open = distance > 0;
    dragged = true;
  });
  handle.addEventListener('pointercancel', () => { startY = undefined; });
  handle.addEventListener('click', event => {
    if (dragged && event.detail) event.preventDefault();
    dragged = false;
  });
  const form = drawer.querySelector('form');
  const {term, decade, readable} = form.elements;
  const links = [...page.querySelectorAll('.ap-book')];
  const byId = new Map(books.map(book => [book.id, book]));
  const entries = links.map(link => {
    const book = byId.get(decodeURIComponent(link.hash.slice('#/asset/'.length)));
    const source = book.record.source || {};
    const year = String(source.year || '').match(/\d{4}/)?.[0];
    return {link, text: (book.title + ' ' + (source.author || '')).toLocaleLowerCase(),
      decade: year ? year.slice(0, 3) + '0' : '', readable: Boolean(source.readerPath)};
  });
  const decades = [...new Set(entries.map(entry => entry.decade).filter(Boolean))].sort().reverse();
  for (const value of decades) decade.add(new Option(value + ' 年代', value));
  function filter() {
    const query = term.value.trim().toLocaleLowerCase();
    let count = 0;
    for (const entry of entries) {
      const match = entry.text.includes(query) && (!decade.value || decade.value === entry.decade)
        && (!readable.checked || entry.readable);
      entry.link.hidden = !match;
      entry.link.nextElementSibling.hidden = !match;
      if (match) count++;
    }
    for (const group of page.querySelectorAll('.ap-shelf-group')) {
      group.hidden = !group.querySelector('.ap-book:not([hidden])');
    }
    form.querySelector('output').textContent = count ? '检得 ' + count + ' 册' : '未找到符合条件的图书';
    form.querySelector('button').disabled = !(term.value || decade.value || readable.checked);
  }
  form.addEventListener('input', filter);
  form.addEventListener('reset', () => setTimeout(filter, 0));
  form.addEventListener('submit', event => event.preventDefault());
  filter();
}
