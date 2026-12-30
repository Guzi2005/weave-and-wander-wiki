// Build the downloadable prop from the very buffers used by the avatar preview.
// Godot's export_preview_bench.gd has already converted the triangle winding.
import {readFileSync,writeFileSync} from 'node:fs';
import sharp from 'sharp';
import assert from 'node:assert/strict';

const path=name=>new URL('../public/assets/'+name,import.meta.url);
const {source,seatHeight,vertexCount,indexCount}=JSON.parse(readFileSync(path('bench/bench.json')));
const bytes=readFileSync(path('bench/bench.bin'));
const stride=vertexCount*12;
assert.equal(bytes.length,stride*3+indexCount*4);
const rows=new Map(),attributes=[[],[],[]],indices=[];
for(let i=0;i<indexCount;i++){
  const offset=bytes.readUInt32LE(stride*3+i*4)*12;
  assert.ok(offset<stride);
  // Weld only exact matches, preserving colour boundaries and hard normals.
  const vectors=attributes.map((_,a)=>bytes.subarray(offset+a*stride,offset+a*stride+12));
  const key=Buffer.concat(vectors).toString('hex');
  if(!rows.has(key)){
    rows.set(key,rows.size);
    vectors.forEach((v,a)=>attributes[a].push(v));
  }
  indices.push(rows.get(key));
}
const count=rows.size;
const arrays=attributes.map(list=>Buffer.concat(list));
const min=[Infinity,Infinity,Infinity],max=min.map(()=>-Infinity);
for(let i=0;i<count*3;i++){
  const v=arrays[0].readFloatLE(i*4);
  min[i%3]=Math.min(min[i%3],v);
  max[i%3]=Math.max(max[i%3],v);
}
// The preview buffers store Godot's sRGB pigment parameters but omit its
// procedural upholstery shader. Bake the three cloth panels into one atlas.
// Dimensions, ink and YXZ poses match components/rest_bench.gd.
const panels=[
  {color:'d4d0bf',ink:'52636e',w:3.68,h:1.01,x:0,y:.625,z:0,rx:0,rz:0,u:16,v:16,width:4048,height:480},
  {color:'8ea6b1',ink:'425e69',w:.64,h:.55,x:-1.48,y:1.03,z:-.28,rx:78,rz:-9,u:16,v:528,width:704,height:480,floral:true},
  {color:'e4dcc7',ink:'b6a68c',w:.64,h:.55,x:-.83,y:1.03,z:-.28,rx:78,rz:12,u:752,v:528,width:704,height:480},
];
const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
const rgb=hex=>[...Buffer.from(hex,'hex')].map(v=>linear(v/255));
const uv=Buffer.alloc(count*8);
for(let i=0;i<count;i++){
  const vector=buffer=>[0,4,8].map(k=>buffer.readFloatLE(i*12+k));
  const color=vector(arrays[2]);
  const panel=panels.find(p=>p.color===Buffer.from(color.map(v=>Math.round(v*255))).toString('hex'));
  color.forEach((v,k)=>arrays[2].writeFloatLE(panel?1:linear(v),i*12+k*4));
  let u=.75,v=.75;
  if(panel){
    const [x,y,z]=vector(arrays[0]),p=panel;
    const rx=p.rx*Math.PI/180,rz=p.rz*Math.PI/180;
    const dy=(y-p.y)*Math.cos(rx)+(z-p.z)*Math.sin(rx);
    const localX=(x-p.x)*Math.cos(rz)+dy*Math.sin(rz);
    const localZ=(z-p.z)*Math.cos(rx)-(y-p.y)*Math.sin(rx);
    u=(p.u+p.width*(localX/p.w+.5))/4096;
    v=(p.v+p.height*(localZ/p.h+.5))/1024;
  }
  uv.writeFloatLE(u,i*8);
  uv.writeFloatLE(v,i*8+4);
}
// shaders/upholstery.gdshader uses a seven-repeat stripe with two pinstripes
// per unit, or a four-repeat leafy sprig on the blue cushion.
const fract=v=>v-Math.floor(v);
function fade(a,b,x){
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return 1-t*t*(3-2*t);
}
function motif(x,y,floral){
  if(!floral){
    const stripe=(offset,width)=>fade(width-.006,width+.006,Math.abs(fract(x*7+offset)-.5));
    return Math.max(.75*stripe(0,.075),stripe(.18,.014),stripe(-.18,.014));
  }
  x=fract(x*4)-.5;
  y=fract(y*4)-.5;
  function leaf(cx,cy,a){
    const c=Math.cos(a),s=Math.sin(a);
    return fade(.88,1.03,Math.hypot(((x-cx)*c+(y-cy)*s)/.095,((y-cy)*c-(x-cx)*s)/.20));
  }
  const stem=Math.abs(y)<=.36?fade(.008,.022,Math.abs(x-.035*Math.sin(y*8))):0;
  return Math.max(stem,leaf(-.085,.13,-.65),leaf(.09,-.08,.65),.75*leaf(0,.30,0));
}
const pixels=Buffer.alloc(4096*1024*3,255);
for(const p of panels){
  const pigment=rgb(p.color),ink=rgb(p.ink);
  for(let j=-10;j<p.height+10;j++)for(let i=-10;i<p.width+10;i++){
    const amount=.66*motif((i+.5)*p.w/p.width,(j+.5)*p.h/p.height,p.floral);
    const index=((p.v+j)*4096+p.u+i)*3;
    for(let k=0;k<3;k++){
      const c=pigment[k]*(1-amount)+ink[k]*amount;
      pixels[index+k]=Math.round(255*(1.055*c**(1/2.4)-.055));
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
  nodes:[{name:'Rest Bench',mesh:0,extras:{source,seatHeight}}],
  meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2,TEXCOORD_0:4},indices:3,material:0}]}],
  textures:[{source:0}],images:[{bufferView:5,mimeType:'image/png'}],
  materials:[{doubleSided:true,pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:.85}}],
  buffers:[{byteLength:byteOffset}],bufferViews,
  accessors:[...[0,1,2].map(bufferView=>({bufferView,componentType:5126,count,type:'VEC3',
    ...(bufferView===0?{min,max}:{})})),
    {bufferView:3,componentType:small?5123:5125,count:indexCount,type:'SCALAR'},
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
console.log({count,indexCount,min,max});
