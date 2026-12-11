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
      layer={pos,rest:pos.array.slice(),beads:[],drop,
        step:accessoryMotion({length:Math.max(.16,drop),limit:.38})};
      mesh.frustumCulled=false;
      layers.push(layer);
    }else layer.beads.push({mesh,p:mesh.position.clone(),q:mesh.quaternion.clone()});
  }
  const v=new T.Vector3(),axis=new T.Vector3(0,1,0);
  function move(x,y,z,drop,state){
    const w=T.MathUtils.smoothstep(.425-y,0,drop),a=Math.atan2(x,z);
    const delta=state.angle*w,up=drop*w*(1-Math.cos(delta))*.16;
    const r=Math.hypot(x,z)+profile(a+delta,y+up)-profile(a,y)+state.lift*w*.048;
    v.set(Math.sin(a+delta)*r,y+up,Math.cos(a+delta)*r);
    return delta;
  }
  return (dt,turn,reset)=>{
    let changed=false;
    for(const {step,pos,rest,beads,drop} of layers){
      const state=step(dt,turn,reset);
      if(!state)continue;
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
    return changed;
  };
}

// Each tassel branch rotates around its own knot, independently of the eye.
export function tailMotion(rig,scale){
  const tails=rig.tailRigs.map(({group},i)=>{
    const particles=rig.layout.branches[i].particles;
    const anchor=new T.Vector3(...particles[0].worldInit);
    const length=anchor.distanceTo(new T.Vector3(...particles.at(-1).worldInit));
    return {group,anchor,step:accessoryMotion({length:Math.max(.09,length*scale),arm:.075,damping:8,limit:.24})};
  });
  return (dt,turn,reset)=>{
    for(const {group,anchor,step} of tails){
      const state=step(dt,turn,reset);
      if(!state)continue;
      group.rotation.set(-state.lift*.26,0,state.angle);
      group.position.copy(anchor).applyQuaternion(group.quaternion).negate().add(anchor);
    }
  };
}
