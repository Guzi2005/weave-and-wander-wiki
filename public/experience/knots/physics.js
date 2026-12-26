import {Vector3} from '../../vendor/three/build/three.module.js';
import {contact} from '../../library/knot-contact.js';
import {point} from './weave.js';

// Inextensible cord solved with distance, bending and capsule constraints.
// Pull the two ends in small increments. An unclamped end can yield under load.
export function simulate(g,s){
  const d=s.diameter,k=s.tension/100,segments=[],bends=[],pull=[],motion=[];
  const v=new Vector3(),normal=new Vector3(),pairs=[];
  const strands=g.lines.map(l=>{
    const n=Math.max(8,Math.ceil(l.len/(d*.68))),pts=[];
    for(let i=0;i<(l.closed?n:n+1);i++){
      const u=i*l.len/n,[x,y]=point(l,u);
      let z=0,sum=0;
      for(const h of l.hits){
        let gap=Math.abs(u-h.d);
        if(l.closed)gap=Math.min(gap,l.len-gap);
        if(gap>d*1.7)continue;
        const w=Math.exp(-2.3*(gap/d)**2);
        sum+=w;z+=(h.up?1:-1)*w;
      }
      const p=new Vector3(x,-y,z*d*.7/Math.max(sum,.78));
      // Cup the basket on a spherical former. Preserve both centre exits.
      const button=g.modules?.find(m=>m.state?.id==='button'&&m.line===l.index&&Math.hypot(x-m.x,y-m.y)<(42+m.state.ear*.72)*m.size/100+1);
      const standalone=s.id==='button'&&!g.modules&&!s.paths;
      if(standalone||button){
        const [cx,cy]=button?.p||[0,0],scale=(button?.size||100)/100;
        const r=Math.hypot(x-cx,y-cy),max=(42+(button?.state.ear??s.ear)*.72)*scale;
        if(r<max+1){
          const band=(r/scale-42)/((button?.state.ear??s.ear)*.72);
          const angle=band<-1?.73*r/(26*scale):1.63+.90*band;
          const R=max*.405+p.z*.82;
          p.set(cx+R*Math.sin(angle)*(x-cx)/(r||1),-cy+R*Math.cos(angle),-R*Math.sin(angle)*(y-cy)/(r||1));
        }
      }
      pts.push(p);
    }
    for(let i=0;i<n;i++)segments.push({a:pts[i],b:pts[(i+1)%pts.length],i,l,n});
    return pts;
  });
  function contacts(){
    pairs.length=0;
    for(const e of segments){
      e.lo=Math.min(e.a.x,e.b.x);e.hi=Math.max(e.a.x,e.b.x)+1.2*d;
      e.bottom=Math.min(e.a.y,e.b.y);e.top=Math.max(e.a.y,e.b.y)+1.2*d;
    }
    segments.sort((a,b)=>a.lo-b.lo);
    for(let i=0;i<segments.length;i++){
      const a=segments[i];
      for(let j=i+1;j<segments.length&&segments[j].lo<a.hi;j++){
        const b=segments[j],gap=Math.abs(a.i-b.i);
        if(a.top<b.bottom||a.bottom>b.top||a.l===b.l&&(gap<3||a.l.closed&&a.n-gap<3))continue;
        pairs.push(a,b);
      }
    }
  }
  function projectContacts(){
    for(let j=0;j<pairs.length;j+=2){
      const a=pairs[j],b=pairs[j+1];
      contact(a.a,a.b,b.a,b.b,d*1.035);
    }
  }
  for(let i=0;i<8;i++){contacts();projectContacts();}
  let rest=0;
  for(const e of segments){
    e.len=e.a.distanceTo(e.b);rest+=e.len;
    const pts=strands[e.l.index];
    if(e.i||e.l.closed){
      const a=pts[(e.i+pts.length-1)%pts.length];
      bends.push({a,b:e.b,len:a.distanceTo(e.a)+e.len});
    }
  }
  for(const [i,pts] of strands.entries()){
    for(const p of pts)motion.push([p,p.clone()]);
    if(g.lines[i].closed){
      const a=pts[0],b=pts[Math.floor(pts.length/2)];
      const dir=a.clone().sub(b).normalize();
      pull.push({a,start:a.clone(),dir},{a:b,start:b.clone(),dir:dir.clone().negate()});
      continue;
    }
    for(const [a,b] of [[pts[0],pts[1]],[pts.at(-1),pts.at(-2)]]){
      const dir=a.clone().sub(b).normalize();
      pull.push({a,start:a.clone(),dir});
    }
  }
  const particle=new Map(motion.map(([p,prev])=>[p,prev]));
  const ordered=segments.slice().sort((a,b)=>a.l.index-b.l.index||a.i-b.i);
  function constrain({a,b,len},strength){
    v.subVectors(b,a);
    const dist=v.length();
    if(dist<1e-7)return;
    v.multiplyScalar(.5*strength*(1-len/dist));
    a.add(v);b.sub(v);
  }
  for(let step=0;step<32;step++){
    for(const [p,old] of motion){
      v.subVectors(p,old).multiplyScalar(.72);
      old.copy(p);p.add(v.clampLength(0,d*.12));
    }
    for(const {a,start,dir} of pull){
      normal.copy(start).addScaledVector(dir,d*3.7*k*Math.min(1,step/24));
      a.add(v.subVectors(normal,a).multiplyScalar(.38).clampLength(0,d*.14));
    }
    for(const b of bends)constrain(b,.085+(s.stiffness??30)*.001);
    contacts();
    for(let i=0;i<5;i++){
      for(let j=0;j<ordered.length;j++)constrain(ordered[i%2?ordered.length-j-1:j],1);
      projectContacts();
    }
    // Tangential damping near touching capsules approximates dry friction.
    for(let j=0;j<pairs.length;j+=2){
      const a=pairs[j],b=pairs[j+1];
      if(contact(a.a,a.b,b.a,b.b)>d*1.05)continue;
      for(const e of [a,b]){
        particle.get(e.a).lerp(e.a,(s.friction??35)*.002);
      }
    }
  }
  // Long taut loops need extra projections after releasing the end clamps.
  for(let i=0;i<240;i++){
    if(i>=24&&i%8===0){
      const error=ordered.reduce((acc,e)=>acc+Math.abs(e.a.distanceTo(e.b)-e.len),0);
      if(error<.0018*rest)break;
    }
    if(i%4===0)contacts();
    for(let j=0;j<ordered.length;j++)constrain(ordered[i%2?ordered.length-1-j:j],1);
    projectContacts();
  }
  const length=segments.reduce((sum,e)=>sum+e.a.distanceTo(e.b),0);
  contacts();
  let clearance=Infinity;
  for(let j=0;j<pairs.length;j+=2){
    const a=pairs[j],b=pairs[j+1];
    clearance=Math.min(clearance,contact(a.a,a.b,b.a,b.b));
  }
  return {strands,rest,length,clearance};
}
export const relax=(g,s)=>simulate(g,s).strands;
