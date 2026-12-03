import * as THREE from '../../vendor/three/build/three.module.js';
import {GLTFLoader} from '../../vendor/three/addons/loaders/GLTFLoader.js';

const defaultModel = '/assets/models/lhasa_ensemble.glb';

function release(model) {
  const resources = new Set();
  model.traverse(node => {
    if (node.geometry) resources.add(node.geometry);
    if (node.skeleton) resources.add(node.skeleton);
    for (const material of [node.material].flat().filter(Boolean)) {
      resources.add(material);
      for (const value of Object.values(material)) {
        if (value?.isTexture) resources.add(value);
      }
    }
  });
  for (const resource of resources) {
    if (resource.isTexture) resource.source?.data?.close?.();
    resource.dispose();
  }
}

export function createFigureView(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
  camera.position.z = 10;
  const pivot = new THREE.Group();
  scene.add(pivot, new THREE.HemisphereLight(0xfffaf0, 0xb4aea2, 2));
  const stamp = document.createElement('canvas');
  stamp.width = stamp.height = 64;
  const ink = stamp.getContext('2d');
  const gradient = ink.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'rgba(38,31,24,.34)');
  gradient.addColorStop(1,'rgba(38,31,24,0)');
  ink.fillStyle = gradient;
  ink.fillRect(0,0,64,64);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1,1),
    new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(stamp), transparent:true, depthWrite:false, side:THREE.DoubleSide}));
  shadow.rotation.x = -Math.PI/2;
  shadow.position.y = -.002;
  pivot.add(shadow);
  const up = new THREE.Vector3(0,1,0), normal = new THREE.Vector3();
  const light = new THREE.DirectionalLight(0xfff2dd, 2.4);
  light.position.set(-2, 3, 4);
  scene.add(light);
  let generation = 0, model = null, width = 0, height = 0, footprint = 1;

  async function load() {
    const ticket = ++generation;
    const {scene: next} = await new GLTFLoader().loadAsync(defaultModel);
    if (ticket !== generation) { release(next); return false; }
    const box = new THREE.Box3().setFromObject(next, true);
    const size = box.getSize(new THREE.Vector3());
    if (!(size.y > 0 && Math.max(size.x,size.z) > 0) || !Number.isFinite(size.length())) {
      release(next);
      throw new Error('角色没有可显示的立体模型。');
    }
    const center = box.getCenter(new THREE.Vector3());
    const group = new THREE.Group();
    group.scale.setScalar(1 / size.y);
    next.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));
    group.add(next);
    if (model) { pivot.remove(model); release(model); }
    model = group;
    footprint = Math.max(size.x,size.z)/size.y;
    shadow.scale.setScalar(footprint);
    pivot.add(model);
    return true;
  }
  function draw(pose, yaw) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (width !== w || height !== h) {
      renderer.setSize(w, h, false);
      width = w; height = h;
    }
    if (!pose || !model) { renderer.clear(); return; }
    const {x,y} = pose;
    let size = pose.diameter !== undefined ? pose.diameter/footprint : Math.min(h*.59, w*.75/footprint);
    if (pose.kind==='heart' || pose.kind==='shoulder') size=Math.min(size,Math.max(1,y*.92));
    camera.left = -x / size;
    camera.right = (w - x) / size;
    camera.top = y / size;
    camera.bottom = (y - h) / size;
    camera.updateProjectionMatrix();
    pivot.quaternion.setFromUnitVectors(up,normal.copy(pose.normal));
    model.rotation.y = yaw;
    renderer.render(scene, camera);
  }
  function dispose() {
    generation++;
    if (model) release(model);
    release(shadow);
    renderer.dispose();
  }
  return {load, draw, dispose};
}
