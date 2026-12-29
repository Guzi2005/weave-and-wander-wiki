// Run node tools/build-lem-exhibition.mjs [accession]. Units are metres.
// Visual measurements use the centre of the front view to minimise foreshortening.
// No photograph is projected, baked into the cloth, or included in a GLB.
import {readFile,writeFile} from 'node:fs/promises';
import sharp from 'sharp';
import {Vector3 as V} from '../public/vendor/three/build/three.module.js';
import {garment} from './lem-glb.mjs';
const {sin,cos,PI,exp,floor,abs}=Math,T=2*PI;
const bell=x=>exp(-x*x),fract=t=>t-floor(t),mix=(a,b,t)=>a+(b-a)*t;
const designs=[
 // length, hem, waist, waistband depth, number of panels. The ambiguous
 // 3rd measurement of 1062 and width of 1045 are working waist estimates.
 {n:1065,L:.8,H:2.60,W:.75,B:.026,pieces:3,folds:12,lining:.068,
  ribbons:[[.248,.025],[.19,.037]],pitch:.0405,bandPitch:.0405,brush:true,waistSource:'measured'},
 {n:1246,L:.8,H:2.40,W:.72,B:.024,pieces:6,folds:11,lining:.066,
  ribbons:[[.195,.0039],[.172,.004],[.149,.0042]],pitch:.066,bandPitch:.066,brush:true,waistSource:'estimated'},
 {n:1045,L:.8,H:2.50,W:.86,B:.049,pieces:5,folds:9,lining:.072,
  ribbons:[[.255,.019],[.184,.02]],pitch:.034,bandPitch:.034,waistSource:'inferred'},
 {n:1062,L:.95,H:3.04,W:.80,B:.013,pieces:4,folds:16,lining:0,
  ribbons:[[.025,.048]],pitch:.0225,bandPitch:.043,waistSource:'inferred'}
];
for(const spec of designs)if(!process.argv[2]||spec.n===Number(process.argv[2]))await build(spec);
async function build(spec){
 const {n,L,H,W,B,pieces,folds,lining,ribbons,pitch,bandPitch,brush}=spec;
 const plaid=n===1065,flower=n===1045,linen=n===1062,honey=n===1246;
 const {mesh,view,encode,json}=garment(n);
 const raw=JSON.parse(await readFile(new URL('../public/assets/research/limis/lem-ad-'+n+'.json',import.meta.url)));
 json.asset.extras={inventory:raw.inventoryNo,objectId:raw.id,measurements:raw.measurements,units:'metres',
  referenceImages:raw.digitalObjectDataList.map(r=>r.id),waistSource:spec.waistSource,
  length:L,hem:H,waist:W,panels:pieces};
 let seed=n;
 const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 // Woven repeats: a pair of dark warp/weft stripes, alternating blocks of
 // green floats, or a narrow pale warp on the linen ground. Individual
 // crossings also drive the height gradient, independently of the colours.
 async function textile(name,kind,roughness){
   const size=512,bytes=Buffer.alloc(size*size*3),normal=Buffer.alloc(bytes.length);
   const period=kind==='tufts'?32:kind==='silk'?128:kind==='ochre'?96:56;
   const base={check:[234,224,207],ochre:[232,178,116],leaf:[62,67,43],tufts:[65,94,80],silk:[20,18,20],
     binding:[54,59,79],lining:[186,157,128],plain:[174,155,125]}[kind];
   const stripe=u=>abs(abs(fract(u)-.5)-.15)<.061;
   for(let j=0;j<size;j++){
     const tension=rand()*14-7;
     for(let i=0;i<size;i++){
       const k=3*(j*size+i),u=i/size,v=j/size,X=period*u,Y=period*v;
       const warp=(floor(X)+floor(Y))%2===0;
       const x=cos(T*X),y=cos(T*Y),d=sin(T*(X+Y)*.5);
       let color=base;
       if(kind==='check'){
         const a=stripe(u),b=stripe(v);
         if(a&&b)color=[26,24,27];
         else if(a||b)color=a===warp?[31,28,31]:[141,133,125];
       }else if(kind==='leaf'){
         // Two offset rosettes, five little blocks across each repeat.
         const a=floor(u*10),b=floor(v*10);
         const inside=(a<5)===(b<5);
         if(inside)color=(a+b)%2?[43,46,37]:[106,134,50];
         else color=warp?[48,53,41]:[79,83,55];
       }else if(kind==='tufts'){
         if(abs(u-.5)<.045)color=warp?[184,168,139]:[58,49,53];
         else if(abs(u-.5)<.09||abs(u-.2)<.025)color=[46,68,57];
       }else if(kind==='lining'||kind==='binding'){
         const a=abs(u-.5),b=abs(v-.5);
         const tint=kind==='lining'?[89,59,45]:[188,167,136];
         if((a<.19&&warp)||(b<.19&&!warp))color=tint;
         if(stripe(u)||stripe(v))color=kind==='lining'?[221,201,173]:[87,76,76];
       }
       const noise=(rand()-.5)*.26+(tension+2*sin(12*T*u)+2*sin(4*T*v))/190;
       const gain=1+noise+.085*(warp?x:y)+(kind==='ochre'?.055*d:0);
       for(let c=0;c<3;c++)bytes[k+c]=Math.min(255,color[c]*gain);
       normal[k]=128+(warp?50:13)*sin(T*X)+noise*35;
       normal[k+1]=128+(warp?13:50)*sin(T*Y)+noise*35;
       normal[k+2]=246;
     }
   }
   const tex=async pixels=>{
     const png=await sharp(pixels,{raw:{width:size,height:size,channels:3}}).png().toBuffer();
     return json.textures.push({source:json.images.push({bufferView:view(png),mimeType:'image/png'})-1})-1;
   };
   return json.materials.push({name,doubleSided:true,pbrMetallicRoughness:{baseColorTexture:{index:await tex(bytes)},
     roughnessFactor:roughness,metallicFactor:0},normalTexture:{index:await tex(normal),scale:.55}})-1;
 }
 function solid(name,color,roughness=.9){
   return json.materials.push({name,doubleSided:true,pbrMetallicRoughness:{
     baseColorFactor:[...color,1],roughnessFactor:roughness,metallicFactor:0}})-1;
 }
 const cloth=await textile(plaid?'Plain weave wool · paired checks':honey?'Ochre wool blend':flower?'Green wool floats on cotton':'Striped plain linen',
   plaid?'check':honey?'ochre':flower?'leaf':'tufts',.91);
 const waist=linen?await textile('Checked waist binding','binding',.91):cloth;
 const inside=lining?await textile(flower?'Checked linen facing':'Turned hem facing',flower?'lining':'plain',.97):null;
 const ribbon=await textile(plaid?'Black satin':linen?'Black velvet':flower?'Textured black trim':'Black narrow braid','silk',plaid?.34:.87);
 const thread=solid('Topstitch',plaid?[.37,.315,.246]:honey?[.43,.226,.077]:flower?[.028,.036,.015]:[.025,.049,.036]);
 const trim=solid('Bound edge',[.008,.006,.006],.79);
 const N=600;
 const rows=new Set([0,B*.15,B*.53,B*.86,B,L]);
 for(let j=1;j<91;j++)rows.add(B+(L-B)*(j/91)**1.25);
 if(lining)rows.add(L-lining);
 for(const [h,w] of ribbons)for(const x of [-.5,-.42,0,.42,.5])rows.add(L-h+x*w);
 const ys=[...rows].sort((a,b)=>a-b);
 // Shape independently at front, side and back. Short gathers dissolve into
 // longer folds. Solve perimeter on the folded surface, including vertical lift.
 function ring(y){
   const t=Math.max(0,(y-B)/(L-B)),release=1-exp(-166*t),hip=(1-exp(-6*t))*(1-t);
   const rx=W/T*1.11+(linen?.235:honey?.121:flower?.196:.18)*t+.057*hip;
   const rz=W/T*.88+(linen?.208:honey?.105:flower?.174:.145)*t+.052*hip;
   const verts=[];
   for(let i=0;i<N;i++){
     const a=T*(i/N-.5),back=bell((PI-abs(a))/(honey?.79:plaid?1.04:1.26)),side=sin(a)**2;
     const f=a+.022*sin(5*a+1.5*t)+.014*cos(9*a-3*t);
     const phase=folds*f+.48*cos(3*a+1.4*t)+.31*sin(6*a+t);
     const wave=sin(phase)+.23*sin(2*phase+.5)+.34*cos(5*f+n);
     const gathers=sin(59*a+.8*sin(5*a)+t*2)+.28*cos(99*a-5*t);
     const deep=honey?.067:plaid?.046:flower?.052:.037;
     const amp=(linen?.012:honey?.006:flower?.005:.003)+back*deep+side*(plaid?.025:flower?.021:.012);
     const foldsAtY=amp*(.31+.69*(1-exp(-6*t)))*wave;
     const fine=(.0013+back*.0105+side*.0025+(linen?.004:0))*gathers*exp(-11*t);
     const ripple=release*(foldsAtY+fine+.0035*sin(4*a-6*t)*sin(PI*t)+.002*cos(11*a+8*t)*sin(3*a+3*t));
     const wrinkle=.0016*sin(29*t+3*sin(a*6+4*t))+.0008*sin(69*t+sin(8*a)+t*14);
     const lift=.004*sin(2*a+.8)+.003*cos(5*a+t)+.0035*t*wave+release*wrinkle;
     const p=new V((rx+ripple)*sin(a),L-y+lift,(rz+ripple)*cos(a));
     verts.push(p);
   }
   function perimeter(scale){
     let s=0;
     for(let i=0;i<N;i++){
       const a=verts[i],b=verts[(i+1)%N];
       s+=Math.hypot((a.x-b.x)*scale,a.y-b.y,(a.z-b.z)*scale);
     }
     return s;
   }
   const target=t===0?W:mix(perimeter(1),H,t**3);
   let scale=target/perimeter(1);
   for(let it=0;it<3;it++)scale*=target/perimeter(scale);
   for(const p of verts){p.x*=scale;p.z*=scale}
   return verts;
 }
 const rings=ys.map(ring);
 const arc=[0];
 for(let i=0;i<N;i++)arc.push(arc[i]+rings.at(-1)[i].distanceTo(rings.at(-1)[(i+1)%N]));
 // Evaluate points between sampled cross sections. Layered trim follows every
 // return of the underlying cloth, rather than forming a separate circular hoop.
 function at(u,y,offset=0){
   const col=fract(u)*N,i=floor(col),f=col-i;
   let a=0,b=ys.length-1;
   while(b-a>1){const m=(a+b)>>1;if(ys[m]<y)a=m;else b=m}
   const row=j=>rings[j][i].clone().lerp(rings[j][(i+1)%N],f);
   const p=row(a).lerp(row(b),(y-ys[a])/(ys[b]-ys[a]));
   if(offset)p.addScaledVector(new V(p.x,0,p.z).normalize(),offset);
   return p;
 }
 function surface(name,mat,start,end,levels,offset,uvFor){
   const pos=[],idx=[],uv=[],occlusion=[];
   for(const [j,y] of levels.entries())for(let i=start;i<=end;i++){
     const p=at(i/N,y,offset(i,y,j));
     pos.push(p.x,p.y,p.z);
     uv.push(...uvFor(i,y));
     // Local fold occlusion using the inward angle on either side of a crease.
     const left=at((i-3)/N,y),right=at((i+3)/N,y);
     const inward=(left.lengthSq()+right.lengthSq()-2*p.lengthSq())/(.00001+left.distanceTo(right)*Math.hypot(p.x,p.z));
     const ao=1-Math.min(.51,Math.max(0,inward)*.75);
     occlusion.push(ao,ao,ao);
     if(i>start&&j){
       const k=pos.length/3-1,z=end-start+1;
       idx.push(k-z-1,k-1,k,k-z-1,k,k-z);
     }
   }
   mesh(name,mat,pos,idx,uv,occlusion);
 }
 function tubes(name,mat,paths,radius,sides=5){
   const pos=[],idx=[],normals=[];
   for(const points of paths)for(let j=0;j<points.length;j++){
     const p=points[j],base=pos.length/3;
     const axis=points[Math.min(j+1,points.length-1)].clone().sub(points[Math.max(0,j-1)]).normalize();
     const b=axis.clone().cross(new V(p.x,0,p.z).normalize()).normalize(),a=b.clone().cross(axis);
     for(let k=0;k<sides;k++){
       const ang=T*k/sides,d=a.clone().multiplyScalar(cos(ang)).addScaledVector(b,sin(ang));
       normals.push(d.x,d.y,d.z);
       pos.push(...p.clone().addScaledVector(d,radius).toArray());
       if(j){const l=base+k,r=base+(k+1)%sides;idx.push(l-sides,r-sides,r,l-sides,r,l)}
     }
   }
   mesh(name,mat,pos,idx,[],[],normals);
 }
 const path=(y,off)=>Array.from({length:N+1},(_,i)=>at(i/N,y,off));
 const body=ys.filter(y=>y>=B);
 // One joined edge per panel. The three- and five-piece skirts have
 // uninterrupted front panels. The pocket is let into a front seam.
 const seams=[],shift=pieces%2?0:Math.round(N/(2*pieces));
 for(let q=0;q<pieces;q++){
   const start=shift+q*N/pieces,end=start+N/pieces;
   const seam=i=>arc[i%N]+H*floor(i/N);
   const open=(i,y)=>honey&&i===350&&y>.089&&y<.236;
   const bias=plaid?0:q*.23;
   surface('Panel '+(q+1),cloth,start,end,body,(i,y)=>open(i,y)?(i===start?-.003:.004):0,
     (i,y)=>{
       // Preserve check proportions across the flat front. The adjacent
       // panels take most of the compression at the gathered back waist.
       const front=plaid&&q===1,dy=(y-B)/(L-B);
       const frontWidth=front?mix(.285,.69,dy**.88):0;
       const x=front?frontWidth*((i-start)/(end-start)-.5):seam(i)-seam(start);
       return [x/pitch+bias,y/pitch];
     });
   seams.push(body.map(y=>at(start/N,y,open(start,y)?.0045:.00026)));
 }
 tubes('Vertical panel joins',thread,seams,.00048);
 surface('Waistband',waist,0,N,ys.filter(y=>y<=B),(_,y)=>.0021*abs(sin(2*PI*y/B)),
   (i,y)=>[i/N*Math.round(W/bandPitch),y/bandPitch]);
 tubes('Folded upper lip',waist===cloth?thread:trim,[path(0,0)],.00102);
 tubes('Waist binding and topstitch',thread,[path(.001,.00072),path(B-.001,.00083),path(B+.001,.00078)],.00058);
 if(lining){
   surface('Inside hem facing',inside,0,N,ys.filter(y=>y>=L-lining),()=>-.0018,(i,y)=>[arc[i]/.047,y/.047]);
   tubes('Facing return',thread,[path(L-lining,.0003),path(L-.001,.00038)],.00042);
 }

 for(const [r,[h,w]] of ribbons.entries()){
   const start=flower?356:0,end=flower?844:N;
   const levels=ys.filter(y=>abs(y-(L-h))<=w*.50001);
   surface('Applied ribbon '+(r+1),ribbon,start,end,levels,(_,y)=>.001+.0011*cos((y-L+h)*PI/w),
     (i,y)=>[(arc[i%N]+H*floor(i/N))/.038,y/.038]);
   if(flower){
     // Cord coils at both ends of each interrupted braid.
     const coils=[];
     for(const u of [start/N,end/N])for(const hand of [-1,1]){
       const points=[];
       for(let j=0;j<=320;j++){
         const a=j*T/64,radius=(.0012+.019*j/320)*(1+.093*cos(a*6)+.042*cos(a*11));
         const len=at(u+.001,L-h).distanceTo(at(u-.001,L-h))/.002;
         points.push(at(u+radius*cos(a)/len,L-h+radius*sin(a),.005+.0017*hand*cos(9*a)+.0015*sin(a*5)+.0011*sin(15*a)));
       }
       coils.push(points);
     }
     tubes('Coiled cord rosettes '+(r+1),trim,coils,.00255,7);
   }
 }
 if(brush){
   tubes('Brush braid binding',trim,[path(L-.001,.0006)],.0016);
   const tufts=[];
   for(let i=0;i<1550;i++){
     const u=i/1550,p=at(u,L-.001,.0009);
     tufts.push([p,p.clone().add(new V((rand()-.5)*.0014,-.003-rand()*.002,(rand()-.5)*.0014))]);
   }
   tubes('Brush fringe',trim,tufts,.00073,4);
 }
 if(honey){
   const mouth=350/N;
   tubes('Slit welt',thread,[body.filter(y=>y>=.086&&y<.245).map(y=>at(mouth,y,-.002))],.001);
   // Same-fabric pocket bag recessed into the side of the front panel.
   const levels=body.filter(y=>y>=.078&&y<.32);
   surface('Inset pocket bag',inside,345,387,levels,(_,y)=>-.007-.012*sin((y-.078)/.242*PI),
     (i,y)=>[arc[i]/.046,y/.046]);
   tubes('Pocket bar tacks',thread,[.089,.236].map(y=>[at(mouth-.004,y,.0008),at(mouth+.004,y,.001)]),.0009);
 }
 if(linen){
   // Two alternating red/ivory stacks, then one short undyed float.
   // Keep the little floats in the channels between each pair of warp lines.
   const red=solid('Skaistgijos · crimson',[.38,.009,.006]),ivory=solid('Skaistgijos · ivory',[.85,.693,.44]);
   const yellow=solid('Ochre marker',[.51,.301,.026]);
   const groups=new Map([[red,[]],[ivory,[]],[yellow,[]]]);
   for(let q=0;q<4;q++){
     const start=75+q*150;
     const dist=i=>arc[i%N]+H*floor(i/N);
     for(let x=0;;x++){
       const d=dist(start)+(x-q*.23+(q===0?0:1))*pitch;
       if(d>dist(start+150)-.004)break;
       if(d<dist(start)+.004)continue;
       let i=start;while(dist(i+1)<d)i++;
       const u=(i+(d-dist(i))/(dist(i+1)-dist(i)))/N;
       for(let j=0;j<45;j++){
         const y=.027+j*.0198+.00033*sin(8*x);
         const width=.00265/(N*(dist(i+1)-dist(i)));
         const short=j%3===2;
         const colors=short?[ivory]:j%3===0?[red,ivory,red]:[ivory,red,ivory];
         for(const [k,mat] of colors.entries()){
           const yy=y+(short?0:k-1)*.00178;
           groups.get(u<.31&&u>.23&&j<8&&mat===red?yellow:mat).push([
             at(u-width,yy,.00039),at(u,yy,.00109),at(u+width,yy,.00039)]);
         }
       }
     }
   }
   for(const [mat,lines] of groups)tubes(json.materials[mat].name,mat,lines,.00094,4);
   tubes('Yellow pick',yellow,[path(.137,.00043).slice(138,187)],.00046);
 }
 const bytes=encode();
 await writeFile(new URL('../public/assets/models/lem_ad_'+n+'.glb',import.meta.url),bytes);
 console.log(n,bytes.length,arc[N].toFixed(5),json.meshes.length);
}
