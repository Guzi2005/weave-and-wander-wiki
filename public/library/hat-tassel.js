import {stopperGeometry} from './cord-knot.js';
import * as T from '../vendor/three/build/three.module.js';
import {crownFactor} from './hat-parameters.js';
import {createHatTasselPhysics} from './hat-tassel-physics.js';

export function updateHatPhysics(root,delta,options={}){
 if(!root?.userData.tasselConfig)return false;
 if(!root.userData.tasselPhysics)root.userData.tasselPhysics=createHatTasselPhysics(root,root.userData.tasselConfig);
 root.userData.tasselPhysics.update(delta,options);return true;
}
export function installTassel(root,p,samples,mesh,top){
 const angle=T.MathUtils.degToRad(p.anchorAngle),direction=new T.Vector3(Math.cos(angle),0,Math.sin(angle));
 const support=[];
 if(p.shape==='mortarboard'){
  const a=angle-Math.PI/4,edge=p.boardSize/2/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));
  support.push(new T.Vector3(0,top+p.boardThickness/2+p.cordRadius,0),direction.clone().multiplyScalar(edge+.018).setY(top+p.boardThickness/2+p.cordRadius));
 }else{
  for(let i=p.shape==='soft-academic'?48:80;i>=32;i-=4){const v=samples[i],factor=crownFactor(p,angle,i);support.push(new T.Vector3((v.y*factor+p.cordRadius*1.15)*direction.x,v.x+p.cordRadius*1.15,(v.z*factor+p.cordRadius*1.15)*direction.z));}
 }
 const guideLength=support.reduce((sum,point,i)=>sum+(i?point.distanceTo(support[i-1]):0),0);
 const totalLength=Math.max(p.cordLength,guideLength+.08);
 const end=support.at(-1).clone();support.push(end.clone().add(new T.Vector3(0,-p.cordLength,0)));
 const lengths=[0];for(let i=1;i<support.length;i++)lengths.push(lengths[i-1]+support[i].distanceTo(support[i-1]));
 const count=22,points=[];
 for(let i=0;i<=count;i++){const distance=totalLength*i/count;let j=1;while(j<lengths.length-1&&lengths[j]<distance)j++;points.push(support[j-1].clone().lerp(support[j],(distance-lengths[j-1])/(lengths[j]-lengths[j-1])));}
 const knotIndex=points.length-1;
 for(let i=1;i<=4;i++)points.push(points[knotIndex].clone().add(new T.Vector3(0,-p.tasselLength*i/4,0)));
 function tube(name,path,radius,segments,sides=6){return mesh(name,new T.TubeGeometry(new T.CatmullRomCurve3(path),segments,radius,sides,false),p.decorationColor);}
 const cord=tube('TasselCord',points.slice(0,knotIndex+1),p.cordRadius,44,8),knot=mesh('TasselKnot',stopperGeometry(p.cordRadius*2.6),p.decorationColor);
 const strands=[];for(let i=0;i<p.strandCount;i++)strands.push(tube('TasselStrand'+i,points.slice(knotIndex),p.strandRadius,8));
 function redraw(part,path,radius,segments,sides){
  const next=new T.TubeGeometry(new T.CatmullRomCurve3(path),segments,radius,sides,false);
  part.geometry.attributes.position.array.set(next.attributes.position.array);part.geometry.attributes.position.needsUpdate=true;
  part.geometry.attributes.normal.array.set(next.attributes.normal.array);part.geometry.attributes.normal.needsUpdate=true;
  part.geometry.computeBoundingSphere();next.dispose();
 }
 function onUpdate(local){
  redraw(cord,local.slice(0,knotIndex+1),p.cordRadius,44,8);knot.position.copy(local[knotIndex]);
  const tail=local.slice(knotIndex),axis=tail.at(-1).clone().sub(tail[0]).normalize(),u=new T.Vector3(1,0,0).cross(axis);if(u.lengthSq()<.01)u.set(0,0,1).cross(axis);u.normalize();const v=axis.clone().cross(u).normalize();
  strands.forEach((part,i)=>{const a=i/strands.length*Math.PI*2;const path=tail.map((point,j)=>point.clone().addScaledVector(u,Math.cos(a)*(p.cordRadius*1.3+p.tasselSpread*j/4)).addScaledVector(v,Math.sin(a)*(p.cordRadius*1.3+p.tasselSpread*j/4)));redraw(part,path,p.strandRadius,8,6);});
 }
 function collision(point,radius){
  const q=point.clone(),a=Math.atan2(q.z/p.oval,q.x);let boundary=0;
  for(let i=0;i<samples.length-1;i++){const v=samples[i],w=samples[i+1];if(q.y>=Math.min(v.x,w.x)-radius&&q.y<=Math.max(v.x,w.x)+radius){const t=Math.abs(w.x-v.x)<1e-8?0:T.MathUtils.clamp((q.y-v.x)/(w.x-v.x),0,1);boundary=Math.max(boundary,T.MathUtils.lerp(v.y,w.y,t)*(crownFactor(p,a,i)));}}
  const radial=Math.hypot(q.x,q.z/p.oval);
  if(q.y>=.44-radius&&q.y<=top+radius&&radial<boundary+radius){const upward=top+radius-q.y,outward=boundary+radius-radial;if(upward<outward)q.y=top+radius;else{q.x=Math.cos(a)*(boundary+radius);q.z=Math.sin(a)*(boundary+radius)*p.oval;}}
  if(p.shape==='mortarboard'){
   const c=Math.SQRT1_2,x=(q.x+q.z)*c,z=(q.z-q.x)*c,half=p.boardSize/2+radius,hy=p.boardThickness/2+radius;
   if(Math.abs(x)<half&&Math.abs(z)<half&&Math.abs(q.y-top)<hy){const gaps=[half-Math.abs(x),half-Math.abs(z),hy-Math.abs(q.y-top)];if(gaps[2]<=Math.min(gaps[0],gaps[1]))q.y=top+Math.sign(q.y-top||1)*hy;else{const nx=gaps[0]<gaps[1]?Math.sign(x||1)*half:x,nz=gaps[1]<=gaps[0]?Math.sign(z||1)*half:z;q.x=(nx-nz)*c;q.z=(nx+nz)*c;}}
  }
  return q;
 }
 onUpdate(points);root.userData.tasselConfig={points,pinnedCount:Math.min(count,Math.floor(guideLength/totalLength*count)+1),radius:p.cordRadius,gravity:p.gravity,damping:p.damping,collision,onUpdate};
}
