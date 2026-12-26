// Run against a local Wiki with playwright-core on NODE_PATH.
const {chromium}=require('playwright-core');
const fs=require('node:fs');
(async()=>{
  const browser=await chromium.launch({channel:process.env.WIKI_BROWSER||undefined});
  try{
    const page=await browser.newPage();
    await page.route('**/strand-capture',r=>r.fulfill({contentType:'text/html',body:'<main></main>'}));
    await page.goto((process.env.WIKI_URL||'http://127.0.0.1:4342')+'/strand-capture');
    const covers=await page.evaluate(async()=>{
      const {shibaziFrame}=await import('/library/shibazi-page.js');
      const {renderScene}=await import('/experience/beads/scene.js');
      const {makePreset}=await import('/experience/beads/model.js');
      const {SHIBAZI}=await import('/experience/beads/shibazi.js');
      const canvas=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
      const output={};
      for(const {id} of SHIBAZI){
        const frame=shibaziFrame(makePreset(id),1240),src=canvas(frame.width);
        src.getContext('2d').putImageData(new ImageData(renderScene(frame),frame.width),0,0);
        const cover=output[id]=canvas(760),ctx=cover.getContext('2d');
        ctx.imageSmoothingQuality='high';ctx.drawImage(src,0,0,760,760);
      }
      const items=['ainu-necklace','sylianka','ainu-bracelet','shibazi-daci','yi-hero-band','hero-tassel','aigala-tassel'];
      const family=output['ethnic-accessories-family']=canvas(1420,352);
      const step=family.width/items.length,ctx=family.getContext('2d');
      ctx.imageSmoothingQuality='high';
      for(const [i,key] of items.entries()){
        let img=output[key];
        if(!img){
          img=new Image();img.src='/assets/node-styles/'+key+'.webp';await img.decode();
        }
        const r=step/Math.max(img.width,img.height);
        ctx.drawImage(img,step*(i+.5)-r*img.width/2,(352-r*img.height)/2,r*img.width,r*img.height);
      }
      return Object.fromEntries(Object.entries(output).map(([key,c])=>[key,c.toDataURL('image/webp',.96).split(',')[1]]));
    });
    for(const [key,bytes] of Object.entries(covers))fs.writeFileSync('public/assets/node-styles/'+key+'.webp',Buffer.from(bytes,'base64'));
  }finally{await browser.close()}
})();
