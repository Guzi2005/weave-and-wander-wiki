// LEM AD 7241/3. Distances in metres. Do not bake the museum photograph.
import {writeFile} from 'node:fs/promises';
import sharp from 'sharp';
import {garment} from './lem-glb.mjs';
import {drape} from './lem-drape.mjs';
import {bands,sampler} from '../public/library/lem-7241-pattern.js';

const {sin,cos,abs,floor,PI,hypot}=Math,turn=2*PI;
const frac=x=>x-floor(x),rgb=s=>s.slice(1).match(/../g).map(n=>parseInt(n,16));
const {json,view,mesh,encode}=garment('7241/3');
const repeat=2.03/6,bandStep=708,period=131;
const clothHeight=.865,cellHeight=repeat*period/(2*bandStep);
json.asset.extras={museumId:1266188172,source:bands.umber.source,flatMeasuresCm:[87.5,33,101.5],
  estimatedBandPairs:6,estimatedStepCm:cellHeight*100,estimates:'Band count around back, seam, hem return, waist finish and fold depths inferred.'};
async function weave(){
 const w=3072,h=864,m=Buffer.alloc(w*h*3),n=Buffer.alloc(w*h*3),z=new Float32Array(w*h);
 const base=[[145,125,117],[83,67,65]];
 const definitions=[bands.umber,bands.indigo].map(b=>({
   read:sampler(b),thread:rgb(b.thread),width:b.width,
   strips:b.edges.map(([stop,a,c])=>[stop,[rgb(a),rgb(c)]])
 }));
 let state=72413;
 const noise=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)-.5;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const u=i/w,v=j/h,index=j*w+i;
   const x=2*u+.001*sin(turn*(3*v+u))+.00044*sin(turn*(15*v-5*u))+.00022*sin(turn*(60*v+4*u));
   const y=3*v+.006*sin(turn*(5*u+v))+.003*sin(turn*(18*u-3*v))+.004*sin(turn*(47*u+9*v));
   const col=floor(x+.5),kit=definitions[col&1];
   const d=(x-col)*bandStep;
   const warp=x*171,fill=y*32,top=(floor(warp)+floor(fill))&1;
   const pair=kit.strips.find(([edge])=>abs(d)<edge)?.[1]||base;
   const thread=abs(d)<kit.width/2?kit.read(y*period+noise()*.71,d+.21*sin(fill*PI)+noise()*.34):null;
   const fiber=sin(PI*frac(thread||!top?warp:fill));
   const color=thread?kit.thread:pair[top];
   const tone=(thread?.shine??(.74+.43*fiber))*(1+.34*noise()+.048*sin(turn*(107*u+v))+.03*sin(turn*(77*v+2*u)));
   for(let c=0;c<3;c++)m[index*3+c]=Math.min(255,color[c]*tone);
   z[index]=thread?.shine??(.22+.28*fiber+.048*noise());
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const a=j*w+i,dx=z[j*w+(i+w-1)%w]-z[j*w+(i+1)%w],dy=z[(j+1)%h*w+i]-z[(j+h-1)%h*w+i];
   const s=127/hypot(dx,dy,1);
   n.set([128+s*dx,128+s*dy,128+s],3*a);
 }
 for(const data of [m,n]){
   const bytes=await sharp(data,{raw:{width:w,height:h,channels:3}}).jpeg({quality:95,chromaSubsampling:'4:4:4'}).toBuffer();
   json.textures.push({source:json.images.push({bufferView:view(bytes),mimeType:'image/jpeg'})-1});
 }
}
await weave();
json.materials.push({name:'Cotton and fine wool | paired bands',doubleSided:true,
 pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:.94},normalTexture:{index:1,scale:.61}});
const N=1008,rx=.116,rz=.0935;
const profile=drape({columns:N,count:28,width:2.03,length:clothHeight,rx,rz,opening:.153,front:.28,low:[.187,.151]});
const centre=profile(1-.192/clothHeight)[N*7/12];
json.asset.extras.indigoYaw=-Math.atan2(centre.x,centre.z);
console.log('Blue band camera',json.asset.extras.indigoYaw*180/PI);
const rows=new Map();
function surface(name,m,at){
 const pos=[],uv=[],idx=[],light=[];
 for(let j=0;j<=m;j++)for(let i=0;i<=N;i++){
   const {p,v,shade}=at(i%N,j/m);
   if(!p.every(Number.isFinite)||hypot(p[0],p[2])>.38)throw Error('Outside skirt envelope at '+i+','+j);
   pos.push(...p);uv.push((i/N-.5)*6,v);light.push(shade,shade,shade);
   const k=j*(N+1)+i;
   if(i<N&&j<m)idx.push(k,k+N+1,k+1,k+1,k+N+1,k+N+2);
 }
 mesh(name,0,pos,idx,uv,light);
}
function cloth(i,t,offset=0){
 if(!rows.has(t))rows.set(t,profile(t));
 const ring=rows.get(t),p=ring[i].clone();
 const depth=ring[(i+N-10)%N].clone().lerp(ring[(i+10)%N],.5).sub(p);
 const shade=Math.max(.49,1-17*Math.max(0,(depth.x*p.x+depth.z*p.z)/hypot(p.x,p.z)));
 const r=1+offset/hypot(p.x,p.z);
 return {p:[p.x*r,p.y,p.z*r],v:t*clothHeight/(3*cellHeight),shade};
}
surface('Gathered panel | 203 cm developed hem',104,cloth);
surface('Inside hem return | estimate',6,(i,t)=>cloth(i,1-.019*t,-.0016*sin(t*PI/2)));
// Keep the pattern aligned through the compressed waist, terminate gathers
// beneath a narrow turn instead of carrying the waves into the upper edge.
surface('Pressed waist turn | estimate',10,(i,t)=>{
 const a=turn*(i/N-.5),pad=.0014*sin(PI*t);
 return {p:[(rx+pad)*sin(a),.875-.01*t,(rz+pad)*cos(a)],v:(t-1)*.01/(3*cellHeight),shade:.91+.09*sin(t*PI)};
});
const bytes=encode();
await writeFile('public/assets/models/lem_ad_7241_3.glb',bytes);
console.log('skirt',bytes.length,cellHeight);
