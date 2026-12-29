/** Rebuild the standalone, metre-scale museum model with node tools/build-lem-skirt.mjs.
 * No pixels from the LIMIS photographs are used as texture maps.
 */
import {writeFile} from 'node:fs/promises';
import sharp from 'sharp';
import {Vector3 as V,BufferGeometry,Float32BufferAttribute} from '../public/vendor/three/build/three.module.js';
const {sin,cos,PI,exp}=Math, tau=2*PI;
const length=.90, waist=.76, width=2.50, band=.023, cols=576;
const json={asset:{version:'2.0',generator:'W&W Wiki · LEM AD 1138'},scene:0,scenes:[{nodes:[]}],
 nodes:[],meshes:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}],materials:[],textures:[],images:[]};
const chunks=[];
function view(bytes){
 const byteOffset=json.buffers[0].byteLength;
 const pad=Buffer.alloc((4-bytes.length%4)%4);
 chunks.push(bytes,pad);
 json.buffers[0].byteLength+=bytes.length+pad.length;
 return json.bufferViews.push({buffer:0,byteOffset,byteLength:bytes.length})-1;
}
function attribute(array,size,bounds){
 const acc={bufferView:view(Buffer.from(array.buffer)),componentType:array instanceof Uint16Array?5123:array instanceof Uint32Array?5125:5126,
   type:['','SCALAR','VEC2','VEC3','VEC4'][size],count:array.length/size};
 json.bufferViews[acc.bufferView].target=size===1?34963:34962;
 if(bounds){
   acc.min=[Infinity,Infinity,Infinity];acc.max=acc.min.map(x=>-x);
   for(let i=0;i<array.length;i++){
     acc.min[i%3]=Math.min(acc.min[i%3],array[i]);acc.max[i%3]=Math.max(acc.max[i%3],array[i]);
   }
 }
 return json.accessors.push(acc)-1;
}
function mesh(name,material,positions,indices,uv=[],colors=[],normals=[]){
 const geo=new BufferGeometry();
 geo.setAttribute('position',new Float32BufferAttribute(positions,3));
 geo.setIndex(indices);
 if(!normals.length)geo.computeVertexNormals();
 const attributes={POSITION:attribute(geo.attributes.position.array,3,true),
   NORMAL:attribute(normals.length?new Float32Array(normals):geo.attributes.normal.array,3)};
 if(uv.length&&json.materials[material].normalTexture){
   geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
   geo.computeTangents();
   attributes.TEXCOORD_0=attribute(geo.attributes.uv.array,2);
   attributes.TANGENT=attribute(geo.attributes.tangent.array,4);
 }
 if(colors.length)attributes.COLOR_0=attribute(new Float32Array(colors),3);
 const primitive={attributes,indices:attribute(geo.index.array,1),material};
 const mesh=json.meshes.push({name,primitives:[primitive]})-1;
 json.scenes[0].nodes.push(json.nodes.push({mesh,name})-1);
}
// A repeating diagonal weave with fuzz and slightly uneven weft tension.
let seed=1138;
function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
const size=512,albedo=Buffer.alloc(size*size*3),normal=Buffer.alloc(albedo.length);
for(let y=0;y<size;y++){
 const slub=random()*5;
 for(let x=0;x<size;x++){
   const a=tau*(x+y)/16,b=tau*(x-y)/8;
   const value=50+7*sin(a)+5*cos(b)+slub+(random()-.5)*26;
   const i=3*(y*size+x);
   albedo.set([value,value+1,value-5],i);
   normal.set([128-38*cos(a)+21*sin(b),128+38*cos(a)+21*sin(b),245],i);
 }
}
for(const pixels of [albedo,normal]){
 const png=await sharp(pixels,{raw:{width:size,height:size,channels:3}}).png().toBuffer();
 json.textures.push({source:json.images.push({bufferView:view(png),mimeType:'image/png'})-1});
}
function material(name,color,roughness,weave=false){
 const pbr={baseColorFactor:[...color,1],metallicFactor:0,roughnessFactor:roughness};
 if(weave)pbr.baseColorTexture={index:0};
 return json.materials.push({name,pbrMetallicRoughness:pbr,doubleSided:true,
   ...(weave?{normalTexture:{index:1,scale:.55}}:{})})-1;
}
const cloth=material('Cotton warp · wool weft',[1,1,1],.92,true);
const facing=material('Plain cloth hem facing',[.30,.265,.19],1);
const dark=material('Seam thread',[.013,.014,.011],.85);
const gold=material('Yellow silk · decorative stitches',[1,.63,.093],.34);

// Rows are measured downwards from the waistband. More cloth is gathered
// behind than in front. Short ripples release into longer hanging folds.
const bell=x=>exp(-x*x);
function ring(y){
 const t=Math.max(0,(y-band)/(length-band));
 const hip=(1-exp(-9*t))*(1-t);
 const rx=.135+.226*t+.045*hip,rz=.106+.206*t+.045*hip;
 const points=[],shades=[];
 for(let i=0;i<cols;i++){
   const a=tau*i/cols,back=(1-cos(a))/2,center=bell((a-PI)/.56);
   const f=a+.031*sin(3*a+4*t)+.019*sin(7*a-1.8*t)+.05*t*sin(2*a);
   const p=10*f+.52*sin(3*a)+.23*sin(8*a+3*t);
   const ripple=sin(p)+.28*sin(2*p+.7)+.26*cos(6*f+1.3);
   const gather=sin(54*a+.7*sin(9*a)+4*t)+.32*sin(93*a-10*t);
   const release=1-exp(-110*t);
   const wave=release*((.003+.012*t+.009*back+.009*center)*ripple* (.35+.65*(1-exp(-11*t)))+
     (.0006+.009*center+.001*back)*gather*exp(-15*t)+.006*sin(4*f+1.1)*sin(t*PI));
   const lift=.007*sin(2*a+.3)+.003*sin(5*a-2*t)+.008*cos(a)*t+.003*ripple*t;
   points.push(new V((rx+wave)*sin(a),length-y+lift,(rz+wave)*cos(a)));
   const light=.88+.10*release*ripple+.07*gather*center*exp(-9*t);
   shades.push(light);
 }
 // Enforce the measured hem and waist perimeters, including fold returns.
 const arc=[0];
 for(let i=0;i<cols;i++)arc.push(arc[i]+points[i].distanceTo(points[(i+1)%cols]));
 // Extra pleat length just below the band must not contract the waist.
 const scale=t===0?waist/arc[cols]:1+(width/arc[cols]-1)*t**5;
 for(const point of points){point.x*=scale;point.z*=scale}
 return {points,shades,arc};
}
const heights=[0,band];
for(let i=1;i<=88;i++)heights.push(band+(length-band)*i/88);
const rings=heights.map(ring);
function point(i,j,offset=0){
 const p=rings[j].points[i%cols].clone();
 const tangent=rings[j].points[(i+1)%cols].clone().sub(rings[j].points[(i+cols-1)%cols]);
 const n=new V(-tangent.z,0,tangent.x).normalize();
 return p.addScaledVector(n,offset);
}
function sheet(name,mat,start,end,offset){
 const pos=[],idx=[],uv=[],colors=[];
 for(let j=start;j<=end;j++)for(let i=0;i<=cols;i++){
   const {shades,arc}=rings[j],c=Math.min(1,shades[i%cols]);
   pos.push(...point(i,j,offset).toArray()); colors.push(c,c,c);
   // Keep yarn spacing at the band and hem, despite the changing radius.
   uv.push((end===1?10:30)*arc[i]/arc[cols],heights[j]*12);
   if(j>start&&i){
     const k=pos.length/3-1;
     idx.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);
   }
 }
 mesh(name,mat,pos,idx,uv,colors);
}
sheet('Gathered skirt',cloth,1,heights.length-1,0);
sheet('Waistband',cloth,0,1,0);
sheet('Turned hem lining',facing,heights.length-8,heights.length-1,-.0016);

// Sample the actual triangulated cloth, including the diagonal in each quad.
// Distribute stitches by cumulative surface length instead of polar angle.
function pathAt(y){
 const j=heights.findIndex(h=>h>=y),v=(y-heights[j-1])/(heights[j]-heights[j-1]);
 const pts=[],arc=[0];
 for(let i=0;i<cols;i++){
   const top=rings[j-1].points[i],next=rings[j].points[(i+1)%cols];
   pts.push(top.clone().lerp(rings[j].points[i],v),top.clone().lerp(next,v));
 }
 pts.push(pts[0]);
 for(let i=1;i<pts.length;i++)arc.push(arc[i-1]+pts[i].distanceTo(pts[i-1]));
 return u=>{
   const d=(u-Math.floor(u))*arc.at(-1);
   let lo=0,hi=arc.length-1;
   while(hi-lo>1){const mid=(hi+lo)>>1;if(arc[mid]<=d)lo=mid;else hi=mid}
   return pts[lo].clone().lerp(pts[hi],(d-arc[lo])/(arc[hi]-arc[lo]));
 };
}
function braid(name,mat,paths,radius){
 const pos=[],idx=[],normals=[],colors=[];
 for(const {points,brightness=1} of paths){
   for(let i=0;i<points.length;i++){
     const k=pos.length/3;
     const t=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]).normalize();
     const n=new V(-t.z,0,t.x).normalize(),b=t.clone().cross(n);
     for(let s=0;s<6;s++){
       const theta=tau*s/6,dir=n.clone().multiplyScalar(cos(theta)).addScaledVector(b,sin(theta));
       // Two-ply silk. Vary the cross-section and the direction of the
       // highlight together, tapering into the fabric at the needle holes.
       const twist=2*theta-i*2.3,ply=mat===gold;
       const taper=ply?[.35,.63,.94,1,.94,.63,.35][i]:1;
       const color=brightness*(ply?.84+.16*cos(twist):1);
       colors.push(color,color,color);
       const r=radius*taper*(ply?.94+.06*cos(twist):1);
       pos.push(...points[i].clone().addScaledVector(dir,r).toArray());
       if(ply)dir.addScaledVector(t,.18*sin(twist)).normalize();
       normals.push(...dir.toArray());
       if(i){
         const l=k+s,r=k+(s+1)%6;
         idx.push(l-6,r-6,r,l-6,r,l);
       }
     }
   }
 }
 mesh(name,mat,pos,idx,[],colors,normals);
}
const seams=[.002,.020,.022,.836,.898].map(y=>{
 const path=pathAt(y);
 return {points:Array.from({length:cols+1},(_,j)=>{
   const p=path(j/cols);
   return p.addScaledVector(new V(p.x,0,p.z).normalize(),.0002);
 })};
});
for(const i of [509,513,28])seams.push({points:heights.slice(1).map((_,j)=>point(i,j+1,.00025))});
braid('Waist, panel and hem seams',dark,seams,.00056);
// bv1 centre: nine lines at 291, 280, 270 / 247, 236, 226 / 202,
// 193, 185 px above the hem in the 1400 px reference. Pitch is estimated.
const distances=[.204,.1965,.189,.173,.1655,.158,.142,.136,.130];
const stitchCount=Math.round(width/.00335);
for(const [row,dist] of distances.entries()){
 const path=pathAt(length-dist);
 const threads=[];
 for(let i=0;i<stitchCount;i++){
   const start=(i+row*.37+.05*random())/stitchCount;
   const span=(.78+random()*.09)/stitchCount;
   const points=[];
   for(let j=0;j<7;j++){
     const t=j/6,u=start+t*span,p=path(u);
     const d=path(u+.00003).sub(path(u-.00003));
     const n=new V(-d.z,0,d.x).normalize();
     p.addScaledVector(n,[-.00034,.00013,.00034,.00040,.00034,.00013,-.00034][j]);
     p.y+=.00058*(t-.5)+.00023*sin(tau*13*u+row);
     points.push(p);
   }
   threads.push({points,brightness:.83+.17*random()});
 }
 braid('Silk row '+(row+1),gold,threads,.00043);
}
const meta=Buffer.from(JSON.stringify(json)),padding=Buffer.alloc((4-meta.length%4)%4,32);
const sizeJSON=meta.length+padding.length,sizeBIN=json.buffers[0].byteLength;
const words=(...values)=>Buffer.from(new Uint32Array(values).buffer);
const glb=Buffer.concat([words(0x46546c67,2,28+sizeJSON+sizeBIN,sizeJSON,0x4e4f534a),meta,padding,words(sizeBIN,0x004e4942),...chunks]);
await writeFile(new URL('../public/assets/models/lem_ad_1138.glb',import.meta.url),glb);
console.log(glb.length,'bytes,',distances.length*stitchCount,'individual stitches');
