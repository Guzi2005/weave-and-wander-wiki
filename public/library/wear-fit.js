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
  const original=new Map(),rest=new Map(),cache=new WeakMap();
  let layers=[];
  // Restore simulation buffers before advancing the next frame. Contact
  // changes only the displayed surface, never the donor geometry at rest.
  function release(){
    for(const [a,data] of rest){a.array.set(data);a.needsUpdate=true}
    rest.clear();
  }
  function resolve(){
    if(!layers.length)return;
    model.updateWorldMatrix(true,true);
    const world=model.matrixWorld.clone().invert(),v=new Vector3();
    const cols=64,rows=88,grid=new Float32Array(rows*cols);
    for(const meshes of layers){
      const next=grid.slice();
      for(const mesh of meshes){
        if(!mesh.visible||mesh.isInstancedMesh||/^EstonianSleeve[LR]$/.test(mesh.name))continue;
        const a=mesh.geometry.attributes.position;
        if(!a||a.isInterleavedBufferAttribute||rest.has(a))continue;
        const mat=new Matrix4().multiplyMatrices(world,mesh.matrixWorld);
        const inv=mat.clone().invert().elements;
        if(mesh.isSkinnedMesh)mesh.skeleton.update();
        const trim=/ribbon|stripe|piping|trim|hem/i.test(mesh.name);
        for(let j=0;j<a.count;j++){
          mesh.getVertexPosition(j,v).applyMatrix4(mat);
          if(v.y<0||v.y>=1.91)continue;
          // Detached arms are not radial body panels.
          if(v.y>1.02&&Math.abs(v.x)>.305)continue;
          const z=v.z-.015,r=Math.hypot(v.x,z);
          if(r<.045)continue;
          const col=Math.floor((Math.atan2(v.x,z)/(2*Math.PI)+1)*cols)%cols;
          const row=Math.floor(v.y*rows/2),index=row*cols+col;
          const d=grid[index]?Math.max(0,grid[index]+(trim ? .014:.008)-r):0;
          if(d>0){
            if(!rest.has(a)){
              if(!cache.has(a))cache.set(a,a.array.slice());
              const buf=cache.get(a);buf.set(a.array);rest.set(a,buf);
            }
            const dx=d*v.x/r,dz=d*z/r;
            a.setXYZ(j,a.getX(j)+inv[0]*dx+inv[8]*dz,a.getY(j)+inv[1]*dx+inv[9]*dz,a.getZ(j)+inv[2]*dx+inv[10]*dz);
          }
          next[index]=Math.max(next[index],r+d);
        }
        if(rest.has(a))a.needsUpdate=true;
      }
      if(meshes===layers.at(-1))break;
      for(let k=0;k<next.length;k++){
        if(!next[k])continue;
        for(let n=-1;n<=1;n++){
          const row=(Math.floor(k/cols)+n)*cols;
          if(row<0||row>=grid.length)continue;
          for(let i=-1;i<=1;i++){
            const idx=row+(k+cols+i)%cols;
            grid[idx]=Math.max(grid[idx],next[k]-.006*Math.abs(n)-.003*Math.abs(i));
          }
        }
      }
    }
  }
  function reset(){
    release();layers=[];
    for(const [geometry,array] of original){
      const a=geometry.attributes.position;
      a.array.set(array);a.needsUpdate=true;
      geometry.boundingSphere=null;geometry.boundingBox=null;
    }
    original.clear();
  }
  function fit(parts,order,state,external=false){
    const clothes=order.filter(id=>/^(top|bottom)(:|$)/.test(id));
    const tuckLong=clothes.some((id,i)=>id==='top'&&state.top==='ukrainian'&&clothes.slice(i+1).some(k=>k.startsWith('bottom')));
    if(!tuckLong&&!clothes.some(id=>id.includes(':'))&&clothes.join(',')!=='bottom,top')return;
    // Only compare the actual overlap region of matching garment types.
    // An external editable skirt remains authoritative and supports aprons.
    layers=clothes.filter(id=>!(external&&id==='bottom')).map(id=>[...layerMeshes(parts[id])]).filter(a=>a.length);
    if(tuckLong&&clothes.length===2)layers=[];
    if(layers.length<2)layers=[];
    model.updateWorldMatrix(true,true);
    const inverse=model.matrixWorld.clone().invert(),v=new Vector3();
    for(const id of clothes){
      if(external&&id==='bottom')continue;
      const slot=id.split(':')[0];
      const full=x=>x==='top'&&whole.includes(state.top);
      const similar=clothes.filter(x=>x.split(':')[0]===slot||full(x)||full(id));
      const covered=clothes.slice(clothes.indexOf(id)+1).some(x=>x.split(':')[0]!==slot);
      const i=similar.indexOf(id);
      const level=i-(similar.length-1)*.5;
      const waist=clothes.indexOf(id)-(clothes.length-1)*.5;
      for(const mesh of layerMeshes(parts[id])){
        // These panels regenerate from their own rest shape as they swing.
        // Keep their cut intact and use resolve() for actual garment contact.
        // A short blouse above the waistband must not cinch the hips.
        if(similar.length===1&&/^(EstonianSkirt|Kiutkuub|Toot|SimunaApron)$/.test(mesh.name))continue;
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
          const longShirt=mesh.name==='UkrShirt'&&covered;
          const tuck=longShirt
            ?(1-MathUtils.smoothstep(v.y,1.24,1.43))*.45*(1-MathUtils.smoothstep(v.y,1.14,1.3)*MathUtils.smoothstep(Math.abs(v.x),.21,.31))
            :covered&&slot==='top'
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
  return {reset,fit,release,resolve};
}
