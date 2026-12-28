import test from 'node:test';
import assert from 'node:assert/strict';
import {uaDress,skirtId,beltId,settings} from '../public/library/ua-dress.js';
import {addSyliankaRecords} from '../lib/sylianka.mjs';
import {wearPlan} from '../public/library/wear-order.js';

test('裙片各有四道真实回折，单双饰带可独立切换',()=>{
 for(const uaBlack of ['green','black']){
  const g=uaDress(skirtId,{uaBlack}),pos=g.children[0].geometry.attributes.position;
  assert.equal(g.children.length,uaBlack==='green'?3:4);
  const reversals=[];
  for(let i=337;i<pos.count;i+=337)if(pos.getY(i)>pos.getY(i-337)+.008)reversals.push(i);
  assert.equal(reversals.length,5); // Four tucks and the hem facing
 }
 assert.equal(settings({uaBelow:-2}).uaBelow,0);
});
test('四种穿法从留尾到绕腰、翻折、放下，转动后两端摆动，后腰保持固定，平覆款前腰可受力移动',()=>{
 for(let uaTie=0;uaTie<4;uaTie++){
  let last=0;
  for(let i=1;i<=4;i++){
   const g=uaDress(beltId,{uaTie},i),geo=g.children[0].geometry;
   assert.ok(geo.drawRange.count>last);last=geo.drawRange.count;
   if(i!==4)continue;
   assert.equal(last,geo.index.count);
   const a=geo.attributes.position.array,b=a.slice();
   for(let j=0;j<12;j++)g.userData.advance(.016,.045,false);
   assert.ok(a.every(Number.isFinite));
   assert.notEqual(a[0],b[0]);assert.notEqual(a.at(-3),b.at(-3));
   const middle=Math.floor(a.length/2);
   if(uaTie===2){
    const {x,stride}=g.userData.cloth;
    const rear=x.findIndex((v,i)=>i%stride===2&&v.z<-.21);
    assert.ok(rear>=0);
    const offset=(Math.floor(rear/stride)*25+12)*3;
    assert.deepEqual(a.slice(offset,offset+3),b.slice(offset,offset+3));
    assert.notEqual(a[middle],b[middle]);
    assert.ok(Math.abs(a[middle]-b[middle])<.08);
   }else assert.equal(a[middle],b[middle]);
   g.userData.advance(0,0,true);assert.deepEqual(a,b);
  }
 }
});
test('馆藏记录幂等与独立穿戴',()=>{
 const db={records:[]};addSyliankaRecords(db);addSyliankaRecords(db);
 assert.equal(db.records.filter(x=>x.source.site_id==='dykanka').length,1);
 const {order}=wearPlan({bottom:skirtId,kraika:beltId});
 assert.ok(order.includes('bottom')&&order.includes('kraika'));
});

test('裙腰固定、下摆滞后，饰带和横折一起复位',()=>{
 const skirt=uaDress(skirtId),{advance}=skirt.userData;
 const snapshot=()=>skirt.children.map(o=>o.geometry.attributes.position.array.slice());
 const before=snapshot();
 for(let i=0;i<15;i++)advance(1/60,.03);
 const after=snapshot();
 assert.deepEqual(after[0].slice(0,337*3),before[0].slice(0,337*3));
 assert.deepEqual(after.at(-1),before.at(-1));
 for(let i=0;i<before.length-1;i++)assert.notDeepEqual(after[i],before[i]);
 advance(1/60,0);
 assert.notDeepEqual(after[1],snapshot()[1]);
 advance(0,0,true);assert.deepEqual(before,snapshot());
});
test('带身织纹与系法可独立选择',()=>{
 const a=uaDress('kraika',{uaTie:'1',uaWeave:'stripe'}).children[0].geometry.attributes;
 const b=uaDress('kraika',{uaTie:'1',uaWeave:'ivory'}).children[0].geometry.attributes;
 assert.deepEqual(a.position.array,b.position.array);
 assert.notDeepEqual(a.color.array,b.color.array);
 const unrolled=uaDress('woven-belt',{uaWeave:'stripe'});
 assert.equal(unrolled.children.length,1);
 assert.equal(unrolled.userData.cloth,undefined);
 const wrapped=uaDress('woven-belt',{uaWeave:'stripe'},'wrapped');
 const pos=wrapped.children[0].geometry.attributes.position;
 assert.ok(Math.abs(pos.getZ(0)-pos.getZ(pos.count-25))<1e-6);
 assert.ok(pos.getY(0)>1.5);
});
