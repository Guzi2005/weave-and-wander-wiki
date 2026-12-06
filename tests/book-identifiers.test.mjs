import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import {normalizeImportedBookIds} from '../lib/book-identifiers.mjs';
import {canonicalBookId,canonicalBookRoute,LEGACY_BOOK_IDS} from '../public/library/book-identifiers.js';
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
  assert.ok(bibliography['WW-BIB-SJMZFS-OZ-2006']);
  assert.throws(()=>normalizeImportedBookIds({records:[{id},{id:liangshanBookId}]}));
});

test('旧链接和 API 使用同一书目编号，并保留页码与扫描索引',()=>{
  const id='WW-BIB-ZGSSMZ-TAPS';
  assert.equal(canonicalBookRoute('#/asset/WW-BIB-ZOT-QFFXHELU?page=19'),'#/asset/'+id+'?page=19');
  assert.equal(canonicalBookRoute('#/asset/WW-BIB-QFFXHELU?page=19'),'#/asset/'+id+'?page=19');
  assert.equal(canonicalBookRoute('/api/records/WW-BIB-ZOT-QFFXHELU'),'/api/records/'+id);
  assert.equal(scanPages[id].length,scanIndex[id]);
  assert.equal(canonicalBookRoute('#/asset/WW-4DC-LT-FIG-15'),'#/asset/WW-4DC-LT-FIG-15');
});

test('全部 Zotero 书目已清除 -ZOT- 与随机键，三本精拆书目分片与插图文件全部完整', async () => {
  const mappedValues = Object.values(LEGACY_BOOK_IDS);
  assert.equal(new Set(mappedValues).size, mappedValues.length);
  for (const key of [...Object.keys(bibliography), ...Object.keys(scanIndex)]) {
    assert.doesNotMatch(key, /-ZOT-/, `legacy -ZOT- key leaked: ${key}`);
    assert.ok(!Object.hasOwn(LEGACY_BOOK_IDS, key.replace(/^WW-BIB-/, '')), `legacy Zotero hash leaked: ${key}`);
  }
  assert.equal(canonicalBookId('WW-BIB-ZOT-XQIPQ5GZ'), 'WW-BIB-GZSSMZ-BYZ-1983');
  assert.equal(canonicalBookId('WW-BIB-XQIPQ5GZ'), 'WW-BIB-GZSSMZ-BYZ-1983');

  for (const [bookId, minPlates] of [
    ['WW-BIB-GDRDRCSH-2020', 40],
    ['WW-BIB-DC-FORD-2021', 45],
    ['WW-BIB-GZSSMZ-BYZ-1983', 16],
  ]) {
    const splitPath = path.resolve('public/library/research/book-scans', `${bookId}.json`);
    const units = JSON.parse(await fs.readFile(splitPath, 'utf8'));
    assert.equal(units.length, scanIndex[bookId], `${bookId} scan count mismatch`);
    let plateCount = 0;
    for (const u of units) {
      assert.ok(Number.isInteger(u.page) && typeof u.text === 'string' && u.text.length > 0);
      for (const pl of u.plates || []) {
        plateCount++;
        assert.ok(pl.caption && pl.caption.length >= 2, `missing caption on ${bookId}`);
        const imgPath = path.resolve('public', pl.image.replace(/^\//, ''));
        const stat = await fs.stat(imgPath);
        assert.ok(stat.size > 500, `missing plate file: ${pl.image}`);
      }
    }
    assert.ok(plateCount >= minPlates, `${bookId} plates ${plateCount} < ${minPlates}`);
    assert.ok(bibliography[bookId]?.toc?.length > 0, `${bookId} missing toc`);
    assert.ok(bibliography[bookId]?.extracts?.length > 0, `${bookId} missing extracts`);
  }
});
