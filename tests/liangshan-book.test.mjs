import test from 'node:test';
import assert from 'node:assert/strict';
import {addLiangshanRecords} from '../lib/liangshan-book.mjs';
import {renderLiangshanBranch} from '../public/library/liangshan-branches.js';
import {liangshanId,liangshanBookId,localBranches} from '../public/library/liangshan-regions.js';

test('图版归原书章节，支系与地区单独索引',()=>{
  const db={records:[]};
  addLiangshanRecords(db);
  const count=db.records.length;
  addLiangshanRecords(db);
  assert.equal(db.records.length,count);
  const children=db.records.filter(r=>r.source.record_id===liangshanBookId);
  assert.equal(children.length,198);
  assert.equal(new Set(children.map(r=>r.id)).size,children.length);
  assert.ok(children.every(r=>r.source.pdfPage===Number(r.source.pages)+4));
  assert.ok(children.some(r=>r.source.chapter==='大裤脚地区服装简介'));
  assert.ok(children.every(r=>r.media.length && r.source.branchLabel==='凉山彝族'));
  assert.equal(children.filter(r=>r.media.some(m=>m.label==='纹样概览')).length,22);
  assert.ok(children.every(r=>!r.source.regionHref));
  const region=renderLiangshanBranch(liangshanId+'-meigu');
  assert.match(region,/美姑地区/);
  assert.match(region,/义诺/);
  assert.match(region,/#\/region\/513436/);
  assert.match(region,/#\/asset\/WW-LSYI-/);
  for(const id of [liangshanId,liangshanId+'-meigu',...localBranches.map(b=>b.id)]){
    const article=renderLiangshanBranch(id);
    assert.doesNotMatch(article,/<h[12]>[^<]*裤脚/);
  }
});
