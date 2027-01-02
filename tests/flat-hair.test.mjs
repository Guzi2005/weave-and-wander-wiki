import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createForm} from '../public/experience/flat-cut/mannequin.js';
import {lookFor} from '../public/experience/flat-cut/portrait.js';

const load=name=>Uint8Array.from(readFileSync(new URL('../public/experience/flat-cut/'+name,import.meta.url))).buffer;
const body=load('forms.bin'),assets=load('portrait/heads.bin');
const distance=(a,b,i)=>Math.hypot(a[i]-b[i],a[i+1]-b[i+1],a[i+2]-b[i+2]);

test('发流随头部包发布，盘发也沿用发片和细丝',()=>{
  assert.equal(new TextDecoder().decode(new Uint8Array(assets,assets.byteLength-8)),'FLOW128a');
  const model=createForm(body,'female',assets);
  const set=model.userData.form.appearance;
  set({...lookFor('female'),hair:'coil'});
  assert.ok(model.getObjectByName('FineHair'));
  const g=model.getObjectByName('HairStrands').geometry;
  assert.equal(g.attributes.flow.count,g.attributes.position.count);
  set({...lookFor('female'),hair:'bare'});
  assert.equal(set.advanceHair(.02,.1),undefined);
  set.dispose();
});

for(const [kind,hair] of [['female','tail'],['child','shoulder'],['male','bob']]){
  test(hair+' 转身时发根固定，细丝与发片一起摆动，停稳并可复位',()=>{
    const model=createForm(body,kind,assets),set=model.userData.form.appearance;
    set({...lookFor(kind),hair});
    const layers=[hair==='shoulder'?'ShoulderHair':'HairStrands','FineHair'].map(name=>{
      const {position:p}=model.getObjectByName(name).geometry.attributes;
      let root=0;
      for(let i=1;i<p.count;i++)if(p.getY(i)>p.getY(root))root=i;
      return {root:root*3,p:p.array,start:p.array.slice()};
    });
    for(let i=0;i<90;i++)set.advanceHair(1/60,0);
    for(const l of layers)l.rest=l.p.slice();
    for(let i=0;i<10;i++)set.advanceHair(1/60,.08);
    for(const {p,rest,root} of layers){
      assert.equal(distance(p,rest,root),0);
      let peak=0;
      for(let i=0;i<p.length;i+=3)peak=Math.max(peak,distance(p,rest,i));
      assert.ok(peak>.001&&peak<.09,'摆幅 '+peak);
    }
    for(let i=0;i<8;i++)set.advanceHair(1/60,-.09);
    for(let i=0;i<90;i++)set.advanceHair(1/60,0);
    assert.equal(set.advanceHair(1/60,0),false);
    for(const {p,rest} of layers){
      let drift=0;
      for(let i=0;i<p.length;i+=3)drift=Math.max(drift,distance(p,rest,i));
      assert.ok(drift<.002,'回稳偏移 '+drift);
    }
    set.resetHair();
    for(const {p,start} of layers)assert.deepEqual(p,start);
    set.dispose();
  });
}
