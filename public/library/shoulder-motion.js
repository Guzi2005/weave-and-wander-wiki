import {Quaternion,Vector3,MathUtils} from '../vendor/three/build/three.module.js';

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
  // The relaxed pose already has a splayed humerus. Keep its root fixed
  // through that range, then rotate the clavicle up and medially.
  const raise=MathUtils.smoothstep(elevation,.566,Math.PI/2);
  const lift=.44*MathUtils.smoothstep(elevation,.46,1.97)+.255*raise;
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

// The rest mesh already splays the humerus and bends the forearm inward.
// Match bone directions, without changing the relaxed pose or bone lengths.
export function poseBlouseArm(model,side,lift){
  const arm=model.getObjectByName('UpperArm'+side);
  const elbow=model.getObjectByName('Forearm'+side);
  const hand=model.getObjectByName('Hand'+side);
  const sign=side==='L'?-1:1;
  const t=MathUtils.clamp(lift/58,0,1);
  const horizontal=new Vector3(sign,0,0);
  const end=new Quaternion().setFromUnitVectors(elbow.position.clone().normalize(),horizontal);
  arm.rotation.set(0,0,sign*.21);
  arm.quaternion.slerp(end,t);
  const local=horizontal.applyQuaternion(end.invert());
  const straight=new Quaternion().setFromUnitVectors(hand.position.clone().normalize(),local);
  elbow.quaternion.identity().slerp(straight,MathUtils.smoothstep(t,0,1));
  moveShoulder(arm,elbow);
}
