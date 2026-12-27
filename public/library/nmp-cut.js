import * as T from '../vendor/three/build/three.module.js';
import {atayalRecipe} from '../experience/flat-cut/atayal.js';
import {seediqRecipe} from '../experience/flat-cut/seediq.js';
const {sin,cos,PI}=Math;
const images=new Map();
// Orthographic museum plates. Sample woven bands between the ties on the front;
// the pale reverse is separate from the printed face, never a flipped red face.
export function plateMaterial(short,part,back=false,refresh){
 const m=new T.MeshStandardMaterial({color:part==='lining'?'#e9d9cb':'#ad2937',side:T.DoubleSide,roughness:.94});
 if(typeof document==='undefined')return m;
 const id=short?'20060300008-'+(back?2:1):'20051700036-'+(part==='lining'?18:back?4:3);
 if(!images.has(id)){
  const img=new Image();img.src='/assets/research/nmp-oceania/'+id+'.jpg';images.set(id,img);
 }
 const img=images.get(id),canvas=document.createElement('canvas');
 canvas.width=512;canvas.height=1024;
 const ctx=canvas.getContext('2d');
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
 m.map=texture;ctx.fillStyle='#fff';ctx.fillRect(0,0,512,1024);
 const draw=()=>{
  const w=img.width/1024,h=img.height/685;
  if(part==='lining'){
   ctx.fillStyle='#f4e6d5';ctx.fillRect(0,0,512,1024);
   for(let j=0;j<9;j++)ctx.drawImage(img,158*w,6*h,655*w,359*h,0,180+j*96,512,96);
   ctx.fillStyle='#fff1df66';ctx.fillRect(0,0,512,1024);
  }else if(part==='sleeve'){
   ctx.save();ctx.translate(512,0);ctx.rotate(PI/2);
   const [x,y,a,b]=short?[693,back?248:237,273,108]:[663,99,237,94];
   for(let i=0;i<2;i++)ctx.drawImage(img,x*w,y*h,a*w,b*h,0,i*256,1024,256);
   ctx.restore();
  }else if(short){
   for(let i=0;i<2;i++)ctx.drawImage(img,347*w,(back?245:230)*h,110*w,235*h,256*i,0,256,1024);
  }else if(back){
   for(let i=0;i<2;i++)ctx.drawImage(img,361*w,82*h,74*w,78*h,i*256,0,256,168);
   ctx.drawImage(img,366*w,160*h,141*w,410*h,0,168,512,856);
  }else{
   // Continuous repeats taken from the unobstructed ends of each woven band.
   const strips=[[86,172,360,88,2],[172,288,365,79,2],[288,380,435,64,2],[380,465,418,76,2],[465,545,443,58,2],[545,581,390,106,1]];
   for(const [a,b,x,len,n] of strips)for(let i=0;i<n;i++){
    ctx.save();ctx.translate(i%2?512:0,0);if(i%2)ctx.scale(-1,1);
    ctx.drawImage(img,x*w,a*h,len*w,(b-a)*h,0,(a-86)*1024/495,512/n,(b-a)*1024/495+1);ctx.restore();
   }
  }
  m.color.set(0xffffff);texture.needsUpdate=true;refresh?.();
 };
 if(img.complete&&img.naturalWidth)draw();else img.addEventListener('load',draw,{once:true});
 return m;
}
export function cutCoat(root,p,short,{panel,cord,mesh,mat,fringe,beadLine}){
 const recipe=short?seediqRecipe():atayalRecipe(),pieces=recipe.pieces;
 root.userData.source=recipe.source;
 const flat=!!p.flat,inner=!!p.inside,black=mat('#180e15'),red=mat('#a40e22'),white=mat('#fbf3dc');
 const body=pieces[0].points,sleeve=pieces[short?2:4].points;
 const span=(points,i)=>Math.max(...points.map(a=>a[i]))-Math.min(...points.map(a=>a[i]));
 const H=span(body,1)*(short?.005:.0095)*p.length,top=1.95;
 const half=span(body,0)*(short?.0086:.0099)*p.width;
 const head=span(sleeve,0)*.00495*p.sleeve;
 const reach=(span(sleeve,1)+(short?0:span(pieces[10].points,1)))*(flat?.00935:.0118);
 const start=short?half:half*Math.abs(body[3][0]-body[0][0])/span(body,0),shoulder=.045;
 const opening=short?.099:.108;
 const seam=short?head/H:(body[4][1]-body[0][1])/span(body,1)*p.sleeve;
 const surf=(side,back,u,v,lining=0)=>{
  const sign=back?-1:1,spread=inner&&!back?.22*v:0;
  const t=Math.min(1,v/seam),fall=Math.max(0,(v-seam)/(1-seam));
  const radius=start+(half-start)*fall;
  const phi=u*PI/2;
  const neck=Math.sqrt(Math.max(0,1-(u*start/opening)**2));
  const lift=(1-t)**2;
  const x=flat?u*radius:radius*sin(phi)*(.81+.19*t)+.007*fall*sin(PI*4*u);
  const z=flat?.014:(.21+.086*fall)*cos(phi)*Math.sqrt(1-lift)+.102*neck*lift+.085*sin(PI*t)*u**4;
  const gap=back?0:(.009+spread)*(1-u);
  return [side*(x+gap-lining*sin(phi)),top-H*v-lift*(shoulder*u*u+neck*(back?.048:.116))+.006*fall*sin(PI*2*u),sign*(z-lining*(flat?1:cos(phi))+(flat?0:.008*fall*sin(PI*4*u)*cos(phi)))];
 };
 const line=(fn,n=48)=>Array.from({length:n+1},(_,i)=>fn(i/n));
 const panelMat=(part,back)=>plateMaterial(short,part,back,p.refresh);
 const hanger=[];
 for(const side of [-1,1]){
  for(const back of [false,true]){
   const idx=(side===1?1:0)+(back&&!short?2:0);
   const at=(u,v)=>surf(side,back,u,v);
   panel(root,pieces[idx].name+(short&&back?'背':''),panelMat('body',back),48,64,at);
   if(!short)panel(root,pieces[12+idx].name,panelMat('lining',back),48,64,(u,v)=>surf(side,back,u,v,.0028));
   cord(root,line(u=>at(u,1)),.003,short?black:red);
   cord(root,line(v=>at(0,v)),back?.0016:.009,back?white:black);
   if(!back&&!short)beadLine(root,line(v=>{const [x,y,z]=at(0,v);return [x+side*.006,y,z+.008]},145),.003,white);
   const collar=line(u=>at(u*opening/start,0));
   cord(root,collar,.009,black);
   if(!short)beadLine(root,collar.map(([x,y,z])=>[x,y+.003,z+(back?-1:1)*.008]),.0023,white);
   for(let i=0;i<24;i++)hanger.push(at((i+.5)/24,1));
   // Both halves of a sleeve share the exact sampled armhole boundary.
   const arm=(u,v)=>{
    const a=PI*u,dir=back?-1:1;
    const [x,y,z]=at(1,u*seam),ease=1-(1-v)**5;
    const radius=head*(1-.12*v)/PI*1.49;
    const cx=flat?start+reach*v:.324+.025*v;
    const cy=flat?top-shoulder-head/2:top-.126-reach*v;
    const tx=cx+(flat?0:radius*cos(a)),ty=cy+radius*cos(a)*(flat?1:.085);
    return [x*(1-ease)+side*tx*ease,y*(1-ease)+ty*ease,z*(1-ease)+dir*(flat?.004:radius*sin(a))*ease];
   };
   const armName='AtayalSleeve'+(back?'Back':'Front')+(side>0?'R':'L');
   panel(root,armName,panelMat('sleeve',back),32,52,arm);
   cord(root,line(u=>arm(u,1)),.0045,black).name=armName;
  }
  if(short)continue;
  // Piping follows both front edges, with a narrow green inset beside the beads.
  cord(root,line(v=>{const [x,y,z]=surf(side,false,0,v);return [x+side*.003,y,z+.01]}),.0016,mat('#287450'));

  const metal=mat('#906538');metal.metalness=.6;metal.roughness=.33;
  for(let j=0;j<8;j++){
   const [x,y,z]=surf(side,false,(j+.65)*opening/start/8,0);
   const outer=surf(side,false,(j+.65)*opening/start/8,.21);
   const depth=flat?.024:Math.max(z+.045,outer[2]+.008);
   const end=[x*1.02,y-.049,depth];
   const chain=line(v=>[x*(1+.02*v),y-.049*v,z+(depth-z)*Math.sqrt(v)],8);
   cord(root,chain,.0015,black);
   chain.forEach((q,i)=>mesh(root,new T.SphereGeometry(.0038,8,5),i%2?white:black,...q));
   mesh(root,new T.SphereGeometry(.0095,12,9),metal,...end);
   mesh(root,new T.TorusGeometry(.004,.0016,6,10),metal,end[0],end[1]+.01,end[2]);
   mesh(root,new T.BoxGeometry(.012,.002,.005),black,end[0],end[1]-.003,end[2]+.007);
  }
  for(const [i,v] of [.045,.37,.595].entries()){
   if(!inner){
    const [x,y,z]=surf(side,false,0,v);
    cord(root,[[x,y-.012,z+.011],[0,y,z+.016],[-x,y+.012,z+.011]],.0022,red);
   }
   const pts=line(t=>{
    const [x,y,z]=surf(side,false,t*[.69,.72,.58][i],v+t*[.45,.296,.224][i]);
    return [x,y,z+.014];
   });
   cord(root,pts,.004,red);
   const [x,y,z]=pts.at(-1);
   for(let j=0;j<24;j++)cord(root,[[x,y,z],[x+side*.008+.01*cos(j),y-.025,z+.008],[x+side*.02+.018*cos(j),y-.051+.004*sin(j),z+.012+.009*sin(j)]],.0026,j%2?red:black);
  }
 }
 if(!short)fringe(root,{...p,hanger});
}
