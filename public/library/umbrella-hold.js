import {moveShoulder,restoreShoulder} from './shoulder-motion.js';
import {sleeveVertices} from './avatar-tailoring.js';
import * as T from '../vendor/three/build/three.module.js';

export const UMBRELLA_WARDROBE_SCALE = 0.80;
export const UMBRELLA_HANDLE_GRIP_Y = 0.16;
export const UMBRELLA_FINIAL_TIP_Y = 2.03;
export const RIGHT_HAND_GRIP_LOCAL = new T.Vector3(0.002, -0.058, 0.018);

const DEFAULT_POLE_DIR = new T.Vector3(0.55, -0.65, -0.52).normalize();
const REF_X = new T.Vector3(1, 0, 0);
const IDENTITY_Q = new T.Quaternion();

function clamp01(x) {
  return Math.max(0, Math.min(1, Number.isFinite(x) ? x : 0));
}

function smootherstep(edge0, edge1, x) {
  if (edge0 === edge1) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function slerpUnitDirs(a, b, alpha) {
  const va = a.clone().normalize();
  const vb = b.clone().normalize();
  const qDelta = new T.Quaternion().setFromUnitVectors(va, vb);
  const qStep = new T.Quaternion().slerp(qDelta, clamp01(alpha));
  return va.applyQuaternion(qStep).normalize();
}

/**
 * Evaluate grip position (in Spine local space), shaft orientation, canopy opening,
 * and left-arm counterbalance pose across progress ∈ [0, 1] (0 = closed cane, 1 = open overhead).
 */
export function evaluateUmbrellaPose(
  progress,
  { spineWorldY = 1.54, floorY = 0.012, scale = UMBRELLA_WARDROBE_SCALE } = {},
) {
  const p = clamp01(progress);
  const canopyOpening = smootherstep(0.38, 0.98, p);

  const gripClosed = new T.Vector3(0.355, -0.120, 0.210);
  const gripMid = new T.Vector3(0.375, 0.080, 0.285);
  const gripOpen = new T.Vector3(0.345, 0.240, 0.185);

  const u = smootherstep(0, 1, p);
  const gripA = gripClosed.clone().lerp(gripMid, u);
  const gripB = gripMid.clone().lerp(gripOpen, u);
  const gripInSpine = gripA.lerp(gripB, u);

  const tipDist = (UMBRELLA_FINIAL_TIP_Y - UMBRELLA_HANDLE_GRIP_Y) * scale;
  const dy = floorY - (spineWorldY + gripClosed.y);
  const dirY = T.MathUtils.clamp(dy / Math.max(0.1, tipDist), -0.985, -0.5);
  const rh = Math.sqrt(Math.max(0, 1 - dirY * dirY));
  const dirClosed = new T.Vector3(rh * 0.28, dirY, rh * 0.96).normalize();
  const dirFlip = new T.Vector3(0.36, 0.08, 0.93).normalize();
  const dirUpright = new T.Vector3(0.06, 0.97, 0.23).normalize();
  const dirOpen = new T.Vector3(-0.045, 0.996, -0.075).normalize();

  let shaftDir;
  if (p <= 0.24) {
    shaftDir = slerpUnitDirs(dirClosed, dirFlip, smootherstep(0, 0.24, p));
  } else if (p <= 0.48) {
    shaftDir = slerpUnitDirs(dirFlip, dirUpright, smootherstep(0.24, 0.48, p));
  } else {
    shaftDir = slerpUnitDirs(dirUpright, dirOpen, smootherstep(0.48, 1.0, p));
  }

  const uAxis = shaftDir.clone().normalize();
  const fAxis = new T.Vector3().crossVectors(REF_X, uAxis);
  if (fAxis.lengthSq() < 1e-6) fAxis.set(0, 0, 1);
  fAxis.normalize();
  const rAxis = new T.Vector3().crossVectors(uAxis, fAxis).normalize();
  const basis = new T.Matrix4().makeBasis(rAxis, uAxis, fAxis);
  const shaftQuatInSpine = new T.Quaternion().setFromRotationMatrix(basis);

  const arc = Math.sin(p * Math.PI);
  const leftArmPitch = 0.04 + 0.12 * arc;
  const leftArmRoll = -0.05 - 0.05 * arc;

  return {
    progress: p,
    canopyOpening,
    gripInSpine,
    shaftDir,
    shaftQuatInSpine,
    tipDist,
    leftArmPitch,
    leftArmRoll,
  };
}

/**
 * Analytic 2-bone arm IK returning UpperArm and Forearm local quaternions relative to rest directions.
 */
export function solveTwoBoneArmIK({ shoulderPos, v1Rest, v2Rest, wristTarget, poleDir = DEFAULT_POLE_DIR }) {
  const l1 = v1Rest.length();
  const l2 = v2Rest.length();
  const toWrist = wristTarget.clone().sub(shoulderPos);
  const rawDist = toWrist.length();
  const dirTarget = rawDist > 1e-6 ? toWrist.divideScalar(rawDist) : new T.Vector3(0, -1, 0);
  const minDist = Math.abs(l1 - l2) + 0.02;
  const maxDist = l1 + l2 - 0.005;
  const dist = T.MathUtils.clamp(rawDist, minDist, maxDist);

  const pole = (poleDir || DEFAULT_POLE_DIR).clone().normalize();
  const bendDir = pole.clone().addScaledVector(dirTarget, -pole.dot(dirTarget));
  if (bendDir.lengthSq() < 1e-6) {
    bendDir.crossVectors(dirTarget, new T.Vector3(0, 1, 0));
    if (bendDir.lengthSq() < 1e-6) bendDir.set(1, 0, 0);
  }
  bendDir.normalize();

  const cosA = T.MathUtils.clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const dirUpper = dirTarget.clone().multiplyScalar(cosA).addScaledVector(bendDir, sinA).normalize();
  const elbowPos = shoulderPos.clone().addScaledVector(dirUpper, l1);
  const reachedWrist = shoulderPos.clone().addScaledVector(dirTarget, dist);
  const dirFore = reachedWrist.sub(elbowPos).normalize();

  const v1Hat = v1Rest.clone().normalize();
  const v2Hat = v2Rest.clone().normalize();
  const qUpper = new T.Quaternion().setFromUnitVectors(v1Hat, dirUpper);
  const v2AfterUpper = v2Hat.clone().applyQuaternion(qUpper);
  const qSwingFore = new T.Quaternion().setFromUnitVectors(v2AfterUpper, dirFore);
  const qForeLocal = qUpper.clone().invert().multiply(qSwingFore).multiply(qUpper);

  return { qUpper, qForeLocal, elbowPos };
}

/**
 * Apply right-arm IK, gentle wrist alignment, left-arm balance, and anchor orientation
 * so the avatar grips the umbrella handle solidly across all opening stages.
 */
export function applyUmbrellaHoldPose({
  spineBone,
  upperArmR,
  forearmR,
  handR,
  upperArmL = null,
  forearmL = null,
  umbrellaAnchor,
  gripTarget,
  progress,
  swayAngle = 0,
  floorY = 0.012,
  scale = UMBRELLA_WARDROBE_SCALE,
}) {
  if (!spineBone || !upperArmR || !forearmR || !handR || !umbrellaAnchor) return null;

  const spineWorldPos = new T.Vector3();
  spineBone.updateWorldMatrix(true, false);
  spineBone.getWorldPosition(spineWorldPos);

  const pose = evaluateUmbrellaPose(progress, { spineWorldY: spineWorldPos.y, floorY, scale });
  const swayGain = T.MathUtils.smoothstep(pose.progress, 0.35, 1.0);
  const effSway = (Number.isFinite(swayAngle) ? swayAngle : 0) * swayGain;
  const swayQ = new T.Quaternion().setFromEuler(new T.Euler(Math.abs(effSway) * 0.25, 0, effSway));
  const targetShaftQuat = swayQ.multiply(pose.shaftQuatInSpine);

  const wristPitch = T.MathUtils.lerp(-0.18, 0.14, smootherstep(0, 1, pose.progress));
  const qHandLocal = new T.Quaternion().setFromEuler(new T.Euler(wristPitch, 0, 0));

  restoreShoulder(upperArmR);
  const shoulderPos = upperArmR.position.clone();
  const v1Rest = forearmR.position.clone();
  const v2Rest = handR.position.clone();

  // Fixed-point refinement accounts for rotated hand grip offset to sub-millimeter accuracy
  const rotatedGrip = RIGHT_HAND_GRIP_LOCAL.clone();
  let ik = null;
  for (let pass = 0; pass < 8; pass++) {
    const wristTarget = (gripTarget ?? pose.gripInSpine).clone().sub(rotatedGrip);
    ik = solveTwoBoneArmIK({ shoulderPos, v1Rest, v2Rest, wristTarget });
    moveShoulder(upperArmR,forearmR,ik.qUpper);
    shoulderPos.copy(upperArmR.position);
    const qHand = ik.qUpper.clone().multiply(ik.qForeLocal).multiply(qHandLocal);
    rotatedGrip.copy(RIGHT_HAND_GRIP_LOCAL).applyQuaternion(qHand);
  }

  upperArmR.quaternion.copy(ik.qUpper);
  forearmR.quaternion.copy(ik.qForeLocal);
  handR.quaternion.copy(qHandLocal);

  if (upperArmL) {
    upperArmL.quaternion.setFromEuler(new T.Euler(-pose.leftArmPitch, 0, pose.leftArmRoll));
  }
  if (forearmL) {
    const elbowBend = -0.10 - 0.18 * Math.sin(pose.progress * Math.PI);
    forearmL.quaternion.setFromEuler(new T.Euler(elbowBend, 0, 0));
  }

  moveShoulder(upperArmL,forearmL);
  const qHandInSpine = ik.qUpper.clone().multiply(ik.qForeLocal).multiply(qHandLocal);
  umbrellaAnchor.position.copy(RIGHT_HAND_GRIP_LOCAL);
  umbrellaAnchor.quaternion.copy(qHandInSpine.clone().invert().multiply(targetShaftQuat));

  return { ...pose, elbowPos: ik.elbowPos, qHandInSpine };
}

export function resetUmbrellaHoldBones({ upperArmR, forearmR, handR, upperArmL, forearmL }) {
  restoreShoulder(upperArmR);
  restoreShoulder(upperArmL);
  for (const bone of [upperArmR, forearmR, handR, upperArmL, forearmL]) {
    if (bone) bone.quaternion.copy(IDENTITY_Q);
  }
}

/**
 * Skin static Qipao/Aoqun arm & sleeve meshes onto the host avatar skeleton
 * so they deform smoothly with shoulder, upper arm, and forearm bone rotations.
 */
export function skinStaticArmMeshesToHost(group, model, shirt=false) {
  if (!group || !model) return;
  let hostSkeleton = null;
  model.traverse(node => {
    if (!hostSkeleton && node.isSkinnedMesh && node.skeleton?.bones?.length) {
      hostSkeleton = node.skeleton;
    }
  });
  if (!hostSkeleton) return;

  const boneIndex = new Map();
  hostSkeleton.bones.forEach((b, i) => {
    if (b?.name) boneIndex.set(b.name, i);
  });

  const idxSpine = boneIndex.get('Spine');
  const idxUpperL = boneIndex.get('UpperArmL');
  const idxForeL = boneIndex.get('ForearmL');
  const idxUpperR = boneIndex.get('UpperArmR');
  const idxForeR = boneIndex.get('ForearmR');
  if (idxSpine === undefined || idxUpperL === undefined || idxForeL === undefined || idxUpperR === undefined || idxForeR === undefined) {
    return;
  }

  const targets = [];
  group.traverse(node => {
    if (node.isMesh && !node.isSkinnedMesh && (/^(PreviewArm|(?:Inside)?AtayalSleeve|QipaoSleeve|AoqunSleeve|AoqunCuff|SarafanSleeve|SarafanCuff|LhasaShirtSleeve)/i.test(node.name)
      || (shirt && !/^(Button|ShirtCollar)/.test(node.name)))) {
      targets.push(node);
    }
  });

  for (const mesh of targets) {
    const parent = mesh.parent;
    const geo = mesh.geometry;
    const pos = geo?.attributes?.position;
    if (!parent || !pos) continue;

    const sleeves=shirt&&mesh.name==='TailoredShell'?sleeveVertices(geo):null;
    const right=/R$/.test(mesh.name)||(!/L$/.test(mesh.name)&&pos.getX(0)>0);

    const n = pos.count;
    const indices = new Uint16Array(n * 4);
    const weights = new Float32Array(n * 4);
    for (let v = 0; v < n; v++) {
      const y = pos.getY(v) + mesh.position.y;
      const off = v * 4;
      if(sleeves&&!sleeves[v]){
        indices[off]=idxSpine;
        weights[off]=1;
        continue;
      }
      const isRight=sleeves?pos.getX(v)>0:right;
      const iUpper = isRight ? idxUpperR : idxUpperL;
      const iFore = isRight ? idxForeR : idxForeL;
      const girdle=boneIndex.get(isRight?'ShoulderGirdleR':'ShoulderGirdleL');
      const shoulder = mesh.userData.shoulderWeights?.[v];
      if (shoulder !== undefined || y > 1.75) {
        const wUpper = shoulder ?? (1 - smootherstep(1.75, 1.85, y));
        const wSpine = 1 - wUpper;
        indices[off] = iUpper;
        indices[off + 1] = idxSpine;
        weights[off] = wUpper;
        // The shoulder surface translates with the girdle, while the medial
        // clavicle remains anchored to the chest. Only the humerus twists.
        // The inset deltoid reaches the shoulder joint sooner than a sleeve.
        const x=Math.abs(pos.getX(v));
        const pull=shoulder===undefined?smootherstep(.108,.282,x):smootherstep(.033,.231,x);
        const clavicle=girdle===undefined?0:wSpine*pull;
        weights[off + 1] = wSpine-clavicle;
        indices[off + 2] = girdle??idxSpine;
        weights[off + 2] = clavicle;
      } else if (y >= 1.55) {
        indices[off] = iUpper;
        weights[off] = 1;
      } else if (y >= 1.43) {
        const wFore = smootherstep(1.55, 1.43, y);
        const wUpper = 1 - wFore;
        indices[off] = iUpper;
        indices[off + 1] = iFore;
        weights[off] = wUpper;
        weights[off + 1] = wFore;
      } else {
        indices[off] = iFore;
        weights[off] = 1;
      }
    }

    // Keep the sewn armhole on the torso. Blend the sleeve onto the
    // rotating arm only beyond the joint, on both faces of the cloth.
    const ease=mesh.userData.sleeveEase;
    if(ease)for(let i=0;i<n;i++){
      const k=4*i;
      let spine=k;
      for(let c=0;c<4;c++){
        if(indices[k+c]===idxSpine||!weights[k+c])spine=k+c;
        weights[k+c]*=ease[i];
      }
      indices[spine]=idxSpine;
      weights[spine]+=1-ease[i];
    }
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4));
    geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));

    const skinned = new T.SkinnedMesh(geo, mesh.material);
    skinned.name = mesh.name;
    skinned.position.copy(mesh.position);
    skinned.quaternion.copy(mesh.quaternion);
    skinned.scale.copy(mesh.scale);
    skinned.frustumCulled = false;
    // Cuff lace shares a torus geometry centred at the origin. Include
    // each loop's placement in the bind pose, just like the sleeve vertices.
    mesh.updateMatrix();
    skinned.bind(hostSkeleton, mesh.matrix);
    parent.add(skinned);
    parent.remove(mesh);
  }
}
