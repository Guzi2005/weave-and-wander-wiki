import * as T from '../../../vendor/three/build/three.module.js';
import { computeAigalaLayout } from '../model.js';
import { createAigalaPhysics } from '../physics.js';
import { applyAigalaPhysics, buildAigalaMesh } from '../mesh.js';

export function createAigalaArRenderer(canvas, design) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, -2400, 2400);
  camera.position.set(0, 0, 600);

  const hemi = new T.HemisphereLight(0xfff9ee, 0x4b5c58, 2.05);
  const key = new T.DirectionalLight(0xfff2dc, 2.4);
  key.position.set(1.2, 2.0, 2.4);
  const fill = new T.DirectionalLight(0xc2dde8, 1.25);
  fill.position.set(-1.6, 0.8, 1.4);
  const rim = new T.DirectionalLight(0xffdfb8, 1.35);
  rim.position.set(-0.4, 1.4, -2.2);
  scene.add(hemi, key, fill, rim);

  const layout = computeAigalaLayout(design);
  const physics = createAigalaPhysics(design);
  const built = buildAigalaMesh(design);

  const pendantHolder = new T.Group();
  pendantHolder.name = 'ArPendantHolder';
  pendantHolder.add(built.root);
  scene.add(pendantHolder);

  // V-shaped neck lanyard cords connecting collarbone ends to pendant's top suspension ring
  const neckCordGroup = new T.Group();
  const neckCordMat = new T.MeshStandardMaterial({
    color: new T.Color(design.cord.color),
    roughness: 0.92,
    metalness: 0.0,
  });
  const neckCordGeo = new T.BufferGeometry();
  const neckCordPositions = new Float32Array(12 * 3);
  neckCordGeo.setAttribute('position', new T.BufferAttribute(neckCordPositions, 3));
  const neckLine = new T.Line(neckCordGeo, new T.LineBasicMaterial({ color: new T.Color(design.cord.color) }));
  neckCordGroup.add(neckLine);

  // Use slim 3D cylinders for crisp visible necklace strands
  const strandRadiusPx = Math.max(1.2, design.cord.thickness * 0.5);
  const makeStrap = () => {
    const geo = new T.CylinderGeometry(1, 1, 1, 8);
    const mesh = new T.Mesh(geo, neckCordMat);
    return mesh;
  };
  const strapLeft = makeStrap();
  const strapRight = makeStrap();
  neckCordGroup.add(strapLeft, strapRight);
  neckCordGroup.visible = false;
  neckLine.visible = false;
  scene.add(neckCordGroup);

  const UP = new T.Vector3(0, 1, 0);
  const tmpA = new T.Vector3();
  const tmpB = new T.Vector3();
  const tmpDir = new T.Vector3();
  const tmpMid = new T.Vector3();

  let manualDeltaYaw = 0;
  let lastTime = performance.now();
  let prevVx = 0;

  function placeCylinder(mesh, ax, ay, bx, by, radPx) {
    tmpA.set(ax, ay, 0);
    tmpB.set(bx, by, 0);
    tmpDir.subVectors(tmpB, tmpA);
    const len = tmpDir.length();
    if (len < 1) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    tmpMid.copy(tmpA).add(tmpB).multiplyScalar(0.5);
    mesh.position.copy(tmpMid);
    mesh.scale.set(radPx, len, radPx);
    mesh.quaternion.setFromUnitVectors(UP, tmpDir.normalize());
  }

  function resizeIfNeeded() {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      renderer.setSize(w, h, false);
    }
    camera.left = -w * 0.5;
    camera.right = w * 0.5;
    camera.top = h * 0.5;
    camera.bottom = -h * 0.5;
    camera.updateProjectionMatrix();
    return { w, h };
  }

  function stepPreview(target, live = false, now = performance.now()) {
    const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
    lastTime = now;
    const { w, h } = resizeIfNeeded();

    let deltaYaw = manualDeltaYaw;
    manualDeltaYaw = 0;

    if (!target) {
      if (live) {
        renderer.clear();
        return;
      }
      // Static standby preview before camera opens
      built.rig.anchorGroup.visible = true;
      built.rig.topCordLeft.mesh.visible = true;
      built.rig.topCordRight.mesh.visible = true;
      for (const b of built.rig.topCordBeads) b.mesh.visible = true;
      const totalM = Math.max(0.18, layout.totalHeightCm * 0.01);
      const pxPerM = Math.min((h * 0.66) / totalM, (w * 0.72) / Math.max(0.14, (layout.rxCm * 2 + 4.5) * 0.01));
      pendantHolder.visible = true;
      pendantHolder.scale.setScalar(pxPerM);
      pendantHolder.position.set(0, totalM * pxPerM * 0.45, 0);
      neckCordGroup.visible = false;
      const snap = physics.step(dt, { mode: 'manual', deltaYaw });
      applyAigalaPhysics(built.rig, snap);
      renderer.render(scene, camera);
      return;
    }

    pendantHolder.visible = true;
    const scalePxPerM = Math.max(180, target.pxPerMeter);
    pendantHolder.scale.setScalar(scalePxPerM);

    // Inject lateral motion inertia when carrying/wearing
    const ax = (target.vx - prevVx) / Math.max(0.016, dt);
    prevVx = target.vx;
    const swingImp = T.MathUtils.clamp(-ax / Math.max(400, scalePxPerM) * 0.045, -1.6, 1.6);
    if (Math.abs(swingImp) > 0.04) {
      physics.impulse({ swingZ: swingImp, torque: swingImp * 0.45 });
    }
    deltaYaw += target.deltaYaw || 0;

    if (target.kind === 'pinch') {
      built.rig.anchorGroup.visible = true;
      built.rig.topCordLeft.mesh.visible = true;
      built.rig.topCordRight.mesh.visible = true;
      for (const b of built.rig.topCordBeads) b.mesh.visible = true;
      neckCordGroup.visible = false;
      pendantHolder.position.set(target.x - w * 0.5, h * 0.5 - target.y, 0);
    } else {
      // Necklace mode: hide short loop hook and attach V-straps directly to diamond apex at chest height
      built.rig.anchorGroup.visible = false;
      built.rig.topCordLeft.mesh.visible = false;
      built.rig.topCordRight.mesh.visible = false;
      for (const b of built.rig.topCordBeads) b.mesh.visible = false;

      const neckX = target.x - w * 0.5;
      const neckY = h * 0.5 - target.y;
      const dropPx = Math.max(target.neckRadius * 0.55, Math.min(h * 0.16, target.neckRadius * 0.92 + (design.cord.length * 0.0022) * scalePxPerM));
      const apexWorldY = neckY - dropPx;
      pendantHolder.position.set(neckX, apexWorldY + layout.cordLenM * scalePxPerM, 0);

      const collarHalfW = Math.max(24, target.neckRadius * 0.58);
      const collarY = neckY + target.neckRadius * 0.18;
      const radPx = Math.max(1.1, strandRadiusPx * (scalePxPerM * 0.0038));
      neckCordGroup.visible = true;
      placeCylinder(strapLeft, neckX - collarHalfW, collarY, neckX, apexWorldY, radPx);
      placeCylinder(strapRight, neckX + collarHalfW, collarY, neckX, apexWorldY, radPx);
    }

    const snap = physics.step(dt, { mode: 'manual', deltaYaw });
    applyAigalaPhysics(built.rig, snap);
    renderer.render(scene, camera);
  }

  function addDragSpin(rad) {
    manualDeltaYaw += rad;
  }

  function flick() {
    physics.impulse({ torque: 6.2, swingX: 0.45, swingZ: 1.25 });
  }

  function dispose() {
    built.dispose();
    strapLeft.geometry.dispose();
    strapRight.geometry.dispose();
    neckCordMat.dispose();
    neckCordGeo.dispose();
    neckLine.material.dispose();
    renderer.dispose();
  }

  return { stepPreview, addDragSpin, flick, dispose };
}
