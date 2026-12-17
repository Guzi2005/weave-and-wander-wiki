import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {addLithuaniaCounties} from '../lib/lithuania-counties.mjs';
import {withResearchPresets} from '../public/library/research-presets.js';
import {recordHref} from '../public/library/geography.js';
import {overviewGraph} from '../public/library/relation-overview.js';
import {regionInfo} from '../public/library/relation-region.js';

test('立陶宛图谱从公共资源目录载入两组剪影、十县及五个民族志区',async t=>{
  const graph=new Map(),layers=new Map();
  for(const name of ['counties','ethnography']){
    const path='/library/lithuania-'+name+'.geo.json';
    const layer=JSON.parse(await readFile(new URL('../public'+path,import.meta.url),'utf8'));
    layers.set(new URL(path,import.meta.url).href,layer);
    for(const {properties:{id,name}} of layer.features){
      if(!id)continue;
      const href=recordHref(id);
      graph.set(href,{href,label:name,kind:'region',edges:[]});
    }
  }
  const requests=t.mock.method(globalThis,'fetch',async url=>Response.json(layers.get(url.href)));
  const index=overviewGraph(graph);
  for(const [type,count] of [['adm1',10],['ethno',5]]){
    const group=index.get('#/relations?group=country-440-'+type);
    assert.equal(group.members.length,count);
    const paths=new Set();
    for(const node of [group,...group.members]){
      const info=regionInfo(node,node.label);
      assert.equal(info.ethnographic,type==='ethno');
      const d=await info.shape();
      assert.match(d,/^M/);
      paths.add(d);
    }
    assert.equal(paths.size,count+1);
  }
  assert.equal(requests.mock.callCount(),2);
});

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
