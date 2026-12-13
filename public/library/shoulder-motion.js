import {Vector3,MathUtils} from '../vendor/three/build/three.module.js';

// The GLB has humeri but no separate clavicles. Approximate the shoulder
// girdle with an arc about the sternum in spine space. Derive elevation
// from the humerus direction so axial rotation alone cannot raise a shoulder.
const rests=new WeakMap();
const direction=new Vector3();
export function moveShoulder(arm,forearm,rotation=arm?.quaternion){
  if(!arm||!forearm||!rotation||!forearm.position.lengthSq())return;
  if(!rests.has(arm))rests.set(arm,arm.position.clone());
  const rest=rests.get(arm);
  const side=Math.sign(rest.x);
  const reach=Math.abs(rest.x)*.85;
  direction.copy(forearm.position).normalize().applyQuaternion(rotation);
  const elevation=Math.acos(MathUtils.clamp(-direction.y,-1,1));
  const lift=.44*MathUtils.smoothstep(elevation,.46,1.97);
  const sweep=.30*direction.z*MathUtils.smoothstep(elevation,.2,1.5);
  const horizontal=reach*Math.cos(lift);
  arm.position.set(
    rest.x+side*(horizontal*Math.cos(sweep)-reach),
    rest.y+reach*Math.sin(lift),
    rest.z+horizontal*Math.sin(sweep)
  );
  arm.parent?.children.find(b=>b.name===(side>0?'ShoulderGirdleR':'ShoulderGirdleL'))?.position.copy(arm.position);
}

export function restoreShoulder(arm){
  const rest=rests.get(arm);
  if(!rest)return;
  arm.position.copy(rest);
  arm.parent?.children.find(b=>b.name===(rest.x>0?'ShoulderGirdleR':'ShoulderGirdleL'))?.position.copy(rest);
}
