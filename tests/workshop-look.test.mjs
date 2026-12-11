import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizePreferences,validateProfile,withProfile} from '../cloud/accounts.mjs';
import {referenceSkirt} from '../public/experience/skirt-model.js';
import {makeAigalaPreset} from '../public/experience/aigala/model.js';
import {makePreset} from '../public/experience/beads/model.js';
import {readLook,dress,wornStrand,heldWork,modelPerMetre,beadScale} from '../public/library/workshop-look.js';

const piece=payload=>({id:'shelf-one',name:'工坊图纸',payload});
test('试搭快照可独立于本机素材柜保存，不覆盖原衣橱和收藏',()=>{
  const workshopLook={pendant:piece(makeAigalaPreset(0)),skirt:piece(referenceSkirt('green')),
    bracelet:piece(makePreset(0)),hand:piece(makePreset(3))};
  assert.equal(validateProfile({workshopLook}),'');
  const [,,wardrobe,extras]=normalizePreferences({workshopLook},{pinnedWorks:['one']});
  assert.equal(wardrobe,null);
  const user=withProfile({},null,{extras,wardrobe:'{"hairColor":"#123456","top":"aoqun"}'});
  assert.deepEqual(user.pinnedWorks,['one']);
  const outfit=dress(user.wardrobe,readLook(user.workshopLook));
  assert.equal(outfit.top,'default');
  assert.equal(outfit.bottom,'pleated');
  assert.equal(user.wardrobe.top,'aoqun');
  assert.equal(outfit.hairColor,user.wardrobe.hairColor);
  assert.deepEqual(outfit.workshop.skirt.payload.layers,workshopLook.skirt.payload.layers);
  assert.ok(outfit.workshop.pendant);
  const [,,,cleared]=normalizePreferences({workshopLook:{}},JSON.parse(extras));
  assert.deepEqual(JSON.parse(cleared),{pinnedWorks:['one'],workshopLook:{}});
});

test('拒绝跨部位图纸、外链手持图、异常大小，旧图纸失败时保留其余装扮',()=>{
  for(const workshopLook of [{skirt:piece(makePreset(0))},{other:piece(makePreset(0))},
    {hand:piece({schema:'hand-print',image:'https://example.org/a.webp'})},
    {skirt:piece({...referenceSkirt(),extra:'a'.repeat(165000)})}]){
    assert.ok(validateProfile({workshopLook}));
  }
  assert.deepEqual(Object.keys(readLook({skirt:piece({}),bracelet:piece(makePreset(0))})),['bracelet']);
});

test('手持与佩戴的珠串按图纸保留多层、珠数和颜色',()=>{
  const design=makePreset(0);
  design.layers=[makePreset(1)];
  const bracelet=wornStrand(design,false);
  const necklace=wornStrand(design,true,()=>.12);
  const hand=heldWork(design,()=>{});
  for(const group of [bracelet,necklace,hand.children[0]]){
    assert.equal(group.children.length,2+design.beads.length+design.layers[0].beads.length);
    assert.equal('#'+group.children[1].material.color.getHexString(),design.beads[0].color.toLowerCase());
    assert.ok(group.children.every(b=>b.position.toArray().every(Number.isFinite)));
  }
});

test('试搭统一放大珠径，手持保留原串长和相同的珠子比例',()=>{
  const design=makePreset(2);
  assert.equal(design.mode,'necklace');
  const neck=wornStrand(design,true,()=>.18);
  const hand=heldWork(design,()=>{}).children[0];
  const curve=hand.children[0].geometry.parameters.path;
  assert.ok(Math.abs(curve.getLength()/modelPerMetre*100-design.length)<.05);
  for(const [i,b] of design.beads.entries()){
    for(const group of [neck,hand]){
      const mesh=group.children[i+1];
      assert.ok(Math.abs(mesh.scale.y*group.scale.y*18/modelPerMetre*1000-b.size*beadScale)<1e-6);
      if(group===neck)assert.ok(Math.hypot(mesh.position.x,mesh.position.z)>.18+b.size*beadScale*modelPerMetre/2000);
    }
  }
});
