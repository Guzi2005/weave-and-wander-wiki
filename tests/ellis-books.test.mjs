import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {ellisBooks,ellisSite} from '../public/library/ellis-books.js';
import {withResearchPresets} from '../public/library/research-presets.js';
import {bookLanguages} from '../public/library/book-languages.js';
import {bookReadings} from '../public/library/book-readings.js';
import {bookIndexEntry,bookIndexMatches} from '../public/library/book-index.js';
import {includePrintBook} from '../public/library/uyghur-print-book.js';

test('Ellis Island Vintage 的 316 条来源对应 315 种书目，保留语种、册次和不同著者',()=>{
  assert.equal(withResearchPresets().filter(x=>x.id===ellisSite.id).length,1);
  const db={records:[]};
  includePrintBook(db);
  includePrintBook(db);
  const books=db.records.filter(b=>b.id.startsWith('WW-BIB-EIV-'));
  assert.equal(books.length,315);
  assert.equal(books.filter(b=>b.coverSource).length,314);
  const links=new Set();
  for(const b of books){
    assert.equal(b.source.website_id,ellisSite.id);
    assert.ok(existsSync('public'+b.media[0].path),b.id);
    assert.ok(b.bookTitles.chinese&&b.bookTitles.foreign);
    assert.ok(bookLanguages(b).every(l=>l.code),b.id);
    links.add(b.source.url);
    for(const [,url] of b.readingLinks||[])if(url.startsWith(ellisSite.url))links.add(url);
  }
  assert.equal(links.size,316);
  assert.equal(new Set(books.filter(b=>b.title==='Strój wilamowski').map(b=>b.source.author)).size,2);
  assert.equal(books.filter(b=>b.id.startsWith('WW-BIB-EIV-7866-')).length,5);
  assert.equal(books.find(b=>b.id==='WW-BIB-EIV-12700').coverNote,'本站题签');
});
test('图书检索可按中外题名及可读本筛选，受限的罗马尼亚文件单列',()=>{
  assert.equal(ellisBooks.filter(b=>bookReadings(b.id)).length,3);
  const entry=id=>bookIndexEntry(ellisBooks.find(b=>b.id==='WW-BIB-EIV-'+id));
  for(const term of ['克拉科夫','ludowe stroje','Seweryn Udziela'])assert.ok(bookIndexMatches(entry('035'),{term,readable:true}));
  assert.equal(entry('13480').readable,false);
});

test('书影均匹配公开构建的媒体白名单',()=>{
  const build=readFileSync(new URL('../build-public.mjs',import.meta.url),'utf8');
  const pattern=new RegExp(build.match(/const publicMediaPath=\/(.+)\/[a-z]*;/)[1]);
  for(const b of ellisBooks)assert.ok(pattern.test(b.media[0].path),b.id);
  assert.equal(pattern.test('/library/book-covers/ellis/../private.jpg'),false);
});
