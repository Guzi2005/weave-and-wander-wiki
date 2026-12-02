import {umbrellaGeometry,normaliseUmbrella} from './umbrella-model.js';
import {Color} from '../vendor/three/build/three.module.js';

export function umbrellaGLB(input={},opening=1){
 const p=normaliseUmbrella(input),base=umbrellaGeometry(p,1),steps=20;
 const doc={asset:{version:'2.0',generator:'W&W articulated umbrella'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:'YiYellowUmbrella',mesh:0}],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}],animations:[]};
 const chunks=[];let length=0;
 function accessor(array,type,componentType,bounds=false){
   const bytes=new Uint8Array(array.buffer,array.byteOffset,array.byteLength),offset=length;chunks.push(bytes);length+=bytes.length;
   const padding=(4-length%4)%4;if(padding){chunks.push(new Uint8Array(padding));length+=padding;}
   const size=type==='VEC3'?3:1,entry={bufferView:doc.bufferViews.length,componentType,count:array.length/size,type};
   if(bounds){entry.min=Array(size).fill(Infinity);entry.max=Array(size).fill(-Infinity);for(let i=0;i<array.length;i++){const j=i%size;entry.min[j]=Math.min(entry.min[j],array[i]);entry.max[j]=Math.max(entry.max[j],array[i]);}}
   doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length});return doc.accessors.push(entry)-1;
 }
 const pos=accessor(base.positions,'VEC3',5126,true),targets=[];
 for(let step=0;step<=steps;step++){
   const values=umbrellaGeometry(p,step/steps).positions;
   for(let i=0;i<values.length;i++)values[i]-=base.positions[i];
   targets.push({POSITION:accessor(values,'VEC3',5126,true)});
 }
 const colors=[p.cloth,new Color(p.cloth).multiplyScalar(.97),p.bamboo,p.wood];
 doc.materials=colors.map((value,i)=>{const c=new Color(value);return {name:['油布','油布分片','竹骨','木撑骨'][i],doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[c.r,c.g,c.b,1],metallicFactor:0,roughnessFactor:.8}};});
 const weights=Array.from({length:21},(_,i)=>Math.max(0,1-Math.abs(Math.max(0,Math.min(1,opening))*20-i)));
 doc.meshes.push({weights,extras:{targetNames:Array.from({length:21},(_,i)=>`opening_${String(i).padStart(2,'0')}`)},primitives:base.groups.map(group=>({attributes:{POSITION:pos},indices:accessor(base.indices.slice(group.start,group.start+group.count),'SCALAR',5125),material:group.materialIndex,targets}))});
 const times=Float32Array.from({length:41},(_,i)=>i/10),values=new Float32Array(41*21);
 for(let frame=0;frame<=40;frame++)values[frame*21+(frame<=20?frame:40-frame)]=1;
 doc.animations.push({name:'Umbrella_Open_Close',samplers:[{input:accessor(times,'SCALAR',5126,true),output:accessor(values,'SCALAR',5126),interpolation:'LINEAR'}],channels:[{sampler:0,target:{node:0,path:'weights'}}]});
 doc.buffers[0].byteLength=length;
 const raw=new TextEncoder().encode(JSON.stringify(doc)),jsonLength=Math.ceil(raw.length/4)*4,output=new ArrayBuffer(28+jsonLength+length),view=new DataView(output),bytes=new Uint8Array(output);
 view.setUint32(0,0x46546c67,true);view.setUint32(4,2,true);view.setUint32(8,output.byteLength,true);view.setUint32(12,jsonLength,true);view.setUint32(16,0x4e4f534a,true);bytes.fill(32,20,20+jsonLength);bytes.set(raw,20);view.setUint32(20+jsonLength,length,true);view.setUint32(24+jsonLength,0x004e4942,true);
 let offset=28+jsonLength;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}return output;
}
