import {Vector3,Matrix4,Quaternion} from '../../../vendor/three/build/three.module.js';
import {CAN_DIAMETER_M,palmPose,screenPoint} from '../../palm/tracking.js';

// Pose in unmirrored camera pixels, with positive depth away from the lens.
export function wristPose(points,world,label,vw,vh,width,height){
  const palm=palmPose(points,world,label,vw,vh,width,height,false);
  if(!palm)return null;
  const wrist=screenPoint(points[0],vw,vh,width,height,false);
  const knuckle=screenPoint(points[9],vw,vh,width,height,false);
  const along=new Vector3().subVectors(world[9],world[0]).normalize();
  const across=new Vector3().subVectors(world[5],world[17]);
  across.addScaledVector(along,-across.dot(along));
  const span=across.length();
  if(span<.02||along.lengthSq()<.9)return null;
  across.normalize();
  const depth=new Vector3().crossVectors(along,across);
  const basis=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(across,depth,along));
  return {x:wrist.x+(wrist.x-knuckle.x)*.25,y:wrist.y+(wrist.y-knuckle.y)*.25,
    radius:(span*.50+.003)*palm.diameter/CAN_DIAMETER_M,basis,hand:label.categoryName};
}

export function trackWrist(poses,previous,elapsed){
  if(!poses.length)return null;
  if(!previous)return poses.reduce((a,b)=>a.radius>=b.radius?a:b);
  const cost=p=>Math.hypot(p.x-previous.x,p.y-previous.y)+(p.hand===previous.hand?0:previous.radius*.45);
  const next=poses.reduce((a,b)=>cost(a)<=cost(b)?a:b);
  if(cost(next)>previous.radius*4||elapsed>300)return next;
  const k=1-Math.exp(-elapsed/58);
  const mix=(a,b)=>a+(b-a)*k;
  return {...next,x:mix(previous.x,next.x),y:mix(previous.y,next.y),radius:mix(previous.radius,next.radius),
    basis:previous.basis.clone().slerp(next.basis,k)};
}
