import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {includePrintBook} from '../public/library/uyghur-print-book.js';
import {heritageBooks} from '../public/library/heritage-books.js';
import {bookIndexEntry} from '../public/library/book-index.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import fixture from './fixtures/library-data.mjs';

test('十二种老书保留独立题名、扫描本、图版定位与许可说明',()=>{
  const db={...fixture,records:[...fixture.records]};
  includePrintBook(db);
  includePrintBook(db);
  const preview=createAssetPreview(db);
  assert.equal(new Set(heritageBooks.map(b=>b.id)).size,12);
  assert.equal(new Set(heritageBooks.map(b=>b.source.url)).size,12);
  for(const b of heritageBooks){
    assert.equal(db.records.filter(r=>r.id===b.id).length,1);
    assert.ok(bookIndexEntry(b).readable);
    const html=preview.render('asset:'+b.id);
    assert.ok(html.includes('href="'+b.source.url+'"'),b.id);
    assert.ok(html.includes(b.id+':catalog')&&html.includes(b.id+':intro'),b.id);
    for(const [,url] of b.readingLinks)assert.ok(html.includes(url),url);
    if(b.id==='WW-BIB-SVL-1909'){
      assert.match(html,/CC BY-NC-ND 4.0/);
      assert.match(html,/不得分发改编版本/);
      assert.equal(b.media.length,0);
    }else assert.ok(existsSync(new URL('../public'+b.media[0].path,import.meta.url)),b.id);
  }
});
