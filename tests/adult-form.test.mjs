import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3} from '../public/vendor/three/build/three.module.js';
import {GLTFLoader} from '../public/vendor/three/addons/loaders/GLTFLoader.js';
import {attachSmoothUnderbody} from '../public/library/garment-patterns-model.js';
import {skinStaticArmMeshesToHost} from '../public/library/umbrella-hold.js';
import {poseBlouseArm} from '../public/library/shoulder-motion.js';
import {sheet} from '../public/experience/flat-cut/sheet.js';
import {togaRecipe} from '../public/library/toga-model.js';
import {createForm,readForm,bindDollPelvis,relaxWrist} from '../public/experience/flat-cut/mannequin.js';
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
  checkSleeveProfile(form,pose,90,kind);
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

// Check the visible silhouette instead of depending on a particular
// triangulation. A wide straight sleeve should stay deep near the armpit
// and carry the same lower edge across the elbow when held out.
function checkSleeveProfile(model,pose,limit,kind='doll'){
  const g=fitGraph(start('long'),kind);
  const paper=structuredClone(g);
  const i=g.pieces.findIndex(p=>p.name==='左袖');
  pose([limit,limit]);
  model.updateMatrixWorld(true);
  const cloth=assemble(g,model);
  for(let j=0;j<32;j++)cloth.userData.advance();
  const joint=name=>model.getObjectByName(name+'L').getWorldPosition(new Vector3());
  const shoulder=joint('UpperArm'),arm=joint('Hand').sub(shoulder);
  const pos=cloth.children[i].geometry.attributes.position;
  const depths=[0,0,0,0];
  for(let j=0;j<pos.count;j++){
    const v=new Vector3().fromBufferAttribute(pos,j).sub(shoulder);
    const band=Math.floor(10*v.dot(arm)/arm.lengthSq())-2;
    if(band>=0&&band<depths.length)depths[band]=Math.max(depths[band],-v.y);
  }
  // Clearance at the upper surface, independent of the depth of loose cloth below.
  const rigSkin=model.getObjectByName(kind==='doll'?'PreviewArmL':'DressForm');
  if(rigSkin){
    const top=(points,t)=>Math.max(...points.filter(p=>Math.abs(p.dot(arm)/arm.lengthSq()-t)<.065).map(p=>p.y));
    const skin=Array.from({length:rigSkin.geometry.attributes.position.count},(_,k)=>
      rigSkin.localToWorld(rigSkin.getVertexPosition(k,new Vector3())).sub(shoulder));
    for(const [panel,t] of [[i,.5],[i,.73],[i+1,.93]]){
      const attr=cloth.children[panel].geometry.attributes.position;
      const samples=Array.from({length:attr.count},(_,k)=>new Vector3().fromBufferAttribute(attr,k).sub(shoulder));
      const gap=top(samples,t)-top(skin,t);
      assert.ok(gap>-.004&&gap<.019,'平举时袖面与手臂之间的距离 '+t+' / '+gap);
    }
  }
  // Measure the fabric path, not a silhouette or a straight chord.
  const rows=new Map();
  const {samples}=tessellate(g.pieces[i].points,9,cloth.children[i].userData.warpDivisions);
  samples.forEach(([u,v],index)=>{
    const y=v.toFixed(4);
    if(!rows.has(y))rows.set(y,[]);
    rows.get(y).push({u,p:new Vector3().fromBufferAttribute(pos,index)});
  });
  const levels=[...rows.keys()].sort((a,b)=>a-b);
  for(const y of levels.slice(9,-2)){
    const row=rows.get(y);
    row.sort((a,b)=>a.u-b.u);
    const width=(row.at(-1).u-row[0].u)/100;
    const actual=row.reduce((sum,q,i)=>i?sum+q.p.distanceTo(row[i-1].p):0,0);
    assert.ok(actual>width*.84,'等宽袖片只在缝到袖口时收束 '+actual/width);
  }
  assert.ok(Math.min(...depths)>.27*arm.length(),'平举时保留上臂下方的袖宽');
  assert.ok(Math.max(...depths)-Math.min(...depths)<.04*arm.length(),'腋下到肘部下缘平顺');

  pose([0,0]);
  model.updateMatrixWorld(true);
  cloth.userData.bindCloth(model);
  for(let j=0;j<45;j++)cloth.userData.advance();
  const rig=model.userData.form;
  assert.deepEqual(g,paper,'抬臂、落臂和垂挂不改变纸样、接缝或裁片位置');
  const skin=model.getObjectByName(rig?'DressForm':'Neck');
  const ray=new Raycaster(),towardBack=new Vector3(0,0,-1);
  const front=g.pieces.findIndex(p=>p.name==='左前片');
  const neck=tessellate(g.pieces[front].points,9).edges[0];
  for(const id of neck.slice(0,6)){
    const v=new Vector3().fromBufferAttribute(cloth.children[front].geometry.attributes.position,id);
    ray.set(new Vector3(v.x,v.y,.5),towardBack);
    const hit=ray.intersectObject(skin,false)[0];
    assert.ok(hit&&v.z>hit.point.z&&v.z-hit.point.z<.033,'垂手后前领贴近颈根且不穿入人台');
  }
  const edges=g.pieces.flatMap((p,i)=>{
    if(!p.name.endsWith('前片'))return [];
    const a=cloth.children[i].geometry.attributes.position;
    return [tessellate(p.points,9).edges.at(-1).map(id=>()=>a.getX(id))];
  });
  const gaps=()=>edges[0].map((x,j)=>Math.abs(x()-edges[1][j]()));
  const open=gaps();
  assert.ok(open.at(-1)>.002&&open.at(-1)<.052&&Math.max(...open)<=open.at(-1)+.002,'开衩从顶端自然打开');
  cloth.userData.fasten(true);
  for(let j=0;j<30;j++)cloth.userData.advance();
  assert.ok(gaps().at(-1)<.002&&Math.max(...gaps())<.014,'扣合时开口不被两侧袖子拉开');
  cloth.userData.fasten(false);
  for(let j=0;j<32;j++)cloth.userData.advance();
  assert.ok(gaps().at(-1)>.002,'解开后恢复活动');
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
  for(const [side,sign] of [['L',-1],['R',1]]){
    const hand=model.getObjectByName('Hand'+side);
    const wrist=at('Hand'+side);
    relaxWrist(model,side,0);
    assert.ok(new Vector3(-sign,0,0).applyQuaternion(hand.quaternion).z>.9);
    assert.ok(at('Hand'+side).distanceTo(wrist)<1e-6);
    relaxWrist(model,side,58);
    assert.ok(hand.quaternion.w>.9999);
  }
  const pose=angles=>['L','R'].forEach((s,i)=>poseBlouseArm(model,s,angles[i]));
  checkCuffs(model,start('long'),pose,58);
  checkCuffs(model,start('short'),pose,58);
  checkSleeveProfile(model,pose,58);
  skinStaticArmMeshesToHost(attachSmoothUnderbody(model),model);
  checkSleeveProfile(model,pose,58);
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

test('平裁 · 上推单袖、敞襟、下拉与还原独立于纸样',()=>{
  const model=createForm(bytes,'female');
  model.userData.form.pose([90,90]);
  const g=fitGraph(start('long'),'female'),paper=structuredClone(g);
  const cloth=assemble(g,model);
  const sample=wear=>{
    cloth.userData.wear(wear);
    for(let i=0;i<40;i++)cloth.userData.advance();
    const point=name=>{
      const i=g.pieces.findIndex(p=>p.name===name);
      return new Vector3().fromBufferAttribute(cloth.children[i].geometry.attributes.position,0);
    };
    const a=point('左前片'),b=point('右前片');
    return {l:point('左袖口'),r:point('右袖口'),gap:b.x-a.x,y:(a.y+b.y)/2};
  };
  const index=g.pieces.findIndex(p=>p.name==='左袖');
  const sleeve=cloth.children[index];
  const {samples}=tessellate(g.pieces[index].points,9,sleeve.userData.warpDivisions);
  const columns=new Map();
  samples.forEach(([x,y],id)=>{
    const key=x.toFixed(4);
    if(!columns.has(key))columns.set(key,[]);
    columns.get(key).push({id,y});
  });
  function trace(){
    // Follow the warp between the gusset notch and cuff, measuring
    // accumulated cloth length and the chord between its two ends.
    const paths=[...columns.values()].map(col=>col.sort((a,b)=>a.y-b.y).slice(9)
      .map(({id})=>new Vector3().fromBufferAttribute(sleeve.geometry.attributes.position,id)));
    const mean=fn=>paths.reduce((sum,path)=>sum+fn(path),0)/paths.length;
    return {length:mean(path=>path.reduce((s,p,j)=>j?s+p.distanceTo(path[j-1]):0,0)),
      chord:mean(path=>path[0].distanceTo(path.at(-1)))};
  }
  const base=sample({}),loose=trace(),rolled=sample({L:86}),stack=trace();
  assert.ok(stack.chord<loose.chord-.07&&stack.length>loose.length*.90,'袖口上移时保留布长 '+JSON.stringify({loose,stack}));
  assert.ok(stack.length-stack.chord>.05,'袖布在前臂形成褶皱');
  const open=sample({spread:82}),low=sample({drop:92});
  assert.ok(rolled.l.x-base.l.x>.1&&rolled.r.distanceTo(base.r)<.01);
  assert.ok(open.gap>base.gap+.075&&low.y<base.y-.025);
  const reset=sample({});
  assert.ok(Math.abs(reset.y-base.y)<.01&&reset.l.distanceTo(base.l)<.01);
  assert.deepEqual(g,paper);
});

for(const [kind,cm] of [['female',24],['male',27]])test('平裁 · '+kind+' 长衬衫单独放码袖口，平举后领保持稳定',()=>{
  const model=createForm(bytes,kind);
  model.userData.form.pose([90,90]);
  model.updateMatrixWorld(true);
  const original=start('long'),paper=structuredClone(original),g=fitGraph(original,kind);
  const cloth=assemble(g,model);
  const edge=(name,n)=>{
    const i=g.pieces.findIndex(p=>p.name===name),points=g.pieces[i].points;
    const pos=cloth.children[i].geometry.attributes.position,ids=tessellate(points,9).edges[n];
    return ()=>ids.map(id=>new Vector3().fromBufferAttribute(pos,id));
  };
  const back=['左','右'].map(s=>edge(s+'后片',0));
  for(let i=0;i<40;i++)cloth.userData.advance(1/60,0);
  const rest=back.map(read=>read());
  for(let i=0;i<18;i++){
    cloth.userData.advance(1/60,0);
    back.forEach((read,k)=>read().forEach((p,j)=>{
      assert.ok(p.distanceTo(rest[k][j])<.005,'后领静态位移超过 5 mm');
    }));
  }
  for(const side of ['左','右']){
    const name=side+'袖口',pts=g.pieces.find(p=>p.name===name).points;
    assert.ok(Math.abs(pts[1][0]-pts[0][0]-cm)<1e-6);
    const loop=edge(name,2)();
    const perimeter=loop.slice(1).reduce((sum,v,i)=>sum+v.distanceTo(loop[i]),0);
    assert.ok(Math.abs(perimeter*100-cm)<2);
  }
  assert.deepEqual(original,paper);
  assert.deepEqual(g.seams,original.seams);
});
