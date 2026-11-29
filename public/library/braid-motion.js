import * as T from '../vendor/three/build/three.module.js';

import {braidMotionProfile} from './braid-motion-profile.js';

// Damped pendulums in the rotating head frame. Euler acceleration produces
// tangential lag, centrifugal acceleration lifts a hanging braid outwards.
// Fixed substeps make the response independent of the rendering frame rate.
export function createBraidMotion(geometry,parameters={}) {
  const position=geometry.getAttribute('position');
  const normal=geometry.getAttribute('normal');
  const rest=position.array.slice(),restNormals=normal.array.slice();
  const ranges=geometry.userData.hairMotionRanges||[];
  const tied=Number(parameters.bundle_tie)>0;
  const sharedRoot=new T.Vector3();
  for(const range of ranges)sharedRoot.add(new T.Vector3(...range.root));
  if(ranges.length)sharedRoot.divideScalar(ranges.length);
  const chains=ranges.map(range=>{
    const root=tied?sharedRoot.clone():new T.Vector3(...range.root);
    let length=.1;
    for(let i=range.start;i<range.start+range.count;i++)length=Math.max(length,root.y-rest[i*3+1]);
    return {...range,root,length,angle:new T.Vector2(),velocity:new T.Vector2(),tip:new T.Vector2(),tipVelocity:new T.Vector2()};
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
  let previousOmega=0,active=false;

  function restore(){
    position.array.set(rest);normal.array.set(restNormals);
    position.needsUpdate=true;normal.needsUpdate=true;
    geometry.computeBoundingSphere();
  }
  function reset(){
    previousOmega=0;active=false;
    for(const chain of chains){chain.angle.set(0,0);chain.velocity.set(0,0);chain.tip.set(0,0);chain.tipVelocity.set(0,0);}
    restore();
  }
  function advance(dt,turn=0,{paused=false,reset:shouldReset=false}={}){
    if(shouldReset){reset();return true;}
    if(!chains.length||paused||!Number.isFinite(dt)||dt<=0)return false;
    if(dt>.15){reset();return true;}
    const omega=T.MathUtils.clamp((Number.isFinite(turn)?turn:0)/dt,-14,14);
    const alpha=T.MathUtils.clamp((omega-previousOmega)/dt,-100,100);
    previousOmega=omega;
    if(!active&&!omega&&!alpha)return false;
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
        chain.tipVelocity.x+=(follow*(angle.x-chain.tip.x)-tipDrag*chain.tipVelocity.x)*h;
        chain.tipVelocity.y+=(follow*(angle.y-chain.tip.y)-tipDrag*chain.tipVelocity.y)*h;
        chain.tip.addScaledVector(chain.tipVelocity,h);
      }
      energy+=angle.lengthSq()+velocity.lengthSq()+chain.tip.lengthSq()+chain.tipVelocity.lengthSq();
    }
    active=energy>1e-8||Math.abs(omega)>.0001;
    if(!active){reset();return true;}
    for(const chain of chains){
      for(let i=chain.start;i<chain.start+chain.count;i++){
        const w=weights[i];
        if(!w)continue;
        const mix=lag*w;
        const swingX=w*T.MathUtils.lerp(chain.angle.x,chain.tip.x,mix);
        const swingZ=w*T.MathUtils.lerp(chain.angle.y,chain.tip.y,mix);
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
    position.needsUpdate=true;normal.needsUpdate=true;
    geometry.computeBoundingSphere();
    return true;
  }
  return {advance,reset,configure};
}
