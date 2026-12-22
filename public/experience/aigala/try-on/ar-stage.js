import * as T from '../../../vendor/three/build/three.module.js';
import { computeAigalaLayout } from '../model.js';
import { createAigalaPhysics } from '../physics.js';
import { applyAigalaPhysics, buildAigalaMesh, makeYarnMaterial } from '../mesh.js';

function createDynamicNeckCurve(segments, radialSegs, material) {
  const vertsPerRing = radialSegs + 1;
  const pos = new Float32Array((segments + 1) * vertsPerRing * 3);
  const colors = new Float32Array((segments + 1) * vertsPerRing * 3);
  const uvs = new Float32Array((segments + 1) * vertsPerRing * 2);
  colors.fill(0.92);
  for (let i = 0; i <= segments; i++) {
    const u = (i / segments) * 6;
    for (let j = 0; j <= radialSegs; j++) {
      const k = (i * vertsPerRing + j) * 2;
      uvs[k] = u;
      uvs[k + 1] = j / radialSegs;
    }
  }
  const idx = [];
  for (let i = 0; i < segments; i++) {
    const rowA = i * vertsPerRing;
    const rowB = (i + 1) * vertsPerRing;
    for (let j = 0; j < radialSegs; j++) {
      idx.push(rowA + j, rowB + j, rowB + j + 1, rowA + j, rowB + j + 1, rowA + j + 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new T.BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  const mesh = new T.Mesh(geo, material);
  mesh.frustumCulled = false;

  const p0 = new T.Vector3();
  const p1 = new T.Vector3();
  const tangent = new T.Vector3();
  const normal = new T.Vector3();
  const binormal = new T.Vector3();
  const ref = new T.Vector3(0, 0, 1);

  function updateQuadBezier(ax, ay, cx, cy, bx, by, radiusPx) {
    const attr = geo.attributes.position;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const omt = 1 - t;
      p0.set(
        omt * omt * ax + 2 * omt * t * cx + t * t * bx,
        omt * omt * ay + 2 * omt * t * cy + t * t * by,
        omt * 4,
      );
      tangent.set(
        2 * omt * (cx - ax) + 2 * t * (bx - cx),
        2 * omt * (cy - ay) + 2 * t * (by - cy),
        -4,
      );
      if (tangent.lengthSq() < 1e-6) tangent.set(0, -1, 0);
      tangent.normalize();
      normal.crossVectors(tangent, ref);
      if (normal.lengthSq() < 1e-6) normal.set(1, 0, 0);
      normal.normalize();
      binormal.crossVectors(tangent, normal).normalize();

      for (let j = 0; j <= radialSegs; j++) {
        const a = (j / radialSegs) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        attr.setXYZ(
          i * vertsPerRing + j,
          p0.x + (normal.x * ca + binormal.x * sa) * radiusPx,
          p0.y + (normal.y * ca + binormal.y * sa) * radiusPx,
          p0.z + (normal.z * ca + binormal.z * sa) * radiusPx,
        );
      }
    }
    attr.needsUpdate = true;
    geo.computeVertexNormals();
  }

  return { mesh, updateQuadBezier, geometry: geo };
}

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

  const chestPivot = new T.Group();
  chestPivot.name = 'ArChestPivot';
  const pendantHolder = new T.Group();
  pendantHolder.name = 'ArPendantHolder';
  pendantHolder.add(built.root);
  chestPivot.add(pendantHolder);
  scene.add(chestPivot);

  const neckCordMat = makeYarnMaterial(design.cord.color, 0.96, 0.0018, 1.1);
  const strapLeft = createDynamicNeckCurve(12, 6, neckCordMat);
  const strapRight = createDynamicNeckCurve(12, 6, neckCordMat);
  const neckCordGroup = new T.Group();
  neckCordGroup.add(strapLeft.mesh, strapRight.mesh);
  neckCordGroup.visible = false;
  scene.add(neckCordGroup);

  let userScale = 1.0;
  let manualDeltaYaw = 0;
  let lastTime = performance.now();
  let prevVx = 0;
  let prevVy = 0;

  // Fluid secondary pendulum & chest drape spring state (pixel/radian units)
  const pend = {
    swayX: 0,
    swayVelX: 0,
    bobY: 0,
    bobVelY: 0,
    ang: 0,
    angVel: 0,
    elapsed: 0,
  };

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
    pend.elapsed += dt;
    const { w, h } = resizeIfNeeded();

    let deltaYaw = manualDeltaYaw;
    manualDeltaYaw = 0;

    if (!target) {
      if (live) {
        renderer.clear();
        return;
      }
      built.rig.anchorGroup.visible = true;
      built.rig.topCordLeft.mesh.visible = true;
      built.rig.topCordRight.mesh.visible = true;
      for (const b of built.rig.topCordBeads) b.mesh.visible = true;
      const totalM = Math.max(0.18, layout.totalHeightCm * 0.01);
      const pxPerM = Math.min((h * 0.66) / totalM, (w * 0.72) / Math.max(0.14, (layout.rxCm * 2 + 4.5) * 0.01)) * userScale;
      chestPivot.position.set(0, totalM * pxPerM * 0.45, 0);
      chestPivot.rotation.set(0, 0, 0);
      pendantHolder.scale.setScalar(pxPerM);
      pendantHolder.position.set(0, 0, 0);
      neckCordGroup.visible = false;
      const snap = physics.step(dt, { mode: 'manual', deltaYaw });
      applyAigalaPhysics(built.rig, snap, dt);
      renderer.render(scene, camera);
      return;
    }

    const scalePxPerM = Math.max(200, target.pxPerMeter) * userScale;
    pendantHolder.scale.setScalar(scalePxPerM);

    // Acceleration impulses from wearer / hand motion
    const ax = (target.vx - prevVx) / Math.max(0.016, dt);
    const ay = (target.vy - prevVy) / Math.max(0.016, dt);
    prevVx = target.vx;
    prevVy = target.vy;

    const swingImp = T.MathUtils.clamp(-ax / Math.max(420, scalePxPerM) * 0.055, -2.2, 2.2);
    if (Math.abs(swingImp) > 0.025) {
      physics.impulse({ swingZ: swingImp, torque: swingImp * 0.55 });
    }
    deltaYaw += target.deltaYaw || 0;

    if (target.kind === 'pinch') {
      built.rig.anchorGroup.visible = true;
      built.rig.topCordLeft.mesh.visible = true;
      built.rig.topCordRight.mesh.visible = true;
      for (const b of built.rig.topCordBeads) b.mesh.visible = true;
      neckCordGroup.visible = false;

      pend.swayVelX += (-52 * pend.swayX - 9 * pend.swayVelX - ax * 0.04) * dt;
      pend.swayX = T.MathUtils.clamp(pend.swayX + pend.swayVelX * dt, -14, 14);
      pend.angVel += (-38 * pend.ang - 6.5 * pend.angVel + ax * 0.0008) * dt;
      pend.ang = T.MathUtils.clamp(pend.ang + pend.angVel * dt, -0.35, 0.35);

      chestPivot.position.set(target.x - w * 0.5 + pend.swayX * 0.25, h * 0.5 - target.y, 0);
      chestPivot.rotation.set(0, 0, pend.ang * 0.45);
      pendantHolder.position.set(0, 0, 0);
    } else {
      // Necklace mode: dynamic fluid chest pendulum suspended from V-straps
      built.rig.anchorGroup.visible = false;
      built.rig.topCordLeft.mesh.visible = false;
      built.rig.topCordRight.mesh.visible = false;
      for (const b of built.rig.topCordBeads) b.mesh.visible = false;

      const neckX = target.x - w * 0.5;
      const neckY = h * 0.5 - target.y;
      const cordDropM = clampVal(0.095 + design.cord.length * 0.0055, 0.11, 0.20);
      const dropPx = Math.min(h * 0.34, Math.max(target.neckRadius * 0.85, cordDropM * scalePxPerM));
      const baseApexX = neckX + Math.sin(target.roll || 0) * dropPx * 0.28;
      const baseApexY = neckY - dropPx;

      // Secondary pendulum driven by neck acceleration, shoulder tilt, & natural breathing rhythm
      const targetSwayX = Math.sin(target.roll || 0) * 10 + Math.sin(pend.elapsed * 1.4) * 1.1;
      const targetAng = T.MathUtils.clamp(-(target.roll || 0) * 0.35, -0.26, 0.26);
      pend.swayVelX += (28 * (targetSwayX - pend.swayX) - 5.2 * pend.swayVelX - ax * 0.055) * dt;
      pend.swayX = T.MathUtils.clamp(pend.swayX + pend.swayVelX * dt, -36, 36);

      pend.bobVelY += (-42 * pend.bobY - 6.8 * pend.bobVelY + ay * 0.035) * dt;
      pend.bobY = T.MathUtils.clamp(pend.bobY + pend.bobVelY * dt, -14, 14);

      pend.angVel += (32 * (targetAng - pend.ang) - 5.4 * pend.angVel + ax * 0.00055) * dt;
      pend.ang = T.MathUtils.clamp(pend.ang + pend.angVel * dt, -0.34, 0.34);

      const liveApexX = baseApexX + pend.swayX;
      const liveApexY = baseApexY + pend.bobY + Math.abs(pend.swayX) * 0.08;

      chestPivot.position.set(liveApexX, liveApexY, 0);
      chestPivot.rotation.set(0.06, 0, pend.ang);
      pendantHolder.position.set(0, layout.cordLenM * scalePxPerM, 0);

      const cl = target.collarL
        ? { x: target.collarL.x - w * 0.5, y: h * 0.5 - target.collarL.y }
        : { x: neckX - target.neckRadius * 0.68, y: neckY + target.neckRadius * 0.16 };
      const cr = target.collarR
        ? { x: target.collarR.x - w * 0.5, y: h * 0.5 - target.collarR.y }
        : { x: neckX + target.neckRadius * 0.68, y: neckY + target.neckRadius * 0.16 };

      // Graceful curved catenary drape from both sides of the collarbone into the moving pendant apex
      const cordRadPx = Math.max(1.25, (design.cord.thickness * 0.5 * 0.01) * scalePxPerM * 0.95);
      const midLX = (cl.x + liveApexX) * 0.5 + (liveApexX - cl.x) * 0.14;
      const midLY = (cl.y + liveApexY) * 0.5 - dropPx * 0.08;
      const midRX = (cr.x + liveApexX) * 0.5 + (liveApexX - cr.x) * 0.14;
      const midRY = (cr.y + liveApexY) * 0.5 - dropPx * 0.08;

      neckCordGroup.visible = true;
      strapLeft.updateQuadBezier(cl.x, cl.y, midLX, midLY, liveApexX, liveApexY, cordRadPx);
      strapRight.updateQuadBezier(cr.x, cr.y, midRX, midRY, liveApexX, liveApexY, cordRadPx);
    }

    const snap = physics.step(dt, { mode: 'manual', deltaYaw });
    applyAigalaPhysics(built.rig, snap, dt);
    renderer.render(scene, camera);
  }

  function addDragSpin(rad) {
    manualDeltaYaw += rad;
  }

  function setUserScale(next) {
    userScale = clampVal(Number(next) || 1.0, 0.75, 1.45);
    return userScale;
  }

  function flick() {
    physics.impulse({ torque: 7.2, swingX: 0.45, swingZ: 1.5 });
    pend.swayVelX += 65;
    pend.angVel += 1.4;
  }

  function dispose() {
    built.dispose();
    strapLeft.geometry.dispose();
    strapRight.geometry.dispose();
    neckCordMat.dispose();
    renderer.dispose();
  }

  return { stepPreview, addDragSpin, setUserScale, flick, dispose };
}

function clampVal(n, min, max) {
  return Math.max(min, Math.min(max, n));
}
