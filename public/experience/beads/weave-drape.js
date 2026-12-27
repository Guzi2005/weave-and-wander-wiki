import * as T from '../../vendor/three/build/three.module.js';

// The bore runs along local X, the direction used by the threaded seed beads.
export function grainGeometry(seed){
  const outline=seed?[[.16,-.49],[.34,-.48],[.46,-.32],[.5,0],[.46,.32],[.34,.48],[.16,.49]]:
    [[.14,-.48],[.35,-.35],[.47,-.17],[.5,0],[.47,.17],[.35,.35],[.14,.48]];
  const points=[...outline,outline[0]].map(([r,x])=>new T.Vector2(r,x));
  return new T.LatheGeometry(points,10).rotateZ(-Math.PI/2);
}

// Integrate in the wearer's rotating frame. Neighbouring beads exchange
// corrections according to inverse mass. Only attachment points are fixed.
export function drape(nodes,edges,profile,radius){
  const pts=nodes.map(n=>new T.Vector3(n.x,n.y,n.z)),prev=pts.map(p=>p.clone());
  const velocity=new T.Vector3(),delta=new T.Vector3();
  let omega=0,active=0,remainder=0,rotation=0;
  function advance(dt,turn=0,reset=false){
    if(reset){
      active=omega=remainder=rotation=0;
      pts.forEach((p,i)=>prev[i].copy(p.copy(nodes[i])));
      return true;
    }
    if(Math.abs(turn)>1e-6)active=2;
    if(active<=0||dt<=0)return false;
    rotation+=turn;
    const elapsed=Math.min(dt,.06),h=1/120;
    remainder+=elapsed;
    const steps=Math.floor(remainder/h);
    if(!steps)return true;
    remainder-=steps*h;
    const target=T.MathUtils.clamp(rotation/(steps*h),-9,9);
    rotation=0;
    for(let step=0;step<steps;step++){
      const alpha=(target-omega)*19;
      omega+=alpha*h;
      for(let i=0;i<pts.length;i++){
        const p=pts[i],n=nodes[i],w=n.weight;
        if(!w)continue;
        velocity.subVectors(p,prev[i]).multiplyScalar(Math.exp(-h*7));
        prev[i].copy(p);
        const k=n.spring;
        p.add(velocity);
        p.x+=h*h*((n.x-p.x)*k+w*(omega*omega*p.x-alpha*p.z));
        p.z+=h*h*((n.z-p.z)*k+w*(omega*omega*p.z+alpha*p.x));
        p.y+=h*h*((n.y-p.y)*k-w*radius*6);
      }
      for(let pass=0;pass<4;pass++){
        for(const {i,j,rest} of edges){
          const a=pts[i],b=pts[j],wa=nodes[i].weight,wb=nodes[j].weight;
          const len=delta.subVectors(b,a).length();
          if(!len||!(wa+wb))continue;
          delta.multiplyScalar((len-rest)/(len*(wa+wb)));
          a.addScaledVector(delta,wa);b.addScaledVector(delta,-wb);
        }
      }
      if(profile)for(let i=0;i<pts.length;i++){
        const p=pts[i],n=nodes[i];
        if(!n.weight)continue;
        const min=profile(Math.atan2(p.x,p.z),p.y)+n.clearance;
        const dist=Math.hypot(p.x,p.z);
        if(dist<min&&dist>0){p.x*=min/dist;p.z*=min/dist}
      }
    }
    active-=elapsed;
    if(active<=0){
      omega=remainder=0;
      pts.forEach((p,i)=>prev[i].copy(p));
    }
    return true;
  }
  return {pts,advance};
}

// Measure the two runs on the body surface. Reserve a short free end,
// then spend slack below the nape before extending the free ends.
export function backTie(ends,length,profile,radius,loop){
  const nodes=[],edges=[],runs=[],clearance=radius*(loop ? .08 : .036);
  const surface=(a,y)=>{
    const r=(profile?.(a,y)??radius)+clearance;
    return new T.Vector3(Math.sin(a)*r,y,Math.cos(a)*r);
  };
  const y=loop?.knotY??Math.min(...ends.map(p=>p.y));
  const bridge=(start,side,drop)=>{
    if(loop)return loop.cord(start,side);
    const phase=Math.atan2(start.x,start.z);
    return Array.from({length:25},(_,i)=>{
      const t=i/24;
      return i?surface(T.MathUtils.lerp(phase,side*Math.PI,t),y-drop*t**1.35):start.clone();
    });
  };
  const distance=path=>path.slice(1).reduce((sum,p,i)=>sum+p.distanceTo(path[i]),0);
  const used=h=>Math.max(...ends.map((p,i)=>distance(bridge(p,i?1:-1,h))));
  const slack=Math.max(0,length-used(0));
  let low=0,high=loop?0:slack*.66;
  for(let i=0;high&&i<12;i++){
    const mid=(low+high)/2;
    if(used(mid)>length-slack*.34)high=mid;else low=mid;
  }
  let knot;
  ends.forEach((p,i)=>{
    const side=i?1:-1,path=bridge(p,side,low);
    let remaining=length-distance(path);
    const run=[];
    function add(point,weight){
      const j=nodes.length;
      nodes.push({...point,weight,clearance,spring:weight?(loop?54:32):0});
      if(run.length)edges.push({i:run.at(-1),j,rest:point.distanceTo(nodes[run.at(-1)])});
      run.push(j);
    }
    path.forEach((point,j)=>{
      if(j===path.length-1&&i){
        edges.push({i:run.at(-1),j:knot,rest:point.distanceTo(path[j-1])});
        run.push(knot);
      }else add(point,.55*j/(path.length-1));
    });
    knot=run.at(-1);
    if(loop){
      nodes[knot].clearance=radius*.105;
    }
    const free=remaining;
    for(let j=1;j<=32&&remaining>1e-6;j++){
      const t=j/32,a=Math.PI+side*Math.min(.24,free/radius*.22)*(1-Math.exp(-4*t));
      const point=surface(a,y-low-free*t),prev=nodes[run.at(-1)];
      const dist=point.distanceTo(prev);
      if(dist>remaining)point.lerp(prev,1-remaining/dist);
      add(point,1);remaining-=dist;
    }
    runs.push(run);
  });
  const sim=drape(nodes,edges,profile,radius);
  return {...sim,knot,runs:runs.map(ids=>ids.map(i=>sim.pts[i]))};
}

export function tieKnot(tie,radius,material){
  const knot=new T.Mesh(new T.TorusKnotGeometry(radius*.044,radius*.018,36,6),material);
  knot.name='SyliankaKnot';
  knot.position.copy(tie.pts[tie.knot]);
  return knot;
}
