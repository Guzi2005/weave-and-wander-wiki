import test from 'node:test';
import assert from 'node:assert/strict';
import {pouchId,pouchPresets,presetFields,updatePouch} from '../public/library/tsubaki.js';
import {loadFlower} from '../public/library/flower-model.js';
import {validateProfile,normalizePreferences,withProfile} from '../cloud/accounts.mjs';
import {includeTextileBooks} from '../public/library/textile-books.js';
import {sourceStyles} from '../public/library/source-styles.js';
import manifest from '../public/assets/node-styles/manifest.json' with {type:'json'};

test('椿袋五款保留表里、束口和一对绳端，衣橱可往返保存',async()=>{
  const node=await loadFlower(pouchId);
  assert.equal(pouchPresets.length,5);
  for(const [id] of pouchPresets){
    const wardrobe={flower:pouchId,flowerUse:'hair',...presetFields(id),bagTail:1.2,bagMouth:.35,bagPuff:4};
    updatePouch(node,wardrobe);
    const parts=[];
    node.traverse(n=>{if(n.isMesh)parts.push(n)});
    assert.equal(parts.filter(n=>n.name.startsWith('花瓣')).length,5);
    assert.equal(parts.filter(n=>n.name==='绳端花苞').length,2);
    for(const name of ['内袋','绳道','褶萼','束褶花心'])assert.ok(node.getObjectByName(name));
    assert.ok(parts.every(m=>m.geometry.attributes.position.array.every(Number.isFinite)));
    assert.equal(validateProfile({wardrobe}),'');
    assert.deepEqual(withProfile({},null,{wardrobe:normalizePreferences({wardrobe})[2]}).wardrobe,wardrobe);
  }
  assert.ok(validateProfile({wardrobe:{bagStyle:'invalid'}}));
});
test('椿袋关联日本与 2011 年教程，和 2002 年书目分开',()=>{
  const db={records:[]};includeTextileBooks(db);
  const row=db.records.find(b=>b.id==='WW-BIB-JP-TSURUSHI-2011');
  assert.equal(row.source.regionHref,'#/region/world-392');
  assert.match(row.notes,/9784529050166/);
  assert.equal(sourceStyles(manifest.entries,row.id)[0].href,'#/asset/node-tsubaki-bag');
  assert.ok(db.records.some(b=>b.id==='WW-BIB-JP-CHIRIMEN-2002'));
});

test('双绳受扰后摆动并回稳，花苞连在各自的绳尾',async()=>{
  const root=await loadFlower(pouchId);
  const buds=root.children[0].children.filter(n=>n.name==='花苞坠');
  assert.equal(buds.length,2);
  const start=buds.map(n=>n.position.clone());
  const tick=root.userData.advance;
  for(let i=0;i<12;i++)tick(1/60,i===0 ? .6 : 0);
  buds.forEach((b,i)=>assert.ok(b.position.distanceTo(start[i])>2));
  for(let i=0;i<300;i++)tick(1/60);
  buds.forEach((b,i)=>assert.ok(b.position.distanceTo(start[i])<.1));
});