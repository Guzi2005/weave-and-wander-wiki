// Run against the local wiki. Pass --write to refresh the catalog, otherwise just check the sheet.
const {chromium}=require('playwright-core');
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
(async()=>{
  const browser=await chromium.launch({channel:process.env.WIKI_BROWSER||undefined,args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage();
    await page.route('**/braid-covers',r=>r.fulfill({contentType:'text/html',body:'<main></main>'}));
    await page.goto((process.env.WIKI_URL||'http://127.0.0.1:4318')+'/braid-covers');
    const {covers,sheet}=await page.evaluate(async()=>{
      const T=await import('/vendor/three/build/three.module.js');
      const {GLTFLoader}=await import('/vendor/three/addons/loaders/GLTFLoader.js');
      const {applyAvatarFlat,braidMaterial,matchBraidHair}=await import('/library/avatar-flat.js');
      const {buildBraidAssembly}=await import('/library/braid-assembly.js');
      const {braidFamilies,bunAccessory,dollTwinBraid}=await import('/library/braid-catalog.js');
      const data=await (await fetch('/assets/node-styles/manifest.json')).json();
      const variants=braidFamilies(data.entries.filter(e=>e.parameters?.['辫半宽 / m']!=null)).concat(bunAccessory).flatMap(f=>f.variants);
      variants.push({style:'double',id:'legacy-02-twin-braids',parameters:dollTwinBraid});
      const {scene:model}=await new GLTFLoader().loadAsync('/experience/profile-granddaughter.glb');
      model.traverse(node=>{if(/^(headwear|LowBun\d*|_MeshInstance3D_8)$/.test(node.name))node.visible=false;});
      applyAvatarFlat(model);
      const scene=new T.Scene(),head=model.getObjectByName('Head');
      scene.add(model);
      const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
      renderer.setSize(720,720);
      const canvas=(width,height)=>{
        const c=document.createElement('canvas');c.width=width;c.height=height;return c;
      };
      const picks=['double-yak','single-classic','double-front','single-back','double-ribbon','array-tied'];
      const family=canvas(picks.length*230,350),strip=family.getContext('2d');
      const sheet=canvas(6*180,Math.ceil(variants.length/6)*205),proof=sheet.getContext('2d');
      proof.fillStyle='#f5f2e9';proof.fillRect(0,0,sheet.width,sheet.height);
      const covers={},save=(key,img)=>covers[key]=img.toDataURL('image/webp',.95).split(',')[1];
      const mat=braidMaterial();
      for(const [i,{parameters:p,id,style}] of variants.entries()){
        const mesh=new T.Mesh(buildBraidAssembly(p),mat);
        head.add(mesh);matchBraidHair(model,p.发色);
        const back=p.drape==='back'||p.weave_mode==='ponytail';
        const angle=({bun:2.63,array:2.77,wreath:2.45,scalp:2.38,crown:.56,single:back?2.84:.58,double:back?3.03:0})[style];
        const fixed=['crown','wreath','bun'].includes(style);
        const radius=id==='double-mosuo'?.66:fixed?.57:id==='legacy-02-twin-braids'?.86:Math.max(.92,Number(p.length)*.54+.45);
        const top=id==='double-mosuo'?3.04:fixed?2.86:2.88;
        const draw=(radius,top)=>{
          const cam=new T.OrthographicCamera(-radius,radius,radius,-radius,.01,12);
          const center=new T.Vector3(0,top-radius,0);
          cam.position.copy(center).add(new T.Vector3(4*Math.sin(angle),fixed?.98:.14,4*Math.cos(angle)));
          cam.lookAt(center);
          renderer.render(scene,cam);
          return renderer.domElement;
        };
        const img=draw(radius,top);
        save(id,img);
        const x=(i%6)*180,y=Math.floor(i/6)*205;
        proof.drawImage(img,x,y,180,180);
        proof.fillStyle='#382f2e';proof.font='14px sans-serif';proof.fillText(id,x+20,y+196);
        const index=picks.indexOf(id);
        if(index!==-1){
          strip.save();strip.beginPath();strip.rect(index*230,0,230,350);strip.clip();
          strip.drawImage(draw(1.065,2.93),index*230-60,0,350,350);
          strip.restore();
        }
        mesh.removeFromParent();mesh.geometry.dispose();
      }
      save('family',family);renderer.dispose();
      return {covers,sheet:sheet.toDataURL().split(',')[1]};
    });
    fs.writeFileSync(path.join(os.tmpdir(),'ww-braids.png'),Buffer.from(sheet,'base64'));
    if(process.argv.includes('--write'))for(const [id,base64] of Object.entries(covers)){
      const dir=id==='legacy-02-twin-braids'?'hair':'previews';
      fs.writeFileSync('public/assets/node-styles/'+dir+'/'+id+'.webp',Buffer.from(base64,'base64'));
    }
  }finally{await browser.close()}
})();
