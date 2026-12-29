import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {addLatgale} from '../lib/latgale.mjs';
import {deriveLibrary} from '../public/library/library-store.js';
import {LIBRARY_TAGS} from '../public/library/tag-vocabulary.js';
import {imageLibrary,recordImages} from '../public/library/image-library.js';
import {garmentTags} from '../public/library/latgale-tags.js';

test('拉特加莱 38 件入库字段完整', () => {
  const db = {records: []};
  addLatgale(db);
  assert.equal(db.records.length, 38);
  const groups = {Q232: 0, Q233: 0, Q234: 0};
  for (const r of db.records) {
    assert.equal(r.record_type, 'object');
    assert.equal(r.collection_id, 'latgale');
    const id = r.id.match(/^WW-TB-Q(\d+)$/);
    assert.ok(id, `ID 格式应为 WW-TB-Q编号：${r.id}`);
    assert.equal(r.source.url, 'https://reprexbase.eu/textilebase/Item:Q' + id[1]);
    assert.ok(Array.isArray(r.tagIds) && r.tagIds.includes('world-428') && r.tagIds.includes('lv-latgale'));
    assert.ok(r.museumObject.accession);
    if (!r.media.length) assert.equal(r.source.license, undefined);
    groups[r.museumObject.group] = (groups[r.museumObject.group] || 0) + 1;
  }
  assert.deepEqual(groups, {Q232: 27, Q233: 9, Q234: 2});
  assert.equal(new Set(db.records.map(r => r.museumObject.accession)).size, 38);
});

test('保留年代下限及年份字段，按单件区分采集地、使用地和用途', () => {
  const db={records:[]};
  addLatgale(db);
  const get=n=>db.records.find(r=>r.id==='WW-TB-Q'+n);
  for(const [n,lower,year] of [[165,1877,1878],[166,1898,1899]]){
    assert.equal(get(n).date_text,lower+'年或以后');
    assert.equal(get(n).museumObject.timeStatement,String(year));
  }
  assert.equal(get(140).museumObject.placeRole,'使用地');
  assert.equal(get(142).museumObject.placeRole,'采集地');
  assert.equal(get(182).museumObject.use,'');
  assert.deepEqual(get(159).museumObject.techniques,['平纹','花纹织']);
  assert.equal(get(142).museumObject.doi,'10.5281/zenodo.15164550');
  assert.ok(get(142).citations.some(c=>c.url.endsWith('/15164551')));
});

test('旧标签树补入地域、服装和分集，标签与影像过滤可往返',()=>{
  const db={records:[]};
  addLatgale(db);
  const {nodes,records}=deriveLibrary(db,LIBRARY_TAGS,(key,fallback)=>key.includes('trees')?[]:fallback);
  const ids=new Set(nodes.map(n=>n.id));
  for(const record of records){
    for(const id of record.tagIds){
      assert.match(id,/^[A-Za-z0-9:_-]{1,120}$/);
      assert.ok(ids.has(id)&&record._tagIds.includes(id),id);
    }
    assert.ok(record._tagIds.includes('garment-root'));
    assert.equal(record._tagIds.includes('representation-2'),!!record.media.length);
  }
  const photos=recordImages(records);
  assert.equal(photos.length,4);
  assert.ok(photos.every(r=>r.source==='textilebase'&&r.imageKind==='photo'&&r.photoTone==='color'));
  const wool=garmentTags(records.find(r=>r.id==='WW-TB-Q140')).find(t=>t.label==='羊毛');
  const params=new URLSearchParams(wool.href.split('?')[1]);
  const results=()=>[...imageLibrary(db,params).html.matchAll(/class="lg-row" href="#\/asset\/([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(results(),['WW-TB-Q140','WW-TB-Q142']);
  params.set('colors','黑色');
  assert.deepEqual(results(),['WW-TB-Q142']);
});

test('再次入库不重复并保留手改标题', () => {
  const db = {records: []};
  addLatgale(db);
  const target = db.records.find(r => r.id === 'WW-TB-Q179');
  assert.ok(target);
  target.title = '手改标题 · 拉特加莱';
  const count = db.records.length;
  addLatgale(db);
  assert.equal(db.records.length, count);
  assert.equal(db.records.filter(r => r.id === 'WW-TB-Q179').length, 1);
  assert.equal(db.records.find(r => r.id === 'WW-TB-Q179').title, '手改标题 · 拉特加莱');
  assert.equal(new Set(db.records.map(r => r.id)).size, 38);
});

test('仅四件带图，图片许可与原图符合白名单', () => {
  const db = {records: []};
  addLatgale(db);
  const withMedia = db.records.filter(r => r.media.length);
  assert.deepEqual(withMedia.map(r => r.id).sort(), ['WW-TB-Q142', 'WW-TB-Q179', 'WW-TB-Q180', 'WW-TB-Q181']);
  for (const r of db.records) if (!withMedia.includes(r)) assert.deepEqual(r.media, []);
  const rule = readFileSync('build-public.mjs', 'utf8').match(/const publicMediaPath=\/(.+)\/;/);
  assert.ok(rule);
  const allowed = new RegExp(rule[1]);
  for (const r of withMedia) {
    assert.equal(r.media.length, 1);
    assert.equal(r.source.license, 'CC BY 4.0');
    assert.match(r.museumObject.photographer, /Ieva/);
    const m = r.media[0];
    assert.ok(allowed.test(m.path), `媒体路径未通过白名单：${m.path}`);
    assert.ok(existsSync('public' + m.path), `本地原图不存在：public${m.path}`);
    assert.ok(m.originalUrl.startsWith('https://upload.wikimedia.org/wikipedia/commons/'));
    assert.ok(!m.originalUrl.includes('/thumb/'));
  }
});
