import { defaultAigala, parseAigala } from '../model.js';
import { createAigalaArRenderer } from './ar-stage.js';
import { resolveArTarget } from './tracker.js';
import { neckPose } from '../../beads/try-on/neck.js';

const $ = s => document.querySelector(s);
const video = $('video');
const canvas = $('canvas');
const cameraBtn = $('#camera');
const swapBtn = $('#switch-camera');
const statusEl = $('#status');
const stageEl = $('#stage');

let mode = 'auto'; // 'auto' | 'necklace' | 'pinch'
let session = null;
let ar = null;
let initialized = false;
let standbyRaf = 0;

function setStatus(text) {
  if (statusEl.textContent !== text) statusEl.textContent = text;
}

function setMode(next) {
  mode = ['auto', 'necklace', 'pinch'].includes(next) ? next : 'auto';
  document.querySelectorAll('[data-ar-mode]').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.arMode === mode));
  });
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
  if (old) {
    cancelAnimationFrame(old.frame);
    old.stream?.getTracks().forEach(t => t.stop());
    old.handDetector?.close();
    old.poseDetector?.close();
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
    setStatus('正在载入手势与肩颈识别模型…');

    const { FilesetResolver, HandLandmarker, PoseLandmarker } = await import('/vendor/mediapipe/vision_bundle.mjs');
    const wasm = await FilesetResolver.forVisionTasks('/vendor/mediapipe/wasm');
    if (session !== live) return;

    const [handDetector, poseDetector] = await Promise.all([
      HandLandmarker.createFromOptions(wasm, {
        baseOptions: { modelAssetPath: '/vendor/mediapipe/hand_landmarker.task' },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.35,
        minHandPresenceConfidence: 0.35,
        minTrackingConfidence: 0.45,
      }),
      PoseLandmarker.createFromOptions(wasm, {
        baseOptions: { modelAssetPath: '/vendor/mediapipe/pose_landmarker_lite.task' },
        runningMode: 'VIDEO',
        numPoses: 1,
        outputSegmentationMasks: false,
      }),
    ]);

    if (session !== live) {
      handDetector.close();
      poseDetector.close();
      return;
    }
    live.handDetector = handDetector;
    live.poseDetector = poseDetector;

    let lastVideoTime = -1;
    let lastDetectTime = -Infinity;
    let lastSeen = -Infinity;
    let target = null;

    function frame(now) {
      if (session !== live) return;
      try {
        if (now - lastSeen > 320) target = null;
        if (video.readyState >= 2 && video.currentTime !== lastVideoTime && now - lastDetectTime >= 30) {
          const dt = Number.isFinite(lastDetectTime) ? (now - lastDetectTime) / 1000 : 1 / 30;
          lastVideoTime = video.currentTime;
          lastDetectTime = now;
          const w = canvas.clientWidth;
          const h = canvas.clientHeight;
          const vw = video.videoWidth;
          const vh = video.videoHeight;

          const handRes = mode === 'necklace' ? null : handDetector.detectForVideo(video, now);
          const poseRes = mode === 'pinch' ? null : poseDetector.detectForVideo(video, now);

          const hands = handRes?.landmarks?.map((uv, i) => ({
            uv,
            world: handRes.worldLandmarks?.[i],
            handedness: handRes.handedness?.[i]?.[0],
          })) || [];
          const pose = poseRes?.landmarks?.[0]
            ? neckPose(poseRes.landmarks[0], poseRes.worldLandmarks?.[0], vw, vh, w, h)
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
          setStatus(mode === 'auto' ? '项链佩戴中 · 拇指与食指捏合即可拎上手' : '项链试戴中');
        } else if (mode === 'pinch') {
          setStatus('将手伸入画面，拇指与食指轻捏即可拎起挂件');
        } else if (mode === 'necklace') {
          setStatus('请露出双肩与颈部，以固定挂绳位置');
        } else {
          setStatus('请露出肩颈作项链佩戴，或捏起指尖拎起挂件');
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

function init(rawDesign, autostart) {
  if (initialized) return;
  initialized = true;
  try {
    const design = parseAigala(rawDesign);
    ar?.dispose();
    ar = createAigalaArRenderer(canvas, design);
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

// Standby touch/drag interaction on canvas before camera opens
let dragging = false;
let lastX = 0;
let startX = 0;
stageEl.addEventListener('pointerdown', e => {
  if (session || e.button !== 0) return;
  dragging = true;
  lastX = e.clientX;
  startX = e.clientX;
});
stageEl.addEventListener('pointermove', e => {
  if (!dragging || session || !ar) return;
  const dx = e.clientX - lastX;
  lastX = e.clientX;
  ar.addDragSpin((dx * Math.PI * 2) / Math.max(240, canvas.clientWidth));
});
const endDrag = e => {
  if (!dragging) return;
  dragging = false;
  if (!session && Math.abs(e.clientX - startX) < 5) ar?.flick();
};
stageEl.addEventListener('pointerup', endDrag);
stageEl.addEventListener('pointercancel', endDrag);

document.querySelectorAll('[data-ar-mode]').forEach(btn => {
  btn.addEventListener('click', () => setMode(btn.dataset.arMode));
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
addEventListener('pagehide', () => stop());
document.addEventListener('visibilitychange', () => { if (document.hidden && session) stop(); });

if (parent === window) {
  init(defaultAigala(), false);
} else {
  addEventListener('message', event => {
    if (event.origin === location.origin && event.source === parent && event.data?.type === 'aigala:design') {
      init(event.data.design, true);
    }
  });
  parent.postMessage('aigala:ready', location.origin);
}
