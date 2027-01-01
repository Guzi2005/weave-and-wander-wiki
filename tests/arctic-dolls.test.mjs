import test from 'node:test';
import assert from 'node:assert/strict';
import data from './fixtures/library-data.mjs';
import {knkBooks} from '../public/library/knk.js';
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
  assert.equal(issue('067').source.places[0].locator,'world-643');
  assert.deepEqual(issue('067').museumObject.catalog.regions,['俄罗斯']);
  assert.equal(issue('073').source.places[0].locator,'area-151');
  assert.equal(issue('063').source.places[0].locator,'UA-43');
  assert.equal(issue('071').source.places[0].locator,'RU-BEL');
  assert.equal(lookup('catalog=knk&tag=男装').visible.length,6);
  assert.equal(lookup('catalog=knk&tag=婚服').visible.length,5);
  assert.equal(lookup('catalog=knk&tag=随刊人偶').visible.length,106);
  assert.equal(lookup('catalog=polskie-stroje&tag=随刊人偶').visible.length,50);
  assert.equal(lookup('tag=随刊人偶').visible.length,156);
  assert.equal(lookup('catalog=knk&culture=莫斯科省').visible.length,2);
});

test('随刊人偶和分期共用民族、地域和文化区，民族筛选按实售期号返回人偶',()=>{
  const dolls=records.filter(r=>r.museumObject.catalog.id==='knk');
  const index=seedDollTags([...knkBooks,...dolls]);
  for(const book of knkBooks){
    const doll=dolls.find(r=>r.id===book.journal.dollId);
    const tags=dollTags(doll).filter(t=>['region','ethnicity','culture'].includes(t.filter));
    assert.deepEqual(index.filter(n=>n.recordIds.includes(book.id)).map(t=>t.id).sort(),tags.map(t=>t.id).sort());
    for(const tag of tags){
      assert.ok(book.tagIds.includes(tag.id)&&doll.tagIds.includes(tag.id));
      assert.ok(index.find(n=>n.id===tag.id).recordIds.includes(doll.id));
      assert.ok(dollTagHref(tag).includes(tag.filter+'='));
    }
  }
  const kyiv=lookup('catalog=knk&ethnicity=乌克兰人&region=乌克兰&culture=基辅省').visible;
  assert.deepEqual(kyiv.map(r=>r.id).sort(),['WW-CAT-KNK-004','WW-CAT-KNK-S2']);
  for(const record of [...kyiv,...knkBooks.filter(b=>kyiv.some(r=>r.id===b.journal.dollId))]){
    assert.ok(record.tagIds.includes('world-804'));
    assert.ok(!record.tagIds.includes('world-643'));
  }
  assert.equal(lookup('ethnicity=罗姆人').visible[0].id,'WW-CAT-KNK-067');
});

test('服饰正文按原刊和人偶双向显示，保留引文落点和独立复核标识',()=>{
  const preview=createAssetPreview({...data,records:[...records,...knkBooks]});
  const covered=[];
  for(const book of knkBooks){
    const pair=[book.id,book.journal.dollId].map(id=>{
      const html=preview.render('asset:'+id);
      if(!html.includes('data-ai-section="'+id+':costume-reading"'))return false;
      assert.match(html,/data-section-cite=/);
      if(id.endsWith('067')){
        assert.match(html,/0016\/6968.jpg/);
        assert.match(html,/0016\/6989.jpg/);
        assert.match(html,/world-643/);
        assert.doesNotMatch(html,/未定具体地域/);
      }
      return true;
    });
    assert.equal(pair[0],pair[1],book.id);
    if(pair[0])covered.push(book.id);
  }
  assert.equal(covered.length,25);
  assert.ok(!covered.includes('WW-BIB-KNK-092'));
});
