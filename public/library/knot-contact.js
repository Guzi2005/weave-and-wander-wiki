// Project the shortest connector between two finite segments onto their
// four endpoints. The same weights interpolate a contact inside a long link.
import {Vector3} from '../vendor/three/build/three.module.js';
const u=new Vector3(),v=new Vector3(),w=new Vector3(),delta=new Vector3();
const clamp=x=>Math.max(0,Math.min(1,x));
export function contact(a,b,c,d,target=0,lockA=false,lockC=false){
  u.subVectors(b,a);v.subVectors(d,c);w.subVectors(a,c);
  const aa=u.lengthSq(),ab=u.dot(v),bb=v.lengthSq(),aw=u.dot(w),bw=v.dot(w);
  const det=aa*bb-ab*ab;
  let s=det>aa*bb*1e-10?clamp((ab*bw-bb*aw)/det):0;
  const t=clamp((ab*s+bw)/(bb||1));
  s=clamp((ab*t-aw)/(aa||1));
  delta.copy(w).addScaledVector(u,s).addScaledVector(v,-t);
  const dist=delta.length();
  if(dist<target){
    const x=lockA?0:1-s,y=lockC?0:1-t;
    if(dist<1e-10)delta.crossVectors(u,v).normalize();
    delta.multiplyScalar((target-dist)/((dist||1)*(x*x+y*y+s*s+t*t||1)));
    a.addScaledVector(delta,x);b.addScaledVector(delta,s);
    c.addScaledVector(delta,-y);d.addScaledVector(delta,-t);
  }
  return dist;
}

// Keep the eyelets pinned. Resolve both strands as one object, after sampling,
// so a chord cutting the corner of a loop cannot pass through a neighbouring cord.
export function seatBow(paths,diameter,amount,secured){
  if(amount<=0)return;
  const gap=diameter*1.012*amount;
  // Collect close segments once, including non-neighbouring parts of
  // the same rope. Keep the eyelet fixed when applying the correction.
  const pairs=[];
  for(let l=0;l<paths.length;l++)for(let r=l;r<paths.length;r++){
    const left=paths[l],right=paths[r];
    for(let i=1;i<left.length;i++){
      const a=left[i-1],b=left[i];
      let arc=0;
      for(let j=l===r?i+2:1;j<right.length;j++){
        if(l===r){
          arc+=right[j-1].distanceTo(right[j-2]);
          if(j<i+3||(j>secured&&arc<gap*1.4))continue;
        }
        const c=right[j-1],d=right[j];
        if(Math.min(a.x,b.x)>Math.max(c.x,d.x)+2*gap||Math.max(a.x,b.x)+2*gap<Math.min(c.x,d.x)||
          Math.min(a.y,b.y)>Math.max(c.y,d.y)+2*gap||Math.max(a.y,b.y)+2*gap<Math.min(c.y,d.y))continue;
        if(contact(a,b,c,d)<2*gap)pairs.push({a,b,c,d,lockA:i===1,lockC:j===1});
      }
    }
  }
  for(let pass=0;pass<28;pass++){
    let min=gap;
    for(const {a,b,c,d,lockA,lockC} of pairs)min=Math.min(min,contact(a,b,c,d,gap,lockA,lockC));
    if(min>gap*.999)break;
  }
}
