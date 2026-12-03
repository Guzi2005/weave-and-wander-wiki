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

test('采集影像按藏品或图中内容题名，迁移时保留另行编写的名称和图注',()=>{
  const db={records:[]};
  addFourDCultureRecords(db);
  const media=db.records.flatMap(record=>record.media);
  assert.equal(media.length,48);
  assert.equal(new Set(media.map(item=>item.title)).size,48);
  assert.ok(media.every(item=>item.title && !/篇图|图\s*\d|无编号照片/.test(item.title)));
  const hat=db.records.find(row=>row.id==='WW-4DC-LT-FIG-15');
  const shirt=db.records.find(row=>row.id==='WW-4DC-LT-FIG-01');
  const oldCaption='图 15 · 毡帽，BKM GEK 4217。';
  hat.title='毡帽（立陶宛篇图 15）';
  hat.media[0].label=oldCaption;
  delete hat.media[0].title;
  hat.observations=[oldCaption,'后续校勘'];
  shirt.title='校订后的衬衫题名';
  shirt.media[0].title='用户给图像的标目';
  shirt.media[0].label='用户的图注';
  addFourDCultureRecords(db);
  assert.equal(hat.title,'比尔扎伊地方博物馆藏高冠毡帽');
  assert.equal(hat.media[0].title,hat.title);
  assert.match(hat.media[0].label,/Biržų krašto muziejus „Sėla“，BKM GEK 4217/);
  assert.deepEqual(hat.observations,[hat.media[0].label,'后续校勘']);
  assert.equal(hat.source.figure,'图 15');
  assert.equal(shirt.title,'校订后的衬衫题名');
  assert.equal(shirt.media[0].title,'用户给图像的标目');
  assert.equal(shirt.media[0].label,'用户的图注');
});

test('外链标记按实际目标的源区分站内外',()=>{
  const page='https://wiki.test/index.html';
  for(const url of ['#/asset/one','/images/a.png','https://wiki.test/new','mailto:reader@example.org']){
    assert.equal(externalLinkMark(url,page),'');
  }
  assert.equal(externalLinkMark('https://platform.4dculture.eu/',page),' ↗');
});
