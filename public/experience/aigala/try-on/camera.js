import {guardPreview} from '../../../library/preview-input.js';
import { defaultAigala, parseAigala } from '../model.js';
import { resolveArTarget, trackNecklacePose } from './tracker.js';
import { disposeArRuntime, getArDetector, onArProgress, prefetchArRuntime, prewarmArDetectors } from '../../ar-runtime.js';

const $ = s => document.querySelector(s);
const video = $('video');
const canvas = $('canvas');
const cameraBtn = $('#camera');
const swapBtn = $('#switch-camera');
const statusEl = $('#status');
const stageEl = $('#stage');
const scaleOutEl = $('#scale-val');

let mode = 'auto'; // 'auto' | 'necklace' | 'pinch'
let scaleMult = 1.0;
let session = null;
let ar = null;
let initialized = false;
let standbyRaf = 0;
let stopProgress = null;
// 识别器跨摄像头开关复用，不随会话销毁。
const detectors = { hand: null, pose: null };

// 页面一打开就预热：肩颈模型优先，手势模型排在其后，
// 用户点下按钮时通常已经就绪，不必再等十几 MB 下载。
prefetchArRuntime(['pose', 'hand']);
prewarmArDetectors(['pose']).then(() => prewarmArDetectors(['hand']));

function setStatus(text) {
  if (statusEl.textContent !== text) statusEl.textContent = text;
}

function watchProgress() {
  stopProgress?.();
  stopProgress = onArProgress(value => {
    if (value < 1) setStatus(`正在准备识别模型… ${Math.round(value * 100)}%`);
  });
}

function requestDetector(kind) {
  if (detectors[kind]) return;
  getArDetector(kind).then(detector => { detectors[kind] = detector; }).catch(() => {});
}

function setMode(next) {
  mode = ['auto', 'necklace', 'pinch'].includes(next) ? next : 'auto';
  document.querySelectorAll('[data-ar-mode]').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.arMode === mode));
  });
}

function adjustScale(delta) {
  scaleMult = Math.max(0.75, Math.min(1.45, Math.round((scaleMult + delta) * 100) / 100));
  if (ar) scaleMult = ar.setUserScale(scaleMult);
  if (scaleOutEl) scaleOutEl.textContent = `${scaleMult.toFixed(1)}×`;
}

function setCameraButton(on) {
  const label = on ? '关闭摄像头' : '开启摄像头';
  cameraBtn.title = label;
  cameraBtn.setAttribute('aria-label', label);
  cameraBtn.setAttribute('aria-pressed', String(on));
}

function runStandbyLoop() {
  cancelAnimationFrame(standbyRaf);
  if (session || !ar) return;
  const tick = now => {
    if (session || !ar) return;
    ar.stepPreview(null, false, now);
    standbyRaf = requestAnimationFrame(tick);
  };
  standbyRaf = requestAnimationFrame(tick);
}

function stop(msg = '轻点开启摄像头，可当项链试戴或用手捏住拎起') {
  const old = session;
  session = null;
  stopProgress?.();
  stopProgress = null;
  if (old) {
    cancelAnimationFrame(old.frame);
    old.stream?.getTracks().forEach(t => t.stop());
  }
  video.pause();
  video.srcObject = null;
  stageEl.classList.remove('live');
  swapBtn.hidden = true;
  setCameraButton(false);
  setStatus(msg);
  runStandbyLoop();
}

async function start(deviceId) {
  if (!navigator.mediaDevices?.getUserMedia) {
    stop('请在支持摄像头的浏览器中通过 HTTPS 或 localhost 打开。');
    return;
  }
  cancelAnimationFrame(standbyRaf);
  const live = {};
  session = live;
  setCameraButton(true);
  setStatus('等待镜头权限…');

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { width: { ideal: 960 }, height: { ideal: 720 }, ...(deviceId ? { deviceId: { exact: deviceId } } : {}) },
    });
    if (session !== live) { stream.getTracks().forEach(t => t.stop()); return; }
    live.stream = stream;
    const track = stream.getVideoTracks()[0];
    const settings = track.getSettings();
    track.addEventListener('ended', () => { if (session === live) stop('镜头已断开，轻点重试。'); }, { once: true });
    const mirror = settings.facingMode ? settings.facingMode === 'user' : !/back|rear|后置/i.test(track.label);

    navigator.mediaDevices.enumerateDevices?.().then(devices => {
      const cams = devices.filter(d => d.kind === 'videoinput' && d.deviceId);
      const idx = cams.findIndex(d => d.deviceId === settings.deviceId || d.label === track.label);
      if (session === live && idx >= 0 && cams.length > 1) {
        live.next = cams[(idx + 1) % cams.length].deviceId;
        swapBtn.hidden = false;
      }
    }).catch(() => {});

    video.srcObject = stream;
    video.classList.toggle('mirror', mirror);
    await video.play();
    if (session !== live) return;

    stageEl.classList.add('live');
    setStatus('正在准备识别模型…');
    watchProgress();

    // 主模型先就绪就先出画面，另一个在后台补；手势模型没到之前捏起模式暂不可用。
    const primary = mode === 'pinch' ? 'hand' : 'pose';
    try {
      detectors[primary] = await getArDetector(primary);
    } catch {
      if (session === live) stop('识别模型未能载入，轻点重试。');
      return;
    }
    if (session !== live) return;
    stopProgress?.();
    stopProgress = null;
    requestDetector(primary === 'pose' ? 'hand' : 'pose');

    let lastVideoTime = -1;
    let lastDetectTime = -Infinity;
    let lastSeen = -Infinity;
    let target = null;

    function frame(now) {
      if (session !== live) return;
      try {
        if (now - lastSeen > 480) target = null;
        if (mode !== 'necklace') requestDetector('hand');
        if (mode !== 'pinch') requestDetector('pose');
        if (video.readyState >= 2 && video.currentTime !== lastVideoTime && now - lastDetectTime >= 24) {
          const dt = Number.isFinite(lastDetectTime) ? (now - lastDetectTime) / 1000 : 1 / 30;
          lastVideoTime = video.currentTime;
          lastDetectTime = now;
          const w = canvas.clientWidth;
          const h = canvas.clientHeight;
          const vw = video.videoWidth;
          const vh = video.videoHeight;

          const handRes = mode === 'necklace' || !detectors.hand ? null : detectors.hand.detectForVideo(video, now);
          const poseRes = mode === 'pinch' || !detectors.pose ? null : detectors.pose.detectForVideo(video, now);

          const hands = handRes?.landmarks?.map((uv, i) => ({
            uv,
            world: handRes.worldLandmarks?.[i],
            handedness: handRes.handedness?.[i]?.[0],
          })) || [];
          const pose = poseRes?.landmarks?.[0]
            ? trackNecklacePose(poseRes.landmarks[0], poseRes.worldLandmarks?.[0], vw, vh, w, h, mirror)
            : null;

          const next = resolveArTarget({ mode, hands, pose, vw, vh, width: w, height: h, mirror, prev: target, dt });
          if (next) {
            target = next;
            lastSeen = now;
          }
        }

        ar.stepPreview(target, true, now);
        if (target?.kind === 'pinch') {
          setStatus('已捏住拎起 · 左右晃动或捻转指尖可带动流苏摆动');
        } else if (target?.kind === 'necklace') {
          setStatus(mode === 'auto' ? '项链佩戴中 · 轻触屏幕可拨动，捏指可拎上手' : '项链试戴中 · 轻触或拖转挂件可拨动');
        } else if (mode === 'pinch') {
          setStatus(detectors.hand ? '将手伸入画面，拇指与食指轻捏即可拎起挂件' : '手势识别模型准备中，稍候即可捏起挂件');
        } else if (mode === 'necklace') {
          setStatus('请露出双肩与颈部，以固定挂绳位置');
        } else {
          setStatus(detectors.hand ? '请露出肩颈作项链佩戴，或捏起指尖拎起挂件' : '请露出肩颈作项链佩戴（手势模型准备中）');
        }
        live.frame = requestAnimationFrame(frame);
      } catch {
        stop('识别中断，轻点重新开启。');
      }
    }

    live.frame = requestAnimationFrame(frame);
  } catch (error) {
    if (session !== live) return;
    const msgMap = {
      NotAllowedError: '请在浏览器允许摄像头权限，然后重试。',
      NotFoundError: '未检测到可用摄像头。',
      NotReadableError: '摄像头正被其他应用占用。',
    };
    stop(msgMap[error.name] || '镜头或识别模型未能启动，轻点重试。');
  }
}

async function init(rawDesign, autostart) {
  if (initialized) return;
  initialized = true;
  try {
    const design = parseAigala(rawDesign);
    // three 有 2MB 多，静态引入会挡在识别模型预热前面；改成按需加载，
    // 页面一打开就能开始拉模型，渲染器晚一点到位不影响开摄像头。
    const { createAigalaArRenderer } = await import('./ar-stage.js');
    ar?.dispose();
    ar = createAigalaArRenderer(canvas, design);
    ar.setUserScale(scaleMult);
    cameraBtn.disabled = false;
    runStandbyLoop();
    if (autostart && !document.hidden) void start();
  } catch {
    setStatus('挂件图纸无效，请返回工坊重新打开。');
  }
}

function back() {
  stop();
  ar?.dispose();
  ar = null;
  if (parent !== window) parent.postMessage('aigala:close', location.origin);
  else location.href = '/#/experience/aigala';
}

// Interactive horizontal drag spin & tap flick both before and during live AR
guardPreview(stageEl);
let dragging = false;
let lastX = 0;
let startX = 0;
stageEl.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !e.isPrimary || e.target.closest('header, .dock')) return;
  stageEl.setPointerCapture(e.pointerId);
  dragging = true;
  lastX = e.clientX;
  startX = e.clientX;
});
stageEl.addEventListener('pointermove', e => {
  if (!dragging || !ar) return;
  const dx = e.clientX - lastX;
  lastX = e.clientX;
  ar.addDragSpin((dx * Math.PI * 2) / Math.max(240, canvas.clientWidth));
});
const endDrag = e => {
  if (!dragging) return;
  dragging = false;
  if (e.type === 'pointerup' && Math.abs(e.clientX - startX) < 6) ar?.flick();
};
stageEl.addEventListener('pointerup', endDrag);
stageEl.addEventListener('pointercancel', endDrag);
stageEl.addEventListener('lostpointercapture', endDrag);

document.querySelectorAll('[data-ar-mode]').forEach(btn => {
  btn.addEventListener('click', () => setMode(btn.dataset.arMode));
});
document.querySelectorAll('[data-ar-scale]').forEach(btn => {
  btn.addEventListener('click', () => adjustScale(Number(btn.dataset.arScale) * 0.1));
});
$('#back').onclick = back;
cameraBtn.onclick = () => (session ? stop() : void start());
swapBtn.onclick = () => {
  const id = session?.next;
  if (id) {
    stop('正在切换摄像头…');
    void start(id);
  }
};
addEventListener('keydown', e => { if (e.key === 'Escape') back(); });
addEventListener('pagehide', () => { stop(); disposeArRuntime(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && session) stop(); });

if (parent === window) {
  void init(defaultAigala(), false);
} else {
  addEventListener('message', event => {
    if (event.origin === location.origin && event.source === parent && event.data?.type === 'aigala:design') {
      void init(event.data.design, true);
    }
  });
  parent.postMessage('aigala:ready', location.origin);
}
