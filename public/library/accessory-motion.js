import {StrandContacts} from './pendant-cord-motion.js';
import * as T from '../vendor/three/build/three.module.js';

const clamp=T.MathUtils.clamp;

// Angles are relative to the wearer. Tangential acceleration drives lag,
// radial acceleration lifts the free ends, gravity and drag settle both.
export function accessoryMotion({length=.35,arm=.2,damping=6,limit=.32}={}){
  const gravity=16.17/length; // 9.81 m/s² in avatar coordinates
  let omega=0,angle=0,speed=0,lift=0,outward=0;
  const state={angle:0,lift:0,active:false};
  return function advance(dt,turn,reset=false){
    if(reset)omega=angle=speed=lift=outward=0;
    const target=reset||!Number.isFinite(turn)||!(dt>0)?0:clamp(turn/dt,-10,10);
    const wasActive=state.active;
    for(let time=Math.min(dt,.08);time>1e-7;){
      const h=Math.min(time,1/120);
      const change=(target-omega)*(1-Math.exp(-18*h));
      omega+=change;
      speed-=arm/length*change;
      speed-=(gravity*Math.sin(angle)+damping*speed+1.25*omega)*h;
      angle=clamp(angle+speed*h,-limit,limit);
      if(Math.abs(angle)===limit&&speed*angle>0)speed=0;
      outward+=(arm/length*omega*omega*Math.cos(lift)-gravity*Math.sin(lift)-damping*outward)*h;
      lift=clamp(lift+outward*h,0,.5);
      if(lift===0||lift===.5)outward=0;
      time-=h;
    }
    const moving=Math.abs(omega)+Math.abs(speed)+Math.abs(angle)+lift+Math.abs(outward)>.0003;
    if(!moving)omega=angle=speed=lift=outward=0;
    state.angle=angle;state.lift=lift;state.active=moving;
    return moving||wasActive||reset?state:null;
  };
}

// Deform the cord and every bead from the same bind pose. Keep the nape
// fixed and preserve the radial clearance on the changing garment azimuth.
export function necklaceMotion(root,profile){
  const layers=[];
  let layer;
  for(const mesh of root.children){
    if(mesh.geometry.type==='TubeGeometry'){
      const pos=mesh.geometry.attributes.position;
      const low=Math.min(...mesh.geometry.parameters.path.points.map(p=>p.y));
      const drop=.425-low;
      const {tubularSegments:count,radialSegments,radius}=mesh.geometry.parameters;
      const rings=Array.from({length:count+1},()=>new T.Vector3());
      layer={count,stride:radialSegments+1,radius,rings,baseline:pos.array.slice(),pos,rest:pos.array.slice(),beads:[],drop,
        step:accessoryMotion({length:Math.max(.16,drop),limit:.38})};
      mesh.frustumCulled=false;
      layers.push(layer);
    }else layer.beads.push({mesh,base:mesh.position.clone(),radius:Math.max(...mesh.scale.toArray())*9,p:mesh.position.clone(),q:mesh.quaternion.clone()});
  }
  const v=new T.Vector3(),axis=new T.Vector3(0,1,0);
  function move(x,y,z,drop,state){
    const w=T.MathUtils.smoothstep(.425-y,0,drop),a=Math.atan2(x,z);
    const delta=state.angle*w,up=drop*w*(1-Math.cos(delta))*.16;
    const r=Math.hypot(x,z)+profile(a+delta,y+up)-profile(a,y)+state.lift*w*.048;
    v.set(Math.sin(a+delta)*r,y+up,Math.cos(a+delta)*r);
    return delta;
  }
  const field=new StrandContacts();
  root.userData.contact=field;
  let displaced=false;
  function capture(){
    field.clear();
    for(const l of layers){
      l.baseline.set(l.pos.array);
      for(const b of l.beads){b.base.copy(b.mesh.position);field.add(b.base,b.radius);}
      for(let j=0;j<=l.count;j++){
        const p=l.rings[j].set(0,0,0);
        for(let k=0;k<l.stride-1;k++)p.add(v.fromBufferAttribute(l.pos,j*l.stride+k));
        p.divideScalar(l.stride-1);
        field.add(p,l.radius);
      }
    }
  }
  function clear(){
    if(!displaced)return;
    for(const l of layers){
      l.pos.array.set(l.baseline);l.pos.needsUpdate=true;
      for(const b of l.beads)b.mesh.position.copy(b.base);
    }
    displaced=false;
  }
  capture();
  root.userData.clearContact=clear;
  root.userData.avoid=other=>{
    clear();
    for(const l of layers){
      const push=l.rings.map(p=>other.displacement(p,l.radius));
      for(const b of l.beads){
        const t=b.mesh.userData.strandFraction*l.count;
        const shift=other.displacement(b.base,b.radius);
        for(const i of [Math.floor(t),Math.ceil(t)])push[i]=Math.max(push[i],shift);
      }
      push[0]=push[l.count]=Math.max(push[0],push[l.count]);
      // Carry each lift into its neighbours, limiting the bend of the cord.
      for(let pass=0;pass<2;pass++)for(const dir of [1,-1]){
        for(let j=0;j<l.count;j++){
          const i=dir>0?j:l.count-1-j,k=(i+dir+l.count)%l.count;
          push[k]=Math.max(push[k],push[i]-.48*l.rings[i].distanceTo(l.rings[k]));
        }
      }
      push[l.count]=push[0];
      for(const b of l.beads){
        const t=b.mesh.userData.strandFraction*l.count,i=Math.floor(t);
        const shift=T.MathUtils.lerp(push[i],push[i+1],t-i);
        const scale=1+shift/Math.max(1e-8,Math.hypot(b.base.x,b.base.z));
        b.mesh.position.set(b.base.x*scale,b.base.y,b.base.z*scale);
      }
      for(let j=0;j<=l.count;j++){
        const p=l.rings[j],factor=push[j]/Math.max(1e-8,Math.hypot(p.x,p.z));
        for(let k=j*l.stride;k<(j+1)*l.stride;k++){
          l.pos.setX(k,l.baseline[3*k]+p.x*factor);
          l.pos.setZ(k,l.baseline[3*k+2]+p.z*factor);
        }
      }
      l.pos.needsUpdate=true;
    }
    displaced=true;
  };
  return (dt,turn,reset)=>{
    let changed=false;
    for(const {step,pos,rest,beads,drop} of layers){
      const state=step(dt,turn,reset);
      if(!state)continue;
      if(!changed)clear();
      changed=true;
      for(const {mesh,p,q} of beads){
        const rotation=move(p.x,p.y,p.z,drop,state);
        mesh.position.copy(v);
        mesh.quaternion.setFromAxisAngle(axis,rotation).multiply(q);
      }
      for(let i=0;i<rest.length;i+=3){
        move(rest[i],rest[i+1],rest[i+2],drop,state);
        v.toArray(pos.array,i);
      }
      pos.needsUpdate=true;
    }
    if(changed)capture();
    return changed;
  };
}

export {tailMotion} from './pendant-tail-motion.js';
