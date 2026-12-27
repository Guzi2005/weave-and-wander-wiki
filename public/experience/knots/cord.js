import * as T from '../../vendor/three/build/three.module.js';
export const fibers={silk:'真丝',cotton:'棉线',satin:'缎布',velvet:'绒线'};
export const styles={round:'素圆',twist:'三股捻',braid:'交编',wrapped:'斜包芯'};
// TubeGeometry U runs along the cord, V around its circumference.
// Cache only pixels. Each cord keeps its own repeat and disposable GPU textures.
const tiles=new Map();
const n=256,tau=Math.PI*2;
function tile(style,fiber){
  const key=style+':'+fiber;
  if(tiles.has(key))return tiles.get(key);
  const grain={silk:.28,satin:.16,cotton:.78,velvet:1}[fiber];
  const albedo=new Uint8Array(n*n*4);
  // Periodic, seeded fibre variation. Keep the same thread positions on redraw.
  let seed=773;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296-.5);
  const h=new Float32Array(n*n),normal=new Uint8Array(n*n*4),shade=new Uint8Array(n*n);
  const pitch={round:4,twist:4.8,braid:2.55,wrapped:2.65}[style];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n,i=y*n+x;
    let a=u+3*v,depth=0;
    if(style==='braid'){
      // Offset adjacent diagonal crossings by half a repeat. Alternate
      // which bundle continues across the junction, including the UV seam.
      const l=u+3*v,r=u-3*v;
      const top=Math.cos(Math.PI*l)*Math.cos(Math.PI*r);
      const crownL=.5+.5*Math.cos(tau*l)+.19*top;
      const crownR=.5+.5*Math.cos(tau*r)-.19*top;
      // Round the crossover so the normal does not jump at yarn edges.
      const gap=crownL-crownR;
      depth=Math.max(0,1.19-(crownL+crownR+Math.sqrt(gap*gap+.018))*.5);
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
    const fuzz=noise()*grain;
    const filamentBand=Math.cos(tau*(a*(style==='round'?12:3)+.06*Math.sin(tau*(u+v))));
    const groove=Math.min(1,depth);
    h[i]=-(style==='braid'?.16:.15)*groove+.004*filament+.005*filamentBand+.009*fuzz;
    shade[i]=Math.min(255,Math.round(250-138*groove**2+6*filament));
    const light=Math.min(255,Math.round(238-126*groove**1.25+15*filament+20*filamentBand+64*fuzz));
    albedo.fill(light,i*4,i*4+3);albedo[i*4+3]=255;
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
  const data={normal,shade,albedo,pitch};tiles.set(key,data);return data;
}
export function cordMaterial(color,settings,length,radius){
  const fiber=settings.material||'silk',style=settings.style||'round';
  const [rough,sheen,specular]={
    silk:[.36,.45,.85],cotton:[.85,.18,.21],satin:[.32,.48,.78],velvet:[.93,.98,.12]
  }[fiber];
  const {normal,shade,albedo,pitch}=tile(style,fiber);
  const layers=[];
  function texture(data,format){
    const tex=new T.DataTexture(data,n,n,format);
    tex.wrapT=tex.wrapS=T.RepeatWrapping;
    tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
    tex.anisotropy=4;tex.needsUpdate=true;layers.push(tex);return tex;
  }
  const mat=new T.MeshPhysicalMaterial({color,map:texture(albedo,T.RGBAFormat),normalMap:texture(normal,T.RGBAFormat),
    aoMap:texture(shade,T.RedFormat),sheen,sheenRoughness:fiber==='velvet'?.72:.5});
  mat.userData.tune=({density=50,relief=55,lustre=45},tint)=>{
    const repeat=Math.max(1,Math.round(length/(radius*pitch)*2**((density-50)/50)));
    for(const tex of layers)tex.repeat.set(repeat,1);
    mat.color.set(tint);
    mat.sheenColor.copy(mat.color).lerp(new T.Color(0xffede3),fiber==='velvet'?.23:.1);
    mat.normalScale.setScalar(relief/62);
    mat.anisotropy=({silk:.72,satin:.85,cotton:.2,velvet:.12})[fiber]*(.1+.009*lustre);
    mat.anisotropyRotation=style==='wrapped'?1.16:style==='twist'?.48:0;
    mat.aoMapIntensity=relief/100;
    mat.roughness=T.MathUtils.clamp(rough+(45-lustre)*.004,.23,1);
    mat.specularIntensity=specular*(.15+.013*lustre);
    mat.sheen=sheen*(.32+.0068*lustre);
  };
  mat.userData.tune(settings,color);
  mat.addEventListener('dispose',()=>layers.forEach(tex=>tex.dispose()));
  return mat;
}
