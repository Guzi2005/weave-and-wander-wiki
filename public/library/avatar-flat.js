import {createFacePatches} from './face-patches.js';
import * as T from '../vendor/three/build/three.module.js';

// Project the legacy part onto the cap in bind space. The mask multiplies
// the current hair dye and follows the cap's skin weights during animation.
function paintHairPart(root){
  const cap=root.getObjectByName('HairCap');
  const part=root.getObjectByName('SidePartLine') || root.getObjectByName('HairPart');
  if(!cap?.isMesh || !part?.isMesh || Array.isArray(cap.material) || cap.material.map)return;
  const geometry=cap.geometry;
  const positions=geometry.attributes.position;
  part.geometry.computeBoundingBox();
  const {min,max}=part.geometry.boundingBox;
  const width=64, height=128;
  const pixels=new Uint8Array(width*height*4).fill(255);
  for(let y=0;y<height;y++){
    const t=(y+.5)/height;
    const taper=T.MathUtils.smoothstep(Math.min(t,1-t),0,.08);
    for(let x=0;x<width;x++){
      const distance=Math.abs((x+.5)/width-.5);
      const shade=255-64*taper*(1-T.MathUtils.smoothstep(distance,.045,.095));
      const start=(y*width+x)*4;
      pixels.fill(shade,start,start+3);
    }
  }
  const uv=new T.BufferAttribute(new Float32Array(positions.count*2),2);
  for(let i=0;i<positions.count;i++){
    const t=(positions.getZ(i)-min.z)/(max.z-min.z);
    const center=part.name==='SidePartLine' ? T.MathUtils.lerp(max.x-.0035,min.x+.0035,t*t) : (min.x+max.x)/2;
    uv.setXY(i,.5+(positions.getX(i)-center)/.04,t);
  }
  geometry.setAttribute('uv',uv);
  const mask=new T.DataTexture(pixels,width,height);
  mask.generateMipmaps=true;
  mask.minFilter=T.LinearMipmapLinearFilter;
  mask.magFilter=T.LinearFilter;
  mask.needsUpdate=true;
  cap.material.map=mask;
  cap.material.needsUpdate=true;
  part.removeFromParent();
  part.geometry.dispose();
  for(const material of [].concat(part.material))material.dispose();
}

// Preserve the avatar's unlit dyes, vertex shading and cutout masks. The
// viewer restores GLTF materials on unload; workshop meshes own their copies.
export function applyAvatarFlat(root,originals,cache=new Map()){
  paintHairPart(root);
  createFacePatches(root)?.update();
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

// Mirror doll_costume.gdshader on the viewer's unlit pigment materials.
export function costumeInk(material) {
  material.onBeforeCompile = shader => {
    const varyings = 'varying vec3 inkPosition; varying vec3 inkNormal;\n';
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      inkPosition = position;
      inkNormal = mat3(modelMatrix) * normal;
    `);
    shader.fragmentShader = varyings + shader.fragmentShader.replace('#include <opaque_fragment>', `
      float grain = fract(sin(dot(floor(inkPosition*220.),vec3(17.13,91.17,43.71)))*43758.5453);
      float fade = 1.-smoothstep(.35,1.1,length(fwidth(inkPosition*220.)));
      float level = clamp((dot(normalize(inkNormal),normalize(vec3(-.55,.8,.65)))+.45)/1.4,0.,1.);
      outgoingLight *= (.94+.06*floor(level*2.)/2.)*(1.+(grain-.5)*.075*fade);
      #include <opaque_fragment>
    `);
  };
}

// The braid has a vertex palette for the locks, ties and ribbons. Only the
// scalp uses the part map. Both use the same unlit pigment shader.
export function braidMaterial(){
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  costumeInk(material);
  return material;
}

const inkedHair=new WeakSet();
export function matchBraidHair(model,color){
  const hair=model.getObjectByName('HairCap');
  for(const mat of [].concat(hair?.material||[])){
    if(!mat.isMeshBasicMaterial)continue;
    mat.color.set(color);
    if(!inkedHair.has(mat)){
      costumeInk(mat);
      mat.needsUpdate=true;
      inkedHair.add(mat);
    }
  }
}
