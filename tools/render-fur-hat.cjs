// Start the Wiki locally first. Run with playwright-core on NODE_PATH.
const {chromium}=require('playwright-core');
const fs=require('node:fs/promises');
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
 try{
   const p=await browser.newPage();
   await p.route('**/hat-render',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}));
   await p.goto((process.env.WIKI_URL||'http://127.0.0.1:4527')+'/hat-render');
   const images=await p.evaluate(async()=>{
     const T=await import('/vendor/three/build/three.module.js');
     const {GLTFLoader}=await import('/vendor/three/addons/loaders/GLTFLoader.js');
     const {nodeVisibility}=await import('/viewer.js');
     const {wornFurHat}=await import('/library/fur-hat-model.js');
     const model=(await new GLTFLoader().register(nodeVisibility).loadAsync('/experience/profile-granddaughter.glb')).scene;
     model.traverse(m=>{if(/LowBun\d*|_MeshInstance3D_8/.test(m.name))m.visible=false});
     model.getObjectByName('Head').add(wornFurHat({},false));
     const scene=new T.Scene(),camera=new T.OrthographicCamera(-.74,.74,.74,-.74,.01,10);
     const key=new T.DirectionalLight(0xfff5ee,2.35);
     key.position.set(-4,5,3);
     scene.add(model,key,new T.HemisphereLight(0xfffcf5,0xb3ada7,1.6));
     model.rotation.y=-.46;
     camera.position.set(0,3.65,5);camera.lookAt(0,2.52,0);
     const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
     renderer.setSize(768,768);renderer.render(scene,camera);
     const c=document.createElement('canvas');c.width=1420;c.height=352;
     const {entries}=await (await fetch('/assets/node-styles/manifest.json')).json();
     const hats=entries.filter(e=>e.group==='hats'),w=c.width/hats.length;
     for(const [i,entry] of hats.entries()){
       let img=renderer.domElement;
       if(entry.id!=='fur-hat'){img=new Image();img.src=entry.image;await img.decode()}
       const scale=w/Math.max(img.width,img.height);
       c.getContext('2d').drawImage(img,(i+.5)*w-img.width*scale/2,(352-img.height*scale)/2,img.width*scale,img.height*scale);
     }
     const encode=x=>x.toDataURL('image/webp',.96).split(',')[1];
     const card=encode(renderer.domElement);
     scene.remove(model);
     const hat=(await new GLTFLoader().loadAsync('/assets/models/fur_hat_nicolae.glb')).scene;
     scene.add(hat);
     const ortho=new T.OrthographicCamera(-.15,.15,.15,-.15,.01,4);
     ortho.position.set(.018,.095,2);ortho.lookAt(.018,.066,0);
     renderer.setSize(1024,1024);renderer.render(scene,ortho);
     return [card,encode(c),encode(renderer.domElement)];
   });
   for(const [i,id] of ['fur-hat','hats-family','../research/stomff/hat'].entries())await fs.writeFile('public/assets/node-styles/'+id+'.webp',Buffer.from(images[i],'base64'));
 }finally{await browser.close()}
})();
