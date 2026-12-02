// Render the node-gallery cover against a local Wiki server (Playwright on NODE_PATH).
const { chromium } = require('@playwright/test');
const { writeFileSync } = require('node:fs');
const path = require('node:path');

// Waist to hem, in reading order of the six photographed skirts. Each sequence
// runs around the circumference within one tier of the first five skirts.
const designs = [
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

async function render() {
  const browser = await chromium.launch({channel:'msedge', args:['--enable-unsafe-swiftshader']});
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
        const solid = color => [{color,weight:1}];
        const bands = [
          solid('#19191f'),
          d.panels ? d.panels.map(color => ({color,weight:1})) : solid('#009e99'),
          d.panels ? [{color:'#1c1c24',weight:93},{color:d.piping,weight:3},
            {color:'#28202a',weight:2},{color:d.piping,weight:2}] : solid('#126b6a'),
          solid(d.edge)
        ];
        skirt.layers.forEach((layer,i) => Object.assign(layer,{height:d.heights[i],
          pleats:i===0?8:d.pleats, direction:i===1 && d.panels?'vertical':'horizontal',
          palette:parsePalette(bands[i]), repeat:i===1 && d.panels?2:1}));
        if (!window.preview) window.preview = mountSkirtPreview(document.querySelector('main'),skirt);
        else window.preview.update(skirt);
      }, design);
      await page.waitForLoadState('networkidle');
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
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
