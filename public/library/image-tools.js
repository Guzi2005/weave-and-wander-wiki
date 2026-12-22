import {perforations} from './stamps/perforations.js';
import {surface,layer,bounds,renderLayer,composite} from './image-layers.js';
import {skyMask} from './matte.js';

const tools={layers:'图层',tone:'调色',cut:'抠图',crop:'裁切'};
const icons={
  layers:'M3 8 12 3 21 8 12 13Z M3 12 12 17 21 12 M3 16 12 21 21 16',
  tone:'M4 6h5m4 0h7M4 12h10m4 0h2M4 18h3m4 0h9M9 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m5 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  cut:'M4 20 16 8l2 2L6 22Zm3-18 1 3 3 1-3 1-1 3-1-3-3-1 3-1Zm12 12v6m-3-3h6M17 2v3m-1.5-1.5h3',
  crop:'M6 2v14q0 2 2 2h14M2 6h14q2 0 2 2v14',
  undo:'M9 4 3 10l6 6M3 10h11q7 0 7 6t-7 6',
  redo:'M15 4l6 6-6 6m6-6H10q-7 0-7 6t7 6',
  bg:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18Zm0 0v18M8 5v14M5 7v10',
  up:'m6 15 6-6 6 6',down:'m6 9 6 6 6-6',
  copy:'M8 8h12v13H8ZM16 5V3H4v13h1',
  remove:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7',
  eye:'M2 12Q12-3 22 12 12 27 2 12ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0'
};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[k]}"/></svg>`;
const action=(k,title)=>`<button data-${k} aria-label="${title}" title="${title}">${icon(k)}</button>`;
const tones={brightness:'亮度',contrast:'对比度',saturation:'饱和度',warmth:'色温',highlights:'高光',shadows:'阴影'};
const methods={sample:'取色',white:'去白底',black:'去黑底',lightEdge:'清白边',darkEdge:'清黑边'};
const range=(key,label,min,max,value)=>`<label class="it-range">${label}<output>${value}</output>
  <input type="range" data-key="${key}" min="${min}" max="${max}" value="${value}"></label>`;
const markup=`<header><button data-cancel>取消</button><div>${action('undo','撤销')}${action('redo','重做')}${action('bg','切换预览底色')}<button data-reset>还原</button></div><button data-done>完成</button></header>
  <div class="it-stage"><canvas></canvas><i class="it-brush" aria-hidden="true"></i><span role="status"></span></div>
  <aside><div class="it-panel">
    <section data-panel="layers">
      <div class="it-line"><strong>图层</strong><button data-add>＋ 添加图片</button><input type="file" accept="image/*" hidden></div>
      <div class="it-list"></div>
      <div class="it-line it-arrange">${action('up','上移一层')}${action('down','下移一层')}${action('copy','复制图层')}${action('remove','删除图层')}</div>
      ${range('opacity','不透明度',0,100,100)}${range('scale','缩放',5,400,100)}
      <p>在画布上拖动选中图层。完成时合并可见图层。</p>
    </section>
    <section data-panel="tone"><div class="it-line"><strong>调色</strong><button data-neutral>重置调色</button></div>
      ${Object.entries(tones).map(([k,v])=>range(k,v,-100,100,0)).join('')}
    </section>
    <section data-panel="cut">
      <div class="it-auto"><button data-ai>${icon('cut')}提取主体</button><button data-sky>去天空</button></div>
      <p>AI 在本机提取主体，去天空保留地面和建筑。</p>
      <div class="it-repair" hidden>
        <div class="it-modes"><button data-mode="restore">恢复</button><button data-mode="erase">擦除</button></div>
        ${range('brush','画笔大小',2,90,24)}
      </div>
      <div class="it-modes">${Object.entries(methods).map(([k,v])=>`<button data-mode="${k}">${v}</button>`).join('')}</div>
      ${range('tolerance','色差容限',0,255,28)}${range('soft','柔化',0,100,24)}
      <label class="it-switch">全图同色<input type="checkbox"></label>
      <p data-hint></p><button data-step>应用抠图</button>
    </section>
    <section data-panel="crop"><strong>裁切画布</strong><p>拖出保留范围，重新拖动可改选。</p><button data-crop>应用裁切</button></section>
  </div><nav aria-label="编辑工具">${Object.entries(tools).map(([k,v])=>`<button data-tool="${k}">${icon(k)}${v}</button>`).join('')}</nav></aside>`;

async function load(src){
  const img=new Image();
  img.crossOrigin='anonymous';img.src=src;
  try{await img.decode();}catch{throw Error('无法读取图片，请先上传本地图片');}
  if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>32000000)
    throw Error('请选择不超过 3200 万像素的图片');
  return img;
}

export async function editImage(src,accept,status,{cutout=false,stamp=false}={}){
  if(!src)return;
  if(!document.querySelector('link[data-image-tools]')){
    const css=document.createElement('link');
    css.rel='stylesheet';css.href='/library/image-tools.css';css.dataset.imageTools='';
    document.head.append(css);
  }
  let img;
  try{img=await load(src);}catch(e){status.textContent=e.message;return;}
  const dialog=document.createElement('dialog');
  dialog.className='image-tools';dialog.setAttribute('aria-label','编辑图片');
  dialog.innerHTML=markup;
  if(cutout)dialog.querySelector('[data-tool=crop]').remove();
  const $=s=>dialog.querySelector(s),all=s=>[...dialog.querySelectorAll(s)];
  const canvas=$('canvas'),note=$('[role=status]'),file=$('[type=file]');
  if(stamp){
    dialog.classList.add('it-stamp');
    dialog.setAttribute('aria-label','编辑邮票');
    $('header').insertAdjacentHTML('afterbegin','<strong>编辑邮票</strong>');
    $('[data-done]').textContent='保存';
    const original=document.createElement('div');
    original.className='it-original';
    original.innerHTML='<strong>原图</strong><div></div>';
    original.lastChild.append(img);
    $('.it-stage').before(original);
    $('.it-stage').insertAdjacentHTML('beforebegin','<div class="it-proof"><strong>效果预览</strong><button data-zoom>放大齿孔</button></div>');
    $('.it-auto').hidden=$('.it-auto + p').hidden=true;
    $('[data-panel=cut]').insertAdjacentHTML('afterbegin',`<strong>邮票齿孔</strong>
      <p>自动取样四边底色，只清除与外缘连通的背景。票心保持原样。</p>
      ${range('depth','边缘宽度（短边 %）',1,40,12)}
      <button data-perforate>识别齿孔并去底</button>
      <button data-manual>手动修边</button>`);
    for(const key of ['tolerance','soft'])$('[data-perforate]').before($('[data-key='+key+']').parentElement);
    $('[data-zoom]').onclick=()=>{
      const zoom=$('.it-stage').classList.toggle('it-zoom');
      cache.clear();
      $('[data-zoom]').textContent=zoom?'适应窗口':'放大齿孔';
      paint();
    };
  }
  const frame={x:0,y:0,w:img.naturalWidth,h:img.naturalHeight};
  const initial={frame,layers:[layer(img,'原图',frame)],index:0};
  // Stamp brush strokes store full-resolution RGBA masks. Target 192 MB of history.
  const historyLimit=stamp?Math.max(2,Math.min(24,Math.floor(48000000/(frame.w*frame.h)))):24;
  const undo=[],redo=[],cache=new Map();
  let state=initial,tool=cutout||stamp?'cut':'layers',mode='sample',draft=null,drag=null,pending=0,bg=0,worker,saving=false;
  const active=()=>state.layers[state.index];
  // Changing extraction strategy must start from the unmasked layer.
  const unmasked=()=>active().ops.at(-1)?.mask?{...active(),ops:active().ops.slice(0,-1)}:active();
  const brushing=()=>mode==='erase'||mode==='restore';
  const field=k=>$('[data-key="'+k+'"]');
  const local=(l=active())=>l.scale/Math.min(frame.w/l.img.naturalWidth,frame.h/l.img.naturalHeight)*100;
  const patch=changes=>({...state,layers:state.layers.map((l,i)=>i===state.index?{...l,...changes}:l)});
  const append=op=>patch({ops:[...active().ops,op]});
  function result(){
    if(!draft)return state;
    if(tool==='crop')return {...state,frame:draft};
    return append({...draft,tolerance:+field('tolerance').value,soft:+field('soft').value,all:$('[type=checkbox]').checked});
  }
  function record(previous){
    undo.push(previous);
    if(undo.length>historyLimit)undo.shift();
    redo.length=0;
  }
  function commit(next){
    if(next!==state)record(state);
    state=next;draft=null;refresh();
  }
  function preview(l){
    const old=cache.get(l.img);
    if(old?.tone===l.tone&&old.ops===l.ops)return old.raster;
    const limit=stamp&&$('.it-stage').classList.contains('it-zoom')?3072:1280;
    const raster=renderLayer(l,limit);
    cache.set(l.img,{tone:l.tone,ops:l.ops,raster});
    return raster;
  }
  function paint(){
    cancelAnimationFrame(pending);
    const zoom=$('.it-stage').classList.contains('it-zoom');
    const ctx=composite(canvas,tool==='crop'?state:result(),zoom?3072:1280,preview);
    canvas.style.setProperty('--aspect',canvas.width/canvas.height);
    const f=state.frame;
    if(tool==='crop'&&draft){
      const x=(draft.x-f.x)*canvas.width/f.w,y=(draft.y-f.y)*canvas.height/f.h;
      const w=draft.w*canvas.width/f.w,h=draft.h*canvas.height/f.h;
      ctx.fillStyle='#0009';ctx.beginPath();ctx.rect(0,0,canvas.width,canvas.height);ctx.rect(x,y,w,h);ctx.fill('evenodd');
      ctx.strokeStyle='white';ctx.lineWidth=2;ctx.strokeRect(x,y,w,h);
    }
    $('[data-step]').disabled=$('[data-crop]').disabled=!draft;
    $('[data-done]').disabled=!draft&&!undo.length;
    $('[data-undo]').disabled=!draft&&!undo.length;
    $('[data-redo]').disabled=!!draft||!redo.length;
  }
  function refresh(){
    note.textContent='';
    for(const key of cache.keys())if(!state.layers.some(l=>l.img===key))cache.delete(key);
    dialog.dataset.tool=tool;
    dialog.classList.toggle('it-brushing',tool==='cut'&&brushing());
    for(const el of all('[data-panel]'))el.hidden=el.dataset.panel!==tool;
    for(const b of all('[data-tool]'))b.setAttribute('aria-pressed',b.dataset.tool===tool);
    for(const b of all('[data-mode]'))b.setAttribute('aria-pressed',b.dataset.mode===mode);
    const l=active();
    $('.it-repair').hidden=!l.ops.at(-1)?.mask;
    $('.it-switch').hidden=mode.endsWith('Edge')||brushing();
    for(const k of ['soft','tolerance'])field(k).parentElement.hidden=!stamp&&brushing();
    $('[data-step]').hidden=brushing();
    $('[data-hint]').textContent=brushing()?'在图层上涂抹，修补识别范围。':mode==='sample'?'点选画面中要移除的颜色。':mode.endsWith('Edge')?'仅清理透明交界处的残色。':'从图层边缘向内清除。';
    for(const k of [...Object.keys(tones),'scale','opacity']){
      const input=field(k);
      input.value=k==='scale'?Math.round(local()):k==='opacity'?l.opacity:l.tone[k]||0;
      input.previousElementSibling.value=input.value+(k in tones?'':'%');
    }
    $('[data-up]').disabled=state.index===state.layers.length-1;
    $('[data-down]').disabled=!state.index;
    $('[data-remove]').disabled=state.layers.length===1;
    $('.it-list').replaceChildren();
    state.layers.forEach((item,i)=>{
      const row=document.createElement('div');
      row.innerHTML='<button class="it-pick"><canvas width="40" height="40"></canvas><span></span></button>'+action('eye',item.visible?'隐藏图层':'显示图层');
      row.querySelector('span').textContent=item.name;
      const pick=row.firstChild,eye=row.lastChild;
      pick.setAttribute('aria-pressed',l===item);
      eye.setAttribute('aria-pressed',item.visible);
      const p=preview(item),k=40/Math.max(p.width,p.height);
      pick.querySelector('canvas').getContext('2d').drawImage(p,(40-k*p.width)/2,(40-k*p.height)/2,k*p.width,k*p.height);
      pick.onclick=()=>{state={...state,index:i};refresh();};
      eye.onclick=()=>commit({...state,layers:state.layers.map(a=>a===item?{...a,visible:!a.visible}:a)});
      $('.it-list').prepend(row);
    });
    paint();
  }

  for(const b of all('[data-tool]'))b.onclick=()=>{
    if(tool===b.dataset.tool)return;
    const next=result();
    tool=b.dataset.tool;mode='sample';
    $('.it-panel').scrollTop=0;
    commit(next);
    if(!active().visible&&['tone','cut'].includes(tool))note.textContent='当前图层已隐藏';
  };
  for(const b of all('[data-mode]'))b.onclick=()=>{
    mode=b.dataset.mode;
    draft=mode==='sample'||brushing()?null:{mode,color:Array(3).fill(['white','lightEdge'].includes(mode)?255:0)};
    refresh();
  };
  $('[data-step]').onclick=$('[data-crop]').onclick=()=>commit(result());
  $('[data-neutral]').onclick=()=>commit(patch({tone:{}}));
  $('[data-bg]').onclick=()=>$('.it-stage').style.background=['','#232429','#fff'][++bg%3];
  $('[data-reset]').onclick=()=>{
    tool=stamp?'cut':'layers';mode='sample';$('[type=checkbox]').checked=false;
    for(const k of stamp?['soft','tolerance','depth']:['soft','tolerance'])field(k).previousElementSibling.value=field(k).value=field(k).defaultValue;
    commit(initial);
  };
  $('[data-undo]').onclick=()=>{
    if(draft)draft=null;
    else if(undo.length){redo.push(state);state=undo.pop();}
    mode='sample';refresh();
  };
  $('[data-redo]').onclick=()=>{if(redo.length){undo.push(state);state=redo.pop();refresh();}};
  function move(offset){
    const layers=state.layers.slice(),index=state.index+offset;
    layers.splice(index,0,...layers.splice(state.index,1));
    commit({...state,layers,index});
  }
  $('[data-up]').onclick=()=>move(1);
  $('[data-down]').onclick=()=>move(-1);
  $('[data-remove]').onclick=()=>{
    const layers=state.layers.filter((_,i)=>i!==state.index);
    commit({...state,layers,index:Math.min(state.index,layers.length-1)});
  };
  function insert(item){
    const layers=state.layers.slice(),index=state.index+1;
    layers.splice(index,0,item);
    commit({...state,layers,index});
  }
  $('[data-copy]').onclick=()=>insert({...active(),name:active().name+' 副本'});
  $('[data-add]').onclick=()=>file.click();
  file.onchange=async()=>{
    const blob=file.files[0];if(!blob)return;
    const url=URL.createObjectURL(blob);
    try{
      const picture=await load(url);
      if(dialog.open)insert(layer(picture,blob.name,state.frame));
    }catch(e){note.textContent=e.message;}
    finally{URL.revokeObjectURL(url);file.value='';}
  };
  for(const input of all('input[type=range]')){
    const k=input.dataset.key;
    let sliding=false;
    input.oninput=()=>{
      const v=+input.value;
      input.previousElementSibling.value=v+(['scale','opacity'].includes(k)?'%':'');
      if(tool!=='cut'){
        if(!sliding)record(state);
        sliding=true;
        state=patch(k==='scale'?{scale:active().scale*v/local()}:k==='opacity'?{opacity:v}:{tone:{...active().tone,[k]:v}});
      }
      cancelAnimationFrame(pending);pending=requestAnimationFrame(paint);
    };
    input.onchange=()=>{sliding=false;refresh();};
  }
  $('[type=checkbox]').onchange=paint;
  function coords(e){
    const box=canvas.getBoundingClientRect(),f=state.frame;
    const clamp=x=>Math.max(0,Math.min(1,x));
    return [f.x+clamp((e.clientX-box.left)/box.width)*f.w,f.y+clamp((e.clientY-box.top)/box.height)*f.h];
  }
  function stroke(x,y){
    const {ctx}=drag;
    ctx.beginPath();
    if(x===drag.x&&y===drag.y){
      ctx.arc(x,y,ctx.lineWidth/2,0,Math.PI*2);ctx.fill();
    }else{
      ctx.moveTo(drag.x,drag.y);ctx.lineTo(x,y);ctx.stroke();
    }
    drag.x=x;drag.y=y;
    cache.delete(active().img);
    cancelAnimationFrame(pending);pending=requestAnimationFrame(paint);
  }
  canvas.onpointerdown=e=>{
    if(e.button||!e.isPrimary)return;
    const [x,y]=coords(e);
    if(tool==='cut'&&brushing()){
      const l=active(),box=bounds(l),previous=l.ops.at(-1)?.mask;
      if(!previous||x<box.x||x>box.x+box.w||y<box.y||y>box.y+box.h)return;
      const mask=surface(previous.width,previous.height),ctx=mask.getContext('2d');
      ctx.drawImage(previous,0,0);
      const sx=mask.width/box.w,sy=mask.height/box.h;
      ctx.setTransform(sx,0,0,sy,-box.x*sx,-box.y*sy);
      ctx.lineWidth=+field('brush').value*state.frame.w/canvas.getBoundingClientRect().width;
      ctx.lineCap='round';
      ctx.globalCompositeOperation=mode==='erase'?'destination-out':'source-over';
      record(state);state=patch({ops:[...l.ops.slice(0,-1),{...l.ops.at(-1),mask}]});
      drag={ctx,x,y};canvas.setPointerCapture(e.pointerId);stroke(x,y);return;
    }
    if(tool==='crop'||tool==='layers'){
      drag={x,y,start:state};canvas.setPointerCapture(e.pointerId);return;
    }
    if(tool!=='cut'||mode!=='sample')return;
    const b=bounds(active()),point=[(x-b.x)/b.w,(y-b.y)/b.h];
    if(point.some(v=>v<0||v>=1)){note.textContent='请在当前图层内取色';return;}
    const p=preview({...active(),tone:{}});
    const rgba=p.getContext('2d').getImageData(Math.floor(p.width*point[0]),Math.floor(p.height*point[1]),1,1).data;
    if(!rgba[3]){note.textContent='此处已透明，请另选取样点';return;}
    draft={mode,point,color:Array.from(rgba.slice(0,3))};paint();
  };
  canvas.onpointermove=e=>{
    if(tool==='cut'&&brushing()){
      const box=$('.it-stage').getBoundingClientRect();
      const ring=$('.it-brush');
      ring.style.left=(e.clientX-box.left+$('.it-stage').scrollLeft)+'px';
      ring.style.top=(e.clientY-box.top+$('.it-stage').scrollTop)+'px';
      ring.style.width=field('brush').value+'px';
    }
    if(!drag||!e.isPrimary)return;
    const [x,y]=coords(e),dx=x-drag.x,dy=y-drag.y;
    if(drag.ctx){stroke(x,y);return;}
    const l=drag.start.layers[drag.start.index];
    if(tool==='layers'){
      if(state===drag.start)record(state);
      state=patch({x:l.x+dx,y:l.y+dy});
    }else if(Math.abs(dx)>=1&&Math.abs(dy)>=1){
      draft={x:Math.min(x,drag.x),y:Math.min(y,drag.y),w:Math.abs(dx),h:Math.abs(dy)};
    }
    paint();
  };
  canvas.onlostpointercapture=()=>{drag=null;refresh();};
  function busy(value){
    saving=value;
    $('aside').inert=$('header div').inert=$('.it-stage').inert=value;
    $('[data-done]').disabled=value;
    dialog.setAttribute('aria-busy',String(value));
  }
  function applyMask(mask,w,h){
    const c=surface(w,h),context=c.getContext('2d'),alpha=context.createImageData(w,h);
    mask.forEach((a,i)=>alpha.data[i*4+3]=a);
    context.putImageData(alpha,0,0);
    const l=active(),k=1280/Math.max(l.img.naturalWidth,l.img.naturalHeight);
    const matte=surface(l.img.naturalWidth*k,l.img.naturalHeight*k);
    matte.getContext('2d').drawImage(c,0,0,matte.width,matte.height);
    mode='restore';commit(patch({ops:[...unmasked().ops,{mask:matte}]}));
    note.textContent='可用恢复和擦除画笔修补';
  }
  if(stamp){
    function trim(auto){
      if(!active().visible){note.textContent='请先显示当前图层';return;}
      const l=auto?unmasked():active();
      if(!auto&&l.ops.at(-1)?.mask){mode='erase';refresh();return;}
      const mask=surface(l.img.naturalWidth,l.img.naturalHeight);
      const ctx=mask.getContext('2d',{willReadFrequently:true});
      if(auto){
        const raster=renderLayer({...l,tone:{}},Infinity);
        const pixels=raster.getContext('2d').getImageData(0,0,mask.width,mask.height);
        const alpha=perforations(pixels,+field('depth').value,+field('tolerance').value,+field('soft').value);
        if(!alpha){note.textContent='未能区分票边与底色，请调整边缘宽度或手动修边';return;}
        ctx.putImageData(new ImageData(alpha,mask.width,mask.height),0,0);
      }else ctx.fillRect(0,0,mask.width,mask.height);
      mode='erase';
      commit(patch({ops:[...l.ops,{mask,exact:true}]}));
    }
    $('[data-perforate]').onclick=()=>trim(true);
    $('[data-manual]').onclick=()=>trim(false);
  }
  $('[data-sky]').onclick=()=>{
    if(!active().visible){note.textContent='请先显示当前图层';return;}
    draft=null;mode='sample';refresh();
    const p=preview(unmasked());
    const mask=skyMask(p.getContext('2d').getImageData(0,0,p.width,p.height));
    if(!mask){note.textContent='未识别到与顶部相连的天空，可改用取色';return;}
    applyMask(mask,p.width,p.height);
  };
  $('[data-ai]').onclick=()=>{
    if(!active().visible){note.textContent='请先显示当前图层';return;}
    draft=null;mode='sample';refresh();
    const input=surface(320,320),ctx=input.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,320,320);
    ctx.drawImage(preview(unmasked()),0,0,320,320);
    const pixels=ctx.getImageData(0,0,320,320).data;
    busy(true);note.textContent='正在本机识别主体…';
    function fail(message){
      worker?.terminate();worker=null;busy(false);paint();note.textContent=message;
    }
    try{
      worker??=new Worker('/library/subject-worker.js',{type:'module'});
      worker.onerror=()=>fail('无法启动本地抠图模型，请重试');
      worker.onmessage=({data:{mask,error}})=>{
        if(error){fail(error);return;}
        busy(false);applyMask(mask,320,320);
      };
      worker.postMessage(pixels,[pixels.buffer]);
    }catch{fail('当前环境无法启动本地抠图模型');}
  };
  const leave=()=>dialog.close();
  $('[data-cancel]').onclick=leave;
  window.addEventListener('hashchange',leave,{once:true});
  dialog.onclose=()=>{
    window.removeEventListener('hashchange',leave);
    worker?.terminate();cancelAnimationFrame(pending);dialog.remove();
  };
  $('[data-done]').onclick=async()=>{
    if(saving)return;
    busy(true);note.textContent='正在合成原图…';
    try{
      const output=surface(1,1);
      const ctx=composite(output,result(),Infinity,l=>renderLayer(l,Infinity));
      let visible=false;
      for(let y=0;y<output.height&&!visible;y+=128){
        const pixels=ctx.getImageData(0,y,output.width,Math.min(128,output.height-y)).data;
        for(let i=3;i<pixels.length;i+=4)if(pixels[i]){visible=true;break;}
      }
      if(!visible)throw Error('图像已全透明，请检查图层和抠图范围');
      const encode=type=>new Promise(resolve=>output.toBlob(resolve,type,.97));
      let blob=await encode('image/png');
      if(blob?.size>8388608)blob=await encode('image/webp');
      if(!blob||blob.size>8388608)throw Error('结果超过 8 MB，请缩小裁切范围');
      if(!dialog.open)return;
      await accept(new File([blob],'cutout.'+blob.type.split('/')[1],{type:blob.type}),output.width/output.height);
      dialog.close();
    }catch(e){note.textContent=e.message;}
    finally{busy(false);}
  };
  document.body.append(dialog);dialog.showModal();refresh();
  if(cutout)$('[data-ai]').click();
}
