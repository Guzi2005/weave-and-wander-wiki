import {createFigureView} from './figure.js';
import {palmPose, smoothPose, supportGesture} from './tracking.js';

const $ = selector => document.querySelector(selector);
const video = $('video'), stage = $('#stage'), button = $('#camera'), facing = $('#facing');
const status = $('#status'), mode = $('#mode'), yaw = $('#yaw');
const assets = '/vendor/mediapipe';
let view, modelReady = false, modelTicket = 0;
let session = null, pose = null;

function draw() {
  const w = stage.clientWidth, h = stage.clientHeight;
  const preview = {x:w/2, y:h*0.755, size:Math.min(h*.59,w*.75)};
  view?.draw(session ? pose : preview, Number(yaw.value)*Math.PI/180);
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
  facing.disabled = false;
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
async function start() {
  if (!navigator.mediaDevices?.getUserMedia) {
    report('此页面无法使用摄像头。请通过 HTTPS 或 localhost 打开，并使用支持摄像头的浏览器。','模型预览');
    return;
  }
  const current = {frame:0};
  session = current;
  facing.disabled = true;
  button.textContent = '关闭摄像头';
  report('请允许浏览器使用摄像头。','等待镜头');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio:false, video:{facingMode:{ideal:facing.value}, width:{ideal:640}, height:{ideal:480}},
    });
    if (session !== current) { stream.getTracks().forEach(track => track.stop()); return; }
    current.stream = stream;
    const track = stream.getVideoTracks()[0];
    track.addEventListener('ended', () => {
      if (session === current) stop('摄像头已断开，可重新开启。');
    }, {once:true});
    const mirror = (track.getSettings().facingMode || facing.value) === 'user';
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
      runningMode:'VIDEO', numHands:1,
    });
    if (session !== current) { detector.close(); return; }
    current.detector = detector;
    let lastTime = -1, lastDetection = -Infinity, readySince = null;
    const prompts = {
      turn:'请把手翻过来，让镜头看见掌纹。',
      lift:'请把掌心转向上方，像托着一颗小果子。',
      open:'请舒展开手指，露出掌心。',
      uncertain:'请让镜头看清整只手和手腕。',
    };
    function frame(now) {
      if (current !== session) return;
      if (video.readyState >= 2 && video.currentTime !== lastTime && now-lastDetection >= 48) {
        try {
          lastTime = video.currentTime;
          const {landmarks,worldLandmarks,handedness} = detector.detectForVideo(video, now);
          const gesture = supportGesture(landmarks[0],worldLandmarks[0],handedness[0]?.[0],$('#angle').value==='overhead');
          readySince = gesture === 'ready' ? readySince ?? now : null;
          const next = readySince !== null && now-readySince >= 140 ?
            palmPose(landmarks[0],video.videoWidth,video.videoHeight,stage.clientWidth,stage.clientHeight,mirror) : null;
          pose = smoothPose(pose, next, now-lastDetection);
          lastDetection = now;
          draw();
          if (pose) report('小人已站在掌心里，可以慢慢移动手掌。','掌心跟随');
          else if (landmarks.length) report(prompts[gesture] || '请稍稍托稳手掌。','等待掌心向上');
          else report('请把一只手伸入画面，掌心朝上。','寻找手掌');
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
  yaw.oninput = draw;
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
