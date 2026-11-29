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
  const ribbons=(geometry.userData.ribbonMotion||[]).map(({start,sides,centers})=>({
    start,sides,centers:centers.map(p=>new T.Vector3(...p)),
    joints:Array.from({length:6},()=>({angle:new T.Vector2(),speed:new T.Vector2()}))
  }));
  const free=new Uint8Array(position.count);
  for(const strip of ribbons){
    free.fill(1,strip.start,strip.start+strip.sides);
    free.fill(2,strip.start+strip.sides,strip.start+strip.sides*strip.centers.length);
  }
  const tied=Number(parameters.bundle_tie)>0;
  const sharedRoot=new T.Vector3();
  for(const range of ranges)sharedRoot.add(new T.Vector3(...range.root));
  if(ranges.length)sharedRoot.divideScalar(ranges.length);
  const chains=ranges.map(range=>{
    const root=tied?sharedRoot.clone():new T.Vector3(...range.root);
    let length=.1;
    for(let i=range.start;i<range.start+range.count;i++)if(!free[i])length=Math.max(length,root.y-rest[i*3+1]);
    return {...range,root,length,angle:new T.Vector2(),velocity:new T.Vector2(),followers:Array.from({length:3},()=>({angle:new T.Vector2(),speed:new T.Vector2()}))};
  });
  const weights=new Float32Array(position.count);
  for(const chain of chains){
    for(let i=chain.start;i<chain.start+chain.count;i++){
      weights[i]=T.MathUtils.smoothstep(chain.root.y-rest[i*3+1],.015,chain.length*.7);
    }
  }
  const point=new T.Vector3(),axis=new T.Vector3(),rotation=new T.Quaternion();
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
    for(const chain of chains){chain.angle.set(0,0);chain.velocity.set(0,0);for(const joint of chain.followers){joint.angle.set(0,0);joint.speed.set(0,0);}}
    for(const strip of ribbons)for(const joint of strip.joints){joint.angle.set(0,0);joint.speed.set(0,0);}
    for(const strip of ribbons)delete strip.contactPoints;
    restore();
  }
  function advance(dt,turn=0,{paused=false,reset:shouldReset=false}={}){
    if(shouldReset){reset();if(!contact||!ribbons.length)return true;turn=0;}
    if((!chains.length&&!ribbons.length)||paused||!Number.isFinite(dt)||dt<=0)return false;
    if(dt>.15){reset();return true;}
    const omega=T.MathUtils.clamp((Number.isFinite(turn)?turn:0)/dt,-14,14);
    const alpha=T.MathUtils.clamp((omega-previousOmega)/dt,-100,100);
    previousOmega=omega;
    const hasContact=Boolean(contact&&ribbons.length);
    if(!active&&!omega&&!alpha&&(!hasContact||atRest&&contact.twist()===0))return false;
    const steps=Math.ceil(dt*120),h=dt/steps;
    let energy=0;
    for(const chain of chains){
      const {root,length,angle,velocity}=chain;
      const stiffness=(9.81/Math.max(.12,length*.65)+8)*(1.75-1.30*flex);
      const damping=2*Math.sqrt(stiffness)*(.24+.84*drag);
      const forceX=(alpha*root.z+omega*omega*root.x)/Math.max(.18,length);
      const forceZ=(-alpha*root.x+omega*omega*root.z)/Math.max(.18,length);
      const follow=90-68*lag,limit=.35+.63*flex;
      for(let i=0;i<steps;i++){
        velocity.x+=(forceX-stiffness*angle.x-damping*velocity.x)*h;
        velocity.y+=(forceZ-stiffness*angle.y-damping*velocity.y)*h;
        angle.addScaledVector(velocity,h);
        const magnitude=angle.length();
        if(magnitude>limit){angle.multiplyScalar(limit/magnitude);velocity.multiplyScalar(.5);}
        const tipDrag=2*Math.sqrt(follow)*(.55+.52*drag);
        let parent=angle;
        for(const joint of chain.followers){
          joint.speed.x+=(follow*(parent.x-joint.angle.x)-tipDrag*joint.speed.x)*h;
          joint.speed.y+=(follow*(parent.y-joint.angle.y)-tipDrag*joint.speed.y)*h;
          joint.angle.addScaledVector(joint.speed,h);
          parent=joint.angle;
        }
      }
      energy+=angle.lengthSq()+velocity.lengthSq();
      for(const joint of chain.followers)energy+=joint.angle.lengthSq()+joint.speed.lengthSq();
    }
    for(const strip of ribbons){
      const anchor=strip.centers[0];
      const segment=anchor.distanceTo(strip.centers[1])*4;
      const spring=38/Math.max(.35,Math.sqrt(segment*8));
      for(let step=0;step<steps;step++){
        for(let k=0;k<strip.joints.length;k++){
          const joint=strip.joints[k],parent=strip.joints[k-1]?.angle;
          const pull=k===0?1:.22;
          const fx=pull*(alpha*anchor.z+omega*omega*anchor.x);
          const fz=pull*(-alpha*anchor.x+omega*omega*anchor.z);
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
    for(const chain of chains){
      for(let i=chain.start;i<chain.start+chain.count;i++){
        const w=weights[i];
        if(!w||free[i]===2)continue;
        const depth=T.MathUtils.clamp((chain.root.y-rest[i*3+1])/chain.length,0,1);
        const joint=depth*lag*chain.followers.length,k=Math.floor(joint);
        const a=k===0?chain.angle:chain.followers[k-1].angle;
        const b=chain.followers[Math.min(k,chain.followers.length-1)].angle;
        const swingX=w*T.MathUtils.lerp(a.x,b.x,joint-k);
        const swingZ=w*T.MathUtils.lerp(a.y,b.y,joint-k);
        axis.set(-swingZ,0,swingX);
        const bend=axis.length();
        if(bend)axis.multiplyScalar(1/bend);
        rotation.setFromAxisAngle(axis,bend);
        point.fromArray(rest,i*3).sub(chain.root).applyQuaternion(rotation).add(chain.root);
        position.setXYZ(i,point.x,point.y,point.z);
        point.fromArray(restNormals,i*3).applyQuaternion(rotation);
        normal.setXYZ(i,point.x,point.y,point.z);
      }
    }
    let displacement=0;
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
      const pad=point.fromArray(rest,(start+sides)*3).distanceTo(centers[1])+.003;
      const posed=hasContact?contactRibbon(strip,targets,contact.matrix,contact.environment,dt,turn,contact.twist(),pad):targets;
      const tangent=new T.Vector3(),restTangent=new T.Vector3();
      for(let row=1;row<centers.length;row++){
        tangent.subVectors(posed[row],posed[row-1]).normalize();
        restTangent.subVectors(centers[row],centers[row-1]).normalize();
        rotation.setFromUnitVectors(restTangent,tangent);
        for(let j=0;j<sides;j++){
          const i=start+row*sides+j;
          point.fromArray(rest,i*3).sub(centers[row]).applyQuaternion(rotation).add(posed[row]);
          if(hasContact){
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
