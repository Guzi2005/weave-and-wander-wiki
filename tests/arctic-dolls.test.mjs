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
  assert.match(fi,/所属文化区<\/dt><dd><a [^>]+>芬兰<\/a> › <a [^>]+>拉普兰<\/a>/);
  assert.match(fi,/data-weave-locator="FI-10"/);
  assert.doesNotMatch(fi,/>Dolls?</);
  assert.doesNotMatch(render.render('asset:WW-CAT-US-24672'),/data-weave-locator="FI-10"/);
  const region=renderWorldArticle('world-246-fi-10',{},records);
  assert.match(region,/WW-CAT-FI-1602/);
  assert.doesNotMatch(region,/WW-CAT-US-24672/);
  const graph=buildRelations({data:{records:structuredClone(records)}});
  assert.ok(graph.get(map).edges.some(edge=>edge.href==='#/asset/WW-CAT-FI-1602'));
});
