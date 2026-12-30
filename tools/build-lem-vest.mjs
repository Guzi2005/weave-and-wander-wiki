// node tools/build-lem-vest.mjs. All pattern distances in cm, GLB in metres.
// LEM AD 7241/2. Widths are flat measures. The fitted torso, seam paths,
// side-back easing, grain, hook spacing and hidden returns are estimates.
import {writeFile} from 'node:fs/promises';
import {CatmullRomCurve3,TubeGeometry,Vector3 as V} from '../public/vendor/three/build/three.module.js';
import {garment} from './lem-glb.mjs';
import {vestWeave,repeat,buildClothStudies} from './lem-vest-weave.mjs';

const {sin,cos,PI,sqrt,max,min,abs,exp}=Math;
const mix=(a,b,t)=>a+(b-a)*t,clamp=x=>min(1,max(0,x));
function smooth(x){x=clamp(x);return x*x*(3-2*x)}
const bell=x=>exp(-x*x);
const base='public/assets/models/lem_ad_7241_2';
const swatch=await vestWeave(),innerWeave=await vestWeave(true);
await buildClothStudies();
for(const flat of [false,true]){
 const {json,mesh,view,encode}=garment('7241/2');
 json.asset.extras={museumId:1266187360,flat,dimensionsCm:{length:52,shoulder:37.5,waist:40,hem:44},
  estimatedStepCm:repeat,estimatedRepeatCm:[repeat[0],repeat[1]*2],pleats:6,source:'https://www.limis.lt/valuables/e/805307/1266187360',
  estimates:'Flat widths interpreted as half-girths. Back length, tailoring, lining fibre, returns and draft not measured.'};
 const wovenMaps=new Map();
 function textile(name,texture,roughness){
   if(!wovenMaps.has(texture))wovenMaps.set(texture,texture.map(b=>json.textures.push({source:json.images.push({bufferView:view(b),mimeType:'image/jpeg'})-1})-1));
   const [color,normal]=wovenMaps.get(texture);
   return json.materials.push({name,doubleSided:true,pbrMetallicRoughness:{baseColorTexture:{index:color},metallicFactor:0,roughnessFactor:roughness},
      normalTexture:{index:normal,scale:roughness*.75}})-1;
 }
 function solid(name,rgb,metallicFactor=0){
   return json.materials.push({name,doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...rgb.map(n=>(n/255)**2.2),1],metallicFactor,roughnessFactor:.68-.29*metallicFactor}})-1;
 }
 const cloth=textile('Cotton and wool | alternating floats',swatch,.93);
 const lining=textile('Warm grey lining | fibre unrecorded',innerWeave,.59);
 const hem=textile('Fold reverse | inferred',swatch,1);
 const thread=solid('Dark stitched edges',[22,25,39]);
 const sewing=solid('Lining topstitch',[205,188,163]);
 const interlining=solid('Internal reinforcement | material unknown',[118,105,98]);
 const hook=solid('Small hook and eye',[77,65,48],.73);
 function grid(name,mat,n,m,at,reverse){
   const pos=[],idx=[],tex=[],shade=[];
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
     const {p,uv,c=1}=at(i/n,j/m);
     pos.push(p.x/100,p.y/100,p.z/100);
     tex.push(...uv);shade.push(c,c,c);
     if(i<n&&j<m){
       const a=j*(n+1)+i,b=a+n+1;
       if(reverse)idx.push(a,a+1,b,a+1,b+1,b);
       else idx.push(a,b,a+1,a+1,b,b+1);
     }
   }
   mesh(name,mat,pos,idx,tex,shade);
 }
 function cord(name,mat,r,at,n=64){
   const line=Array.from({length:n+1},(_,i)=>at(i/n).multiplyScalar(.01));
   const tube=new TubeGeometry(new CatmullRomCurve3(line),n,r/100,6);
   mesh(name,mat,Array.from(tube.attributes.position.array),Array.from(tube.index.array));
   tube.dispose();
 }
 // t=0 shoulder bridge, 1 armhole, 2 waist seam, 3 lower edge.
 // Match the full width on the flat form. Roll cross sections into
 // half ellipses of the same approximate arc length for display.
 for(const side of [-1,1])for(const back of [false,true]){
   const face=back?-1:1,reverse=side*face<0;
   const key=(back?'Back':'Front')+(side<0?' L':' R');
   const waist=u=>back?32.2+5.5*u**3:41-3.3*u*u;
   const bottom=u=>back?41.5+7.2*u**3:52-3.3*u*u;
   const seam=t=>.405+.48*(1-smooth((t-.59)/.89));
   const cup=t=>bell((t-1.17)/.39);
   function panel(u,t,inner=false,raise=0){
     const l=clamp(t-1),k=clamp(t-2),j=min(1,t);
     const depth=back?19.8:23.9;
     const start=back?5.55:19.2;
     const neck=back?13.5*sqrt(max(0,1-(t*depth/start)**1.42)):
       .66+12.84*(max(0,1-(t*depth/start)**2))**.63;
     const edge=back?neck:neck+.55*smooth((t-.8)/.2)+2.12*l+1.17*k;
     const hollow=back?3.05:3.4;
     const width=18.75-hollow*sin(j*PI*.93)+(3.6+hollow*sin(PI*.93))*j**9-2.35*l+2*k;
     const run=width*u+edge*(1-u);
     const shoulder=2.13*u*(1-j)**2;
     const y0=depth*j+shoulder+(23.65-depth)*u*u*j;
     const down=mix(mix(y0,waist(u),l),bottom(u),k);
     const curl=smooth(j/.89);
     const radiusX=width*(flat?1:1-.232*curl);
     const radiusZ=flat?1.03:back?10.45:10.95;
     const z0=radiusZ*(1-.097*l+.155*k)+(flat?0:back?.32:1.64)*cup(t);
     const theta=PI*.5*run/width;
     const nx=sin(theta),nz=cos(theta);
     const s=flat?0:curl;
     let x=mix(run,radiusX*nx,s);
     const armDepth=j===1?0:6.95*sqrt(sin(j*PI));
     let z=flat?1.03*sin(PI/2*min(1,j/.52))*(1-u**9*curl):
       Math.hypot(nz*z0*sin(PI*j/2)**.65,nx*armDepth);
     const dart=!back&&t>1&&t<2?bell((run-8.4)/.21)*sin(l*PI*.76):0;
     const joint=back?bell((u-seam(t))/.011)*smooth((t-.49)*5)*(1-smooth(k*12)):0;
     const stiffness=back?0:(bell((run-edge-1.15)/.44)+bell((u-.89)/.025))*smooth((t-.72)*4)*(1-smooth(k*7));
     const ease=(flat?.25:.43)*sin(PI*u)*sin(3.5*PI*u+t)*sin(j*PI*.8)
       +sin(PI*u)*smooth(t*3)*(.062*sin(27*u+.9*t)+.043*sin(39*u-3*t)+.11*sin(17*u+1.8*t))
       +(inner?.048*sin(35*u-6*t)*sin(PI*u)*smooth(j*4):0);
     const press=.18*(dart+joint)+.082*bell((t-2)/.018);
     const shift=raise+(inner?-.145:.0)+.088*stiffness-press+ease;
     x+=shift*(flat?0:nx*curl);z+=shift*(flat?1:nz+nx*(1-curl)*.67)*smooth(j/.2);

     // The shoulder and underarm seams share vertices across both faces.
     const p=new V(x*side,52-down+.045*sin(16*u+.6*t)*sin(PI*u)*smooth(j)+.077*sin(3*PI*u)*k+(inner?-.11:0)*bell(t/.14),z*face);
     const grain=back&&t>.52&&u>seam(t)?smooth((t-.52)*3):0;
     const drape=(.073*sin(9*u+1.1*t)+.19*cos(4.4*u+.6*t)*sin(PI*u))*smooth(j+.03);
     const cut=down+drape+(back?.38:.67)+grain*(.36-1.03*(u-.5))+(t>2?(back?.91:side>0?1.18+.98*u:.83-.4*u):0);
     const dartTakeup=!back&&t>=1?1.14*clamp((t-1.05)/.95)*smooth((run-8.2)/.39):0;
     const h=(run+dartTakeup+grain*1.02)*side+(back?1.04:side<0?.44:1.56);
     return {p,uv:inner?[h/5,down/5]:[h/(repeat[0]*2),cut/(repeat[1]*2)],c:1-.29*joint-.22*dart-.18*bell((t-2)/.025)};
   }
   const rows=[[0,1,88],[1,2,46]];
   if(!back)rows.push([2,3,28]);
   for(const [lo,hi,count] of rows){
     for(const inner of [false,true]){
       grid(key+(inner?' lining ':' cloth ')+lo,inner?(lo===2?hem:lining):cloth,88,count,(u,v)=>{
         const t=mix(lo,hi,v);
         const q=panel(u,t,inner);
         // Split the UV at the peplum without a stretched transition row.
         if(lo===2&&(v===0||inner))q.uv=panel(u,t+.000001).uv;
         return q;
       },inner?!reverse:reverse);
     }
   }
   const edge=(name,n,path)=>{
     grid(key+' '+name,cloth,n,4,(u,v)=>{
       const [w,t]=path(u),a=panel(w,t),b=panel(w,t,true);
       a.p.lerp(b.p,v);a.uv[1]+=v*.022;return a;
     },reverse);
   };
   edge('neck and opening',128,f=>[0,f*(back?2:3)]);
   edge('armscye',76,f=>[1,f]);
   if(!back)edge('turned edge',88,f=>[f,3]);
   cord(key+' armhole seam',thread,.035,f=>panel(1,f).p);
   cord(key+' armhole lining stitch',sewing,.027,f=>panel(.981,.04+.955*f,true,-.012).p);
   cord(key+' neckline',thread,.031,f=>panel(0,f*(back?.275:3)).p,120);
   cord(key+' waist join',thread,.036,u=>panel(u,2,false,.085).p,80);
   if(back){
     cord(key+' princess seam',thread,.039,f=>{const t=.57+1.43*f;return panel(seam(t),t,false,.02).p});
     cord(key+' lining neckline',sewing,.027,f=>panel(.018*(1-f**5),.005+.28*f,true,-.018).p);
     if(side===1)cord('Centre lining seam',sewing,.044,f=>panel(0,.288+1.712*f,true,-.012).p);
     // Follow the inside edge parallel to the curved neck.
     const neckPath=new CatmullRomCurve3(Array.from({length:120},(_,i)=>{
       const f=i/119;
       return panel(.043*(1-f**5),.014+.282*f,true,-.022).p;
     }));
     const line=[],faces=[];
     for(let k=0;k<50;k++){
       const pos=line.length/3;
       for(const a of [0,.68]){
         const p=neckPath.getPointAt((k+a)/50);
         for(const y of [-.021,.021])line.push(p.x/100,(p.y+y)/100,(p.z+.012)/100);
       }
       faces.push(pos,pos+1,pos+2,pos+2,pos+1,pos+3);
     }
     mesh(key+' lining needlework',sewing,line,faces);
   }else{
     cord(key+' front dart',thread,.03,f=>{
       const t=1.12+.88*f;
       const a=1.21+2.12*(t-1);
       return panel((8.4-a)/(22.35-2.35*(t-1)-a),t,false,.02).p
     });
     cord(key+' stiffened facing',thread,.028,f=>panel(.047,.82+1.18*f,false,.015).p);
     for(let i=0;i<5;i++){
       const t=.83+.224*i;
       const o=panel(0,t).p;
       cord(key+' fastening '+i,hook,.043,f=>{
         const a=f*PI;
         return o.clone().add(new V(-side*(.37*sin(a)-.066),.184*cos(a),.05+.07*sin(a*2)));
       },16);
     }
   }
   // Reinforcement is recorded at the front and sides, but its actual
   // breadth and composition were not published. Keep it under the lining.
   function reinforce(name,at){
     grid(key+' '+name,interlining,6,42,(u,v)=>{
       const [w,t]=at(u,v),q=panel(w,t);
       q.p.lerp(panel(w,t,true).p,.52);return q;
     },reverse);
   }
   reinforce('side support',(u,v)=>[.865+.115*u,1.04+.935*v]);
   if(!back){
     reinforce('facing support',(u,v)=>[.014+.09*u,.86+1.12*v]);
     continue;
   }
   // The underside seen between the front edges has the blue repeat.
   // Use a continuous strip folded back on itself, three returns either
   // side of a quiet centre. u tracks distance on the waist, not UV.
   const path=[];
   function knot(u,d,c=1){path.push({u,d,c})}
   knot(0,0);
   for(let i=0;i<3;i++){
     const u=.049+i*.133,w=.093,r=.087;
     knot(u-.007,.09,.94);knot(u+w-.047,.26);knot(u+w-.018,.45);knot(u+w-.005,.51);
     knot(u+w,.46);knot(u+w+.003,.25,.86);knot(u+w-.002,.105,.39);
     knot(u+w-r,-.035,.34);knot(u+w-r-.005,-.16,.31);
     knot(u+w-r-.002,-.32,.29);knot(u+w-.006,-.31,.21);
     knot(u+w+.003,-.22,.24);knot(u+w+.012,-.15,.32);knot(u+w+.022,-.035,.66);
   }
   knot(.459,.045,.86);knot(.58,0);knot(1,0);
   const sample=[];
   let length=0;
   for(let j=1;j<path.length;j++){
     const a=path[j-1],b=path[j],n=max(2,Math.ceil(abs(b.u-a.u)*122));
     for(let q=0;q<n;q++){
       const t=q/n,u=mix(a.u,b.u,t),d=mix(a.d,b.d,t);
       if(sample.length)length+=Math.hypot((u-sample.at(-1).u)*20,d-sample.at(-1).d);
       sample.push({u,d,c:mix(a.c,b.c,t),length});
     }
   }
   sample.push({u:1,d:0,c:1,length:length+20*(1-sample.at(-1).u)});
   const skirt=(f,k,inner=false)=>{
     const {u,d,c,length}=sample[Math.round(f*(sample.length-1))];
     const lift=(.46+1.36*k)*d+.24*sin(PI*k)*bell((u-.27)/.24);
     const q=panel(u,2+k,false,lift+(inner?-.037:0));
     q.p.y-=.49*k*d;
     q.p.x+=side*.81*k*sin(PI*u)*smooth(u*4);
     q.uv=[(.68+side*length)/(repeat[0]*2),(1.57+(bottom(u)-waist(u))*k+.84*u+.22*sin(9*u))/(repeat[1]*2)];
     q.c=c*(inner?.79:1)*(.96+.18*d);
     return q;
   };
   const n=sample.length-1;
   grid(key+' pressed peplum | 3 returns',cloth,n,32,(u,t)=>skirt(u,t),reverse);
   grid(key+' peplum reverse',hem,n,32,(u,t)=>skirt(u,t,true),!reverse);
   grid(key+' waist seam allowance',cloth,n,3,(f,t)=>{
     const a=skirt(f,0),u=sample[Math.round(f*n)].u;
     a.p.lerp(panel(u,2,true).p,t);a.uv[1]+=t*.022;return a;
   },reverse);
   grid(key+' peplum hem',cloth,n,2,(f,t)=>{
     const a=skirt(f,1);a.p.lerp(skirt(f,1,true).p,t);a.uv[1]+=.02*t;return a;
   },reverse);
 }
 const bytes=encode();
 await writeFile(base+(flat?'_flat':'')+'.glb',bytes);
 console.log(flat?'flat':'worn',json.meshes.length,bytes.length);
}
