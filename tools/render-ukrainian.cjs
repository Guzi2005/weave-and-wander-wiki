// Run with a local Wiki server and playwright-core on NODE_PATH.
const {chromium}=require('playwright-core');
const fs=require('node:fs');
(async()=>{
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||"msedge",args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
const page=await browser.newPage();
await page.route('**/ukr-preview',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}));
await page.goto(new URL('/ukr-preview',process.env.WIKI_URL||'http://127.0.0.1:4318').href);
const images=await page.evaluate(async()=>{
const T=await import('/vendor/three/build/three.module.js');
const {GLTFLoader}=await import('/vendor/three/addons/loaders/GLTFLoader.js');
const {applyAvatarFlat}=await import('/library/avatar-flat.js');
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
const images={};
for(const id of ['ensemble','overskirt_001','apron_001','undershirt_001','sash_001','beads_001']){
const dressed=id==='overskirt_001'||id==='undershirt_001';
const gltf=await new GLTFLoader().loadAsync('/assets/models/ukrainian_'+(dressed?'ensemble':id)+'.glb');
const model=gltf.scene;
applyAvatarFlat(model);
const scene=new T.Scene();
scene.add(model);
model.updateMatrixWorld(true);
function capture(name,angle,focus,visible,pad=1.1,ratio=.8){
const box=new T.Box3();
model.traverse(n=>{if(!n.isMesh)return;n.visible=!visible||visible.test(n.name);
if(dressed&&(/^PreviewThigh/.test(n.name)||/^Ukr/.test(n.name)&&!/^Ukr(Shirt|NeckBow|Cuffs)$/.test(n.name)&&!(id==='overskirt_001'&&n.name==='UkrOverskirtWoven')))n.visible=false;
if(n.visible&&(!focus||focus.test(n.name)))box.expandByObject(n,true)});
const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
const h=Math.max(size.y,size.x/ratio)*pad/2,w=h*ratio;
const camera=new T.OrthographicCamera(-w,w,h,-h,.01,30);
camera.position.copy(center).add(new T.Vector3(5*Math.sin(angle),.36,5*Math.cos(angle)));
camera.lookAt(center);
const motif=name.startsWith('motifs/'),thumb=name.startsWith('ukrainian-');
renderer.setSize(thumb?256:motif?704:800,thumb?256:motif?600:1000);
renderer.render(scene,camera);
images[name]=renderer.domElement.toDataURL(motif||thumb?'image/webp':'image/png',.96).split(',')[1];
}
capture('ukrainian_'+id+'-cover.png',id==='ensemble'?.09:.15);
if(id==='undershirt_001'){
  capture('ukrainian-pair.webp',0,null,/^Ukr(Shirt|Cuffs|NeckBow)$/,1.06,1);
  capture('ukrainian-shirt.webp',0,null,/^Ukr(Shirt|Cuffs)$/,1.06,1);
  capture('ukrainian-ribbon.webp',0,null,/^UkrNeckBow$/,1.06,1);
}
if(id==='ensemble'){
capture('motifs/tassel-sash-worn.webp',.1,/^Ukr(Sash|Tassel)/,null,1.32,704/600);
capture('motifs/stripe-overskirt-worn.webp',2.56,/UkrOverskirt/,null,1.13,704/600);
scene.background=new T.Color('#f7f4e9');
capture('motifs/tassel-sash-drawing.webp',0,null,/^Ukr(Sash|Tassel)/,1.24,704/600);
}
}
const {drawMotifPreview}=await import('/motif-preview.js');
const canvas=document.createElement('canvas');
const e=(await (await fetch('/assets/motifs/manifest.json')).json()).entries.find(item=>item.id==='stripe-overskirt');
drawMotifPreview(canvas,e.id,e.parameters);
images['motifs/stripe-overskirt-drawing.webp']=canvas.toDataURL('image/webp',.96).split(',')[1];
images['motifs/stripe-overskirt.png']=canvas.toDataURL().split(',')[1];
renderer.dispose();return images;
});
for(const [id,b64] of Object.entries(images))if(!process.argv.includes('--shirt')||/^ukrainian[-_](pair|shirt|ribbon|ensemble|undershirt|overskirt)/.test(id))fs.writeFileSync('public/assets/'+id,Buffer.from(b64,'base64'));
}finally{await browser.close();}
})();
