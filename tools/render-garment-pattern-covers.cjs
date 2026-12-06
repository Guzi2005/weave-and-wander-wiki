// Run against a local Wiki server with Playwright available on NODE_PATH.
let chromium;
try { ({ chromium } = require('@playwright/test')); } catch { ({ chromium } = require('playwright')); }
const fs = require('fs');
const path = require('path');

(async () => {
  const b = await chromium.launch({
    channel: 'msedge',
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const p = await b.newPage();
    await p.route('**/garment-capture', r =>
      r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
    );
    await p.goto(new URL('/garment-capture', process.env.WIKI_URL || 'http://127.0.0.1:4318').href);
    const images = await p.evaluate(async () => {
      const T = await import('/vendor/three/build/three.module.js');
      const { GLTFLoader } = await import('/vendor/three/addons/loaders/GLTFLoader.js');
      const {
        attachSmoothUnderbody,
        buildQipao,
        buildAoqun,
        qipaoDefaults,
        aoqunDefaults,
      } = await import('/library/garment-patterns-model.js');

      const scene = new T.Scene();
      const cam = new T.OrthographicCamera(-0.82, 0.82, 1.45, -1.45, 0.01, 20);
      const ren = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
      ren.setSize(520, 920);
      ren.outputColorSpace = T.SRGBColorSpace;

      const loader = new GLTFLoader();
      loader.register(parser => ({
        name: 'KHR_node_visibility',
        afterRoot(gltf) {
          for (const s of gltf.scenes) s.traverse(obj => {
            const idx = parser.associations.get(obj)?.nodes;
            const vis = parser.json.nodes?.[idx]?.extensions?.KHR_node_visibility?.visible;
            if (typeof vis === 'boolean') obj.visible = vis;
          });
        },
      }));

      const gltf = await loader.loadAsync('/experience/profile-granddaughter.glb');
      const avatar = gltf.scene;
      avatar.traverse(n => {
        if (n.isMesh) {
          for (const m of [].concat(n.material)) { m.side = T.DoubleSide; m.toneMapped = false; }
        }
      });
      attachSmoothUnderbody(avatar);
      scene.add(avatar);

      let readyCount = 0;
      let expected = 0;
      const waitTextures = () => new Promise(resolve => {
        const start = performance.now();
        const iv = setInterval(() => {
          if (readyCount >= expected || performance.now() - start > 5000) {
            clearInterval(iv);
            resolve();
          }
        }, 40);
      });

      const onTextureReady = () => { readyCount++; };
      expected = 3; // qipao floral + aoqun top + aoqun skirt
      const qipao = buildQipao(qipaoDefaults, { onTextureReady });
      const aoqun = buildAoqun(aoqunDefaults, { onTextureReady });
      scene.add(qipao, aoqun);
      await waitTextures();
      await new Promise(r => setTimeout(r, 150));

      const out = {};
      cam.position.set(-0.78, 1.42, 3.2);
      cam.lookAt(0, 1.32, 0);

      aoqun.visible = false;
      qipao.visible = true;
      ren.render(scene, cam);
      out.qipao = ren.domElement.toDataURL('image/webp', 0.95).split(',')[1];

      qipao.visible = false;
      aoqun.visible = true;
      ren.render(scene, cam);
      out.aoqun = ren.domElement.toDataURL('image/webp', 0.95).split(',')[1];

      // Composite 2-up family cover (680x520 transparent canvas)
      const comp = document.createElement('canvas');
      comp.width = 680; comp.height = 520;
      const ctx = comp.getContext('2d');
      const i1 = new Image(), i2 = new Image();
      i1.src = 'data:image/webp;base64,' + out.qipao;
      i2.src = 'data:image/webp;base64,' + out.aoqun;
      await Promise.all([i1.decode(), i2.decode()]);
      const dw = 294, dh = 520;
      ctx.drawImage(i1, 32, 0, dw, dh);
      ctx.drawImage(i2, 354, 0, dw, dh);
      out['garment-patterns-family'] = comp.toDataURL('image/webp', 0.94).split(',')[1];
      return out;
    });

    for (const [name, data] of Object.entries(images)) {
      fs.writeFileSync(
        path.join(__dirname, '../public/assets/node-styles', name + '.webp'),
        Buffer.from(data, 'base64'),
      );
      console.log('Saved cover:', name + '.webp');
    }
  } finally {
    await b.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
