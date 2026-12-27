import * as T from '../../vendor/three/build/three.module.js';
export const fibers={silk:'真丝',cotton:'棉线',satin:'缎布',velvet:'绒线'};
export const styles={round:'素圆',twist:'三股捻',braid:'交编',wrapped:'斜包芯'};
// TubeGeometry U runs along the cord, V around its circumference.
// Cache only pixels. Each cord keeps its own repeat and disposable GPU textures.
const tiles=new Map();
const n=256,tau=Math.PI*2;
function tile(style){
  if(tiles.has(style))return tiles.get(style);
  const h=new Float32Array(n*n),normal=new Uint8Array(n*n*4),shade=new Uint8Array(n*n);
  const pitch={round:3,twist:3.6,braid:1.45,wrapped:2.55}[style];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n,i=y*n+x;
    let a=u+3*v,depth=0;
    if(style==='braid'){
      // Offset adjacent diagonal crossings by half a repeat. Alternate
      // which bundle continues across the junction, including the UV seam.
      const l=u+4*v,r=u-4*v;
      const top=Math.cos(tau*l)*Math.cos(tau*r);
      const crownL=Math.sqrt(.04+Math.cos(tau*l)**2)+.32*top;
      const crownR=Math.sqrt(.04+Math.cos(tau*r)**2)-.32*top;
      // Round the crossover so the normal does not jump at yarn edges.
      const gap=crownL-crownR;
      depth=1.34-(crownL+crownR+Math.sqrt(gap*gap+.018))*.5;
      a=gap>0?l:r;
    }else if(style==='twist'){
      depth=1-Math.sqrt(.5+.5*Math.cos(tau*a));
    }else if(style==='wrapped'){
      a=u+v;
      depth=(.5+.5*Math.cos(tau*a))**12*.63;
    }else a=v+.015*Math.sin(tau*(u-2*v));
    const f=style==='braid'?6:style==='round'?30:12;
    const filament=Math.cos(tau*(a*f+.09*Math.sin(tau*(u-5*v))))+
      .5*Math.sin(tau*(a*(f+3)+u));
    h[i]=-(style==='braid'?.036:.09)*depth+.0021*filament;
    shade[i]=Math.round(248-(style==='braid'?54:96)*depth**2+4*filament);
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x;
    const dx=(h[y*n+(x+n-1)%n]-h[y*n+(x+1)%n])*n/(2*pitch);
    const dy=(h[((y+n-1)%n)*n+x]-h[((y+1)%n)*n+x])*n/(2*tau);
    const scale=127/Math.hypot(dx,dy,1);
    normal[4*i]=Math.round(128+dx*scale);
    normal[4*i+1]=Math.round(128+dy*scale);
    normal[4*i+2]=Math.round(128+scale);
    normal[4*i+3]=255;
  }
  const data={normal,shade,pitch};tiles.set(style,data);return data;
}
export function cordMaterial(color,settings,length,radius){
  const fiber=settings.material||'silk',style=settings.style||'round';
  const [rough,sheen,specular]={
    silk:[.42,.36,.62],cotton:[.85,.18,.21],satin:[.32,.48,.78],velvet:[.93,.98,.12]
  }[fiber];
  const {normal,shade,pitch}=tile(style);
  const layers=[];
  function texture(data,format){
    const tex=new T.DataTexture(data,n,n,format);
    tex.wrapT=tex.wrapS=T.RepeatWrapping;
    tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
    tex.anisotropy=4;tex.needsUpdate=true;layers.push(tex);return tex;
  }
  const mat=new T.MeshPhysicalMaterial({color,normalMap:texture(normal,T.RGBAFormat),
    aoMap:texture(shade,T.RedFormat),sheen,sheenRoughness:fiber==='velvet'?.72:.5});
  mat.userData.tune=({density=50,relief=55,lustre=45},tint)=>{
    const repeat=Math.max(1,Math.round(length/(radius*pitch)*2**((density-50)/50)));
    for(const tex of layers)tex.repeat.set(repeat,1);
    mat.color.set(tint);
    mat.sheenColor.copy(mat.color).lerp(new T.Color(0xffede3),fiber==='velvet'?.23:.1);
    mat.normalScale.setScalar(relief/55);
    mat.aoMapIntensity=relief/45;
    mat.roughness=T.MathUtils.clamp(rough+(45-lustre)*.004,.23,1);
    mat.specularIntensity=specular*(.15+.013*lustre);
    mat.sheen=sheen*(.32+.0068*lustre);
  };
  mat.userData.tune(settings,color);
  mat.addEventListener('dispose',()=>layers.forEach(tex=>tex.dispose()));
  return mat;
}
