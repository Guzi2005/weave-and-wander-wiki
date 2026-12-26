import * as T from '../../vendor/three/build/three.module.js';
export const fibers={silk:'真丝',cotton:'棉线',satin:'缎布',velvet:'绒线'};
export const styles={round:'素圆',twist:'三股捻',braid:'交编',wrapped:'斜包芯'};
export function cordMaterial(color,settings,length,radius){
  const fiber=settings.material||'silk',style=settings.style||'round';
  const smooth=fiber==='silk'||fiber==='satin';
  const mat=new T.MeshPhysicalMaterial({color,roughness:smooth?.36:.86,
    sheen:fiber==='velvet'?1:smooth?.5:.08,sheenColor:new T.Color(color).lerp(new T.Color(0xffffff),.32),sheenRoughness:.65});
  if(style==='round')return mat;
  // Periodic strand relief in tube coordinates, independent of camera scale.
  const n=128,height=new Uint8Array(n*n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n*Math.PI*2,v=y/n*Math.PI*2;
    const a=Math.cos(u+v*3),b=Math.cos(u-v*3);
    const h=style==='twist'?a:style==='wrapped'?Math.cos(u+v)**12:Math.max(a,b);
    height[y*n+x]=Math.round(127+126*h);
  }
  const tex=new T.DataTexture(height,n,n,T.RedFormat);
  tex.wrapT=tex.wrapS=T.RepeatWrapping;
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.repeat.set(Math.max(1,Math.round(length/(radius*(style==='braid'?1.9:4)))),1);
  tex.needsUpdate=true;mat.bumpMap=tex;mat.bumpScale=radius*(style==='wrapped'?.035:.12);
  mat.addEventListener('dispose',()=>tex.dispose());
  return mat;
}
