import {createFigureView} from './figure.js';
import {smoothPose} from './tracking.js';
import {createHandTracker} from './hand-tracker.js';

const $ = selector => document.querySelector(selector);
const video = $('video'), stage = $('#stage'), button = $('#camera'), switchCamera = $('#switch-camera');
const status = $('#status'), mode = $('#mode');
const assets = '/vendor/mediapipe';
let view, modelReady = false, modelTicket = 0;
let session = null, pose = null;
let yaw = Math.PI/15;

function draw() {
  const w = stage.clientWidth, h = stage.clientHeight;
  const preview = {x:w/2, y:h*0.755, normal:{x:0,y:Math.cos(.12),z:Math.sin(.12)}};
  view?.draw(session ? pose : preview, yaw);
}
function report(message, label) {
  if (status.textContent !== message) status.textContent = message;
  if (mode.textContent !== label) mode.textContent = label;
}
async function choose(file) {
  const ticket = ++modelTicket;
  $('#file-message').textContent = '正在载入模型…';
  try {
    if (!await view.load(file) || ticket !== modelTicket) return;
    modelReady = true;
    $('#character').textContent = file ? file.name : '拉萨服饰小人';
    $('#reset').hidden = !file;
    $('#file-message').textContent = '';
    button.disabled = false;
    draw();
  } catch (error) {
    if (ticket !== modelTicket) return;
    $('#file-message').textContent = '载入失败。请使用包含全部网格和贴图的 GLB。' + (error.message || '');
    if (!modelReady) {
      $('#character').textContent = '尚未载入角色';
      $('#reset').hidden = false;
    }
  }
}
function stop(message = '摄像头已关闭。画面仅在本机处理。') {
  const previous = session;
  session = null;
  if (previous) {
    cancelAnimationFrame(previous.frame);
    previous.stream?.getTracks().forEach(track => track.stop());
    previous.detector?.close();
  }
  video.pause();
  video.srcObject = null;
  stage.classList.remove('live');
  pose = null;
  switchCamera.hidden = true;
  button.textContent = '开启摄像头';
  report(message,'模型预览');
  draw();
}
function cameraError(error) {
  switch (error.name) {
    case 'NotAllowedError': return '摄像头权限被拒绝。请在地址栏允许访问，再次开启。';
    case 'NotFoundError': return '未找到摄像头。请连接摄像头后重试。';
    case 'NotReadableError': return '摄像头无法读取。请关闭占用镜头的应用后重试。';
    default: return '摄像头或手部识别启动失败。请检查设备及模型加载后重试。';
  }
}
async function start(deviceId) {
  if (!navigator.mediaDevices?.getUserMedia) {
    report('此页面无法使用摄像头。请通过 HTTPS 或 localhost 打开，并使用支持摄像头的浏览器。','模型预览');
    return;
  }
  const current = {frame:0};
  session = current;
  button.textContent = '关闭摄像头';
  report('请允许浏览器使用摄像头。','等待镜头');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio:false, video:{...(deviceId ? {deviceId:{exact:deviceId}} : {}),width:{ideal:960},height:{ideal:720}},
    });
    if (session !== current) { stream.getTracks().forEach(track => track.stop()); return; }
    current.stream = stream;
    const track = stream.getVideoTracks()[0];
    track.addEventListener('ended', () => {
      if (session === current) stop('摄像头已断开，可重新开启。');
    }, {once:true});
    const settings=track.getSettings();
    const mirror = settings.facingMode ? settings.facingMode==='user' : !/back|rear|后置/i.test(track.label);
    navigator.mediaDevices.enumerateDevices?.().then(devices=>{
      if (session!==current) return;
      const cameras=devices.filter(d=>d.kind==='videoinput' && d.deviceId);
      const index=cameras.findIndex(d=>d.deviceId===settings.deviceId);
      if (cameras.length>1 && index>=0) {
        current.nextDevice=cameras[(index+1)%cameras.length].deviceId;
        switchCamera.hidden=false;
      }
    }).catch(()=>{});
    video.classList.toggle('mirror', mirror);
    video.srcObject = stream;
    await video.play();
    if (session !== current) return;
    stage.classList.add('live');
    draw();
    report('正在载入本地手部识别模型…','准备识别');
    const {FilesetResolver, HandLandmarker} = await import('/vendor/mediapipe/vision_bundle.mjs');
    const wasm = await FilesetResolver.forVisionTasks(assets + '/wasm');
    if (session !== current) return;
    const detector = await HandLandmarker.createFromOptions(wasm, {
      baseOptions:{modelAssetPath:assets + '/hand_landmarker.task'},
      // Independent frames allow local contrast recovery and crop retries
      // without carrying the previous image's ROI into another coordinate system.
      runningMode:'IMAGE', numHands:2, minHandDetectionConfidence:.30, minHandPresenceConfidence:.35,
    });
    if (session !== current) { detector.close(); return; }
    current.detector = detector;
    let lastTime = -1, lastDetection = -Infinity, lastSeen = -Infinity;
    const findPalm=createHandTracker(detector,video,track,mirror);
    function frame(now) {
      if (current !== session) return;
      if (video.readyState >= 2 && video.currentTime !== lastTime && now-lastDetection >= 48) {
        try {
          lastTime = video.currentTime;
          const result=findPalm(now,stage.clientWidth,stage.clientHeight,pose);
          if (result.pose) {
            pose=smoothPose(pose,result.pose,now-lastDetection);
            lastSeen=now;
          } else if (result.seen || now-lastSeen>120) {
            pose=null;
          }
          lastDetection = now;
          draw();
          if (pose) report('正在跟随手掌。','掌心跟随');
          else if (result.seen) report('已发现手，正在寻找掌面。','寻找掌面');
          else report('正在识别画面中的手。','寻找手掌');
        } catch (error) {
          console.error(error);
          stop('手部识别中断，请重新开启摄像头。');
          return;
        }
      }
      current.frame = requestAnimationFrame(frame);
    }
    current.frame = requestAnimationFrame(frame);
  } catch (error) {
    if (session === current) { console.error(error); stop(cameraError(error)); }
  }
}

try {
  view = createFigureView($('canvas'));
  choose(null);
  $('#file').onchange = event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (file) choose(file);
  };
  $('#reset').onclick = () => choose(null);
  let drag=null;
  stage.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0) return;
    drag={id:e.pointerId,x:e.clientX,yaw};
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('dragging');
  });
  stage.addEventListener('pointermove',e=>{
    if (e.pointerId!==drag?.id) return;
    yaw=drag.yaw+(e.clientX-drag.x)*2*Math.PI/stage.clientWidth;
    draw();
  });
  stage.addEventListener('lostpointercapture',()=>{
    drag=null;
    stage.classList.remove('dragging');
  });
  stage.addEventListener('keydown',e=>{
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    yaw+=(e.key==='ArrowRight'?1:-1)*Math.PI/12;
    draw();
  });
  switchCamera.onclick = () => {
    const id=session?.nextDevice;
    if (id) {stop(); start(id);}
  };
  button.onclick = () => session ? stop() : start();
  new ResizeObserver(() => { pose = null; draw(); }).observe(stage);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && session) stop('页面已离开前台，摄像头已关闭。');
  });
  window.addEventListener('pagehide', event => {
    stop();
    if (!event.persisted) view.dispose();
  });
} catch (error) {
  $('#character').textContent = '无法启动 3D 预览。请使用支持 WebGL 2 的浏览器。';
  $('#file').disabled = true;
  console.error(error);
}
