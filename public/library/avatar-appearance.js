import * as T from '../vendor/three/build/three.module.js';

import {createDollFeatures} from './doll-features.js';
import {createAvatarJewelry} from './avatar-jewelry.js';

const fallbackSkin=new T.Color('#e9bfa9');
const skinMeshes=/^(Head2|RoundNose|Ear2?|EarInner2?|_MeshInstance3D_[34]|Neck|MannequinTorso|Calf2?|PreviewThigh2?|LegMannequin2?|Mitten2?|ArmMannequin(?:Thumb)?2?)$/;
const eyes=new Set(['BeanEye','BeanEye2','ClosedEye','ClosedEye2','_MeshInstance3D_5','_MeshInstance3D_6']);
const closedEyes=new Set(['ClosedEye','ClosedEye2','_MeshInstance3D_6']);
const isColor=s=>typeof s==='string' && /^#[0-9a-f]{6}$/i.test(s);

export function createAvatarAppearance(model,styleMaterial){
  const pigments=[],eyeNodes=[],originalGeometry=new Map(),alteredGeometry=new Map();
  let baseSkin=null;
  model.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const skin=skinMeshes.test(mesh.name),eye=eyes.has(mesh.name);
    if(eye)eyeNodes.push([mesh,mesh.visible]);
    if(skin||eye){
      for(const material of [].concat(mesh.material)){
        if(skin&&!baseSkin&&(mesh.name==='Head2'||mesh.name==='Neck'))baseSkin=material.color.clone();
        pigments.push({material,skin,original:material.color.clone()});
      }
    }
    if(['Smile','BeanEye','BeanEye2','_MeshInstance3D_5'].includes(mesh.name))originalGeometry.set(mesh,mesh.geometry);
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
    for(const {material,skin,original} of pigments){
      const color=skin?a.skinColor:a.eyeColor;
      material.color.copy(original);
      if(!isColor(color))continue;
      material.color.set(color);
      if(skin)material.color.multiply(original).multiply(inverseSkin);
    }
    for(const [mesh,wasVisible] of eyeNodes){
      mesh.visible=a.eyeShape==='closed'?closedEyes.has(mesh.name):wasVisible;
    }
    for(const mesh of originalGeometry.keys()){
      if(mesh.name==='Smile'){
        shapeMesh(mesh,a.expression==='neutral'?'neutral':'',point=>{point.y=2.141+(point.y-2.141)*.19;});
      }else if(a.eyeShape==='dot'){
        shapeMesh(mesh,'dot',point=>{
          const sign=Math.sign(point.x);
          point.x=sign*.143+(point.x-sign*.108)*1.12;
          point.y=2.268+(point.y-2.312)*.68;
          point.z=.278+(point.z-.301)*1.2;
        });
      }else{
        shapeMesh(mesh,a.eyeShape==='round'?'round':'',point=>{
          const center=mesh.name==='BeanEye'?-.108:.108;
          point.x=center+(point.x-center)*1.36;point.y=2.312+(point.y-2.312)*.79;
        });
      }
    }
    doll.update(a);
    jewelry.update(a);
  }
  function dispose(){
    for(const {material,original} of pigments)material.color.copy(original);
    for(const [mesh,visible] of eyeNodes)mesh.visible=visible;
    for(const [mesh,{geometry}] of alteredGeometry){mesh.geometry=originalGeometry.get(mesh);geometry.dispose();}
    doll.dispose();
    jewelry.dispose();
  }
  return {update,dispose,advance:jewelry.advance,refitJewelry:jewelry.refit};
}
