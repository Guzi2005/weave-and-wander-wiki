import test from 'node:test';
import assert from 'node:assert/strict';
import {bookId,types,pdf,tableXIX} from '../public/library/lt-xix.js';
import {ltOpRecords} from '../public/library/lt-op-sources.js';
import {patternBrowser} from '../public/library/pattern-tree.js';

test('表 XIX 分页、缺值与原书定位',()=>{
  assert.equal(types.length,37);
  assert.deepEqual([81,82,83].map(n=>types.filter(t=>t.page===n).length),[13,12,12]);
  for(const [i,t] of types.entries()){
    assert.equal(t.no,i+1);
    assert.equal(t.values.length,5);
    assert.ok(t.values.every(v=>v===null||v==='—'||v>0&&v<=16));
  }
  assert.deepEqual(types[32].values,[1.25,3,5,null,16]);
  assert.deepEqual(types[33].values,[1,3,4,3,5.2]);
  const b=ltOpRecords.find(b=>b.id===bookId);
  assert.ok(b.readingLinks.some(([,url])=>url===pdf+'#page=81'));
  assert.match(b.notes,/9986-23-102-7/);
  assert.ok(tableXIX().includes('data-ai-section="WW-PAT-LT-10:regional-xix"'));
  const html=patternBrowser({settReference:s=>s.record_id},()=> '').render('WW-PAT-LT-10',[]);
  assert.ok(html.includes(bookId)&&html.includes('WW-BIB-LT-TUMENAS-2003'));
});
