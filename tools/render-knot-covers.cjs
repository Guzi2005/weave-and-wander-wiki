// Start the Wiki dev server first. Only local generated meshes are rendered.
const {chromium}=require('playwright-core');
const fs=require('node:fs');
const sharp=require('sharp');
const dir='public/assets/node-styles/';
const json=(file,data)=>fs.writeFileSync(dir+file,JSON.stringify(data,null,2)+'\n');
(async()=>{
 const {ornaments}=await import('../public/library/knot-patterns.js');
 const {defaults}=await import('../public/library/knot-model.js');
 const manifest={entries:[]};
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await browser.newPage();
 await p.route('**/render-knots',route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}));
 await p.goto((process.env.WIKI_URL||'http://127.0.0.1:4318')+'/render-knots');
 await p.evaluate(async()=>{
   const T=await import('/vendor/three/build/three.module.js');
   const {buildOrnament}=await import('/library/knot-model.js');
   const {knotScene}=await import('/library/knot-page.js');
   const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
   renderer.setSize(640,640);
   const scene=knotScene(T),camera=new T.OrthographicCamera(-1.1,1.1,1.1,-1.1,.01,20);
   camera.position.z=5;
   window.draw=pattern=>{
     const model=buildOrnament(pattern==='symbol'?{conway:3,color:'#a32227',diameter:.075}:{pattern});
     scene.add(model);renderer.render(scene,camera);
     scene.remove(model);model.children.forEach(m=>m.geometry.dispose());model.children[0].material.dispose();
     return renderer.domElement.toDataURL().split(',')[1];
   };
 });
 for(const motif of ornaments){
   const id='knot-'+motif.id;
   const png=await p.evaluate(id=>draw(id),motif.id);
   await sharp(Buffer.from(png,'base64')).webp({quality:94}).toFile(dir+id+'.webp');
   const parameters={...defaults,pattern:motif.id,color:motif.color};
   json(id+'.json',{parameters,motif,scaleMetres:.1});
   manifest.entries.push({id,group:'knots',label:'装饰结 · '+motif.label,image:'/assets/node-styles/'+id+'.webp',recipe:'/assets/node-styles/'+id+'.json',parameters,evidence_status:'装饰图样推定重建'});
 }
 const symbol=await p.evaluate(()=>draw('symbol'));
 await sharp(Buffer.from(symbol,'base64')).resize(320).webp({quality:94}).toFile(dir+'knotting.webp');
 const parts=await Promise.all(['10sep03b','11sep03c','29aug03c','8sep03d','15sep03e'].map(async(id,i)=>({
  input:await sharp(dir+'knot-'+id+'.webp').resize(280).png().toBuffer(),left:10+i*280,top:36
 })));
 await sharp({create:{width:1420,height:352,channels:4,background:'#00000000'}}).composite(parts).webp({quality:94}).toFile(dir+'knots-family.webp');
 // Retain formatting and any unrelated concurrent additions.
 const file=dir+'manifest.json';
 const existing=fs.readFileSync(file,'utf8').replaceAll('\r\n','\n');
 const others=JSON.parse(existing).entries.filter(e=>e.group!=='knots');
 const prefix=existing.split(',\n    {\n      "id": "knot-')[0].split('\n  ],\n  "schema"')[0];
 const next=prefix+',\n'+JSON.stringify(manifest.entries,null,2).slice(2,-2).split('\n').map(line=>'  '+line).join('\n')+existing.slice(existing.lastIndexOf('\n  ],\n  "schema"'));
 require('node:assert/strict').deepEqual(JSON.parse(next).entries,[...others,...manifest.entries]);
 fs.writeFileSync(file,next);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
