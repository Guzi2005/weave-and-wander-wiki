import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import {addFourDCultureRecords} from '../lib/fourdculture.mjs';
import {externalLinkMark} from '../public/library/external-link.js';
import {renderWorldArticle} from '../public/library/world-map.js';

test('站点条目保留已有资料，图版、出处与双向关联均可解析',()=>{
  const db={records:[{id:'personal',title:'手记'}]};
  addFourDCultureRecords(db);
  const records=db.records.filter(record=>record.source?.site_id==='fourdculture');
  const byId=new Map(records.map(record=>[record.id,record]));
  assert.equal(records.length,byId.size);
  assert.equal(new Set(records.map(record=>record.source.country)).size,5);
  for(const record of records){
    assert.match(record.source.url,/^https:\/\/platform\.4dculture\.eu\/portfolio-item\//);
    assert.ok(record.source.section && record.observations[0]);
    for(const id of record.related_ids)assert.ok(byId.get(id)?.related_ids.includes(record.id));
    for(const media of record.media){
      assert.ok(statSync(new URL('../public'+media.path,import.meta.url)).size>0);
      assert.ok(media.label && media.width>0 && media.height>0);
      assert.equal(new URL(media.originalUrl).hostname,'platform.4dculture.eu');
    }
  }
  assert.equal(records.filter(r=>r.source.country==='立陶宛'&&r.category==='地区').length,5);
  const map=JSON.parse(readFileSync(new URL('../public/library/world-m49.json',import.meta.url)));
  const article=renderWorldArticle('world-440',map,records);
  assert.match(article,/WW-4DC-LT-AUKSTAITIJA/);
  assert.doesNotMatch(article,/资料状态|Beli Mel/);
  const shoes=byId.get('WW-4DC-LT-VYZOS');
  assert.ok(shoes.related_ids.includes('WW-4DC-LT-FIG-17'));
  assert.match(byId.get('WW-4DC-LT-FIG-17').media[0].label,/6623.*6624/);
  assert.equal(byId.get('WW-4DC-LT-MEDPADZIAI').media.length,0);
  shoes.title='已校订的名称';
  const before=structuredClone(db);
  addFourDCultureRecords(db);
  assert.deepEqual(db,before);
});

test('外链标记按实际目标的源区分站内外',()=>{
  const page='https://wiki.test/index.html';
  for(const url of ['#/asset/one','/images/a.png','https://wiki.test/new','mailto:reader@example.org']){
    assert.equal(externalLinkMark(url,page),'');
  }
  assert.equal(externalLinkMark('https://platform.4dculture.eu/',page),' ↗');
});
