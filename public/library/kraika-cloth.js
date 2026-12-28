import {Vector3 as V,Triangle,CatmullRomCurve3} from '../vendor/three/build/three.module.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)), TAU=Math.PI*2;
const step=1/90, cell=.05;
const vec=()=>new V();

// One strip: each hanging end doubles over behind the front pass.
// The second lap rides higher and farther out at the back.
export function layBand(p,width){
 const free=p.uaTie==='4',flat=p.uaTie==='2',book=p.uaTie==='3',wine=p.uaTie==='1';
 const entry=1.32,wrap=2*entry-TAU*2;
 const lap=a=>{
  const u=a+TAU,front=Math.max(0,Math.cos(u));
  const layer=clamp(.5-u/Math.abs(wrap),0,1);
  const r=.319+(.028+2*p.uaThickness)*layer+.019*front**2;
  const rise=wine?.013:flat||free?0:.027;
  return new V(r*Math.sin(a),1.518+.006*(layer-.5)+rise*Math.sin(4*u)*front**4,.82*r*Math.cos(a));
 };
 const span=(wine?.526:flat?.58:free?.51:.552)*p.uaTail;
 function side(s){
  const x=s*(flat?.118:book?.19:wine?.159:.135)*p.uaSpread;
  const l=span-s*p.uaBias*.5;
  const ear=1.52+width*.5+(flat?.063:wine?.043:s<0?.044:.009);
  const z=.82*Math.sqrt(.322**2-x*x);
  const path=[new V(x*1.31,1.426-l,.44),new V(x*1.24,1.426-l*.51,.385),new V(x*1.06,1.37,.295)];
  if(!free&&(!book||s>0)){
   path.push(new V(x,1.476,z+.018),new V(x,ear-.023,z+.012),
    new V(x*1.035,ear,z+(s>0?.038:-.003)),new V(x*1.08,ear-.012,z+(s>0?.068:-.023)),
    new V(x*1.15,1.55,z+(s>0?.065:-.029)));
  }else path.push(new V(x,1.455,s<0?.222:.297),new V(x*1.18,1.51,s<0?.205:.294));
  path.push(new V(s*(s>0?.331:.266),1.518,s>0?.187:.149),lap(s<0?-entry:-entry+wrap));
  return new CatmullRomCurve3(path);
 }
 const left=side(-1),right=side(1);
 const tailRows=Math.ceil(Math.max(left.getLength(),right.getLength())/.021);
 const arcRows=2*Math.ceil(Math.abs(wrap)*.313/.043),mid=tailRows+arcRows/2;
 const rows=[];
 for(let i=0;i<=mid*2;i++){
  const k=Math.min(i,mid*2-i),u=k/tailRows,a=-entry+(i-tailRows)/arcRows*wrap;
  const arc=k>=tailRows;
  const point=arc?lap(a):(i<mid?left:right).getPointAt(u);
  const angle=Math.atan2(point.x,point.z/.82),n=new V(Math.sin(angle),0,Math.cos(angle));
  const axis=new V(Math.cos(angle),0,-Math.sin(angle));
  const loose=free||book&&i<mid;
  const start=Math.abs(Math.asin((flat?.118:book?.19:wine?.159:.135)*p.uaSpread/.326));
  const blend=arc?1:clamp((Math.abs(angle)-start+.036)/(entry-start+.036),0,1)*clamp((point.y-1.41)/.086,0,1);
  const twist=arc&&!flat&&!free&&!book?Math.exp(-(((a+TAU+(wine?0:.17))/.245)**2)):0;
  const bend=blend*Math.PI/2*(i<mid?1:-1)*(loose?1:-1);
  axis.multiplyScalar(Math.cos(bend));
  axis.y=Math.sin(bend);
  if(arc){
   axis.set(0,1,0).addScaledVector(n,-.29).normalize();
   axis.applyAxisAngle(new V(Math.cos(a),0,-Math.sin(a)),twist*(wine?.78:.94));
   point.addScaledVector(n,.018*twist);
   if(!free&&!book)axis.negate();
  }else {
   if(i>=mid)axis.negate();
   if(book&&i>=mid)axis.negate();
  }
  const grip=!arc&&point.y>(free?1.465:1.436);
  const weight=arc&&(Math.cos(a)<.45||Math.abs(i-mid)<=2)?0:1;
  rows.push({point,axis,width:width*(1-.29*twist-.46*Math.sin(blend*Math.PI)),weight,grip,arc,twist});
 }
 return {rows,tailRows,arcRows};
}

// Vertex against non-neighbouring cloth triangles. Broad phase indexes
// vertices, so folds can contact the interior of a wide quad, not just edges.
export function contacts(x,old,stride,faces,material={}){
 const gap=material.uaThickness??.011,reach=Math.max(gap,.018);
 const hash=new Map(),next=new Int32Array(x.length),pairs=[];
 const key=(i,j,k)=>i+4096*j+16777216*k;
 const tri=new Triangle(),near=vec(),normal=vec(),prior=vec(),bc=vec();
 function detect(){
  hash.clear();pairs.length=0;
  for(let i=0;i<x.length;i++){
   const v=x[i],h=key(Math.floor(v.x/cell),Math.floor(v.y/cell),Math.floor(v.z/cell));
   next[i]=hash.get(h)??-1;hash.set(h,i);
  }
  const low=(a,b,c)=>Math.floor((Math.min(a,b,c)-reach)/cell);
  const high=(a,b,c)=>Math.floor((Math.max(a,b,c)+reach)/cell);
  for(const [a,b,c] of faces){
   const A=x[a],B=x[b],C=x[c];
   const ix=high(A.x,B.x,C.x),iy=high(A.y,B.y,C.y),iz=high(A.z,B.z,C.z);
   tri.a=A;tri.b=B;tri.c=C;
   const row=Math.min(a,b,c)/stride|0;
   for(let i=low(A.x,B.x,C.x);i<=ix;i++)
    for(let j=low(A.y,B.y,C.y);j<=iy;j++)
     for(let k=low(A.z,B.z,C.z);k<=iz;k++)
      for(let v=hash.get(key(i,j,k))??-1;v>=0;v=next[v]){
       const d=(v/stride|0)-row;
       if(d>=-1&&d<=2)continue;
       tri.closestPointToPoint(x[v],near);
       const dist=near.distanceToSquared(x[v]);
       if(dist>=reach*reach||!tri.getBarycoord(near,bc))continue;
       normal.subVectors(x[v],near);
       if(normal.lengthSq()<1e-12)tri.getNormal(normal);
       normal.normalize();
       prior.copy(old[v]).addScaledVector(old[a],-bc.x).addScaledVector(old[b],-bc.y).addScaledVector(old[c],-bc.z);
       // A fast pull may clear the entire contact thickness in one tick.
       // Preserve the side of the sheet for interior face crossings only.
       if(prior.dot(normal)<0){
        if(dist>=gap*gap&&Math.min(bc.x,bc.y,bc.z)<1e-6)continue;
        normal.negate();
       }else if(dist>=gap*gap)continue;
       pairs.push(v,a,b,c,bc.x,bc.y,bc.z,normal.x,normal.y,normal.z);
      }
  }
  return pairs.length/10;
 }
 const delta=vec(),slip=vec();
 function project(mass){
  for(let i=0;i<pairs.length;i+=10){
   const v=pairs[i],a=pairs[i+1],b=pairs[i+2],c=pairs[i+3],u=pairs[i+4],w=pairs[i+5],t=pairs[i+6];
   normal.fromArray(pairs,i+7);
   delta.copy(x[v]).addScaledVector(x[a],-u).addScaledVector(x[b],-w).addScaledVector(x[c],-t);
   const depth=gap-delta.dot(normal),sum=mass[v]+mass[a]*u*u+mass[b]*w*w+mass[c]*t*t;
   if(depth<=0||sum<1e-7)continue;
   slip.copy(delta).sub(old[v]).addScaledVector(old[a],u).addScaledVector(old[b],w).addScaledVector(old[c],t);
   slip.addScaledVector(normal,-slip.dot(normal)).clampLength(0,(material.uaFriction??.62)*depth);
   delta.copy(normal).multiplyScalar(depth).sub(slip).multiplyScalar(.78/sum);
   x[v].addScaledVector(delta,mass[v]);x[a].addScaledVector(delta,-u*mass[a]);
   x[b].addScaledVector(delta,-w*mass[b]);x[c].addScaledVector(delta,-t*mass[c]);
  }
 }
 return {detect,project};
}

export function simulate(rows,p,body){
 const stride=5,x=[],mass=[],edges=[],faces=[],pins=new Map();
 for(const row of rows)for(let j=0;j<stride;j++){
  const v=row.point.clone().addScaledVector(row.axis,(j/4-.5)*row.width);
  // A compressed flat sash buckles across its width at the turn.
  v.z+=row.twist*.007*Math.cos(Math.PI*(j-1)+row.point.x*35);
  // Wind the waist passes on nested elliptical shells. Follow the
  // skirt flare even at the locked back, before measuring rest lengths.
  if(row.arc||row.grip){
   const r=Math.hypot(v.x,v.z/.82);
   const centre=Math.hypot(row.point.x,row.point.z/.82);
   const drop=Math.max(0,1.52-v.y);
   const min=.301+.68*drop*drop/(drop+.025);
   if(row.arc){
    const twist=row.twist;
    const layer=centre-.316;
    const target=min+layer+twist*(r-centre)*.55;
    v.x*=target/r;v.z*=target/r;
   }else{
    const depth=centre-.316;
    const target=min+Math.max(.001,depth);
    v.x*=target/r;v.z*=target/r;
   }
  }
  x.push(v);
  mass.push(row.weight);
 }
 // Fair the fold shoulders before capturing their rest metric. Do
 // not relax the long free tails or migrate contact across a turn.
 const fair=vec();
 for(let pass=0;pass<3;pass++){
  const prev=x.map(v=>v.clone());
  for(let i=stride;i<x.length-stride;i++){
   const row=rows[i/stride|0];
   if(!row.grip||row.point.y>1.574)continue;
   fair.addVectors(prev[i-stride],prev[i+stride]).multiplyScalar(.5);
   x[i].lerp(fair,.39);
  }
 }
 const frontLap=x.map((v,i)=>rows[i/stride|0].arc&&mass[i]?i:-1).filter(i=>i>=0);
 const grip=new Set();
 const old=x.map(v=>v.clone()),base=x.map(v=>v.clone()),collision=contacts(x,old,stride,faces,p);
 const bend=p.uaBend,stretch=1-p.uaElastic*.58;
 const flex=[];

 function link(i,j,k,rest=x[i].distanceTo(x[j])){edges.push(i,j,rest,k)}
 for(let i=0;i<x.length;i++){
  const j=i%stride,row=rows[i/stride|0];
  if(j)link(i,i-1,.96*stretch);
  if(j>=2)link(i,i-2,.16+.52*bend);
  if(j===stride-1&&!row.grip&&!row.arc)link(i,i-stride+1,.34,row.width);
  if(i<stride)continue;
  const l=clamp(row.point.distanceTo(rows[(i/stride|0)-1].point),.009,.036);
  const folded=row.grip||row.arc;
  link(i,i-stride,.99*stretch,folded?undefined:l);
  if(!folded&&i>=stride*2)flex.push(i);
  if(j){
   faces.push([i-stride-1,i-1,i],[i-stride-1,i,i-stride]);
   const diagonal=Math.hypot(l,row.width/4);
   link(i,i-stride-1,.48,folded?undefined:diagonal);link(i-1,i-stride,.48,folded?undefined:diagonal);
  }
  if(!folded&&i>=stride*2)link(i,i-2*stride,.06+.24*bend,2*l);
  if(!folded&&i>=stride*4)link(i,i-4*stride,.04+.27*bend,4*l);
 }
 // Long tensile constraints prevent accumulated stretch while allowing
 // the cloth to double back without resisting compression.
 const spans=[];
 for(let i=0;i<x.length;i++)for(const count of [6,15,32]){
  if(i<count*stride)continue;
  let len=0;
  for(let k=0;k<count;k++){
   const j=(i/stride|0)-k;
   len+=rows[j].point.distanceTo(rows[j-1].point);
  }
  spans.push(i,i-count*stride,len*(1.006+.085*p.uaElastic));
 }
 const diff=vec(),velocity=vec(),anchor=vec();
 let time=0,omega=0,active=0,grab=-1;
 let feed=null;
 const front=v=>Math.abs(v.x)<.305&&v.z>.11&&Math.abs(v.y-1.52)<.2;
 const ready=()=>grab>=0&&(grab===(grab<x.length/2?2:x.length-3)||!pins.has(grab<x.length/2?2:x.length-3))&&Math.min(grab,x.length-1-grab)<stride*18&&front(anchor);
 const hint=()=>feed?['提起带尾','翻过腰圈上缘','从内侧穿下','从下缘引出'][Math.min(3,Math.floor(feed.tick*4/feed.duration))]:ready()?'松手穿带，Shift 固定':'';
 function thread(){
  const i=grab<x.length/2?2:x.length-3;
  const h=rows[rows.length>>1].point.y;
  const a=clamp(anchor.x,-.155,.155);
  if(pins.has(i))return;
  const z=.82*Math.sqrt(.302**2-a*a);
  const drop=clamp(.43*p.uaTail-.45*Math.abs(a-(i===2?-.135:.135)),.21,.46);
  const path=new CatmullRomCurve3([x[i].clone(),new V(a,h+.135,.396),new V(a,h+.145,z+.013),
   new V(a,h+.04,z),new V(a,h-.082,z+.03),new V(a,h-.18,z+.113),new V(a,h-drop,z+.159)]);
  feed={i,path,tick:0,duration:Math.max(128,Math.ceil(path.getLength()/.008))};
  pins.set(i,vec().copy(x[i]));
 }
 function solve(target){
  if(feed){
   const {path,i}=feed;
   if(++feed.tick>feed.duration){unpin(i);feed=null}
   else {
    const u=feed.tick/feed.duration;
    path.getPointAt(u,pins.get(i));
    // Feed the width of the hem, then let go progressively across it.
    const pressure=Math.sin(Math.PI*u)**.5;
    const edge=rows[i/stride|0].width/4;
    for(let j=-2;j<=2;j++){
     if(!j||!mass[i+j])continue;
     diff.copy(x[i]);diff.x+=edge*j;
     x[i+j].lerp(diff,pressure*.44);
    }
   }
  }
  const prev=omega;
  omega+=(target-omega)*.27;
  const alpha=clamp((omega-prev)/step,-135,135);
  for(let i=0;i<x.length;i++){
   if(!mass[i])continue;
   const a=x[i],o=old[i];
   velocity.subVectors(a,o).multiplyScalar(.977);
   // Euler, centrifugal and Coriolis acceleration in the waist frame.
   const ax=omega*omega*a.x-alpha*a.z-2*omega*velocity.z/step;
   const az=omega*omega*a.z+alpha*a.x+2*omega*velocity.x/step;
   velocity.x+=step*step*ax*p.uaSwing;velocity.z+=step*step*az*p.uaSwing;
   velocity.y-=9.81*step*step;o.copy(a);a.add(velocity.clampLength(0,.008));
  }
  // Kinematic grip is speed-limited before constraint projection. Gravity
  // and axial strain must not slide a held point out of the user's hand.
  for(const [i,v] of pins){
   old[i].copy(x[i]);
   diff.subVectors(v,x[i]).clampLength(0,.012);
   for(let k=Math.max(0,i-4*stride);k<=Math.min(x.length-1,i+4*stride);k++){
    if(mass[k]&&k!==i)x[k].addScaledVector(diff,.72*(1-Math.abs(k-i)/(4*stride)));
   }
   x[i].add(diff);
   body(x[i],old[i]);mass[i]=0;
  }
  for(let iter=0;iter<7;iter++){
   for(let e=0;e<edges.length;e+=4){
    const k=iter%2?edges.length-4-e:e,i=edges[k],j=edges[k+1],den=mass[i]+mass[j];
    if(!den)continue;
    diff.subVectors(x[j],x[i]);
    const len=diff.length();
    if(len<1e-7)continue;
    diff.multiplyScalar((1-edges[k+2]/len)*edges[k+3]/den);
    x[i].addScaledVector(diff,mass[i]);x[j].addScaledVector(diff,-mass[j]);
   }
   if(iter%2===0)for(let e=0;e<spans.length;e+=3){
    const a=spans[e],b=spans[e+1],limit=spans[e+2],den=mass[a]+mass[b];
    diff.subVectors(x[a],x[b]);
    if(den&&diff.lengthSq()>limit*limit){
     diff.multiplyScalar((1-limit/diff.length())*.86/den);
     x[a].addScaledVector(diff,-mass[a]);x[b].addScaledVector(diff,mass[b]);
    }
   }
   // Discrete curvature energy. Project on all three rows, leaving
   // the centre of mass unchanged and respecting fixed grips.
   const stiffness=.018+.32*bend*bend;
   for(const i of flex){
    const j=i-stride,k=j-stride,den=mass[i]+4*mass[j]+mass[k];
    if(!den)continue;
    diff.copy(x[i]).add(x[k]).addScaledVector(x[j],-2).multiplyScalar(stiffness/den);
    x[i].addScaledVector(diff,-mass[i]);x[k].addScaledVector(diff,-mass[k]);x[j].addScaledVector(diff,2*mass[j]);
   }
   for(const i of grip){
    if(pins.has(i))continue;
    if(grab>=0&&x[i].distanceToSquared(base[i])>.0004+.0018*p.uaFriction){grip.delete(i);continue}
    x[i].lerp(base[i],.12+.53*p.uaFriction);
   }
   // Waist pressure supplies static friction until tangential load
   // exceeds the slip threshold. Lift the lap locally for threading.
   for(const i of frontLap){
    if(pins.has(i))continue;
    const v=x[i],b=base[i];
    const lift=feed?.075*Math.sin(Math.PI*feed.tick/feed.duration)*Math.exp(-(((b.x-pins.get(feed.i).x)/.15)**2)):0;
    diff.copy(b);diff.z+=lift;diff.sub(v);
    const slip=diff.length();
    v.addScaledVector(diff,slip<.01?.32:Math.min(.26,.005/slip));
   }
   if(iter===1||iter===5&&(grab>=0||feed||Math.abs(omega)>1))collision.detect();
   if(iter>=1)collision.project(mass);
   if(iter===1||iter===4||iter===6)for(let i=0;i<x.length;i++)if(mass[i])body(x[i],old[i]);
  }
 }
 function advance(dt,turn,reset){
  if(reset){
   x.forEach((v,i)=>{v.copy(base[i]);old[i].copy(v)});
   feed=null;time=omega=0;grip.clear();rows.forEach((r,k)=>{if(r.grip)for(const q of [0,1,2,3,4])grip.add(k*stride+q)});for(const i of pins.keys())unpin(i);grab=-1;active=1.45;return true;
  }
  if(Math.abs(turn)>1e-6||grab>=0||feed)active=1.55;
  if(active<=0||dt<=0)return false;
  active-=dt;time=Math.min(time+dt,step*4);
  const target=clamp(turn/dt,-6,6);
  while(time>=step){solve(target);time-=step}
  return true;
 }
 function start(i){
  if(!Number.isInteger(i)||i<0||i>=x.length||(!mass[i]&&!pins.has(i)))return false;
  if(feed){unpin(feed.i);feed=null}
  for(const j of grip)if(Math.abs(i-j)<stride*7)grip.delete(j);
  grab=i;anchor.copy(x[i]);pins.set(i,anchor);return true;
 }
 function unpin(i){mass[i]=1;old[i].copy(x[i]);pins.delete(i)}
 function release(hold,assist=true){
  if(grab<0)return;
  if(hold)pins.set(grab,x[grab].clone());else {unpin(grab);if(assist&&ready())thread()}
  grab=-1;active=1.55;
 }
 active=1.5;
 function restore(data){
  const state=data?.points?data:null;
  if(state){
   const valid=indices=>Array.isArray(indices)&&indices.length<=x.length&&indices.every(i=>
    Number.isInteger(i)&&i>=0&&i<x.length&&rows[Math.floor(i/stride)].weight>0);
   if(!valid(state.pins)||!valid(state.grip))return false;
   data=state.points;
  }
  if(!Array.isArray(data)||data.length!==x.length*3||!data.every(v=>Number.isFinite(v)&&Math.abs(v)<4))return false;
  const restored=x.map((v,i)=>vec().fromArray(data,i*3));
  if(restored.some((v,i)=>(i>=stride&&v.distanceTo(restored[i-stride])>.15)
    ||(i%stride&&v.distanceTo(restored[i-1])>.15)||(!mass[i]&&!pins.has(i)&&v.distanceTo(base[i])>.001)))return false;
  x.forEach((v,i)=>{if(mass[i]||pins.has(i))v.copy(restored[i]);old[i].copy(v)});
  for(const i of pins.keys())unpin(i);grip.clear();feed=null;grab=-1;
  if(state){
   for(const i of state.grip)grip.add(i);
   for(const i of state.pins){pins.set(i,x[i].clone());mass[i]=0}
  }
  time=omega=0;active=1.5;return true;
 }
 return {x,stride,pins,hint,advance,restore,checkpoint:()=>({points:x.flatMap(v=>v.toArray()),grip:[...grip],pins:[...pins.keys()]}),wake:()=>{active=1.5},start,release,move:v=>anchor.copy(v),clear:()=>{feed=null;for(const i of pins.keys())unpin(i);grab=-1;active=1.55},
  snapshot:()=>x.flatMap(v=>v.toArray().map(c=>+c.toFixed(5)))};
}
