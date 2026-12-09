// 使用本机运行中的 W&W Wiki 静态服务与 Three.js 渲染拆分模型封面图：node tools/render-split-model-covers.cjs
const { chromium } = require('playwright');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const BASE = process.env.WIKI_URL || 'http://127.0.0.1:4318';
const OUT_DIR = path.join(__dirname, '../public/assets');

const JOBS = [
  { name: 'ukrainian_shoes_001', yaw: -22, pitch: 18 },
  { name: 'mosuo_sash_001', yaw: -16, pitch: 8 },
  { name: 'mosuo_top_001', yaw: 0, pitch: 0 },
];

(async () => {
  const browser = await chromium.launch({
    channel: 'msedge',
    args: ['--enable-unsafe-swiftshader'],
  });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'split-covers-'));
  const shots = {};
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 1120 } });
    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    for (const job of JOBS) {
      const dataUrl = await page.evaluate(async ({ modelName, yaw, pitch }) => {
        const T = await import('/vendor/three/build/three.module.js');
        const { GLTFLoader } = await import('/vendor/three/addons/loaders/GLTFLoader.js');
        const scene = new T.Scene();
        const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        renderer.setClearColor(0x000000, 0);
        renderer.setSize(960, 1120, false);
        renderer.outputColorSpace = T.SRGBColorSpace;
        renderer.toneMapping = T.NoToneMapping;

        const gltf = await new GLTFLoader().loadAsync('/assets/models/' + modelName + '.glb');
        const model = gltf.scene;
        model.traverse(node => {
          if (!node.isMesh) return;
          const conv = m => m.isMeshBasicMaterial ? m : new T.MeshBasicMaterial({
            color: m.color,
            map: m.map,
            alphaMap: m.alphaMap,
            vertexColors: m.vertexColors,
            transparent: m.transparent,
            opacity: m.opacity,
            alphaTest: m.alphaTest,
            side: m.side,
            depthWrite: m.depthWrite,
          });
          node.material = Array.isArray(node.material) ? node.material.map(conv) : conv(node.material);
        });

        const pivot = new T.Group();
        pivot.add(model);
        pivot.rotation.y = T.MathUtils.degToRad(yaw);
        pivot.rotation.x = T.MathUtils.degToRad(pitch);
        scene.add(pivot);
        pivot.updateMatrixWorld(true);

        const box = new T.Box3().setFromObject(pivot);
        const center = box.getCenter(new T.Vector3());
        const size = box.getSize(new T.Vector3());
        const camera = new T.PerspectiveCamera(24, 960 / 1120, 0.01, 50);
        const maxDim = Math.max(size.x / (960 / 1120), size.y, 0.2);
        const dist = (maxDim * 1.18) / (2 * Math.tan(T.MathUtils.degToRad(camera.fov) / 2)) + size.z / 2;
        camera.position.set(center.x, center.y, center.z + dist);
        camera.lookAt(center);
        renderer.render(scene, camera);
        const out = renderer.domElement.toDataURL('image/png');
        renderer.dispose();
        return out;
      }, { modelName: job.name, yaw: job.yaw, pitch: job.pitch });

      const rawPng = path.join(tmp, `${job.name}.png`);
      fs.writeFileSync(rawPng, Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64'));
      shots[job.name] = rawPng;
    }
  } finally {
    await browser.close();
  }

  const py = spawnSync('python', ['-c', `
import json, sys
from PIL import Image
shots, out_dir = json.loads(sys.argv[1]), sys.argv[2]
for name, png in shots.items():
    im = Image.open(png).convert('RGBA')
    box = im.getbbox()
    if not box:
        raise SystemExit('封面为空: ' + name)
    im = im.crop(box)
    W, H = 720, 920
    im.thumbnail((W - 84, H - 84), Image.LANCZOS)
    canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    canvas.paste(im, ((W - im.width) // 2, (H - im.height) // 2))
    out_path = out_dir + '/' + name + '-cover.png'
    canvas.save(out_path, 'PNG', optimize=True)
    print(name, canvas.size, im.size)
`, JSON.stringify(shots), OUT_DIR], { encoding: 'utf8' });

  process.stdout.write(py.stdout || '');
  process.stderr.write(py.stderr || '');
  if (py.status !== 0) throw new Error('cover generation failed');
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
