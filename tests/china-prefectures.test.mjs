import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {localities} from '../public/library/localities.js';
import {chinaChildren,chinaDivisions,loadChinaChildren,chinaMapParents,hasMappedChildren} from '../public/library/china-prefectures.js';
import {renderKnowledgeArticle} from '../public/library/knowledge-base.js';
import provinces from '../public/library/research/provinces.json' with {type:'json'};

test('全国省级地图的下辖区域均可读图、检索和打开对应词条',async t=>{
  t.mock.method(globalThis,'fetch',async url=>new Response(await readFile(url)));
  const knowledge={provinceMap:new Map(provinces.map(r=>[r.id,r])),ethnicMap:new Map()};
  const ids=new Set();
  for(const parent of [...provinces,...chinaDivisions.filter(row=>chinaChildren(row.id).length)]){
    const children=chinaChildren(parent.id);
    const geo=await loadChinaChildren(parent.id);
    assert.ok(children.length,parent.name);
    assert.deepEqual(new Set(geo.features.map(f=>f.properties.adcode)),new Set(children.map(r=>r.id)));
    for(const {properties:p,geometry} of geo.features){
      assert.equal(p.parent,parent.id);
      assert.equal(p.label.length,2,p.name);
      assert.ok(!ids.has(p.adcode));ids.add(p.adcode);
      assert.ok(geometry.coordinates.length);
      const article=renderKnowledgeArticle(p.adcode,knowledge);
      assert.ok(article.includes('<h1>'+p.name+'</h1>'),p.name);
      assert.match(article,/https:\/\//);
    }
  }
  assert.equal(chinaChildren('330200').length,10);
  assert.equal(ids.size,chinaDivisions.length);
  assert.equal(chinaChildren('710000').length,22);
  assert.equal(chinaChildren('110000').find(r=>r.name==='东城区').level,'district');
  assert.equal(chinaChildren('420000').find(r=>r.name==='神农架林区').level,'county');
});

test('地图按已收录的乡镇边界下钻，刷新时按父级顺序复原',async t=>{
  t.mock.method(globalThis,'fetch',async url=>new Response(await readFile(url)));
  const source=await readFile(new URL('../public/library/china-prefectures.js',import.meta.url),'utf8');
  const prefix=source.match(/new URL\('([^']+)'\+folder/)[1];
  assert.equal(new URL(prefix+'china-divisions/330200.geo.json','https://wiki.invalid/library-wiki-test/china-prefectures.js').pathname,'/library/china-divisions/330200.geo.json');
  assert.deepEqual(chinaMapParents('330281102'),['330000','330200','330281']);
  assert.deepEqual(chinaMapParents('310104'),['310000']);
  const towns=localities.filter(r=>r.mapped);
  for(const id of new Set(towns.map(r=>r.parent))){
    assert.ok(hasMappedChildren(id),id);
    const {features}=await loadChinaChildren(id);
    assert.deepEqual(new Set(features.map(f=>String(f.properties.adcode))),new Set(towns.filter(r=>r.parent===id).map(r=>r.id)),id);
  }
  assert.equal(hasMappedChildren('330281102'),false);
});
