// Material macro shots and complete designs share the scene renderer. Request
// only one tile at a time and release the gallery worker after the last tile.
export function previewGallery(ui,signal,visible){
  let worker,busy=false,fallback=false;
  function close(){worker?.terminate();worker=null;}
  signal.addEventListener('abort',close,{once:true});
  function next(){
    if(signal.aborted||busy)return;
    const canvas=visible()&&ui.querySelector('[data-panel=design] canvas:not([data-ready])');
    if(!canvas){close();return;}
    busy=true;
    const {cordMaterial:material,beadPreset:preset}=canvas.parentElement.dataset;
    const factor=material?2:1,width=canvas.width*factor,height=canvas.height*factor;
    const thumbnail={material,preset,width,height,density:3};
    function paint(rgba){
      if(signal.aborted)return;
      const ctx=canvas.getContext('2d'),image=new ImageData(rgba,width,height);
      if(factor===1)ctx.putImageData(image,0,0);
      else{
        const tile=document.createElement('canvas');
        tile.width=width;tile.height=height;
        tile.getContext('2d').putImageData(image,0,0);
        ctx.imageSmoothingQuality='high';
        ctx.drawImage(tile,0,0,canvas.width,canvas.height);
      }
      canvas.dataset.ready='';
      busy=false;requestAnimationFrame(next);
    }
    async function local(){
      fallback=true;close();
      const {renderThumbnail}=await import('./scene.js');
      if(!signal.aborted)paint(renderThumbnail(thumbnail));
    }
    if(fallback)return local();
    try{
      worker??=new Worker(new URL('./scene-worker.js',import.meta.url),{type:'module'});
      worker.onmessage=({data})=>paint(data.rgba);
      worker.onerror=local;
      worker.postMessage({thumbnail});
    }catch{local();}
  }
  return next;
}

import {orbitPreview} from './orbit.js';

// Leave the live SVG hit targets in place. The full depth pass is cancellable
// and uses the very same view boxes as the low-latency gesture preview.
export function sceneView(stage,signal){
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');canvas.className='bead-depth';
  stage.append(canvas);
  let worker,submitted,lastFrame,id=0,timer,busy=false,queued;
  const paint=({width,height,rgba})=>{
    if(canvas.width!==width)canvas.width=width;
    if(canvas.height!==height)canvas.height=height;
    canvas.getContext('2d').putImageData(new ImageData(rgba,width,height),0,0);
    stage.setAttribute('data-refined','');
  };
  const preview=orbitPreview(signal,paint,()=>reset());
  let orbiting=false;
  function reset(keepPreview=false){
    clearTimeout(timer);
    queued=lastFrame=null;
    id++;
    if(!keepPreview){
      preview?.cancel();orbiting=false;
      stage.removeAttribute('data-refined');
      stage.removeAttribute('data-orbit');
    }
  }
  function dispose(){
    reset();worker?.terminate();worker=null;submitted=null;
  }
  signal.addEventListener('abort',dispose,{once:true});
  try{worker=new Worker(new URL('./scene-worker.js',import.meta.url),{type:'module'});}
  catch{return ()=>{};}
  worker.onerror=dispose;
  function send(){
    if(!queued||busy||!worker)return;
    busy=true;
    const {frame,board}=queued;
    clearTimeout(timer);
    queued=null;
    worker.postMessage({id,frame,board:submitted===board?undefined:board});
    submitted=board;
  }
  worker.onmessage=({data})=>{
    busy=false;
    if(data.id===id&&lastFrame){
      preview?.cancel();
      paint(data);
    }
    send();
  };
  const request=({state,view,ring,base,focused,moving,stock,tracks,other,board})=>{
    const tray=!!view.track;
    if(!worker||(moving&&(tray||focused>=0||state.pinApex||!preview))||state.environment==='flat'||(tray&&(!board||base.querySelector('[data-falling]')))){
      reset();return;
    }
    const ref=(tray?base:ring).viewBox.baseVal;
    // Keep a full two samples per CSS axis on ordinary screens. Cap the
    // depth and shadow buffers together on high DPI or 4K displays.
    const density=Math.min(2,Math.sqrt(3600000/(stage.clientWidth*stage.clientHeight)));
    const width=Math.round(stage.clientWidth*density),height=Math.round(stage.clientHeight*density);
    if(!width||!height||!ref.width||!ref.height)return;
    const unit=width/ref.width,cx=-ref.x*unit,cy=-ref.y*unit;
    const key=[state.layers,state.index,state.mode,state.environment,state.pinApex,view.pitch,view.yaw,
      focused,cx,cy,unit,width,height,stock,board];
    if(lastFrame&&key.every((value,i)=>value===lastFrame.key[i]))return true;
    reset(moving||orbiting);
    const layers=[];
    for(const [i,strand] of state.layers.entries()){
      if(focused>=0&&i!==state.index)continue;
      const local=(i===state.index?ring:other(i)).viewBox.baseVal;
      const scale=ref.width/local.width;
      layers.push({strand,scale,dx:ref.x-local.x*scale,dy:ref.y-local.y*scale,track:tray?tracks[i]:null});
    }
    if(!tray&&layers.length>1)layers.push(layers.splice(state.index,1)[0]);
    const frame={smooth:true,layers,stock:tray?stock:[],pitch:view.pitch,mode:state.mode,
      view:{yaw:view.yaw,pinApex:state.pinApex},environment:state.environment,width,height,unit,cx,cy};
    if(moving){
      if(!preview.request(frame)){reset();return false;}
      orbiting=true;
      stage.setAttribute('data-orbit','');
      return true;
    }
    stage.removeAttribute('data-orbit');
    orbiting=false;
    lastFrame={key,width,height};
    queued={board:tray?board:null,frame};
    timer=setTimeout(send,60);
    return true;
  };
  request.available=()=>Boolean(worker);
  return request;
}
