// Start the local Wiki and put playwright-core on NODE_PATH.
const {chromium}=require('playwright-core');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try{
   const page=await browser.newPage();
   await page.route('**/est-capture',r=>r.fulfill({contentType:'text/html',body:'<main></main>'}));
   await page.goto((process.env.WIKI_URL||'http://127.0.0.1:4318')+'/est-capture');
   const output=await page.evaluate(async()=>{
     const T=await import('/vendor/three/build/three.module.js');
     const {buildPastlad,buildEstonianSkirt,leathers,fabrics}=await import('/library/estonian-model.js');
     const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
     renderer.setSize(800,800);
     function render(model,shoe){
       const scene=new T.Scene(),light=new T.DirectionalLight(0xfff6e6,2);
       light.position.set(-3,5,3);
       scene.add(model,new T.HemisphereLight(0xffffff,0xcac1b5,1.75),light);
       const r=shoe?.355:.70,cam=new T.OrthographicCamera(-r,r,r,-r,.01,10);
       const center=new T.Vector3(0,shoe?.145:1,shoe?.10:0);
       cam.position.copy(center).add(new T.Vector3(shoe?1.7:.48,shoe?1.3:.44,3));cam.lookAt(center);
       renderer.render(scene,cam);
       const c=document.createElement('canvas');c.width=c.height=800;
       c.getContext('2d').drawImage(renderer.domElement,0,0);return c;
     }
     const shoes=leathers.map(([color])=>render(buildPastlad({color}),true));
     const skirt=render(buildEstonianSkirt({fabric:fabrics[1]}),false);
     const family=document.createElement('canvas');family.width=1420;family.height=352;
     shoes.forEach((img,i)=>family.getContext('2d').drawImage(img,84+i*450,-10,365,365));
     return Object.fromEntries(Object.entries({pastlad:shoes[0],'footwear-family':family,'estonian-skirt':skirt}).map(([k,c])=>[k,c.toDataURL('image/webp',.96).split(',')[1]]));
   });
   for(const [k,data] of Object.entries(output))fs.writeFileSync('public/assets/node-styles/'+k+'.webp',Buffer.from(data,'base64'));
 }finally{await browser.close()}
})();
