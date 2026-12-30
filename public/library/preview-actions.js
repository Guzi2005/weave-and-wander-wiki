import {AnimationClip,Quaternion,QuaternionKeyframeTrack,VectorKeyframeTrack,Euler,MathUtils} from '../vendor/three/build/three.module.js';

export const previewModes=[
 ['idle','待机','person-standing'],['walk','行走','footprints'],['turn','往返转身','repeat-2'],
 ['sewing','缝制','scissors'],['sit','坐下','armchair'],['lie','躺下','bed'],['jump','原地起跳','jump']
];
export const modeNames=Object.fromEntries(previewModes.map(([id,label])=>[id,label]));
export const clipKey=name=>previewModes.find(([key])=>name.endsWith(key))?.[0];

const ease=MathUtils.smoothstep,rad=MathUtils.degToRad;
const q=(x=0,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(rad(x),rad(y),rad(z),'YXZ'));

// Animate the skeleton alone. Do not carry authored hem or garment tracks
// from the old bench clips: fabric is driven from moving contact surfaces.
export function bodyActions(root){
 const hips=root.getObjectByName('Hips');
 if(!hips?.isBone||!root.getObjectByName('ShinR')?.isBone)return [];
 function motion(name,duration,sample){
   const times=[],points=[],rotations=new Map();
   for(let i=0;i<=Math.round(duration*30);i++){
     const t=i/30;times.push(t);
     const {y,z=0,lean=0,roll=0,turn=0,neck=0,arm=0,elbow=0,thigh=0,shin=0,foot=0,spread=0}=sample(t);
     points.push(hips.position.x,hips.position.y+y,hips.position.z+z);
     function rotate(id,angle,relative=false){
       const joint=root.getObjectByName(id);
       if(!joint?.isBone)return;
       if(!rotations.has(joint))rotations.set(joint,[]);
       if(relative)angle.multiply(joint.quaternion);
       rotations.get(joint).push(...angle.toArray());
     }
     rotate('Hips',q(roll,turn));
     rotate('Spine',q(lean));rotate('Head',q(neck));
     for(const side of ['L','R']){
       const s=side==='L'?-1:1;
       rotate('Thigh'+side,q(thigh-roll));rotate('Shin'+side,q(shin-thigh));
       rotate('Foot'+side,q(foot-shin));
       rotate('UpperArm'+side,q(arm,0,s*spread),true);
       rotate('Forearm'+side,q(elbow),true);
     }
   }
   return new AnimationClip(name,-1,[new VectorKeyframeTrack(hips.uuid+'.position',times,points),
     ...Array.from(rotations,([joint,values])=>new QuaternionKeyframeTrack(joint.uuid+'.quaternion',times,values))]);
 }
 function sit(t,lie=false){
   const down=ease(t,0,1.55),slide=ease(t,1.55,2.6)*Number(lie);
   const pivot=ease(t,1.84,3.87)*Number(lie),rest=ease(t,2.34,4.35)*Number(lie);
   const brace=Math.sin(Math.PI*pivot),tip=Math.sin(Math.PI*down);
   const fold=down*(1-rest);
   return {
     y:-.285*down+.095*rest,z:-.068*down-.22*slide-.09*tip,
     turn:90*pivot,roll:-90*rest,lean:13*tip+3*fold+7*rest,neck:-10*tip-6*rest,
     thigh:-77*fold-90*rest-10*brace,shin:21*fold-90*rest-31*brace,
     foot:-81*rest,arm:-18*fold-9*tip+10*brace,elbow:-51*fold-13*rest,spread:7*brace
   };
 }
 return [motion('sit',1.6,t=>sit(t)),motion('lie',4.5,t=>sit(t,true)),
   motion('jump',2,t=>{
     const bend=ease(t,0,.35)-ease(t,.35,.57)+.82*(ease(t,1.02,1.22)-ease(t,1.22,1.62));
     const reach=ease(t,.30,.68)-ease(t,.92,1.43);
     const flight=MathUtils.clamp(t-.57,0,.45);
     const lift=4.905*flight*(.45-flight);
     const tuck=lift/.248;
     return {y:lift-.153*bend,z:-.067*bend,thigh:-39*bend-11*tuck,shin:28*bend+14*tuck,
       foot:15*tuck,lean:16*bend-4*reach,neck:-13*bend,arm:24*bend-65*reach,spread:19*reach,elbow:-16*reach};
   })];
}
