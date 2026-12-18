import * as T from '../vendor/three/build/three.module.js';

import {contactRibbon} from './ribbon-contact.js';
import {braidMotionProfile} from './braid-motion-profile.js';

// Damped pendulums in the rotating head frame. Euler acceleration produces
// tangential lag, centrifugal acceleration lifts a hanging braid outwards.
// Fixed substeps make the response independent of the rendering frame rate.
export function createBraidMotion(geometry,parameters={}) {
  const position=geometry.getAttribute('position');
  const normal=geometry.getAttribute('normal');
  const rest=position.array.slice(),restNormals=normal.array.slice();
  const ranges=geometry.userData.hairMotionRanges||[];
  const ribbons=(geometry.userData.ribbonMotion||[]).map(({start,sides,centers,direction=1})=>({
    start,sides,direction,centers:centers.map(p=>new T.Vector3(...p)),
    joints:Array.from({length:6},()=>({angle:new T.Vector2(),speed:new T.Vector2()}))
  }));
  const free=new Uint8Array(position.count);
  for(const strip of ribbons){
    free.fill(1,strip.start,strip.start+strip.sides);
    for(let row=1;row<strip.centers.length;row++){
      const start=strip.start+row*strip.sides*strip.direction;
      free.fill(2,start,start+strip.sides);
    }
  }
  const tied=Number(parameters.bundle_tie)>0;
  const isArray=parameters.style==='array';
  const baseWidth=Number(parameters['辫半宽 / m'])||.075;
  const chainPad=isArray?Math.max(.007,baseWidth*.22):Math.max(.010,Math.min(baseWidth*.76,(Number(parameters['径向厚度 / m'])||.042)*1.08));
  const paths=ranges.map(range=>range.pivots.map(p=>new T.Vector3(...p)));
  // A gathered bundle shares a centerline, so its bound ends stay together.
  if(tied&&paths.length>1){
    const curves=paths.map(path=>new T.CatmullRomCurve3(path));
    const count=Math.max(...paths.map(path=>path.length));
    const shared=Array.from({length:count},(_,i)=>curves.reduce((p,c)=>p.add(c.getPointAt(i/(count-1))),new T.Vector3()).divideScalar(curves.length));
    paths.fill(shared);
  }
  const bones=new Uint8Array(position.count),blend=new Float32Array(position.count),weights=new Float32Array(position.count);
  const local=new T.Vector3(),offset=new T.Vector3();
  const chains=ranges.map((range,index)=>{
    const path=paths[index],root=path[0];
    const joints=path.map((pivot,k)=>({pivot,posed:pivot.clone(),rotation:new T.Quaternion(),
      edge:k+1<path.length?path[k+1].clone().sub(pivot):new T.Vector3(),angle:new T.Vector2(),speed:new T.Vector2()}));
    let length=0;
    for(const joint of joints)length+=joint.edge.length();
    for(let i=range.start;i<range.start+range.count;i++){
      if(free[i]===2)continue;
      local.fromArray(rest,i*3);
      weights[i]=T.MathUtils.smoothstep(root.y-local.y,.015,Math.min(.11,length*.23));
      if(!weights[i])continue;
      let best=Infinity;
      for(let k=0;k<joints.length-1;k++){
        const {pivot,edge}=joints[k];
        offset.subVectors(local,pivot);
        const u=T.MathUtils.clamp(offset.dot(edge)/Math.max(1e-10,edge.lengthSq()),0,1);
        const distance=offset.addScaledVector(edge,-u).lengthSq();
        if(distance<best){best=distance;bones[i]=k;blend[i]=u;}
      }
    }
    const variation=isArray?1+.14*Math.sin(index*1.73):1;
    return {...range,length,joints,variation};
  });
  const point=new T.Vector3(),axis=new T.Vector3(),rotation=new T.Quaternion();
  const restDir=new T.Vector3(),posedDir=new T.Vector3(),delta=new T.Vector3();
  const defaults=braidMotionProfile(parameters);
  let flex,drag,lag;
  function configure(values={}){
    const fraction=key=>T.MathUtils.clamp(Number.isFinite(Number(values[key]))?Number(values[key]):defaults[key],0,100)/100;
    flex=fraction('flexibility');drag=fraction('damping');lag=fraction('lag');
  }
  configure(parameters.motion);
  let previousOmega=0,active=false,contact,atRest=false;
  function setContact(value){atRest=false;contact=value;contact.inverse=value.matrix.clone().invert();}

  function restore(){
    position.array.set(rest);normal.array.set(restNormals);
    position.needsUpdate=true;normal.needsUpdate=true;
    geometry.computeBoundingSphere();
  }
  function reset(){
    previousOmega=0;active=false;atRest=false;
    for(const chain of chains)for(const joint of chain.joints){joint.angle.set(0,0);joint.speed.set(0,0);}
    for(const strip of ribbons)for(const joint of strip.joints){joint.angle.set(0,0);joint.speed.set(0,0);}
    for(const strip of ribbons)delete strip.contactPoints;
    restore();
  }
  function advance(dt,turn=0,{paused=false,reset:shouldReset=false}={}){
    if(shouldReset){reset();if(!contact||(!ribbons.length&&!chains.length))return true;turn=0;}
    if((!chains.length&&!ribbons.length)||paused||!Number.isFinite(dt)||dt<=0)return false;
    if(dt>.5){reset();return true;}
    const target=T.MathUtils.clamp((Number.isFinite(turn)?turn:0)/dt,-11,11);
    // Limit a single pointer event to the bandwidth of the moving head.
    dt=Math.min(dt,.12);
    let omega=T.MathUtils.lerp(previousOmega,target,1-Math.exp(-dt/.032));
    if(Math.abs(omega)<1e-5)omega=0;
    const alpha=T.MathUtils.clamp((omega-previousOmega)/dt,-100,100);
    previousOmega=omega;
    const hasRibbonContact=Boolean(contact&&ribbons.length);
    const hasChainContact=Boolean(contact&&chains.length);
    const hasContact=hasRibbonContact||hasChainContact;
    if(!active&&!omega&&!alpha&&(!hasContact||atRest&&contact.twist()===0))return false;
    const steps=Math.ceil(dt*120),h=dt/steps;
    let energy=0;
    for(const chain of chains){
      const {length,joints,variation}=chain;
      for(let step=0;step<steps;step++){
        for(let k=0;k<joints.length-1;k++){
          const j=joints[k],u=(k+.5)/(joints.length-1);
          const lever=Math.max(.10,length*(.46+.28*u));
          const inertia=(1+1.8*lag*u*u)*variation;
          const gravity=9.81/lever;
          const rigidity=(1-flex)*24*(1-.68*u)/variation;
          const coupling=34+(1-lag)*48,parent=joints[Math.max(0,k-1)].angle;
          const transfer=k?lag*.34:0;
          const dragRate=2*Math.sqrt((gravity+rigidity+(k?coupling*.4:0))*inertia)*(.28+.72*drag);
          // In the head frame, angular acceleration acts opposite the turn.
          // Steady rotation flares outward; gravity restores the hanging pose.
          const x=j.pivot.x+.5*j.edge.x,z=j.pivot.z+.5*j.edge.z;
          const drive=(.39+.61*u)*(1-transfer)/lever;
          const ax=(-alpha*z+omega*omega*x)*drive;
          const az=(alpha*x+omega*omega*z)*drive;
          j.speed.x+=(ax-gravity*Math.sin(j.angle.x)-rigidity*j.angle.x+coupling*(parent.x-j.angle.x)-dragRate*j.speed.x)*h/inertia;
          j.speed.y+=(az-gravity*Math.sin(j.angle.y)-rigidity*j.angle.y+coupling*(parent.y-j.angle.y)-dragRate*j.speed.y)*h/inertia;
          j.angle.addScaledVector(j.speed,h);
          const limit=(.42+.43*flex)*(.46+.54*T.MathUtils.smoothstep(u,0,.55));
          if(j.angle.lengthSq()>limit*limit){
            j.angle.setLength(limit);
            j.speed.addScaledVector(j.angle,-Math.max(0,j.angle.dot(j.speed))/(limit*limit));
          }
        }
      }
      for(const j of joints)energy+=j.angle.lengthSq()+j.speed.lengthSq();
    }
    for(const strip of ribbons){
      const anchor=strip.centers[0];
      const segment=anchor.distanceTo(strip.centers[1])*4;
      const spring=38/Math.max(.35,Math.sqrt(segment*8));
      for(let step=0;step<steps;step++){
        for(let k=0;k<strip.joints.length;k++){
          const joint=strip.joints[k],parent=strip.joints[k-1]?.angle;
          const pull=k===0?1:.22;
          const fx=pull*(-alpha*anchor.z+omega*omega*anchor.x);
          const fz=pull*(alpha*anchor.x+omega*omega*anchor.z);
          const friction=2*Math.sqrt(spring)*(.55+.4*drag);
          joint.speed.x+=(fx+spring*((parent?.x||0)*.85-joint.angle.x)-friction*joint.speed.x)*h;
          joint.speed.y+=(fz+spring*((parent?.y||0)*.85-joint.angle.y)-friction*joint.speed.y)*h;
          joint.angle.addScaledVector(joint.speed,h).clampLength(0,1.1);
        }
      }
      for(const joint of strip.joints)energy+=joint.angle.lengthSq()+joint.speed.lengthSq();
    }
    active=energy>1e-8||Math.abs(omega)>.0001;
    if(!active&&!hasContact){reset();return true;}
    let displacement=0;
    for(const chain of chains){
      const {joints}=chain;
      joints[0].posed.copy(joints[0].pivot);
      for(let k=0;k<joints.length-1;k++){
        const j=joints[k],bend=j.angle.length();
        axis.set(-j.angle.y,0,j.angle.x);
        if(bend)axis.multiplyScalar(1/bend);
        j.rotation.setFromAxisAngle(axis,bend);
        joints[k+1].posed.copy(j.edge).applyQuaternion(j.rotation).add(j.posed);
      }
      if(hasChainContact){
        const twist=contact.twist();
        // A braid resting on the chest turns less than its root. Apply the
        // relative yaw before enforcing arc length and shoulder clearance.
        if(parameters.drape==='front'&&contact.headYaw){
          axis.set(0,1,0);
          for(let k=1;k<joints.length;k++){
            const drop=joints[0].pivot.y-joints[k].pivot.y;
            joints[k].posed.applyAxisAngle(axis,-contact.headYaw*.78*T.MathUtils.smoothstep(drop,0,.30));
          }
        }
        // Solve link length and garment clearance together. Finish each
        // iteration outside the cloth instead of pulling the link back in.
        for(let pass=0;pass<5;pass++){
          for(let k=1;k<joints.length;k++){
            const prev=joints[k-1].posed,cur=joints[k].posed,edgeLen=joints[k-1].edge.length();
            if(edgeLen>1e-6){
              delta.subVectors(cur,prev).setLength(edgeLen);
              cur.copy(prev).add(delta);
            }
            point.copy(cur).applyMatrix4(contact.matrix);
            const pad=chainPad*(1-.32*T.MathUtils.smoothstep(k/joints.length,.58,1));
            contact.environment.project(point,pad,twist);
            cur.copy(point).applyMatrix4(contact.inverse);
          }
        }
        for(let k=0;k<joints.length-1;k++){
          const j=joints[k];
          if(j.edge.lengthSq()>1e-10){
            restDir.copy(j.edge).normalize();
            posedDir.subVectors(joints[k+1].posed,j.posed);
            if(posedDir.lengthSq()>1e-10){
              posedDir.normalize();
              j.rotation.setFromUnitVectors(restDir,posedDir);
            }
          }
        }
      }
      // Share the bend on both sides of a joint so the thick locks
      // don't kink at a shoulder contact.
      joints.at(-1).rotation.copy(joints.at(-2).rotation);
      for(let k=joints.length-2;k>0;k--)joints[k].rotation.slerp(joints[k-1].rotation,.5);
      for(let i=chain.start;i<chain.start+chain.count;i++){
        const w=weights[i];
        if(!w)continue;
        const a=joints[bones[i]],b=joints[bones[i]+1],u=blend[i];
        rotation.slerpQuaternions(a.rotation,b.rotation,u);
        local.fromArray(rest,i*3);
        offset.lerpVectors(a.pivot,b.pivot,u);
        point.copy(local).sub(offset).applyQuaternion(rotation).add(offset.lerpVectors(a.posed,b.posed,u));
        local.lerp(point,w);
        if(hasChainContact){
          // Thick plaits can reach inside the collar between two guide
          // points. Constrain the woven surface too, leaving roots attached.
          if(contact.environment.projectBody){
            local.applyMatrix4(contact.matrix);
            contact.environment.projectBody(local,.002*w,contact.twist());
            local.applyMatrix4(contact.inverse);
          }
          displacement=Math.max(displacement,Math.abs(position.getX(i)-local.x),Math.abs(position.getY(i)-local.y),Math.abs(position.getZ(i)-local.z));
        }
        position.setXYZ(i,local.x,local.y,local.z);
        local.fromArray(restNormals,i*3);
        point.copy(local).applyQuaternion(rotation);
        local.lerp(point,w).normalize();
        normal.setXYZ(i,local.x,local.y,local.z);
      }
    }
    // The first ring inherits the knot's motion. Reconstruct the remaining
    // centers from rotated rest segments so a swinging strip cannot stretch.
    for(const strip of ribbons){
      const {centers,sides,start,joints}=strip;
      const center=new T.Vector3();
      for(let j=0;j<sides;j++)center.add(point.fromBufferAttribute(position,start+j));
      center.divideScalar(sides);
      const targets=[center.clone()];
      for(let row=1;row<centers.length;row++){
        const t=(row-1)/(centers.length-1)*joints.length;
        const k=Math.floor(t),a=joints[k].angle,b=joints[Math.min(k+1,joints.length-1)].angle;
        axis.set(-T.MathUtils.lerp(a.y,b.y,t-k),0,T.MathUtils.lerp(a.x,b.x,t-k));
        const bend=axis.length();
        if(bend)axis.multiplyScalar(1/bend);
        rotation.setFromAxisAngle(axis,bend);
        center.add(point.copy(centers[row]).sub(centers[row-1]).applyQuaternion(rotation));
        targets.push(center.clone());
      }
      const pad=point.fromArray(rest,(start+sides*strip.direction)*3).distanceTo(centers[1])+.003;
      const posed=hasRibbonContact?contactRibbon(strip,targets,contact.matrix,contact.environment,dt,turn,contact.twist(),pad):targets;
      const tangent=new T.Vector3(),restTangent=new T.Vector3();
      for(let row=1;row<centers.length;row++){
        tangent.subVectors(posed[row],posed[row-1]).normalize();
        restTangent.subVectors(centers[row],centers[row-1]).normalize();
        rotation.setFromUnitVectors(restTangent,tangent);
        for(let j=0;j<sides;j++){
          const i=start+row*sides*strip.direction+j;
          point.fromArray(rest,i*3).sub(centers[row]).applyQuaternion(rotation).add(posed[row]);
          if(hasRibbonContact){
            point.applyMatrix4(contact.matrix);
            contact.environment.project(point,.001,contact.twist());
            point.applyMatrix4(contact.inverse);
          }
          displacement=Math.max(displacement,Math.abs(position.getX(i)-point.x),Math.abs(position.getY(i)-point.y),Math.abs(position.getZ(i)-point.z));
          position.setXYZ(i,point.x,point.y,point.z);
          point.fromArray(restNormals,i*3).applyQuaternion(rotation);
          normal.setXYZ(i,point.x,point.y,point.z);
        }
      }
    }
    position.needsUpdate=true;normal.needsUpdate=true;
    geometry.computeBoundingSphere();
    atRest=displacement<1e-6&&!active;
    return true;
  }
  return {advance,reset,configure,setContact};
}
