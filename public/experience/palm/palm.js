import {guardPreview} from '../../library/preview-input.js';
import {mountRoster} from './roster.js';
import {createFigureView} from './figure.js';
import {createAnchorFilter,shoulderAnchor} from './anchors.js';
import {createSupportSelector,fitShoulderSurface} from './shoulder-contact.js';
import {createHandTracker} from './hand-tracker.js';

const $ = selector => document.querySelector(selector);
const video = $('video'), stage = $('#stage'), button = $('#camera'), switchCamera = $('#switch-camera');
const status = $('#status'), mode = $('#mode');
const assets = '/vendor/mediapipe';
let view, modelReady=false, preferShoulder=false;
let session = null, pose = null;
let yaw = Math.PI/15;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let roster;
let previewFrame=0,previewTime=0;

function draw(now=performance.now()) {
  const w = stage.clientWidth, h = stage.clientHeight;
  const bottom=roster?.bottom()??h*.72;
  const landscape=w>h&&h<=580;
  const preview = {x:landscape?w*.35:w/2,y:bottom,height:Math.max(60,bottom-Math.max(66,h*.12)), normal:{x:0,y:Math.cos(.12),z:Math.sin(.12)}};
  view?.draw(session ? pose : preview, yaw,now);
}
function previewLoop(now) {
  previewFrame=0;
  if (session || !modelReady || document.hidden || motion.matches) return;
  if (now-previewTime>=30) {previewTime=now;draw(now);}
  previewFrame=requestAnimationFrame(previewLoop);
}
function resumePreview() {
  if (!previewFrame && !session && modelReady && !document.hidden && !motion.matches)
    previewFrame=requestAnimationFrame(previewLoop);
}
function report(message, label) {
  if (status.textContent !== message) status.textContent = message;
  if (mode.textContent !== label) mode.textContent = label;
}
function cameraButton(active) {
  const label=active?'关闭摄像头':'开启摄像头';
  $('#roster').hidden=active;
  button.setAttribute('aria-label',label);
  button.title=label;
  button.setAttribute('aria-pressed',String(active));
}
function stop(message = '轻点开启摄像头') {
  const previous = session;
  session = null;
  if (previous) {
    cancelAnimationFrame(previous.frame);
    previous.stream?.getTracks().forEach(track => track.stop());
    previous.detector?.close();
    previous.recovery?.close();
    previous.body?.close();
  }
  video.pause();
  video.srcObject = null;
  stage.classList.remove('live');
  pose = null;
  switchCamera.hidden = true;
  cameraButton(false);
  report(message,'相机待机');
  draw();
  resumePreview();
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
  cameraButton(true);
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
    const {FilesetResolver, HandLandmarker, PoseLandmarker} = await import('/vendor/mediapipe/vision_bundle.mjs');
    const wasm = await FilesetResolver.forVisionTasks(assets + '/wasm');
    if (session !== current) return;
    const handOptions={
      baseOptions:{modelAssetPath:assets + '/hand_landmarker.task'},
      numHands:2,minHandDetectionConfidence:.30,minHandPresenceConfidence:.35,
    };
    const detector = await HandLandmarker.createFromOptions(wasm, {
      ...handOptions,runningMode:'VIDEO',minTrackingConfidence:.45,
    });
    if (session !== current) { detector.close(); return; }
    current.detector = detector;
    async function loadBody(withContour) {
      try {
        const body=await PoseLandmarker.createFromOptions(wasm,{
          baseOptions:{modelAssetPath:assets+'/pose_landmarker_lite.task',delegate:withContour?'GPU':'CPU'},
          runningMode:'VIDEO',numPoses:1,outputSegmentationMasks:withContour,
        });
        if (session===current) {current.body=body;current.withContour=withContour;}
        else body.close();
      } catch (error) {
        if (session!==current) return;
        if (withContour) return loadBody(false);
        current.bodyFailed=true;console.error(error);
      }
    }
    loadBody(true);
    let lastTime=-1,lastDetection=-Infinity,lastBody=-Infinity,shoulder=null;
    const filter=createAnchorFilter({reducedMotion:motion.matches});
    const selectSupport=createSupportSelector();
    // Only the unmodified camera stream shares a temporal region of interest.
    // Cropped and contrast-recovered frames have their own image detector.
    function getRecoveryDetector() {
      if (!current.recoveryRequest) {
        current.recoveryRequest=HandLandmarker.createFromOptions(wasm,{...handOptions,runningMode:'IMAGE'})
          .then(model=>{if (session===current) current.recovery=model; else model.close();})
          .catch(error=>console.error(error));
      }
      return current.recovery;
    }
    const findPalm=createHandTracker(detector,video,track,mirror,getRecoveryDetector);
    function frame(now) {
      if (current !== session) return;
      if (video.readyState >= 2 && video.currentTime !== lastTime && now-lastDetection >= 30) {
        try {
          lastTime = video.currentTime;
          const w=stage.clientWidth,h=stage.clientHeight;
          const support=filter.support(now);
          const hand=findPalm(now,w,h,support).pose;
          const sitting=support?.kind==='shoulder';
          if (current.body && (!hand || preferShoulder || sitting) && now-lastBody>=(sitting?48:80)) {
            try {
              current.body.detectForVideo(video,now,body=>{
                const joint=shoulderAnchor(body.landmarks[0],body.worldLandmarks[0],
                  video.videoWidth,video.videoHeight,w,h,mirror,sitting?support:shoulder);
                shoulder=fitShoulderSurface(joint,body.segmentationMasks?.[0],video.videoWidth,
                  video.videoHeight,w,h,mirror,shoulder??(sitting?support:null),hand);
              });
            } catch (error) {
              const failed=current.body;
              current.body=null; shoulder=null;
              try {failed.close();} catch { /* The failing graph may already be closed. */ }
              if (current.withContour) loadBody(false);
              else {current.bodyFailed=true;console.error(error);}
            }
            lastBody=now;
          }
          const visibleShoulder=now-lastBody<300?shoulder:null;
          const target=selectSupport(hand,visibleShoulder,support,preferShoulder,now);
          if (target?.kind!=='shoulder' || lastBody===now) filter(target,now);
          lastDetection = now;
        } catch (error) {
          console.error(error);
          stop('手部识别中断，请重新开启摄像头。');
          return;
        }
      }
      const previous=pose;
      pose=filter.sample(now);
      if (pose || previous) draw(now);
      const labels={palm:'手部跟随',heart:'比心跟随',shoulder:'坐肩跟随'};
      report(current.bodyFailed?'肩部识别暂不可用，重新开启相机可重试。':'',labels[pose?.kind]??'寻找落点');
      current.frame = requestAnimationFrame(frame);
    }
    current.frame = requestAnimationFrame(frame);
  } catch (error) {
    if (session === current) { console.error(error); stop(cameraError(error)); }
  }
}

try {
  view = createFigureView($('canvas'));
  let request=0;
  async function loadAvatar(choice=roster.current(),direction=0) {
    const id=++request;
    modelReady=false;
    const create=$('#creator button[type=submit]');
    create.disabled=button.disabled=true;
    try {
      if(!await view.load(choice)||id!==request)return;
      modelReady=true;
      yaw=Math.PI/15;
      draw();resumePreview();
      if(!session)roster.capture(choice,view.portrait());
      if(direction&&!motion.matches) $('canvas').animate([
        {transform:`translateX(${direction*75}px)`,opacity:.25},{transform:'none',opacity:1}
      ],{duration:270,easing:'ease-out'});
      report('轻点开启摄像头','相机待机');
    }
    catch (error) {if(id!==request)return;console.error(error);report('形象加载失败，轻点重试。','相机待机');}
    finally {if(id===request){button.disabled=false;create.disabled=!modelReady;}}
  }
  roster=mountRoster(loadAvatar,state=>{if(modelReady){view.dress(state);draw();}},()=>{draw();return view.portrait();});
  $('canvas').addEventListener('redraw',()=>{if(modelReady&&!session)draw();});
  loadAvatar();
  $('#shoulder').onclick=()=>{
    preferShoulder=!preferShoulder;
    $('#shoulder').setAttribute('aria-pressed',String(preferShoulder));
    if (!session) report(preferShoulder?'开启相机后优先坐在肩上。':'轻点开启摄像头','相机待机');
  };
  const fullscreen=$('#fullscreen');
  fullscreen.hidden=!document.fullscreenEnabled;
  fullscreen.onclick=async()=>{
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { report('浏览器暂时无法切换全屏。',mode.textContent); }
  };
  document.addEventListener('fullscreenchange',()=>{
    const label=document.fullscreenElement?'退出全屏':'进入全屏';
    fullscreen.title=label;
    fullscreen.setAttribute('aria-label',label);
  });
  let drag=null;
  guardPreview(stage);
  stage.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0) return;
    drag={id:e.pointerId,x:e.clientX,yaw,slide:!session&&!e.shiftKey};
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('dragging');
  });
  stage.addEventListener('pointermove',e=>{
    if (e.pointerId!==drag?.id) return;
    if(drag.slide){
      $('canvas').style.transform=`translateX(${(e.clientX-drag.x)*.48}px)`;
      return;
    }
    yaw=drag.yaw+(e.clientX-drag.x)*2*Math.PI/stage.clientWidth;
    draw();
  });
  stage.addEventListener('pointerup',e=>{
    if(e.pointerId!==drag?.id||!drag.slide||session)return;
    const distance=drag.x-e.clientX;
    if(Math.abs(distance)>Math.min(65,stage.clientWidth*.12))roster.step(Math.sign(distance));
  });
  for(const type of ['pointercancel','lostpointercapture'])stage.addEventListener(type,()=>{
    $('canvas').style.transform='';
    drag=null;
    stage.classList.remove('dragging');
  });
  document.addEventListener('keydown',e=>{
    if(e.target.matches('input')||e.altKey||e.ctrlKey||e.metaKey)return;
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    if(!session&&!e.shiftKey)return roster.step(e.key==='ArrowRight'?1:-1);
    yaw+=(e.key==='ArrowRight'?1:-1)*Math.PI/12;
    draw();
  });
  switchCamera.onclick = () => {
    const id=session?.nextDevice;
    if (id) {stop(); start(id);}
  };
  button.onclick = async () => {
    if (session) return stop();
    if (!modelReady) await loadAvatar();
    if (modelReady) start();
  };
  new ResizeObserver(() => { pose = null; draw(); }).observe(stage);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && session) stop('页面已离开前台，摄像头已关闭。');
    else resumePreview();
  });
  motion.addEventListener('change',()=>{draw();resumePreview();});
  window.addEventListener('pageshow',resumePreview);
  window.addEventListener('pagehide', event => {
    stop();
    cancelAnimationFrame(previewFrame);previewFrame=0;
    if (!event.persisted) view.dispose();
  });
} catch (error) {
  report('无法启动 3D 预览，请使用支持 WebGL 2 的浏览器。','相机不可用');
  console.error(error);
}
