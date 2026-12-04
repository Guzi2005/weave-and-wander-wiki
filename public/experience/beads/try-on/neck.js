import {Matrix4,Quaternion,Vector3} from '../../../vendor/three/build/three.module.js';
import {screenPoint} from '../../palm/tracking.js';

// The shoulder line provides roll and yaw; visible hips also constrain scale
// for a wearer turning in profile. The origin is at the base of the neck.
export function neckPose(points,world,vw,vh,width,height){
  const visible=i=>points?.[i]&&(points[i].visibility??1)>.5&&
    [points[i].x,points[i].y,world?.[i]?.x,world?.[i]?.y,world?.[i]?.z].every(Number.isFinite);
  if(!visible(11)||!visible(12))return null;
  const across=new Vector3().subVectors(world[11],world[12]);
  const span=across.length();
  if(span<.12||span>.65)return null;
  across.normalize();
  const down=new Vector3(0,1,0);
  if(visible(23)&&visible(24)){
    down.copy(world[23]).add(world[24]).sub(world[11]).sub(world[12]);
  }
  down.addScaledVector(across,-across.dot(down));
  if(down.lengthSq()<.001)return null;
  down.normalize();
  const back=new Vector3().crossVectors(across,down);
  const screen=i=>screenPoint(points[i],vw,vh,width,height,false);
  let pixels=0,metres=0;
  for(const [i,j] of [[11,12],[11,23],[12,24]]){
    if(!visible(i)||!visible(j))continue;
    const m=Math.hypot(world[i].x-world[j].x,world[i].y-world[j].y);
    if(m<.035)continue;
    const a=screen(i),b=screen(j);metres+=m*m;pixels+=m*Math.hypot(a.x-b.x,a.y-b.y);
  }
  if(!metres)return null;
  const a=screen(11),b=screen(12),scale=pixels/metres;
  const radius=.18*span*scale;
  if(radius<3||radius>Math.max(width,height)*.5)return null;
  return {x:(a.x+b.x)/2-.54*radius*down.x,y:(a.y+b.y)/2-.54*radius*down.y,
    radius,basis:new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(across,down,back))};
}
