import {createFacePatches} from './face-patches.js';
import * as T from '../vendor/three/build/three.module.js';

import {createDollFeatures,eyeRanges} from './doll-features.js';
import {createAvatarJewelry} from './avatar-jewelry.js';

const faceDepth=(x,y)=>.29*Math.sqrt(Math.max(0,1-(x/.272)**2-((y-2.31)/.30)**2));
const fallbackSkin=new T.Color('#e9bfa9');
const skinMeshes=/^(Head2|RoundNose|Ear2?|EarInner2?|_MeshInstance3D_[34]|Neck|MannequinTorso|Calf2?|PreviewThigh2?|LegMannequin2?|Mitten2?|ArmMannequin(?:Thumb)?2?)$/;
const isColor=s=>typeof s==='string' && /^#[0-9a-f]{6}$/i.test(s);

export function createAvatarAppearance(model,styleMaterial){
  const ears=[],pigments=[],originalGeometry=new Map(),alteredGeometry=new Map();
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
    if(['Eyebrow','_MeshInstance3D_7'].includes(mesh.name))originalGeometry.set(mesh,mesh.geometry);
  });
  const refSkin=baseSkin||fallbackSkin;
  const inverseSkin=new T.Color(1/Math.max(refSkin.r,1e-4),1/Math.max(refSkin.g,1e-4),1/Math.max(refSkin.b,1e-4));

  // Keep the actual game's skinned meshes and bind weights. Only the selected
  // parts receive a sculpted copy; every shape starts from the original vertices.
  function shapeMesh(mesh,id,reshape){
    const previous=alteredGeometry.get(mesh);
    if(previous?.id===id || (!id&&!previous))return;
    previous?.geometry.dispose();
    const original=originalGeometry.get(mesh);
    mesh.geometry=original;
    alteredGeometry.delete(mesh);
    if(!id)return;
    const geometry=original.clone(),positions=geometry.getAttribute('position');
    const vertex=new T.Vector3();
    for(let i=0;i<positions.count;i++){
      vertex.fromBufferAttribute(positions,i);
      reshape(vertex);
      positions.setXYZ(i,vertex.x,vertex.y,vertex.z);
    }
    positions.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();geometry.computeBoundingBox();
    mesh.geometry=geometry;alteredGeometry.set(mesh,{id,geometry});
  }

  const doll=createDollFeatures(model);
  const jewelry=createAvatarJewelry(model,styleMaterial);
  function update(a={}){
    patches?.update(a);
    for(const [ear,visible] of ears)ear.visible=visible&&a.ears!=='off';
    for(const {material,original} of pigments){
      material.color.copy(original);
      if(isColor(a.skinColor))material.color.set(a.skinColor).multiply(original).multiply(inverseSkin);
    }
    const [spacing,height]=eyeRanges.map(([key,,min,max,,fallback])=>
      Number.isFinite(a[key])?T.MathUtils.clamp(a[key],min,max):fallback);
    const key=spacing===100&&height===0?'':spacing+':'+height;
    for(const mesh of originalGeometry.keys()){
      shapeMesh(mesh,key,point=>{
        const x=point.x+Math.sign(point.x)*.108*(spacing/100-1);
        const y=point.y+height/1000;
        point.z+=faceDepth(x,y)-faceDepth(point.x,point.y);
        point.x=x;point.y=y;
      });
    }
    doll.update(a);
    jewelry.update(a);
  }
  function dispose(){
    for(const {material,original} of pigments)material.color.copy(original);
    for(const [ear,visible] of ears)ear.visible=visible;
    patches?.dispose();
    for(const [mesh,{geometry}] of alteredGeometry){mesh.geometry=originalGeometry.get(mesh);geometry.dispose();}
    doll.dispose();
    jewelry.dispose();
  }
  return {update,dispose,advance:jewelry.advance,refitJewelry:jewelry.refit};
}
