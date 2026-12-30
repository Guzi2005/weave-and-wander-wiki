// Run against a local Wiki server with Playwright available on NODE_PATH.
let chromium;
try { ({ chromium } = require('@playwright/test')); } catch { ({ chromium } = require('playwright-core')); }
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
    await p.goto(new URL('/modern-capture', process.env.WIKI_URL || 'http://127.0.0.1:4320').href);
    const images = await p.evaluate(async () => {
      const T = await import('/vendor/three/build/three.module.js');
      const { GLTFLoader } = await import('/vendor/three/addons/loaders/GLTFLoader.js');
      const { buildStaffBadge, buildArmband, buildGlasses, staffBadgeDefaults, armbandDefaults } = await import('/library/modern-accessories-model.js');
      const scene = new T.Scene();
      const cam = new T.OrthographicCamera(-0.56, 0.56, 0.52, -0.52, 0.01, 20);
      const ren = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
      ren.setSize(560, 520);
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

      scene.remove(badge, armband);
      const {eyewear,defaultsFor}=await import('/library/eyewear.js');
      const lineup=document.createElement('canvas');
      lineup.width=1420;lineup.height=352;
      const featured=['monocle','cat-eye','aviator','cable','snow'];
      cam.zoom=1.23;
      cam.updateProjectionMatrix();
      for(const {shape,id} of eyewear){
        const glasses=buildGlasses(defaultsFor(shape));
        scene.add(glasses);
        cam.position.set(shape==='monocle'?-.64:.69,2.32,3);
        cam.lookAt(0,2.26,0);
        ren.render(scene,cam);
        out[id]=ren.domElement.toDataURL('image/webp',.96).split(',')[1];
        const i=featured.indexOf(shape);
        if(i>=0)lineup.getContext('2d').drawImage(ren.domElement,0,0,560,520,284*i-36,10,356,331);
        scene.remove(glasses);
      }
      out['eyewear-family']=lineup.toDataURL('image/webp',.96).split(',')[1];

      const {buildCloche,wornCloche}=await import('/library/cloche-model.js');
      const cloche=buildCloche();
      avatar.visible=false;
      scene.add(cloche);
      const hatCam=new T.OrthographicCamera(-.146,.146,.136,-.136,.01,10);
      hatCam.position.set(.53,.32,.88);
      hatCam.lookAt(0,.055,0);
      ren.setSize(840,780);
      ren.render(scene,hatCam);
      out.cloche=ren.domElement.toDataURL('image/webp',.96).split(',')[1];
      scene.remove(cloche);
      avatar.visible=true;

      // Render a full 5-person panoramic row (1420x352, upper-body busts with full uncropped heads)
      const bustCam = new T.OrthographicCamera(-0.66, 0.66, 0.78, -0.78, 0.01, 20);
      ren.setSize(380, 450);
      const variants = [
        {
          cam: [0.35, 2.02, 3.2], target: [0, 1.95, 0],
          items: () => [buildStaffBadge({ ...staffBadgeDefaults })],
        },
        {
          cam: [1.15, 2.27, 3.0], target: [0, 2.12, 0],
          items: () => {
            const hat=wornCloche();
            avatar.getObjectByName('Head').add(hat);
            return [hat];
          },
        },
        {
          cam: [-1.45, 2.00, 2.85], target: [-0.04, 1.95, 0],
          items: () => [buildArmband({ ...armbandDefaults, pin: 'off', style: 'plain', armbandColor: '#b3322e' })],
        },
        {
          cam: [-1.45, 2.00, 2.85], target: [-0.04, 1.95, 0],
          items: () => [buildArmband({ ...armbandDefaults, style: 'stripe', armbandColor: '#264b6e', trimColor: '#e8c468' })],
        },
        {
          cam: [-1.05, 2.00, 3.0], target: [-0.02, 1.95, 0],
          items: () => [
            buildArmband({ ...armbandDefaults, style: 'emblem', armbandColor: '#2e5c4e', trimColor: '#e8c468' }),
            buildStaffBadge({ ...staffBadgeDefaults, lanyardColor: '#247d72', holderColor: '#bb4e59' }),
          ],
        },
      ];

      const row = document.createElement('canvas');
      row.width = 1420;
      row.height = 352;
      const ctx = row.getContext('2d');
      const dh = 352;
      const dw = Math.round(dh * (380 / 450));
      const padX = 16;
      const step = (row.width - padX * 2 - dw) / (variants.length - 1);
      for (let i = 0; i < variants.length; i++) {
        const v = variants[i];
        const added = v.items();
        for (const obj of added) if(!obj.parent)scene.add(obj);
        bustCam.position.set(...v.cam);
        bustCam.lookAt(...v.target);
        ren.render(scene, bustCam);
        const shot = ren.domElement.toDataURL('image/webp', 0.95);
        for (const obj of added) obj.removeFromParent();
        const img = new Image();
        img.src = shot;
        await img.decode();
        ctx.drawImage(img, Math.round(padX + i * step), 0, dw, dh);
      }
      out['modern-accessories-family'] = row.toDataURL('image/webp', 0.95).split(',')[1];
      return out;
    });
    for (const [name, data] of Object.entries(images)) {
      if(process.argv.includes('--cloche')&&!['cloche','modern-accessories-family'].includes(name))continue;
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
