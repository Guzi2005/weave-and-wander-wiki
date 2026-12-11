import * as T from '../vendor/three/build/three.module.js';

// Preserve the avatar's unlit dyes, vertex shading and cutout masks. The
// viewer restores GLTF materials on unload; workshop meshes own their copies.
export function applyAvatarFlat(root,originals,cache=new Map()){
  function convert(source){
    if(source.isMeshBasicMaterial)return source;
    if(!cache.has(source)){
      cache.set(source,new T.MeshBasicMaterial({
        color:source.color,map:source.map,alphaMap:source.alphaMap,
        vertexColors:source.vertexColors,transparent:source.transparent,
        opacity:source.opacity,alphaTest:source.alphaTest,
        side:source.side,depthWrite:source.depthWrite,
      }));
    }
    return cache.get(source);
  }
  root.traverse(node=>{
    if(!node.isMesh)return;
    originals?.set(node,node.material);
    node.material=Array.isArray(node.material)?node.material.map(convert):convert(node.material);
  });
  if(!originals)for(const source of cache.keys())source.dispose();
  return root;
}
