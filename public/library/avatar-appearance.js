import * as T from '../vendor/three/build/three.module.js';

import {createAvatarJewelry} from './avatar-jewelry.js';

const originalSkin=new T.Color('#e9bfa9');
const inverseSkin=new T.Color(1/originalSkin.r,1/originalSkin.g,1/originalSkin.b);
const skinMeshes=/^(Head2|RoundNose|Ear|EarInner|_MeshInstance3D_[34]|Neck|MannequinTorso|Calf2?|LegMannequin2?|Mitten2?|ArmMannequin(?:Thumb)?2?)$/;
const eyes=new Set(['BeanEye','ClosedEye','_MeshInstance3D_5','_MeshInstance3D_6']);
const closedEyes=new Set(['ClosedEye','_MeshInstance3D_6']);
const isColor=s=>typeof s==='string' && /^#[0-9a-f]{6}$/i.test(s);

export function createAvatarAppearance(model,styleMaterial){
  const pigments=[],eyeNodes=[],originalGeometry=new Map(),alteredGeometry=new Map();
  model.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const skin=skinMeshes.test(mesh.name),eye=eyes.has(mesh.name);
    if(eye)eyeNodes.push([mesh,mesh.visible]);
    if(skin||eye){
      for(const material of [].concat(mesh.material)){
        pigments.push({material,skin,original:material.color.clone()});
      }
    }
    if(['Head2','Smile','BeanEye','_MeshInstance3D_5'].includes(mesh.name))originalGeometry.set(mesh,mesh.geometry);
  });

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
      if(mesh.name==='Head2'){
        const shape=['slim','round'].includes(a.faceShape)?a.faceShape:'';
        shapeMesh(mesh,shape,point=>{
          const cheek=1-T.MathUtils.smoothstep(Math.abs(point.y-2.19),.035,.20);
          point.x*=1+cheek*(shape==='round'?.14:-.15);
        });
      }else if(mesh.name==='Smile'){
        shapeMesh(mesh,a.expression==='neutral'?'neutral':'',point=>{point.y=2.141+(point.y-2.141)*.19;});
      }else{
        shapeMesh(mesh,a.eyeShape==='round'?'round':'',point=>{
          const center=mesh.name==='BeanEye'?-.108:.108;
          point.x=center+(point.x-center)*1.36;point.y=2.312+(point.y-2.312)*.79;
        });
      }
    }
    jewelry.update(a);
  }
  function dispose(){
    for(const {material,original} of pigments)material.color.copy(original);
    for(const [mesh,visible] of eyeNodes)mesh.visible=visible;
    for(const [mesh,{geometry}] of alteredGeometry){mesh.geometry=originalGeometry.get(mesh);geometry.dispose();}
    jewelry.dispose();
  }
  return {update,dispose,advance:jewelry.advance,refitJewelry:jewelry.refit};
}
