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
test('四种穿法从留尾到绕腰、翻折、放下，转动后两端摆动，腰圈保持固定',()=>{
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
   assert.equal(a[Math.floor(a.length/2)],b[Math.floor(b.length/2)]);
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
