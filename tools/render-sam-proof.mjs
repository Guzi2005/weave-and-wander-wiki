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
   if(!/^\/(library\/sam-amber\.js|vendor\/three\/.*\.js|assets\/models\/sam_eo_23_\w+\.glb)$/.test(path))return route.abort();
   await route.fulfill({contentType:path.endsWith('.js')?'text/javascript':'model/gltf-binary',body:await readFile('public'+path)});
 });
 await page.goto('http://localhost/');
 const dir='public/assets/research/limis/';
 for(const key of ['set','vest','necklace','skirt','apron','belt']){
 const pixels=await page.evaluate(async key=>{
 const THREE=await import('/vendor/three/build/three.module.js');
 const {GLTFLoader}=await import('/vendor/three/addons/loaders/GLTFLoader.js');
 const model=(await new GLTFLoader().loadAsync('/assets/models/sam_eo_23_'+key+'.glb')).scene;
 if(key==='set')model.traverse(o=>{if(o.name.startsWith('Shirt_'))o.visible=false;});
 if(key==='necklace'||key==='set')(await import('/library/sam-amber.js')).lightSamAmber(model);
 const scene=new THREE.Scene();scene.add(model);

 const u=.00072;
 const camera=new THREE.OrthographicCamera(-393*u,388*u,2028*u,-20*u,.001,10);
 camera.position.z=3;
 const r=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 const display=key==='necklace';
 if(display)Object.assign(camera,{left:-222*u,right:232*u,top:2014*u,bottom:1570*u});
 camera.updateProjectionMatrix();
 r.setSize(...(display?[1362,1332]:[781,2048]));
 scene.add(new THREE.HemisphereLight(0xfff8ee,0xf4eee7,1.65));
 for(const [x,y,z,i] of [[-2,2,3,1.75],[2,.5,1.5,.72],[-1,1,-2,.6]]){
 const light=new THREE.DirectionalLight(0xffffff,i);light.position.set(x,y,z);scene.add(light)}
 r.render(scene,camera);const data=r.domElement.toDataURL();r.dispose();return data;
},key);
const s=sharp(Buffer.from(pixels.split(',')[1],'base64'));
if(key==='set'&&process.env.SAM_LOCAL_PROOF)await s.clone().webp({quality:96}).toFile(process.env.SAM_LOCAL_PROOF);
await s.clone().trim().resize(key==='necklace'?1200:720,key==='necklace'?1200:1100,{fit:'inside'}).webp({quality:92}).toFile(dir+'sam-eo-23-'+key+'.webp');
 }
}finally{await b.close();}
