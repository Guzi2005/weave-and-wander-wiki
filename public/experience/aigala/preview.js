import * as T from '../../vendor/three/build/three.module.js';
import { OrbitControls } from '../../vendor/three/addons/controls/OrbitControls.js';
import { computeAigalaLayout } from './model.js';
import { createAigalaPhysics } from './physics.js';
import { applyAigalaPhysics, buildAigalaMesh } from './mesh.js';

export function ensureRunYuanFont() {
  if (typeof document === 'undefined') return;
  const existing = [...document.querySelectorAll('link[rel="stylesheet"]')];
  if (existing.some(link => /article-reading|runyuan/.test(link.getAttribute('href') || ''))) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = document.querySelector('meta[name="ww-reading-css"]')?.content || '/library/article-reading.css';
  document.head.append(link);
}

export function openAigalaArDialog(getDesign, signal) {
  if (typeof document === 'undefined') return null;
  const existing = document.querySelector('dialog.ag-ar-dialog');
  if (existing) return existing;
  const dialog = document.createElement('dialog');
  dialog.className = 'ag-ar-dialog';
  dialog.setAttribute('aria-label', '德昂族爱情之眼 AR 试戴');
  const frame = document.createElement('iframe');
  frame.title = '德昂族爱情之眼 AR 试戴';
  frame.allow = 'camera';
  frame.src = '/experience/aigala/try-on/';
  const ac = new AbortController();
  const close = () => {
    ac.abort();
    signal?.removeEventListener('abort', close);
    if (dialog.open) dialog.close();
    dialog.remove();
  };
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== frame.contentWindow) return;
    if (event.data === 'aigala:ready') {
      const payload = typeof getDesign === 'function' ? getDesign() : getDesign;
      frame.contentWindow.postMessage({ type: 'aigala:design', design: payload }, location.origin);
    } else if (event.data === 'aigala:close') {
      close();
    }
  }, { signal: ac.signal });
  signal?.addEventListener('abort', close, { once: true });
  dialog.addEventListener('cancel', e => {
    e.preventDefault();
    close();
  }, { signal: ac.signal });
  dialog.append(frame);
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

export function mountAigalaPreview(host, initialDesign, options = {}) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label', '德昂族爱情之眼三维物理预览，左右拖动拨转悬轴，滚轮缩放');
  host.replaceChildren(canvas);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30, 1, 0.01, 20);
  const orbit = new OrbitControls(camera, canvas);
  orbit.enableDamping = true;
  orbit.enablePan = true;
  orbit.minAzimuthAngle = 0;
  orbit.maxAzimuthAngle = 0;
  orbit.minPolarAngle = 0.25;
  orbit.maxPolarAngle = Math.PI - 0.25;
  orbit.minDistance = 0.14;
  orbit.maxDistance = 2.4;

  const hemi = new T.HemisphereLight(0xfff9ee, 0x4b5c58, 2.0);
  const key = new T.DirectionalLight(0xfff2dc, 2.5);
  key.position.set(1.2, 2.0, 2.4);
  const fill = new T.DirectionalLight(0xc2dde8, 1.3);
  fill.position.set(-1.6, 0.8, 1.4);
  const rim = new T.DirectionalLight(0xffdfb8, 1.4);
  rim.position.set(-0.4, 1.4, -2.2);
  scene.add(hemi, key, fill, rim);

  const lights = [hemi, key, fill, rim].map(light => ({
    light, color: light.color.clone(), strength: light.intensity,
  }));
  const ground = hemi.groundColor.clone();
  function setEnvironment({ background, tint, intensity }) {
    const filter = new T.Color(tint);
    host.style.background = background || '';
    for (const { light, color, strength } of lights) {
      light.color.copy(color).multiply(filter);
      light.intensity = strength * intensity / 100;
    }
    hemi.groundColor.copy(ground).multiply(filter);
    dirty = true;
  }

  let design = initialDesign;
  let layout = computeAigalaLayout(design);
  let physics = createAigalaPhysics(design);
  let built = buildAigalaMesh(design);
  // Flip the view independently of the physical twist, including during edits.
  const display = new T.Group();
  display.add(built.root);
  scene.add(display);

  let spinMode = options.spinMode || 'manual'; // 'manual' | 'spin' | 'oscillate' | 'breeze'
  let spinRadPerSec = T.MathUtils.degToRad(options.spinDegPerSec ?? 0);
  let pendingDeltaYaw = 0;
  let backdrop = options.backdrop || 'studio';
  let disposed = false;
  let dirty = true;
  let rafId = 0;
  let lastTime = performance.now();
  let lastTelemetryTime = 0;

  function applyBackdrop() {
    host.dataset.backdrop = backdrop;
  }
  applyBackdrop();

  let pendingRefit = false;
  function fitCamera(resetTarget = true) {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) {
      pendingRefit ||= resetTarget;
      return;
    }
    resetTarget ||= pendingRefit;
    pendingRefit = false;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const fovRad = T.MathUtils.degToRad(camera.fov);
    // 'diamond' frames the wound eye itself so the individual coils stay readable;
    // 'full' keeps the whole pendant (cord, eye, tails) in view for the workshop.
    if (options.framing === 'diamond') {
      const focusM = Math.max(0.1, (layout.ryCm * 2 + 3.4) * 0.01);
      const focusW = Math.max(0.1, (layout.rxCm * 2 + 3.4) * 0.01);
      const dist = Math.max(
        focusM / (2 * Math.tan(fovRad * 0.5)),
        focusW / (2 * Math.tan(fovRad * 0.5) * Math.max(0.45, camera.aspect)),
        0.16,
      );
      if (resetTarget) {
        orbit.target.set(0, layout.eyeCenterY, 0);
        camera.position.set(0, layout.eyeCenterY + 0.012, dist);
        orbit.update();
      }
      dirty = true;
      return;
    }
    const totalM = Math.max(0.18, layout.totalHeightCm * 0.01);
    const widthM = Math.max(0.14, (layout.rxCm * 2 + 4.5) * 0.01);
    const distY = (totalM * 1.24) / (2 * Math.tan(fovRad * 0.5));
    const distX = (widthM * 1.35) / (2 * Math.tan(fovRad * 0.5) * Math.max(0.45, camera.aspect));
    // Keep the WebGL surface edge-to-edge. Change only the projection when
    // floating controls move, preserving the user's orbit and zoom distance.
    const frame = options.frame;
    const dist = frame ? Math.max(distY, .34) : Math.max(distY, distX, .34);
    if (frame) {
      const fw = Math.max(1, frame.clientWidth), fh = Math.max(1, frame.clientHeight);
      const offsetX = frame === host ? 0 : (w - fw) / 2 - frame.offsetLeft;
      const offsetY = frame === host ? 0 : (h - fh) / 2 - frame.offsetTop;
      camera.zoom = dist * 2 * Math.tan(fovRad / 2) / h * Math.min(fh / (totalM * 1.11), fw / (widthM * 1.12));
      camera.setViewOffset(w, h, offsetX, offsetY, w, h);
    }
    if (resetTarget) {
      orbit.target.set(0, -totalM * 0.48, 0);
      camera.position.set(0, -totalM * 0.44, dist);
      orbit.update();
    }
    dirty = true;
  }

  const resize = new ResizeObserver(entries => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    if (entries.some(entry => entry.target === host)) renderer.setSize(w, h, false);
    fitCamera(false);
    dirty = true;
  });
  resize.observe(host);
  if (options.frame && options.frame !== host) resize.observe(options.frame);
  if (host.clientWidth && host.clientHeight) {
    renderer.setSize(host.clientWidth, host.clientHeight, false);
  }
  fitCamera(true);

  const pointers = new Map();
  let tapInfo = null;
  const ac = new AbortController();
  const { signal } = ac;

  orbit.addEventListener('change', () => { dirty = true; });

  canvas.addEventListener('pointerdown', e => {
    if (e.button === 0) {
      pointers.set(e.pointerId, e.clientX);
      tapInfo = e.isPrimary ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
    }
  }, { signal });

  canvas.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    const prevX = pointers.get(e.pointerId);
    const dx = e.clientX - prevX;
    pointers.set(e.pointerId, e.clientX);
    if (tapInfo?.id === e.pointerId && Math.hypot(e.clientX - tapInfo.x, e.clientY - tapInfo.y) > 5) {
      tapInfo = null;
    }
    if (pointers.size === 1 && !e.ctrlKey && !e.shiftKey && !e.metaKey) {
      const delta = (dx * Math.PI * 2) / Math.max(240, canvas.clientWidth);
      pendingDeltaYaw += delta;
      dirty = true;
    }
  }, { signal });

  const endPointer = e => {
    pointers.delete(e.pointerId);
    if (e.type === 'pointerup' && tapInfo?.id === e.pointerId) {
      const dir = (e.clientX / Math.max(1, canvas.clientWidth) - 0.5) >= 0 ? -1 : 1;
      physics.impulse({ torque: dir * 6.2, swingX: 0.35, swingZ: dir * 1.0 });
      dirty = true;
    }
    if (tapInfo?.id === e.pointerId) tapInfo = null;
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, endPointer, { signal });
  }

  function frameLoop(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(frameLoop);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    const deltaYaw = pendingDeltaYaw;
    pendingDeltaYaw = 0;

    const activeMode = Math.abs(deltaYaw) > 1e-6 ? 'manual' : spinMode;
    const snap = physics.step(dt, {
      mode: activeMode,
      angularVelocity: spinRadPerSec,
      deltaYaw,
    });
    applyAigalaPhysics(built.rig, snap, dt);

    if (snap.moving || Math.abs(deltaYaw) > 1e-6) dirty = true;
    orbit.update();

    if (dirty) {
      dirty = false;
      renderer.render(scene, camera);
    }

    if (options.onTelemetry && now - lastTelemetryTime > 85) {
      lastTelemetryTime = now;
      const maxFlare = snap.tails.reduce((m, t) => Math.max(m, t.tasselFlare || 0), 0);
      options.onTelemetry({
        omegaDeg: Math.round(T.MathUtils.radToDeg(snap.omega)),
        diamondOmegaDeg: Math.round(T.MathUtils.radToDeg(snap.diamondOmega)),
        twistLagDeg: Math.round(T.MathUtils.radToDeg(snap.twistLag)),
        cordTurns: Number(((snap.twistLag || 0) / (Math.PI * 2)).toFixed(2)),
        maxFlare: Math.round(maxFlare * 100),
        moving: snap.moving,
      });
    }
  }
  rafId = requestAnimationFrame(frameLoop);

  function updateDesign(nextDesign, { refit = false } = {}) {
    design = nextDesign;
    const prevHeight = layout.totalHeightCm;
    layout = computeAigalaLayout(design);
    built.dispose();
    built = buildAigalaMesh(design);
    display.add(built.root);
    physics.setDesign(design);
    applyAigalaPhysics(built.rig, physics.snapshot());
    const reset = refit || Math.abs(layout.totalHeightCm - prevHeight) > 2.5;
    if (reset || options.frame) fitCamera(reset);
    dirty = true;
  }

  function setSpin({ mode, degPerSec } = {}) {
    if (mode !== undefined) spinMode = mode;
    if (degPerSec !== undefined && Number.isFinite(Number(degPerSec))) {
      spinRadPerSec = T.MathUtils.degToRad(Number(degPerSec));
    }
    dirty = true;
  }

  function flick(vec = { torque: 7.5, swingX: 0.6, swingZ: 1.4 }) {
    physics.impulse(vec);
    dirty = true;
  }

  function setPhysicsParams(patch) {
    physics.setParams(patch);
    dirty = true;
  }

  function setBackdrop(theme) {
    backdrop = ['studio', 'paper'].includes(theme) ? theme : 'studio';
    applyBackdrop();
    dirty = true;
  }

  function resetView() {
    display.rotation.y = 0;
    fitCamera(true);
  }

  function flip() {
    display.rotation.y = display.rotation.y ? 0 : Math.PI;
    dirty = true;
  }

  function resetPhysics() {
    spinMode = 'manual';
    spinRadPerSec = 0;
    physics.reset();
    applyAigalaPhysics(built.rig, physics.snapshot());
    dirty = true;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(rafId);
    ac.abort();
    resize.disconnect();
    orbit.dispose();
    built.dispose();
    renderer.dispose();
    host.replaceChildren();
  }

  return {
    updateDesign,
    setSpin,
    flick,
    setPhysicsParams,
    setBackdrop,
    setEnvironment,
    flip,
    resetView,
    resetPhysics,
    dispose,
  };
}
