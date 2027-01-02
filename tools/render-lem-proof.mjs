// Run from the Wiki root. PLAYWRIGHT_CORE may point to a local browser harness.
import {createRequire} from 'node:module';
import {mkdir,readFile} from 'node:fs/promises';
import sharp from 'sharp';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE||'playwright-core');
const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const page=await b.newPage();
 page.on('pageerror',console.error);
 await page.route('http://localhost/**',async route=>{
   const url=new URL(route.request().url()),path=url.pathname;
   if(path==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Inspection renders</title>'});
   if(!/^\/(vendor\/three\/.*\.js|assets\/models\/(?:lem|eiv)_\w+\.glb)$/.test(path))return route.abort();
   await route.fulfill({contentType:path.endsWith('.js')?'text/javascript':'model/gltf-binary',body:await readFile('public'+path)});
 });
 await page.goto('http://localhost/');
 const jobs={lem_ad_1062:[1.1,1.02,.475],lem_pad_1079_1:[.635,1,.47],lem_pad_1079_2:[.54,.72,.335],lem_pad_1079_set:[.635,1,.47]};
 if(process.argv[2]==='eiv'){
   jobs.eiv_15332_set=[.82,1.10,.51];
   jobs.eiv_15332_vest=[.415,.43,.835];
   jobs.eiv_15332_skirt=[.82,.706,.325];
 }
 jobs.lem_ad_1045=[.88,.876,.4];
 jobs.lem_ad_7241_set=[1.08,1.38,.65];
 jobs.lem_ad_7241_4=[.9,.725,.213];
 jobs.lem_ad_631=[.705,.41,0];
 jobs.lem_ad_7241_1=[.65,.83,.385];
 jobs.lem_ad_7241_1_flat=[.83,.88,.385];
 jobs.lem_ad_7241_2=[.54,.56,.26];
 jobs.lem_ad_7241_2_flat=[.54,.56,.26];
 jobs.lem_ad_7241_3=[.78,.94,.4375];
 for(const [name,size] of Object.entries(jobs)){
   if(process.argv[2]&&!name.includes(process.argv[2]))continue;
   const folder='public/assets/research/'+(name.startsWith('eiv')?'polissia/':'limis/')+name.replaceAll('_','-');
   const proofPath=name.startsWith('eiv_')?'.local-snapshots/polissia/'+name.replaceAll('_','-'):folder;
   if(name.startsWith('eiv_'))await mkdir('.local-snapshots/polissia',{recursive:true});
   const raw=await page.evaluate(async ({name,size:[w,h,y]})=>{
     const T=await import('/vendor/three/build/three.module.js');
     const {GLTFLoader}=await import('/vendor/three/addons/loaders/GLTFLoader.js');
     const gltf=await new GLTFLoader().loadAsync('/assets/models/'+name+'.glb');
     const model=gltf.scene;
     const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
     const height=name==='lem_ad_631'?1050:name==='lem_ad_1062'?3620:2800;
     renderer.setSize(Math.round(height*w/h),height);
     const scene=new T.Scene(),camera=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.01,10);
     const key=new T.DirectionalLight(0xfff5e7,2.25),rim=new T.DirectionalLight(0xe2eeff,1.6);
     key.position.set(-4,5,4);rim.position.set(3,2,-3);
     scene.add(key,rim,new T.HemisphereLight(0xffffff,0xeaded1,1.35),model);
     camera.position.set(0,y,3);
     const frames=[];
     if(name==='lem_ad_631'){
       const [x,y,end]=gltf.asset.extras.proof;
       const fill=new T.AmbientLight(0xffffff,.66);
       scene.add(fill);
       renderer.render(scene,camera);
       frames.push(renderer.domElement.toDataURL('image/png').split(',')[1]);
       renderer.setSize(1400,1000);
       const macro=new T.OrthographicCamera(-.07,.07,.05,-.05,.01,10);
       for(const [angle,cx,cy] of [[0,x,y],[Math.PI,-x,y],[0,end,-.1275]]){
         model.rotation.y=angle;
         macro.position.set(cx,cy,3);
         renderer.render(scene,macro);
         frames.push(renderer.domElement.toDataURL('image/png').split(',')[1]);
       }
     }else for(const sign of [0,1]){
       model.rotation.y=sign*Math.PI;
       renderer.render(scene,camera);
       frames.push(renderer.domElement.toDataURL('image/png').split(',')[1]);
     }
     if(name==='lem_ad_1045'){
       renderer.setSize(1450,1040);
       const macro=new T.OrthographicCamera(-.090625,.090625,.065,-.065,.01,10);
       model.rotation.y=0;
       macro.position.set(0,.4,3);
       renderer.render(scene,macro);
       frames.push(renderer.domElement.toDataURL('image/png').split(',')[1]);
     }
     if(name==='lem_ad_7241_3'){
       renderer.setSize(1000,1300);
       const macro=new T.OrthographicCamera(-.05,.05,.065,-.065,.01,10);
       macro.position.set(0,.192,3);
       for(const angle of [0,gltf.asset.extras.indigoYaw]){
         model.rotation.y=angle;
         renderer.render(scene,macro);
         frames.push(renderer.domElement.toDataURL('image/png').split(',')[1]);
       }
     }
     if(name==='lem_pad_1079_1'){
       model.rotation.y=0;
       renderer.setSize(1200,840);
       const macro=new T.OrthographicCamera(-.08,.08,.056,-.056,.01,10);
       macro.position.set(-.016,.47,3);
       renderer.render(scene,macro);
       frames.push(renderer.domElement.toDataURL('image/png').split(',')[1]);
     }
     renderer.dispose();renderer.forceContextLoss();
     return frames;
   },{name,size});
   for(const [i,data] of raw.entries()){
     const image=sharp(Buffer.from(data,'base64'));
     if(!i&&!name.endsWith('_flat'))await image.clone().resize({height:880}).webp({quality:94}).toFile(folder+'-model.webp');
     if((name!=='lem_ad_631'||i)&&!name.endsWith('set')&&name!=='lem_ad_7241_2'&&name!=='lem_ad_7241_1'&&!(name==='lem_ad_7241_1_flat'&&i))await image.clone().webp({quality:96,effort:5}).toFile(proofPath.replace(/-flat$/,'')+'-proof-'+(name==='lem_ad_631'?i:i+1)+'.webp');
     if(process.env.PROOF_DIR)await image.clone().resize({width:520,height:655,fit:'inside'}).flatten({background:'#faf9f5'}).png().toFile(process.env.PROOF_DIR+'/'+name+i+'.png');
   }
   console.log(name);
 }
}finally{await b.close()}
