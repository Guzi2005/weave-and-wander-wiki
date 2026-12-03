import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {addLithuaniaCounties} from '../lib/lithuania-counties.mjs';
import {withResearchPresets} from '../public/library/research-presets.js';

test('立陶宛县志与可点选的县界、相邻县和登记册相符', async () => {
  const data = JSON.parse(await readFile(new URL('../public/library/lithuania-counties.geo.json', import.meta.url),'utf8'));
  const db = {records:[]};
  addLithuaniaCounties(db);
  const rows = new Map(db.records.map(row => [row.id,row]));
  assert.equal(rows.size,10);
  assert.equal(data.features.length,10);
  for(const feature of data.features) {
    const {id,name,nativeName} = feature.properties;
    const row = rows.get(id);
    assert.equal(row.title,name);
    assert.deepEqual(row.names,[{lang:'lt',text:nativeName}]);
    assert.equal(row.source.url,data.source);
    assert.equal(row.source.regionHref,'#/region/world-440');
    assert.ok(row.related_ids.length);
    for(const neighbor of row.related_ids) assert.ok(rows.get(neighbor).related_ids.includes(id));
  }
  db.records[0].title = '本地校订';
  addLithuaniaCounties(db);
  assert.equal(db.records.length,10);
  assert.equal(db.records[0].title,'本地校订');
});

test('考纳斯理工大学与合作项目互链，校标可独立打开', async () => {
  const presets=withResearchPresets();
  const university=presets.find(row=>row.id==='kaunas-university-of-technology');
  const website=presets.find(row=>row.id==='fourdculture');
  assert.equal(university.institutionType,'大学');
  assert.ok(university.relatedResources.includes(website.id));
  assert.ok(website.relatedResources.includes(university.id));
  for(const asset of [university.logo,university.cover]) {
    assert.ok((await readFile(new URL('../public'+asset,import.meta.url))).length>1000);
  }
});
