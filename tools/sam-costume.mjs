import {fringe} from './sam-fringe.mjs';
import {axis,strips,knife,lap} from '../public/library/sam-bands.js';
// node tools/sam-costume.mjs — ŠAM E–O 23/1-5, front elevation registered to 781 × 2048.
// Depth, knot, rear, fold intake and physical scale are display hypotheses.
import {writeFile} from 'node:fs/promises';
import {garment} from './lem-glb.mjs';
import {registration,span,rowAtY,dotFields,dotLines,dotPosition,locate} from '../public/library/sam-tape.js';
import {charts,tapeStart,tapeEnd} from './sam-weave.mjs';
const {sin,cos,abs,sqrt,PI,max,min,exp}=Math, tau=2*PI;
const textures=await charts();
const unit=.00072;
const mix=(a,b,t)=>a+(b-a)*t;
function interpolate(t,stops){
  for(let i=1;i<stops.length;i++){
    const [a,b]=stops[i-1],[c,d]=stops[i];
    if(t<=c)return mix(b,d,max(0,(t-a)/(c-a)));
  }
  return stops.at(-1)[1];
}
const groups=['Vest','Skirt','Apron','Belt','Necklace'];
for(const only of ['Set',...groups]){
 const {mesh,json,encode,view}=garment('');
 json.asset.generator='W&W Wiki · ŠAM E–O 23/1-5 · frontal study';
 const ids=new Map();
 function material(name){
   if(ids.has(name))return ids.get(name);
   const tex=textures[name];
   const pbr={metallicFactor:0,roughnessFactor:name==='amber'?.26:.92};
   if(tex){
     const source=json.images.push({name,bufferView:view(tex),mimeType:'image/png'})-1;
     pbr.baseColorTexture={index:json.textures.push({source})-1};
   }
   const id=json.materials.push({name,pbrMetallicRoughness:pbr,doubleSided:true})-1;
   ids.set(name,id);return id;
 }
 function batch(name,mat,draw){
   if(only!=='Set'&&!name.startsWith(only+'_'))return;
   const pos=[],uv=[],idx=[],colors=[];
   function grid(w,h,point,reverse=false){
     const off=pos.length/3;
     for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
       const [x,y,z,s=0,t=0,c=1]=point(i/w,j/h,i,j);
       pos.push((x-393)*unit,(2028-y)*unit,z*unit);
       uv.push(s,t);colors.push(...(Array.isArray(c)?c:[c,c,c]));
       if(i===w||j===h)continue;
       const a=off+j*(w+1)+i,b=a+w+1;
       idx.push(...(reverse?[a,a+1,b,b,a+1,b+1]:[a,b,a+1,b,b+1,a+1]));
     }
   }
   function bead(x,y,z,rx,ry,rz,c){
     grid(12,9,(u,v)=>[x+rx*sin(tau*u)*sin(PI*v),y-ry*cos(PI*v),z+rz*cos(tau*u)*sin(PI*v),0,0,c]);
   }
   draw(grid,bead);
   mesh(name,material(mat),pos,idx,uv,colors);
 }
 const waist=a=>729+39*cos(a)**2;
 const lower=(a,t)=>{
   const gather=sin(14*a+1.1*t)+.52*sin(23*a-2*t)+.23*cos(39*a+t);
   const width=interpolate(t,[[0,149],[.115,237],[.27,288],[.57,304],[.78,328],[1,330]]);
   const deep=interpolate(t,[[0,115],[.16,181],[.33,217],[1,253]]);
   const f=(2+8*t)*gather;
   return [(width+f)*sin(a)+396,(deep+f)*cos(a)];
 };
 batch('Skirt_full','check',grid=>{
   grid(384,88,(u,t)=>{
     const a=tau*(u-.5),[x,z]=lower(a,t);
     const y=mix(waist(a)-10,1901+112*cos(a)**2+11*sin(7*a)+8*cos(11*a),t);
     return [x,y,z,u*9+.85,(y-1800+95*sin(a)**2)/300,.91+.07*sin(a*14+t)];
   });
 });
 batch('Apron_five_borders','border',grid=>{
   // Each strip gets its own UV chart. Gaps are green cloth, with no
   // interpolation of horizontal phase across a patterned boundary.
   for(let i=0;i<5;i++){
     const {x:start,pitch,offset}=strips[i];
     const bands=[-62,offset[0]+8,-12,12,offset[4]-8,62];
     const spans=[[-1,0],...[0,1,2,3,4].map(l=>[l,1]),...(i===4?[[5,0]]:[])];
     for(const [l,motif] of spans){
       grid(180,motif?8:4,(u,v)=>{
         const a=(u-.5)*3.45;
         const edge=sin(a)**2;
         const top=waist(a)-6,hem=1868-74*edge+5*sin(8*a)+3*sin(17*a)+6*sin(3*a);
         let height=mix(top,hem,(i+.93)/5),x,z,d;
         for(let n=0;n<4;n++){
           const t=(height-top)/(hem-top);
           const [cx,cz]=lower(a,t*.885);
           const r=12+t*15+2.4*sin(31*a+t*4);
           x=cx+r*sin(a);z=cz+r*cos(a);
           if(motif){
             d=mix(bands[l],bands[l+1],v);
             height=axis(i,x)+d;
           }else{
             d=-71;
             height=l===5?mix(axis(i,x)+62,hem,v):mix(i?axis(i-1,x)+62:top,axis(i,x)-62,v);
           }
         }
         const t=(height-top)/(hem-top);
         // Continue the repeat along the side arc as the projection foreshortens.
         const radius=253+i*26;
         const side=max(0,abs(a)-.85);
         const warp=x-start+Math.sign(a)*radius*(.67*side-sin(.85+side)+sin(.85));
         return [x,height,z,motif?warp/pitch[l]:0,(i*160+80+d)/800,
           (.96+.063*cos(a*23-2*t))*(1-.38*exp(-((height-925)**2)/5300)-.26*exp(-((x-311)**2)/1200)-.24*exp(-((x-435)**2)/1200))];
       });
     }
   }
 });
 // Front and back quarter panels meet at the shoulder and below the arm opening.
 for(const side of [-1,1])for(const front of [1,-1]){
   batch('Vest_'+(front>0?'front':'back')+(side>0?'R':'L'),'check',grid=>{
     grid(84,110,(u,v)=>{
       const bottom=768-39*u*u;
       const y=mix(166+37*u,bottom,v);
       const y0=166+v*(bottom-166);
       const neck=front>0?218:57;
       const cut=146*sqrt(max(0,1-((y0-166)/neck)**2));
       const width=interpolate(y,[[166,266],[330,249],[400,260],[445,265],[465,263],[500,248],[609,202],[668,187],[709,184],[770,184]]);
       const gap=y<454?sin(PI*max(0,y-203)/251)**.62:0;
       const depth=interpolate(y0,[[166,0],[230,91],[364,176],[418,201],[454,208],[492,203],[536,192],[640,155],[690,146],[770,149]]);
       const a=mix(Math.asin(cut/width),PI/2,u);
       const dx=width*sin(a);
       const seam=front>0?min(1,max(0,(y-382)/14))*(1-u)**18:0;
       const x=396+side*dx+seam*(side<0?1.8:-1.8);
       const z=front*(depth*cos(a)+gap*72*u*u+(sin(21*a+v*2)*2+sin(9*a)*5)*sin(PI*v)*cos(a))+seam*(side<0?2:-5);
       const checkX=side*(a*(side<0?188:213)+13*sin(y*.011)*u)+15;
       return [x,y,z,checkX/228,(y-365+32*sin(a)**2)/300,1-.68*seam*(side>0?1:.12)];
     },side!==front);
   });
 }
 // Pleat edges are registered individually at the waist and hem, left to right.
 // The return is a folded underlay, not a sinusoidal corrugation.
 const tops=[212,215,219,222,226,230,234,241,250,260,272,282,292,306,321,338,354,370,390,419,435,452,468,487,502,518,532,546,560,570,577,580];
 const tips=[122,130,157,174,190,201,209,217,224,245,268,276,286,303,317,331,363,374,397,419,444,467,480,497,519,532,558,580,606,631,647,670];
 const ends=[854,871,881,886,891,896,894,900,903,906,913,919,921,923,928,935,946,943,941,943,945,941,938,934,931,926,924,918,910,898,889,877];
 const green=new Set([0,3,4,8,9,13,14,20,21,25,26,28,29]);
 const folds=[];
 function depthAt(a,v){
   const ease=27*exp(-((a+.1)**2)/.145)*sin(PI*min(1,v*2.15));
   return 149+105*v+12*sin(PI*v)+ease;
 }
 function pleat(a,b,y,c,d,h,green,i){
   const start=waist(a),stop=waist(c);
   // Asymmetric spacing along the projected arc. Folds fan out, some partly hidden.
   const section=(s,v)=>{
     const theta=mix(mix(a,c,s),mix(b,d,s),v);
     const rz=depthAt(theta,v);
     const dy=mix(start,stop,s)-2;
     const width0=184*mix(sin(a),sin(c),s),width1=274*mix(sin(b),sin(d),s);
     const x=396+mix(width0,width1,v)+.95*sin(PI*v)*sin(theta*9),z=rz*cos(theta);
     return [x,mix(dy,mix(y,h,s),v),z,theta];
   };
   // Every visible blade runs in +X and turns back under its RIGHT edge.
   // At the join the cloth travels left, below its own face, then right
   // again UNDER the following blade. Adjacent paths share their endpoint.
   const width0=(sin(c)-sin(a))*184,width1=(sin(d)-sin(b))*274;
   const profile=knife;
   folds.push((k,v)=>{
     const [s,offset,shade]=profile[k];
     const tucked=k>7;
     const [x,yy,z,a0]=section(s,v);
     const dr=offset+1.4*sin(PI*s)*sin(i*1.87)*v;
     const width=abs(mix(width0,width1,v));
     const intake=min(18,max(5,width*.79));
     const arc=k<=7?s*width:k<11?width+(1-s)*intake:width+(s+.58)*intake;
     const along=(green?9:i===22?192:137)+arc;
     const recess=k===0||k===14?0:sin(PI*s)*v*(sin(i*3)*2-1);
     const overlap=lap(k,width,v);
     return [x+sin(a0)*dr*.10+overlap*cos(a0),yy+recess-(tucked?1.5*sin(PI*s):0),z+cos(a0)*dr-overlap*sin(a0),
       along/228,(v*166+127+(i%7)*4)/300,shade*(i===16?.44:i===4||i===3?.63:1)];
   });
 }
 for(let i=0;i<tips.length-1;i++){
   const args=j=>[Math.asin((tops[j]-396)/184),Math.asin((tips[j]-396)/274),ends[j]];
   pleat(...args(i),...args(i+1),green.has(i),i);
 }
 for(let j=0;j<38;j++){
   const args=k=>[PI/2+PI*k/38,PI/2+PI*k/38,mix(877,854,k/38)+79*sin(PI*k/38)**2];
   pleat(...args(j),...args(j+1),j%9<3,j+31);
 }
 batch('Vest_pleats','check',grid=>{
   folds.forEach(fold=>grid(knife.length-1,24,(_u,v,k)=>fold(k,v)));
 });
 batch('Vest_fasteners','metal',(_grid,bead)=>{
   for(const y of [418,478,538,598,658,718,758]){
     const z=interpolate(y,[[364,176],[454,208],[536,192],[690,146],[770,149]]);
     bead(395,y,z+3,2.3,2.6,2.5,[.42,.31,.19]);
   }
 });
 batch('Belt_wrap_and_knot','tape',grid=>{
   grid(196,8,(u,v)=>{
     const a=(u-.5)*tau;
     return [396+(177+21*v)*sin(a),waist(a)+3+v*46,(144+21*v)*cos(a),v,.06+u*.86];
   });
   // Both folds return through a narrow band at the centre of the wrap.
   grid(26,12,(u,v)=>{
     const a=tau*u;
     return [377+19*sin(a),781+54*v,155+20*v+11*cos(a),v,.28+u*.13];
   });
   for(const direction of [-1,1])grid(18,24,(u,v)=>{
     const x=377+direction*(v-.5)*74+(u-.5)*35;
     return [x,799+37*v-direction*(u-.5)*24,163+v*11+sin(PI*v)*(direction>0?20:9)+4*sin(PI*u),u,.22+v*.065];
   });
 });
 function end(side,v,u){
   const left=side<0;
   const y=mix(820,left?1824:1749,v);
   const t=(y-768)/1245;
   const [x,width]=span(y,left);
   const theta=Math.acos(min(1,width/50));
   const [,depth]=lower(Math.asin((x-396)/max(200,245+95*t)),t);
   const z=mix(179,depth+31+25*t+6*sin(v*11),min(1,v*9))+22*exp(-((v-.115)**2)/.0023);
   const binding=y-(left?1789:1703);
   const relief=binding>=0 ? .72*sin(binding*(binding<22 ? .94 : 1.87)+u*1.4):0;
   return [x+u*width/2,y+u*.45*sin(v*13),z+u*24*sin(theta)+20*t**4+2.6*cos(PI*u)+relief];
 }
 for(const side of [-1,1]){
   const tag=side<0?'long':'short';
   const long=side<0,limit=tapeEnd(long);
   batch('Belt_'+tag,long?'long':'tape',grid=>grid(24,400,(u,v)=>{
     const [x,y,z]=end(side,v,2*u-1);
     const row=rowAtY(long,y);
     const tilt=registration(long,max(0,row))[3];
     const fade=min(1,max(0,((long?1824:1749)-y)/30));
     const along=rowAtY(long,y-tilt*(u-.5)*24/19.5*fade);
     return [x,y,z,u,(along-tapeStart)/(limit-tapeStart)];
   }));
   // A diagonal is a succession of separate warp floats. Each crest
   // follows the warp over the local fold and returns through the cloth.
   // Depth and spread are trial parameters in front-photo pixel units.
   batch('Belt_'+tag+'_picks','yarn',grid=>{
     const length=long?1004:929;
     for(const field of dotFields.filter(f=>f.long===long)){
       for(const line of dotLines(field))for(const point of line.points){
         const [col,row]=dotPosition(long,point);
         const [,cy]=locate(long,row,col);
         const [,width]=span(cy,long);
         const middle=col/12;
         const v0=(cy-820)/length;
         const slope=(end(side,v0,middle+.01)[2]-end(side,v0,middle-.01)[2])/(width*.01);
         const norm=Math.hypot(1,slope);
         const base=long?[.96,.041,.015]:[.90,.016,.007];
         grid(6,8,(s,t)=>{
           const cross=2*s-1;
           const u=middle+cross*.023*(.62+.38*sin(PI*t));
           const v=v0+((t-.5)*3.25-middle*.45*sin(v0*13))/length;
           const [x,y,z]=end(side,v,u);
           const lift=.43*sin(PI*t)*cos(cross*PI/2)-.035;
           const light=.9+.09*cos(PI*cross)+.05*sin(t*PI*5+cross);
           return [x-lift*slope/norm,y,z+lift/norm,0,0,base.map(c=>c*light)];
         });
       }
     }
   });
   fringe(batch,end,side,tag);
 }
 for(let k=0;k<2;k++){
   const path=a=>{
     const d=cos(a);
     return [397+(103+10*k)*sin(a)-10*max(0,d),135+(193+36*k)*max(0,d)**1.37-25*max(0,-d),d>0?d*(181+14*k)+15:100*d+15];
   };
   const points=[path(-PI)],dist=[0];
   for(let i=1;i<=900;i++){
     const p=path((i/900-.5)*tau);
     dist.push(dist.at(-1)+Math.hypot(...p.map((x,j)=>x-points[i-1][j])));
     points.push(p);
   }
   const n=Math.round(dist.at(-1)/11.3);
   batch('Necklace_'+(k?'outer':'inner'),'amber',(grid,bead)=>{
     for(let j=0;j<n;j++){
       const i=dist.findIndex(x=>x>=j*dist.at(-1)/n);
       const [x,y,z]=points[i];
       const c=[[.73,.195,.017],[.95,.46,.043],[.61,.105,.006],[.94,.54,.08],[.99,.73,.32],[.8,.26,.029],[.5,.087,.01]];
       const radius=5.95+.51*sin(16*j+k);
       bead(x,y,z,radius,radius*.98,radius*.95,c[(j*5+Math.floor(j/9)+k)%7]);
     }
     grid(6,255,(u,v)=>{
       const [x,y,z]=path((v-.5)*tau);
       return [x+cos(u*tau),y+cos(u*tau),z+sin(u*tau),0,0,[.39,.13,.025]];
     });
   });
 }
 await writeFile(new URL('../public/assets/models/sam_eo_23_'+only.toLowerCase()+'.glb',import.meta.url),encode());
}
