import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {includePrintBook} from '../public/library/uyghur-print-book.js';
import {heritageBooks} from '../public/library/heritage-books.js';
import {bookIndexEntry} from '../public/library/book-index.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import fixture from './fixtures/library-data.mjs';

test('两批老书保留独立题名、扫描本、图版定位与许可说明',()=>{
  const db={...fixture,records:[...fixture.records]};
  includePrintBook(db);
  includePrintBook(db);
  const preview=createAssetPreview(db);
  assert.equal(new Set(heritageBooks.map(b=>b.id)).size,22);
  assert.equal(new Set(heritageBooks.map(b=>b.source.url)).size,22);
  for(const b of heritageBooks){
    assert.equal(db.records.filter(r=>r.id===b.id).length,1);
    assert.ok(bookIndexEntry(b).readable);
    for(const [,href] of b.readingLinks){
      if(href.includes('#page='))assert.ok(Number(href.split('#page=')[1])<=Number(b.notes.match(/扫描件 (\d+) 页/)[1]));
    }
    if(b.id.startsWith('WW-BIB-ETW-')){
      const other=b.source.year==='1912'?'1906':'1912';
      assert.ok(b.readingLinks.some(([,href])=>href==='#/asset/WW-BIB-ETW-'+other));
    }
    const html=preview.render('asset:'+b.id);
    assert.ok(html.includes('href="'+b.source.url+'"'),b.id);
    assert.ok(html.includes(b.id+':catalog')&&!html.includes(b.id+':intro'),b.id);
    for(const [,url] of b.readingLinks)assert.ok(html.includes(url),url);
    if(b.id==='WW-BIB-SVL-1909'){
      assert.match(html,/CC BY-NC-ND 4.0/);
      assert.match(html,/不得分发改编版本/);
      assert.match(b.coverSource,/^https:\/\/archive\.org\/download\/.+\/page\/cover_medium\.jpg$/);
      assert.ok(existsSync(new URL('../public'+b.media[0].path,import.meta.url)));
    }else if(b.id==='WW-BIB-NW-1968'){
      assert.match(html,/© 1968 Filter Press/);
      assert.match(b.coverSource,/^https:\/\/archive\.org\/download\/.+\/page\/cover_medium\.jpg$/);
      assert.ok(existsSync(new URL('../public'+b.media[0].path,import.meta.url)));
    }else assert.ok(existsSync(new URL('../public'+b.media[0].path,import.meta.url)),b.id);
  }
});


test('书目补缺按版本核对，重复刷新不混入英文原版年份',()=>{
  const data={records:[{id:'WW-BIB-ZSDFL-ZG',notes:'出版年：1867\nISBN：9787559447548'},
    {id:'WW-BIB-ENGC'},{id:'WW-BIB-XSL',source:{author:'黄大成'}}]};
  includePrintBook(data);
  const before=structuredClone(data.records.slice(0,3));
  includePrintBook(data);
  assert.deepEqual(data.records.slice(0,3),before);
  const [cn,en,lacquer]=before;
  assert.match(cn.notes,/出版年：2020/);
  assert.doesNotMatch(cn.notes,/出版年：1867/);
  assert.match(cn.notes,/译者：徐恒迦/);
  assert.equal(en.source.author,'Dion Clayton Calthrop');
  assert.equal(lacquer.source.place,'合肥');
  assert.ok(heritageBooks.every(b=>!b.notes.includes('简介：')));
});
