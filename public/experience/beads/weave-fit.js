import {weaveSlot} from './weave-model.js';
import {Vector3} from '../../vendor/three/build/three.module.js';

function framing(d,full){
  const tied=d.kind==='collar'&&d.closure==='cord';
  const extra=tied?Math.max(0,(d.cordLength??15)*(d.wearScale??100)/100-15)*.0175:0;
  if(full)return [3.12,1.35,1.45];
  if(weaveSlot(d)==='bracelet')return [1.35,1.18,.95];
  if(d.kind==='gerdan')return [1.55,1.82,.9];
  if(d.kind==='collar')return [.68+extra,1.93-.46*extra,.62];
  return [.98,2.08,.78];
}

export function mountWeaveModel(panel,outfit,read,changeScale){
  const events=new AbortController(),{signal}=events;
  const status=panel.querySelector('p');
  let rig,viewer,raf,previous,view,ar;
  status.hidden=false;status.textContent='正在加载模特…';

  function update(){
    if(!rig||raf)return;
    raf=requestAnimationFrame(()=>{
      raf=0;
      const {d,full,empty}=read();
      const key=JSON.stringify([outfit,d,empty]);
      if(previous!==key){
        const workshopLook=empty?{}:{[weaveSlot(d)]:{payload:d,id:'preview',name:'珠织'}};
        rig.apply(outfit,{user:{workshopLook}});
        previous=key;
      }
      const next=framing(d,full);
      if(next.some((v,i)=>v!==view[i])){
        const pose=viewer.portraitPose();
        const [height,y,width]=next;
        pose.height=height;pose.minWidth=width;pose.zoom=1;
        pose.home.set(0,y,0);pose.target.copy(pose.home);
        pose.camera.set(0,y+.08,Math.max(3,height*2));
        viewer.restorePortraitPose(pose);
        view=next;
      }
      viewer.invalidate();
    });
  }
  function fail(){
    if(signal.aborted)return;
    status.hidden=false;status.textContent='模特加载失败，请关闭模特后重试';
  }
  async function start(){
    const [{mountViewer},{createProfileModelRig,OUTFIT_CHOICES}]=await Promise.all([import('../../viewer.js'),import('../../library/profile-wardrobe.js')]);
    if(signal.aborted)return;
    for(const select of panel.closest('.bw').querySelectorAll('[data-outfit]')){
      const slot=select.dataset.outfit;
      select.replaceChildren(...OUTFIT_CHOICES[slot].map(([id,label])=>new Option(label,id)));
      select.value=outfit[slot];
    }
    const {d,full}=read();
    view=framing(d,full);
    viewer=mountViewer(panel.querySelector('.bw-person'),{
      modelUrl:'/experience/shelf-avatar.glb',portraitHeight:view[0],portraitMinWidth:view[2],
      target:new Vector3(0,view[1],0),initialYaw:-10,
      prepareModel(model){
        if(signal.aborted)return;
        rig=createProfileModelRig(model,{clearNeckline:true,invalidate:()=>viewer?.invalidate()});
        status.hidden=true;update();
      },
      onFrame:(dt,yaw,turn,meta)=>rig?.tickIdle(dt,meta?.paused,turn,meta?.reset),
      onError:fail
    });
  }
  start().catch(fail);
  function camera(){
    if(ar)return;
    ar=document.createElement('dialog');ar.className='bw-ar';
    ar.innerHTML='<iframe title="AR 试戴" allow="camera" src="/experience/beads/try-on/"></iframe>';
    ar.onclose=()=>{ar?.remove();ar=null};
    panel.append(ar);ar.showModal();
  }
  window.addEventListener('message',e=>{
    const frame=ar?.querySelector('iframe');
    if(!frame||e.source!==frame.contentWindow||e.origin!==location.origin)return;
    if(e.data==='beads:ready')frame.contentWindow.postMessage({type:'beads:strand',strand:read().d},location.origin);
    if(e.data?.type==='beads:scale'&&Number.isInteger(e.data.value))changeScale(e.data.value);
    if(e.data==='beads:close')ar.close();
  },{signal});
  return {update,camera,dispose(){
    events.abort();cancelAnimationFrame(raf);ar?.remove();rig?.dispose();viewer?.cleanup();
  }};
}
