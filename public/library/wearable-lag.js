// The static wardrobe exports have no cloth bones. Bake two rest-relative
// twist poses, then drive them with the same damped yaw lag as the rigged hems.
import * as T from '../vendor/three/build/three.module.js';

const profiles = [
  [/SkirtWrap|LongSkirt|ModernSkirt|UkrOverskirtWoven|UkrUnderskirt|Apron/i, .68],
  [/ShirtSleeve|BlouseSleeve/i, .16],
  [/SashEnd|Tassel[LR]\b/i, .9],
  [/HairPart|HairCap|ReferenceBob|Braid/i, .12],
  [/Earring/i, .52],
  [/NeckCord|NecklaceBead|UkrBeads|Pendant/i, .22]
];

export function createWearableLag(root) {
  root.updateWorldMatrix(true,true);
  const inverseRoot=root.matrixWorld.clone().invert();
  // Standalone garment exports also contain separately modelled buttons,
  // pockets and bindings; drive the assembled pattern as one piece.
  const standalone=['Apron','BabydollBlouse','CubanShirt','LongSkirt','TailoredShell','OpenWaistcoat']
    .find(name=>root.getObjectByName(name));
  const garmentStrength=['Apron','LongSkirt'].includes(standalone) ? .68 : .18;
  const pieces=[];
  const bounds=new Map();
  const v=new T.Vector3();
  root.traverse(mesh=>{
    if(!mesh.isMesh || mesh.isInstancedMesh || !mesh.geometry.attributes.position)return;
    // Procedural garments update their own vertex buffers. Cloning those
    // buffers would disconnect the renderer from the live simulation.
    if(mesh.geometry.userData.hairMotionRanges?.length||mesh.geometry.userData.ribbonMotion?.length)return;
    for(let owner=mesh;owner&&owner!==root.parent;owner=owner.parent){
      if(owner.userData?.ownsClothMotion)return;
    }
    // Skinned skirts already follow the exported hem bones.
    if(mesh.isSkinnedMesh && /skirt|apron/i.test(mesh.name+' '+mesh.parent?.name) &&
      mesh.skeleton.bones.some(bone=>bone.name==='HemFront'))return;
    const name=mesh.name+' '+(mesh.parent?.name||'');
    const profile=profiles.find(([pattern])=>pattern.test(name));
    if(!profile && !standalone)return;
    const position=mesh.geometry.attributes.position;
    const localToRoot=inverseRoot.clone().multiply(mesh.matrixWorld);
    let low=Infinity,high=-Infinity;
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(localToRoot);
      low=Math.min(low,v.y);high=Math.max(high,v.y);
    }
    // GLTFLoader splits multi-material garments into sibling primitives.
    // A shared range keeps trim and fabric attached across their seams.
    const group=standalone || (/NeckCord|NecklaceBead|UkrBeads|Pendant/i.test(name)?'necklace':
      profile[0].test(mesh.name)?mesh:mesh.parent);
    const range=bounds.get(group) || {top:-Infinity,bottom:Infinity};
    range.top=Math.max(range.top,high);range.bottom=Math.min(range.bottom,low);
    bounds.set(group,range);
    pieces.push({mesh,localToRoot,strength:standalone?garmentStrength:profile[1],range});
  });
  for(const {mesh,localToRoot,strength,range} of pieces){
    const geom=mesh.geometry.clone(),p=geom.attributes.position;
    const toMesh=localToRoot.clone().invert();
    const {top,bottom}=range;
    const existing=geom.morphAttributes.position||[];
    if(!existing.length)geom.morphTargetsRelative=true;
    const poses=[-1,1].map(sign=>{
      const delta=new Float32Array(p.count*3);
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i).applyMatrix4(localToRoot);
        const drop=T.MathUtils.clamp((top-v.y)/Math.max(.0001,top-bottom),0,1);
        const angle=sign*.65*strength*drop*drop,x=v.x,z=v.z;
        v.x=x*Math.cos(angle)+z*Math.sin(angle);
        v.z=z*Math.cos(angle)-x*Math.sin(angle);
        v.applyMatrix4(toMesh);
        if(geom.morphTargetsRelative){v.x-=p.getX(i);v.y-=p.getY(i);v.z-=p.getZ(i);}
        v.toArray(delta,i*3);
      }
      return new T.BufferAttribute(delta,3);
    });
    geom.morphAttributes.position=[...existing,...poses];
    for(const [attribute,targets] of Object.entries(geom.morphAttributes)){
      if(attribute==='position' || !targets.length)continue;
      const base=geom.attributes[attribute];
      for(const pose of poses)targets.push(geom.morphTargetsRelative?
        new T.Float32BufferAttribute(new Float32Array(base.count*base.itemSize),base.itemSize):base);
    }
    const weights=mesh.morphTargetInfluences?.slice()||[];
    const dictionary=mesh.morphTargetDictionary;
    mesh.geometry=geom;mesh.updateMorphTargets();
    Object.assign(mesh.morphTargetDictionary,dictionary);
    weights.forEach((weight,i)=>mesh.morphTargetInfluences[i]=weight);
  }
  let previous=0;
  return lag=>{
    const value=Math.abs(lag)<.0001?0:lag/.65;
    if(previous===value || !pieces.length)return false;
    previous=value;
    for(const {mesh} of pieces){
      const start=mesh.morphTargetInfluences.length-2;
      mesh.morphTargetInfluences[start]=Math.max(0,-value);
      mesh.morphTargetInfluences[start+1]=Math.max(0,value);
    }
    return true;
  };
}

export function createTurnSpring(){
  let previousYaw=0,lag=0,speed=0;
  return {
    reset(yaw){previousYaw=yaw;lag=0;speed=0;},
    advance(yaw,dt){
      const delta=yaw-previousYaw;
      previousYaw=yaw;
      lag=T.MathUtils.clamp(lag-Math.atan2(Math.sin(delta),Math.cos(delta)),-.65,.65);
      for(let remaining=Math.min(.08,dt);remaining>0.00001;){
        const h=Math.min(remaining,1/120);
        speed+=(-55*lag-8*speed)*h;
        lag+=speed*h;remaining-=h;
      }
      return lag;
    }
  };
}
