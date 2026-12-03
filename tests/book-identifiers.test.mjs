import assert from 'node:assert/strict';
import test from 'node:test';
import {normalizeImportedBookIds} from '../lib/book-identifiers.mjs';
import {canonicalBookRoute} from '../public/library/book-identifiers.js';
import {liangshanBookId} from '../public/library/liangshan-regions.js';
import bibliography from '../public/library/research/book-bibliography.json' with {type:'json'};
import scanIndex from '../public/library/research/book-scan-index.json' with {type:'json'};
import scanPages from '../public/library/research/book-ocr.json' with {type:'json'};

test('馆藏编号迁移同步书架、引用、站内关联，同时保留媒体原路径',()=>{
  const id='WW-BIB-ZOT-NJSKSH93';
  const mediaPath='/media/zotero-njsksh93.webp';
  const db={records:[{id,media:[{path:mediaPath}]},{id:'WW-PLATE-A',source:{record_id:id},related_ids:[id]}],
    library:{records:{[id]:{link:'#/asset/'+id}}}, questions:[{record_id:id}]};
  normalizeImportedBookIds(db);
  assert.equal(db.records[0].id,liangshanBookId);
  assert.equal(db.records[0].media[0].path,mediaPath);
  assert.deepEqual(db.records[1].related_ids,[liangshanBookId]);
  assert.equal(db.records[1].source.record_id,liangshanBookId);
  assert.equal(db.questions[0].record_id,liangshanBookId);
  assert.deepEqual(db.library.records,{[liangshanBookId]:{link:'#/asset/'+liangshanBookId}});
  const snapshot=structuredClone(db);
  normalizeImportedBookIds(db);
  assert.deepEqual(db,snapshot);
  assert.ok(bibliography['WW-BIB-9Z86FQAV']);
  assert.throws(()=>normalizeImportedBookIds({records:[{id},{id:liangshanBookId}]}));
});

test('旧链接和 API 使用同一书目编号，并保留页码与扫描索引',()=>{
  const id='WW-BIB-QFFXHELU';
  assert.equal(canonicalBookRoute('#/asset/WW-BIB-ZOT-QFFXHELU?page=19'),'#/asset/'+id+'?page=19');
  assert.equal(canonicalBookRoute('/api/records/WW-BIB-ZOT-QFFXHELU'),'/api/records/'+id);
  assert.equal(scanPages[id].length,scanIndex[id]);
  assert.equal(canonicalBookRoute('#/asset/WW-4DC-LT-FIG-15'),'#/asset/WW-4DC-LT-FIG-15');
});
