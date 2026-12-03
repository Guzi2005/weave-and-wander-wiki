import * as T from '../vendor/three/build/three.module.js';

// Contact point in the exported mannequin's coordinates at the end of sit.
export const seatContact = new T.Vector3(0, .675, .06);
const smooth = T.MathUtils.smoothstep;
const lerp = T.MathUtils.lerp;
const hip = 1.10, knee = .60, ankle = .15, hipDrop = .32;
const radians = T.MathUtils.degToRad;
const arm = radians(-28), elbow=radians(-13);

function seatProfile(thighDegrees, shinDegrees, leanDegrees, wrap) {
  const thigh=radians(thighDegrees), shin=radians(shinDegrees);
  const kneeY=hip+(knee-hip)*Math.cos(thigh), kneeZ=(knee-hip)*Math.sin(thigh);
  return {thigh,shin,kneeY,kneeZ,ankleY:kneeY+(ankle-knee)*Math.cos(shin),
    ankleZ:kneeZ+(ankle-knee)*Math.sin(shin),lean:Math.tan(radians(leanDegrees)),wrap};
}

// Wrap cross sections, measured from the seated pelvis, knee and ankle.
// Each standing height maps to a front and back height and forward offset.
// Across the lap, the front travels over the knee and the back under the thigh.
const deepSeat=seatProfile(-106,28,4,[
  [.085,.47,.25,.44,.24], [.30,.66,.35,.59,.33], [.47,.85,.44,.72,.40],
  [.60,1.09,.49,.76,.46], [.72,1.075,.40,.69,.37],
  [.84,1.075,.28,seatContact.y,.25], [.97,1.045,.16,seatContact.y,.10],
  [1.08,1.0,.075,.70,.025], [1.19,.95,.025,.865,0], [1.30,.98,0,.98,0],
]);
const shallowSeat=seatProfile(-59,8,-11,[
  [.085,.045,.36,.045,.36], [.30,.255,.39,.24,.39], [.47,.46,.43,.39,.42],
  [.60,.675,.44,.48,.40], [.72,.765,.36,.53,.31],
  [.84,.82,.25,.59,.20], [.97,.865,.13,seatContact.y,.09],
  [1.08,.89,.06,.72,.025], [1.19,.90,.015,.865,0], [1.30,.98,0,.98,0],
]);
export function seatedNeckOffset(deep,shallow) {
  return .94*(deepSeat.lean*deep+shallowSeat.lean*shallow);
}

function seatedWrap(out,x,y,z,profile) {
  const wrapSections=profile.wrap;
  let i=1;
  while(i<wrapSections.length-1 && wrapSections[i][0]<y) i++;
  const a=wrapSections[i-1],b=wrapSections[i], t=(y-a[0])/(b[0]-a[0]);
  const lap=smooth(y,.48,.69)*(1-smooth(y,.94,1.20));
  const front=smooth(z,-.22+.16*lap,.21);
  const height=lerp(lerp(a[3],b[3],t),lerp(a[1],b[1],t),front);
  const forward=lerp(lerp(a[4],b[4],t),lerp(a[2],b[2],t),front);
  const turn=profile===deepSeat ? .84*smooth(y,.48,.69)*(1-smooth(y,.84,1.04)) : 0;
  const pelvis=smooth(y,.75,.91)*(1-smooth(y,1.08,1.24));
  return out.set(x*(1+.09*pelvis),height,
    z*(1-turn)+forward-.045*pelvis*(1-front)+profile.lean*Math.max(0,y-hip));
}

function seatedPoint(out, x, y, z, region, profile) {
  if (region==='wrap' && y<1.30) return seatedWrap(out,x,y,z,profile);
  let px=x, py=y, pz=z;
  if (region!=='torso' && region!=='arm' && y<hip+.12) {
    const {thigh,shin,kneeY,kneeZ,ankleY,ankleZ}=profile;
    const atHip=1-smooth(y,hip-.12,hip+.12);
    const atKnee=1-smooth(y,knee-.09,knee+.09);
    const atAnkle=1-smooth(y,ankle-.05,ankle+.05);
    const thighY=hip+(y-hip)*Math.cos(thigh)-z*Math.sin(thigh);
    const thighZ=(y-hip)*Math.sin(thigh)+z*Math.cos(thigh);
    const shinY=kneeY+(y-knee)*Math.cos(shin)-z*Math.sin(shin);
    const shinZ=kneeZ+(y-knee)*Math.sin(shin)+z*Math.cos(shin);
    py=lerp(y,lerp(thighY,lerp(shinY,ankleY+y-ankle,atAnkle),atKnee),atHip);
    pz=lerp(z,lerp(thighZ,lerp(shinZ,ankleZ+z,atAnkle),atKnee),atHip);
    // The back of the seated thighs and the cloth between them share
    // a small bearing surface. Below the knees the hem follows the shins.
    const bearing=(1-smooth(pz,.25,.48))*smooth(y,.48,.62);
    py+=Math.max(0,seatContact.y+.025+hipDrop-py)*bearing;
  }
  const sleeve=region==='arm'?1-smooth(y,1.70,1.86):region==='auto'?
    smooth(Math.abs(x),.22,.30)*smooth(y,.84,.97)*(1-smooth(y,1.75,1.9)):0;
  if (sleeve) {
    const bend=elbow*(1-smooth(y,1.40,1.53));
    const foreY=1.47+(y-1.47)*Math.cos(bend)-z*Math.sin(bend);
    const foreZ=(y-1.47)*Math.sin(bend)+z*Math.cos(bend);
    py=lerp(py,1.79+(foreY-1.79)*Math.cos(arm)-foreZ*Math.sin(arm),sleeve);
    pz=lerp(pz,(foreY-1.79)*Math.sin(arm)+foreZ*Math.cos(arm),sleeve);
    px+=Math.sign(x)*.055*(1-smooth(y,1.09,1.74))*sleeve;
  }
  // Lean above the pelvis; the entire head translates rigidly above the neck.
  return out.set(px,py-hipDrop,pz+profile.lean*T.MathUtils.clamp(py-hip,0,.94));
}

// Positions and normals stay in the mesh's original space, alongside its
// existing paper-pattern morphs or skin. Only allocate targets at load time.
export function appendSeatedMorph(mesh,toBodyMatrix,region='auto',name='Seated') {
  const profile=name==='Perched'?shallowSeat:deepSeat;
  const g=mesh.geometry, pos=g.attributes.position, nor=g.attributes.normal;
  const positions=new T.Float32BufferAttribute(pos.count*3,3);
  const normals=nor && new T.Float32BufferAttribute(nor.count*3,3);
  const inverse=toBodyMatrix.clone().invert();
  const toNormal=new T.Matrix3().getNormalMatrix(toBodyMatrix);
  const fromNormal=new T.Matrix3().getNormalMatrix(inverse);
  const v=new T.Vector3(), base=new T.Vector3(), result=new T.Vector3(), n=new T.Vector3();
  const tangent=new T.Vector3(), bitangent=new T.Vector3(), dx=new T.Vector3(), dy=new T.Vector3();
  const eps=.0002;
  for (let i=0;i<pos.count;i++) {
    v.fromBufferAttribute(pos,i).applyMatrix4(toBodyMatrix);
    seatedPoint(base,v.x,v.y,v.z,region,profile);
    result.copy(base).applyMatrix4(inverse);
    if (g.morphTargetsRelative) result.sub(dx.fromBufferAttribute(pos,i));
    positions.setXYZ(i,result.x,result.y,result.z);
    if (!nor) continue;
    if (region==='torso' && (v.y>hip+.941 || v.y<hip-.001)) {
      if (!g.morphTargetsRelative) normals.setXYZ(i,nor.getX(i),nor.getY(i),nor.getZ(i));
      continue;
    }
    n.fromBufferAttribute(nor,i).applyNormalMatrix(toNormal);
    tangent.set(Math.abs(n.x)<.8?1:0,Math.abs(n.x)<.8?0:1,0).cross(n).normalize();
    bitangent.crossVectors(n,tangent);
    seatedPoint(dx,v.x+eps*tangent.x,v.y+eps*tangent.y,v.z+eps*tangent.z,region,profile).sub(base);
    seatedPoint(dy,v.x+eps*bitangent.x,v.y+eps*bitangent.y,v.z+eps*bitangent.z,region,profile).sub(base);
    result.crossVectors(dx,dy).applyNormalMatrix(fromNormal);
    if (g.morphTargetsRelative) result.sub(dx.fromBufferAttribute(nor,i));
    normals.setXYZ(i,result.x,result.y,result.z);
  }
  positions.name=name; if (normals) normals.name=name;
  const targets=(g.morphAttributes.position ??= []), index=targets.length;
  targets.push(positions);
  if (normals) {
    const targets=g.morphAttributes.normal ??= [];
    while (targets.length<index) targets.push(g.morphTargetsRelative?
      new T.Float32BufferAttribute(nor.count*3,3):nor.clone());
    targets.push(normals);
  }
  const weights=mesh.morphTargetInfluences?.slice()??[], names=mesh.morphTargetDictionary;
  mesh.updateMorphTargets();
  Object.assign(mesh.morphTargetInfluences,weights);
  Object.assign(mesh.morphTargetDictionary,names);
  g.computeBoundingBox(); g.computeBoundingSphere();
  return index;
}

const times=[0,.52];
function morphTrack(mesh,index) {
  return new T.NumberKeyframeTrack(mesh.uuid+'.morphTargetInfluences['+index+']',times,[0,1]);
}

// End rotations of the game's sit action for exports sharing the same rig.
const rotations={
  Spine:[-.0175,0,0,.9998], Head:[.0175,0,0,.9998],
  UpperArmL:[-.3024,-.0421,.1102,.9458], UpperArmR:[-.308,.0402,-.1091,.9443],
  ForearmL:[.017,-.0428,-.0762,.996], ForearmR:[.0159,.0427,.0765,.996],
  ThighL:[-.5327,-.003,.0019,.8463], ThighR:[-.5327,.0026,-.0017,.8463],
  ShinL:[.7782,.0018,-.0031,.6281], ShinR:[.7782,-.0017,.0027,.6281],
  FootL:[-.324,.0005,.0001,.9461], FootR:[-.324,-.0004,0,.9461],
};

export function seatedClip(model,clips=[]) {
  const authored=clips.find(clip=>clip.name.endsWith('sit'));
  if (authored) return authored;
  const hips=model.getObjectByName('Hips'), tracks=[];
  if (hips?.isBone && model.getObjectByName('ThighL')?.isBone && model.getObjectByName('ShinR')?.isBone) {
    const {x,y,z}=hips.position;
    tracks.push(new T.VectorKeyframeTrack(hips.uuid+'.position',times,[x,y,z,x,y-hipDrop,z]));
    for (const [name,rotation] of Object.entries(rotations)) {
      const bone=model.getObjectByName(name);
      if (bone?.isBone) tracks.push(new T.QuaternionKeyframeTrack(bone.uuid+'.quaternion',times,
        [...bone.quaternion.toArray(),...new T.Quaternion(...rotation).normalize().toArray()]));
    }
    model.traverse(mesh=>{
      const index=mesh.morphTargetDictionary?.RestSit;
      if (index!==undefined) tracks.push(morphTrack(mesh,index));
    });
  } else {
    let torso=false,leg=false;
    model.traverse(node=>{torso ||= node.name.startsWith('MannequinTorso'); leg ||= node.name.startsWith('LegMannequin');});
    if (!torso || !leg) return null;
    model.updateWorldMatrix(true,true);
    const inverse=model.matrixWorld.clone().invert(), used=new Set();
    const meshes=[];
    model.traverse(node=>{
      if (!node.isMesh) return;
      if (used.has(node.geometry)) node.geometry=node.geometry.clone();
      used.add(node.geometry); meshes.push(node);
    });
    for (const mesh of meshes) {
      const name=mesh.name+' '+mesh.parent.name;
      const region=/ArmMannequin|Mitten|Sleeve/.test(name)?'arm':/SkirtWrap/.test(name)?'wrap':
        /LegMannequin|Calf|ShoeUpper|FlatSole/.test(name)?'leg':'torso';
      const matrix=new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld);
      const deep=appendSeatedMorph(mesh,matrix,region);
      const shallow=appendSeatedMorph(mesh,matrix,region,'Perched');
      // The ordinary sit action perches first, then settles back onto the seat.
      for (const [index,weights] of [[shallow,[0,1,1,0]],[deep,[0,0,0,1]]]) {
        tracks.push(new T.NumberKeyframeTrack(mesh.uuid+'.morphTargetInfluences['+index+']',
          [0,.48,.70,1.6],weights));
      }
    }
  }
  return new T.AnimationClip('sit',-1,tracks);
}
