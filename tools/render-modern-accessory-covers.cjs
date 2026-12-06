// Run against a local Wiki server with Playwright available on NODE_PATH.
const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

(async () => {
  const b = await chromium.launch({
    channel: 'msedge',
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const p = await b.newPage();
    await p.route('**/modern-capture', r =>
      r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
    );
    await p.goto(new URL('/modern-capture', process.env.WIKI_URL || 'http://127.0.0.1:4318').href);
    const images = await p.evaluate(async () => {
      const T = await import('/vendor/three/build/three.module.js');
      const { GLTFLoader } = await import('/vendor/three/addons/loaders/GLTFLoader.js');
      const { buildStaffBadge, buildArmband, staffBadgeDefaults, armbandDefaults } = await import('/library/modern-accessories-model.js');
      const scene = new T.Scene();
      const cam = new T.OrthographicCamera(-0.56, 0.56, 0.52, -0.52, 0.01, 20);
      const ren = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
      ren.setSize(560, 520);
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
        if (/^(PreviewThigh|ClosedEye)/i.test(n.name || '')) {
          n.visible = false;
          return;
        }
        if (n.isMesh) {
          const mats = [].concat(n.material);
          for (const m of mats) {
            m.side = T.DoubleSide;
            m.toneMapped = false;
          }
        }
      });
      scene.add(avatar);
      scene.add(new T.HemisphereLight(0xfff9ef, 0xbac5c4, 2.0));
      const key = new T.DirectionalLight(0xffffff, 1.8);
      key.position.set(-2, 4, 4);
      scene.add(key);

      const badge = buildStaffBadge({ ...staffBadgeDefaults });
      const armband = buildArmband({ ...armbandDefaults });
      scene.add(badge, armband);

      const out = {};
      armband.visible = false;
      badge.visible = true;
      cam.position.set(0.32, 1.82, 3.2);
      cam.lookAt(0, 1.72, 0);
      ren.render(scene, cam);
      out['staff-badge'] = ren.domElement.toDataURL('image/webp', 0.96).split(',')[1];

      badge.visible = false;
      armband.visible = true;
      cam.position.set(-2.3, 1.78, 2.3);
      cam.lookAt(-0.10, 1.60, 0);
      ren.render(scene, cam);
      out['armband'] = ren.domElement.toDataURL('image/webp', 0.96).split(',')[1];

      badge.visible = true;
      armband.visible = true;
      cam.position.set(-0.95, 1.80, 3.0);
      cam.lookAt(-0.02, 1.68, 0);
      ren.render(scene, cam);
      out['modern-accessories-family'] = ren.domElement.toDataURL('image/webp', 0.96).split(',')[1];
      return out;
    });
    for (const [name, data] of Object.entries(images)) {
      fs.writeFileSync(
        path.join(__dirname, '../public/assets/node-styles', name + '.webp'),
        Buffer.from(data, 'base64'),
      );
    }
  } finally {
    await b.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
