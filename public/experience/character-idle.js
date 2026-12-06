import * as T from '../vendor/three/build/three.module.js';
import {braceTravel,seatedNeckOffset} from './character-sit.js';

const smooth=T.MathUtils.smoothstep;

// Irregular pauses between brief blinks and longer, held glances.
export function idleMotion(seconds) {
  const blinkTime=seconds%39,lookTime=seconds%31;
  let blink=0,look=0,nod=0;
  for (const start of [4.7,12.1,18.4,27.3,34.2]) {
    const t=blinkTime-start;
    blink+=smooth(t,0,.075)*(1-smooth(t,.115,.235));
  }
  for (const [start,hold,yaw,pitch] of glances) {
    const t=lookTime-start;
    const amount=smooth(t,0,.64)*(1-smooth(t,hold,hold+.86));
    look+=yaw*amount; nod+=pitch*amount;
  }
  return {breath:(1-Math.cos(seconds*Math.PI*2/4.35))/2,blink,look,nod};
}
const glances=[[2.1,2.05,.27,-.025],[8.6,2.65,-.38,.045],[15.8,1.75,.19,.056],[23.2,2.4,.34,-.05]];

function seatedSwing(time) {
  const phase=time%24;
  const t=phase<14?phase-4.3:phase-16.1;
  if (t<=0 || t>=1.9) return 0;
  const envelope=Math.sin(Math.PI*t/1.9)**2;
  return envelope*Math.sin(2*Math.PI*t/1.45);
}

// The Lhasa exports consist of named pieces in a shared mannequin space.
// Keep the hat and all facial features on the same neck pivot. The necklace
// and bodice breathe together. Seated hands keep their support as the chest rises.
export function createCharacterIdle(model) {
  const pieces=model.children.slice();
  if (!pieces.some(n=>/^(MannequinTorso|LhasaShirtBody|TailoredShell)/.test(n.name)) || !pieces.some(n=>n.name.startsWith('LhasaSkirtWrap'))) return null;
  const chest=new T.Group(),arms=new T.Group(),head=new T.Group(),eyes=new T.Group();
  model.add(chest,arms); chest.add(head); head.add(eyes);
  const legs=[],braces=[];
  model.traverse(mesh=>{
    const targets=mesh.morphTargetDictionary;
    if (targets?.SeatedSwing!==undefined) legs.push(mesh);
    if (targets?.BraceHeight!==undefined) braces.push(mesh);
  });
  const headPivot=new T.Vector3(), rotated=new T.Vector3();
  const eye=pieces.find(n=>n.name.startsWith('BeanEye'));
  const eyeY=eye?.geometry?new T.Box3().setFromBufferAttribute(eye.geometry.attributes.position).getCenter(rotated).y:2.312;
  for (const piece of pieces) {
    if (/^(BeanEye|_MeshInstance3D_5)/.test(piece.name)) eyes.add(piece);
    else if (/^(Head2|RoundNose|Ear|Eyebrow|Smile|Hair|LhasaBlackHat|LhasaSilverEarring|_MeshInstance3D_[347])/.test(piece.name)) head.add(piece);
    else if (/^(ArmMannequin|Mitten|LhasaShirtSleeve)/.test(piece.name)) arms.add(piece);
    else if (/^(MannequinTorso|Neck|LhasaShirt|LhasaSkirtBodice|LhasaNeck)/.test(piece.name)) chest.add(piece);
  }
  let seatedSince=null;
  return (seconds,weight=1,braceHeight=0)=>{
    const {breath,blink,look,nod}=idleMotion(seconds);
    const deep=eye?.morphTargetInfluences?.[eye.morphTargetDictionary?.Seated]??0;
    const shallow=eye?.morphTargetInfluences?.[eye.morphTargetDictionary?.Perched]??0;
    const drop=.32*(deep+shallow);
    if (deep+shallow<.8) seatedSince=null;
    else seatedSince??=seconds;
    const swing=seatedSince===null?0:weight*smooth(deep+shallow,.8,1)*seatedSwing(seconds-seatedSince);
    for (const {morphTargetInfluences:w,morphTargetDictionary:t} of legs) {
      w[t.SeatedSwing]=swing*deep;
      w[t.PerchedSwing]=swing*shallow;
    }
    for (const {morphTargetInfluences:w,morphTargetDictionary:t} of braces) {
      w[t.BraceHeight]=shallow*braceHeight/braceTravel;
    }
    chest.scale.set(1+.005*breath*weight,1+.018*breath*weight,1+.012*breath*weight);
    chest.position.y=(1.32-drop)*(1-chest.scale.y);
    const standing=1-deep-shallow;
    arms.scale.set(1+(chest.scale.x-1)*standing,1+(chest.scale.y-1)*standing,1+(chest.scale.z-1)*standing);
    arms.position.y=chest.position.y*standing;
    head.rotation.set(nod*weight,look*weight,0,'YXZ');
    headPivot.set(0,2.04-drop,.024+seatedNeckOffset(deep,shallow));
    head.position.copy(headPivot).sub(rotated.copy(headPivot).applyQuaternion(head.quaternion));
    eyes.scale.y=1-.94*blink*weight;
    eyes.position.y=(eyeY-drop)*(1-eyes.scale.y);
  };
}
