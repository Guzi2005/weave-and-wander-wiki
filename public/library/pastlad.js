import * as T from '../vendor/three/build/three.module.js';
import {piping} from './cord-knot.js';

const {sin,cos,PI}=Math,tau=2*PI;
const vec=(...args)=>new T.Vector3(...args);
export const ties=[
 ['low','左一 · 黑色低位交叉',{color:'#211d24',height:.7,turns:1,strap:.9,instep:.35}],
 ['high','左二 · 棕色绕踝',{color:'#583630',height:1.1,turns:2,strap:.8,instep:.55}]
];

// Relax a gathered hide on the last. Sole and drawstring form the two pinned
// boundaries. Excess circumferential length buckles outwards between them.
export function gatherHide(mesh,n,m,p){
 const g=mesh.geometry,pos=g.attributes.position;
 const points=[],rest=[],normal=[],edges=[];
 const index=(i,j)=>j*n+(i+n)%n;
 for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
   const a=tau*(i/n-.5),v=j/m;
   const q=vec().fromBufferAttribute(pos,j*(n+1)+i);
   const dir=vec(sin(a),v*1.3,cos(a)).normalize();
   const phase=a*p.gathers*1.92+.89*sin(a*7)+1.8*v*sin(5*a);
   const lift=p.pleatDepth*Math.max(0,cos(a))**2*sin(PI*v**1.55)**1.3;
   rest.push(q);normal.push(dir);
   points.push(q.clone().addScaledVector(dir,lift*.01*(1+cos(phase))));
 }
 for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
   const k=index(i,j),v=j/m,a=tau*(i/n-.5);
   const ease=.47*p.pleatDepth*Math.max(0,cos(a))**2*sin(PI*v**1.6)**2;
   function link(l,strength,extra=0){
     edges.push([k,l,rest[k].distanceTo(rest[l])*(1+extra),strength]);
   }
   link(index(i+1,j),.8,ease);
   if(j<m){
     link(index(i,j+1),.87);
     link(index(i+1,j+1),.22);
     link(index(i-1,j+1),.22);
   }
   if(j<m-1)link(index(i,j+2),.18*p.thickness);
   link(index(i+2,j),.12*p.thickness);
 }
 const delta=vec();
 for(let step=0;step<15;step++){
   for(const [k,l,length,strength] of edges){
     const u=points[k],v=points[l];
     delta.subVectors(u,v);
     const correction=.5*strength*(1-length/Math.max(delta.length(),1e-8));
     u.addScaledVector(delta,-correction);v.addScaledVector(delta,correction);
   }
   for(let k=0;k<points.length;k++){
     const q=points[k];
     if(k<n||k>=n*m){q.copy(rest[k]);continue;}
     q.y-=.00008;
     const pen=delta.subVectors(q,rest[k]).dot(normal[k]);
     if(pen<0)q.addScaledVector(normal[k],-pen);
   }
 }
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const q=points[index(i,j)];pos.setXYZ(j*(n+1)+i,q.x,q.y,q.z);
 }
 g.computeVertexNormals();
 return (a,v)=>{
   const i=n*(a/tau+.5),j=v*m,x=Math.floor(i),y=Math.floor(j);
   const row=r=>points[index(x,r)].clone().lerp(points[index(x+1,r)],i-x);
   return row(y).lerp(row(Math.min(y+1,m)),j-y);
 };
}

export function laceFoot(foot,p,side,material,rim,vamp){
 const cx=side*.15,r=.0046*p.strap,high=p.tie==='high';
 const pts=[],exit=high?1.02:.81;
 for(let i=0;i<=160;i++){
   const a=exit+(tau-2*exit)*i/160;
   const d=.007*sin(tau*18*i/160);
   pts.push(rim(a,.9).add(vec(d*sin(a),0,d*cos(a))));
 }
 const angle=side*(high?1.97:1.12),height=.19+(high?.066:.032)*p.height;
 const knot=(x,h,d)=>vec(cx+.085*sin(angle)+x*cos(angle)+d*sin(angle),
   height+h,.045+.09*cos(angle)-x*sin(angle)+d*cos(angle));
 for(const s of [-1,1]){
   const branch=[];
   // Follow the stocking all the way to the ankle, with clearance at crossings.
   for(let i=0;i<=48;i++){
     const t=i/48,u=t;
     // Spend more length crossing the vamp and less climbing the heel on the low tie.
     const phase=t<.32?1.2*t/.32:t<.57?1.2+(t-.32)*(tau-1.2)/.25:tau+(t-.57)*1.89/.43;
     const a=s*(-exit+(high?t*(exit+1.24):phase));
     const [x,y,z]=vamp(a,u,p),d=r*(1.03+(s>0?2.08*Math.exp(-38*sin(a)**2):0));
     branch.push(vec(cx+x+d*sin(a),y+.002,z+d*cos(a)));
   }
   const start=s*(high?1.24:1.08);
   const end=angle+s*tau*p.turns-s*.32;
   for(let i=1;i<=56*p.turns;i++){
     const u=i/(56*p.turns),a=start+(end-start)*u;
     const diff=(1-u)*(high?1.24:1.08)+u*(tau*p.turns-.32);
     const d=r*(1+(s>0?2.1*Math.exp(-32*sin(diff)**2):0));
     branch.push(vec(cx+(.085+d)*sin(a),.19+(height-.19)*u,.045+(.09+d)*cos(a)));
   }
   // Two opposed half knots. Both strands exchange sides in separate depth lanes.
   for(let i=0;i<=32;i++){
     const t=i/32,phi=PI*(t<.5?4*t:3-2*t);
     branch.push(knot(-s*r*5*(1-2*t),s*1.34*r*cos(phi),r*(4.15+s*1.34*sin(phi))));
   }
   if(s<0)pts.unshift(...branch.reverse());else pts.push(...branch);
 }
 const spline=new T.CatmullRomCurve3(pts);
 const body=spline.getPoints(pts.length*2);
 const tails=[body[0],body.at(-1)].map((anchor,i)=>{
   const sign=i?1:-1;
   const nodes=Array.from({length:13},(_,k)=>anchor.clone().add(vec(
     sign*.016*cos(angle)*(1-Math.exp(-k*.5)),0,-sign*.016*sin(angle)*(1-Math.exp(-k*.5))
   )).add(vec(.005*sin(angle),-(i?.0058:.0043)*k,.005*cos(angle)).multiplyScalar(k?1:0)));
   return {nodes,prev:nodes.map(v=>v.clone()),lengths:nodes.slice(1).map((v,j)=>v.distanceTo(nodes[j]))};
 });
 const line=[...tails[0].nodes.slice(1).reverse(),...body,...tails[1].nodes.slice(1)];
 const draw=piping(foot,'CrossedThong',material,line.length,r,9);
 const geometry=foot.getObjectByName('CrossedThong').geometry;
 const faces=Array.from(geometry.index.array),last=9*(line.length-1);
 for(let i=1;i<8;i++)faces.push(0,i,i+1,last,last+i+1,last+i);
 geometry.setIndex(faces);
 draw(line);
 // Sweep from each fixed knot outlet towards its loose end. Transporting the
 // cross-section from a moving tip would twist the entire lacing on every frame.
 const pos=geometry.attributes.position;
 const tangent=vec(),axis=vec(),perp=vec(),out=vec();
 function drawTails(){
   tails.forEach(({nodes},strand)=>{
     const index=i=>9*(strand?line.length-nodes.length+i:nodes.length-1-i);
     axis.fromBufferAttribute(pos,index(0)).sub(nodes[0]).normalize();
     for(let i=1;i<nodes.length;i++){
       tangent.subVectors(nodes[Math.min(i+1,nodes.length-1)],nodes[i-1]).normalize();
       if(!strand)tangent.negate();
       if(Math.abs(tangent.dot(axis))>.998)axis.set(0,0,1);
       axis.addScaledVector(tangent,-axis.dot(tangent)).normalize();
       perp.crossVectors(tangent,axis);
       for(let j=0;j<9;j++){
         out.copy(nodes[i]).addScaledVector(axis,r*cos(tau*j/9)).addScaledVector(perp,r*sin(tau*j/9));
         pos.setXYZ(index(i)+j,out.x,out.y,out.z);
       }
     }
   });
   pos.needsUpdate=true;
   geometry.computeVertexNormals();
 }
 const velocity=vec(),delta=vec();
 let speed=0,sleep=false;
 const initial=tails.map(t=>t.nodes.map(q=>q.clone()));
 return (dt,turn=0,reset=false)=>{
   if(reset){
     tails.forEach(({nodes,prev},i)=>nodes.forEach((q,k)=>prev[k].copy(q.copy(initial[i][k]))));
     speed=0;sleep=false;draw(line);return true;
   }
   if(sleep&&!turn)return false;
   const h=Math.min(.033,Math.max(.001,dt||0));
   const next=T.MathUtils.clamp(turn/h,-9,9),accel=T.MathUtils.clamp((next-speed)/h,-80,80);
   speed=next;
   let moved=false;
   for(const [strand,{nodes,prev,lengths}] of tails.entries()){
     for(let i=1;i<nodes.length;i++){
       const q=nodes[i];
       velocity.subVectors(q,prev[i]).multiplyScalar(Math.exp(-6*h));
       prev[i].copy(q);
       q.add(velocity);
       q.x+=(-q.z*accel+q.x*speed*speed)*h*h;
       q.z+=(q.x*accel+q.z*speed*speed)*h*h;
       q.y-=5.5*h*h;
     }
     for(let pass=0;pass<10;pass++)for(let i=1;i<nodes.length;i++){
       const a=nodes[i-1],b=nodes[i];
       // The leather retains the bend where it leaves the cinched knot.
       if(i<5)b.lerp(initial[strand][i],.22*(1-i/5));
       delta.subVectors(b,a);
       delta.multiplyScalar(1-lengths[i-1]/Math.max(1e-8,delta.length()));
       if(i>1)a.addScaledVector(delta,.5);
       b.addScaledVector(delta,i===1?-1:-.5);
       const radius=Math.hypot((b.x-cx)/(.085+4*r),(b.z-.045)/(.09+4*r));
       if(radius<1){b.x=cx+(b.x-cx)/radius;b.z=.045+(b.z-.045)/radius;}
       if(strand){
         for(const q of tails[0].nodes){
           const distance=delta.subVectors(b,q).length();
           if(distance>0&&distance<2*r)b.addScaledVector(delta,(2*r-distance)/distance);
         }
       }
     }
     if(nodes.some((q,i)=>q.distanceToSquared(prev[i])>1e-9))moved=true;
   }
   sleep=!moved&&!turn;
   if(moved)drawTails();
   return moved;
 };
}
