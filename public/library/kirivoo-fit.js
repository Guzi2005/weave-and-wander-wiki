import {Matrix4,Vector3} from '../vendor/three/build/three.module.js';
import {layerMeshes} from './wear-fit.js';

// Measure in the mannequin frame. A skirt can come from a scaled pattern
// preview, a GLB donor or one of the procedural skirt builders.
export function fitKirivoo(model,parts,order){
  const belt=parts.estonianBelt,index=order.indexOf('estonianBelt');
  if(!belt||index<0)return;
  model.updateWorldMatrix(true,true);
  const inverse=model.matrixWorld.clone().invert(),point=new Vector3();
  const sample=(mesh,visit)=>{
    const matrix=new Matrix4().multiplyMatrices(inverse,mesh.matrixWorld);
    if(mesh.isSkinnedMesh)mesh.skeleton.update();
    for(let i=0;i<mesh.geometry.attributes.position.count;i++){
      // Both waist and belt are bound to Spine. Use rest coordinates to
      // avoid applying the current pose twice when changing clothes.
      point.fromBufferAttribute(mesh.geometry.attributes.position,i).applyMatrix4(matrix);
      visit(Math.abs(point.x),point.y,Math.abs(point.z));
    }
  };
  const skirts=[];
  for(const id of order.filter(k=>/^bottom(:|$)/.test(k))){
    const meshes=[...layerMeshes(parts[id])].filter(m=>m.name!=='SimunaApron');
    let seam=0;
    for(const m of meshes)sample(m,(x,y,z)=>{
      if(y>seam&&y<1.62&&x<.4&&z<.35)seam=y;
    });
    if(seam<1.18)continue;
    let rx=0,rz=0;
    for(const m of meshes)sample(m,(x,y,z)=>{
      if(y>=seam-.022&&y<=seam+.001){rx=Math.max(rx,x);rz=Math.max(rz,z)}
    });
    if(rx>.12&&rz>.08)skirts.push({seam,rx,rz,inside:order.indexOf(id)<index});
  }
  const outer=skirts.find(s=>!s.inside);
  const seam=(outer||skirts.at(-1))?.seam??1.52;
  let x=0,z=0;
  const torso=model.getObjectByName('Neck');
  if(torso?.isMesh)sample(torso,(a,y,b)=>{
    if(Math.abs(y-seam)<.065&&a<.29&&b<.25){x=Math.max(x,a);z=Math.max(z,b)}
  });
  x=x||.19;z=z||.136;
  const inner=order.slice(0,index);
  const ease=.005+.004*inner.filter(k=>/^top(:|$)/.test(k)).length;
  let rx=x+ease,rz=z+ease;
  for(const s of skirts)if(s.inside){
    rx=Math.max(rx,s.rx+.005);rz=Math.max(rz,s.rz+.005);
  }
  if(inner.includes('simunaApron')){rx=Math.max(rx,.258);rz=Math.max(rz,.21)}
  if(outer){rx=Math.min(rx,outer.rx-.006);rz=Math.min(rz,outer.rz-.006)}
  const local=belt.matrixWorld.clone().invert().multiply(model.matrixWorld);
  // Rebuild from UVs, never from the last fit. Only taper above the seam.
  belt.children.forEach((mesh,j)=>{
    const g=mesh.geometry,{position,uv}=g.attributes,h=belt.userData.bandHeight;
    for(let i=0;i<position.count;i++){
      const a=2*Math.PI*(uv.getX(i)-.5),v=uv.getY(i);
      const taper=Math.max(0,v-.3)*.65;
      const y=seam+h*(v-(outer ? .78 : .22));
      point.set((rx-Math.max(0,rx-x-ease)*taper-.002*j)*Math.sin(a),y,
        (rz-Math.max(0,rz-z-ease)*taper-.002*j)*Math.cos(a)).applyMatrix4(local);
      position.setXYZ(i,point.x,point.y,point.z);
    }
    position.needsUpdate=true;g.computeVertexNormals();g.boundingSphere=g.boundingBox=null;
  });
}
