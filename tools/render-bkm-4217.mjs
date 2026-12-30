// Run from the Wiki root. PLAYWRIGHT_CORE may point to a local browser harness.
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE||'playwright-core');
const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const page=await b.newPage();
 page.on('pageerror',console.error);
 await page.route('http://localhost/**',async route=>{
   const url=new URL(route.request().url()),path=url.pathname;
   if(path==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Inspection renders</title>'});
   if(!/^\/(vendor\/three\/.*\.js|assets\/models\/bkm_\w+\.glb)$/.test(path))return route.abort();
   await route.fulfill({contentType:path.endsWith('.js')?'text/javascript':'model/gltf-binary',body:await readFile('public'+path)});
 });
 await page.goto('http://localhost/');
 const frames=await page.evaluate(async()=>{
   const T=await import('/vendor/three/build/three.module.js');
   const {GLTFLoader}=await import('/vendor/three/addons/loaders/GLTFLoader.js');
   const model=(await new GLTFLoader().loadAsync('/assets/models/bkm_gek_4217.glb')).scene;
   const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
   renderer.setSize(1720,1636);
   const scale=.0002836925095;
   const scene=new T.Scene(),camera=new T.OrthographicCamera(-430*scale,430*scale,409*scale,-409*scale,.01,10);
   const key=new T.DirectionalLight(0xfff5e7,2.25),rim=new T.DirectionalLight(0xe2eeff,1.6);
   key.position.set(-4,5,4);rim.position.set(3,2,-3);
   scene.add(key,rim,new T.HemisphereLight(0xffffff,0xeaded1,1.35),model);
   const a=[];
   for(const [pitch,turn] of [[26,0],[-40,138],[9,90],[56,0]]){
     camera.zoom=pitch===26?1:.80;
     camera.updateProjectionMatrix();
     const t=pitch*Math.PI/180;
     model.rotation.y=turn*Math.PI/180;
     const centre=pitch===26?181*scale/Math.cos(t):.073;
     camera.position.set(0,centre+3*Math.sin(t),3*Math.cos(t));
     camera.lookAt(0,centre,0);
     renderer.render(scene,camera);
     a.push(renderer.domElement.toDataURL('image/png').split(',')[1]);
   }
   renderer.dispose();return a;
 });
 for(const [i,data] of frames.entries()){
   const img=sharp(Buffer.from(data,'base64'));
   if(!i)await img.clone().resize(1200).webp({quality:96}).toFile('public/assets/research/4dculture/bkm-4217-model.webp');
   if(process.env.PROOF_DIR)await img.flatten({background:'#fbf9ef'}).resize(i===0?860:432).png().toFile(process.env.PROOF_DIR+'/view'+i+'.png');
 }
}finally{await b.close()}
