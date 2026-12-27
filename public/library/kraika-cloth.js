import {Vector3 as V,Triangle,CatmullRomCurve3} from '../vendor/three/build/three.module.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)), TAU=Math.PI*2;
const step=1/90, gap=.011, cell=.05;
const vec=()=>new V();

// Sample by cloth length. The two ends of a half knot turn around each
// other; the direction across the strip follows the local tangent plane.
export function layBand(p,width){
 const free=p.uaTie==='4',flat=p.uaTie==='2',book=p.uaTie==='3';
 const halfKnot=!free&&!flat&&!book;
 const entry=halfKnot?.84:flat?1.15:.60;
 const across=halfKnot?1:-1;
 const endAngle=across*entry;
 const wrap=halfKnot?TAU-2*entry:flat?TAU+2*entry:2*entry-TAU;
 const belt=(a,layer=0)=>new V((.298+layer)*Math.sin(a),1.511+.008*Math.sin(2*a),(.252+layer)*Math.cos(a));
 const span=.613*p.uaTail,asymmetry=flat&&p.uaBias===.14?-.05:p.uaBias;
 function side(s){
  const x=s*(flat?.123:book?.228:.166)*p.uaSpread;
  const l=span-s*asymmetry*.5,top=1.428;
  const path=[new V(x*1.12,top-l,.432),new V(x*1.1,top-l*.5,.376),new V(x,top-.064,.299)];
  if(halfKnot){
   path.push(new V(x,1.463,.304));
   for(let i=0;i<=18;i++){
    const u=i/18,angle=u*Math.PI*1.5;
    const offset=p.uaTie==='0'?.026:0;
    path.push(new V(offset+s*(.129-.27*u),1.517+s*.046*Math.sin(angle),
     .311+s*.043*Math.cos(angle)-.032*(2*u-1)**2));
   }
  }else if(flat){
   path.push(new V(x,1.475,.253),new V(x,1.591,.246),new V(x,1.628,.26),
    new V(x,1.597,.282),new V(x*1.35,1.527,.269),new V(s*.218,1.506,.191));
  }else if(book&&s>0){
   path.push(new V(x,1.49,.235),new V(x*.92,1.614,.218),new V(x*.87,1.604,.184));
  }else path.push(new V(x,1.443,.265),new V(x*1.11,1.49,.239));
  path.push(belt(-s*endAngle));
  return new CatmullRomCurve3(path);
 }
 const left=side(-1),right=side(1);
 const tailRows=Math.ceil(Math.max(left.getLength(),right.getLength())/.024);
 const arcRows=2*Math.ceil(Math.abs(wrap)*.269/.048),mid=tailRows+arcRows/2;
 const centers=[],widths=[],weights=[];
 for(let i=0;i<=mid*2;i++){
  const k=Math.min(i,mid*2-i),u=k/tailRows;
  const a=endAngle+(i-tailRows)/arcRows*wrap;
  const v=k<tailRows?(i<mid?left:right).getPointAt(u):belt(a,flat?.061*Math.sin(Math.PI*(i-tailRows)/arcRows):0);
  centers.push(v);
  widths.push(width*(halfKnot?1-.56*clamp((v.y-1.37)/.108,0,1)*clamp((.219-Math.abs(v.x))/.077,0,1)*(k<tailRows?1:0):1));
  // Belt compressed against the waist grips at the hips and back.
  const seat=k>=tailRows&&(Math.cos(a)<.5||k===tailRows);
  weights.push(seat||Math.abs(i-mid)<=1?0:1);
 }
 const rows=centers.map((point,i)=>{
  const t=centers[Math.min(mid*2,i+1)].clone().sub(centers[Math.max(i-1,0)]).normalize();
  const n=new V(point.x,0,point.z*1.42).normalize();
  const axis=t.cross(n).normalize();
  if(i&&axis.dot(centers[i-1].axis)<0)axis.negate();
  point.axis=axis;
  const k=Math.min(i,mid*2-i);
  // Compression holds short sections of a dressed knot. A direct pull
  // overcomes this static grip permanently. Loose ends have no tacks.
  const grip=!free&&k<tailRows&&point.y>1.445&&k%3===0;
  return {point,axis,width:widths[i],weight:weights[i],grip};
 });
 return {rows,tailRows,arcRows};
}

// Vertex against non-neighbouring cloth triangles. Broad phase indexes
// vertices, so folds can contact the interior of a wide quad, not just edges.
export function contacts(x,old,stride,faces){
 const hash=new Map(),next=new Int32Array(x.length),pairs=[];
 const key=(i,j,k)=>i+4096*j+16777216*k;
 const tri=new Triangle(),near=vec(),normal=vec(),prior=vec(),bc=vec();
 function detect(){
  hash.clear();pairs.length=0;
  for(let i=0;i<x.length;i++){
   const v=x[i],h=key(Math.floor(v.x/cell),Math.floor(v.y/cell),Math.floor(v.z/cell));
   next[i]=hash.get(h)??-1;hash.set(h,i);
  }
  const low=(a,b,c)=>Math.floor((Math.min(a,b,c)-gap)/cell);
  const high=(a,b,c)=>Math.floor((Math.max(a,b,c)+gap)/cell);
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
       if(near.distanceToSquared(x[v])>=gap*gap||!tri.getBarycoord(near,bc))continue;
       normal.subVectors(x[v],near);
       if(normal.lengthSq()<1e-12)tri.getNormal(normal);
       normal.normalize();
       prior.copy(old[v]).addScaledVector(old[a],-bc.x).addScaledVector(old[b],-bc.y).addScaledVector(old[c],-bc.z);
       if(prior.dot(normal)<0)normal.negate();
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
   slip.addScaledVector(normal,-slip.dot(normal)).clampLength(0,.62*depth);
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
  x.push(row.point.clone().addScaledVector(row.axis,(j/4-.5)*row.width));
  mass.push(row.weight);
 }
 const grip=new Set();
 const old=x.map(v=>v.clone()),base=x.map(v=>v.clone()),collision=contacts(x,old,stride,faces);
 function link(i,j,k,rest=x[i].distanceTo(x[j])){edges.push(i,j,rest,k)}
 for(let i=0;i<x.length;i++){
  const j=i%stride,row=rows[i/stride|0];
  if(j)link(i,i-1,.94);
  if(j>=2)link(i,i-2,.32);
  if(j===stride-1)link(i,i-stride+1,.34,row.width);
  if(i<stride)continue;
  const l=clamp(row.point.distanceTo(rows[(i/stride|0)-1].point),.009,.036);
  link(i,i-stride,.98,l);
  if(j){
   faces.push([i-stride-1,i-1,i],[i-stride-1,i,i-stride]);
   const diagonal=Math.hypot(l,row.width/4);
   link(i,i-stride-1,.48,diagonal);link(i-1,i-stride,.48,diagonal);
  }
  if(i>=stride*2)link(i,i-2*stride,.15,2*l);
  if(i>=stride*4)link(i,i-4*stride,.22,4*l);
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
  spans.push(i,i-count*stride,len*1.025);
 }
 const diff=vec(),velocity=vec(),anchor=vec();
 let time=0,omega=0,active=0,grab=-1;
 function solve(target){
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
   for(const i of grip){
    if(pins.has(i))continue;
    if(grab>=0&&x[i].distanceToSquared(base[i])>.0015){grip.delete(i);continue}
    x[i].lerp(base[i],.55);
   }
   if(iter===1)collision.detect();
   if(iter>=1)collision.project(mass);
   if(iter===1||iter===4||iter===6)for(let i=0;i<x.length;i++)if(mass[i])body(x[i],old[i]);
  }
 }
 function advance(dt,turn,reset){
  if(reset){
   x.forEach((v,i)=>{v.copy(base[i]);old[i].copy(v)});
   time=omega=0;grip.clear();rows.forEach((r,k)=>{if(r.grip)for(const q of [1,2,3])grip.add(k*stride+q)});for(const i of pins.keys())unpin(i);grab=-1;active=1.45;return true;
  }
  if(Math.abs(turn)>1e-6||grab>=0)active=1.55;
  if(active<=0||dt<=0)return false;
  active-=dt;time=Math.min(time+dt,step*4);
  const target=clamp(turn/dt,-6,6);
  while(time>=step){solve(target);time-=step}
  return true;
 }
 function start(i){
  if(!Number.isInteger(i)||i<0||i>=x.length||(!mass[i]&&!pins.has(i)))return false;
  for(const j of grip)if(Math.abs(i-j)<stride*7)grip.delete(j);
  grab=i;anchor.copy(x[i]);pins.set(i,anchor);return true;
 }
 function unpin(i){mass[i]=1;old[i].copy(x[i]);pins.delete(i)}
 function release(hold){
  if(grab<0)return;
  if(hold)pins.set(grab,x[grab].clone());else unpin(grab);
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
  for(const i of pins.keys())unpin(i);grip.clear();grab=-1;
  if(state){
   for(const i of state.grip)grip.add(i);
   for(const i of state.pins){pins.set(i,x[i].clone());mass[i]=0}
  }
  time=omega=0;active=1.5;return true;
 }
 return {x,stride,pins,advance,restore,checkpoint:()=>({points:x.flatMap(v=>v.toArray()),grip:[...grip],pins:[...pins.keys()]}),wake:()=>{active=1.5},start,release,move:v=>anchor.copy(v),clear:()=>{for(const i of pins.keys())unpin(i);grab=-1;active=1.55},
  snapshot:()=>x.flatMap(v=>v.toArray().map(c=>+c.toFixed(5)))};
}
