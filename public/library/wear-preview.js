import * as T from '../vendor/three/build/three.module.js';
import {layerMeshes} from './wear-fit.js';

// Reuse the actual geometry, dye and textile maps without moving anything
// in the live avatar. Only temporary preview materials belong to this scene.
let renderer;
const cache=new Map();
export function preview(roots){
  const meshes=[...layerMeshes(roots)];
  if(!meshes.length)return;
  const key=meshes.map(m=>m.id+':'+[].concat(m.material).map(t=>(t.userData.wearColor||t.color?.getHex())+'-'+t.map?.version)).join(',');
  if(cache.has(key))return cache.get(key);
  renderer??=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setSize(144,144);
  const scene=new T.Scene(),box=new T.Box3(),camera=new T.OrthographicCamera();
  const materials=new Map();
  function mat(m){
    if(!materials.has(m))materials.set(m,new T.MeshStandardMaterial({
      color:m.userData.wearColor||m.color||0xffffff,map:m.map,side:T.DoubleSide,vertexColors:m.vertexColors,roughness:.92
    }));
    return materials.get(m);
  }
  for(const m of meshes){
    if(m.isInstancedMesh)continue;
    m.updateWorldMatrix(true,false);
    const copy=new T.Mesh(m.geometry,Array.isArray(m.material)?m.material.map(mat):mat(m.material));
    copy.matrixAutoUpdate=false;
    copy.matrix.copy(m.matrixWorld);
    scene.add(copy);
    box.expandByObject(copy);
  }
  if(box.isEmpty())return;
  const c=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
  const r=Math.max(size.x,size.y,size.z,.001)*.57;
  Object.assign(camera,{left:-r,right:r,top:r,bottom:-r,near:.001,far:10*r});
  camera.position.copy(c).add(new T.Vector3(.85,.68,4).multiplyScalar(r));
  camera.lookAt(c);camera.updateProjectionMatrix();
  const sun=new T.DirectionalLight(0xfffafa,2);sun.position.set(-3,4,5);
  scene.add(new T.HemisphereLight(0xffffff,0xeadfda,1.85),sun);
  renderer.render(scene,camera);
  for(const m of materials.values())m.dispose();
  const url=renderer.domElement.toDataURL();
  if(cache.size>90)cache.delete(cache.keys().next().value);
  cache.set(key,url);
  return url;
}
