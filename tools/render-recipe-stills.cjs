// Render gallery stills from the same design registry and GLB as the recipe viewer.
// Run against the local Wiki server, with Playwright on NODE_PATH.
const {chromium}=require('@playwright/test');
const {writeFileSync}=require('node:fs');
const path=require('node:path');
const outfits=require('../public/assets/models/lhasa-recipe.json').outfits;
function flats({colors:c,sashLength}){
  // Front flats of the folded collar shirt, sleeveless wrap dress and tied sash.
  const shirt='M98 57 Q110 66 123 57 L155 68 201 119 184 136 143 103 148 185 Q109 192 73 185 L78 103 37 136 20 119 66 68Z';
  const dress='M247 44 259 42 Q268 73 284 90 Q297 73 309 42 L320 44 Q316 70 329 83 L318 128 Q323 192 348 257 Q284 272 222 257 Q246 184 250 128 L240 83 Q252 66 247 44Z';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 376 300"><rect width="376" height="300" fill="#f7f4e9"/><g stroke="#46504a" stroke-width="1.2" stroke-linejoin="round">
    <path d="${shirt}" fill="${c.shirt}"/><g fill="${c.cuff||c.shirt}"><path d="m20 119 8-9 18 17-9 9z"/><path d="m201 119-8-9-18 17 9 9z"/></g>
    <g fill="${c.shirt}"><path d="m94 55 17 13 12 20-9 9-27-29z"/><path d="m125 54 11 11-45 61-7 1 22-40z"/></g>
    <path d="${dress}" fill="${c.skirt}"/><g stroke="#87908a" fill="none"><path d="M311 49 253 131 Q242 208 237 257"/><path d="M250 128 Q284 134 318 128"/><path d="M226 253 Q283 268 345 253" stroke-dasharray="2 2"/></g>
    <g fill="${c.sash}"><path d="m35 218 104-9 7 12-108 12z"/><path d="m139 213 6-1 17 ${sashLength?42:29}-9 3z"/><path d="m144 211 5-2 23 21-7 6z"/></g></g></svg>`;
}
async function run(){
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage();
  await page.route('**/recipe-stills',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}));
  await page.goto(new URL('/recipe-stills',process.env.WIKI_URL||'http://127.0.0.1:4327').href);
  const save=(file,uri)=>writeFileSync(path.join(__dirname,'../public/assets',file),Buffer.from(uri.split(',')[1],'base64'));
  for(const outfit of outfits){
    const uri=await page.evaluate(async svg=>{
      const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await img.decode();
      const canvas=document.createElement('canvas');canvas.width=752;canvas.height=600;
      canvas.getContext('2d').drawImage(img,0,0,752,600);return canvas.toDataURL('image/webp',.94);
    },flats(outfit));
    save('models/'+outfit.model+'-drawing.webp',uri);
  }
  const fabric=await page.evaluate(async()=>{
    const {drawMotifPreview}=await import('/motif-preview.js');
    const {entries}=await (await fetch('/assets/motifs/manifest.json')).json();
    const canvas=document.createElement('canvas'),recipe=entries.find(row=>row.id==='stripe-overskirt');
    drawMotifPreview(canvas,recipe.id,recipe.parameters);
    return canvas.toDataURL('image/webp',.96);
  });
  save('motifs/stripe-overskirt-drawing.webp',fabric);
  const details=await page.evaluate(async()=>{
    const T=await import('/vendor/three/build/three.module.js'),{GLTFLoader}=await import('/vendor/three/addons/loaders/GLTFLoader.js');
    const model=(await new GLTFLoader().loadAsync('/assets/models/ukrainian_ensemble.glb')).scene,scene=new T.Scene();
    scene.add(model);scene.updateMatrixWorld(true);
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setSize(704,600);
    scene.add(new T.HemisphereLight(0xffffff,0xe1d7c5,2.6));
    const results={};
    for(const [id,names,angle,pad] of [['stripe-overskirt',['UkrOverskirtWoven'],2.6,1.15],['tassel-sash',['UkrTasselL','UkrTasselR','UkrTasselShortL','UkrTasselShortR','UkrSashKnot','UkrSashWrap'],.13,1.38]]){
      const box=new T.Box3();for(const name of names)box.expandByObject(model.getObjectByName(name),true);
      const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
      const h=Math.max(size.y,size.x*600/704)*pad/2,w=h*704/600;
      const cam=new T.OrthographicCamera(-w,w,h,-h,.001,100);
      cam.position.copy(center).add(new T.Vector3(Math.sin(angle),.09,Math.cos(angle)).multiplyScalar(5));cam.lookAt(center);
      renderer.render(scene,cam);results[id]=renderer.domElement.toDataURL('image/webp',.95);
    }
    // Isolate the finished belt and all four tassels for its coloured front elevation.
    const parts=['UkrSashWrap','UkrSashKnot','UkrTasselL','UkrTasselR','UkrTasselShortL','UkrTasselShortR'];
    const box=new T.Box3();for(const name of parts)box.expandByObject(model.getObjectByName(name),true);
    model.traverse(obj=>{if(!obj.isMesh)return;let owner=obj;while(owner&&!parts.includes(owner.name))owner=owner.parent;obj.visible=!!owner;});
    const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),h=Math.max(size.y,size.x*600/704)*.63,w=h*704/600;
    const front=new T.OrthographicCamera(-w,w,h,-h,.01,20);front.position.copy(center);front.position.z+=5;front.lookAt(center);
    scene.background=new T.Color('#f7f4e9');renderer.render(scene,front);
    results['tassel-sash-drawing']=renderer.domElement.toDataURL('image/webp',.95);
    renderer.dispose();return results;
  });for(const [id,uri] of Object.entries(details))save('motifs/'+id+(id.endsWith('-drawing')?'.webp':'-worn.webp'),uri);
 }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
