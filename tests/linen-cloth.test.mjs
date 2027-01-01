import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fabric} from '../public/library/linen-cloth.js';
import {draft} from '../tools/build-lem-shirt.mjs';

test('悬布只固定缝边，重力使自由端下落，台面抵住接触点',()=>{
  const p=new Float64Array(3*8*5);
  for(let i=0;i<40;i++){p[i*3]=i%5*.01;p[i*3+2]=(i/5|0)*.01;}
  const initial=p.slice();
  let contacts=0;
  const solve=fabric(p,5,8,{pin:(x,y)=>y===0,contact:(q,i)=>{
    if(q[i+1]<-.034){q[i+1]=-.034;contacts++;}
  }});
  for(let i=0;i<45;i++)solve(.008,0,0);
  assert.ok(contacts>0);
  assert.deepEqual(p.slice(0,15),initial.slice(0,15));
  assert.ok(p[106]<-.028);
  for(let i=1;i<p.length;i+=3)assert.ok(p[i]>=-.034&&Number.isFinite(p[i]));
});

test('7241 袖片从肩缝折入袖口，平展余量不按平铺轮廓锁形',()=>{
  assert.deepEqual([draft.shoulder,draft.hem,draft.length,draft.sleeve],[.385,.53,.53,.64]);
  for(const variant of ['4','set']){
    const b=readFileSync('public/assets/models/lem_ad_7241_'+variant+'.glb');
    const bytes=b.readUInt32LE(12);
    const doc=JSON.parse(b.subarray(20,20+bytes));
    function xyz(name){
      const mesh=doc.meshes.find(m=>m.name==='Shirt_'+name+'_R');
      const a=doc.accessors[mesh.primitives[0].attributes.POSITION];
      const v=doc.bufferViews[a.bufferView];
      return new Float32Array(b.buffer,b.byteOffset+28+bytes+v.byteOffset,a.count*3);
    }
    const p=xyz('Sleeve'),q=xyz('Wrist');
    assert.equal(p.length,145*105*3);
    const joint=Math.max(...p.slice(-145*3).map((value,i)=>Math.abs(value-q[i])));
    assert.ok(joint<.00001,'cuff seam '+joint);
    for(let j=0;j<=104;j++){
      const a=j*145*3;
      for(let c=0;c<3;c++)assert.ok(Math.abs(p[a+c]-p[a+432+c])<.00001);
    }
    function circumference(j){
      let distance=0;
      for(let i=0;i<144;i++){
        const k=3*(145*j+i);
        distance+=Math.hypot(p[k]-p[k+3],p[k+1]-p[k+4],p[k+2]-p[k+5]);
      }
      return distance;
    }
    assert.ok(circumference(70)>1.8*circumference(104));
    assert.ok(Math.abs(circumference(104)-draft.wrist)<.005);
  }
});