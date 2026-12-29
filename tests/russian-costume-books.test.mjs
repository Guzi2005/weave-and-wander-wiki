import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {russianCostumeBooks as books} from '../public/library/russian-costume-books.js';
import {includePrintBook} from '../public/library/uyghur-print-book.js';
import {bookIndexEntry} from '../public/library/book-index.js';
import {bookMetadata,isPublicBookNote} from '../public/library/book-metadata.js';
import {bookReadings} from '../public/library/book-readings.js';

test('俄文服饰书保留五张供图，馆藏目录不标作全文，另版明确标年',()=>{
  const data={records:[]};
  includePrintBook(data);
  includePrintBook(data);
  assert.equal(books.length,9);
  for(const b of books){
    assert.equal(data.records.filter(r=>r.id===b.id).length,1);
    if(books.indexOf(b)<5)assert.ok(existsSync(new URL('../public'+b.media[0].path,import.meta.url)));
    assert.ok(bookIndexEntry(b).text.includes(b.bookTitles.foreign.toLowerCase()));
    assert.ok(!b.notes.includes('简介：'));
  }
  assert.deepEqual(books.filter(b=>bookIndexEntry(b).readable).map(b=>b.id),['WW-BIB-TRNK-1997','WW-BIB-RIKS-2014','WW-BIB-RNK-PARMON-1994','WW-BIB-RNK-GIM','WW-BIB-RK-MUD-2020']);
  assert.match(bookReadings(books[4].id)[0][0],/另版.*1945/);
  assert.equal(Object.fromEntries(bookMetadata(books[4]).main).编者[0],books[4].source.author);
  assert.doesNotMatch(books[1].notes,/364-5/);
});

import {plates} from '../public/library/mudragel-plates.js';

test('彼尔姆分册互链，三种扫描本分别对应原书，图版按印页换算',()=>{
  for(const [a,b] of [[3,5],[5,3]]){
    assert.ok(books[a].readingLinks.some(([,href])=>href==='#/asset/'+books[b].id));
    assert.match(books[a].notes,/ISBN：978/);
  }
  assert.deepEqual(books.slice(6).map(b=>bookReadings(b.id)[0][1].split('/').pop()),['AQUwMoqR0CQKd','SItTE6tm0MLrr','oEWQo3yioJsZ4']);
  assert.equal(new Set(plates.map(p=>p.page)).size,114);
  for(const p of plates){
    assert.ok(p.name&&p.position&&p.url.endsWith('/'+String(p.page+1).padStart(3,'0')+'.webp'));
    if(p.issue)assert.match(p.credit,/ДеАгостини/);
  }
  assert.match(plates.find(p=>p.page===383).credit,/收藏/);
});

test('公开书目保留原书版权、印数与版本说明，其他同名本地附注继续过滤',()=>{
  for(const b of books){
    const notes=b.notes.split('\n').filter(isPublicBookNote).join('\n');
    assert.equal(notes,b.notes);
  }
  assert.equal(isPublicBookNote('版权：内部核对中'),false);
  assert.equal(isPublicBookNote('版本说明：本地备注'),false);
});
