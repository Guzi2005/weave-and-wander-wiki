// Generate the two gallery covers from the live models. Start the Wiki locally first.
// node tools/render-nmp-coats.mjs http://127.0.0.1:4476
import {createRequire} from 'node:module';
import sharp from 'sharp';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE||'playwright-core');
const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const page=await b.newPage();
 page.on('pageerror',e=>console.error(e));
 await page.route('**/render-coats',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Garments</title>'}));
 await page.goto(new URL('/render-coats',process.argv[2]).href);
 for(const id of ['atayal-coat','seediq-shirt']){
  const proof=process.env.PROOF_DIR;
  const frames=await page.evaluate(async ({id,proof})=>{
   const T=await import('/vendor/three/build/three.module.js');
   const {buildNmp}=await import('/library/nmp-model.js');
   const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
   const scene=new T.Scene(),key=new T.DirectionalLight(0xfff7ed,2.25);
   key.position.set(-2,3,4);
   scene.add(key,new T.HemisphereLight(0xffffff,0xe4e0da,1.86));
   const output=[];
   for(const [flat,inside,view] of [[false,false,0],[true,false,0],[true,false,180],[true,true,0],[false,false,-40],[false,false,180],[false,true,0],[false,false,90]]){
     const m=buildNmp(id,{flat,inside});
     if(!await m.ready)throw Error('Missing cloth');
     m.rotation.y=view*Math.PI/180;
     scene.add(m);
     const box=new T.Box3().setFromObject(m,true),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
     const w=maxDim(size.x),h=maxDim(size.y);
     function maxDim(v){return v*1.06}
     const cam=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.01,10);
     cam.position.copy(center);cam.position.z+=3;
     renderer.setSize(Math.round(1600*w/Math.max(w,h)),Math.round(1600*h/Math.max(w,h)));
     renderer.render(scene,cam);
     output.push(renderer.domElement.toDataURL('image/png').split(',')[1]);
     scene.remove(m);
     m.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});
     if(!proof)break;
   }
   renderer.dispose();renderer.forceContextLoss();return output;
  },{id,proof:!!proof});
  for(const [i,bytes] of frames.entries()){
    const image=sharp(Buffer.from(bytes,'base64'));
    if(!i)await image.clone().resize(768,768,{fit:'contain',background:'#0000'}).webp({quality:95}).toFile('public/assets/node-styles/'+id+'.webp');
    if(proof)await image.clone().resize(850,780,{fit:'inside'}).flatten({background:'#f5f3ec'}).png().toFile(proof+'/'+id+i+'.png');
  }
  console.log(id);
 }
}finally{await b.close()}
