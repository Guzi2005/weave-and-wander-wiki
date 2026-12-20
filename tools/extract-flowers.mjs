// Run from the wiki root. Keep both source models intact.
import {writeFileSync} from 'node:fs';
import * as T from '../public/vendor/three/build/three.module.js';
import {GLTFLoader} from '../public/vendor/three/addons/loaders/GLTFLoader.js';
import {wearableGLB} from '../public/library/garment-patterns-model.js';
import {parseGLB} from './glb-parts.mjs';
globalThis.self=globalThis;
// The padded flower now uses a merged parametric shell instead of the
// original five separate meshes. Export the same shapes as the editor.
import {loadFlower} from '../public/library/flower-model.js';
for(const id of ['five-petal-flower','tsubaki-bag']){
  const model=await loadFlower(id);
  writeFileSync('public/assets/node-styles/'+id+'.glb',new Uint8Array(wearableGLB(model,id)));
}
for(const [id,file] of [['mosuo-flower','mosuo_headwear_001']]){
  const path='public/assets/models/'+file+'.glb';
  const group=new T.Group();
  const {json,bin}=parseGLB(path);
  // Skip unrelated embedded textures in the headdress.
  const meshes=json.nodes.filter(n=>/^(MosuoParametricFlower|Petal\d+|FlowerCenter)$/.test(n.name));
  json.scenes=[{nodes:meshes.map(n=>json.nodes.indexOf(n))}];
  json.scene=0;
  for(const n of meshes)delete n.skin;
  json.buffers[0].uri='data:application/octet-stream;base64,'+bin.toString('base64');
  globalThis.ProgressEvent??=class {};
  const {scene}=await new GLTFLoader().parseAsync(JSON.stringify(json),'');
  scene.traverse(n=>{
    if(!n.isMesh)return;
    const geometry=n.geometry.clone(),color=geometry.attributes.color;
    if(color){
      const rgb=new T.Float32BufferAttribute(new Float32Array(color.count*3),3);
      for(let i=0;i<color.count;i++)rgb.setXYZ(i,color.getX(i),color.getY(i),color.getZ(i));
      geometry.setAttribute('color',rgb);
    }
    const part=new T.Mesh(geometry,n.material);
    part.name=n.name;
    part.material.side=T.DoubleSide;
    group.add(part);
  });
  if(!group.children.length)throw Error(file);
  if(id==='mosuo-flower')group.rotation.x=Math.PI/2;
  const box=new T.Box3().setFromObject(group,true);
  group.position.copy(box.getCenter(new T.Vector3())).negate();
  const data=wearableGLB(group,id);
  writeFileSync('public/assets/node-styles/'+id+'.glb',new Uint8Array(data));
}
