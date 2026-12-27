// Render the node-gallery cover against a local Wiki server (Playwright on NODE_PATH).
const { chromium } = require('playwright-core');
const { writeFileSync } = require('node:fs');
const path = require('node:path');

// Waist to hem, in reading order of the six photographed skirts. Each sequence
// runs around the circumference within one tier of the first five skirts.
const spreadSkirts = [
  { length: 89, hem: 316, heights: [32, 29, 30, 9], pleats: 92, edge: '#71417c', piping: '#17b9cc',
    panels: ['#158975','#fc722f','#293a83','#ca203d','#226eb1','#f44892','#741832','#00b6da','#e12441','#f5eab2','#8d2137','#ff732c','#ef488e','#1a78b5','#f3c72c'] },
  { length: 86, hem: 325, heights: [34, 29, 29, 8], pleats: 106, edge: '#078e92', piping: '#d7bc67',
    panels: ['#f84891','#154cab','#ff702d','#eb2249','#f6b729','#f2428a','#2442a0','#ff702d','#d92547','#ffc335'] },
  { length: 92, hem: 299, heights: [33, 28, 32, 7], pleats: 112, edge: '#a7d2c7', piping: '#e7bb50',
    panels: ['#b1213c','#008176','#ee6583','#a7d6c7','#d71f42','#145594','#f3ba30','#f3b5ac','#a31a36','#017a70','#e86889','#baeee0'] },
  { length: 89, hem: 312, heights: [34, 28, 31, 7], pleats: 98, edge: '#682e4a', piping: '#dfbe65',
    panels: ['#078d87','#b61d50','#344eae','#f34280','#c7e6d8','#cc173e','#f98978','#076e70','#f85f30','#293e8d','#f7957b','#ec447e'] },
  { length: 87, hem: 336, heights: [33, 28, 33, 6], pleats: 110, edge: '#935ea1', piping: '#088c87',
    panels: ['#15a08f','#f57755','#00b7cb','#da1b48','#f3bd2b','#179d89','#ea7756','#03b6c7','#e92b62','#fac737'] },
  { length: 94, hem: 325, heights: [33, 56, 2, 9], pleats: 126, edge: '#181b20' }
];

// The gathered cloth at the centre unfolds above the coloured pleated tier.
// Heights within each waistband are relative; narrow trims sit on the joins.
const waistPieces = [
  [['#222946',34],['#23232a',22],['#15171d',44]],
  [['#292c4e',37],['#34232f',63]],
  [['#272a48',29],['#30303e',24],['#19191e',47]],
  [['#202949',43],['#19191f',57]],
  [['#272844',40],['#231e24',60]],
  [['#181e23',100]]
];
const joins = ['#ab715d','#bf7788','#baa779','#9c6665','#a45459'];

// Hanging skirts, grouped by their visible bands from top to bottom.
// Parts hidden behind the jackets use a plain dark waistband.
const hangingSkirts = [
  ['#e4dfd1','#25263a','#262537','#dddac9'],
  ['#262832','#66d9c7','#1c202a','#515169'],
  ['#25263b','#f66b3a','#24232c','#c05941'],
  ['#292a3a','#afc8e0','#1a1d2a','#cdd8df'],
  ['#201f31','#cb1958','#211e2c','#e4b237'],
  ['#191e35','#733868','#1f2333','#e3d9dd'],
  ['#22212c','#f04331','#191b22','#dc5037'],
  ['#e62451','#f36533','#20202c','#78443b'],
  ['#c91a53','#916cc6','#67a8df','#1c2030'],
  ['#b61b55','#66b8ea','#176fbe','#212431'],
  ['#202127','#74d8bf','#087753','#1c2426']
];
const solid = color => [[color,1]];
const tier = (height,pleats,stripes,direction='horizontal',repeat=1) =>
  ({height,pleats,stripes,direction,repeat});

const designs = spreadSkirts.map((d,index) => {
  const [waist,middle,lower,edge] = d.heights;
  const pieces = waistPieces[index].map(([color,share],i,all) => tier(
    waist*share/100, i===0?0:8, i===all.length-1?solid(color):
    [[color,90],['#171923',3],[joins[index],4],['#dfbb88',1],['#222534',2]]));
  return {...d, layers:[...pieces,
    tier(middle,d.pleats,d.panels?d.panels.map(c=>[c,1]):solid('#009e99'),d.panels?'vertical':'horizontal',d.panels?2:1),
    tier(lower,d.pleats,d.panels?[['#1c1c24',93],[d.piping,3],['#28202a',2],[d.piping,2]]:solid('#126b6a')),
    tier(edge,d.pleats,solid(d.edge))]};
});
for(const [index,[upper,mid,low,trim]] of hangingSkirts.entries()){
  const multiband=index>=8;
  designs.push({length:87+index%4*2,hem:274+index%3*14,layers:[
    tier(24,0,solid('#202130')),
    tier(25,40,solid(upper)),tier(multiband?20:25,80,solid(mid)),
    tier(multiband?23:17,96,multiband?solid(low):[[low,82],[trim,4],[low,8],[trim,2],[low,4]]),
    tier(multiband?8:9,96,solid(multiband?trim:low))]});
}

async function render() {
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:260,height:418}});
    await page.route('**/skirt-capture', route => route.fulfill({contentType:'text/html',
      body:'<style>*{box-sizing:border-box}body{margin:0}main{width:260px;height:418px}</style><main></main>'}));
    await page.goto(new URL('/skirt-capture', process.env.WIKI_URL || 'http://127.0.0.1:4327').href);
    const figures = [];
    for (const design of designs) {
      await page.evaluate(async (d) => {
        const {parsePalette, referenceSkirt} = await import('/experience/skirt-model.js');
        const {mountSkirtPreview} = await import('/experience/skirt-preview.js');
        const skirt = Object.assign(referenceSkirt(), {length:d.length, hem:d.hem, silhouette:'a_line'});
        skirt.layers = d.layers.map(({height,pleats,stripes,direction,repeat}) => ({
          ...skirt.layers[0], height, pleats, direction, repeat,
          palette:parsePalette(stripes.map(([color,weight])=>({color,weight})))
        }));
        if (!window.preview) window.preview = mountSkirtPreview(document.querySelector('main'),skirt);
        else window.preview.update(skirt);
      }, design);
      await page.waitForLoadState('networkidle');
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      figures.push((await page.screenshot({omitBackground:true})).toString('base64'));
    }
    await page.evaluate(async()=>{
      window.preview?.cleanup?.();
      const {mountViewer}=await import('/viewer.js');
      const {createProfileModelRig}=await import('/library/profile-wardrobe.js');
      const T=await import('/vendor/three/build/three.module.js');
      const stage=document.querySelector('main');
      stage.replaceChildren();
      let rig;
      window.estViewer=mountViewer(stage,{root:stage,staticPose:true,allowStatic:true,portraitHeight:2.85,
        target:new T.Vector3(0,1.44,0),prepareModel(model){
          rig=createProfileModelRig(model);
          const sun=new T.DirectionalLight(0xfff6ee,1.6);sun.position.set(1,4,2);
          model.add(new T.HemisphereLight(0xffffff,0x938887,1.7),sun);
          window.dress=fabric=>{
            rig.apply(fabric.startsWith('ua-')?{top:'ukrainian',bottom:'ua-tucked-skirt',kraika:'kraika',uaBlack:fabric.slice(3),uaTie:fabric==='ua-black'?'1':'0'}:{top:'estonian',bottom:fabric==='kiutkuub'?'kiutkuub':'estonian',shoes:'pastlad',estonianFabric:fabric});
            window.estViewer.invalidate();
          };
          window.dress('wine');
        },onFrame(dt){return rig.tickIdle(dt,true)}});
    });
    await page.waitForFunction(()=>window.dress);
    for(const fabric of ['wine','marine','grove','honey','lake','kiutkuub','ua-green','ua-black']){
      await page.evaluate(id=>window.dress(id),fabric);
      await page.waitForTimeout(fabric.startsWith('ua-')?1500:300);
      figures.push((await page.screenshot({omitBackground:true})).toString('base64'));
    }
    const result = await page.evaluate(async frames => {
      const sheet = document.createElement('canvas');
      sheet.width = frames.length*260;
      sheet.height = 418;
      const ctx = sheet.getContext('2d');
      for (const [i,frame] of frames.entries()) {
        const img = new Image();
        img.src = 'data:image/png;base64,'+frame;
        await img.decode();
        ctx.drawImage(img,i*260,0);
      }
      return sheet.toDataURL('image/webp',.95).split(',')[1];
    },figures);
    writeFileSync(path.resolve(__dirname,'../public/assets/node-styles/skirts-family.webp'),Buffer.from(result,'base64'));
  } finally { await browser.close(); }
}
render().catch(error => {console.error(error);process.exitCode=1;});
