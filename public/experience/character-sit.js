import * as T from '../vendor/three/build/three.module.js';

// Contact point in the exported mannequin's coordinates at the end of sit.
export const seatContact = new T.Vector3(0, .69, -.045);
const smooth = T.MathUtils.smoothstep;
const lerp = T.MathUtils.lerp;
const hip = 1.10, knee = .60, ankle = .15, hipDrop = .32;
const radians = T.MathUtils.degToRad;
const thigh = radians(-73), shin = radians(18), arm = radians(-32);
const kneeY = hip + (knee-hip)*Math.cos(thigh), kneeZ = (knee-hip)*Math.sin(thigh);
const ankleY = kneeY+(ankle-knee)*Math.cos(shin), ankleZ = kneeZ+(ankle-knee)*Math.sin(shin);

function seatedPoint(out, x, y, z, region) {
  let py=y, pz=z;
  if (region!=='torso' && region!=='arm' && y<hip+.12) {
    const atHip=1-smooth(y,hip-.12,hip+.12);
    const atKnee=1-smooth(y,knee-.09,knee+.09);
    const atAnkle=1-smooth(y,ankle-.05,ankle+.05);
    const thighY=hip+(y-hip)*Math.cos(thigh)-z*Math.sin(thigh);
    const thighZ=(y-hip)*Math.sin(thigh)+z*Math.cos(thigh);
    const shinY=kneeY+(y-knee)*Math.cos(shin)-z*Math.sin(shin);
    const shinZ=kneeZ+(y-knee)*Math.sin(shin)+z*Math.cos(shin);
    py=lerp(y,lerp(thighY,lerp(shinY,ankleY+y-ankle,atAnkle),atKnee),atHip);
    pz=lerp(z,lerp(thighZ,lerp(shinZ,ankleZ+z,atAnkle),atKnee),atHip);
    if (region==='cloth') {
      // The front lies across the knees. Fabric behind the thighs hangs
      // closer to the seat instead of cutting forward through both calves.
      const drape=.55+.45*smooth(z,-.20,.12);
      py=lerp(y,py,drape); pz=lerp(z,pz,drape);
    }
  }
  const sleeve=region==='arm'?1:region==='auto'?
    smooth(Math.abs(x),.22,.30)*smooth(y,.84,.97)*(1-smooth(y,1.75,1.9)):0;
  if (sleeve) {
    py=lerp(py,1.79+(y-1.79)*Math.cos(arm)-z*Math.sin(arm),sleeve);
    pz=lerp(pz,(y-1.79)*Math.sin(arm)+z*Math.cos(arm),sleeve);
  }
  return out.set(x,py-hipDrop,pz);
}

// Positions and normals stay in the mesh's original space, alongside its
// existing paper-pattern morphs or skin. Only allocate targets at load time.
export function appendSeatedMorph(mesh,toBodyMatrix,region='auto') {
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
    seatedPoint(base,v.x,v.y,v.z,region);
    result.copy(base).applyMatrix4(inverse);
    if (g.morphTargetsRelative) result.sub(dx.fromBufferAttribute(pos,i));
    positions.setXYZ(i,result.x,result.y,result.z);
    if (!nor) continue;
    if (region==='torso') {
      if (!g.morphTargetsRelative) normals.setXYZ(i,nor.getX(i),nor.getY(i),nor.getZ(i));
      continue;
    }
    n.fromBufferAttribute(nor,i).applyNormalMatrix(toNormal);
    tangent.set(Math.abs(n.x)<.8?1:0,Math.abs(n.x)<.8?0:1,0).cross(n).normalize();
    bitangent.crossVectors(n,tangent);
    seatedPoint(dx,v.x+eps*tangent.x,v.y+eps*tangent.y,v.z+eps*tangent.z,region).sub(base);
    seatedPoint(dy,v.x+eps*bitangent.x,v.y+eps*bitangent.y,v.z+eps*bitangent.z,region).sub(base);
    result.crossVectors(dx,dy).applyNormalMatrix(fromNormal);
    if (g.morphTargetsRelative) result.sub(dx.fromBufferAttribute(nor,i));
    normals.setXYZ(i,result.x,result.y,result.z);
  }
  positions.name='Seated'; if (normals) normals.name='Seated';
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
      const region=/ArmMannequin|Mitten|Sleeve/.test(name)?'arm':/SkirtWrap/.test(name)?'cloth':
        /LegMannequin|Calf|ShoeUpper|FlatSole/.test(name)?'leg':'torso';
      const matrix=new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld);
      tracks.push(morphTrack(mesh,appendSeatedMorph(mesh,matrix,region)));
    }
  }
  return new T.AnimationClip('sit',-1,tracks);
}
