import {neckCordMotion,StrandContacts,pendantContacts} from '../public/library/pendant-cord-motion.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/build/three.module.js';
import {buildAigalaMesh} from '../public/experience/aigala/mesh.js';
import {accessoryMotion,tailMotion} from '../public/library/accessory-motion.js';
import {wornStrand,heldWork} from '../public/library/workshop-look.js';
import {makePreset} from '../public/experience/beads/model.js';
import {makeAigalaPreset} from '../public/experience/aigala/model.js';

test('转身滞后、离心抬起、急停回摆在不同帧率下保持一致',()=>{
  function simulate(fps){
    const advance=accessoryMotion(),dt=1/fps;
    let state;
    for(let i=0;i<fps/2;i++)state=advance(dt,3*dt);
    const {angle,lift}=state;
    assert.ok(angle<0&&lift>0);
    let rebound=false;
    for(let i=0;i<5*fps;i++){
      state=advance(dt,0);
      if(state?.angle>0)rebound=true;
    }
    assert.ok(rebound);
    assert.equal(state,null);
    return [angle,lift];
  }
  const low=simulate(30),high=simulate(120);
  low.forEach((v,i)=>assert.ok(Math.abs(v-high[i])<1e-6));
});

test('珠链固定后颈，绳珠同步，反转与重置不会累积偏移',()=>{
  const necklace=wornStrand(makePreset(3),true,()=>.16);
  const [cord,...beads]=necklace.children;
  const pos=cord.geometry.attributes.position;
  const rest=pos.array.slice(),bottom=beads.reduce((a,b)=>a.position.y<b.position.y?a:b);
  const p=bottom.position.clone();
  const step=necklace.userData.advance;
  for(let i=0;i<12;i++)step(1/60,.055);
  assert.ok(bottom.position.x<p.x-.005);
  assert.ok(Math.abs(pos.getX(0)-rest[0])<1e-6);
  assert.ok(pos.getX(40*7)<rest[40*7*3]-.005);
  for(let i=0;i<12;i++)step(1/60,-.055);
  assert.ok(bottom.position.x>p.x);
  step(1/60,2,true);
  assert.ok(bottom.position.distanceTo(p)<1e-6);
  assert.ok(pos.array.every((x,i)=>Math.abs(x-rest[i])<1e-6));
  assert.ok(necklace.children.every(o=>o.material.isMeshBasicMaterial));
});

test('手持艾格拉保留平涂材质，绒球随前段运动而分支根保持固定',()=>{
  const work=heldWork(makeAigalaPreset(0));
  work.traverse(o=>{if(o.isMesh)assert.ok(o.material.isMeshBasicMaterial);});
  const branch=work.getObjectByName('HangingTails').children[0];
  const bead=branch.getObjectByName('TasselCap_0_2').parent;
  const start=bead.position.clone();
  for(let i=0;i<20;i++)work.userData.tails(1/120,.035);
  assert.ok(bead.position.distanceTo(start)>.001);
  assert.equal(branch.rotation.z,0);
  assert.ok(branch.position.length()<1e-7);
});

test('艾格拉尾链逐段贴合衣面，绒球与可弯曲的流苏保持连接',()=>{
  const {root,rig,dispose}=buildAigalaMesh(makeAigalaPreset(0));
  const frame=new T.Group();
  root.position.z=.135;
  frame.add(root);
  const profile=(_a,y)=>.18+.05*Math.min(1,Math.max(0,-y*2));
  const step=tailMotion(rig,1,{root,frame,profile,onChest:true});
  const tr=rig.tailRigs[0];
  const pom=tr.attachments.find(a=>a.kind==='pompom');
  const tassel=tr.attachments.find(a=>a.kind==='tassel');
  const geo=tassel.strands[0].mesh.geometry;
  const rest=geo.attributes.position.array.slice();
  for(let i=0;i<240;i++)step(1/120,i<24?.022:0);
  const center=pom.mesh.getWorldPosition(new T.Vector3());
  const radius=rig.layout.branches[0].particles[pom.att.particle].radius;
  assert.ok(Math.hypot(center.x,center.z)>=profile(0,center.y)+radius-.0001);
  assert.ok(geo.parameters.heightSegments>=4);
  assert.ok(geo.attributes.position.array.some((v,i)=>Math.abs(v-rest[i])>.0001));
  const other=rig.tailRigs[1].attachments.find(a=>a.kind==='pompom').mesh;
  assert.ok(pom.mesh.position.distanceTo(other.position)>radius*1.8);
  const cap=tassel.group.position;
  const link=rig.layout.branches[0].particles;
  const dist=new T.Vector3(...link[tassel.att.capParticle].worldInit).distanceTo(new T.Vector3(...link[tassel.att.prevParticle].worldInit));
  assert.ok(Math.abs(cap.distanceTo(pom.mesh.position)-dist)<.003);
  assert.ok(geo.attributes.position.array.every(Number.isFinite));
  root.updateMatrixWorld(true);
  for(const {mesh} of tassel.strands){
    const pos=mesh.geometry.attributes.position,p=new T.Vector3();
    for(let i=0;i<pos.count;i++){
      p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
      assert.ok(Math.hypot(p.x,p.z)>=profile(0,p.y)-.0001);
    }
  }
  dispose();
});

test('绕颈绳两段共用活动挂点，转身时后颈固定并逐段保持衣面间距',()=>{
  const profile=()=>.16,pivot=new T.Group();
  const meshes=[-1,1].map(sign=>{
    const path=new T.CatmullRomCurve3(Array.from({length:25},(_,i)=>{
      const a=Math.PI*(1-i/24);
      return new T.Vector3(sign*.17*Math.sin(a),.453-.22*i/24,.17*Math.cos(a));
    }));
    return new T.Mesh(new T.TubeGeometry(path,72,.0042,6,false));
  });
  const {step,links}=neckCordMotion(meshes,profile,pivot);
  const knot=links[17].b,nape=links[0].a;
  assert.equal(knot,links.at(-1).b);
  assert.equal(nape,links[18].a);
  for(let i=0;i<45;i++)step(1/60,i<14?.055:0);
  assert.ok(pivot.position.distanceTo(knot.p)<1e-8);
  assert.ok(nape.p.distanceTo(nape.rest)<1e-10);
  assert.ok(links.every(({b})=>Math.hypot(b.p.x,b.p.z)>=.1661));
  assert.ok(links.every(({a,b,length})=>Math.abs(a.p.distanceTo(b.p)-length)<.005));
  let lag=0;
  for(let i=0;i<12;i++){step(1/60,-.055);lag=Math.max(lag,Math.abs(knot.p.x));}
  assert.ok(lag>.003);
});

test('叠戴接触向内外两侧分配位移，摘下挂件后珠子与绳还原',()=>{
  const strand=wornStrand(makePreset(3),true,()=>.16);
  const [cord,bead]=strand.children,orig=bead.position.clone(),bind=cord.geometry.attributes.position.array.slice();
  const field=new StrandContacts(),inner=orig.clone();
  strand.userData.contact.yieldInside(inner,.015);
  assert.ok(Math.hypot(inner.x,inner.z)<Math.hypot(orig.x,orig.z));
  field.add(inner,.015);
  strand.userData.avoid(field);
  const shifted=bead.position.clone();
  assert.ok(shifted.distanceTo(inner)>=.015+9*Math.max(...bead.scale.toArray())-.0001);
  assert.ok(cord.geometry.attributes.position.array.some((v,i)=>Math.abs(v-bind[i])>.001));
  strand.userData.avoid(field);
  assert.ok(shifted.distanceTo(bead.position)<1e-8);
  strand.userData.clearContact();
  assert.deepEqual(bead.position,orig);
  assert.deepEqual(cord.geometry.attributes.position.array,bind);
});

test('菱形随挂点偏转时，织面和角球共同避让衣襟凸起',()=>{
  const {rig,root,dispose}=buildAigalaMesh(makeAigalaPreset(0));
  const pivot=new T.Group();
  pivot.add(root);
  const collect=pendantContacts({links:[]},rig,1,root,{chains:[]});
  const profile=(angle,y)=>Math.abs(y-rig.layout.eyeCenterY)<.03?.245:.185;
  for(const angle of [-.25,0,.33]){
    pivot.rotation.set(-.04,0,angle);
    pivot.position.set(.01,0,.19);
    collect.fit(pivot.position,profile);
    assert.ok(pivot.position.z>.235);
    collect({add(p,r){
      assert.ok(Math.hypot(p.x,p.z)>=profile(Math.atan2(p.x,p.z),p.y)+r);
    }});
  }
  dispose();
});
