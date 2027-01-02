// Render the same GLB from 24 angles for browsers without WebGL 2.
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE||'playwright-core');
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
  const page=await browser.newPage();
  await page.route('http://localhost/**',async route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html>'});
    if(!/^\/(library\/sam-amber\.js|vendor\/three\/.*\.js|assets\/models\/\w+\.glb)$/.test(path))return route.abort();
    await route.fulfill({contentType:path.endsWith('.js')?'text/javascript':'model/gltf-binary',body:await readFile('public'+path)});
  });
  await page.goto('http://localhost/');
  for(const id of ['sam_eo_23_set','sam_eo_23_necklace','lem_ad_7241_set','lem_ad_7241_4']){
    const frames=await page.evaluate(async id=>{
      const T=await import('/vendor/three/build/three.module.js');
      const {GLTFLoader}=await import('/vendor/three/addons/loaders/GLTFLoader.js');
      const {scene:model}=await new GLTFLoader().loadAsync('/assets/models/'+id+'.glb');
      if(id==='sam_eo_23_set')model.traverse(o=>{if(o.name.startsWith('Shirt_'))o.visible=false;});
      if(id.startsWith('sam_eo_23_'))(await import('/library/sam-amber.js')).lightSamAmber(model);
      const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
      renderer.setSize(560,720);
      const scene=new T.Scene(),box=new T.Box3().setFromObject(model);
      const size=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3());
      const h=1.06*Math.max(size.y,size.x*720/560),w=h*560/720;
      const camera=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.01,10);
      camera.position.set(0,c.y,3);
      const key=new T.DirectionalLight(0xfff5e7,2.25),rim=new T.DirectionalLight(0xe2eeff,1.6);
      key.position.set(-4,5,4);rim.position.set(3,2,-3);
      scene.add(model,key,rim,new T.HemisphereLight(0xffffff,0xeaded1,1.35));
      const frames=[];
      for(let i=0;i<24;i++){
        model.rotation.y=Math.PI*i/12;
        renderer.render(scene,camera);
        frames.push(renderer.domElement.toDataURL('image/png').split(',')[1]);
      }
      renderer.dispose();renderer.forceContextLoss();
      return frames;
    },id);
    await sharp({create:{width:560*6,height:720*4,channels:4,background:'#00000000'}})
      .composite(frames.map((data,i)=>({input:Buffer.from(data,'base64'),left:i%6*560,top:Math.floor(i/6)*720})))
      .webp({quality:88}).toFile('public/assets/research/limis/'+id.replaceAll('_','-')+'-turn.webp');
    console.log(id);
  }
}finally{await browser.close()}
