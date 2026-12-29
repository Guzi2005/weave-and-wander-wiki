import {Vector3 as V} from '../public/vendor/three/build/three.module.js';

const {PI,cos,sin,min,max,exp}=Math,tau=2*PI;
// A strip of a rectangular woven panel keeps its developed width even where
// most of it disappears into the folds. Split the circumference into bays
// in material space, then solve depth per bay, independently on each row.
// This is a static construction, not a simulation of fibre elasticity.
export function drape({columns,count,width,length:height,rx,rz,opening,front,low,step=0,bound=false}){
 const samples=columns/count;
 if(!Number.isInteger(samples))throw Error('Incomplete pleat repeat');
 return t=>{
   const release=min(1,t/opening),open=1-(1-release)**2;
   const hip=(1-exp(-8*t))*(1-t);
   // Constrain the core under the tied apron before solving the pleats.
   const tuck=bound?min(1,31*t)*(1-.48*max(0,(t-.69)/.31)**1.35):0;
   const a=(rx+open*(low[0]*t+.023*hip))*(1-(.193+.13*min(1,(t/.69)**2))*tuck);
   const b=(rz+open*(low[1]*t+.021*hip))*(1-(.201+.06*min(1,(t/.69)**2))*tuck);
   // Ramanujan circumference, then solve the actual sampled length below.
   const flat=PI*(3*(a+b)-Math.sqrt((3*a+b)*(a+3*b)));

   const spread=min(1.55,max(0,(width/flat-1)*front),width/(tau*a)-1.002);
   const points=[];
   for(let p=0;p<count;p++){
     const base=[],out=[],row=[];
     const variation=sin(5*tau*p/count+.2);
     for(let i=0;i<=samples;i++){
       const q=i/samples,angle=tau*((p+q)/count-.5);
       // Integral of an even weight that allocates more visible width at
       // front centre and substantially more take-up to the rear.
       const w=angle+open*.016*(1-t*.6)*sin(6*angle+.7)*sin(2*angle)+spread*(15*sin(angle)+3*sin(2*angle)+sin(3*angle)/3)/22;
       const back=(1-cos(w))*.5;
       const amplitude=sin(PI*q)**2;
       const knife=amplitude*(1+(.25+.26*back)*sin(q*tau+variation*.65+.42*t));
       const h=height*(1-t)+step*(.4*sin(4*angle+.3)+t*t*(sin(5*angle+.5)+back*sin(11*angle)));
       base.push(new V(a*sin(w),h,b*cos(w)));
       out.push(new V(knife*sin(w),0,knife*cos(w)));
       row.push(new V());
     }
     const arc=depth=>{
       let total=0;
       for(let j=0;j<=samples;j++){
         row[j].copy(base[j]).addScaledVector(out[j],depth);
         if(j)total+=row[j].distanceTo(row[j-1]);
       }
       return total;
     };
     // Near the waist there is a short compressed strip in the seam.
     let lo=0,hi=.11;
     const baseArc=arc(0);
     const desired=baseArc+(width/count-baseArc)*open;
     for(let n=0;n<22;n++){
       const mid=(lo+hi)*.5;
       if(arc(mid)>desired)hi=mid;else lo=mid;
     }
     arc((lo+hi)*.5);
     const length=[0];
     for(let j=1;j<=samples;j++)length.push(length.at(-1)+row[j].distanceTo(row[j-1]));
     let j=1;
     const resampled=[];
     for(let i=0;i<=samples;i++){
       const s=i/samples*length.at(-1);
       while(j<samples&&length[j]<s)j++;
       resampled.push(row[j-1].clone().lerp(row[j],(s-length[j-1])/(length[j]-length[j-1])));
     }
     // Linear resampling rounds the crease tips. Restore that shortfall in depth.
     const delta=resampled.map((p,i)=>p.clone().sub(base[i]));
     for(let n=0;n<10;n++){
       let total=0;
       for(let i=1;i<=samples;i++)total+=resampled[i].distanceTo(resampled[i-1]);
       const factor=1+(desired-total)/max(1e-6,total-baseArc)*.72;
       if(Math.abs(desired-total)<1e-8||factor>1.4)break;
       for(let i=1;i<samples;i++)resampled[i].copy(base[i]).add(delta[i].multiplyScalar(factor));
     }
     points.push(...resampled.slice(0,-1));
   }
   return points;
 };
}
