import {Box3,Vector3} from '../vendor/three/build/three.module.js';
import {landmarks} from './toga-pattern.js';

// Work in avatar space, independent of the camera, turntable and wardrobe root.
// PreviewArm includes the sloping shoulder cap not present on the bare skeleton.
export function fitToga(avatar){
  if(!avatar)return landmarks;
  avatar.updateWorldMatrix(true,true);
  const inverse=avatar.matrixWorld.clone().invert();
  function bone(name){
    const node=avatar.getObjectByName(name);
    return node?.getWorldPosition(new Vector3()).applyMatrix4(inverse);
  }
  const shoulder=[bone('ShoulderGirdleL'),bone('ShoulderGirdleR')];
  if(!shoulder.every(Boolean))return landmarks;
  const bounds=new Map(),v=new Vector3();
  const arms=[[],[]],heights=[-Infinity,-Infinity];
  avatar.traverse(o=>{
    if(!o.isMesh||! /^(PreviewArm[LR]|PreviewThigh|PreviewTorsoCore|Neck|Mitten|FlatSole)/.test(o.name))return;
    const local=inverse.clone().multiply(o.matrixWorld),box=new Box3();
    const arm=o.name.startsWith('PreviewArm');
    for(let i=0;i<o.geometry.attributes.position.count;i++){
      o.getVertexPosition(i,v).applyMatrix4(local);
      box.expandByPoint(v);
      if(!arm&&!o.name.startsWith('Mitten'))continue;
      const side=Number(v.x>0);
      arms[side].push([v.x,v.y,v.z]);
      if(Math.abs(v.x-shoulder[side].x)<.015)heights[side]=Math.max(heights[side],v.y);
    }
    bounds.set(o.name,box);
  });
  function grip(side){
    const s=shoulder[side];
    return [s.x,Math.max(s.y+.065,heights[side])+.008,s.z];
  }
  const hip=bounds.get('PreviewThigh'),chest=bounds.get('Neck');
  const sole=bounds.get('FlatSole')?.min.y??landmarks.sole;
  const profiles=arms.map((cloud,side)=>Array.from({length:48},(_,i)=>{
    const y=1+i*.02,ring=cloud.filter(a=>Math.abs(a[1]-y)<.049);
    if(!ring.length)return null;
    const xs=ring.map(a=>a[0]),zs=ring.map(a=>a[2]);
    const inner=side?Math.min(...xs):Math.max(...xs),outer=side?Math.max(...xs):Math.min(...xs);
    return {inner,outer,front:Math.max(...zs),back:Math.min(...zs)};
  }));
  for(const rows of profiles){
    const original=rows.slice();
    for(let i=0;i<rows.length;i++){
      if(!rows[i])continue;
      const band=original.slice(Math.max(0,i-3),i+4).filter(Boolean);
      rows[i]=Object.fromEntries(Object.keys(rows[i]).map(k=>[k,band.reduce((s,r)=>s+r[k],0)/band.length]));
    }
  }
  return {left:grip(1),right:grip(0),sole,profiles,
    chest:chest?chest.getSize(v).x/2:.191,depth:chest?chest.getSize(v).z/2:.139,
    pelvis:hip?Math.max(Math.abs(hip.min.x),Math.abs(hip.max.x)):.255,
    hipY:bone('Hips')?.y??1.14};
}
