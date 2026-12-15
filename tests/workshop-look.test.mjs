import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizePreferences,validateProfile,withProfile} from '../cloud/accounts.mjs';
import {referenceSkirt} from '../public/experience/skirt-model.js';
import {makeAigalaPreset} from '../public/experience/aigala/model.js';
import {makePreset} from '../public/experience/beads/model.js';
import {readLook,dress,wornStrand,heldWork,modelPerMetre,beadScale} from '../public/library/workshop-look.js';

const piece=payload=>({id:'shelf-one',name:'工坊图纸',payload});
test('试搭快照可独立于本机抽屉保存，不覆盖原衣橱和收藏',()=>{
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

test('长项链从领口垂在胸前，不沿宽袖向外绕行',()=>{
  const profile=(a,y)=>{
    const across=.10+Math.max(0,.43-y)*.85;
    const depth=Math.min(.20,.09+Math.max(0,.43-y)*.5);
    return 1/Math.hypot(Math.sin(a)/across,Math.cos(a)/depth);
  };
  const long=wornStrand(makePreset(3),true,profile);
  const path=long.children[0].geometry.parameters.path;
  const points=path.getSpacedPoints(240);
  const front=points.filter(p=>p.y<.25);
  assert.ok(front.length>100);
  assert.ok(front.every(p=>Math.abs(p.x)<.205&&p.z>.12));
  assert.ok(Math.abs(points[120].x)<.001&&points[120].y<-.25);
  for(let i=1;i<120;i++)assert.ok(points[i].y<=points[i-1].y+.001);
  const width=long.children.slice(1).reduce((sum,b)=>sum+18*b.scale.x,0);
  assert.ok(width<=path.getLength()+.001);
  assert.equal(long.children[1].scale.x,long.children[1].scale.y);
});

test('挎裙保留分层和手别，缩略图排序随试搭快照保存',()=>{
  const skirt=referenceSkirt('blue');
  const workshopLook={hand:{...piece(skirt),side:'right'},bracelet:piece(makePreset(0)),pendant:piece(makeAigalaPreset(0))};
  assert.equal(validateProfile({workshopLook}),'');
  const [,,,extras]=normalizePreferences({workshopLook},{});
  const saved=readLook(withProfile({},null,{extras}).workshopLook);
  assert.deepEqual(Object.keys(saved),Object.keys(workshopLook));
  assert.equal(saved.hand.side,'right');
  assert.equal(readLook({hand:piece(skirt)}).hand.side,'left');
  assert.ok(validateProfile({workshopLook:{hand:{...piece(skirt),side:'both'}}}));
  assert.ok(validateProfile({workshopLook:{skirt:{...piece(skirt),side:'left'}}}));
  const drape=heldWork(saved.hand.payload).getObjectByName('FoldedSkirt');
  assert.equal(drape.children.length,skirt.layers.length);
  let edge;
  for(const {geometry:g} of drape.children){
    const positions=g.attributes.position.array;
    assert.ok(positions.every(Number.isFinite));
    const row=g.attributes.uv.array.findIndex((v,i)=>i%2===1&&v<1);
    const width=(row-1)/2*3;
    if(edge)assert.deepEqual(positions.slice(0,width),edge);
    edge=positions.slice(-width);
  }
});

test('佩戴手串按椭圆腕围贴合，延长图纸不扩大腕圈',()=>{
  const design=makePreset(0);
  const path=length=>wornStrand({...design,length},false,null,false,{x:.086,z:.068}).children[0].geometry.parameters.path;
  const short=path(15),long=path(45);
  assert.equal(short.getLength(),long.getLength());
  assert.ok(Math.abs(long.points[16].x-long.points[0].z-.018)<1e-6);
  assert.ok(long.points.every(p=>p.y<0));
});
