import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {addKoreanPatternRecords} from '../lib/korean-patterns.mjs';
import {normalizeModelCatalogRecords} from '../lib/model-catalog.mjs';

test('KCISA 线稿和原物分档、双向关联，声明许可并保留原始来源',()=>{
  const db={records:[]};addKoreanPatternRecords(db);addKoreanPatternRecords(db);
  assert.equal(db.records.length,6);
  const motifs=db.records.filter(r=>r.category==='纹样');
  assert.equal(motifs.length,3);
  for(const row of motifs){
    assert.match(row.source.license,/KOGL Type 1/);
    assert.equal(row.media.length,1);
    assert.ok(existsSync('public'+row.media[0].path));
    assert.match(row.media[0].credit,/문화포털/);
    assert.equal(row.media[0].width,250);
    assert.equal(row.media[0].height,250);
    const ref=db.records.find(r=>r.id===row.related_ids[0]);
    assert.deepEqual(ref.related_ids,[row.id]);
    assert.equal(ref.media.length,0);
    assert.ok(ref.citations.some(c=>c.url.includes('/ptn/images/')));
    assert.ok(ref.source.url.includes('viewOrigin.do'));
    assert.equal(ref.source.license,undefined);
  }
  const crane=motifs.find(r=>r.id.endsWith('110557'));
  assert.ok(crane.observations.some(o=>o.includes('1454')&&o.includes('不同实例')));
  assert.ok(crane.citations.some(c=>c.url.includes('/49599')));
  crane.observations.push('管理员笔记');
  addKoreanPatternRecords(db);
  assert.ok(crane.observations.includes('管理员笔记'));
});

test('罩裙补充结构文献不覆盖照片、用户笔记及既有引用，且重复补入不增加条目',()=>{
  const db=JSON.parse(readFileSync('seed/records.json','utf8'));
  const record=db.records.find(r=>r.id==='WW-UKR-001-C02');
  const source=structuredClone(record.source),media=structuredClone(record.media);
  record.citations=[{title:'管理员补记',url:'https://example.com/'}];
  record.observations.push('个人笔记');
  normalizeModelCatalogRecords(db);normalizeModelCatalogRecords(db);
  assert.deepEqual(record.source,source);
  assert.deepEqual(record.media,media);
  assert.ok(record.observations.includes('个人笔记'));
  assert.equal(record.citations.length,3);
  assert.ok(record.citations.some(c=>c.url?.includes('APSD_2023_V1_P236-240.pdf#page=4')));
  assert.ok(record.citations.some(c=>c.text?.includes('非文献实测')));
});

import {addLiangshanRecords} from '../lib/liangshan-book.mjs';
import {seedUploadTrees} from '../public/library/contribution-trees.js';
import {LIBRARY_TAGS} from '../public/library/tag-vocabulary.js';
test('凉山图版规范化按已有饰品、头饰、腰饰和鞋履词表归类，不改原图注',()=>{
  const db={records:[]};
  addLiangshanRecords(db);
  const byId=new Map(db.records.map(r=>[r.id,r]));
  assert.equal(byId.get('WW-LSYI-P060-01').category,'饰品');
  assert.equal(byId.get('WW-LSYI-P070-01').category,'饰品');
  assert.equal(byId.get('WW-LSYI-P070-01').title,'荷包（甘洛）');
  const tags=seedUploadTrees(LIBRARY_TAGS,db);
  for(const [id,tag] of [['P010-03','object-type-2-1'],['P061-01','object-type-2-1'],['P012-02','object-type-2-3'],['P078-03','object-type-1-3']]){
    assert.ok(tags.find(t=>t.id===tag).recordIds.includes('WW-LSYI-'+id));
  }
  assert.equal(byId.get('WW-LSYI-P046-03').category,'服装');
  assert.equal(byId.get('WW-LSYI-P061-03').category,'纹样');
  const cap=byId.get('WW-LSYI-P060-01');cap.category='管理员自定义类';cap.tagIds=['manual-t'];addLiangshanRecords(db);
  assert.equal(cap.category,'管理员自定义类');
  assert.deepEqual(cap.tagIds,['manual-t']);
});
