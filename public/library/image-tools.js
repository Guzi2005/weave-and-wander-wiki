import {cutPixels} from './cutout.js';

function raster(img,limit){
  const canvas=document.createElement('canvas');
  const k=Math.min(1,limit/Math.max(img.naturalWidth,img.naturalHeight));
  canvas.width=Math.max(1,Math.round(img.naturalWidth*k));
  canvas.height=Math.max(1,Math.round(img.naturalHeight*k));
  canvas.getContext('2d',{willReadFrequently:true}).drawImage(img,0,0,canvas.width,canvas.height);
  return canvas;
}

function process(canvas,op){
  const {width:w,height:h}=canvas;
  const ctx=canvas.getContext('2d');
  if(op.mode==='crop'){
    const [x,y,r,b]=op.rect;
    const left=Math.floor(x*w),top=Math.floor(y*h);
    const area=ctx.getImageData(left,top,Math.ceil(r*w)-left,Math.ceil(b*h)-top);
    canvas.width=area.width;canvas.height=area.height;
    ctx.putImageData(area,0,0);
  }else{
    const seed=op.point?.map((v,i)=>Math.min((i?h:w)-1,Math.floor(v*(i?h:w))));
    const data=cutPixels(ctx.getImageData(0,0,w,h),{...op,seed});
    ctx.putImageData(new ImageData(data,w,h),0,0);
  }
}

export async function editImage(src,accept,status){
  if(!src)return;
  if(!document.querySelector('link[data-image-tools]')){
    const css=document.createElement('link');
    css.rel='stylesheet';css.href='/library/image-tools.css';css.dataset.imageTools='';
    document.head.append(css);
  }
  const img=new Image();
  img.crossOrigin='anonymous';img.src=src;
  try{await img.decode();}
  catch{status.textContent='无法读取原图，请先上传本地图片。';return;}
  if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>32000000){
    status.textContent='请使用有效且不超过 3200 万像素的图片';return;
  }
  const dialog=document.createElement('dialog');
  dialog.className='image-tools';dialog.setAttribute('aria-label','裁切与抠图');
  dialog.innerHTML=`<header><strong>裁切与抠图</strong><button data-undo>撤销</button><button data-reset>还原</button><button data-bg>切换底色</button></header>
    <div class="it-work"><div class="it-stage"><canvas></canvas></div>
    <aside><div class="it-modes">
      <button data-mode="crop">裁切</button><button data-mode="sample">相近色</button>
      <button data-mode="white">去白底</button><button data-mode="black">去黑底</button>
      <button data-mode="lightEdge">清白边</button><button data-mode="darkEdge">清黑边</button>
    </div>
    <div class="it-tune"><label>色差容限 <output></output><input type="range" min="0" max="255" value="28"></label>
      <label>柔化 <output></output><input type="range" min="0" max="100" value="24"></label>
      <label><input type="checkbox"> 全图同色</label></div>
    <p></p><button data-step>应用这一步</button></aside></div>
    <footer><span role="status"></span><button data-cancel>取消</button><button data-done>完成</button></footer>`;
  const $=s=>dialog.querySelector(s), canvas=$('canvas'), ctx=canvas.getContext('2d',{willReadFrequently:true});
  const modes=[...dialog.querySelectorAll('[data-mode]')];
  const [tol,soft,all]=dialog.querySelectorAll('input'), history=[];
  const note=$('[role=status]');
  let base=raster(img,1280), mode='crop',rect,point,color,anchor,frame,bg=0,saving=false;
  const current=()=>mode==='crop'?(rect?{mode,rect}:null):color?{
    mode,color,point,all:all.checked,tolerance:+tol.value,soft:+soft.value
  }:null;
  function paint(){
    cancelAnimationFrame(frame);
    const op=current(),crop=mode==='crop',edge=mode.endsWith('Edge');
    modes.forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
    $('.it-tune').hidden=crop;all.parentElement.hidden=edge;
    for(const input of [tol,soft])input.previousElementSibling.value=input.value;
    $('[data-step]').disabled=!op;
    $('[data-undo]').disabled=!history.length&&!op;
    $('[data-done]').disabled=!history.length&&!op;
    note.textContent=history.length?'已应用 '+history.length+' 步':'';
    $('p').textContent=crop?'在图片上拖出保留区域，重新拖动可改选。':edge?'只清理透明交界处的残色。可重复应用。':
      (mode==='sample'?'点击图片拾取要去掉的颜色。':'')+(all.checked?'匹配整张图。':point?'只去除取样点相连的区域。':'从图像四边向内清除。');
    canvas.width=base.width;canvas.height=base.height;
    canvas.style.setProperty('--aspect',base.width/base.height);
    ctx.drawImage(base,0,0);
    if(!op)return;
    if(!crop){
      process(canvas,op);
      const alpha=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      let i=3;
      while(i<alpha.length&&!alpha[i])i+=4;
      if(i>=alpha.length){
        note.textContent='图像已全透明，请降低容限或重新取色';
        $('[data-step]').disabled=$('[data-done]').disabled=true;
      }
      return;
    }
    const [x,y,r,b]=rect.map((v,i)=>v*(i%2?canvas.height:canvas.width));
    ctx.fillStyle='#0009';ctx.beginPath();ctx.rect(0,0,canvas.width,canvas.height);ctx.rect(x,y,r-x,b-y);ctx.fill('evenodd');
    ctx.strokeStyle='white';ctx.lineWidth=2;ctx.strokeRect(x,y,r-x,b-y);
  }
  function select(next){
    mode=next;rect=point=anchor=null;
    color=mode==='sample'?null:Array(3).fill(mode==='white'||mode==='lightEdge'?255:0);
    paint();
  }
  function rebuild(){
    base=raster(img,1280);
    for(const op of history)process(base,op);
    select('crop');
  }
  modes.forEach(b=>b.onclick=()=>select(b.dataset.mode));
  dialog.oninput=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(paint);};
  $('[data-bg]').onclick=()=>$('.it-stage').style.background=['','#22262b','#fff'][++bg%3];
  $('[data-step]').onclick=()=>{const op=current();if(op){process(base,op);history.push(op);select('crop');}};
  $('[data-undo]').onclick=()=>{if(!current())history.pop();rebuild();};
  $('[data-reset]').onclick=()=>{history.length=0;all.checked=false;rebuild();};
  function coords(e){
    const box=canvas.getBoundingClientRect();
    return [(e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height].map(v=>Math.max(0,Math.min(1,v)));
  }
  canvas.onpointerdown=e=>{
    if(e.button||!e.isPrimary)return;
    const pos=coords(e);
    if(mode==='crop'){anchor=pos;canvas.setPointerCapture(e.pointerId);return;}
    if(mode!=='sample')return;
    const [x,y]=pos.map((v,i)=>Math.min((i?base.height:base.width)-1,Math.floor(v*(i?base.height:base.width))));
    const rgba=base.getContext('2d').getImageData(x,y,1,1).data;
    if(!rgba[3]){note.textContent='此处已透明，请另选取样点';return;}
    color=Array.from(rgba.slice(0,3));point=pos;paint();
    note.textContent='#'+color.map(v=>v.toString(16).padStart(2,'0')).join('');
  };
  canvas.onpointermove=e=>{
    if(!anchor||!e.isPrimary)return;
    const [x,y]=coords(e),[a,b]=anchor;
    if(Math.abs(a-x)*base.width<1||Math.abs(b-y)*base.height<1)return;
    rect=[Math.min(a,x),Math.min(b,y),Math.max(a,x),Math.max(b,y)];
    paint();
  };
  canvas.onlostpointercapture=()=>{anchor=null;};
  $('[data-cancel]').onclick=()=>dialog.close();
  dialog.oncancel=e=>{if(saving)e.preventDefault();};
  const leave=()=>dialog.close();
  window.addEventListener('hashchange',leave,{once:true});
  dialog.onclose=()=>{
    window.removeEventListener('hashchange',leave);
    cancelAnimationFrame(frame);dialog.remove();
  };
  $('[data-done]').onclick=async()=>{
    saving=dialog.inert=true;note.textContent='正在处理原图…';
    try{
      const output=raster(img,Infinity);
      for(const op of [...history,current()].filter(Boolean))process(output,op);
      const encode=type=>new Promise(resolve=>output.toBlob(resolve,type,.97));
      let blob=await encode('image/png');
      if(blob?.size>8388608)blob=await encode('image/webp');
      if(!blob||blob.size>8388608)throw Error('结果超过 8 MB，请缩小裁切范围');
      if(!dialog.open)return;
      await accept(new File([blob],'cutout.'+blob.type.split('/')[1],{type:blob.type}),output.width/output.height);
      dialog.close();
    }catch(e){note.textContent=e.message;}
    finally{saving=dialog.inert=false;}
  };
  document.body.append(dialog);dialog.showModal();select('crop');
}
