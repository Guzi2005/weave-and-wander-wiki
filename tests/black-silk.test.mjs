import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {blackSilkRecords} from '../lib/black-silk.mjs';

const root=new URL('../public/',import.meta.url);
const json=async name=>JSON.parse(await readFile(new URL('library/'+name,root),'utf8'));
test('京の黒染屋纹族沿用原站编号、图序与国家关联，樱纹保留既有条目',async()=>{
  const [catalog,plates,patterns]=await Promise.all(['black-silk-catalog.json','black-silk-plates.json','patterns.json'].map(json));
  const records=blackSilkRecords(catalog,plates,patterns);
  const families=new Map(records.filter(row=>row.blackSilk).map(row=>[row.blackSilk.slug,row]));
  assert.equal(families.size,catalog.length);
  for(const group of catalog){
    const row=families.get(group.slug);
    assert.equal(row.source.url,group.url);
    assert.equal(row.source.regionHref,'#/region/world-392');
    assert.deepEqual(row.blackSilk.variants.map(([number,name])=>[number,name]),group.variants.map(v=>[v.number,v.name]));
    for(const url of [plates[group.slug].image,plates[group.slug].cover])await access(new URL(url.slice(1),root));
  }
  assert.equal(families.get('crest-cherry-blossom').id,'WW-PAT-JP-SAKURA-00');
  const muko=records.find(row=>row.id==='WW-PAT-JP-SAKURA-14');
  assert.equal(muko.blackSilkNumber,'2011');
  assert.ok(muko.citations.some(ref=>ref.author?.includes('赏录园')));
});
