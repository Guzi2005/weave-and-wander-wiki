import {Euler,Quaternion} from '../../../vendor/three/build/three.module.js';
import {makePreset,parseStrand} from '../model.js';
import {braceletRenderer} from './bracelet.js';
import {wristPose,trackWrist} from './wrist.js';
import {neckPose} from './neck.js';

const $=s=>document.querySelector(s);
const video=$('video'),canvas=$('canvas'),button=$('#camera'),swap=$('#switch-camera');
const previewBasis=new Quaternion().setFromEuler(new Euler(.8,.2,-.22));
const necklaceBasis=new Quaternion().setFromEuler(new Euler(-.14,.12,0));
let session=null,render,initialized=false,neck=false;
function message(mode,status=''){
  if($('#mode').textContent!==mode)$('#mode').textContent=mode;
  if($('#status').textContent!==status)$('#status').textContent=status;
}
function preview(){
  if(session)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  render?.({x:w/2,y:h*(neck ? .25 : .47),radius:Math.min(w*.33,h*.30),basis:neck?necklaceBasis:previewBasis},false,false);
}
function cameraButton(on){
  button.title=on?'关闭摄像头':'开启摄像头';button.setAttribute('aria-label',button.title);
  button.setAttribute('aria-pressed',String(on));
}
function stop(status='轻点开启摄像头'){
  const old=session;session=null;
  if(old){
    cancelAnimationFrame(old.frame);
    old.stream?.getTracks().forEach(t=>t.stop());old.detector?.close();
  }
  video.pause();video.srcObject=null;$('#stage').classList.remove('live');
  swap.hidden=true;cameraButton(false);message(neck?'项链预览':'手串预览',status);preview();
}
async function start(deviceId){
  if(!navigator.mediaDevices?.getUserMedia){stop('请在支持摄像头的浏览器中通过 HTTPS 或 localhost 打开。');return;}
  const live={};session=live;cameraButton(true);message('等待镜头','请允许使用摄像头。');
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:960},height:{ideal:720},
      ...(deviceId?{deviceId:{exact:deviceId}}:{})}});
    if(session!==live){stream.getTracks().forEach(t=>t.stop());return;}
    live.stream=stream;
    const track=stream.getVideoTracks()[0],settings=track.getSettings();
    track.addEventListener('ended',()=>{if(session===live)stop('镜头已断开，可重新开启。');},{once:true});
    const mirror=settings.facingMode?settings.facingMode==='user':!/back|rear|后置/i.test(track.label);
    navigator.mediaDevices.enumerateDevices?.().then(devices=>{
      const cameras=devices.filter(d=>d.kind==='videoinput'&&d.deviceId);
      const i=cameras.findIndex(d=>d.deviceId===settings.deviceId||d.label===track.label);
      if(session===live&&i>=0&&cameras.length>1){live.next=cameras[(i+1)%cameras.length].deviceId;swap.hidden=false;}
    }).catch(()=>{});
    video.srcObject=stream;video.classList.toggle('mirror',mirror);
    await video.play();if(session!==live)return;
    render(null,mirror);$('#stage').classList.add('live');message(neck?'正在载入肩部识别':'正在载入手部识别');
    const {FilesetResolver,HandLandmarker,PoseLandmarker}=await import('/vendor/mediapipe/vision_bundle.mjs');
    const wasm=await FilesetResolver.forVisionTasks('/vendor/mediapipe/wasm');
    if(session!==live)return;
    const detector=neck?await PoseLandmarker.createFromOptions(wasm,{baseOptions:{modelAssetPath:'/vendor/mediapipe/pose_landmarker_lite.task'},
      runningMode:'VIDEO',numPoses:1,outputSegmentationMasks:false}):
      await HandLandmarker.createFromOptions(wasm,{baseOptions:{modelAssetPath:'/vendor/mediapipe/hand_landmarker.task'},
      runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.35,minHandPresenceConfidence:.35,minTrackingConfidence:.45});
    if(session!==live){detector.close();return;}
    live.detector=detector;
    let lastVideo=-1,lastFrame=-Infinity,lastSeen=-Infinity,pose=null;
    function frame(now){
      if(session!==live)return;
      try{
        if(now-lastSeen>260)pose=null;
        if(video.readyState>=2&&video.currentTime!==lastVideo&&now-lastFrame>=32){
          lastVideo=video.currentTime;lastFrame=now;
          const result=detector.detectForVideo(video,now);
          const size=[video.videoWidth,video.videoHeight,canvas.clientWidth,canvas.clientHeight];
          const poses=result.landmarks.map((p,i)=>neck?neckPose(p,result.worldLandmarks[i],...size):
            wristPose(p,result.worldLandmarks[i],result.handedness[i]?.[0],...size)).filter(Boolean);
          const next=trackWrist(poses,pose,now-lastSeen);
          if(next){pose=next;lastSeen=now;}
        }
        render(pose,mirror);
        if(neck)message(pose?'项链试戴':'寻找肩颈',pose?'':'让双肩进入画面');
        else message(pose?'腕上试戴':'寻找手腕',pose?'':'让手和手腕进入画面');
        live.frame=requestAnimationFrame(frame);
      }catch{stop('识别中断，轻点重新开启。');}
    }
    live.frame=requestAnimationFrame(frame);
  }catch(error){
    if(session!==live)return;
    const errors={NotAllowedError:'请在浏览器允许摄像头权限，然后重试。',NotFoundError:'未找到摄像头，请连接后重试。',
      NotReadableError:'无法读取摄像头，请检查镜头是否被占用。'};
    stop(errors[error.name]??'镜头或识别模型未能启动，轻点重试。');
  }
}
async function init(strand,autostart){
  if(initialized)return;initialized=true;
  try{
    const design=parseStrand(strand);
    neck=design.mode==='necklace';
    const title=neck?'项链试戴':'手串试戴';
    document.title=title+' · W&W 工坊';$('main').setAttribute('aria-label',title);canvas.setAttribute('aria-label',title+'预览');
    message(title,'轻点开启摄像头');
    render=await braceletRenderer(canvas,design);button.disabled=false;preview();
    if(autostart&&!document.hidden)await start();
  }catch{message('无法显示首饰','请返回排珠台重新试戴。');}
}
function back(){
  stop();
  if(parent!==window)parent.postMessage('beads:close',location.origin);
  else location.href='/#/experience/beads';
}
$('#back').onclick=back;
button.onclick=()=>session?stop():start();
swap.onclick=()=>{const id=session?.next;if(id){stop();start(id);}};
addEventListener('keydown',e=>{if(e.key==='Escape')back();});
addEventListener('resize',preview);
addEventListener('pagehide',()=>stop());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&session)stop();});
if(parent===window)init(makePreset(0),false);
else{
  addEventListener('message',event=>{
    if(event.source===parent&&event.origin===location.origin&&event.data?.type==='beads:strand')init(event.data.strand,true);
  });
  parent.postMessage('beads:ready',location.origin);
}
