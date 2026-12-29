import {guardPreview} from '../../library/preview-input.js';
import {clamp,wrap} from './model.js';
import {bitmapSize,paramsFor,maxPull} from './roll-model.js';
import {unit,rawSvg} from './art.js';
import {textures,downloadImage,flatImage} from './output.js';

const axis=(key,label,min,max,suffix)=>`<label class="wr-axis">${label}<input type="range" min="${min}" max="${max}" data-range-key="${key}" aria-label="${label}"><input type="number" min="${min}" max="${max}" data-value-key="${key}" aria-label="${label}数值"><small>${suffix}</small></label>`;
export function studio(doc,images,name,initial,signal,view){
  const modal=document.createElement('dialog');
  modal.className='wr';modal.setAttribute('aria-label','纸胶带预览与导出');
  modal.innerHTML=`<header><strong>纸胶带</strong><nav>
    <button data-mode="roll">3D 预览</button><button data-mode="single">单个循环</button><button data-mode="strip">连续胶带</button>
    </nav><button data-close aria-label="返回编辑器">×</button></header>
    <main><div class="wr-space">
      <div class="wr-stage" aria-label="胶带卷预览">
        <button data-tip aria-label="拖动带尾展开或收卷" title="拖动带尾，或用方向键收放">↔</button>
        <p>拖动带尾收放 · 拖动空白处旋转 · 滚轮或双指缩放</p>
      </div>
      <div class="wr-flat"><div></div><output></output></div>
      <div class="wr-busy" role="status"></div>
    </div>
    <aside>
      <div class="wr-info"><strong></strong><small>带宽 ${doc.width} mm · 循环 ${doc.length} mm</small></div>
      <section data-controls>
        <div class="wr-poses"><button data-pose="0">成卷</button><button data-pose="1">半展开</button><button data-pose="2">展开</button></div>
        ${axis('pull','带尾',0,maxPull,'mm')}
        <h3>视角 <button data-reset>复位</button></h3>
        ${axis('azimuth','旋转',-180,180,'°')+axis('tilt','俯仰',1,86,'°')+axis('zoom','缩放',50,240,'%')}
        <h3>光照</h3>
        ${axis('light','方位',-180,180,'°')+axis('power','强度',0,200,'%')}
        <label class="wr-field">效果图长边<select data-res><option>1280</option><option selected>2048</option><option>3072</option></select>px</label>
      </section>
      <section data-print>
        <label class="wr-field">输出长度<input type="number" min=".1" step=".1" data-length value="${doc.length*3}">mm</label>
        <label class="wr-field">分辨率<select data-density><option>8</option><option selected>16</option><option>24</option><option>32</option></select>px/mm</label>
        <p>按带宽与长度输出平面图。特殊工艺以静态效果呈现。</p>
      </section>
      <footer><output data-size></output><button data-download>导出 PNG</button><p data-error role="alert"></p></footer>
    </aside></main>`;
  (document.fullscreenElement||document.body).append(modal);
  const q=s=>modal.querySelector(s),all=s=>[...modal.querySelectorAll(s)];
  const stage=q('.wr-stage'),flat=q('.wr-flat'),error=q('[data-error]'),download=q('[data-download]');
  const params=view.params??=paramsFor(doc);
  const reset=paramsFor(doc);
  q('.wr-info strong').textContent=name;
  let mode,roll,animation=0,loading=false,failed=false,saving=false,drag;
  const touch=new Map();
  const dragging=()=>touch.size>0;
  const round=x=>Math.round(x*10)/10;
  const length=()=>mode==='single'?doc.length:q('[data-length]').valueAsNumber;
  const density=()=>+q('[data-density]').value;
  const flatSrc=rawSvg(unit(doc,images));
  q('.wr-flat div').style.backgroundImage='url("'+flatSrc+'")';
  function sync(){
    for(const el of all('[data-range-key],[data-value-key]')){
      const k=el.dataset.rangeKey||el.dataset.valueKey;
      if(el!==document.activeElement||el.type==='range')el.value=Math.round(params[k]);
    }
    for(const b of all('[data-pose]'))b.setAttribute('aria-pressed',Math.abs(params.pull-pose(+b.dataset.pose))<.5);
    roll?.draw();
  }
  function dimensions(){
    if(!modal.open)return;
    let message='';
    if(mode==='roll'){
      const res=+q('[data-res]').value,k=res/Math.max(1,stage.clientWidth,stage.clientHeight);
      q('[data-size]').textContent=`${Math.round(stage.clientWidth*k)} × ${Math.round(stage.clientHeight*k)} px`;
    }else{
      try{
        const n=length(),{w,h}=bitmapSize(doc,n,density());
        const scale=Math.min(Math.max(1,flat.clientWidth-40)/n,Math.max(1,flat.clientHeight-90)/doc.width);
        const band=q('.wr-flat div');
        band.style.width=n*scale+'px';band.style.height=doc.width*scale+'px';
        band.style.backgroundSize=doc.length*scale+'px 100%';
        const cycles=Math.floor(n/doc.length+1e-9),end=round(n-cycles*doc.length);
        q('.wr-flat output').textContent=`${cycles} 个完整循环${end>0?' ＋ '+end+' mm':''}`;
        q('[data-size]').textContent=`${w} × ${h} px`;
      }catch(e){message=e.message;q('[data-size]').textContent='';q('.wr-flat output').textContent='';q('.wr-flat div').style.width='0'}
    }
    download.disabled=saving||!!message||mode==='roll'&&(!roll||loading);
    error.textContent=message;
  }
  async function init(){
    if(roll||loading||failed)return;
    loading=true;q('.wr-busy').textContent='生成卷面与工艺纹理…';
    try{
      const [{mountRoll},maps]=await Promise.all([import('./roll-view.js'),textures(doc,images)]);
      if(!modal.open||mode!=='roll')return;
      roll=mountRoll(stage,doc,maps,params);
      q('.wr-busy').textContent='';
    }catch(e){
      failed=true;console.error(e);q('.wr-busy').textContent='无法显示 3D 预览，请检查浏览器图形加速。仍可导出平面图。';
    }finally{loading=false;dimensions()}
  }
  function switchMode(next){
    mode=next;cancelAnimationFrame(animation);
    for(const el of all('[data-mode]'))el.setAttribute('aria-pressed',String(el.dataset.mode===mode));
    const spatial=mode==='roll';
    stage.hidden=q('[data-controls]').hidden=q('.wr-busy').hidden=!spatial;
    flat.hidden=q('[data-print]').hidden=spatial;
    q('[data-length]').parentElement.hidden=mode==='single';
    if(spatial){sync();init()}
    dimensions();
  }
  function pose(i){return [0,reset.pull,Math.min(maxPull,Math.max(120,doc.length*2))][i]}
  function animate(to){
    cancelAnimationFrame(animation);
    const start=performance.now(),from=params.pull;
    const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:430;
    function tick(now){
      const t=duration?clamp((now-start)/duration,0,1):1;
      params.pull=from+(to-from)*t*t*(3-2*t);sync();
      if(t<1)animation=requestAnimationFrame(tick);
    }
    animation=requestAnimationFrame(tick);
  }
  modal.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-close'))modal.close();
    if(b.dataset.mode)switchMode(b.dataset.mode);
    if(b.hasAttribute('data-reset')){cancelAnimationFrame(animation);Object.assign(params,reset,{pull:params.pull});sync()}
    if(b.dataset.pose)animate(pose(+b.dataset.pose));
  };
  modal.oninput=e=>{
    const el=e.target,key=el.dataset.valueKey||el.dataset.rangeKey;
    if(key&&el.value!==''){
      cancelAnimationFrame(animation);
      params[key]=clamp(+el.value,+el.min,+el.max);sync();
    }
    dimensions();
  };
  modal.onchange=e=>{
    const el=e.target;
    if(el.dataset.valueKey)el.value=round(params[el.dataset.valueKey]);
  };
  const point=e=>({x:e.clientX,y:e.clientY});
  function distance(){
    const [a,b]=touch.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
  }
  const releaseInput=guardPreview(stage);
  stage.onpointerdown=e=>{
    if(!roll||e.button!==0)return;
    e.preventDefault();cancelAnimationFrame(animation);
    const r=stage.getBoundingClientRect();
    stage.setPointerCapture(e.pointerId);touch.set(e.pointerId,point(e));
    if(touch.size===2){drag={pinch:distance(),zoom:params.zoom};return}
    const tail=e.target.closest('[data-tip]')||roll.hitsEnd(e.clientX-r.x,e.clientY-r.y);
    drag={...point(e),tail,initial:{...params},scale:Math.max(.08,(params.pull+58)*1.55/r.width)};
    stage.classList.add('wr-drag');
  };
  stage.onpointermove=e=>{
    if(!drag||!touch.has(e.pointerId))return;
    touch.set(e.pointerId,point(e));
    if(drag.pinch&&touch.size>1)params.zoom=clamp(drag.zoom*distance()/drag.pinch,50,240);
    else if(!drag.pinch){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y,init=drag.initial;
      if(drag.tail){
        const sign=Math.cos(init.azimuth*Math.PI/180)<0?-1:1;
        params.pull=clamp(init.pull-(dx*sign-dy*.38)*drag.scale,0,maxPull);
      }else{
        params.azimuth=wrap(init.azimuth-dx*.5+180,360)-180;
        params.tilt=clamp(init.tilt+dy*.28,1,86);
      }
    }
    sync();
  };
  stage.onpointercancel=stage.onlostpointercapture=e=>{
    touch.delete(e.pointerId);
    if(!dragging()){drag=null;stage.classList.remove('wr-drag')}
  };
  stage.onwheel=e=>{e.preventDefault();params.zoom=clamp(params.zoom*Math.exp(-e.deltaY*.001),50,240);sync()};
  q('[data-tip]').onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();params.pull=clamp(params.pull+(e.key==='ArrowLeft'?5:-5),0,maxPull);sync();
  };
  download.onclick=async()=>{
    if(download.disabled||saving)return;
    saving=true;download.disabled=true;cancelAnimationFrame(animation);
    try{
      const suffix=mode==='roll'?'立体效果':mode==='strip'?round(length())+'mm':'循环单元';
      const resolution=mode==='roll'?null:density();
      const image=resolution?await flatImage(doc,images,length(),resolution):roll.capture(+q('[data-res]').value);
      if(modal.open)await downloadImage(image,name+'-'+suffix,resolution);
    }catch(e){error.textContent=e.message}
    finally{saving=false;const message=error.textContent;dimensions();if(message)error.textContent=message}
  };
  const observer=new ResizeObserver(dimensions);
  observer.observe(stage);observer.observe(flat);
  const close=()=>modal.close();
  signal.addEventListener('abort',close,{once:true});
  modal.onclose=()=>{
    releaseInput();cancelAnimationFrame(animation);observer.disconnect();roll?.dispose();modal.remove();
    signal.removeEventListener('abort',close);
  };
  modal.showModal();switchMode(initial);
}
