import * as T from '../vendor/three/build/three.module.js';

// Each guide is a hanging inextensible string. Transform the old knots into
// the new cap frame before integrating, so the tip lags behind the root.
export function yarnGuide(length,segments=8){
  const step=length/segments;
  const points=Array.from({length:segments+1},(_,i)=>new T.Vector3(0,-step*i,0));
  const prev=points.map(p=>p.clone()),v=new T.Vector3(),d=new T.Vector3();
  const gravity=new T.Vector3(),old=new T.Quaternion(),inv=new T.Quaternion(),rotation=new T.Quaternion();
  const last=new T.Vector3(),shift=new T.Vector3();
  let ready=false;
  function advance(dt,orientation,origin,swing=1,reset=false,contact){
    inv.copy(orientation).invert();
    rotation.copy(inv).multiply(old);
    shift.subVectors(last,origin).applyQuaternion(inv).clampLength(0,length*.28);
    last.copy(origin);old.copy(orientation);
    if(!ready||reset||!swing){
      points.forEach((p,i)=>prev[i].copy(p.set(0,-step*i,0)));
      ready=true;return true;
    }
    gravity.set(0,-9.81,0).applyQuaternion(inv);
    const duration=Math.min(.05,dt),steps=Math.max(1,Math.ceil(duration*180)),h=duration/steps;
    let moved=false;
    for(let i=1;i<=segments;i++){
      for(const p of [points[i],prev[i]]){
        v.copy(p).applyQuaternion(rotation).add(shift);
        p.lerp(v,Math.min(1,swing)*i/segments);
      }
    }
    for(let k=0;k<steps;k++){
      for(let i=1;i<=segments;i++){
        const p=points[i];
        v.subVectors(p,prev[i]).multiplyScalar(Math.exp(-h*7)).clampLength(0,step*.4);
        prev[i].copy(p);
        p.add(v).addScaledVector(gravity,h*h);
        // The binding holds the first fibres aligned with the cap.
        p.x*=1-h*(segments-i)*.55;p.z*=1-h*(segments-i)*.55;
        if(i===1)p.set(0,-step,0);
      }
      // Resist a hinge at a single ring but let the last ring swing freely.
      for(let i=2;i<segments;i++){
        d.lerpVectors(points[i-1],points[i+1],.5);
        points[i].lerp(d,.22);
      }
      for(let n=0;n<7;n++)for(let i=2;i<=segments;i++){
        const a=points[i-1],b=points[i];
        d.subVectors(b,a);
        d.multiplyScalar((1-step/Math.max(1e-9,d.length()))*(i===2?1:.5));
        if(i>2)a.add(d);
        b.sub(d);
        if(contact&&n%3===0)contact(b,i/segments);
      }
    }
    for(let i=1;i<=segments;i++)if(prev[i].distanceToSquared(points[i])>1e-13)moved=true;
    return moved;
  }
  return {advance,points};
}

// CylinderGeometry is rooted at y=0. Keep its cross-sections and flex the
// shaft instead of rotating the entire bundle as one rigid object.
const restPositions=new WeakMap();
export function flexYarn(mesh,guide,spreadX=0,spreadZ=0){
  const g=mesh.geometry,a=g.attributes.position;
  if(!restPositions.has(g))restPositions.set(g,a.array.slice());
  const rest=restPositions.get(g);
  const n=guide.points.length-1,L=g.parameters.height;
  for(let j=0;j<a.count;j++){
    const k=3*j,u=Math.min(1,Math.max(0,-rest[k+1]/L)),p=guide.points[Math.round(n*u)];
    a.setXYZ(j,rest[k]+p.x+spreadX*u,p.y,rest[k+2]+p.z+spreadZ*u);
  }
  a.needsUpdate=true;g.boundingSphere=null;
}
export function longTassel(length,color,spread=1,swing=1){
  const group=new T.Group(),mat=new T.MeshStandardMaterial({color,roughness:.78});
  const add=(name,g,y)=>{
    const m=new T.Mesh(g,mat);m.name=name;m.position.y=y;group.add(m);return m;
  };
  add('束头',new T.SphereGeometry(.019,18,12),-.019);
  add('绕线',new T.CylinderGeometry(.017,.018,.04,20),-.044);
  const shades=[.78,.91,1,1.12,1.24].map(f=>{
    const m=mat.clone();m.color.multiplyScalar(f);return m;
  });
  const guides=[1,.98,1.02,.995].map(f=>yarnGuide(length*f));
  const fibres=[];
  for(let i=0;i<56;i++){
    const angle=i*2.4,r=Math.sqrt((i+.5)/56),x=Math.cos(angle)*r,z=Math.sin(angle)*r;
    const m=add('穗丝',new T.CylinderGeometry(.0033,.0042,length,6,8).translate(0,-length/2,0),-.061);
    m.material=shades[i%5];
    m.position.x=.015*x;m.position.z=.015*z;
    fibres.push({m,x,z,guide:guides[i%4]});
  }
  const q=new T.Quaternion(),origin=new T.Vector3();
  function tick(dt,turn,reset=false,contact){
    group.updateWorldMatrix(true,false);
    group.getWorldPosition(origin);group.getWorldQuaternion(q);
    let moved=false;
    for(const guide of guides)moved=guide.advance(dt,q,origin,swing,reset,contact)||moved;
    for(const {m,x,z,guide} of fibres){
      const flare=.013*spread*(1+Math.min(1.6,Math.abs(turn)/Math.max(dt,.001)*.32)*swing);
      flexYarn(m,guide,x*flare,z*flare);
    }
    return moved;
  }
  tick(0,0,true);
  return {group,tick};
}
