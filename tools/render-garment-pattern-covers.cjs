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
    await p.goto(new URL('/garment-capture', process.env.WIKI_URL || 'http://127.0.0.1:4320').href);
    const images = await p.evaluate(async () => {
      const T = await import('/vendor/three/build/three.module.js');
      const { GLTFLoader } = await import('/vendor/three/addons/loaders/GLTFLoader.js');
      const {
        attachSmoothUnderbody,
        buildQipao,
        buildAoqun,
        qipaoDefaults,
        aoqunDefaults,
        qipaoPresets,
        aoqunPresets,
      } = await import('/library/garment-patterns-model.js');

      const scene = new T.Scene();
      const cam = new T.OrthographicCamera(-0.62, 0.62, 1.38, -1.38, 0.01, 20);
      const ren = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
      ren.setSize(420, 920);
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

      async function renderGarment(builder, params) {
        let pending = 0;
        let resolved = 0;
        const onTextureReady = () => { resolved++; };
        const mesh = builder(params, { onTextureReady });
        mesh.traverse(n => {
          if (n.isMesh) {
            for (const m of [].concat(n.material)) {
              if (m?.map) pending++;
            }
          }
        });
        scene.add(mesh);
        const start = performance.now();
        while (resolved < Math.min(pending, 2) && performance.now() - start < 2500) {
          await new Promise(r => setTimeout(r, 40));
        }
        await new Promise(r => setTimeout(r, 120));
        cam.position.set(-0.62, 1.40, 3.2);
        cam.lookAt(0, 1.32, 0);
        ren.render(scene, cam);
        const data = ren.domElement.toDataURL('image/webp', 0.95).split(',')[1];
        scene.remove(mesh);
        return data;
      }

      const out = {};
      // Render all 4 Qipao presets and all 4 Aoqun presets (8 curated looks)
      const qipaoShots = [];
      for (const preset of qipaoPresets) {
        qipaoShots.push(await renderGarment(buildQipao, { ...qipaoDefaults, ...preset }));
      }
      const aoqunShots = [];
      for (const preset of aoqunPresets) {
        aoqunShots.push(await renderGarment(buildAoqun, { ...aoqunDefaults, ...preset }));
      }

      out.qipao = qipaoShots[0];
      out.aoqun = aoqunShots[0];

      // Composite full 8-doll panoramic row (1420x352, matching hats-family.webp 4:1 ratio)
      // Alternating Qipao and Aoqun looks across the full row
      const lineup = [
        qipaoShots[0], aoqunShots[0],
        qipaoShots[1], aoqunShots[1],
        qipaoShots[2], aoqunShots[2],
        qipaoShots[3], aoqunShots[3],
      ];
      const row = document.createElement('canvas');
      row.width = 1420;
      row.height = 352;
      const ctx = row.getContext('2d');
      const dh = 346;
      const dw = Math.round(dh * (420 / 920));
      const padX = 28;
      const step = (row.width - padX * 2 - dw) / (lineup.length - 1);
      for (let i = 0; i < lineup.length; i++) {
        const img = new Image();
        img.src = 'data:image/webp;base64,' + lineup[i];
        await img.decode();
        ctx.drawImage(img, Math.round(padX + i * step), 4, dw, dh);
      }
      out['garment-patterns-family'] = row.toDataURL('image/webp', 0.94).split(',')[1];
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
