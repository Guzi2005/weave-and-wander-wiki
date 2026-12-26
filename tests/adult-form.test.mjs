import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from '../public/vendor/three/build/three.module.js';
import {GLTFLoader} from '../public/vendor/three/addons/loaders/GLTFLoader.js';
import {poseBlouseArm} from '../public/library/shoulder-motion.js';
import {sheet} from '../public/experience/flat-cut/sheet.js';
import {togaRecipe} from '../public/library/toga-model.js';
import {createForm,readForm,bindDollPelvis} from '../public/experience/flat-cut/mannequin.js';
import {assemble,tessellate} from '../public/experience/flat-cut/assembly.js';
import {sizedBlock} from '../public/experience/flat-cut/draft.js';
import {readGraph,start,fitGraph} from '../public/experience/flat-cut/graph.js';

const bytes=Uint8Array.from(readFileSync(new URL('../public/experience/flat-cut/forms.bin',import.meta.url))).buffer;
for(const kind of ['female','male'])test('平裁 · 固定人台只读量体，试穿只改衣服 · '+kind,()=>{
  const form=createForm(bytes,kind);
  const {dims,tape,pose}=form.userData.form;
  assert.ok(Object.isFrozen(dims));
  for(const [key,poly] of Object.entries(tape)){
    const perimeter=poly.reduce((sum,p,i)=>sum+p.distanceTo(poly.at(i-1)),0);
    assert.equal(Math.round(perimeter*100),dims[key]);
  }
  const vertices=form.getObjectByName('DressForm').geometry.attributes.position.array;
  const before=vertices.slice();
  for(const key of ['long','short','coat']){
    const pattern=readGraph(sizedBlock(key,dims));
    pattern.form=kind;
    const saved=structuredClone(pattern);
    const doll=fitGraph(pattern,'doll');
    assert.notDeepEqual(doll.pieces,saved.pieces);
    assert.deepEqual(doll.seams,saved.seams);
    assert.deepEqual(pattern,saved);
    assert.deepEqual(readGraph(JSON.parse(JSON.stringify(pattern))),saved);
    assert.equal(fitGraph(pattern,kind),pattern);
  }
  const g=start('long'),garment=assemble(fitGraph(g,kind),form);
  assert.deepEqual(g,start('long'));
  assert.deepEqual(vertices,before);
  const body=form.getObjectByName('DressForm');
  assert.ok(body.isSkinnedMesh);
  assert.equal(body.skeleton.bones.length,52);
  assert.equal(form.getObjectByName('UpperArmL').parent.name,'ClavicleL');
  assert.ok(form.getObjectByName('Neck'));
  const {points,weights}=readForm(bytes,kind);
  assert.deepEqual(vertices,points);
  let i=0;
  for(let j=0;j<points.length/3;j++){
    if(points[j*3]<points[i*3])i=j;
    assert.ok(Math.abs(weights.slice(j*4,j*4+4).reduce((a,b)=>a+b)-1)<1e-5);
  }
  const hand=body.getVertexPosition(i,new Vector3());
  pose([90,0]);
  assert.ok(body.getVertexPosition(i,new Vector3()).distanceTo(hand)>.1);
  assert.deepEqual(vertices,before);
  garment.userData.bindCloth(form);
  for(let i=0;i<10;i++)garment.userData.advance();
  for(const mesh of garment.children)assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
  pose();
  assert.ok(body.getVertexPosition(i,new Vector3()).distanceTo(hand)<1e-6);
  checkCuffs(form,fitGraph(g,kind),pose,90);
  checkShoulder(form,pose,90,kind);
  assert.deepEqual(vertices,before);
});
test('平裁拒绝未知来源人台',()=>assert.throws(()=>readGraph({...start('long'),form:'unknown'})));
function checkCuffs(model,g,pose,limit){
  const cloth=assemble(g,model);
  const cuffs=['L','R'].map(side=>{
    const i=g.pieces.findIndex(p=>p.place===side&&p.name.endsWith('袖口'));
    return {side,ids:tessellate(g.pieces[i].points,9).edges[2].slice(0,-1),pos:cloth.children[i].geometry.attributes.position};
  });
  for(const a of [0,limit,0,limit*.6,limit,0]){
    pose([a,limit-a]);
    model.updateMatrixWorld(true);
    cloth.userData.bindCloth(model);
    for(let j=0;j<4;j++){
      cloth.userData.advance(1/60,j%2?.15:-.15);
      for(const {side,ids,pos} of cuffs){
        const joint=name=>model.getObjectByName(name+side).getWorldPosition(new Vector3());
        const wrist=joint('Hand'),axis=wrist.clone().sub(joint('Forearm')).normalize();
        const ring=ids.map(id=>new Vector3().fromBufferAttribute(pos,id).sub(wrist));
        const center=ring.reduce((v,p)=>v.add(p),new Vector3()).divideScalar(ids.length);
        assert.ok(center.length()<.065,'袖口停在腕关节附近 '+center.length());
        const signs=ring.map((p,i)=>p.clone().cross(ring[(i+1)%ring.length]).dot(axis));
        assert.ok(signs.every(v=>v>0)||signs.every(v=>v<0),'前臂轴线穿过袖口内部');
      }
    }
  }
}

// Measure the actual sewn edge in the moving upper-arm frame. A fixed
// sleeve cap can pass the cuff test while still bunching at the shoulder.
function checkShoulder(model,pose,limit,kind='doll'){
  const g=fitGraph(start('long'),kind);
  const i=g.pieces.findIndex(p=>p.name==='左袖');
  const {edges,samples}=tessellate(g.pieces[i].points,9);
  const seam=edges[0].at(-1);
  const warp=samples.map(([x,y],id)=>({x,y,id}))
    .filter(p=>Math.abs(p.x-samples[seam][0])<1e-6)
    .sort((a,b)=>a.y-b.y);
  assert.ok(warp.length>=18);
  pose([limit,limit]);
  model.updateMatrixWorld(true);
  const cloth=assemble(g,model);
  for(let j=0;j<32;j++)cloth.userData.advance();
  pose([0,0]);
  model.updateMatrixWorld(true);
  cloth.userData.bindCloth(model);
  const joint=name=>model.getObjectByName(name+'L').getWorldPosition(new Vector3());
  const shoulder=joint('UpperArm'),axis=joint('Forearm').sub(shoulder).normalize();
  const run=id=>new Vector3().fromBufferAttribute(cloth.children[i].geometry.attributes.position,id).sub(shoulder).dot(axis);
  cloth.userData.advance();
  const initial=run(seam);
  for(let j=0;j<45;j++)cloth.userData.advance();
  assert.ok(run(seam)>initial+.003,'放下手后接袖缝仍应沿上臂滑落');
  assert.ok(run(seam)>.025,'接袖缝落在上臂上');
  for(let j=1;j<=9;j++)assert.ok(run(warp[j].id)>run(warp[j-1].id),'肩头布料不翻折');

  // Compare successive rings on the forearm. A round inflated section
  // or transverse wrinkles alone should fail even when the cuff stays on.
  const elbow=joint('Forearm'),forearm=joint('Hand').sub(elbow).normalize();
  const rows=new Map();
  samples.forEach(([x,y],id)=>{
    const key=y.toFixed(4);
    if(!rows.has(key))rows.set(key,[]);
    const d=new Vector3().fromBufferAttribute(cloth.children[i].geometry.attributes.position,id).sub(elbow);
    rows.get(key).push([x,d.addScaledVector(forearm,-d.dot(forearm)).length()]);
  });
  const rings=[...rows].sort(([a],[b])=>a-b).slice(-5,-2)
    .map(([,row])=>row.sort(([a],[b])=>a-b).slice(0,-1).map(([,r])=>r));
  const radius=model.userData.form?.armRadius??.081;
  for(const ring of rings){
    assert.ok(Math.max(...ring)<radius*1.72,'袖围余量不应撑成气球');
    const ridges=ring.filter((r,j)=>r>ring.at(j-1)&&r>ring[(j+1)%ring.length]);
    assert.ok(ridges.length>=4,'前臂横截面应有多个褶峰');
  }
  const [first,,last]=rings;
  const difference=first.reduce((s,r,j)=>s+Math.abs(r-last[j]),0);
  const shifted=first.reduce((s,r,j)=>s+Math.abs(r-last[(j+3)%last.length]),0);
  assert.ok(difference<shifted,'相邻截面的褶峰应沿袖长延续');

  const rig=model.userData.form;
  const hip=rig?rig.H*.50:1.10;
  const back=cloth.children[1].geometry.attributes.position;
  const rear=y=>Math.min(...Array.from({length:back.count},(_,j)=>Math.abs(back.getY(j)-y)<.06?back.getZ(j):Infinity));
  const seat=rear(hip),below=rear(hip*.72);
  assert.ok(Number.isFinite(seat)&&seat>(rig?-.14:-.19),'后片不额外撑高臀点');
  assert.ok(Math.abs(seat-below)<.027,'臀下的后片沿重力方向垂落');
}
test('平裁 · 本站小人只抬高骨盆与髋轴，垂手平举时袖口始终包住腕部',async()=>{
  const bytes=Uint8Array.from(readFileSync(new URL('../public/experience/profile-granddaughter.glb',import.meta.url))).buffer;
  const {scene:model}=await new GLTFLoader().parseAsync(bytes,'');
  const at=name=>model.getObjectByName(name).getWorldPosition(new Vector3());
  const fixed=['ShinL','FootR','UpperArmL'].map(at);
  bindDollPelvis(model);
  assert.ok(at('Hips').y>1.29&&at('Hips').y<1.34);
  assert.ok(at('ThighL').y>1.2);
  ['ShinL','FootR','UpperArmL'].forEach((name,i)=>assert.ok(at(name).distanceTo(fixed[i])<1e-6));
  const pose=angles=>['L','R'].forEach((s,i)=>poseBlouseArm(model,s,angles[i]));
  checkCuffs(model,start('long'),pose,58);
  checkCuffs(model,start('short'),pose,58);
  checkShoulder(model,pose,58);
});

test('平裁 · 单幅托加与节点配方互通，按人台披挂，保留原纸样',()=>{
  const g=readGraph(togaRecipe({length:555,depth:285,folds:7,trim:5}));
  assert.equal(g.pieces.length,1);
  assert.equal(g.seams.length,0);
  assert.deepEqual(g,readGraph(JSON.parse(JSON.stringify(g))));
  assert.equal(g,fitGraph(g,'male'));
  assert.match(sheet(g),/555 × 285/);
  const cloth=assemble(g);
  for(const k of ['male','female']){
    const form=createForm(bytes,k);
    form.userData.form.pose([0,90]);
    cloth.userData.bindCloth(form);
    assert.equal(cloth.children.length,1);
    const mesh=cloth.children[0];
    assert.equal(mesh.name,'Toga');
    const points=mesh.geometry.attributes.position.array,initial=points.slice();
    cloth.userData.advance(1/30,.14);
    assert.ok(points.every(Number.isFinite));
    assert.notDeepEqual(points,initial);
    cloth.userData.reset();
    assert.deepEqual(points,initial);
  }
});
