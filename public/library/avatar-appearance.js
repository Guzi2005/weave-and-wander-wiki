import {createFacePatches} from './face-patches.js';
import * as T from '../vendor/three/build/three.module.js';

import {createDollFeatures} from './doll-features.js';
import {createAvatarJewelry} from './avatar-jewelry.js';

const fallbackSkin=new T.Color('#e9bfa9');
const skinMeshes=/^(Head2|RoundNose|Ear2?|EarInner2?|_MeshInstance3D_[34]|Neck|MannequinTorso|Calf2?|PreviewThigh2?|LegMannequin2?|Mitten2?|ArmMannequin(?:Thumb)?2?)$/;
const isColor=s=>typeof s==='string' && /^#[0-9a-f]{6}$/i.test(s);

export function createAvatarAppearance(model,styleMaterial){
  const ears=[],pigments=[];
  const patches=createFacePatches(model);
  let baseSkin=null;
  model.traverse(mesh=>{
    if(!mesh.isMesh)return;
    if(/^(Ear2?|EarInner2?|_MeshInstance3D_[34])$/.test(mesh.name))ears.push([mesh,mesh.visible]);
    if(skinMeshes.test(mesh.name)){
      for(const material of [].concat(mesh.material)){
        if(!baseSkin&&(mesh.name==='Head2'||mesh.name==='Neck'))baseSkin=material.color.clone();
        pigments.push({material,original:material.color.clone()});
      }
    }
  });
  const refSkin=baseSkin||fallbackSkin;
  const inverseSkin=new T.Color(1/Math.max(refSkin.r,1e-4),1/Math.max(refSkin.g,1e-4),1/Math.max(refSkin.b,1e-4));

  const doll=createDollFeatures(model);
  const jewelry=createAvatarJewelry(model,styleMaterial);
  function update(a={}){
    patches?.update(a);
    for(const [ear,visible] of ears)ear.visible=visible&&a.ears!=='off';
    for(const {material,original} of pigments){
      material.color.copy(original);
      if(isColor(a.skinColor))material.color.set(a.skinColor).multiply(original).multiply(inverseSkin);
    }
    doll.update(a);
    jewelry.update(a);
  }
  function dispose(){
    for(const {material,original} of pigments)material.color.copy(original);
    for(const [ear,visible] of ears)ear.visible=visible;
    patches?.dispose();
    doll.dispose();
    jewelry.dispose();
  }
  return {update,dispose,advance:jewelry.advance,refitJewelry:jewelry.refit};
}
