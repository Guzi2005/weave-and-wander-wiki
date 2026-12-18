import * as T from '../vendor/three/build/three.module.js';
import {buildRibbonColliders} from './ribbon-contact.js';

const skull=/^(Head2|HairCap|ScalpHair)$/;
const lower=/Thigh|Calf|Skirt|Apron|Sash|Trouser|Shoe|Sole/i;

// Sample expensive mesh sections once per outfit. During a glance only the
// transforms between the head, spine and model frames need to change.
export function hairContact(model,head,spine,longHair){
  const layers=[];
  function layer(frame,accept){
    const shape=buildRibbonColliders(model,{frame,accept});
    const into=new T.Matrix4(),out=new T.Matrix4();
    const q=new T.Vector3();
    layers.push({
      update(inverse){
        out.multiplyMatrices(inverse,frame.matrixWorld);
        into.copy(out).invert();
      },
      project(p,pad,twist){
        q.copy(p).applyMatrix4(into);
        const x=q.x,y=q.y,z=q.z;
        shape.project(q,pad,twist);
        if(q.x!==x||q.y!==y||q.z!==z)p.copy(q).applyMatrix4(out);
      }
    });
  }
  layer(spine,m=>!skull.test(m.name)&&!lower.test(m.name));
  if(longHair){
    layer(model,m=>lower.test(m.name));
    layer(head,m=>skull.test(m.name));
  }
  const inverse=new T.Matrix4(),toModel=new T.Matrix4(),toHead=new T.Matrix4();
  const sample=new T.Vector3();

  return {
    floor:-.015,
    update(){
      head.updateWorldMatrix(true,false);
      spine.updateWorldMatrix(true,false);
      inverse.copy(model.matrixWorld).invert();
      for(const l of layers)l.update(inverse);
      toModel.multiplyMatrices(inverse,head.matrixWorld);
      toHead.copy(toModel).invert();
    },
    projectLocal(p,pad){
      sample.copy(p).applyMatrix4(toModel);
      this.projectBody(sample,pad);
      p.copy(sample).applyMatrix4(toHead);
    },
    projectBody(p,pad,twist=0){
      layers[0].project(p,pad,twist);
      if(longHair&&p.y<1.6)layers[1].project(p,pad,twist);
    },
    project(p,pad,twist=0){
      this.projectBody(p,pad,twist);
      if(longHair&&p.y>1.84)layers[2].project(p,pad,twist);
    }
  };
}

// Both low buns are rigidly weighted to Head. Work from the original bind
// positions every frame so a raised collar cannot permanently dent them.
export function bunContact(mesh,head,model){
  mesh.userData.ownsClothMotion=true;
  const g=mesh.geometry,position=g.attributes.position;
  const rest=position.array.slice(),p=new T.Vector3(),q=new T.Vector3();
  const matrix=new T.Matrix4(),inverse=new T.Matrix4();
  const joint=mesh.skeleton?.bones.indexOf(head);
  let changed=false;
  return environment=>{
    if(!environment||!mesh.visible){
      if(changed){position.array.set(rest);position.needsUpdate=true;changed=false;}
      return;
    }
    matrix.copy(model.matrixWorld).invert();
    if(joint>=0)matrix.multiply(head.matrixWorld).multiply(mesh.skeleton.boneInverses[joint]).multiply(mesh.bindMatrix);
    else matrix.multiply(mesh.matrixWorld);
    inverse.copy(matrix).invert();
    let hit=false;
    if(changed)position.array.set(rest);
    for(let i=0;i<position.count;i++){
      p.fromArray(rest,3*i).applyMatrix4(matrix);
      q.copy(p);
      environment.projectBody(q,.004);
      if(q.distanceToSquared(p)<1e-12)continue;
      q.applyMatrix4(inverse);
      position.setXYZ(i,q.x,q.y,q.z);
      hit=true;
    }
    if(changed||hit)position.needsUpdate=true;
    changed=hit;
  };
}
