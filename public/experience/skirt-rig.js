import * as T from '../vendor/three/build/three.module.js';

import {drapeDelta} from './skirt-model.js';

const levels=24,dt=1/120;
const clamp=T.MathUtils.clamp;

// Reduced height-chain dynamics following papercut-editor/skirtDynamics.ts.
// A shared rig keeps adjacent sewn panels attached. Each bone influences two
// neighbouring vertex rows; its transform is measured about the skirt axis.
export function createSkirtRig(design,floor=-Infinity){
  const response=drapeDelta(design);
  const spring=(1+.85*response.bending)/(1+.8*response.weight);
  const spread=(1+.85*response.opening)/(1+.7*response.weight);
  const height=design.length/100,root=new T.Group();
  const bones=[],lag=new Float64Array(levels+1),lagSpeed=new Float64Array(levels+1);
  const open=new Float64Array(levels+1),openSpeed=new Float64Array(levels+1);
  const contact=Array.from({length:levels+1},(_,i)=>
    T.MathUtils.smoothstep(floor-height*(1-i/levels),-.02,.09));
  for(let i=0;i<=levels;i++){
    const bone=new T.Bone();bone.name='PleatRing'+i;
    bone.position.y=height*(1-i/levels);root.add(bone);bones.push(bone);
  }
  root.updateMatrixWorld(true);
  const skeleton=new T.Skeleton(bones);
  let omega=0,accumulator=0;
  function skin(geometry,rows,columns,range){
    const count=(rows+1)*(columns+1),indices=new Uint16Array(count*4),weights=new Float32Array(count*4);
    for(let r=0;r<=rows;r++){
      const row=(range[0]+(range[1]-range[0])*r/rows)*levels;
      const i=Math.floor(row),j=Math.min(i+1,levels),w=row-i;
      for(let c=0;c<=columns;c++){
        const offset=4*(r*(columns+1)+c);
        indices[offset]=i;indices[offset+1]=j;weights[offset]=1-w;weights[offset+1]=w;
      }
    }
    geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));
    geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  }
  function reset(){
    lag.fill(0);lagSpeed.fill(0);open.fill(0);openSpeed.fill(0);omega=0;accumulator=0;
  }
  function step(elapsed,angularVelocity,strength){
    accumulator+=Math.min(.08,elapsed);
    const goal=clamp(angularVelocity,-12,12);
    while(accumulator>=dt){
      accumulator-=dt;
      const previous=omega;
      omega+=(goal-omega)*(1-Math.exp(-dt*15));
      const acceleration=clamp((omega-previous)/dt,-85,85);
      for(let i=1;i<=levels;i++){
        const v=i/levels,k=(22*spring/height)/(.45+.55*v);
        const drag=omega*(v*.21+contact[i]*3.5);
        lagSpeed[i]+=(-k*lag[i]-1.12*Math.sqrt(k)*lagSpeed[i]-acceleration*v*.52-drag)*dt;
        lag[i]=clamp(lag[i]+lagSpeed[i]*dt,-.85,.85);
        const radius=T.MathUtils.lerp(design.waist,design.hem,v)/(200*Math.PI);
        const force=omega*omega*radius,target=force/(9.81+force)*v*v*.66*spread;
        openSpeed[i]+=(25*(target-open[i])-6.4*openSpeed[i])*dt;
        open[i]=clamp(open[i]+openSpeed[i]*dt,0,.66);
      }
    }
    let moving=false;
    for(let i=1;i<=levels;i++){
      const v=i/levels;
      // Cloth resting on the floor responds less to the wearer's rotation.
      const mobility=1-.84*contact[i];
      const opening=open[i]*strength*mobility;
      const twist=lag[i]*strength;
      const targetAngle=Math.abs(twist)>.00001?twist:0;
      if(Math.abs(bones[i].rotation.y-targetAngle)>.000005 || Math.abs(bones[i].scale.x-(1+opening))>.000005)moving=true;
      bones[i].rotation.y=targetAngle;
      bones[i].scale.set(1+opening,1,1+opening);
      bones[i].position.y=height*(1-v)+height*v*opening*.21;
    }
    return moving;
  }
  // Imported panels, facings and stitches have unrelated tessellations.
  // Interpolate the same two rings by height in the wearer's coordinates.
  function bindSurface(rest,top,bottom,axis=0){
    const rows=new Float32Array(rest.length/3);
    for(let k=0;k<rows.length;k++)rows[k]=levels*clamp((top-rest[3*k+1])/(top-bottom),0,1);
    const matrix=new Float64Array((levels+1)*3);
    return out=>{
      for(let j=0;j<=levels;j++){
        const bone=bones[j],angle=bone.rotation.y;
        matrix[3*j]=Math.cos(angle)*bone.scale.x;
        matrix[3*j+1]=Math.sin(angle)*bone.scale.x;
        matrix[3*j+2]=(bone.position.y/height-(1-j/levels))*(top-bottom);
      }
      for(let k=0,i=0;k<rows.length;k++,i+=3){
        const j=Math.min(levels-1,rows[k]|0),w=rows[k]-j,l=3*j;
        const a=matrix[l]*(1-w)+matrix[l+3]*w,b=matrix[l+1]*(1-w)+matrix[l+4]*w;
        const x=rest[i],z=rest[i+2]-axis;
        out[i]=a*x+b*z;
        out[i+1]=rest[i+1]+matrix[l+2]*(1-w)+matrix[l+5]*w;
        out[i+2]=axis+a*z-b*x;
      }
    };
  }
  return {root,skeleton,skin,bindSurface,step,reset,dispose(){skeleton.dispose();root.removeFromParent();}};
}
