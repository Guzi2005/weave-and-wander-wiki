import * as T from '../vendor/three/build/three.module.js';
import {createShelf} from '../experience/shelf-store.js';
export const wovenId='woven-belt';
export const swatches=[['stripe','细条纹'],['wine','酒红素织'],['ivory','米白黑边'],['blue','蓝底黄边']];
export const escapeName=s=>s.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
export function drawings(){
 try{
  return createShelf().list().filter(r=>r.payload?.schema==='ww-ribbon').map(r=>({
   ...r,key:r.id.replace(/^shelf-/,'').replace(/-/g,'').slice(0,32)
  })).filter(r=>/^[a-z0-9]+$/i.test(r.key));
 }catch{return []}
}
export function weaveOptions(){
 return [...swatches,...drawings().map(r=>[r.key,escapeName(r.name)])];
}
export function chosenWeave(){
 if(typeof location==='undefined')return 'auto';
 const key=new URLSearchParams(location.hash.split('?')[1]).get('weave');
 return weaveOptions().some(([k])=>k===key)?key:'auto';
}
export function paintBand(mesh,p,mode,recipe){
 const index=swatches.findIndex(([key])=>key===p.uaWeave);
 const style=index>=0?index:mode===4?0:mode;
 const color=['#63222b','#661d37','#ebdcad','#284568'][style];
 const mat=mesh.material,geo=mesh.geometry;
 const uv=geo.attributes.uv;
 const colors=[],ink=new T.Color();
 for(let i=0;i<uv.count;i++){
  const u=uv.getX(i),v=1-uv.getY(i),k=Math.round(24*Math.min(u,1-u));
  const c=style===0?['#451524','#982831','#bb8762','#69152a','#46212a','#ac6046'][k%6]:
   style!==1&&(k===2||k===4)&&(Math.floor(v*240)%3||style===2)?(style===2?'#282029':'#c09947'):color;
  ink.set(c).toArray(colors,i*3);
  uv.setXY(i,v,1-u);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));mat.vertexColors=true;mat.color.set(0xffffff);
 if(!recipe)return;
 applyRibbonTexture(mesh,recipe);
}
export function applyRibbonTexture(mesh,recipe){
 const mat=mesh.material;
 let disposed=false;
 mat.addEventListener('dispose',()=>{disposed=true;mat.map?.dispose()});
 mesh.userData.loading=true;
 mesh.ready=import('../experience/ribbon/model.js').then(async({ribbonSvg,imageUri})=>{
  const img=new Image();
  img.src=imageUri(ribbonSvg(recipe).replace(/width="[^"]+mm" height="[^"]+mm"/,'width="4096" height="256" preserveAspectRatio="none"'));
  await img.decode();
  if(disposed)return;
  const texture=new T.Texture(img);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;texture.needsUpdate=true;
  mat.map?.dispose();mat.map=texture;mat.vertexColors=false;mat.needsUpdate=true;
 }).catch(()=>{mesh.userData.failed=true}).finally(()=>{mesh.userData.loading=false});
}
export function openBelt(p,recipe){
 const root=new T.Group(),width=.15*p.uaWidth;
 const mesh=new T.Mesh(new T.PlaneGeometry(width,1.32,24,240),new T.MeshStandardMaterial({side:T.DoubleSide}));
 const pos=mesh.geometry.attributes.position;
 for(let j=0;j<pos.count;j++){
  const y=pos.getY(j),x=pos.getX(j);
  pos.setXYZ(j,y,1+x+.052*Math.sin(y*6),.052*Math.cos(y*6));
 }
 mesh.geometry.computeVertexNormals();root.add(mesh);paintBand(mesh,p,0,recipe);
 return root;
}
