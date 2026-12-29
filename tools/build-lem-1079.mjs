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
   const schemes={b:'15569b',y:'edc53d',g:'527336',p:'90275f',r:'cc361c',
     G:'deba70 a9bc45 78952f 52652c 374e21',B:'c4d5ed 81a4cf 436caf 173d80 13234e',
     P:'e9b6c8 f19bbb b4447c 781147 3d1335',o:'ead695 e7a43d c3451a 992719 45252b'};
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
   surface('White waistband',tie,240,10,(u,t)=>{
     const p=point(u,0),a=(u-.5)*4.8,h=.0015+.0009*cos(7*t+5*a);
     return p.add(new V(h*sin(a),.022*(1-t),h*cos(a)));
   },(u,t)=>[u*7,t*.4]);
   for(const end of [0,1])surface('Turned selvage '+end,ground,4,m,(u,t)=>{
     const p=point(end+(1-2*end)*.009*u,t);return p.addScaledVector(new V(p.x,0,p.z).normalize(),-.0011);
   },(u,t)=>[.07*u,t]);
   const knot=(name,path,width,twist)=>{
     const curve=new CatmullRomCurve3(path.map(([x,y,z])=>new V(x*.001,top-y*.001,-z*.001)));
     surface(name,tie,10,112,(u,t)=>{
       const p=curve.getPoint(t),tangent=curve.getTangent(t);
       const side=tangent.clone().cross(new V(0,0,-1)).normalize().applyAxisAngle(tangent,twist(t));
       const normal=side.clone().cross(tangent).normalize();
       return p.addScaledVector(side,(u-.5)*width*(.85+.15*cos(t*9))).addScaledVector(normal,.0016*cos(u*6.28+3*t)+.0007*sin(6*PI*u+t*17));
     },(u,t)=>[u*.21,t*curve.getLength()*16]);
   };
   for(const sign of [-1,1]){
     const path=[];
     for(let j=0;j<=10;j++){
       const a=2.4+(PI-2.4)*j/10;
       path.push([sign*120*sin(a),11+4*sin(3*j/10),-100*cos(a)]);
     }
     knot('Waist tie '+sign,path,.014,t=>sign*(sin(t*6)*.72));
   }
   knot('Knot · underpass',[[-26,14,100],[0,12,106],[15,19,108],[5,27,117],[-8,21,121],[-9,6,118],[4,-1,111],[18,6,107]],.018,t=>sin(7*t));
   knot('Knot · crossing',[[25,13,100],[8,13,110],[-10,16,129],[-4,26,131],[6,27,122],[15,17,117],[7,7,119],[-6,7,126],[-15,18,130]],.016,t=>2.4*sin(4*t));
   knot('Twisted tape · long end',[[6,19,125],[16,52,136],[36,94,155],[49,153,165],[56,205,177],[51,247,187],[56,299,190],[49,342,197]],.017,t=>.38+8.3*t+sin(13*t));
   knot('Twisted tape · short end',[[-5,6,121],[-25,-3,126],[-49,17,138],[-79,72,148],[-95,134,152],[-106,204,158],[-95,272,184],[-94,325,187]],.016,t=>-.4-6*t+.68*sin(9*t));
   const wool=json.materials.push({name:'Inlaid wool floats',doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.95}})-1;
   // The mirrored petals are broken into short horizontal floats, with
   // small openings between them and a detached centre at either side.
   const blocks=[
     [[-3.2,-1.9],[-.6,.6],[1.9,3.2]],
     [[-3.15,-1.45],[1.45,3.15]],
     [[-4.9,-2.8],[-2.7,-.46],[.46,2.7],[2.8,4.9]],
     [[-5,-2.97],[-2.58,-.43],[.43,2.58],[2.97,5]],
     [[-3.79,-1.22],[-.65,.65],[1.22,3.79]],
     [[-5.15,-4.09],[-3.65,-1.44],[-1.35,-.33],[.33,1.35],[1.44,3.65],[4.09,5.15]]
   ];
   seed=1079;
   const P=[],I=[],C=[];
   const palettes=Object.fromEntries(Object.entries(schemes).map(([k,v])=>[k,v.split(' ').map(linear)]));
   // Attach to the actual render triangles rather than bridging the pleats.
   function skin(u,t){
     const ix=Math.floor(n*u),iy=Math.floor(m*t),x=u*n-ix,y=t*m-iy;
     const sample=(a,b)=>point((ix+a)/n,(iy+b)/m);
     return x+y<=1?sample(0,0).multiplyScalar(1-x-y).addScaledVector(sample(1,0),x).addScaledVector(sample(0,1),y):
       sample(1,1).multiplyScalar(x+y-1).addScaledVector(sample(1,0),1-y).addScaledVector(sample(0,1),1-x);
   }
   for(const [row,cy] of apronRows.entries())for(const [col,key] of pattern[row].entries()){
     const pal=palettes[key];
     const center=.5+(col-4.5)*.098+.005*sin(row*2+col*.55)+.011;
     // Narrow the fourth-row red repeat on the forward ridge (photo 1).
     const scale=(row===3&&col===5?.00515:.00736)*(1+.05*cos(3*col+row));
     for(let j=-5;j<=5;j++)for(const [lo,hi] of blocks[5-abs(j)]){
       for(let r=0;r<4;r++){
         const z=j+(r-1.5)*.244,rad=.00103;
         const stop=min(4,Math.floor((5.45-abs(z))*.89));
         const color=pal[pal.length===1?0:stop],fade=random()*.38+.87;
         const cut=.042*(r-1.5)**2+.13*random(),wave=random();
         const start=P.length/3,steps=5;
         for(let i=0;i<=steps;i++){
           const f=i/steps,h=sin(PI*f),u=center+scale*lerp(lo+cut,hi-cut,f);
           const v=cy+.00775*z+.00062*sin(7*f+col+j+wave)+.00046*random()+.005*cos(8*center+row);
           const norm=point(u+.0001,v).sub(point(u-.0001,v)).cross(point(u,v-.0001).sub(point(u,v+.0001))).normalize();
           for(const s of [-1,0,1]){
             const p=skin(u,v+rad*s*(.32+.68*h)/.648);
             const height=.00008+h*(.0014+.00041*cos(z*2))+.00042*(1-s*s);
             P.push(...p.addScaledVector(norm,height).toArray());
             C.push(...color.map(c=>c*fade*(s===0?1.36:.79)*(.67+.36*h)*(.85+.32*random())));
           }
           if(i===steps)continue;
           const b=start+i*3;for(let q=b;q<b+2;q++)I.push(q,q+1,q+3,q+3,q+1,q+4);
         }
       }
     }
   }
   mesh('Fifty flowers · wool yarn',wool,P,I,[],C);
 }
}
