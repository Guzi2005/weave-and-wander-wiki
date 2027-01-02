import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Mesh,PlaneGeometry,Vector3} from '../public/vendor/three/build/three.module.js';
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

test('齐肩发的独立发束避让移动的衣领和抬起的肩膀',()=>{
  for(const kind of ['female','male','child']){
    const model=createForm(body,kind,assets),form=model.userData.form;
    const set=form.appearance;
    set({...lookFor(kind),hair:'shoulder'});
    const hair=model.getObjectByName('ShoulderHair'),detail=hair.getObjectByName('FineHair');
    const top=model.getObjectByName('DressForm').getVertexPosition(881,new Vector3());
    // Two broad triangles, with no vertices near the hair, exercise the
    // interior of the collision surface and not just a vertex proximity test.
    const collar=new Mesh(new PlaneGeometry(.6,.6));
    collar.rotation.x=-Math.PI/2;
    collar.position.copy(top);
    const layers=[collar],p=new Vector3();
    const minY=mesh=>{
      let y=Infinity;
      const a=mesh.geometry.attributes.position;
      for(let i=0;i<a.count;i++)y=Math.min(y,a.getY(i));
      return mesh.localToWorld(p.set(0,y,0)).y;
    };
    for(const [i,depth] of [.245,.192,.161,.212].entries()){
      form.pose(i%2?[90,10]:[0,85]);
      collar.position.y=top.y-depth;
      set.advanceHair(i===2?0:1/30,i%2?.09:-.12,true,layers,true);
      for(const mesh of [hair,detail])assert.ok(minY(mesh)>collar.position.y+.002,kind+' 衣领');
    }
    collar.visible=false;
    form.pose([0,0]);
    for(let i=0;i<75;i++)set.advanceHair(1/60,0,!i,layers,!i);
    assert.ok(minY(hair)<top.y-.218,kind+' 解除衣领接触');
    const a=hair.geometry.attributes.position,rest=a.array.slice();
    for(let i=0;i<6;i++)set.advanceHair(1/60,.076,false,layers);
    // Count separate, dynamically displaced pieces via the index topology.
    const parent=Array.from({length:a.count},(_,i)=>i);
    function find(i){
      while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}
      return i;
    }
    const idx=hair.geometry.index.array;
    for(let i=0;i<idx.length;i+=3){
      parent[find(idx[i+1])]=find(idx[i]);
      parent[find(idx[i+2])]=find(idx[i]);
    }
    // Follow connected cards in the head frame. A shoulder-length card
    // should continue past the old join near the ear and into the crown.
    const origin=hair.worldToLocal(top.clone()),spans=new Map(),bangs=new Set(),temples=new Set();
    const coverage=hair.geometry.attributes.coverage;
    for(let i=0;i<a.count;i++){
      const root=find(i),x=rest[3*i]-origin.x,d=origin.y-rest[3*i+1],z=rest[3*i+2]-origin.z;
      const span=spans.get(root)??[Infinity,-Infinity];
      span[0]=Math.min(span[0],d);
      span[1]=Math.max(span[1],d);
      spans.set(root,span);
      if(coverage.getX(i)<.5||distance(a.array,rest,3*i)<.0001)continue;
      if(d>.06&&d<.098&&Math.abs(x)<.033&&z>.09)bangs.add(Math.sign(x));
      if(d>.116&&d<.174&&Math.abs(x)<.069&&z>.056)temples.add(Math.sign(x));
    }
    assert.equal(bangs.size,2,kind+' 两侧刘海可随转身移动');
    assert.equal(temples.size,2,kind+' 耳前鬓发延至面颊');
    assert.ok([...spans.values()].filter(([start,end])=>start<.025&&end>.195).length>=12,kind+' 头顶到肩部发束连续');
    const peaks=new Map();
    for(let i=0;i<a.count;i++){
      const d=distance(a.array,rest,3*i);
      if(d>.001)peaks.set(find(i),Math.max(peaks.get(find(i))||0,d));
    }
    assert.ok(peaks.size>=50,kind+' 独立运动的发束数 '+peaks.size);
    assert.ok(Math.max(...peaks.values())-Math.min(...peaks.values())>.006);
    set.dispose();
  }
});
