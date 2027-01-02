import {perforations} from './stamps/perforations.js';
import {surface,layer,bounds,renderLayer,composite,correctLayers} from './image-layers.js';
import {correctCanvas,projection} from './photo-correction.js';
import {photoEdges,steadyPoint} from './image-edges.js';
import {skyMask} from './matte.js';
import {cropSettings,sameBox} from './image-crop.js';
import {cropControls,rememberCrop} from './image-crop-ui.js';
import {bindImageViewport} from './image-viewport.js';
import {bindPrecision} from './image-precision.js';

const tools={layers:'图层',correct:'矫正',crop:'裁剪',tone:'调色',cut:'抠图'};
const subjectDefaults={threshold:50,edge:0,feather:57};
const straight={turn:0,angle:0,horizontal:0,vertical:0};
const icons={
  compare:'M12 2v20M9 5H3v14h6m6-14h6v14h-6M6 9v6m12-6v6',
  layers:'M3 8 12 3 21 8 12 13Z M3 12 12 17 21 12 M3 16 12 21 21 16',
  tone:'M4 6h5m4 0h7M4 12h10m4 0h2M4 18h3m4 0h9M9 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m5 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  cut:'M4 20 16 8l2 2L6 22Zm3-18 1 3 3 1-3 1-1 3-1-3-3-1 3-1Zm12 12v6m-3-3h6M17 2v3m-1.5-1.5h3',
  crop:'M6 2v14q0 2 2 2h14M2 6h14q2 0 2 2v14',
  correct:'M6 4h12l4 16H2ZM12 4v16M4 12h16',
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
const range=(key,label,min,max,value,step=1)=>`<div class="it-range">${label}
  <input type="number" aria-label="${label}数值" min="${min}" max="${max}" step="${step}" value="${value}">
  <input type="range" aria-label="${label}" data-key="${key}" min="${min}" max="${max}" step="${step}" value="${value}"></div>`;
// Let the browser paint the pressed/busy state before CPU-heavy canvas work.
const afterPaint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
const markup=`<header><button data-cancel>取消</button><div>${action('undo','撤销')}${action('redo','重做')}${action('bg','切换预览底色')}${action('compare','按住查看原图')}<button data-reset>还原</button></div><button data-done>完成</button></header>
  <div class="it-stage"><canvas></canvas><i class="it-brush" aria-hidden="true"></i><span data-size></span>
    <button type="button" data-fit aria-label="适应窗口" title="滚轮缩放视图，按住右键平移，点击适应窗口">视图 100%</button></div><output class="it-notice" role="status" aria-live="polite"></output>
  <aside><div class="it-panel">
    <section data-panel="layers">
      <div class="it-line"><strong>图层</strong><button data-add>＋ 添加图片</button><input type="file" accept="image/*" hidden></div>
      <div class="it-list"></div>
      <div class="it-line it-arrange">${action('up','上移一层')}${action('down','下移一层')}${action('copy','复制图层')}${action('remove','删除图层')}</div>
      ${range('opacity','不透明度 %',0,100,100)}${range('scale','图层缩放 %',5,400,100)}
      <p>在画布上拖动选中图层。完成时合并可见图层。</p>
    </section>
    <section data-panel="tone"><div class="it-line"><strong>调色</strong><button data-neutral>重置调色</button></div>
      ${Object.entries(tones).map(([k,v])=>range(k,v,-100,100,0)).join('')}
    </section>
    <section data-panel="cut">
      <div class="it-auto"><button data-ai>${icon('cut')}提取主体</button><button data-sky>去天空</button>
        <button data-outline>边缘识别</button><button data-manual>手动修边</button></div>
      <details class="it-edge-options"><summary>边缘识别参数</summary>
        ${range('outlineThreshold','轮廓阈值',8,110,52)}
        ${range('gap','补缝强度',0,10,5)}
        <p>适合浅底单主体。降低阈值找回浅色边缘，增加补缝连接断开的花边。再点「边缘识别」会替换当前蒙版。</p>
      </details>
      <div class="it-subject" hidden>
        <div class="it-line"><strong>主体蒙版</strong><button data-subject-reset>重置参数</button></div>
        ${range('threshold','保留阈值',1,99,subjectDefaults.threshold)}
        ${range('edge','收缩 − / 扩张 ＋',-16,16,0)}
        ${range('feather','边缘羽化',0,100,subjectDefaults.feather)}
        <p>降低阈值保留更多细节，增加羽化让边缘更柔和。</p>
      </div>
      <div class="it-repair" hidden>
        <div class="it-modes"><button data-mode="restore">恢复</button><button data-mode="erase">擦除</button></div>
        <div class="it-modes"><button data-mode="keepArea">圈选恢复</button><button data-mode="cutArea">圈选擦除</button></div>
        ${range('brush','画笔大小',2,90,24)}
        ${range('steady','防抖 %',0,100,45)}
        <p data-repair-tip></p>
      </div>
      <div class="it-modes">${Object.entries(methods).map(([k,v])=>`<button data-mode="${k}">${v}</button>`).join('')}</div>
      ${range('tolerance','色差容限',0,255,28)}${range('soft','柔化',0,100,24)}
      <label class="it-switch">全图同色<input type="checkbox" data-all-colors></label>
      <p data-hint></p><button data-step>应用抠图</button>
    </section>
    <section data-panel="correct">
      <div class="it-line"><strong>矫正</strong><button data-straight>重置矫正</button></div>
      <div class="it-modes"><button data-turn="-90">左转 90°</button><button data-turn="90">右转 90°</button></div>
      ${range('angle','拉直 °',-45,45,0,.1)}
      ${range('horizontal','水平透视',-55,55,0)}
      ${range('vertical','垂直透视',-55,55,0)}
      <label class="it-switch">参考网格<input type="checkbox" data-grid checked></label>
      <p>矫正整个画布，网格不会导出。可在矫正后裁去透明边角。</p>
      <button data-correct>应用矫正</button>
    </section>
    <section data-panel="crop">
      <div class="it-line"><strong>裁剪</strong><button data-uncrop>恢复整图</button></div>
      <p>拖动边角调整选区，长按慢调。Alt + 滚轮逐像素收放选区。</p>
      <div class="it-box">${['左','上','宽','高'].map((v,i)=>`<label>${v}<input type="number" data-box="${'xywh'[i]}" min="${i>1?1:0}" step="1"></label>`).join('')}</div>
      ${range('radius','圆角半径（像素）',0,100,0)}
      <div class="it-crop-actions">
        <button data-recent title="按原图比例套用上次选区，圆角按像素保留"></button>
        <button data-crop>应用裁剪</button>
      </div>
    </section>
  </div><nav aria-label="编辑工具">${Object.entries(tools).map(([k,v])=>`<button data-tool="${k}">${icon(k)}${v}</button>`).join('')}</nav></aside>`;

async function load(src){
  const img=new Image();
  img.crossOrigin='anonymous';img.src=src;
  try{await img.decode();}catch{throw Error('无法读取图片，请先上传本地图片');}
  if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>32000000)
    throw Error('请选择不超过 3200 万像素的图片');
  return img;
}

export async function editImage(src,accept,status,{cutout=false,stamp=false,photo=false,card=false,applyToLayer=false,localCopy=false}={}){
  if(!src||document.querySelector('dialog.image-tools[open]'))return;
  const dialog=document.createElement('dialog');
  dialog.className='image-tools';dialog.setAttribute('aria-label','编辑图片');
  const leave=()=>dialog.close();
  window.addEventListener('hashchange',leave,{once:true});
  dialog.onclose=()=>{
    window.removeEventListener('hashchange',leave);
    dialog.remove();
  };
  status.textContent='';
  dialog.innerHTML='<header><button data-cancel>取消</button></header><div class="it-loading" role="status">正在加载图片…</div>';
  dialog.querySelector('[data-cancel]').onclick=leave;
  dialog.setAttribute('aria-busy','true');
  document.body.append(dialog);dialog.showModal();
  let style=document.querySelector('link[data-image-tools]');
  if(!style){
    style=document.createElement('link');
    style.rel='stylesheet';
    style.href='/library/image-tools.css?v='+encodeURIComponent(new URL('.',import.meta.url).pathname);
    style.dataset.imageTools='';
    style.onerror=()=>style.remove();
    document.head.append(style);
  }
  let img;
  try{
    const ready=style.sheet?null:new Promise((resolve,reject)=>{
      style.addEventListener('load',resolve,{once:true});
      style.addEventListener('error',()=>reject(Error('编辑器样式加载失败，请再试一次')),{once:true});
    });
    [img]=await Promise.all([load(src),ready]);
    await afterPaint();
  }catch(e){
    if(dialog.open){status.textContent=e.message;leave();}
    return;
  }
  if(!dialog.open)return;
  dialog.removeAttribute('aria-busy');
  dialog.innerHTML=markup;
  if(localCopy)dialog.querySelector('[data-done]').textContent='保存到本机';
  if(cutout)dialog.querySelector('[data-tool=crop]').remove();
  if(applyToLayer)dialog.querySelector('[data-done]').textContent='应用到图层';
  if(card){
    dialog.setAttribute('aria-label','矫正卡片');
    dialog.querySelector('[data-done]').textContent='保存';
  }
  if(!photo&&!card)dialog.querySelector('[data-tool=correct]').remove();
  const $=s=>dialog.querySelector(s),all=s=>[...dialog.querySelectorAll(s)];
  const canvas=$('canvas'),note=$('[role=status]'),file=$('[type=file]');
  let noticeTimer;
  function notify(message,temporary=false){
    clearTimeout(noticeTimer);
    note.textContent=message;
    if(temporary)noticeTimer=setTimeout(()=>note.textContent='',2000);
  }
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
    $('.it-auto').hidden=$('.it-edge-options').hidden=true;
    $('[data-manual]').remove();
    $('[data-panel=cut]').insertAdjacentHTML('afterbegin',`<strong>邮票齿孔</strong>
      <p>自动取样四边底色，只清除与外缘连通的背景。票心保持原样。</p>
      ${range('depth','边缘宽度（短边 %）',1,40,12)}
      <button data-perforate>识别齿孔并去底</button>
      <button data-manual>手动修边</button>`);
    for(const key of ['tolerance','soft'])$('[data-perforate]').before($('[data-key='+key+']').parentElement);
  }
  const frame={x:0,y:0,w:img.naturalWidth,h:img.naturalHeight};
  const initial={frame,layers:[layer(img,'原图',frame)],index:0};
  // Manual brush strokes store full-resolution RGBA masks. Target 192 MB of history.
  const historyLimit=Math.max(2,Math.min(24,Math.floor(48000000/(frame.w*frame.h))));
  const undo=[],redo=[],cache=new Map();
  const startTool=card?'correct':photo||cutout||stamp?'cut':'layers';
  let state=initial,tool=startTool,mode='sample',draft=null,drag=null,pending=0,bg=0,worker,saving=false;
  let beforeCrop=startTool,lastGesture;
  const cropFrame=()=>state.cropBase||state.frame;
  const crop=cropControls(dialog,canvas,()=>({frame:cropFrame(),box:state.frame}),changeCrop);
  const fitLimit=Math.min(2560,Math.max(1280,Math.ceil(1000*window.devicePixelRatio)));
  let previewLimit=fitLimit,comparing=false;
  const viewport=bindImageViewport(dialog,canvas,crop.position,zoomed=>{
    const limit=zoomed?3072:fitLimit;
    if(limit===previewLimit||!dialog.open)return;
    previewLimit=limit;
    cache.clear();
    paint();
  });
  const active=()=>state.layers[state.index];
  // Changing extraction strategy must start from the unmasked layer.
  const unmasked=()=>active().ops.at(-1)?.mask?{...active(),ops:active().ops.slice(0,-1)}:active();
  const brushing=()=>mode==='erase'||mode==='restore';
  const circling=()=>mode==='keepArea'||mode==='cutArea';
  const repairing=()=>brushing()||circling();
  const field=k=>$('[data-key="'+k+'"]');
  const local=(l=active())=>l.scale/Math.min(state.frame.w/l.img.naturalWidth,state.frame.h/l.img.naturalHeight)*100;
  const patch=changes=>({...state,layers:state.layers.map((l,i)=>i===state.index?{...l,...changes}:l)});
  const append=op=>patch({ops:[...active().ops,op]});
  function result(){
    if(!draft)return state;
    if(tool==='correct')return correctLayers(state,draft);
    return append({...draft,tolerance:+field('tolerance').value,soft:+field('soft').value,all:$('[data-all-colors]').checked});
  }
  function record(previous,gesture){
    if(gesture&&gesture===lastGesture)return;
    lastGesture=gesture;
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
    const raster=renderLayer(l,previewLimit);
    cache.set(l.img,{tone:l.tone,ops:l.ops,raster});
    return raster;
  }
  function paint(){
    cancelAnimationFrame(pending);
    if(comparing){
      composite(canvas,initial,previewLimit,preview);
      canvas.style.setProperty('--aspect',frame.w/frame.h);
      return;
    }
    const view=tool==='crop'?{...state,frame:cropFrame()}:tool==='correct'?state:result();
    const ctx=composite(canvas,view,previewLimit,preview);
    if(drag?.path){
      const f=state.frame,s=canvas.width/f.w;
      ctx.save();
      ctx.setTransform(s,0,0,canvas.height/f.h,-f.x*s,-f.y*canvas.height/f.h);
      ctx.beginPath();
      for(const [x,y] of drag.path)ctx.lineTo(x,y);
      ctx.closePath();
      ctx.fillStyle=drag.erase?'#ef483827':'#009c8827';ctx.fill();
      ctx.lineWidth=drag.pixel*3;ctx.strokeStyle='#17262c';ctx.stroke();
      ctx.setLineDash([drag.pixel*5,drag.pixel*4]);ctx.lineWidth=drag.pixel*1.5;
      ctx.strokeStyle='#fff';ctx.stroke();ctx.restore();
    }
    if(tool==='correct'){
      if(draft)correctCanvas(canvas,draft,previewLimit);
      if($('[data-grid]').checked){
        ctx.beginPath();
        for(let i=1;i<6;i++){
          const x=Math.floor(i*canvas.width/6)+.5,y=Math.floor(i*canvas.height/6)+.5;
          ctx.moveTo(x,0);ctx.lineTo(x,canvas.height);
          ctx.moveTo(0,y);ctx.lineTo(canvas.width,y);
        }
        ctx.lineWidth=3;ctx.strokeStyle='#0008';ctx.stroke();
        ctx.lineWidth=1;ctx.strokeStyle='#fffc';ctx.stroke();
      }
    }
    // Keep the CSS geometry independent of preview raster rounding.
    const aspect=tool==='correct'&&draft?canvas.width/canvas.height:view.frame.w/view.frame.h;
    canvas.style.setProperty('--aspect',aspect);
    const f=state.frame;
    if(tool==='crop')crop.present();
    const size=tool==='correct'&&draft?projection(f.w,f.h,draft):null;
    updateActions(size);
  }
  function updateActions(size){
    $('[data-size]').textContent=(size?.outW||state.frame.w)+' × '+(size?.outH||state.frame.h);
    $('[data-step]').disabled=$('[data-correct]').disabled=!draft;
    $('[data-done]').disabled=saving||!draft&&!undo.length;
    $('[data-undo]').disabled=!draft&&!undo.length;
    $('[data-redo]').disabled=!!draft||!redo.length;
  }
  function setField(key,value){
    const input=field(key);
    input.value=value;
    input.previousElementSibling.value=input.value;
  }
  function refresh(){
    if(!saving)notify('');
    for(const key of cache.keys())if(!state.layers.some(l=>l.img===key))cache.delete(key);
    dialog.dataset.tool=tool;
    canvas.tabIndex=tool==='crop'?0:-1;
    canvas.style.cursor='';
    if(repairing()&&!active().ops.at(-1)?.mask)mode='sample';
    dialog.classList.toggle('it-brushing',tool==='cut'&&brushing());
    for(const el of all('[data-panel]'))el.hidden=el.dataset.panel!==tool;
    for(const b of all('[data-tool]'))b.setAttribute('aria-pressed',b.dataset.tool===tool);
    for(const b of all('[data-mode]'))b.setAttribute('aria-pressed',b.dataset.mode===mode);
    const l=active();
    const subject=l.ops.at(-1)?.subject;
    $('.it-subject').hidden=!subject;
    for(const key of Object.keys(subjectDefaults))setField(key,(subject||subjectDefaults)[key]);
    for(const key of ['angle','horizontal','vertical'])setField(key,tool==='correct'&&draft?draft[key]:0);
    $('.it-repair').hidden=!l.ops.at(-1)?.mask;
    field('brush').parentElement.hidden=circling();
    $('[data-repair-tip]').textContent=circling()?'沿边缘画一圈，松开自动闭合。':'拖动画笔修边，防抖越高，笔迹越平滑。';
    $('[data-hint]').hidden=repairing();
    $('[data-all-colors]').parentElement.hidden=mode.endsWith('Edge')||repairing();
    for(const k of ['soft','tolerance'])field(k).parentElement.hidden=!stamp&&repairing();
    $('[data-step]').hidden=repairing();
    $('[data-hint]').textContent=mode==='sample'?'点选画面中要移除的颜色。':mode.endsWith('Edge')?'仅清理透明交界处的残色。':'从图层边缘向内清除。';
    for(const k of [...Object.keys(tones),'scale','opacity']){
      setField(k,k==='scale'?Math.round(local()):k==='opacity'?l.opacity:l.tone[k]||0);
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
    if(b.dataset.tool==='crop')beforeCrop=tool;
    if((tool==='crop'||b.dataset.tool==='crop')&&state.cropBase)viewport.reset();
    tool=b.dataset.tool;mode='sample';
    $('.it-panel').scrollTop=0;
    commit(next);
    if(!active().visible&&['tone','cut'].includes(tool))note.textContent='当前图层已隐藏';
  };
  for(const b of all('[data-mode]'))b.onclick=()=>{
    mode=b.dataset.mode;
    draft=mode==='sample'||repairing()?null:{mode,color:Array(3).fill(['white','lightEdge'].includes(mode)?255:0)};
    refresh();
  };
  $('[data-step]').onclick=$('[data-correct]').onclick=()=>{
    commit(result());notify(tool==='correct'?'已应用矫正':'已应用抠图',true);
  };
  $('[data-crop]').onclick=()=>{
    crop.save(state.lastCrop);
    tool=beforeCrop;viewport.reset();refresh();notify("已裁剪为 "+state.frame.w+" × "+state.frame.h,true);
  };
  function adjust(changes){
    const next={...straight,...draft,...changes};
    draft=Object.values(next).some(Boolean)?next:null;
  }
  for(const button of all('[data-turn]'))button.onclick=()=>{
    adjust({turn:((draft?.turn||0)+Number(button.dataset.turn))%360});paint();
  };
  $('[data-grid]').onchange=paint;
  $('[data-straight]').onclick=()=>{draft=null;refresh();};
  function changeCrop(box,gesture){
    if(sameBox(box,state.frame))return;
    const base=cropFrame();
    record(state,gesture);
    state={...state,frame:box,cropBase:base,lastCrop:sameBox(base,box)?null:cropSettings(base,box)};
    // Moving the overlay doesn't require recompositing the source image.
    crop.present();
    updateActions();
  }
  function withSubject(values){
    const ops=active().ops,last=ops.at(-1);
    return patch({ops:[...ops.slice(0,-1),{...last,subject:values}]});
  }
  $('[data-subject-reset]').onclick=()=>commit(withSubject(subjectDefaults));
  $('[data-neutral]').onclick=()=>commit(patch({tone:{}}));
  $('[data-bg]').onclick=()=>{
    bg=(bg+1)%4;
    const grid=stamp?'#d6ddde 0 25%,#e7ecec':'#25292e 0 25%,#383e45';
    $('.it-stage').style.background=['','repeating-conic-gradient('+grid+' 0 50%) 0/24px 24px','#232429','#fff'][bg];
    notify([stamp?'深色透明网格':'浅色透明网格',stamp?'浅色透明网格':'深色透明网格','深色底','白色底'][bg],true);
  };
  const compare=$('[data-compare]');
  function showOriginal(on){
    if(comparing===on||on&&(saving||drag))return;
    comparing=on;
    compare.setAttribute('aria-pressed',String(on));
    dialog.classList.toggle('it-comparing',on);
    $('.it-stage').inert=$('aside').inert=on;
    for(const button of all('header button:not([data-compare])'))button.inert=on;
    paint();
  }
  const release=()=>showOriginal(false);
  compare.onpointerdown=e=>{
    if(e.button||!e.isPrimary)return;
    compare.setPointerCapture(e.pointerId);showOriginal(true);
  };
  compare.onlostpointercapture=compare.onpointerup=compare.onpointercancel=compare.onblur=release;
  compare.oncontextmenu=e=>e.preventDefault();
  compare.onkeydown=compare.onkeyup=e=>{
    if(e.key===' '||e.key==='Enter'){e.preventDefault();showOriginal(e.type==='keydown');}
  };
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',release);
  dialog.addEventListener('close',()=>{
    window.removeEventListener('blur',release);
    document.removeEventListener('visibilitychange',release);
  },{once:true});
  $('[data-reset]').onclick=()=>{
    tool=startTool;mode='sample';$('[data-all-colors]').checked=false;
    for(const k of stamp?['soft','tolerance','depth']:['soft','tolerance'])field(k).previousElementSibling.value=field(k).value=field(k).defaultValue;
    commit(initial);notify('已还原原图',true);
  };
  $('[data-undo]').onclick=()=>{
    lastGesture=null;
    if(draft)draft=null;
    else if(undo.length){redo.push(state);state=undo.pop();}
    mode='sample';refresh();notify('已撤销',true);
  };
  $('[data-redo]').onclick=()=>{lastGesture=null;if(redo.length){undo.push(state);state=redo.pop();refresh();notify('已重做',true);}};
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
    busy(true);notify('正在加载图层…');
    try{
      const picture=await load(url);
      if(dialog.open){insert(layer(picture,blob.name,state.frame));notify('已添加图层',true);}
    }catch(e){note.textContent=e.message;}
    finally{URL.revokeObjectURL(url);file.value='';busy(false);}
  };
  for(const input of all('input[type=range]')){
    const k=input.dataset.key;
    let sliding=false;
    input.oninput=gesture=>{
      const v=+input.value;
      input.previousElementSibling.value=v;
      if(k==='radius'){crop.edit(k,v,gesture);return;}
      if(tool==='correct')adjust({[k]:v});
      else if(k in subjectDefaults){
        if(!sliding)record(state,gesture);
        sliding=true;
        state=withSubject({...active().ops.at(-1).subject,[k]:v});
      }else if(tool!=='cut'){
        if(!sliding)record(state,gesture);
        sliding=true;
        state=patch(k==='scale'?{scale:active().scale*v/local()}:k==='opacity'?{opacity:v}:{tone:{...active().tone,[k]:v}});
      }
      cancelAnimationFrame(pending);pending=requestAnimationFrame(paint);
    };
    input.onchange=()=>{sliding=false;refresh();};
    const number=input.previousElementSibling;
    number.onchange=()=>{
      if(number.value!==''){
        input.value=number.value;input.oninput();input.onchange();
      }else number.value=input.value;
    };
    number.onkeydown=e=>{if(e.key==='Enter')number.blur();};
  }
  bindPrecision($('.it-panel'));
  $('[data-all-colors]').onchange=paint;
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
    if(tool==='cut'&&repairing()){
      const l=active(),box=bounds(l),previous=l.ops.at(-1)?.mask;
      if(!previous||x<box.x||x>box.x+box.w||y<box.y||y>box.y+box.h)return;
      const pixel=state.frame.w/canvas.getBoundingClientRect().width;
      canvas.setPointerCapture(e.pointerId);
      if(circling()){
        drag={x,y,pixel,path:[[x,y]],erase:mode==='cutArea'};
        return;
      }
      beginStroke(x,y,pixel);stroke(x,y);return;
    }
    if(tool==='layers'){
      drag={x,y,start:state};canvas.setPointerCapture(e.pointerId);return;
    }
    if(tool!=='cut'||mode!=='sample')return;
    sample(x,y);
  };
  function beginStroke(x,y,pixel){
    const l=active(),box=bounds(l),previous=l.ops.at(-1).mask;
    const mask=surface(previous.width,previous.height),ctx=mask.getContext('2d');
    ctx.drawImage(previous,0,0);
    const sx=mask.width/box.w,sy=mask.height/box.h;
    ctx.setTransform(sx,0,0,sy,-box.x*sx,-box.y*sy);
    ctx.lineWidth=+field('brush').value*pixel;
    ctx.lineCap='round';
    ctx.globalCompositeOperation=mode==='erase'||mode==='cutArea'?'destination-out':'source-over';
    record(state);state=patch({ops:[...l.ops.slice(0,-1),{...l.ops.at(-1),mask}]});
    drag={ctx,x,y,pixel};
  }
  function sample(x,y){
    const b=bounds(active()),point=[(x-b.x)/b.w,(y-b.y)/b.h];
    if(point.some(v=>v<0||v>=1)){note.textContent='请在当前图层内取色';return;}
    const p=preview({...active(),tone:{}});
    const rgba=p.getContext('2d').getImageData(Math.floor(p.width*point[0]),Math.floor(p.height*point[1]),1,1).data;
    if(!rgba[3]){note.textContent='此处已透明，请另选取样点';return;}
    draft={mode,point,color:Array.from(rgba.slice(0,3))};paint();notify('已取色 · 可调整色差容限',true);
  };
  function ringPosition(e){
    if(tool==='cut'&&brushing()){
      const box=canvas.parentElement.getBoundingClientRect();
      const ring=$('.it-brush');
      ring.style.left=(e.clientX-box.left)+'px';
      ring.style.top=(e.clientY-box.top)+'px';
      ring.style.width=field('brush').value+'px';
    }
  }
  canvas.onpointerenter=ringPosition;
  canvas.onpointermove=e=>{
    ringPosition(e);
    if(!drag||!e.isPrimary)return;
    const [x,y]=coords(e),dx=x-drag.x,dy=y-drag.y;
    if(drag.pixel){
      const [u,v]=steadyPoint(0,0,dx/drag.pixel,dy/drag.pixel,+field('steady').value);
      if(drag.ctx)stroke(drag.x+u*drag.pixel,drag.y+v*drag.pixel);
      else{
        drag.x+=u*drag.pixel;drag.y+=v*drag.pixel;
        drag.path.push([drag.x,drag.y]);
        cancelAnimationFrame(pending);pending=requestAnimationFrame(paint);
      }
      return;
    }
    const l=drag.start.layers[drag.start.index];
    if(tool==='layers'){
      if(state===drag.start)record(state);
      state=patch({x:l.x+dx,y:l.y+dy});
    }
    paint();
  };
  canvas.onpointerup=e=>{
    if(!drag?.pixel||!e.isPrimary)return;
    const [x,y]=coords(e);
    if(drag.ctx){stroke(x,y);return;}
    const {path,pixel}=drag;
    if(path.length<3)return;
    path.push([x,y]);
    beginStroke(x,y,pixel);
    const {ctx}=drag;
    ctx.beginPath();
    for(const [u,v] of path)ctx.lineTo(u,v);
    ctx.closePath();ctx.fill('evenodd');
    cache.delete(active().img);
  };
  canvas.onlostpointercapture=()=>{drag=null;refresh();};
  function busy(value){
    saving=value;
    $('aside').inert=$('header div').inert=$('.it-stage').inert=value;
    $('[data-done]').disabled=value||!draft&&!undo.length;
    dialog.setAttribute('aria-busy',String(value));
  }
  function applyMask(mask,w,h,subject){
    const c=surface(w,h),context=c.getContext('2d'),alpha=context.createImageData(w,h);
    mask.forEach((a,i)=>alpha.data[i*4+3]=a);
    context.putImageData(alpha,0,0);
    const l=active(),k=Math.max(1280,w,h)/Math.max(l.img.naturalWidth,l.img.naturalHeight);
    const matte=surface(l.img.naturalWidth*k,l.img.naturalHeight*k);
    matte.getContext('2d').drawImage(c,0,0,matte.width,matte.height);
    mode='restore';commit(patch({ops:[...unmasked().ops,{mask:matte,subject}]}));
    notify('可用恢复和擦除画笔修补',true);
  }
  async function processImage(message,action){
    if(saving)return;
    busy(true);notify(message);
    try{
      await afterPaint();
      if(!dialog.open)return;
      notify('');action();
    }catch(e){notify(e.message||'处理失败，请重试');}
    finally{busy(false);}
  }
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
    notify(auto?'已识别齿孔':'可用画笔修边',true);
  }
  if(stamp)$('[data-perforate]').onclick=()=>processImage('正在识别齿孔…',()=>trim(true));
  $('[data-manual]').onclick=()=>{
    draft=null;trim(false);
    if(!$('.it-repair').hidden)$('.it-repair').scrollIntoView({block:'nearest'});
  };
  $('[data-outline]').onclick=()=>processImage('正在连接轮廓…',()=>{
    if(!active().visible)throw Error('请先显示当前图层');
    const p=renderLayer({...unmasked(),tone:{}},1600);
    const pixels=p.getContext('2d').getImageData(0,0,p.width,p.height);
    const mask=photoEdges(pixels,+field('outlineThreshold').value,+field('gap').value);
    $('.it-edge-options').open=false;
    applyMask(mask,p.width,p.height,{...subjectDefaults,edge:-2,feather:40});
  });
  $('[data-sky]').onclick=()=>processImage('正在识别天空…',()=>{
    if(!active().visible){note.textContent='请先显示当前图层';return;}
    draft=null;mode='sample';refresh();
    const p=preview(unmasked());
    const mask=skyMask(p.getContext('2d').getImageData(0,0,p.width,p.height));
    if(!mask){note.textContent='未识别到与顶部相连的天空，可改用取色';return;}
    applyMask(mask,p.width,p.height);
  });
  $('[data-ai]').onclick=async()=>{
    if(!active().visible){note.textContent='请先显示当前图层';return;}
    draft=null;mode='sample';refresh();
    busy(true);notify('正在本机识别主体…');
    await afterPaint();
    if(!dialog.open)return;
    try{
      const input=surface(320,320),ctx=input.getContext('2d');
      ctx.fillStyle='#fff';ctx.fillRect(0,0,320,320);
      ctx.drawImage(preview(unmasked()),0,0,320,320);
      const pixels=ctx.getImageData(0,0,320,320).data;
      worker??=new Worker('/library/subject-worker.js',{type:'module'});
      worker.onerror=()=>fail('无法启动本地抠图模型，请重试');
      worker.onmessage=({data:{mask,error}})=>{
        if(error){fail(error);return;}
        busy(false);applyMask(mask,320,320,subjectDefaults);
      };
      worker.postMessage(pixels,[pixels.buffer]);
    }catch{fail('当前环境无法启动本地抠图模型');}
    function fail(message){
      worker?.terminate();worker=null;busy(false);paint();notify(message);
    }
  };
  const cancel=$('[data-cancel]'),done=$('[data-done]'),label=done.textContent;
  cancel.onclick=leave;
  dialog.oncancel=e=>{if(cancel.disabled)e.preventDefault();};
  dialog.addEventListener('close',()=>{
    clearTimeout(noticeTimer);worker?.terminate();cancelAnimationFrame(pending);
  },{once:true});
  $('[data-done]').onclick=async()=>{
    if(saving)return;
    busy(true);notify('正在合成原图…');done.textContent='处理中…';
    try{
      await afterPaint();
      if(!dialog.open)return;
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
      cancel.disabled=true;
      const persist=stamp||card;
      done.textContent=persist?'保存中…':'应用中…';
      notify(persist?'正在保存图片…':'正在更新预览…');
      await accept(new File([blob],'cutout.'+blob.type.split('/')[1],{type:blob.type}),output.width/output.height);
      rememberCrop(state.lastCrop);
      dialog.close();
    }catch(e){notify(e.message||'处理失败，请重试');}
    finally{busy(false);cancel.disabled=false;done.textContent=label;}
  };
  refresh();cancel.focus({preventScroll:true});
  if(cutout)$('[data-ai]').click();
}
