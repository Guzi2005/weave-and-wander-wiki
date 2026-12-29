import * as T from '../vendor/three/build/three.module.js';
import {layerMeshes} from './wear-fit.js';

// Reuse the actual geometry, dye and textile maps without moving anything
// in the live avatar. Only temporary preview materials belong to this scene.
let renderer;
const cache=new Map();
export function preview(roots){
  // A hidden flat-cut layer still has a thumbnail. Keep hidden
  // submeshes (linings, alternatives) out of the preview.
  const meshes=[...layerMeshes([].concat(roots||[]).flatMap(root=>
    root?.visible===false && root.userData.graph ? root.children : [root]))];
  if(!meshes.length)return;
  const key=meshes.map(m=>m.id+':'+m.geometry.id+':'+[].concat(m.material).map(t=>(t.userData.wearColor||t.color?.getHex())+'-'+t.map?.version)).join(',');
  if(cache.has(key))return cache.get(key);
  renderer??=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setSize(384,384,false);
  const scene=new T.Scene(),box=new T.Box3(),camera=new T.OrthographicCamera();
  const materials=new Map();
  function mat(m){
    if(!materials.has(m))materials.set(m,new T.MeshStandardMaterial({
      color:m.userData.wearColor||m.color||0xffffff,map:m.map,side:T.DoubleSide,vertexColors:m.vertexColors,roughness:.92
    }));
    return materials.get(m);
  }
  for(const m of meshes){
    if(m.isInstancedMesh&&!m.count)continue;
    m.updateWorldMatrix(true,false);
    const material=Array.isArray(m.material)?m.material.map(mat):mat(m.material);
    const copy=m.isInstancedMesh?new T.InstancedMesh(m.geometry,material,m.count):new T.Mesh(m.geometry,material);
    if(m.isInstancedMesh){
      copy.instanceMatrix.copyArray(m.instanceMatrix.array.subarray(0,16*m.count));
      if(m.instanceColor)copy.instanceColor=m.instanceColor.clone();
    }
    copy.matrixAutoUpdate=false;
    copy.matrix.copy(m.matrixWorld);
    scene.add(copy);
    box.expandByObject(copy,true);
  }
  if(box.isEmpty())return;
  const c=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
  const r=Math.max(size.length(),.001)*.51;
  Object.assign(camera,{left:-r,right:r,top:r,bottom:-r,near:.001,far:10*r});
  camera.position.copy(c).add(new T.Vector3(.85,.68,4).multiplyScalar(r));
  camera.lookAt(c);camera.updateProjectionMatrix();
  const sun=new T.DirectionalLight(0xfffafa,2);sun.position.set(-3,4,5);
  scene.add(new T.HemisphereLight(0xffffff,0xeadfda,1.85),sun);
  renderer.render(scene,camera);
  for(const m of materials.values())m.dispose();
  const url=crop(renderer.domElement);
  for(const m of scene.children)if(m.isInstancedMesh)m.dispose();
  if(!url)return;
  if(cache.size>90)cache.delete(cache.keys().next().value);
  cache.set(key,url);
  return url;
}

// Fit the visible silhouette, including asymmetric pieces and paired accessories.
function crop(source){
  const canvas=document.createElement('canvas');
  const n=canvas.width=canvas.height=source.width;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(source,0,0);
  const pixels=ctx.getImageData(0,0,n,n).data;
  let x=n,y=n,r=-1,b=-1;
  for(let i=0;i<n*n;i++)if(pixels[4*i+3]>8){
    const u=i%n,v=Math.floor(i/n);
    x=Math.min(x,u);y=Math.min(y,v);r=Math.max(r,u);b=Math.max(b,v);
  }
  if(r<0)return;
  // Never stretch a narrow belt or cut off the second shoe. Preserve
  // antialiased edge pixels and a small gutter around the full silhouette.
  const side=Math.max(r-x+1,b-y+1);
  canvas.width=canvas.height=side+2*Math.max(2,Math.ceil(side*.025));
  ctx.drawImage(source,Math.round((canvas.width-x-r-1)/2),Math.round((canvas.height-y-b-1)/2));
  return canvas.toDataURL();
}
