import * as T from '../vendor/three/build/three.module.js';
import {applyAvatarFlat} from '../library/avatar-flat.js';
import {wornStrand} from '../library/workshop-look.js';
import {buildAigalaMesh} from './aigala/mesh.js';

// Render into the existing viewer context, leaving its canvas, camera and
// pixel ratio untouched. The drawing remains available until this finishes.
export function renderSticker(renderer,design){
  let item,dispose;
  if(design.schema==='ww-ethnic-pendant'){
    const built=buildAigalaMesh(design);
    item=applyAvatarFlat(built.root);
    dispose=built.dispose;
  }else{
    const long=design.mode==='necklace';
    item=wornStrand(design,false,null,long,0,{sticker:true});
    if(!long)item.rotation.set(1.22,0,0);
    dispose=()=>item.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
  }
  const scene=new T.Scene();
  scene.add(item);
  const box=new T.Box3().setFromObject(item,true);
  const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
  const span=Math.max(size.x,size.y,.001)*1.07;
  const w=Math.max(4,Math.ceil(512*(size.x/span+.06)));
  const h=Math.max(4,Math.ceil(512*(size.y/span+.06)));
  const x=w*span/1024,y=h*span/1024;
  const camera=new T.OrthographicCamera(-x,x,y,-y,.001,size.z+2);
  camera.position.set(center.x,center.y,box.max.z+1);
  const target=new T.WebGLRenderTarget(w,h,{samples:4,colorSpace:T.SRGBColorSpace});
  const previous=renderer.getRenderTarget();
  try{
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    const pixels=new Uint8Array(w*h*4);
    renderer.readRenderTargetPixels(target,0,0,w,h,pixels);
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d'),frame=ctx.createImageData(w,h);
    for(let row=0;row<h;row++){
      const start=(h-1-row)*w*4;
      frame.data.set(pixels.subarray(start,start+w*4),row*w*4);
    }
    ctx.putImageData(frame,0,0);
    return canvas.toDataURL();
  }finally{
    renderer.setRenderTarget(previous);
    target.dispose();
    dispose();
  }
}
