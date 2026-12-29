import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {russianCostumeBooks as books} from '../public/library/russian-costume-books.js';
import {includePrintBook} from '../public/library/uyghur-print-book.js';
import {bookIndexEntry} from '../public/library/book-index.js';
import {bookMetadata} from '../public/library/book-metadata.js';
import {bookReadings} from '../public/library/book-readings.js';

test('俄文服饰书保留五张供图，馆藏目录不标作全文，另版明确标年',()=>{
  const data={records:[]};
  includePrintBook(data);
  includePrintBook(data);
  assert.equal(books.length,5);
  for(const b of books){
    assert.equal(data.records.filter(r=>r.id===b.id).length,1);
    assert.ok(existsSync(new URL('../public'+b.media[0].path,import.meta.url)));
    assert.ok(bookIndexEntry(b).text.includes(b.bookTitles.foreign.toLowerCase()));
    assert.ok(!b.notes.includes('简介：'));
  }
  assert.deepEqual(books.filter(b=>bookIndexEntry(b).readable).map(b=>b.id),['WW-BIB-TRNK-1997','WW-BIB-RIKS-2014']);
  assert.match(bookReadings(books[4].id)[0][0],/另版.*1945/);
  assert.equal(Object.fromEntries(bookMetadata(books[4]).main).编者[0],books[4].source.author);
  assert.doesNotMatch(books[1].notes,/364-5/);
});
