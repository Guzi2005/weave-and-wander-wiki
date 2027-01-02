import test from 'node:test';
import assert from 'node:assert/strict';
import {neprajzDolls} from '../lib/neprajz-dolls.mjs';
import {isMuseumPair} from '../lib/fu-museum-images.mjs';
import {withResearchPresets} from '../public/library/research-presets.js';
import {buildRelations} from '../public/library/relations.js';

const records=neprajzDolls();
const item=id=>records.find(r=>r.id==='WW-NM-'+id);

test('布达佩斯纪念人偶按馆藏号去重，配件可回查，外链严格核对原图及缩略图',()=>{
  assert.equal(records.length,354);
  assert.equal(new Set(records.map(r=>r.museumObject.accession)).size,354);
  assert.equal(new Set(records.flatMap(r=>r.media.map(m=>m.path))).size,361);
  assert.equal(item(101085902).media.length,2);
  assert.match(item(101085902).citations[0].url,/101085903/);
  for(const r of records){
    assert.equal(r.museumObject.dollKind,'souvenir');
    assert.ok(r.source.url.endsWith('/'+r.museumObject.objectId+'/'));
    assert.ok(r.names[0].text.startsWith('Szuvenír bab'));
    for(const m of r.media){
      assert.ok(m.width&&m.height&&m.credit&&m.licenseUrl);
      assert.ok(isMuseumPair(r.id,m));
      assert.ok(!isMuseumPair(r.id,{...m,thumb:m.path}));
      assert.ok(!isMuseumPair('WW-FU-NM-97015',m));
    }
  }
});

test('角色、品牌和服装联想分别著录，图谱反查到人偶、IP 与馆方',()=>{
  assert.deepEqual(records.filter(r=>r.museumObject.catalog.ip).map(r=>r.museumObject.catalog.ip),
    ['ludas-matyi','ludas-matyi']);
  assert.equal(records.filter(r=>r.museumObject.brand==='KOLUMBÁN DOLL').length,4);
  for(const id of [101085824,101085979,101085980,101085816])assert.equal(item(id),undefined);
  assert.equal(records.filter(r=>r.museumObject.variants).length,6);
  assert.deepEqual(item(101085815).media.map(m=>m.objectId),['101085815','101085816']);
  const pair=item(101086681);
  assert.equal(pair.place,'日本');
  assert.equal(pair.culture.text,'');
  assert.match(pair.museumObject.catalogNote,/韩国.*尚待核实/);
  assert.equal(item(101086624).source.places[0].label,'罗马尼亚');
  assert.equal(item(101086624).museumObject.usePlace,'维也纳');
  const graph=buildRelations({data:{records,collections:[]},state:{}},withResearchPresets());
  const asset='#/asset/WW-NM-101085675';
  for(const other of ['#/assets?type=images&topic=dolls&ip=ludas-matyi','#/research/item/neprajz']){
    assert.ok(graph.get(asset).edges.some(e=>e.href===other),other);
    assert.ok(graph.get(other).edges.some(e=>e.href===asset),other);
  }
});
