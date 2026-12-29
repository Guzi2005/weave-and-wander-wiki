import * as T from '../vendor/three/build/three.module.js';
import {atayalRecipe} from '../experience/flat-cut/atayal.js';
import {seediqRecipe} from '../experience/flat-cut/seediq.js';
const {sin,cos,PI,sqrt,max,min,abs}=Math,tau=2*PI;
const lerp=(a,b,t)=>a+(b-a)*t;
const clamp=t=>max(0,min(1,t));
function smooth(t){t=clamp(t);return t*t*(3-2*t)}
const line=(fn,n=48)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const fabrics=new Map();

async function weaveImage(key){
   const canvas=document.createElement('canvas');
   if(key==='seediq-fold'){
     const [back,front]=await Promise.all(['seediq-back','seediq-front'].map(weave));
     if(!front||!back)throw Error('Missing shoulder panel');
     canvas.width=front.width;canvas.height=2*front.height;
     const ctx=canvas.getContext('2d');
     ctx.translate(0,front.height);
     ctx.drawImage(front,0,0);
     ctx.scale(1,-1);
     ctx.drawImage(back,0,0,front.width,front.height);
     return canvas;
   }
   const img=new Image();
   img.src='/assets/research/nmp-oceania/weaves/'+key+'.webp';
   await img.decode();
   canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
   canvas.getContext('2d').drawImage(img,0,0);
   return canvas;
}
// Keep decoded pixels across slider changes, but textures are disposable per model.
// A canvas also lets the GLB exporter embed the same cloth seen in the viewport.
function weave(key){
 if(!fabrics.has(key))fabrics.set(key,weaveImage(key).catch(()=>{fabrics.delete(key);return null}));
 return fabrics.get(key);
}
export function plateMaterial(short,part,back=false,refresh){
 const reverse=part==='lining'||part==='underSleeve',arm=part==='sleeve'||part==='underSleeve';
 const key=part==='fold'?'seediq-fold':(short?'seediq':'atayal')+'-'+(arm?'sleeve':back&&!(short&&reverse)?'back':'front')+(reverse?'-inside':'');
 const m=new T.MeshStandardMaterial({name:key,side:T.DoubleSide,roughness:.96,color:reverse?'#dbcec0':short?'#73353e':'#ad2139'});
 if(typeof document==='undefined')return m;
 const source=weave(key);
 let disposed=false;
 m.addEventListener('dispose',()=>{disposed=true});
 m.ready=source.then(canvas=>{
   if(!canvas||disposed)return false;
   const map=new T.CanvasTexture(canvas);
   map.name=key;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
   m.color.set(0xffffff);m.map=map;m.bumpMap=map;m.bumpScale=.00032;
   m.needsUpdate=true;refresh?.();return true;
 });
 return m;
}

// The scale bars on plates 3 (long) and 1 (short) span about 132 pixels.
// Work in the wardrobe's units, keeping plate ratios separate from avatar ease.
export function coatBlock(short,p){
 const H=(short?.51:1.004)*p.length,W=(short?.36:.31)*p.width;
 const neck=short?.09:.102;
 const drop=short?.002:.016;
 const arm=min(H*.736,(short?.254:.266)*p.sleeve);
 const reach=short?.528:.488;
 const flat=!!p.flat,open=!!p.inside,top=1.95;
 const neckU=neck/W;
 const depth=b=>short?(b?.066:.105):(b?.067:.132);
 const lip=(b,u)=>{
   const q=min(1,u/neckU);
   return depth(b)*sqrt(max(0,1-q*q))*(short||b?1:1-.27*q);
 };
 const seam=(b,u,v)=>{
   const n=lip(b,u)/H;
   return v+n*(1-smooth(v/.5));
 };
 const frontGap=short?.007:.006;
 const surface=(s,b,u,v)=>{
   const sign=b?-1:1,t=seam(b,u,v);
   const q=clamp(v*H/arm),below=clamp((v*H-arm)/(H-arm));
   const shoulder=1-smooth(q);
   const fall=below*below*(2-below);
   const extension=short?0:.036*p.width*fall;
   const a=u*PI/2,waist=sin(PI*below);
   const gap=b?0:frontGap*(1-u)*(1-shoulder*smooth(u/neckU));
   const height=top-H*t-drop*u*u*shoulder-.004*sin(u*PI)*sin(PI*v);
   let x,z,y=height;
   if(flat){
     x=(W+extension)*u+gap;
     z=.005*(1-.4*u)+.002*sin(11*u+v)*sin(PI*u);
     z*=1-shoulder*smooth(u/neckU);
     z*=1-smooth(q)*u**8;
     y+=.005*u*u*below;
   }else{
     const size=1+.58*(p.width-1);
     const rx=(short?.218:.212)*size+(short?.006:.082)*fall-.012*waist;
     const rz=(b?.158:.178)*size+(short?.003:.066)*fall+.009*sin(PI*q);
     const drape=.004*sin(PI*u*6+.45*v)+.008*sin(PI*u*4-.6*v);
     const radial=drape*(.25+fall)*sin(PI*u);
     const shoulderX=p.wear?(u<neckU?.123*u/neckU:lerp(.123,.241,(u-neckU)/(1-neckU))):u*W*.79;
     const ease=sin(PI*q/2)**.76;
     x=lerp(shoulderX,(rx+radial)*sin(a),ease)+gap;
     const n=sqrt(max(0,1-(u/neckU)**2));
     z=(rz+radial)*cos(a)*ease+.105*n*(1-ease)+.082*sin(PI*q)*u**5;
     if(p.wear){
       // The profile mannequin has a broad oval neck and a raised waistband.
       // Provide ease around both without changing the laid-out pattern.
       const skirt=smooth((1.83-y)/.54);
       const hip=max(0,1.31-y);
       const minX=.211+skirt*(.096+.091*hip)*(short?smooth((1.54-y)/.23):1);
       const minZ=.154+skirt*(.083+.085*hip)*(short?smooth((1.54-y)/.23):1);
       x=max(x,minX*sin(a));
       const chest=.152+.007*sin(PI*q);
       const headEase=.128+(.204-.128)*smooth((1.952-y)/.119);
       const neckZ=chest*sqrt(max(0,1-(x/headEase)**2));
       z=max(z,minZ*cos(a)*ease,neckZ*min(1,q*12+n*3));
       if(!v&&u>=neckU)z=0;
     }
     y-=.034*u*u*shoulder+.008*sin(PI*u)*fall+.007*sin(PI*u*3)*below;
   }
   if(!b&&open&&s>0){
     // Roll back each front around a diagonal fold, exposing the reverse.
     const fold=(.016+.48*smooth(v/.84))*W;
     const d=max(0,fold-u*W);
     const turn=smooth(v/.17)*smooth(d/.029);
     x+=1.88*d*turn;
     z+=turn*(.019+.13*d)+.012*sin(PI*smooth(d/.05));
     y+=turn*d*.22;
   }
   return [s*x,y,sign*z];
 };
 const sleeve=(s,b,u,v)=>{
   const [ax,ay,az]=surface(s,b,1,u*arm/H);
   const sign=b?-1:1,arc=PI*u;
   const taper=short?1:1-.215*v;
   if(flat){
     return [ax+s*reach*v,ay-.015*v+(u-.5)*arm*(1-taper),
       az*(1-v)+sign*(.005+.002*sin(13*v))*sin(arc)*v];
   }
   const bend=1-(1-v)**6,r=arm/PI*taper*(1+.09*sin(PI*v));
   const cx=p.wear?.307+.013*v+.036*sin(PI*v):.305+.069*v+.022*sin(PI*v)+.075*(p.width-1);
   const cy=top-.121-(p.wear?.613:reach)*v+.012*sin(PI*v);
   const cuff=.003*sin(arc*6)*v;
   const x=cx+(r+cuff)*(p.wear?1.09:1)*cos(arc)*.977+.004*sin(15*v)*sin(arc);
   const y=cy+(r+cuff)*cos(arc)*.207;
   const z=sign*(r+cuff)*(p.wear?1.26:1)*sin(arc)+.042*v*v;
   return [lerp(ax,s*x,bend),lerp(ay,y,bend),lerp(az,z,bend)];
 };
 return {surface,sleeve,neckU,seam,H,W,arm,reach,top};
}

export function cutCoat(root,p,short,{panel,cord,mesh,mat,fringe,beadLine}){
 const recipe=short?seediqRecipe():atayalRecipe(),pieces=recipe.pieces;
 root.userData.source=recipe.source;
 const {surface,sleeve,neckU,seam,H,arm}=coatBlock(short,p);
 const black=mat('#160f18'),green=mat('#42733b'),rose=mat('#e87e92'),red=mat('#bb1129'),white=mat('#fff1dd');
 const materials=new Map();
 function cloth(part,b){
   const key=part+(part==='sleeve'||part==='underSleeve'||short&&part==='lining'?'':b?'B':'F');
   if(!materials.has(key)){
     const material=plateMaterial(short,part,b,p.refresh);
     material.side=T.FrontSide;
     materials.set(key,material);
   }
   return materials.get(key);
 }
 // Opposite winding on the same surface: no z-fighting and no loose inner shell.
 function fabric(name,inside,face,lining,n,m,fn,flip,uv){
   const a=panel(root,name,face,n,m,fn);
   const g=a.geometry;
   const wind=geo=>{
     const idx=geo.index.array;
     for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+1]]=[idx[i+1],idx[i]];
     geo.computeVertexNormals();
   };
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)g.attributes.uv.setXY(j*(n+1)+i,...uv(i/n,j/m));
   if(flip)wind(g);
   const reverse=g.clone();wind(reverse);
   const inner=mesh(root,reverse,lining);
   inner.name=inside;
   if(p.wear&&name.startsWith('AtayalSleeve')){
     const weights=Float32Array.from({length:(n+1)*(m+1)},(_,i)=>smooth(Math.floor(i/(n+1))/m/.46));
     a.userData.sleeveEase=inner.userData.sleeveEase=weights;
   }
 }
 const hanger=[];
 for(const s of [-1,1])for(const b of [false,true]){
   const idx=(s>0?1:0)+(b&&!short?2:0),dir=b?-1:1;
   const at=(u,v)=>surface(s,b,u,v);
   const armAt=(u,v)=>sleeve(s,b,u,v);
   const name=pieces[idx].name+(short&&b?'背':'');
   const sleeveName='AtayalSleeve'+(b?'Back':'Front')+(s>0?'R':'L');
   const n=72,m=80;
   // Shared rows on the armhole. The neckline is cut out of the weave, so
   // the horizontal registers stay level instead of bowing around the neck.
   const across=u=>u<1/3?neckU*sin(PI*1.5*u):lerp(neckU,1,(u-1/3)*1.5);
   const sideAt=v=>v<=.4?v/.4*arm/H:lerp(arm/H,1,(v-.4)/.6);
   fabric(name,short?name+'内面':pieces[12+idx].name,cloth('body',b),cloth('lining',b),
     n,m,(u,v)=>at(across(u),sideAt(v)),s===dir,(u,v)=>[across(u),1-seam(b,across(u),sideAt(v))]);
   fabric(sleeveName,'Inside'+sleeveName,cloth('sleeve',b),cloth('underSleeve',b),
     32,60,armAt,s!==dir,(u,v)=>[b?1-u:u,1-v]);
   cord(root,line(u=>armAt(u,1),32),.00165,red).name='AtayalSleeveEdge'+(s>0?'R':'L');
   cord(root,line(v=>armAt(1,v)),.0011,red).name='AtayalSleeveJoin'+(s>0?'R':'L');
   cord(root,line(u=>at(u,1),n),.0018,red).name='Folded hem';
   if(b){
     cord(root,line(v=>at(0,v)),.0018,red).name='Centre back seam';
     if(!short&&s===1)beadLine(root,line(v=>{const [x,y,z]=at(0,v);return [x,y,z-.0018]},202),.002,white);
   }
   const collar=u=>at(nearNeck(u),0);
   function nearNeck(u){return neckU*sin(PI*u*.5)}
   // A bound edge is a strip folded around the cut, not a thick round pipe.
   const width=short?.009:.015;
   function bound(path,divisions,label){
     const boundary=(u,d,z)=>{
       const a=path(max(0,u-.001)),b1=path(min(1,u+.001)),c=path(u);
       const dx=(b1[0]-a[0])*s,dy=b1[1]-a[1],size=max(1e-8,Math.hypot(dx,dy));
       return [c[0]+s*dy/size*d,c[1]-dx/size*d,c[2]+z*dir];
     };
     panel(root,label,black,divisions,4,(u,v)=>boundary(u,width*(v-.23),.002+.001*sin(PI*v)));
     cord(root,line(path,divisions),.004,black);
     if(short)return;
     cord(root,line(u=>boundary(u,width*.17,.004),divisions),.0011,green);
     cord(root,line(u=>boundary(u,width*.58,.004),divisions),.0011,rose);
     beadLine(root,line(u=>boundary(u,width*.82,.004),label==='Neck binding'?48:Math.ceil(H/.004)),.00205,white);
   }
   bound(collar,40,'Neck binding');
   if(!b)bound(u=>at(0,1-u),90,'Front binding');
   if(!short){
     for(let i=0;i<20;i++)hanger.push(at((i+.5)/20,1));
     if(!b)decorate(root,p,s,at,collar,neckU,H,{cord,mesh,mat,beadLine,red,black,white});
   }
 }
 if(!short)fringe(root,{...p,hanger});
 root.ready=Promise.all([...materials.values()].map(m=>m.ready)).then(values=>values.every(v=>v!==false));
}

function decorate(root,p,s,at,collar,neckU,H,{cord,mesh,mat,beadLine,red,black,white}){
 const bronze=mat('#a37c45');bronze.metalness=.62;bronze.roughness=.34;
 const light=[],dark=[];
 // Plate 15: white loops support paired lower strands of black and white
 // beads. Each small bell has a suspension eye and a dark slit in the shell.
 for(let i=0;i<8;i++){
   const u=(i+.5)/8,a=collar(u),d=.052+.004*sin(i*2.4);
   const x=a[0]+s*.009,y=a[1]-d;
   const z=max(a[2],at(neckU*sin(u*PI/2),d/H)[2])+.014;
   for(const side of [-1,1]){
     const b=collar(u+side*.054);
     const strand=t=>[lerp(b[0]+s*.008,x,t),lerp(b[1]-.007,y+.009,t),lerp(b[2]+.005,z,sqrt(t))];
     const n=max(9,Math.round(Math.hypot(x-b[0],y+.015-b[1],z-b[2])/.004));
     for(let j=0;j<=n;j++){
       const k=n-j;
       (k<3||k>4&&k<8?dark:light).push(strand(j/n));
     }
     cord(root,line(strand,8),.00085,black);
   }
   mesh(root,new T.TorusGeometry(.0034,.0011,6,10),bronze,x,y+.008,z);
   mesh(root,new T.SphereGeometry(.0076,14,10),bronze,x,y,z).name='Brass bell';
   mesh(root,new T.TorusGeometry(.0075,.00045,5,16),bronze,x,y,z).rotation.x=PI/2;
   cord(root,line(t=>[x+.001*sin(3*i),y-.007*sin(t*1.45),z+.00755*cos(t*1.45)],7),.00069,black);
 }
 beadLine(root,light,.00215,white);beadLine(root,dark,.00215,black);
 // Three cross fastenings. Keep the ties separate from the woven pattern.
 for(const [i,v] of [.046,.39,.61].entries()){
   const [x,y,z]=at(0,v);
   if(!p.inside)cord(root,[[x*1.38,y+.016,z+.006],[0,y,z+.01],[-x*1.38,y-.016,z+.01]],.0032,red);
   const reach=[.72,.74,.62][i],end=[.49,.645,.838][i];
   const path=t=>{
     if(p.inside){
       const a=at(0,v),under=at(0,lerp(v,end,t));
       return [a[0]+s*(.026*sin(PI*.74*t)+.028*t),a[1]-H*(end-v)*t,max(a[2],under[2])+.012+.028*sin(t*PI/2)];
     }
     const u=reach*(.72*t+.28*t*t);
     // Trace the cloth by height, including the cutout near the neckline.
     const target=lerp(y,at(reach,end)[1],t);
     let lo=0,hi=1;
     for(let j=0;j<14;j++){
       const mid=(lo+hi)/2;
       if(at(u,mid)[1]>target)lo=mid;else hi=mid;
     }
     const a=at(u,(hi+lo)/2);
     return [a[0],a[1],a[2]+.007+.004*sin(PI*t)];
   };
   cord(root,line(path),.00365,red).name='Braided red tie';
   const [tx,ty,tz]=path(1);
   for(let j=0;j<26;j++){
     const phi=j*2.4,r=.017*sqrt((j+1)/26),h=.042+.009*sin(9*j);
     const filaments=t=>[tx+s*(.019*t*t+r*cos(phi)*sin(2*t)),ty-h*t,tz+.004*t+r*sin(phi)*sin(2*t)];
     cord(root,line(filaments,5),.00195,j%7<3?black:red);
   }
   mesh(root,new T.SphereGeometry(.006,8,6),red,tx,ty,tz);
 }
}
