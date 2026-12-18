import {weaveSlot} from './weave-model.js';
import {Vector3} from '../../vendor/three/build/three.module.js';

export async function tryWeave(host,d,signal,save){
  const dialog=document.createElement('dialog'),slot=weaveSlot(d);
  const events=new AbortController();
  let viewer,rig,frame,draw;
  dialog.className='bw-fit';
  dialog.innerHTML=`<div class="bw-person"></div><header><button type="button" data-back>返回编辑</button><button type="button" data-camera>AR 试戴</button></header>
    <label>佩戴比例<input type="range" min="50" max="180" value="${d.wearScale??100}"><output></output></label><p role="status">正在加载模特…</p>`;
  const q=s=>dialog.querySelector(s),range=q('input'),status=q('p');
  const tied=d.kind==='collar'&&d.closure==='cord';
  const extension=()=>tied?Math.max(0,(d.cordLength??15)*(d.wearScale??100)/100-15)*.0175:0;
  let framed=extension();
  function scale(value){
    range.value=value;d.wearScale=+range.value;q('output').textContent=range.value+'%';
    cancelAnimationFrame(draw);
    draw=requestAnimationFrame(()=>{
      rig?.apply({},{user:{workshopLook:{[slot]:{payload:d,id:'preview',name:'珠织'}}}});
      const extra=extension();
      if(viewer&&framed!==extra){
        const pose=viewer.portraitPose();
        // A slider can interrupt the previous camera transition.
        const difference=.62+extra-pose.height;
        const shift=difference*.46;
        pose.target.y-=shift;pose.home.y-=shift;pose.camera.y-=shift;
        pose.camera.z=Math.max(pose.target.z+.4,pose.camera.z+2*difference);
        pose.height=.62+extra;
        viewer.restorePortraitPose(pose);
        framed=extra;
      }
      viewer?.invalidate();
    });
  }
  if(tied){
    const label=document.createElement('label');
    label.className='bw-fit-cord';
    label.innerHTML='单侧系绳<input type="range" min="5" max="40" step="1"><output></output>';
    const input=label.querySelector('input'),out=label.querySelector('output');
    input.value=d.cordLength??15;
    out.value=input.value+' cm';
    input.oninput=()=>{
      d.cordLength=+input.value;
      out.value=input.value+' cm';
      scale(range.value);
    };
    dialog.append(label);
  }
  function close(){
    events.abort();signal.removeEventListener('abort',close);cancelAnimationFrame(draw);
    rig?.dispose();viewer?.cleanup();dialog.remove();save(d.wearScale,d.cordLength);
  }
  dialog.onclose=close;
  signal.addEventListener('abort',close,{once:true});
  q('[data-back]').onclick=()=>dialog.close();
  range.oninput=()=>scale(range.value);
  q('output').textContent=range.value+'%';
  host.append(dialog);dialog.showModal();
  q('[data-camera]').onclick=()=>{
    if(frame)return;
    frame=document.createElement('iframe');frame.title='AR 试戴';frame.allow='camera';
    frame.src='/experience/beads/try-on/';dialog.append(frame);
  };
  window.addEventListener('message',e=>{
    if(!frame||e.source!==frame.contentWindow||e.origin!==location.origin)return;
    if(e.data==='beads:ready')frame.contentWindow.postMessage({type:'beads:strand',strand:d},location.origin);
    if(e.data?.type==='beads:scale'&&Number.isInteger(e.data.value))scale(e.data.value);
    if(e.data==='beads:close'){frame.remove();frame=null;q('[data-camera]').focus()}
  },{signal:events.signal});
  try{
    const [{mountViewer},{createProfileModelRig}]=await Promise.all([import('../../viewer.js'),import('../../library/profile-wardrobe.js')]);
    if(events.signal.aborted)return;
    const wrist=slot==='bracelet',long=d.kind==='gerdan';
    viewer=mountViewer(q('.bw-person'),{modelUrl:'/experience/shelf-avatar.glb',portraitHeight:wrist?1.35:long?1.55:d.kind==='collar'?.62+framed:.98,
      portraitMinWidth:tied?.5:.78,target:new Vector3(0,wrist?1.18:long?1.82:d.kind==='collar'?1.93-.46*framed:2.08,0),initialYaw:-10,
      prepareModel(model){
        if(events.signal.aborted)return;
        rig=createProfileModelRig(model,{invalidate:()=>viewer?.invalidate()});status.hidden=true;scale(range.value);
      },
      onFrame:(dt,yaw,turn,meta)=>rig?.tickIdle(dt,meta?.paused,turn,meta?.reset),
      onError:()=>status.textContent='模特加载失败，可返回重试'
    });
  }catch{status.textContent='模特加载失败，可返回重试'}
}
