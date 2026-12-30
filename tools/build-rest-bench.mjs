// Build the downloadable prop from the very buffers used by the avatar preview.
// Godot's export_preview_bench.gd has already converted the triangle winding.
import {readFileSync,writeFileSync} from 'node:fs';
import sharp from 'sharp';
import {makePillow,starCloth} from './rest-bench-pillows.mjs';
import assert from 'node:assert/strict';

const path=name=>new URL('../public/assets/'+name,import.meta.url);
const {source,seatHeight,vertexCount,indexCount}=JSON.parse(readFileSync(path('bench/bench.json')));
const bytes=readFileSync(path('bench/bench.bin'));
const stride=vertexCount*12;
assert.equal(bytes.length,stride*3+indexCount*4);
const rows=new Map(),attributes=[[],[],[]],indices=[];
// Replace the two rigid play-mode pillows and their original welts only.
const replaced=new Set(['8ea6b1','71868e','e4dcc7','c8bca9']);
for(let i=0;i<indexCount;i++){
  const offset=bytes.readUInt32LE(stride*3+i*4)*12;
  assert.ok(offset<stride);
  // Weld only exact matches, preserving colour boundaries and hard normals.
  const vectors=attributes.map((_,a)=>bytes.subarray(offset+a*stride,offset+a*stride+12));
  const pigment=Buffer.from([0,4,8].map(k=>Math.round(255*vectors[2].readFloatLE(k)))).toString('hex');
  if(replaced.has(pigment))continue;
  const key=Buffer.concat(vectors).toString('hex');
  if(!rows.has(key)){
    rows.set(key,rows.size);
    vectors.forEach((v,a)=>attributes[a].push(v));
  }
  indices.push(rows.get(key));
}
const benchIndexCount=indices.length;
let count=rows.size;
const arrays=attributes.map(list=>Buffer.concat(list));
const min=[Infinity,Infinity,Infinity],max=min.map(()=>-Infinity);
for(let i=0;i<count*3;i++){
  const v=arrays[0].readFloatLE(i*4);
  min[i%3]=Math.min(min[i%3],v);
  max[i%3]=Math.max(max[i%3],v);
}
// The preview buffers store Godot's sRGB pigment parameters but omit its
// procedural upholstery shader. Bake the three cloth panels into one atlas.
// Retain the original striped seat and reserve two panels for the pillows.
const panels=[
  {color:'d4d0bf',ink:'52636e',w:3.68,h:1.01,x:0,y:.625,z:0,rx:0,rz:0,u:16,v:16,width:4048,height:480},
  {blue:true,u:16,v:528,width:704,height:480},
  {color:'e4dcc7',ink:'b6a68c',w:.64,h:.55,u:752,v:528,width:704,height:480},
];
const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
const rgb=hex=>[...Buffer.from(hex,'hex')].map(v=>linear(v/255));
let uv=Buffer.alloc(count*8);
for(let i=0;i<count;i++){
  const vector=buffer=>[0,4,8].map(k=>buffer.readFloatLE(i*12+k));
  const color=vector(arrays[2]);
  const panel=panels[0].color===Buffer.from(color.map(v=>Math.round(v*255))).toString('hex')?panels[0]:null;
  color.forEach((v,k)=>arrays[2].writeFloatLE(panel?1:linear(v),i*12+k*4));
  let u=.75,v=.75;
  if(panel){
    const [x,,z]=vector(arrays[0]),p=panel;
    u=(p.u+p.width*(x/p.w+.5))/4096;
    v=(p.v+p.height*(z/p.h+.5))/1024;
  }
  uv.writeFloatLE(u,i*8);
  uv.writeFloatLE(v,i*8+4);
}
const floats=values=>Buffer.from(Float32Array.from(values).buffer);
for(const panel of panels.slice(1)){
  const pillow=makePillow(panel);
  [pillow.positions,pillow.normals,pillow.colors].forEach((data,i)=>{
    arrays[i]=Buffer.concat([arrays[i],floats(data)]);
  });
  uv=Buffer.concat([uv,floats(pillow.uv)]);
  for(const index of pillow.indices)indices.push(count+index);
  count+=pillow.positions.length/3;
}
// Seven main stripes per unit with twin pinstripes.
const fract=v=>v-Math.floor(v);
function fade(a,b,x){
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return 1-t*t*(3-2*t);
}
function stripes(x){
  const stripe=(offset,width)=>fade(width-.006,width+.006,Math.abs(fract(x*7+offset)-.5));
  return Math.max(.75*stripe(0,.075),stripe(.18,.014),stripe(-.18,.014));
}
const pixels=Buffer.alloc(4096*1024*3,255);
for(const p of panels){
  const pigment=p.color&&rgb(p.color),ink=p.ink&&rgb(p.ink);
  for(let j=-10;j<p.height+10;j++)for(let i=-10;i<p.width+10;i++){
    const x=(i+.5)/p.width,y=(j+.5)/p.height;
    const amount=p.blue?0:.66*stripes(x*p.w);
    const thread=p.blue?starCloth(x,y):0;
    const grain=p===panels[0]?1:1+.037*Math.sin(i*2.14)+.028*Math.cos(j*2.09)+.024*Math.sin(i*3.3+j*2.4);
    const index=((p.v+j)*4096+p.u+i)*3;
    for(let k=0;k<3;k++){
      const channel=p.blue?(thread>>(16-8*k))&255:255*(1.055*(pigment[k]*(1-amount)+ink[k]*amount)**(1/2.4)-.055);
      pixels[index+k]=Math.min(255,Math.round(channel*grain));
    }
  }
}
const atlas=await sharp(pixels,{raw:{width:4096,height:1024,channels:3}}).png().toBuffer();
const small=count<65535;
arrays.push(Buffer.from((small?Uint16Array:Uint32Array).from(indices).buffer));
arrays.push(uv,atlas);
let byteOffset=0;
const bufferViews=arrays.map(({length:byteLength},i)=>{
  const view={buffer:0,byteLength,byteOffset,target:i===5?undefined:i===3?34963:34962};
  byteOffset+=byteLength;
  return view;
});
const gltf={
  asset:{version:'2.0',generator:'Weave & Wander'},scene:0,scenes:[{nodes:[0]}],
  nodes:[{name:'Rest Bench',mesh:0,extras:{source,seatHeight,benchIndexCount,pillows:'Star and stripe'}}],
  meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2,TEXCOORD_0:4},indices:3,material:0}]}],
  textures:[{source:0}],images:[{bufferView:5,mimeType:'image/png'}],
  materials:[{doubleSided:true,pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:.85}}],
  buffers:[{byteLength:byteOffset}],bufferViews,
  accessors:[...[0,1,2].map(bufferView=>({bufferView,componentType:5126,count,type:'VEC3',
    ...(bufferView===0?{min,max}:{})})),
    {bufferView:3,componentType:small?5123:5125,count:indices.length,type:'SCALAR'},
    {bufferView:4,componentType:5126,count,type:'VEC2'}]
};
function chunk(type,data,pad=0){
  const buffer=Buffer.alloc(8+Math.ceil(data.length/4)*4,pad);
  buffer.writeUInt32LE(buffer.length-8);
  buffer.write(type,4);
  data.copy(buffer,8);
  return buffer;
}
const json=chunk('JSON',Buffer.from(JSON.stringify(gltf)),32);
const bin=chunk('BIN',Buffer.concat(arrays));
const header=Buffer.alloc(12);
header.write('glTF');
header.writeUInt32LE(2,4);
header.writeUInt32LE(header.length+json.length+bin.length,8);
writeFileSync(path('guide/props/rest-bench.glb'),Buffer.concat([header,json,bin]));
console.log({count,indexCount:indices.length,benchIndexCount,min,max});
