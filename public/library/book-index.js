import bibliography from './research/book-bibliography.json' with {type:'json'};
import {canonicalBookId} from './book-identifiers.js';
import {bookSubjects} from './book-subjects.js';

// 一册书的检索索引：题名与责任者、主题词、各版次的出版社／ISBN／年代，以及能否在线阅读。
// 图书录入写入的版次可缺出版年、出版社或 ISBN，缺项按空串处理。
export function bookIndexEntry(book, sources=bibliography) {
  const source=book.record.source || {};
  const fields = new Map();
  for (const line of String(book.record.notes || '').split(/\r?\n/)) {
    const match = /^(简介|目录|副标题|出版社|出版年|ISBN)[：:]\s*(.+)$/u.exec(line.trim());
    if (match) fields.set(match[1], [fields.get(match[1]), match[2]].filter(Boolean).join(' '));
  }
  const contents = (book.record.contents || []).map(row => typeof row === 'string' ? row : row.title);
  const year = String(source.year || fields.get('出版年') || '').match(/\d{4}/)?.[0];
  const entry=sources[canonicalBookId(book.id)];
  const versions=entry?.editions?.map(ed=>({
    publisher:String(ed.publisher || '').toLocaleLowerCase(),isbn:(ed.isbn || []).join(' ').toUpperCase(),decade:ed.year?String(ed.year).slice(0,3)+'0':''
  })) || [{
    publisher:(fields.get('出版社') || '').toLocaleLowerCase(),
    isbn:(fields.get('ISBN') || '').replace(/[\s-]/g,'').toUpperCase(),decade:year?year.slice(0,3)+'0':''
  }];
  return {
    versions,
    text: [book.title, fields.get('副标题'), source.author,...(entry?.contributors||[]).map(c=>c.name),...(entry?.editions||[]).map(ed=>ed.title)].filter(Boolean).join(' ').toLocaleLowerCase(),
    subject: [book.title, fields.get('简介'), fields.get('目录'), ...bookSubjects(book.record).map(s=>s.name), ...contents].filter(Boolean).join(' ').toLocaleLowerCase(),
    readable: Boolean(source.readerPath)
  };
}

// 卡片各条件须同时满足；留空的条件恒成立，所以全部留空时检得册数就是书目总数。
export function bookIndexMatches(entry, {term='', subject='', publisher='', isbn='', decade='', readable=false}={}) {
  return entry.text.includes(term.trim().toLocaleLowerCase()) && subject.trim().toLocaleLowerCase().split(/\s+/u).every(word => entry.subject.includes(word))
    && entry.versions.some(v=>v.publisher.includes(publisher.trim().toLocaleLowerCase()) && v.isbn.includes(isbn.replace(/[\s-]/g, '').toUpperCase()) && (!decade || decade === v.decade))
    && (!readable || entry.readable);
}

export function mountBookIndex(page, books) {
  const drawer = document.createElement('details');
  drawer.className = 'book-index';
  drawer.innerHTML = `<summary aria-label="书目检索"><span class="book-index-grip" aria-hidden="true"></span></summary>
    <form class="book-index-card" role="search" aria-label="书目检索">
      <header><h2>图书目录卡</h2><output aria-live="polite"></output></header>
      <label class="wide"><span>题名／责任者</span><input type="search" name="term" placeholder="书名、著者、绘者或编者"></label>
      <label class="wide"><span>内容关键词</span><input type="search" name="subject" placeholder="检索题名、简介、目录或民族与族群"></label>
      <label><span>出版社</span><input type="search" name="publisher" placeholder="出版机构名称"></label>
      <label><span>出版年代</span><select name="decade"><option value="">不限年代</option></select></label>
      <label class="wide"><span>ISBN</span><input type="search" name="isbn" placeholder="可省略连接号"></label>
      <footer><label class="book-index-readable"><input type="checkbox" name="readable">仅看可在线阅读的书</label><button type="reset">清除条件</button></footer>
    </form>`;
  const base = document.createElement('div');
  base.className = 'book-drawer-base';
  base.append(drawer);
  page.append(base);
  const handle = drawer.querySelector('summary');
  drawer.addEventListener('keydown', event => {
    if (event.key === 'Escape' && drawer.open) {
      drawer.open = false;
      handle.focus();
    }
  });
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
    drawer.open = distance < 0;
    dragged = true;
  });
  handle.addEventListener('pointercancel', () => { startY = undefined; });
  handle.addEventListener('click', event => {
    if (dragged && event.detail) event.preventDefault();
    dragged = false;
  });
  const form = drawer.querySelector('form');
  const {term, subject, publisher, isbn, decade, readable} = form.elements;
  const links = [...page.querySelectorAll('.ap-book')];
  const byId = new Map(books.map(book => [book.id, book]));
  const entries = links.map(link => ({link, ...bookIndexEntry(byId.get(decodeURIComponent(link.hash.slice('#/asset/'.length))))}));
  const decades = [...new Set(entries.flatMap(entry => entry.versions.map(v=>v.decade)).filter(Boolean))].sort().reverse();
  for (const value of decades) decade.add(new Option(value + ' 年代', value));
  function filter() {
    let count = 0;
    for (const entry of entries) {
      const match = bookIndexMatches(entry, {term:term.value, subject:subject.value, publisher:publisher.value, isbn:isbn.value, decade:decade.value, readable:readable.checked});
      entry.link.hidden = !match;
      entry.link.nextElementSibling.hidden = !match;
      if (match) count++;
    }

    form.querySelector('output').textContent = count ? '检得 ' + count + ' 册' : '未找到符合条件的图书';
    form.querySelector('button').disabled = !(term.value || subject.value || publisher.value || isbn.value || decade.value || readable.checked);
  }
  form.addEventListener('input', filter);
  form.addEventListener('reset', () => setTimeout(filter, 0));
  form.addEventListener('submit', event => event.preventDefault());
  filter();
}
