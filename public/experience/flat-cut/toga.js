import * as T from '../../vendor/three/build/three.module.js';
import {fitToga} from '../../library/toga-fit.js';
import {buildToga} from '../../library/toga-model.js';

// The historical drape is calibrated in Wiki mannequin units. Transform the
// measurements into those units and scale only the finished cloth back.
function measure(model){
  const f=model?.userData.form;
  if(!f)return {scale:1,fit:{...fitToga(model)}};
  const scale=f.shoulderY/1.87;
  const bone=name=>model.getObjectByName(name).getWorldPosition(new T.Vector3()).divideScalar(scale);
  const profiles=[];
  const [right,left]=['L','R'].map(side=>{
    const [s,e,h]=['UpperArm','Forearm','Hand'].map(name=>bone(name+side));
    const r=f.armRadius/scale;
    profiles.push(Array.from({length:48},(_,i)=>{
      const y=1+i*.02;
      const axis=y>e.y?[s,e]:[e,h];
      const [a,b]=axis;
      if(y>Math.max(a.y,b.y)+r||y<Math.min(a.y,b.y)-r)return null;
      const p=a.clone().lerp(b,T.MathUtils.clamp((y-a.y)/(b.y-a.y||1),0,1));
      const dr=Math.sign(s.x)*r;
      return {inner:p.x-dr,outer:p.x+dr,front:p.z+r,back:p.z-r};
    }));
    const x=s.x*.77;
    return [x,Math.max(f.shoulderY,f.shoulderAt(x*scale)+.01)/scale,s.z];
  });
  const chest=f.profile[72];
  return {scale,fit:{left,right,profiles,sole:0,chest:chest.rx/scale,
    depth:(chest.rz+Math.abs(chest.z))/scale,pelvis:f.profile[51].rx/scale,hipY:bone('Hips').y}};
}

export function assembleToga(params,avatar){
  const root=new T.Group();
  let advance,last,key;
  function bindCloth(model){
    const pose=['HandL','HandR'].map(n=>model?.getObjectByName(n)?.matrixWorld.elements.slice(12,15).join()).join();
    if(advance&&last===model&&pose===key)return;
    last=model;key=pose;
    const {fit,scale}=measure(model);
    if(model){
      const [s,e,h]=['UpperArmR','ForearmR','HandR'].map(n=>model.getObjectByName(n).getWorldPosition(new T.Vector3()).divideScalar(scale));
      const radius=(model.userData.form?.armRadius||.083)/scale;
      const tip=model.getObjectByName('LeftHandMiddle3')?.getWorldPosition(new T.Vector3()).divideScalar(scale)
        ??h.clone().addScaledVector(h.clone().sub(e).normalize(),.11);
      if(model.userData.form)tip.lerp(h,-.18);
      fit.arm=[s,e,h].map((a,i)=>{
        const axis=[e,h,tip][i].clone().sub(a);
        return {a,axis,length2:axis.lengthSq(),palm:i===2,radius:radius*[1.17,1.04,1.1][i]};
      });
    }
    const drape=buildToga(params,3,null,fit,false);
    advance=drape.userData.advance;
    const sheet=drape.children[0],old=root.children[0];
    sheet.scale.setScalar(scale);
    sheet.userData.index=0;
    sheet.userData.originalColor=sheet.material.color.clone();
    if(old){
      sheet.material.wireframe=old.material.wireframe;
      sheet.material.color.copy(old.material.color);
      root.remove(old);old.geometry.dispose();old.material.dispose();
    }
    root.add(sheet);
    root.userData.fit=fit;
  }
  root.userData.bindCloth=bindCloth;
  root.userData.reset=()=>advance(0,0,0,{reset:true});
  root.userData.advance=(dt=1/60,turn=0)=>advance(dt,0,turn);
  bindCloth(avatar);
  return root;
}
