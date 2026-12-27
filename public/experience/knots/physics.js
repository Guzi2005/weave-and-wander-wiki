import {Vector3} from '../../vendor/three/build/three.module.js';
import {contact} from '../../library/knot-contact.js';
import {beadRadius,bore} from './assembly.js';
import {sampin} from './sampin.js';
import {point} from './weave.js';

// Inextensible cord solved with distance, bending and capsule constraints.
// Pull the two ends in small increments. An unclamped end can yield under load.
export function simulate(g,s){
  const d=s.diameter,k=s.tension/100,segments=[],bends=[],pull=[],motion=[];
  const v=new Vector3(),normal=new Vector3(),pairs=[];
  const buttons=g.modules?.filter(m=>['button','double-button','sampin'].includes(m.state?.id)&&!m.state.paths)||[];
  const guides=[];
  const dressed=s.id==='sampin'&&!s.paths&&!g.modules&&!Object.values(s.flip||{}).some(Boolean);
  const dressing=dressed?[]:null;
  const strands=g.lines.map(l=>{
    if(dressed){
      const pts=sampin(s),n=pts.length-1;
      for(let i=0;i<n;i++)segments.push({a:pts[i],b:pts[i+1],i,l,n});
      return pts;
    }
    const n=Math.max(8,Math.ceil(l.len/(d*.68))),pts=[];
    for(let i=0;i<(l.closed?n:n+1);i++){
      const u=i*l.len/n,[x,y]=point(l,u);
      let z=0,sum=0,base=0,closest=Infinity;
      for(const h of l.hits){
        let gap=Math.abs(u-h.d);
        if(l.closed)gap=Math.min(gap,l.len-gap);
        if(h.layer!=null&&gap<closest){closest=gap;base=(h.layer-1)*d*1.7;}
        if(gap>d*1.7)continue;
        const w=Math.exp(-2.3*(gap/d)**2);
        sum+=w;z+=(h.up?1:-1)*w;
      }
      const p=new Vector3(x,-y,base+z*d*.7/Math.max(sum,.78));
      const button=buttons.find(m=>m.line===l.index&&Math.hypot(x-m.p[0],y-m.p[1])<160*m.size/100);
      if(button||['button','double-button','sampin'].includes(s.id)&&!s.paths&&!g.modules){
        // Roll the basket onto a spherical surface. Leave the tails outside
        // the turn so they can be gripped from the front of the model.
        const [cx,cy]=button?.p||[0,0],scale=(button?.size||100)/100;
        const dx=(x-cx)/scale,dy=(y-cy)/scale,r=Math.hypot(dx,dy);
        const double=(button?.state.id||s.id)!=='button';
        const theta=double?Math.min(2.77,Math.max(0,r-17)*.032):2*Math.atan(Math.min(80,r)/52);
        const R=(double?30:29)*scale+p.z;
        const span=R*Math.sin(theta)+Math.max(0,r-(double?104:80))*(double?.83:.72)*scale;
        const wrapped=new Vector3(cx+span*dx/(r||1),-cy-span*dy/(r||1),R*Math.cos(theta));
        p.lerp(wrapped,button?Math.min(1,(160-r)/45):1);
      }
      pts.push(p);
    }
    for(let i=0;i<n;i++)segments.push({a:pts[i],b:pts[(i+1)%pts.length],i,l,n});
    return pts;
  });
  // Attach loads to material coordinates, not to fixed world positions.
  // Each bead keeps a straight bore. Its carrier passes through the centre,
  // other strands are pushed out of the bead envelope.
  const at=({line,u})=>strands[line][Math.round(u*(strands[line].length-1))];
  const links=(g.eyes||[]).map(({local,loop})=>({a:at(local),b:at(loop),len:d*1.12}));
  const weights=(g.modules||[]).filter(m=>m.kind!=='knot').map(m=>{
    const pts=strands[m.line],i=Math.round(m.fraction*(pts.length-1));
    const scale=m.size/100,tassel=m.kind==='tassel';
    const r=tassel?8*scale:beadRadius(m)*scale;
    const half=tassel?0:bore(m)*scale;
    const mass=tassel?m.fringe.length*m.fringe.strands*(m.fringe.gauge/100)**2*scale**3/2400:
      (r/15)**2*half/15*({metal:2.8,wood:.35,resin:.5}[m.bead?.material]||1);
    const span=Math.round(half*(pts.length-1)/g.lines[m.line].len);
    return {pts,i,p:pts[i],r,mass,lo:Math.max(0,i-span),hi:Math.min(pts.length-1,i+span)};
  });
  function attachments(){
    for(const joint of links)constrain(joint,.75);
    for(const {pts,p,i,lo,hi,r} of weights){
      for(let j=lo+1;j<hi;j++)pts[j].lerp(v.lerpVectors(pts[lo],pts[hi],(j-lo)/(hi-lo)),.48);
      for(const line of strands)for(let j=0;j<line.length;j++){
        if(line===pts&&Math.abs(j-i)<Math.max(hi-lo,Math.ceil((r+d)/(d*.6))))continue;
        const q=line[j],dist=p.distanceTo(q);
        if(dist>=r+d*.5||dist<1e-6)continue;
        v.subVectors(q,p).setLength(Math.min(d*.18,(r+d*.5-dist)*.4));
        p.sub(v);q.add(v);
      }
    }
    for(const [i,a] of weights.entries())for(let j=i+1;j<weights.length;j++){
      const b=weights[j],len=a.r+b.r;
      if(a.p.distanceToSquared(b.p)<len*len)constrain({a:a.p,b:b.p,len},.6);
    }
  }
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
    for(const [p,q] of guides)p.lerp(q,.003);
    attachments();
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
    if(dressed){
      // Dress from the crown toward the feet. Pull along the same axis,
      // keeping the measured material length and the two tails independent.
      for(const p of pts.slice(3,-3))guides.push([p,p.clone()]);
      for(const a of [pts[0],pts.at(-1)]){
        pull.push({a,start:a.clone(),dir:new Vector3(0,-.24,0)});
      }
      continue;
    }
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
    if(dressed&&step%2===0)dressing.push(strands[0].map(p=>p.clone()));
    for(const [p,old] of motion){
      v.subVectors(p,old).multiplyScalar(.72);
      old.copy(p);p.add(v.clampLength(0,d*.12));
    }
    for(const load of weights)load.p.y-=d*.045*Math.min(3,load.mass);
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
  guides.length=0;
  // Continue from the settled particles. Keep the opposite ends on the
  // table, leaving the other working ends of a multi-cord knot free.
  const anchors=strands.map(q=>[q[0].clone(),q.at(-1).clone()]);
  function grip(i,end){
    if(!strands[i]||g.lines[i].closed)return;
    const tip=strands[i].at(end?-1:0);
    const held=[];
    strands.forEach((q,j)=>{
      if(!g.lines[j].closed)held.push([q.at(end?0:-1),anchors[j][1-end].copy(q.at(end?0:-1))]);
    });
    for(const [p,prev] of motion)prev.copy(p);
    return function advance(target,release=false){
      const passes=release?40:4;
      for(let step=0;step<passes;step++){
        if(!release){
          for(const [p,prev] of motion){
            v.subVectors(p,prev).multiplyScalar(.91-.002*sFriction);
            prev.copy(p);p.add(v.clampLength(0,d*.14));
          }
          for(const load of weights)load.p.y-=d*.012*Math.min(3,load.mass);
          tip.add(v.subVectors(target,tip).clampLength(0,d*.23));
          for(const [p,anchor] of held)p.lerp(anchor,.75);
          for(const b of bends)constrain(b,.014+(s.stiffness??30)*.0008);
        }
        contacts();
        for(let j=0;j<6;j++){
          for(let t=0;t<ordered.length;t++)constrain(ordered[j%2?ordered.length-t-1:t],1);
          projectContacts();
        }
      }
      return metrics();
    };
  }
  const sFriction=s.friction??35;
  function metrics(){
    const length=segments.reduce((sum,e)=>sum+e.a.distanceTo(e.b),0);
    contacts();
    let clearance=Infinity;
    for(let j=0;j<pairs.length;j+=2){
      const a=pairs[j],b=pairs[j+1];
      clearance=Math.min(clearance,contact(a.a,a.b,b.a,b.b));
    }
    return {strands,rest,length,clearance,grip,dressing};
  }
  return metrics();
}
export const relax=(g,s)=>simulate(g,s).strands;
