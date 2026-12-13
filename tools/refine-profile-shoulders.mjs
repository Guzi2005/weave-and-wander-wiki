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

// Preserve the exported palm and thumb ring order, indices and animated weights.
// The first two sections nest inside the bare forearm. Round off the fingertips
// above the old end point so widening the palm does not lengthen the arm.
const palm=[
 [.310,1.270,.029,.061,.061],[.315,1.228,.031,.064,.064],
 [.317,1.190,.033,.070,.068],[.318,1.147,.035,.075,.071],
 [.317,1.107,.036,.071,.067],[.314,1.078,.036,.060,.056],
 [.311,1.059,.035,.042,.041],[.309,1.049,.034,.022,.022],
 [.308,1.046,.034,.001,.001]
];
// Sink the thumb base into the palm and curl its pad back toward the fingers.
const thumb=[
 [.299,1.212,.048,.030,.032],[.281,1.196,.066,.035,.034],
 [.268,1.180,.078,.032,.031],[.259,1.164,.087,.028,.028],
 [.256,1.151,.091,.024,.024],[.257,1.141,.091,.017,.017],
 [.260,1.135,.089,.001,.001]
];
for(const side of [-1,1]){
 const hand=doc.nodes.find(n=>n.name===(side<0?'Mitten':'Mitten2'));
 const attrs=doc.meshes[hand.mesh].primitives[0].attributes;
 const surface={POSITION:[],NORMAL:[],TANGENT:[]};
 for(const [rings,segments] of [[palm,24],[thumb,16]]){
   const point=(i,a)=>{
     const [x,y,z,rx,rz=rx]=rings[i];
     return new Vector3(side*x+rx*Math.sin(a),y,z+rz*Math.cos(a));
   };
   for(let i=0;i<rings.length;i++)for(let j=0;j<=segments;j++){
     const a=2*Math.PI*j/segments;
     const tangent=point(i,a+.001).sub(point(i,a-.001)).normalize();
     const up=point(Math.max(0,i-1),a).sub(point(Math.min(i+1,rings.length-1),a));
     const normal=tangent.clone().cross(up).normalize();
     surface.POSITION.push(...point(i,a).toArray());
     surface.NORMAL.push(...normal.toArray());
     surface.TANGENT.push(...tangent.toArray(),1);
   }
 }
 assert.equal(surface.POSITION.length,3*doc.accessors[attrs.JOINTS_0].count);
 for(const key of Object.keys(surface))replaceAttribute(attrs[key],key,surface);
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
