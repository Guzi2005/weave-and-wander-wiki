import {sourceMap} from '../public/library/source-map.js';
import {patternDirectories,groupPatterns} from '../public/library/pattern-directories.js';
import {overviewGraph} from '../public/library/relation-overview.js';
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

test('同底图上的地点合并标注，跨州仍分图，地名各自可点',()=>{
  const db={records:[]};
  addLiangshanRecords(db);
  const pairs=db.records.filter(r=>r.source.places?.length===2);
  assert.equal(pairs.length,44);
  for(const record of pairs){
    const html=sourceMap(record);
    assert.equal(html.match(/<figure/g)?.length,1);
    for(const {regionId} of record.source.places)assert.ok(html.includes('#/region/'+regionId));
  }
  const html=sourceMap(pairs.find(r=>r.id==='WW-LSYI-P045-05'));
  assert.match(html,/布拖县/);
  assert.match(html,/普格县/);
  const mixed=sourceMap({source:{places:['513429','513429','511102'].map(regionId=>({regionId}))}});
  assert.equal(mixed.match(/<figure/g).length,2);
  assert.equal(mixed.match(/513429"/g).length,2);
});

test('凉山图版按部位、纹义分组，目录和全站图谱逐级收全',()=>{
  const db={records:[]};
  addLiangshanRecords(db);
  const dir=patternDirectories.find(d=>d.bookId===liangshanBookId);
  const {groups,loose}=groupPatterns(dir,db.records,r=>r);
  assert.deepEqual(groups.map(row=>row.members.length),[10,8,2,5,5,4,5,3]);
  assert.deepEqual(loose.map(r=>r.id),['WW-LSYI-P019-02']);
  const plates=[...groups.flatMap(row=>row.members),...loose];
  assert.equal(new Set(plates.map(r=>r.id)).size,43);
  const graph=new Map(plates.map(r=>['#/asset/'+r.id,{label:r.title,href:'#/asset/'+r.id,edges:[]}]));
  const index=overviewGraph(graph,plates.map(record=>({record,kind:'motifs'})));
  const root=index.get('#/relations?group='+dir.id);
  assert.equal(root.members.length,9);
  const chest=root.members.find(n=>n.label==='胸襟纹饰');
  for(const id of ['P018-03','P024-01'])assert.ok(chest.members.some(n=>n.href.endsWith(id)));
});
