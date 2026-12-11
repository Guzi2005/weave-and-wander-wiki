import {Vector3,Matrix4,Quaternion} from '../../../vendor/three/build/three.module.js';
import {screenPoint} from '../../palm/tracking.js';

const SCALE_PAIRS=[[0,5],[0,9],[0,13],[0,17],[5,17],[5,9],[9,13],[13,17]];
export const WRIST_ASPECT=.76;

// Pose in unmirrored camera pixels, with positive depth away from the lens.
export function wristPose(points,world,label,vw,vh,width,height,measure){
  if(!points||!world||!label?.categoryName||points.length<21||world.length<21)return null;
  const screen=i=>screenPoint(points[i],vw,vh,width,height,false);
  const wrist=screen(0),knuckle=screen(9),indexMcp=screen(5),pinkyMcp=screen(17);

  let products=0,squares=0;
  for(const [a,b] of SCALE_PAIRS){
    const m=Math.hypot(world[a].x-world[b].x,world[a].y-world[b].y);
    if(m<.012)continue;
    const sa=screen(a),sb=screen(b);
    const p=Math.hypot(sa.x-sb.x,sa.y-sb.y);
    products+=m*p;
    squares+=m*m;
  }
  if(squares<.0003)return null;
  const scale=products/squares;

  const alongRaw=new Vector3().subVectors(world[9],world[0]);
  const palmLen=alongRaw.length();
  if(palmLen<.03)return null;
  const along=alongRaw.clone().divideScalar(palmLen);

  // Align the 2D forearm angle to the actual screen landmarks so palm-up and tilted
  // wrists never drift from the visible arm while preserving 3D depth foreshortening.
  const sx=knuckle.x-wrist.x,sy=knuckle.y-wrist.y,sLen=Math.hypot(sx,sy);
  const alongXY=Math.hypot(along.x,along.y);
  if(sLen>8&&alongXY>.15){
    along.set((sx/sLen)*alongXY,(sy/sLen)*alongXY,along.z).normalize();
  }

  const across=new Vector3().subVectors(world[5],world[17]);
  across.addScaledVector(along,-across.dot(along));
  const span=across.length();
  if(span<.02||along.lengthSq()<.9)return null;
  across.normalize();

  // When the hand is face-on (palm-up or back-of-hand), gently lock lateral tilt
  // to the 2D knuckle line without disturbing edge-on 3D depth rotations.
  const ax=indexMcp.x-pinkyMcp.x,ay=indexMcp.y-pinkyMcp.y,aLen=Math.hypot(ax,ay);
  const acrossXY=Math.hypot(across.x,across.y);
  if(aLen>10&&acrossXY>.55){
    across.set((ax/aLen)*acrossXY,(ay/aLen)*acrossXY,across.z);
    across.addScaledVector(along,-across.dot(along));
    if(across.lengthSq()>.01)across.normalize();
  }

  // Bound noisy knuckle spans with palm length, including when the fingers curl.
  const wristMetric=Math.min(palmLen*.97,Math.max(span,palmLen*.86));
  const radius=wristMetric*.40*scale;
  if(!Number.isFinite(radius)||radius<4||radius>Math.max(width,height)*.55)return null;

  const depth=new Vector3().crossVectors(along,across).normalize();
  const basis=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(across,depth,along));

  // Shift down onto the wrist/forearm even when the palm is foreshortened toward the lens.
  const ux=sLen>1?-sx/sLen:-along.x/Math.max(.001,Math.hypot(along.x,along.y));
  const uy=sLen>1?-sy/sLen:-along.y/Math.max(.001,Math.hypot(along.x,along.y));
  const shift=Math.max(sLen*.28,radius*.42);
  const pose={
    x:wrist.x+ux*shift,
    y:wrist.y+uy*shift,
    radius,
    basis,
    hand:label.categoryName,
  };
  if(measure&&alongXY>.2&&sLen>8){
    // The camera sees the narrow axis of the wrist ellipse during a turn.
    const nx=-sy/sLen,ny=sx/sLen;
    const projected=radius*Math.hypot(across.x*nx+across.y*ny,WRIST_ASPECT*(depth.x*nx+depth.y*ny));
    if(projected>=10){
      const fit=measure(pose.x,pose.y,nx,ny,projected,pose.hand);
      if(fit){
        const angle=fit.angle??0,c=Math.cos(angle),s=Math.sin(angle);
        const normal=new Vector3(nx*c-ny*s,nx*s+ny*c,0);
        // Carry wrist roll into the measured plane. A flexed palm can point
        // at the camera while the forearm is still parallel to the screen.
        const oldNormal=new Vector3(nx,ny,0);
        const roll=across.dot(oldNormal);
        const tilt=across.dot(new Vector3().crossVectors(along,oldNormal));
        const z=along.z*(.68-.43*Math.abs(s));
        along.set(normal.y,-normal.x,0).multiplyScalar(Math.sqrt(1-z*z)).setZ(z);
        across.crossVectors(along,normal).multiplyScalar(tilt).addScaledVector(normal,roll).normalize();
        depth.crossVectors(along,across);
        basis.setFromRotationMatrix(new Matrix4().makeBasis(across,depth,along));
        pose.fitAge=0;
        pose.x+=normal.x*fit.offset;
        pose.y+=normal.y*fit.offset;
        pose.radius=fit.radius/Math.hypot(across.dot(normal),WRIST_ASPECT*depth.dot(normal));
        pose.anchor={x:wrist.x+ux*shift,y:wrist.y+uy*shift};
      }
    }
  }
  return pose;
}

export function trackWrist(poses,previous,elapsed){
  if(!poses.length)return null;
  if(!previous)return poses.reduce((a,b)=>a.radius>=b.radius?a:b);
  const cost=p=>Math.hypot(p.x-previous.x,p.y-previous.y)+(p.hand===previous.hand?0:previous.radius*.45);
  let next=poses.reduce((a,b)=>cost(a)<=cost(b)?a:b);
  if(cost(next)>previous.radius*4||elapsed>300)return next;
  // Ease out of an edge fit when a sleeve or motion blur briefly hides the wrist.
  if(next.fitAge===undefined&&previous.fitAge<180&&previous.hand===next.hand){
    const anchor={x:next.x,y:next.y};
    next={...next,fitAge:previous.fitAge+elapsed,anchor};
    if(previous.anchor){
      next.x+=previous.x-previous.anchor.x;
      next.y+=previous.y-previous.anchor.y;
    }
  }
  const k=1-Math.exp(-elapsed/58);
  const mix=(a,b)=>a+(b-a)*k;
  const radiusWeight=next.fitAge>0?1-Math.exp(-elapsed/180):k;
  const radius=previous.radius+(next.radius-previous.radius)*radiusWeight;
  const anchor=previous.anchor&&next.anchor?{x:mix(previous.anchor.x,next.anchor.x),y:mix(previous.anchor.y,next.anchor.y)}:next.anchor;
  return {...next,anchor,x:mix(previous.x,next.x),y:mix(previous.y,next.y),radius,
    basis:previous.basis.clone().slerp(next.basis,radiusWeight)};
}
