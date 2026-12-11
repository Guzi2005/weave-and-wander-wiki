import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createLhasaItems} from '../public/library/lhasa-outfits.js';

const root=new URL('../public/',import.meta.url);
const recipe=JSON.parse(readFileSync(new URL('assets/models/lhasa-recipe.json',root)));
const model=name=>{const bytes=readFileSync(new URL('assets/models/'+name+'.glb',root));return JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));};
const names=doc=>new Set(doc.nodes.map(n=>n.name?.replace(/\.\d+$/,'')));

test('five independent Lhasa recipes retain the supplied reference relationships and downloadable files',()=>{
  const items=createLhasaItems(recipe),outfits=items.find(item=>item.id==='lhasa-bola').presets;
  assert.equal(outfits.length,5);
  assert.equal(new Set(items.map(item=>item.id)).size,items.length);
  assert.equal(items.find(item=>item.id==='lhasa-bola').asset.model,'lhasa_ensemble');
  assert.deepEqual(recipe.outfits.find(o=>o.id==='green-ink').references,['p5','p6']);
  assert.match(recipe.outfits.find(o=>o.id==='ivory-blue').notes.join(''),/镜面.*不跟随镜像反转/);
  for(const item of outfits){
    const independent=JSON.parse(readFileSync(new URL(item.entry.recipe.slice(1),root)));
    assert.equal(independent.id,item.lhasaOutfit.id);
    assert.deepEqual(independent.parts,item.lhasaOutfit.parts);
    assert.ok(existsSync(new URL(item.cover.slice(1),root)));
    assert.ok(item.record.media.every(ref=>existsSync(new URL(ref.path.slice(1),root))));
  }
});

test('every Lhasa outfit includes the actual game face, hands and shoes with the complete clothing',()=>{
  for(const outfit of recipe.outfits){
    const doc=model(outfit.model),nodes=names(doc);
    for(const part of ['Head2','BeanEye','Smile','Mitten','Mitten2','ShoeUpper','LhasaShirtFoldOuter','LhasaSkirtWrap','LhasaSash'])assert.ok(nodes.has(part),outfit.id+': '+part);
    assert.ok(![...nodes].some(name=>/^Mosuo/.test(name)),outfit.id+': old costume leaked into outfit');
  }
  const blue=names(model(recipe.outfits[0].model));
  assert.ok(blue.has('LhasaBlackHat')&&blue.has('LhasaNecklaceBead'));
  const cuffs=model('lhasa_white_teal');
  assert.ok(cuffs.materials.some(mat=>mat.name.includes('cuff')));
});
