import {Vector3,Matrix4,MathUtils} from '../vendor/three/build/three.module.js';
import {whole} from './wear-order.js';

export function layerMeshes(roots){
  const result=new Set();
  for(const root of [].concat(roots||[]))root?.traverseVisible(m=>{
    if(m.isMesh&&!/Preview|Underbody|BareArm/.test(m.name))result.add(m);
  });
  return result;
}

// Give each layer a separate rest surface before animating the mannequin.
// Continuous offsets keep piping, fasteners and cuffs on their parent panels.
export function createLayerFit(model){
  const original=new Map();
  function reset(){
    for(const [geometry,array] of original){
      const a=geometry.attributes.position;
      a.array.set(array);a.needsUpdate=true;
      geometry.boundingSphere=null;geometry.boundingBox=null;
    }
    original.clear();
  }
  function fit(parts,order,state){
    const clothes=order.filter(id=>/^(top|bottom)(:|$)/.test(id));
    if(!clothes.some(id=>id.includes(':'))&&clothes.join(',')!=='bottom,top')return;
    model.updateWorldMatrix(true,true);
    const inverse=model.matrixWorld.clone().invert(),v=new Vector3();
    for(const id of clothes){
      const slot=id.split(':')[0];
      const full=x=>x==='top'&&whole.includes(state.top);
      const similar=clothes.filter(x=>x.split(':')[0]===slot||full(x)||full(id));
      const covered=clothes.slice(clothes.indexOf(id)+1).some(x=>x.split(':')[0]!==slot);
      const i=similar.indexOf(id);
      const level=i-(similar.length-1)*.5;
      const waist=clothes.indexOf(id)-(clothes.length-1)*.5;
      for(const mesh of layerMeshes(parts[id])){
        if(mesh.isInstancedMesh)continue;
        const g=mesh.geometry,a=g.attributes.position;
        if(!a||a.isInterleavedBufferAttribute||original.has(g))continue;
        const matrix=new Matrix4().multiplyMatrices(inverse,mesh.matrixWorld);
        const local=matrix.clone().invert();
        original.set(g,a.array.slice());
        for(let j=0;j<a.count;j++){
          v.fromBufferAttribute(a,j).applyMatrix4(matrix);
          const upper=MathUtils.smoothstep(v.y,1.25,1.53);
          const overlap=Math.max(0,1-Math.abs(v.y-1.28)/.21);
          const spacing=level/(1+.35*Math.max(0,similar.length-2));
          const ease=overlap*waist*.048;
          const tuck=covered&&slot==='top'
            ? (1-MathUtils.smoothstep(v.y,1.26,1.42))*MathUtils.smoothstep(v.y,.93,1.1)*.32*(1-MathUtils.smoothstep(Math.abs(v.x),.20,.32))
            : covered&&slot==='bottom'?MathUtils.smoothstep(v.y,1.03,1.20)*.22:0;
          v.x*=1+spacing*(.17-.075*upper)+ease-tuck;
          v.z+=(v.z-.015)*(spacing*.26+ease-tuck);
          v.y+=spacing*.055*MathUtils.smoothstep(v.y,1.48,1.86);
          v.applyMatrix4(local);
          a.setXYZ(j,v.x,v.y,v.z);
        }
        a.needsUpdate=true;g.boundingSphere=null;g.boundingBox=null;
      }
    }
  }
  return {reset,fit};
}
