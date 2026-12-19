// Run after export-profile-granddaughter.gd. Refine the torso, neck and hands while preserving the skeleton.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {CatmullRomCurve3,Vector3,MathUtils} from '../public/vendor/three/build/three.module.js';
const path=new URL('../public/experience/profile-granddaughter.glb',import.meta.url);
const input=readFileSync(path),end=20+input.readUInt32LE(12);
const doc=JSON.parse(input.subarray(20,end)),bin=input.subarray(end+8);
const neck=doc.nodes.find(n=>n.name==='Neck');
const prim=doc.meshes[neck.mesh].primitives[0];
const joints=doc.skins[neck.skin].joints.map(i=>doc.nodes[i].name);
const hips=joints.indexOf('Hips'),spine=joints.indexOf('Spine');
assert.ok(hips>=0&&spine>=0);
// Sections are [half width, height, half depth]. Keep the collar anchor fixed.
const line=new CatmullRomCurve3([
 [.179,1.42,.124],[.19,1.52,.132],[.191,1.64,.139],[.19,1.70,.136],
 [.19,1.756,.134],[.183,1.804,.13],[.162,1.85,.117],[.134,1.892,.102],
 [.106,1.934,.088],[.093,1.963,.084],[.087,1.989,.082],
 [.085,2.014,.083],[.094,2.1,.087]
].map(p=>new Vector3(...p)));
const data={POSITION:[],NORMAL:[],TANGENT:[],JOINTS_0:[],WEIGHTS_0:[],indices:[]};
const N=64,M=65;
for(let i=0;i<=M;i++){
 const {x,y,z}=line.getPoint(i/M),t=line.getTangent(i/M);
 const w=.352*(1-MathUtils.smoothstep(y,1.5,1.68));
 for(let j=0;j<N;j++){
   const a=j*2*Math.PI/N,s=Math.sin(a),c=Math.cos(a);
   const tangent=new Vector3(x*c,0,-z*s).normalize();
   const normal=tangent.clone().cross(new Vector3(t.x*s,t.y,t.z*c)).normalize();
   data.POSITION.push(x*s,y,z*c);data.NORMAL.push(...normal.toArray());data.TANGENT.push(...tangent.toArray(),1);
   data.JOINTS_0.push(hips,spine,0,0);data.WEIGHTS_0.push(w,1-w,0,0);
   const k=i*N+j,l=i*N+(j+1)%N;
   if(i<M)data.indices.push(k,l,k+N,l,l+N,k+N);
 }
}
for(let j=1;j<N-1;j++)data.indices.push(0,j+1,j,M*N,M*N+j,M*N+j+1);
const replacements=new Map();
function replaceAttribute(id,key,data){
 const a=doc.accessors[id],width={VEC3:3,VEC4:4,SCALAR:1}[a.type];
 if(key==='indices'&&a.componentType===5121&&data.POSITION.length/3>255)a.componentType=5123;
 const Type={5126:Float32Array,5121:Uint8Array,5123:Uint16Array,5125:Uint32Array}[a.componentType];
 assert.ok(data[key]&&Type&&width&&!a.byteOffset);
 assert.equal(doc.accessors.filter(b=>b.bufferView===a.bufferView).length,1);
 const values=new Type(data[key]);
 a.count=values.length/width;
 a.min=Array(width).fill(Infinity);a.max=Array(width).fill(-Infinity);
 values.forEach((v,i)=>{const j=i%width;a.min[j]=Math.min(a.min[j],v);a.max[j]=Math.max(a.max[j],v)});
 replacements.set(a.bufferView,Buffer.from(values.buffer));
}
for(const [key,id] of Object.entries({...prim.attributes,indices:prim.indices}))replaceAttribute(id,key,data);

// Build both branches of each hand from one wrist. A shared chord across
// the palm becomes the web, with no intersecting shell inside the hand.
function surfaceBuilder(side){
 const surface={POSITION:[],NORMAL:[],TANGENT:[],JOINTS_0:[],WEIGHTS_0:[],indices:[]};
 const points=[],normals=[];
 function vertex(x,y,z,weights){
   const id=points.length;
   points.push(new Vector3(side*x,y,z));
   normals.push(new Vector3());
   surface.POSITION.push(side*x,y,z);
   for(let i=0;i<4;i++){
     surface.JOINTS_0.push(weights[i]?.[0]??0);
     surface.WEIGHTS_0.push(weights[i]?.[1]??0);
   }
   return id;
 }
 function face(a,b,c){
   if(side<0)[b,c]=[c,b];
   if(a===b||b===c||c===a)return;
   surface.indices.push(a,b,c);
   const n=points[b].clone().sub(points[a]).cross(points[c].clone().sub(points[a]));
   for(const i of [a,b,c])normals[i].add(n);
 }
 function join(top,bottom,closed=true){
   for(let i=0;i<top.length-(closed?0:1);i++){
     const j=(i+1)%top.length;
     face(top[i],bottom[i],top[j]);
     face(top[j],bottom[i],bottom[j]);
   }
 }
 function save(name){
   normals.forEach((n,i)=>{
     if(points[i].x===0)n.x=0; // mirror seam of the pelvis
     n.normalize();
     const axis=Math.abs(n.y)<.98?new Vector3(0,1,0):new Vector3(0,0,1);
     surface.NORMAL.push(...n.toArray());
     surface.TANGENT.push(...axis.cross(n).normalize().toArray(),1);
   });
   const node=doc.nodes.find(n=>n.name===name+(side<0?'':'2'));
   const p=doc.meshes[node.mesh].primitives[0];
   // Godot deduplicates the original limbs. Reflection changes both the
   // normals and winding, so the two sides need independent buffer views.
   for(const [key,id] of Object.entries({...p.attributes,indices:p.indices})){
     const ref=key==='indices'?p:p.attributes;
     // A calf can still reference the same joints or triangles as this thigh.
     const shared=doc.meshes.some(mesh=>mesh.primitives.some(other=>other!==p&&
       (other.indices===id||Object.values(other.attributes).includes(id))));
     if(shared||replacements.has(doc.accessors[id].bufferView)){
       const src=doc.accessors[id];
       const bufferView=doc.bufferViews.push({...doc.bufferViews[src.bufferView]})-1;
       ref[key]=doc.accessors.push({...src,bufferView})-1;
     }
     replaceAttribute(ref[key],key,surface);
   }
 }
 return {vertex,face,join,save};
}
const range=(length,fn)=>Array.from({length},(_,i)=>fn(i));
for(const side of [-1,1]){
 const joint=name=>joints.indexOf(name+(side<0?'L':'R'));
 const {vertex,face,join,save}=surfaceBuilder(side);
 const point=(x,y,z)=>vertex(x,y,z,[[joint('Hand'),1]]);
 function ellipse([y,x,z,r,d],count,start){
   return range(count,i=>{
     const a=start+2*Math.PI*i/count;
     return point(x+r*Math.sin(a),y,z+d*Math.cos(a));
   });
 }
 let palm;
 for(const section of [
   [1.270,.310,.029,.060,.060],[1.228,.315,.031,.064,.064],
   [1.207,.316,.033,.069,.065],[1.185,.315,.036,.076,.065],
   [1.167,.314,.038,.080,.063],[1.151,.313,.039,.082,.060]
 ]){
   const ring=ellipse(section,48,-Math.PI/6);
   if(palm)join(palm,ring);
   else for(let i=1;i<47;i++)face(ring[0],ring[i],ring[i+1]);
   palm=ring;
 }
 const web=range(7,i=>{
   const u=(i+1)/8;
   return point(.272,1.151+.012*Math.sin(Math.PI*u),.039+.060*Math.cos(Math.PI/6)*(1-2*u));
 });
 function branch(ring,start,sections,tip){
   for(const section of sections){
     const next=ellipse(section,ring.length,start);
     join(ring,next);
     ring=next;
   }
   const end=point(...tip);
   ring.forEach((v,i)=>face(v,end,ring[(i+1)%ring.length]));
 }
 branch([...palm.slice(0,33),...web.slice().reverse()],-Math.PI*.30,[
   [1.139,.336,.036,.059,.057],[1.121,.335,.035,.059,.054],
   [1.100,.337,.034,.054,.050],[1.080,.338,.033,.047,.044],
   [1.063,.339,.032,.036,.034],[1.052,.340,.031,.022,.021],
   [1.047,.340,.031,.010,.010]
 ],[.340,1.046,.031]);
 branch([...palm.slice(32),palm[0],...web],Math.PI*2/3,[
   [1.140,.248,.051,.019,.035],[1.128,.246,.055,.019,.026],
   [1.114,.245,.057,.019,.022],[1.103,.244,.058,.017,.018],
   [1.096,.244,.058,.012,.013],[1.092,.244,.058,.006,.007]
 ],[.244,1.091,.058]);
 save('Mitten');

 // Each half of the waist starts at the sagittal plane. As the ellipse
 // shifts outwards the exposed arc grows to a full thigh circumference.
 const leg=surfaceBuilder(side);
 let previous;
 for(const [y,x,outer,z,depth] of [
   [1.44,0,.171,.006,.110],[1.36,0,.175,.010,.118],
   [1.32,.013,.182,.013,.122],[1.28,.036,.195,.017,.128],
   [1.24,.062,.212,.022,.134],[1.20,.085,.227,.027,.138],
   [1.16,.104,.239,.032,.139],[1.12,.120,.246,.036,.136],
   [1.10,.125,.250,.038,.133],[1.08,.130,.253,.040,.130],
   [1.04,.137,.255,.043,.125],[.98,.144,.255,.045,.118],
   [.90,.150,.251,.045,.108],[.80,.150,.239,.045,.094],
   [.70,.150,.225,.045,.079],[.60,.150,.230,.045,.084]
 ]){
   const r=outer-x,angle=Math.asin(Math.min(1,x/r));
   const shin=y<=.60 ? .64 : y<=.70 ? .19 : 0;
   const pelvis=MathUtils.smoothstep(y,.98,1.30);
   const spineWeight=pelvis*MathUtils.smoothstep(y,1.14,1.52);
   const ring=[];
   for(let i=0;i<=48;i++){
     const a=-angle+(Math.PI+2*angle)*i/48;
     const mid=(i===0||i===48)&&x<=r;
     const lateral=mid?0:x+r*Math.sin(a);
     const center=MathUtils.smoothstep(y,1.02,1.10)*(1-MathUtils.smoothstep(lateral,0,.095));
     const hip=pelvis+(1-pelvis)*center;
     ring.push(i===48&&x>=r?ring[0]:leg.vertex(lateral,y,z+depth*Math.cos(a),
       [[hips,hip-spineWeight],[joint('Thigh'),1-hip-shin],[joint('Shin'),shin],[spine,spineWeight]]));
   }
   if(previous)leg.join(previous,ring,false);
   previous=ring;
 }
 leg.save('PreviewThigh');
}
// Keep the inverse binds intact so that the whole skinned head follows the joint.
// Replace the constant translation in each clip too (some use the same accessor).
const head=doc.nodes.findIndex(n=>n.name==='Head');
const height=Math.fround(.464);
doc.nodes[head].translation[1]=height;
doc.nodes.find(n=>n.name==='HeadRig').translation[1]=2.004;
const tracks=new Set();
for(const clip of doc.animations){
 for(const {target,sampler} of clip.channels){
   if(target.node===head&&target.path==='translation')tracks.add(clip.samplers[sampler].output);
 }
}
for(const id of tracks){
 const a=doc.accessors[id],view=doc.bufferViews[a.bufferView];
 assert.equal(a.componentType,5126);
 assert.equal(a.type,'VEC3');
 assert.equal(a.min[1],a.max[1]);
 const bytes=Buffer.from(bin.subarray(view.byteOffset,view.byteOffset+view.byteLength));
 for(let i=0;i<a.count;i++)bytes.writeFloatLE(height,(a.byteOffset||0)+i*(view.byteStride||12)+4);
 a.min[1]=a.max[1]=height;
 replacements.set(a.bufferView,bytes);
}
// Append auxiliary shoulder joints without renumbering the animation targets.
// Their bind positions coincide with the humeral heads. At runtime they
// follow clavicular translation without inheriting humeral rotation.
const skin=doc.skins[neck.skin],bind=doc.accessors[skin.inverseBindMatrices];
const view=doc.bufferViews[bind.bufferView];
assert.equal(bind.type,'MAT4');
assert.equal(bind.count,skin.joints.length);
assert.equal(view.byteLength,64*bind.count);
const matrices=bin.subarray(view.byteOffset||0,(view.byteOffset||0)+view.byteLength);
const blocks=[matrices];
for(const side of ['L','R']){
 const name='ShoulderGirdle'+side;
 if(skin.joints.some(id=>doc.nodes[id].name===name))continue;
 const index=joints.indexOf('UpperArm'+side);
 assert.ok(index>=0);
 const source=doc.nodes[skin.joints[index]];
 const id=doc.nodes.push({name,translation:[...source.translation]})-1;
 doc.nodes[skin.joints[spine]].children.push(id);
 skin.joints.push(id);
 blocks.push(matrices.subarray(64*index,64*(index+1)));
}
bind.count=skin.joints.length;
replacements.set(bind.bufferView,Buffer.concat(blocks));
const chunks=[];
let size=0;
for(const [id,view] of doc.bufferViews.entries()){
 const start=view.byteOffset||0;
 const bytes=replacements.get(id)||bin.subarray(start,start+view.byteLength);
 const pad=Buffer.alloc((4-bytes.length%4)%4);
 view.byteOffset=size;view.byteLength=bytes.length;
 chunks.push(bytes,pad);size+=bytes.length+pad.length;
}
doc.buffers[0].byteLength=size;
const raw=Buffer.from(JSON.stringify(doc)),json=Buffer.alloc(Math.ceil(raw.length/4)*4,32);
raw.copy(json);
const header=Buffer.from(input.subarray(0,20)),body=Buffer.from(input.subarray(end,end+8));
header.writeUInt32LE(28+json.length+size,8);header.writeUInt32LE(json.length,12);body.writeUInt32LE(size);
writeFileSync(path,Buffer.concat([header,json,body,...chunks]));
