// Render panoramic full-row family banners for headbands (5 dolls) and ethnic pendants (6 presets).
const {chromium}=require('playwright-core');
const fs = require('fs');
const path = require('path');

(async () => {
  const b = await chromium.launch({
    channel: 'msedge',
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const p = await b.newPage();
    await p.route('**/family-capture', r =>
      r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
    );
    await p.goto(new URL('/family-capture', process.env.WIKI_URL || 'http://127.0.0.1:4320').href);
    const images = await p.evaluate(async () => {
      const T = await import('/vendor/three/build/three.module.js');
      const { GLTFLoader } = await import('/vendor/three/addons/loaders/GLTFLoader.js');
      const { buildShellBand } = await import('/library/shell-band-model.js');
      const { buildShellForeheadBand } = await import('/library/shell-forehead-band-model.js');
      const { scarfContact } = await import('/library/norse-cloth.js');
      const { buildNorseBand, norseLooks } = await import('/library/norse-band-model.js');
      const { placementMatrix } = await import('/library/braid-placement.js');
      const { AIGALA_PRESETS, makeAigalaPreset } = await import('/experience/aigala/model.js');
      const { buildAigalaMesh } = await import('/experience/aigala/mesh.js');

      const ren = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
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

      // 1. Headbands family (5 busts across 1420x352 matching hats-family.webp)
      const scene = new T.Scene();
      const cam = new T.OrthographicCamera(-0.61, 0.61, 0.658, -0.658, 0.01, 20);
      ren.setSize(380, 410);
      const gltf = await loader.loadAsync('/experience/profile-granddaughter.glb');
      const avatar = gltf.scene;
      avatar.traverse(n => {
        if (/^(PreviewThigh|ClosedEye|LowBun\d*|_MeshInstance3D_8|headwear)/i.test(n.name || '')) {
          n.visible = false;
          return;
        }
        if (n.isMesh) {
          for (const m of [].concat(n.material)) { m.side = T.DoubleSide; m.toneMapped = false; }
        }
      });
      scene.add(avatar);
      scene.add(new T.HemisphereLight(0xfff7df, 0x847b76, 1.8));
      const key = new T.DirectionalLight(0xffedcf, 2.0);
      key.position.set(1.2, 4, 2.5);
      scene.add(key);

      const head = avatar.getObjectByName('Head');
      const basePlacement = placementMatrix({ style: 'shell', elevation: 0, azimuth: 0, twist: 0 });
      const contact = scarfContact(avatar, head);
      const headbandVariants = [
        {
          yaw: 1.05, camY: 2.24, targetY: 2.16,
          build: () => buildShellBand({ size: 1, layers: 2, color: '#f6eedf' }),
        },
        {
          yaw: 0.42, camY: 2.27, targetY: 2.18, singleName: 'shell-forehead-band-model',
          build: () => buildShellForeheadBand(),
        },
        {
          necklace:true,yaw: -0.42, camY: 2.14, targetY: 2.00,
          build: () => buildShellForeheadBand({wear:'necklace'}),
        },
        {
          singleName: 'norse-band-model', yaw: 0.45, camY: 2.16, targetY: 2.02,
          look: 'fjord',
        },
        {
          yaw: -0.45, camY: 2.16, targetY: 2.02,
          look: 'snow',
        },
      ];

      const out = {};
      const row = document.createElement('canvas');
      row.width = 1420;
      row.height = 352;
      const ctx = row.getContext('2d');
      const dh = 352;
      const dw = Math.round(dh * (380 / 410));
      const padX = 24;
      const step = (row.width - padX * 2 - dw) / (headbandVariants.length - 1);
      for (let i = 0; i < headbandVariants.length; i++) {
        const v = headbandVariants[i];
        const acc = v.look ? buildNorseBand(norseLooks[v.look], contact) : v.build();
        basePlacement.decompose(acc.position, acc.quaternion, acc.scale);
        const anchor=v.necklace?avatar.getObjectByName('Spine'):head;
        const trim=[];
        if(v.necklace){
          avatar.traverseVisible(n=>{if(/^(Petal\d+|FlowerCenter|Button\d+)$/.test(n.name))trim.push(n)});
          for(const n of trim)n.visible=false;
        }
        anchor.add(acc);
        if (v.look) {
          cam.zoom = .83;
          cam.updateProjectionMatrix();
          for (let frame = 0; frame < 100; frame++) acc.userData.advanceCloth(1/60);
        }
        const r = 3.2;
        cam.position.set(Math.sin(v.yaw) * r, v.camY, Math.cos(v.yaw) * r);
        cam.lookAt(0, v.targetY, 0);
        ren.render(scene, cam);
        const shot = ren.domElement.toDataURL('image/webp', 0.95);
        if (v.singleName) out[v.singleName] = shot.split(',')[1];
        if (v.look) out['norse-' + v.look + '-look'] = shot.split(',')[1];
        anchor.remove(acc);
        for(const n of trim)n.visible=true;
        const img = new Image();
        img.src = shot;
        await img.decode();
        ctx.drawImage(img, Math.round(padX + i * step), 0, dw, dh);
      }
      out['headbands-family'] = row.toDataURL('image/webp', 0.95).split(',')[1];

      const layers = buildNorseBand(norseLooks.snow);
      for (let frame = 0; frame < 100; frame++) layers.userData.advanceCloth(1/60);
      scene.remove(avatar);
      scene.add(layers);
      ren.setSize(224, 224);
      for (const [i, key] of ['scarf', 'band', 'metal'].entries()) {
        layers.children.forEach((layer, j) => layer.visible = i === j);
        const h = i ? .385 : .77, y = i ? .44 : -.025;
        const thumb = new T.OrthographicCamera(-h, h, h, -h, .01, 20);
        thumb.position.set(2, y + (i ? 1.75 : 1), 3.4);
        thumb.lookAt(0, y, 0);
        ren.render(scene, thumb);
        out['norse-' + key] = ren.domElement.toDataURL('image/webp', .97).split(',')[1];
      }

      // 2. Ethnic pendants family: all 6 Aigala presets cleanly arrayed across 1420x352
      const pScene = new T.Scene();
      pScene.add(new T.HemisphereLight(0xfff9f0, 0x9aa6a8, 1.9));
      const pKey = new T.DirectionalLight(0xffffff, 1.5);
      pKey.position.set(1.5, 3, 4);
      pScene.add(pKey);
      const pCam = new T.OrthographicCamera(-0.145, 0.145, 0.22, -0.22, 0.01, 20);
      ren.setSize(250, 380);
      const pRow = document.createElement('canvas');
      pRow.width = 1420;
      pRow.height = 352;
      const pCtx = pRow.getContext('2d');
      const pDh = 344;
      const pDw = Math.round(pDh * (250 / 380));
      const pPad = 24;
      const pStep = (pRow.width - pPad * 2 - pDw) / (AIGALA_PRESETS.length - 1);
      for (let i = 0; i < AIGALA_PRESETS.length; i++) {
        const design = makeAigalaPreset(AIGALA_PRESETS[i].id);
        const { root: obj, dispose } = buildAigalaMesh(design);
        const box = new T.Box3().setFromObject(obj);
        const center = box.getCenter(new T.Vector3());
        const size = box.getSize(new T.Vector3());
        obj.position.sub(center);
        const maxDim = Math.max(size.x / 0.24, size.y / 0.35);
        if (maxDim > 0) obj.scale.setScalar(1 / maxDim);
        pScene.add(obj);
        pCam.position.set(0.18, 0.02, 2.5);
        pCam.lookAt(0, 0, 0);
        ren.render(pScene, pCam);
        const shot = ren.domElement.toDataURL('image/webp', 0.95);
        dispose();
        const img = new Image();
        img.src = shot;
        await img.decode();
        pCtx.drawImage(img, Math.round(pPad + i * pStep), 4, pDw, pDh);
      }
      out['ethnic-pendants-family'] = pRow.toDataURL('image/webp', 0.95).split(',')[1];
      return out;
    });

    for (const [name, data] of Object.entries(images)) {
      if (process.argv.includes('--shell-forehead') && !['shell-forehead-band-model','headbands-family'].includes(name)) continue;
      if (process.argv.includes('--norse') && !name.startsWith('norse-') && name !== 'headbands-family') continue;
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
