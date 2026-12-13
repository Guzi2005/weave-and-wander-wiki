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
     const {buildPastlad,buildEstonianSkirt,buildEstonianBlouse,buildKirivoo,buildShift,buildKiutkuub,leathers,fabrics}=await import('/library/estonian-model.js');
     const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
     renderer.setSize(800,800);
     function render(model,shoe,r=shoe?.355:.70,h=shoe?.145:1){
       const scene=new T.Scene(),light=new T.DirectionalLight(0xfff6e6,2);
       light.position.set(-3,5,3);
       scene.add(model,new T.HemisphereLight(0xffffff,0xcac1b5,1.75),light);
       const cam=new T.OrthographicCamera(-r,r,r,-r,.01,10);
       const center=new T.Vector3(0,h,shoe?.10:0);
       cam.position.copy(center).add(new T.Vector3(shoe?1.7:.48,shoe?1.3:.44,3));cam.lookAt(center);
       renderer.render(scene,cam);
       const c=document.createElement('canvas');c.width=c.height=800;
       c.getContext('2d').drawImage(renderer.domElement,0,0);return c;
     }
     const shoes=leathers.map(([color])=>render(buildPastlad({color}),true));
     const skirt=render(buildEstonianSkirt({fabric:fabrics[1]}),false,.72,.93);
     const family=document.createElement('canvas');family.width=1420;family.height=352;
     shoes.forEach((img,i)=>family.getContext('2d').drawImage(img,84+i*450,-10,365,365));
     const kaised=render(buildEstonianBlouse(),false,.5,1.57);
     const alussark=render(buildShift(),false,.77,1.22);
     const kirivoo=render(buildKirivoo(),false,.32,1.54);
     const kiutkuub=render(buildKiutkuub(),false);
     async function banner(items){
       const c=document.createElement('canvas');c.width=1420;c.height=352;
       const step=c.width/items.length,w=Math.min(step,350);
       for(const [i,item] of items.entries()){
         let img=item;
         if(typeof item==='string'){
           img=new Image();img.src='/assets/node-styles/'+item+'.webp';await img.decode();
         }
         const ratio=w/Math.max(img.width,img.height),x=step*(i+.5)-ratio*img.width/2,y=(352-ratio*img.height)/2;
         c.getContext('2d').drawImage(img,x,y,img.width*ratio,img.height*ratio);
       }
       return c;
     }
     const garments=await banner(['qipao','aoqun','chaobu',kaised,alussark]);
     const accessories=await banner(['ainu-necklace','ainu-bracelet',kirivoo]);
     return Object.fromEntries(Object.entries({kaised,alussark,kirivoo,kiutkuub,'garment-patterns-family':garments,'ethnic-accessories-family':accessories,pastlad:shoes[0],'footwear-family':family,'estonian-skirt':skirt}).map(([k,c])=>[k,c.toDataURL('image/webp',.96).split(',')[1]]));
   });
   for(const [k,data] of Object.entries(output))fs.writeFileSync('public/assets/node-styles/'+k+'.webp',Buffer.from(data,'base64'));
 }finally{await browser.close()}
})();
