import test from 'node:test';
import assert from 'node:assert/strict';
import data from './fixtures/library-data.mjs';
import {catalogDolls} from '../lib/doll-catalogs.mjs';
import {createAssetPreview} from '../public/library/asset-preview.js';
import {dollKind} from '../public/library/doll-directory.js';
import {dollTags,dollTagHref,seedDollTags} from '../public/library/doll-tags.js';
import {filterDolls} from '../public/library/doll-filters.js';
import {renderWorldArticle} from '../public/library/world-map.js';
import {buildRelations} from '../public/library/relations.js';

const records=catalogDolls();
const arctic=records.filter(r=>r.museumObject.catalog.id==='arctic-doll');
const nodes=seedDollTags(records);
const lookup=query=>filterDolls(new URLSearchParams(query),records,[],dollKind);
const map='#/region/world-246/adm1/fi-10';
test('Doll 为原值，人偶为中文标签，旧的 Dolls 书签仍按同一系列筛选',()=>{
  assert.equal(arctic.length,22);
  for(const query of ['line=Doll','line=Dolls']){
    const {visible,filters}=lookup(query);
    assert.deepEqual(visible.map(r=>r.id),arctic.map(r=>r.id));
    assert.match(filters,/line=Doll" selected>人偶<\/option>/);
  }
  const tag=dollTags(arctic[0]).find(t=>t.filter==='line');
  assert.equal(tag.label,'人偶');
  assert.equal(tag.value,'Doll');
  assert.match(dollTagHref(tag),/line=Doll$/);
  assert.ok(nodes.some(n=>n.label==='Dolls of the World®'));
});
test('拉普兰按服饰地区嵌套，伊纳里属于芬兰分支，瑞典人偶不进入芬兰地图',()=>{
  const branches=nodes.filter(n=>n.filter==='culture'&&n.label==='拉普兰');
  const branch=name=>branches.find(n=>nodes.find(parent=>parent.id===n.parentId)?.label===name);
  assert.equal(branch('芬兰').recordIds.length,22);
  assert.deepEqual(branch('瑞典').recordIds,['WW-CAT-US-24672']);
  const inari=nodes.find(n=>n.label==='伊纳里（Inari）');
  assert.equal(inari.parentId,branch('芬兰').id);
  assert.equal(inari.recordIds.length,2);
  assert.equal(lookup('culture=拉普兰').visible.length,23);
  assert.equal(lookup(dollTagHref(branch('芬兰')).split('?')[1]).visible.length,22);
  const render=createAssetPreview({...data,records});
  const fi=render.render('asset:WW-CAT-FI-1602');
  assert.match(fi,/所属文化区<\/dt><dd>拉普兰<\/dd>/);
  assert.match(fi,/data-weave-locator="FI-10"/);
  assert.doesNotMatch(fi,/>Dolls?</);
  assert.doesNotMatch(render.render('asset:WW-CAT-US-24672'),/data-weave-locator="FI-10"/);
  const region=renderWorldArticle('world-246-fi-10',{},records);
  assert.match(region,/WW-CAT-FI-1602/);
  assert.doesNotMatch(region,/WW-CAT-US-24672/);
  const graph=buildRelations({data:{records:structuredClone(records)}});
  assert.ok(graph.get(map).edges.some(edge=>edge.href==='#/asset/WW-CAT-FI-1602'));
});

test('随刊人偶逐期核对文化层级、区位参照和原刊期号',()=>{
  const dolls=records.filter(r=>r.museumObject.catalog.id==='knk');
  assert.equal(dolls.length,106);
  const issue=key=>dolls.find(r=>r.id.endsWith('-'+key));
  const preview=createAssetPreview({...data,records});
  for(const record of dolls){
    const {culturePath,regions}=record.museumObject.catalog;
    assert.equal(culturePath.at(-1),record.culture.text);
    const tags=nodes.filter(n=>record.tagIds.includes(n.id));
    let leaf=tags.find(n=>n.filter==='culture'&&n.label===record.culture.text);
    for(const label of [...regions,...culturePath.slice(0,-1)].reverse()){
      leaf=tags.find(n=>n.id===leaf.parentId);
      assert.equal(leaf?.label,label,record.id);
    }
    const html=preview.render('asset:'+record.id);
    assert.ok(html.includes('所属文化区</dt><dd>'+record.culture.text+'</dd>'));
    assert.ok(record.source.places?.length,record.id);
    const subjects=tags.filter(t=>t.filter==='tag').map(t=>t.label);
    assert.ok(subjects.includes('随刊人偶')&&subjects.length>=3,record.id);
    for(const place of record.source.places){
      assert.ok(html.includes('data-weave-locator="'+place.locator+'"'));
      assert.ok(html.includes(place.href));
    }
  }
  assert.equal(issue('S1').culture.text,issue('001').culture.text);
  assert.equal(issue('S2').culture.text,'基辅省');
  assert.deepEqual(issue('088').source.places.map(p=>p.locator),['RU-SAK','RU-KHA']);
  assert.equal(issue('084').source.places[0].locator,'RU-MUR');
  assert.equal(issue('067').source.places[0].locator,'area-150');
  assert.deepEqual(issue('067').museumObject.catalog.regions,[]);
  assert.equal(issue('073').source.places[0].locator,'area-151');
  assert.equal(issue('063').source.places[0].locator,'UA-43');
  assert.equal(issue('071').source.places[0].locator,'RU-BEL');
  assert.equal(lookup('catalog=knk&tag=男装').visible.length,6);
  assert.equal(lookup('catalog=knk&tag=婚服').visible.length,5);
  assert.equal(lookup('tag=随刊人偶').visible.length,106);
  assert.equal(lookup('catalog=knk&culture=莫斯科省').visible.length,2);
});
