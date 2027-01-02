// Shared by the pattern editor and museum try-on. The two arms are skinned
// to the same sloping shoulder sections and the original wrist pivots.
import {attachSmoothUnderbody} from '../../library/garment-patterns-model.js';
import {skinStaticArmMeshesToHost} from '../../library/umbrella-hold.js';
import {poseBlouseArm} from '../../library/shoulder-motion.js';
import {applyAvatarFlat} from '../../library/avatar-flat.js';
import {bindDollPelvis,relaxWrist} from './mannequin.js';

export function prepareCutDoll(model){
  bindDollPelvis(model);
  const skin=attachSmoothUnderbody(model);
  skinStaticArmMeshesToHost(skin,model);
  applyAvatarFlat(model);
}

export function poseCutArm(model,side,lift,clearance=0,followPalm){
  poseBlouseArm(model,side,Math.max(lift,clearance));
  relaxWrist(model,side,lift,followPalm);
}
