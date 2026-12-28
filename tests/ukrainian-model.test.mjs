import test from 'node:test';
import assert from 'node:assert/strict';
import {parseGLB} from '../tools/glb-parts.mjs';
import {normalizeModelCatalogRecords} from '../lib/model-catalog.mjs';
import {readFileSync} from 'node:fs';

const load=id=>parseGLB('public/assets/models/ukrainian_'+id+'.glb');
const ensemble=load('ensemble');
function points({json,bin},name){
  const node=json.nodes.find(n=>n.name===name);
  assert.equal(node.skin,0);
  const mesh=json.meshes[node.mesh].primitives[0];
  const a=json.accessors[mesh.attributes.POSITION];
  const view=json.bufferViews[a.bufferView];
  return new Float32Array(bin.buffer,bin.byteOffset+view.byteOffset,a.count*3);
}

test('乌克兰套装、分件共用四处流苏和收褶袖，保留动作及稀疏表情数据',()=>{
  const sash=load('sash_001'),shirt=load('undershirt_001');
  for(const name of ['UkrTasselL','UkrTasselR','UkrTasselShortL','UkrTasselShortR']){
    const coords=points(ensemble,name);
    assert.deepEqual(coords,points(sash,name));
    const ys=coords.filter((_,i)=>i%3===1);
    assert.equal(Math.min(...ys)>1.22,name.includes('Short'));
  }
  for(const name of ['UkrShirt','UkrCuffs','UkrNeckBow'])assert.deepEqual(points(ensemble,name),points(shirt,name));
  const names=j=>j.skins[0].joints.map(i=>j.nodes[i].name);
  assert.deepEqual(names(ensemble.json),names(parseGLB('public/experience/profile-granddaughter.glb').json));
  assert.deepEqual(ensemble.json.animations.map(a=>a.name),['idle','sewing','walk']);
  for(const a of ensemble.json.accessors.filter(a=>a.sparse)){
    for(const source of [a.sparse.indices,a.sparse.values])assert.ok(ensemble.json.bufferViews[source.bufferView]);
  }
});

test('条纹罩裙同一经线有两组三道实体折返，分件和整套一致',()=>{
  const pos=points(ensemble,'UkrOverskirtWoven');
  assert.deepEqual(pos,points(load('overskirt_001'),'UkrOverskirtWoven'));
  // The centre warp can now drift sideways. Follow its material U,
  // and count the actual reversals of the cloth instead of Z maxima.
  const {json,bin}=ensemble;
  const node=json.nodes.find(n=>n.name==='UkrOverskirtWoven');
  const a=json.accessors[json.meshes[node.mesh].primitives[0].attributes.TEXCOORD_0];
  const uv=new Float32Array(bin.buffer,bin.byteOffset+json.bufferViews[a.bufferView].byteOffset,a.count*2);
  const front=[];
  for(let i=0;i<a.count;i++)if(uv[i*2]===0)front.push([pos[i*3+1],pos[i*3+2]]);
  const crests=front.filter(([y],i)=>y>front[i-1]?.[0]&&y>=front[i+1]?.[0]);
  assert.equal(crests.length,6);
  for(let i=1;i<6;i++)assert.equal(crests[i-1][0]-crests[i][0]>.06,i===3);
});

test('套装旧尺寸说明更新后保留人工补录',()=>{
  const db=JSON.parse(readFileSync('seed/records.json','utf8'));
  const record=db.records.find(r=>r.id==='WW-UKR-001');
  record.observations.push('个人笔记');
  normalizeModelCatalogRecords(db);
  assert.ok(record.observations.some(line=>line.includes('两束短穗')));
  assert.ok(record.observations.includes('个人笔记'));
});

test('长衬衫共用一片连续衣身，胸前留开口，解带后腰线随直裁衣身展开',()=>{
  const shirt=load('undershirt_001');
  const node=shirt.json.nodes.find(n=>n.name==='UkrShirt');
  assert.ok(!ensemble.json.nodes.some(n=>n.name==='UkrUnderskirt'));
  const mesh=shirt.json.meshes[node.mesh];
  assert.equal(mesh.weights[0],1);
  assert.equal(ensemble.json.meshes[ensemble.json.nodes.find(n=>n.name==='UkrShirt').mesh].weights[0],0);
  const primitive=mesh.primitives[0];
  function array(id,Type,size){
    const a=shirt.json.accessors[id],v=shirt.json.bufferViews[a.bufferView];
    return new Type(shirt.bin.buffer,shirt.bin.byteOffset+v.byteOffset+(a.byteOffset||0),size*a.count);
  }
  const pos=points(shirt,'UkrShirt'),delta=array(primitive.targets[0].POSITION,Float32Array,3);
  const ids=array(primitive.indices,Uint32Array,1);
  const parent=Array.from({length:pos.length/3},(_,i)=>i);
  function root(i){
    while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}
    return i;
  }
  for(let i=0;i<ids.length;i+=3){
    parent[root(ids[i+1])]=root(ids[i]);
    parent[root(ids[i+2])]=root(ids[i]);
  }
  assert.equal(new Set(parent.map((_,i)=>root(i))).size,1);
  const width=y=>{
    let radius=0;
    for(let i=0;i<node.extras.bodyCount*3;i+=3){
      if(Math.abs(pos[i+1]-y)<.015)radius=Math.max(radius,pos[i]+delta[i]);
    }
    return radius;
  };
  // Check centre-front clearance both above and below the old collider step.
  for(const h of [1.69,1.76,1.8]){
    let front=0;
    for(let i=0;i<node.extras.bodyCount*3;i+=3){
      if(Math.abs(pos[i+1]+delta[i+1]-h)<.017&&Math.abs(pos[i]+delta[i])<.055)
        front=Math.max(front,pos[i+2]+delta[i+2]);
    }
    assert.ok(front>.18,'前胸余量 '+h);
  }
  assert.ok(width(.34)>.25);
  assert.ok(Math.abs(width(1.49)-width(1.65))<.025);
  assert.ok(Math.abs(width(1.49)-width(1.22))<.025);
  // Locate both banks by grain coordinates, independent of panel resolution.
  const uv=array(primitive.attributes.TEXCOORD_0,Float32Array,2);
  const middle=new Map();
  for(let i=0;i<node.extras.bodyCount;i++){
    if(uv[2*i]!==0)continue;
    const row=uv[2*i+1];
    if(!middle.has(row))middle.set(row,[]);
    middle.get(row).push(pos[3*i]);
  }
  const banks=[...middle.values()];
  const closure=banks.findIndex(row=>row.length===1);
  assert.ok(closure>=3);
  for(const row of banks.slice(0,closure))assert.ok(Math.min(...row)<-.001&&Math.max(...row)>.001);
  assert.ok(banks.slice(closure).every(row=>row.length===1));
});

test('套装与拆件可独立解算，腰带定位，带动三层下摆并复位',async()=>{
  const {GLTFLoader}=await import('../public/vendor/three/addons/loaders/GLTFLoader.js');
  const {ukrainianCloth}=await import('../public/library/ukrainian-cloth.js');
  for(const key of ['ensemble','undershirt_001','overskirt_001','apron_001','sash_001']){
    const bytes=readFileSync('public/assets/models/ukrainian_'+key+'.glb');
    const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
    const solver=ukrainianCloth(scene);
    if(key==='sash_001'){assert.equal(solver,null);continue}
    const layers=['UkrShirt','UkrOverskirtWoven','UkrApron'].map(name=>scene.getObjectByName(name)).filter(n=>n.isMesh);
    const initial=layers.map(m=>m.geometry.attributes.position.array.slice());
    for(let frame=0;frame<14;frame++)solver.advance(1/60,.04);
    for(const [i,mesh] of layers.entries()){
      const x=mesh.geometry.attributes.position.array;
      assert.ok(x.every(Number.isFinite));
      assert.ok(x.some((v,k)=>initial[i][k+1]<.6&&k%3===0&&Math.abs(v-initial[i][k])>.005));
      assert.equal(x[0],initial[i][0]);
    }
    solver.reset();
    if(key==='ensemble'){
      const shirt=layers[0];
      solver.advance(1/60);
      scene.getObjectByName('HandL').position.z+=.035;
      solver.advance(1/60);
      assert.ok(shirt.geometry.attributes.position.array.slice(shirt.userData.bodyCount*3)
        .some((x,i)=>Math.abs(x-initial[0][shirt.userData.bodyCount*3+i])>.00001));
      layers[1].visible=false;
      solver.advance(1/60);
      assert.equal(shirt.morphTargetInfluences[0],1);
      assert.equal(scene.getObjectByName('UkrNeckBow').morphTargetInfluences[0],1);
      layers[1].visible=true;
      solver.advance(1/60);
      assert.equal(shirt.morphTargetInfluences[0],0);
      assert.equal(scene.getObjectByName('UkrNeckBow').morphTargetInfluences[0],0);
      solver.reset();
    }
    layers.forEach((mesh,i)=>assert.deepEqual(mesh.geometry.attributes.position.array,initial[i]));
  }
});

test('长衬衫使用现行素体肩颈和一体手掌，保留两种状态的袖口锚点',()=>{
  const profile=parseGLB('public/experience/profile-granddaughter.glb');
  for(const name of ['Neck','Mitten','Mitten2','PreviewThigh','PreviewThigh2'])assert.deepEqual(points(ensemble,name),points(profile,name));
  for(const name of ['Head','HeadRig'])assert.deepEqual(ensemble.json.nodes.find(n=>n.name===name).translation,
    profile.json.nodes.find(n=>n.name===name).translation);
  assert.ok(!ensemble.json.nodes.some(n=>/^Thumb/.test(n.name)&&n.mesh!==undefined));
  const n=ensemble.json.nodes.find(n=>n.name==='UkrShirt');
  const {bodyCount,sleeveColumns,sleeveRows}=n.extras;
  const pos=points(ensemble,'UkrShirt');
  const primitive=ensemble.json.meshes[n.mesh].primitives[0];
  const target=ensemble.json.accessors[primitive.targets[0].POSITION];
  const delta=new Float32Array(ensemble.bin.buffer,ensemble.bin.byteOffset+ensemble.json.bufferViews[target.bufferView].byteOffset,pos.length);
  assert.ok(sleeveRows>20&&sleeveColumns>20);
  assert.ok(delta.slice(3*bodyCount).some(d=>Math.abs(d)>.0001));
  const tex=ensemble.json.accessors[primitive.attributes.TEXCOORD_0];
  const uv=new Float32Array(ensemble.bin.buffer,ensemble.bin.byteOffset+ensemble.json.bufferViews[tex.bufferView].byteOffset+(tex.byteOffset||0),tex.count*2);
  const wrists=[0,0];
  for(let i=bodyCount*3;i<pos.length;i+=3){
    // Loose folds can cross the cuff height. Identify the sewn edge by its material row.
    if(uv[2*i/3+1]!==0)continue;
    assert.ok(Math.abs(pos[i+1]-1.247)<.00001);
    assert.ok(Math.hypot(...delta.slice(i,i+3))<1e-5);
    wrists[Number(pos[i]>0)]++;
  }
  assert.deepEqual(wrists,[sleeveColumns,sleeveColumns]);
});

test('直袖按裁片宽度放量，三角片接缝闭合，袖口收至同一围度',async()=>{
  const {drapeLinen}=await import('../tools/ukrainian-linen.mjs');
  const measures=[52,68].map(sleeveWidth=>{
    const {vertices,indices,sleeveColumns,cut}=drapeLinen({sleeveWidth});
    assert.equal(cut.unit,"model");
    assert.ok(cut.gussetLeg>0&&cut.gussetLeg<cut.sleeveLength/4);
    const edges=new Map();
    for(let k=0;k<indices.length;k+=3)for(let j=0;j<3;j++){
      const a=indices[k+j],b=indices[k+(j+1)%3];
      const key=Math.min(a,b)*vertices.length+Math.max(a,b);
      edges.set(key,(edges.get(key)||0)+(a<b?1:-1));
    }
    for(const [key,balance] of edges){
      if(!balance)continue;
      const pair=[vertices[Math.floor(key/vertices.length)],vertices[key%vertices.length]];
      if(pair.some(v=>v.sign))assert.ok(pair.every(v=>v.v===1),'只有袖口可以有自由边');
    }
    function circumference(v){
      const ring=vertices.filter(p=>p.sign===1&&p.v===v);
      assert.equal(ring.length,sleeveColumns);
      return ring.reduce((sum,p,i)=>sum+p.pos.distanceTo(ring[(i+1)%ring.length].pos),0);
    }
    return {mid:circumference(.5),wrist:circumference(1)};
  });
  assert.ok(measures[1].mid>1.2*measures[0].mid);
  assert.ok(Math.abs(measures[1].wrist-measures[0].wrist)<1e-6);
});

test('套装有肩带驱动的手臂，两袖抬起、放下可以独立过渡',async()=>{
  const {GLTFLoader}=await import('../public/vendor/three/addons/loaders/GLTFLoader.js');
  const {ukrainianCloth}=await import('../public/library/ukrainian-cloth.js');
  const {poseBlouseArm}=await import('../public/library/shoulder-motion.js');
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync('public/assets/models/ukrainian_ensemble.glb')).buffer,'');
  const cloth=ukrainianCloth(scene),shirt=scene.getObjectByName('UkrShirt');
  for(const side of ['L','R']){
    const arm=scene.getObjectByName('PreviewArm'+side);
    const bone=arm.skeleton.bones.findIndex(b=>b.name==='ShoulderGirdle'+side);
    assert.ok(arm.geometry.attributes.skinIndex.array.includes(bone));
    const pose=angle=>{
      poseBlouseArm(scene,side,angle);
      cloth.advance(1/60,0,true);
      return shirt.morphTargetInfluences[shirt.morphTargetDictionary['Lift'+side]];
    };
    const mid=pose(29);
    assert.ok(mid>0&&mid<1);
    assert.equal(pose(58),1);
    assert.equal(shirt.morphTargetInfluences[shirt.morphTargetDictionary[side==='L'?'LiftR':'LiftL']],0);
    assert.equal(pose(0),0);
  }
});
