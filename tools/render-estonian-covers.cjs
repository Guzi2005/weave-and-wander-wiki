// Start the local Wiki and put playwright-core on NODE_PATH.
const {chromium}=require('playwright-core');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:process.env.WIKI_BROWSER||undefined,args:['--enable-unsafe-swiftshader']});
 try{
   const page=await browser.newPage();
   await page.route('**/est-capture',r=>r.fulfill({contentType:'text/html',body:'<main></main>'}));
   await page.goto((process.env.WIKI_URL||'http://127.0.0.1:4318')+'/est-capture');
   const output=await page.evaluate(async simunaOnly=>{
     const T=await import('/vendor/three/build/three.module.js');
     const {estonianOutfit,buildEstonianSkirt,buildEstonianBlouse,buildKirivoo,buildShift,buildKiutkuub,leathers,fabrics}=await import('/library/estonian-model.js');
     const {simunaSpecs}=await import('/library/simuna-style.js');
     const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
     renderer.setSize(800,800);
     function render(model,shoe,r=shoe?.425:.70,h=shoe?.145:1,angle=null,lift=.22){
       const scene=new T.Scene(),light=new T.DirectionalLight(0xfff6e6,2);
       light.position.set(-3,5,3);
       scene.add(model,new T.HemisphereLight(0xffffff,0xcac1b5,1.75),light);
       const cam=new T.OrthographicCamera(-r,r,r,-r,.01,10);
       const center=new T.Vector3(0,h,shoe?.14:0);
       cam.position.copy(center).add(new T.Vector3(shoe?1.7:angle===null?.48:3*Math.sin(angle),shoe?1.3:angle===null?.44:lift,3*Math.cos(angle)));cam.lookAt(center);
       const embroidery=!!model.getObjectByName('Goldwork');
       if(embroidery)renderer.setSize(1600,1600);
       renderer.render(scene,cam);
       const c=document.createElement('canvas');c.width=c.height=800;
       c.getContext('2d').drawImage(renderer.domElement,0,0,800,800);
       if(embroidery)renderer.setSize(800,800);
       return c;
     }
     const shoes=leathers.map(([color])=>render(estonianOutfit({shoes:'pastlad',pastladTie:color===leathers[2][0]?'low':'high',shoesColor:color,sockLength:'crew'}),true,.425,.195));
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
     if(simunaOnly==='families'){
       const {entries}=await (await fetch('/assets/node-styles/manifest.json')).json();
       const covers={};
       for(const group of ['garment-patterns','tops','aprons','ethnic-accessories']){
         const ids=entries.filter(e=>e.group===group).map(e=>e.image.split('/').pop().replace('.webp',''));
         covers[group+'-family']=(await banner(ids)).toDataURL('image/webp',.96).split(',')[1];
       }
       return covers;
     }
     if(simunaOnly==='hero'){
       const {buildHeroBand}=await import('/library/hero-band.js');
       const cover=render(buildHeroBand(),false,.79,1.19,-.24);
       const {tasselSpecs,buildTuft}=await import('/library/tassel-page.js');
       const [long,fan]=tasselSpecs.map((s,i)=>render(buildTuft(s).group,false,i?.032:.295,i?-.024:-.25,0));
       const family=await banner(['ainu-necklace','sylianka','shibazi-daci',cover,long,fan]);
       return Object.fromEntries([['yi-hero-band',cover],['hero-tassel',long],['aigala-tassel',fan],['tassels-family',await banner([long,fan])],['ethnic-accessories-family',family]].map(([k,c])=>[k,c.toDataURL('image/webp',.96).split(',')[1]]));
     }
     const simuna={};
     for(const [id,[r,y,a]] of Object.entries({
       simuna:[1.42,1.39,.16],'simuna-apron':[.65,.98,-.26],'simuna-beads':[.245,1.90,.32],
       'simuna-hat':[.72,.145,1.82],'simuna-braid':[.52,-.23,2.82]
     })){
       const [,,defaults,make]=simunaSpecs[id];
       simuna[id]=render(make(defaults),false,r,y,a);
     }
     const {GLTFLoader}=await import('/vendor/three/addons/loaders/GLTFLoader.js');
     const {createProfileModelRig}=await import('/library/profile-wardrobe.js');
     const {rainLook}=await import('/library/buryat-presets.js');
     const {simunaLook}=await import('/library/simuna.js');
     async function dressed(look){
       const {scene:model}=await new GLTFLoader().loadAsync('/experience/profile-granddaughter.glb');
       const rig=createProfileModelRig(model);
       rig.apply(look);
       const textures=new Set();
       model.traverse(node=>{
         for(const material of [].concat(node.material||[]))if(material.map)textures.add(material.map);
       });
       const start=performance.now();
       while([...textures].some(map=>!map.image)){
         if(performance.now()-start>8000)throw new Error('Missing fabric: '+look.top);
         await new Promise(resolve=>setTimeout(resolve,40));
       }
       for(let i=0;i<42;i++)rig.tickIdle(1/60,false);
       return model;
     }
     const fullLength=(model,yaw)=>render(model,false,1.58,1.46,yaw);
     const avatar=await dressed(simunaLook);
     simuna.simuna=fullLength(avatar,-.24);
     const mask=avatar.getObjectByName('SimunaCrown').material.roughnessMap.image;
     const bonnet=render(avatar,false,.62,2.16,-.78);
     const braid=render(avatar,false,.85,1.91,2.7);
     const strip=new Image();
     strip.src='/assets/node-styles/previews/family.webp';
     await strip.decode();
     const braids=document.createElement('canvas');
     braids.width=strip.width+strip.height;braids.height=strip.height;
     const ctx=braids.getContext('2d');
     ctx.drawImage(strip,0,0);
     ctx.drawImage(braid,strip.width,0,strip.height,strip.height);
     simuna['simuna-braids-family']=braids;
     for(const [style,yaw] of [['sarafan',-.22],['toga',.14],['qipao',.25],['aoqun',-.25],['chaobu',.18]]){
       const look={top:style,bottom:style,shoes:'default'};
       if(style==='sarafan')Object.assign(look,{garmentPreset:'brocade',hat:'povoynik'});
       if(style==='chaobu')Object.assign(look,rainLook);
       simuna[style]=fullLength(await dressed(look),yaw);
     }
     const winter=render(await dressed({hat:'buryat-tassel',tasselStyle:'white',tasselEarCut:'lobe'}),false,.70,2.34,-.67);
     simuna['buryat-tassel']=winter;
     simuna.rubakha=fullLength(await dressed({top:'rubakha',bottom:'rubakha'}),-.24);
     if(simunaOnly==='sarafan'){
       const {buildSarafan}=await import('/library/sarafan-model.js');
       const flat={};
       for(const [name,params,r,h,yaw] of [['rubakha',{shirtOnly:true},.68,1.4,.33],['povoynik',{capOnly:true},.478,2.346,Math.PI+.35]]){
         const item=buildSarafan({museum:true,...params});
         flat[name]=render(item,false,r,h,yaw,name==='povoynik'?1.74:.22).toDataURL('image/webp',.96).split(',')[1];
       }
       return flat;
     }
     simuna.povoynik=render(await dressed({hat:'povoynik'}),false,.62,2.32,Math.PI-.18,1.05);
     for(const [id,garmentPreset,yaw] of [['sarafan-indigo','indigo',-.15],['sarafan-back','brocade',Math.PI]]){
       simuna[id]=fullLength(await dressed({top:'sarafan',bottom:'sarafan',garmentPreset,hat:garmentPreset==='brocade'?'povoynik':'none'}),yaw);
     }
     const garments=await banner([simuna.sarafan,simuna.toga,simuna.qipao,simuna.aoqun,simuna.chaobu,simuna.simuna]);
     const blackHat=render(await dressed({hat:'lhasa-black-hat'}),false,.70,2.34,.38);
     simuna['lhasa-black-hat']=blackHat;
     const fez=render(await dressed({hat:'fez'}),false,.72,2.36,.36);
     simuna.fez=fez;
     const {buildFez,fezLooks}=await import('/library/fez-model.js');
     for(const [key,params] of Object.entries(fezLooks)){
       const piece=buildFez(params);
       const box=new T.Box3().setFromObject(piece);
       simuna['fez-'+key]=render(piece,false,.42,box.getCenter(new T.Vector3()).y,params.angle<0?-.38:.38);
     }
     simuna['yi-adu-hat']=render(await dressed({hat:'yi-adu-hat'}),false,.82,2.24,-.38);
     simuna['hats-family']=await banner([simuna['yi-adu-hat'],'yi-liberation-cap-plain',blackHat,fez,simuna.povoynik,'beret','doctorate','yuden',winter,bonnet,'manchu-warm','mongol-warm','jobawi']);
     simuna['ethnic-pendants-family']=await banner(['deang-aigala',simuna['simuna-beads']]);
     const accessories=await banner(['ainu-necklace','sylianka','shibazi-daci','yi-hero-band','hero-tassel','aigala-tassel']);
     simuna['tops-family']=await banner([simuna.rubakha,kaised,alussark]);
     simuna['aprons-family']=await banner(['plain-apron',simuna['simuna-apron']]);
     const covers=Object.fromEntries(Object.entries({...simuna,kaised,'garment-patterns-family':garments,...(simunaOnly?{}:{alussark,kirivoo,kiutkuub,'ethnic-accessories-family':accessories,pastlad:shoes[0],'footwear-family':family,'estonian-skirt':skirt})}).map(([k,c])=>[k,c.toDataURL('image/webp',.96).split(',')[1]]));
     covers['simuna-damask.png']=mask.toDataURL().split(',')[1];
     return covers;
   },process.argv.includes('--families')?'families':process.argv.includes('--sarafan-pieces')?'sarafan':process.argv.includes('--hero')?'hero':!!process.env.SIMUNA_ONLY);
   if(process.argv.includes('--sarafan-pieces')){
     for(const [k,data] of Object.entries(output))fs.writeFileSync('public/assets/research/sarafan/'+k+'.webp',Buffer.from(data,'base64'));
     return;
   }
   for(const [k,data] of Object.entries(output))if(process.argv.includes('--povoynik')?['sarafan','povoynik','sarafan-back','hats-family','garment-patterns-family'].includes(k):process.argv.includes('--sarafan')?['sarafan','rubakha','povoynik','sarafan-back','sarafan-indigo','tops-family','hats-family','garment-patterns-family'].includes(k):process.argv.includes('--toga')?['toga','garment-patterns-family'].includes(k):process.argv.includes('--adu')?['yi-adu-hat','hats-family'].includes(k):process.argv.includes('--pastlad')?['pastlad','footwear-family'].includes(k):!process.argv.includes('--fez')||k.startsWith('fez')||k==='hats-family')fs.writeFileSync('public/assets/node-styles/'+(k.endsWith('.png')?k:k+'.webp'),Buffer.from(data,'base64'));
 }finally{await browser.close()}
})();
