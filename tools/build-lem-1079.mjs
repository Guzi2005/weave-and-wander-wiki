// node tools/build-lem-1079.mjs. Metres, Y up, +Z towards front.
// Based on LEM PAD 1079/1 and 1079/2, LIMIS 815781371 and 815788033.
// Only the lengths and widths are measured. No source image enters a material.
import sharp from 'sharp';
import {writeFile} from 'node:fs/promises';
import {Vector3 as V, CatmullRomCurve3} from '../public/vendor/three/build/three.module.js';
import {drape} from './lem-drape.mjs';
import {garment} from './lem-glb.mjs';
const {PI,sin,cos,exp,abs,min,max,hypot}=Math, tau=2*PI;
const bell=x=>exp(-x*x), lerp=(a,b,t)=>a+(b-a)*t;
const mm=(v,a,b)=>min(b,max(a,v));
const rgb=hex=>hex.match(/../g).map(c=>parseInt(c,16));
const linear=hex=>rgb(hex).map(x=>(x/255)**2.2);
const materialCache=new Map();
let seed=327;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
// A repeat comprises two groups, each with 120 nominal warp ends. The
// grey/yellow broken lines change sides within a pick sequence. Keep them
// separate from the brighter pair bordering the dark stripe. The draft
// and pick counts are inferred from the close views, not museum data.
function stripe(x,y){
 const yellow=x>=.5,local=(x*2%1-.5)*120,u=abs(local);
 const alternate=n=>Math.floor(n)%2===0;
 const red='ad233f',violet='77496c';
 const ground=alternate(x*120)?'8a3231':'365447';
 // Grey strands in the recesses, short straw floats on the two shoulders.
 function mixed(axis){
   const phase=tau*(y*14+.058*sin(tau*y*9+axis)+(local>0?.5:0)+axis*.17);
   const across=u-axis-.26*sin(phase);
   const glint=cos(phase+across*2.7);
   return abs(across)<.43&&glint>.04?(glint>.63?'ffda6b':'b48138'):
     abs(across)<.67?(glint>-.5?'756b68':'473f41'):'503a44';
 }
 if(yellow){
   if(u<1.9)return alternate(Math.floor(x*240)+y*96)?'423e39':'783b35';
   if(u<3.3)return mixed(2.6);
   if(u<5.1)return red;
   if(u<6.55)return alternate(y*96+u*2)?'ffce3a':'e4aa28';
 }else{
   if(u<1.45)return red;
   if(u<2.95)return mixed(2.2);
   if(u<5.7)return violet;
 }
 // The outer bands reverse the roles of red and violet in the two groups.
 const center=yellow?17.4:19,edge=abs(u-center);
 if(edge<1.42)return yellow?red:violet;
 if(edge<2.93)return mixed(center+(u>center?2.18:-2.18));
 if(edge<5.56)return yellow?violet:red;
 return ground;
}
const apronRows=[.207,.382,.559,.737,.907];
const dividers=[.112,.29,.47,.648,.823,.981];
function apronColor(t){
 const line=dividers.reduce((p,r)=>abs(r-t)<abs(p-t)?r:p);
 const d=abs(t-line);
 if(d<.024)return d<.003?'314579':d<.006?'495d77':d<.009?'466660':d<.012?'5f344a':'476758';
 return dividers.filter(y=>t>y).length%2?'763447':'496856';
}
async function fabric(type){
 if(materialCache.has(type))return materialCache.get(type);
 const w=type==='stripe'?1920:512,h=type==='panel'?3072:384;
 const buf=Buffer.alloc(w*h*3),normal=Buffer.alloc(buf.length),palette=new Map();
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const u=i/w,t=j/h;
   const x=tau*(i/(type==='stripe'?8:4)+.045*sin(j*.26));
   const y=tau*(j/4+.045*cos(i*.21));
   const phase=cos(x*.5)*cos(y*.5);
   const warp=phase>0;
   const name=type==='stripe'?stripe((1+u+.00045*sin(j*.34)*sin(i*.23))%1,t):type==='panel'?apronColor(t):
     type==='waist'?(Math.floor(t*12)%2?'79342f':'35503b'):
     type==='patch'?(abs(t-.4)<.132?'c59f9c':'582e37'):'e6ddc9';
   if(!palette.has(name))palette.set(name,rgb(name));
   const base=palette.get(name),k=3*(j*w+i);
   const grain=(type==='stripe'?1.01:1)+.19*cos(warp?x:y)+.23*phase+(random()-.5)*.54+.04*sin(x*.09);
   for(let c=0;c<3;c++){
     const color=type==='panel'&&warp?lerp(base[c],[42,52,104][c],.31):base[c];
     buf[k+c]=mm(color*grain+(type==='patch'?25*sin((x+y)*.5):0),0,255);
   }
   normal[k]=128+(warp?48:15)*sin(x);normal[k+1]=128+(warp?15:48)*sin(y);normal[k+2]=243;
 }
 const image=b=>sharp(b,{raw:{width:w,height:h,channels:3}}).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toBuffer();
 const result=[await image(buf),await image(normal)];
 materialCache.set(type,result);return result;
}
for(const part of [1,2,0]){
 const {json,view,mesh,encode}=garment(1079);
 json.asset.generator='W&W Wiki / LEM PAD 1079';
 json.asset.extras={part,metres:true,measurements:part===1?['94x298 cm']:part===2?['67x108 cm']:['94x298 cm','67x108 cm'],
   estimates:'Waist, folds, repeats, hidden motifs and tie paths reconstructed from the mounted views.'};
 const texture=b=>json.textures.push({source:json.images.push({bufferView:view(b),mimeType:'image/jpeg'})-1})-1;
 async function material(type,name){
   const [a,n]=await fabric(type);
   return json.materials.push({name,doubleSided:true,pbrMetallicRoughness:{baseColorTexture:{index:texture(a)},metallicFactor:0,roughnessFactor:.93},normalTexture:{index:texture(n),scale:.53}})-1;
 }
 function surface(name,mat,n,m,point,uv){
   const pos=[],idx=[],tex=[],colors=[];
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
     const u=i/n,t=j/m;
     const p=point(u,t);
     pos.push(...p.toArray());tex.push(...uv(u,t));
     if(name.startsWith('Gathered')||name.startsWith('Wool panel')){
       const edge=point(u-.014,t).lerp(point(u+.014,t),.5);
       const depth=edge.sub(p).dot(new V(p.x,0,p.z).normalize());
       const light=mm(1.16-24*max(0,depth),.3,1.13);
       colors.push(light,light,light);
     }
     if(i<n&&j<m){const k=(n+1)*j+i;idx.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)}
   }
   mesh(name,mat,pos,idx,tex,colors);
 }
 if(part!==2){
   const wool=await material('stripe','Paired yellow and purple warp stripes');
   const band=await material('waist','Crosswise red and green waistband'),patch=await material('patch','Plum splice');
   const N=660,M=76;
   const row=drape({columns:N,count:30,width:2.98,length:.915,rx:.11,rz:.086,
     opening:.125,front:.7,low:[.136,.08],step:.006,bound:part===0});
   const levels=new Map();
   function cloth(u,t){
     if(!levels.has(t))levels.set(t,row(t));
     const ring=levels.get(t);
     const column=(u+1)%1*N,i=Math.floor(column);
     const p=ring[i].clone().lerp(ring[(i+1)%N],column-i);
     return p;
   }
   const mapping=(u,t)=>[(u-.5)*11+.568,14*t];
   surface('Gathered skirt · 298 cm hem',wool,N,M,cloth,mapping);
   surface('Turned hem',wool,N,3,(u,t)=>{const p=cloth(u,1-.023*t);p.x*=.995;p.z*=.995;return p},(u,t)=>mapping(u,1-.023*t));
   for(const [i,[a,b]] of [[-PI,.32],[.32,1.42],[1.42,PI]].entries()){
     surface('Belt '+(i+1),i===1?patch:band,128,9,(u,t)=>{
       const angle=lerp(a,b,u),p=new V(.11*sin(angle),.915+.0024*sin(4*angle+.3),.086*cos(angle));
       const lift=.0012*sin(PI*t)+.0004*sin(44*angle);
       return p.add(new V(lift*sin(angle),.025*(1-t),lift*cos(angle)));
     },(u,t)=>[u*(b-a)*2,t]);
   }

 }
 if(part!==1)await apron();
 const bytes=encode();
 console.log('part',part,bytes.length);
 await writeFile('public/assets/models/lem_pad_1079_'+(part||'set')+'.glb',bytes);
 async function apron(){
   seed=327;
   const ground=await material('panel','Green and wine wool with blue guards'),tie=await material('tape','Ivory cloth tape');
   const top=part===0?.929:.67;
   // 5 staggered rows. Edge flowers follow the two narrow returns visible
   // behind the mannequin. Colours in concealed folds are estimates.
   const schemes={b:'1f5ea5',y:'f4cb46',g:'627f3f',p:'ac3b79',r:'d1371a'};
   const pattern=[
    ['p','G','b','y','G','g','B','b','g','P'],
    ['b','r','p','o','b','P','r','p','r','b'],
    ['P','g','y','g','B','b','G','y','G','p'],
    ['g','r','b','o','p','r','P','b','r','G'],
    ['b','b','G','y','B','g','b','G','g','y']
   ];
   function point(u,t){
     const a=(u-.5)*4.8;
     const hip=1-exp(-9*t),release=1-exp(-t*41);
     const f=a+.035*sin(4*a+4*t)*t+.029*sin(7*a-2*t)*hip;
     const fine=(.009*sin(53*a+.5*cos(19*a))+.005*sin(32*a))*exp(-13*t);
     const dip=(x,w)=>bell((a-x)/w);
     const fold=-.035*dip(.22-.23*t,.093)-.019*dip(-.61-.3*t,.085)-.014*dip(.91+.24*t,.09);
     const r=(fine+fold+.007*cos(a*8-2*t)+.006*sin(a*11+t*5))*release+.007*min(t*35,1);
     const width=.119+.058*hip+.046*t,depth=.100+.056*hip+.055*t;
     const expand=1+(widthFactor-1)*t*t;
     return new V(expand*(width+r)*sin(f),top-.022-.648*t+.003*sin(4*a-.6+t*5)+.0025*sin(9*a+2*t)*t+.016*t**3*sin(a)**2,
       expand*(depth+r)*cos(f)+.014*hip+.008*t);
   }
   // Match the measured width along the curved lower edge.
   let widthFactor=1;
   for(let pass=0;pass<4;pass++){
     let length=0;
     for(let i=1;i<=334;i++)length+=point(i/334,1).distanceTo(point((i-1)/334,1));
     widthFactor*=1.08/length;
     if(pass===3)console.log('apron hem',length,widthFactor);
   }
   const n=334,m=112;
   surface('Wool panel · five floral registers',ground,n,m,point,(u,t)=>[u*7,t]);
   function waistband(u,t){
     const p=point(u,0),a=(u-.5)*4.8,h=.0015+.0009*cos(7*t+5*a);
     return p.add(new V(h*sin(a),.022*(1-t),h*cos(a)));
   }
   surface('White waistband',tie,240,10,waistband,(u,t)=>[u*7,t*.4]);
   for(const end of [0,1])surface('Turned selvage '+end,ground,4,m,(u,t)=>{
     const p=point(end+(1-2*end)*.009*u,t);return p.addScaledVector(new V(p.x,0,p.z).normalize(),-.0011);
   },(u,t)=>[.07*u,t]);
   // A single indexed strip runs from each waistband seam through the
   // half-knot to the free end. Coordinates in mm, seen from behind.
   // Each key also gives the compressed tape width and the material roll.
   function tape(end,keys){
     const seam=t=>waistband(end,t),path=[seam(.5),...keys.map(([x,y,z])=>new V(-x,top*1000-y,-z).multiplyScalar(.001))];
     const guide=[[0,0,0,22,0],...keys];
     const curve=new CatmullRomCurve3(path),last=path.length-1;
     const steps=16,rows=last*steps,across=10,back=new V(0,0,-1);
     const frames=[];
     // Parallel transport keeps the two edges ordered when the tape
     // briefly points into the knot. Ease the roll over each span.
     let side=seam(1).sub(seam(0)).normalize(),length=0;
     for(let i=0;i<=rows;i++){
       const p=curve.getPoint(i/rows),tangent=curve.getTangent(i/rows);
       if(i)length+=p.distanceTo(frames[i-1].p);
       side=side.clone().addScaledVector(tangent,-side.dot(tangent)).normalize();
       frames.push({p,tangent,side,length});
     }
     let angle=0;
     for(let j=0;j<last;j++){
       const e=frames[(j+1)*steps],target=e.tangent.clone().cross(back).normalize();
       let delta=Math.atan2(e.tangent.dot(e.side.clone().cross(target)),e.side.dot(target))-angle;
       delta-=PI*Math.round(delta/PI);
       for(let k=j?1:0;k<=steps;k++){
         const frame=frames[j*steps+k],q=k/steps,f=q*q*(3-2*q);
         const value=i=>lerp(guide[j][i],guide[j+1][i],f);
         frame.axis=frame.side.clone().applyAxisAngle(frame.tangent,angle+delta*f+value(4));
         frame.normal=frame.tangent.clone().cross(frame.axis);
         frame.width=value(3)*.001;
       }
       angle+=delta;
     }
     const frame=t=>frames[Math.round(rows*t)];
     surface('Twisted tape · '+(end?'short underpass':'long crossing'),tie,across,rows,(u,t)=>{
       if(!t)return seam(u);
       const {p,axis,normal,length,width,tangent}=frame(t);
       const edge=abs(2*u-1),hem=bell((frames.at(-1).length-length)/.0025);
       const fold=.082*width*cos(u*tau+sin(length*57))+.00042*sin(4*PI*u+length*91);
       return p.clone().addScaledVector(axis,(u-.5)*width*(1-.065*hem*edge**4))
         .addScaledVector(normal,fold+.00056*(edge**8+hem))
         .addScaledVector(tangent,-hem*.0019*edge**4);
     },(u,t)=>[u*.23,frame(t).length*16]);
   }
   // The left-hand end in the reverse photograph hangs slightly lower.
   tape(0,[
     [70,10,84,17,-.23],[50,9,94,12,-.7],[30,11,101,11,-.14],[12,12,105,10,.2],
     [5,10,107,10,.24],[0,4,114,9,.16],[-6,8,122,12,-.12],[-14,16,122,13,-.2],
     [-17,23,117,10,.33],[-19,34,119,12,.92],[-28,63,130,13,1.13],
     [-39,110,143,14,2.3],[-47,160,148,15,3.12],[-47,210,152,17,3.38],
     [-45,258,157,16,4.1],[-48,299,159,13,5.04],[-51,337,161,17,6.08],[-52,350,162,18,6.23]
   ]);
   tape(1,[
     [-70,12,84,16,.22],[-51,10,95,14,.19],[-32,10,103,11,.6],[-15,10,107,9,.1],
     [-7,15,108,9,.22],[0,20,114,9,.22],[6,15,121,11,.14],[10,6,122,12,.36],
     [15,1,121,10,.63],[22,-2,122,10,.75],[31,4,125,11,.46],
     [44,23,127,11,.3],[62,62,131,12,.54],[76,112,136,14,.31],
     [84,168,139,13,.53],[86,208,141,14,1.14],[78,248,146,15,1.95],
     [72,297,151,17,2.88],[73,332,154,17,3.21]
   ]);
   const wool=json.materials.push({name:'Inlaid wool floats',doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.95}})-1;
   // Half-repeat from the equator outwards. Four isolated centre
   // islands, a bridge, two split lobes and three detached crown cells.
   const blocks=[
     [[-4.55,-3.51],[-1.41,-.39],[.39,1.41],[3.51,4.55]],
     [[-3.1,-.56],[-.66,.66],[.56,3.1]],
     [[-4.47,-2.31],[-2.35,-.29],[.29,2.35],[2.31,4.47]],
     [[-4.38,-2.36],[-2.32,-.36],[.36,2.32],[2.36,4.38]],
     [[-2.39,-1.26],[-.58,.58],[1.26,2.39]]
   ];
   // One character per horizontal pick. A white float is yarn, not a
   // highlight. Use distinct patterns for inner and outer parts of a lobe.
   const yarns={
     B:['173465','285891','5990c6','95b7dd','bdcfe6','fff9ec'],
     P:['822050','ad3771','d376a2','e6a0ba','f3c5d3','fff6df'],
     G:['415e25','659132','a6c545','f4d14c','ecd193','ffedbd'],
     o:['9d231e','cf3d17','ee8325','e8aa43','e8c58b','ffe4ab']
   };
   const picks={
     B:['50005','00000','11122','25334','44444'],
     P:['50005','11111','13333','33533','33332'],
     G:['51115','11101','11223','34422','44444'],
     o:['50005','00001','12223','34444','44444']
   };
   function shade(key,row,j,r,outer){
     if(!picks[key])return solids[key];
     const k=abs(j),p=j<0?4-r:r;
     let track=picks[key][k];
     if(key==='B'){
       if(k===2&&j>0&&row===2)track='11233';
       if(k===2&&j<0&&row===2&&!outer)track='11225';
       if(k===3&&outer)track=row===4?'25333':j<0?'23533':'23335';
       if(k===3&&!outer&&j>0&&row===2)track='23333';
       if(k===3&&!outer&&j<0&&row===2)track='33354';
     }
     if(key==='P'){
       if(k===0&&row===3)track='11115';
       if(k===2&&j>0)track='11333';
       if(k===3&&outer)track=j<0?'33333':'33335';
       if(k===2&&row===1&&!outer)track='15333';
       if(k===3&&row===3&&!outer)track='34333';
     }
     if(key==='G'&&k===3&&outer)track='23334';
     if(key==='G'&&k===0&&row===2)track='41114';
     if(key==='o'){
       if(k===0&&outer&&row===3)track='00005';
       if(k===3&&outer)track='23345';
       if(k===3&&!outer&&j>0&&row===3)track='34441';
     }
     return gradient[key][Number(track[p])];
   }
   seed=1079;
   const P=[],I=[],C=[];
   const solids=Object.fromEntries(Object.entries(schemes).map(([k,v])=>[k,linear(v)]));
   const gradient=Object.fromEntries(Object.entries(yarns).map(([k,v])=>[k,v.map(linear)]));
   // Attach to the actual render triangles rather than bridging the pleats.
   function skin(u,t){
     const ix=Math.floor(n*u),iy=Math.floor(m*t),x=u*n-ix,y=t*m-iy;
     const sample=(a,b)=>point((ix+a)/n,(iy+b)/m);
     return x+y<=1?sample(0,0).multiplyScalar(1-x-y).addScaledVector(sample(1,0),x).addScaledVector(sample(0,1),y):
       sample(1,1).multiplyScalar(x+y-1).addScaledVector(sample(1,0),1-y).addScaledVector(sample(0,1),1-x);
   }
   for(const [row,cy] of apronRows.entries()){
     for(const [col,key] of pattern[row].entries()){
       // Horizontal take-up on the ridges as seen in the frontal view.
       // Place the amber repeat clear of the fold, compress the pink
       // repeat, and allow more width at the blue repeat by the hem.
       const center=.5+(col-4.5)*.098+.005*sin(row*2+col*.55)+.011+(row===3&&col===3?.007:0);
       const spacing=row===1&&col===5?.00553:row===3&&col===3?.00735:
         row===3&&col===5?.0059:row===4&&col===4?.00945:.00804;
       const scale=spacing*(1+.045*cos(3*col+row));
       for(let j=-4;j<=4;j++)for(const [lo,hi] of blocks[abs(j)]){
         const outer=abs(lo+hi)>5;
         const wide=hi-lo>1.5,steps=wide?6:4;
         const wave=random()*tau;
         for(let r=0;r<5;r++){
           const k=abs(j),outward=Math.sign(j)*(r-2)/2;
           // The wide outer petals stop below the taller inner pair.
           const z=(j+(r-2)*.198)*(outer&&k>=2?.92:k===1?.93:.98);
           const color=shade(key,row,j,r,outer),fade=random()*.23+.94;
           const cut=.02+.04*random()+(wide?
             .25*max(0,(k===2?-1:1)*outward)**2:.12*((r-2)/2)**2);
           const slope=.10*(random()-.5)+.095*sin(wave);
           const start=P.length/3;
           for(let i=0;i<=steps;i++){
             const f=i/steps,h=sin(PI*f),u=center+scale*lerp(lo+cut,hi-cut,f);
             const arc=.095*sin(4*f+wave)+.045*sin(9*f+wave+z*.35);
             const v=cy+.00917*(z+slope*(f-.5)+arc)+.00037*random()+.005*cos(8*center+row);
             const norm=point(u+.0001,v).sub(point(u-.0001,v)).cross(point(u,v-.0001).sub(point(u,v+.0001))).normalize();
             for(const s of [-1,0,1]){
               const p=skin(u,v+(k===1?.00142:.00121)*s*(.53+.47*h));
               const height=.00019+h*(.00084+.00016*cos(z*1.6))+.00019*(1-s*s);
               P.push(...p.addScaledVector(norm,height).toArray());
               const light=fade*(s===0?1.17:.86)*(.81+.25*h)*(.78+.44*random());
               C.push(...color.map(c=>min(1,c*light)));
             }
             if(i===steps)continue;
             const b=start+i*3;for(let q=b;q<b+2;q++)I.push(q,q+1,q+3,q+3,q+1,q+4);
           }
         }
       }
     }
     // Keep each register in the 16-bit index range.
     mesh('Fifty flowers · wool yarn · row '+(row+1),wool,P,I,[],C);
     P.length=I.length=C.length=0;
   }
 }
}
