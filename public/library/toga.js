import {Vector3} from '../vendor/three/build/three.module.js';
import {nodeDownloads} from './asset-detail-ui.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {attachSmoothUnderbody} from './garment-patterns-model.js';
import {buildToga,togaDefaults,togaSpecs,togaPresets,togaRecipe,togaDrawing,togaGLB} from './toga-model.js';

export function togaPage(){
  return `<article class="shell-band-page toga-page">
    ${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['服装版型','#/asset/node-garment-patterns'],'托加')}
    <header class="ap-detail-heading"><div><h1>托加 <small lang="la">Toga</small></h1><span>古罗马 · 共和国晚期</span></div>
      ${nodeDownloads('data-toga-download','',true)}
    </header>
    <div class="shell-band-editor outfit-editor">
      <div class="ap-stage" data-toga-stage></div>
      <div class="outfit-fields">
        <div class="toga-steps" role="group" aria-label="披挂过程">
          ${['展开','收褶','绕背','回披'].map((label,i)=>`<button type="button" data-toga-step="${i}">${label}</button>`).join('')}
        </div>
        <div class="toga-looks" role="group" aria-label="托加配色">
          ${togaPresets.map(({id,label})=>`<button type="button" data-toga-look="${id}"><i></i>${label}</button>`).join('')}
        </div>
        ${togaSpecs.map(([key,label,min,max,step])=>`<label>${label}<input type="range" data-toga="${key}" min="${min}" max="${max}" step="${step}"><output></output></label>`).join('')}
        <div class="toga-colors"><label>布色<input data-toga="color" type="color"></label><label>缘色<input data-toga="border" type="color"></label>
          <button type="button" data-toga-reset>重设</button></div>
        <details><summary>裁片与定位</summary><div data-toga-cut></div><p>C 左肩收褶　Ps 右肩　Ph 右髋</p></details>
      </div>
    </div>
    <section class="ap-detail-section" data-ai-section="node-toga:notes"><h2>一片布的披挂</h2>
      <p>这款托加取自 Carrière、Skouras 与 Hahmann 对公元前 50 年前后罗马男子托加的复原研究。沿 C 线收褶，搭上左肩，让长端从背后绕过右腋，在右髋处整理，再从胸前斜披回左肩。</p>
      <p>默认布长 6 米，按半圆估算弧深。肩髋定位与垂量按站内人物比例调整。模型用分段引导和布料约束近似论文中的披挂，内衫仅供试穿。石青为自选配色。</p>
      <p><a href="#/asset/WW-BIB-TOGA-2019">《古代服装的三维设计》</a>　<a href="https://diglib.eg.org/server/api/core/bitstreams/5e5f51f3-bc66-40db-935c-997679a51fb7/content#page=3" target="_blank" rel="noreferrer">第 75–76 页，图 2、5–7 ↗</a></p>
    </section>
  </article>`;
}

export async function mountToga(root,signal){
  const stage=root.querySelector('[data-toga-stage]'),panel=root.querySelector('.toga-page');
  let p={...togaDefaults},step=3,model,cloth,viewer,frame;
  const body=[];
  const looks=panel.querySelectorAll('[data-toga-look]');
  looks.forEach((btn,i)=>{
    const {color,border,trim}=togaPresets[i].params;
    btn.firstElementChild.style.background=trim?`linear-gradient(125deg,${color} 52%,${border} 52% 72%,${color} 72%)`:color;
  });
  function sync(){
    for(const field of panel.querySelectorAll('[data-toga]')){
      const key=field.dataset.toga;
      field.value=p[key];
      if(field.type==='range')field.nextElementSibling.textContent=p[key]+togaSpecs.find(row=>row[0]===key)[5];
    }
    for(const btn of panel.querySelectorAll('[data-toga-step]'))btn.setAttribute('aria-pressed',Number(btn.dataset.togaStep)===step);
    looks.forEach((btn,i)=>btn.setAttribute('aria-pressed',Object.entries(togaPresets[i].params).every(([k,v])=>p[k]===v)));
    panel.querySelector('[data-toga-cut]').innerHTML=togaDrawing(p);
  }
  function release(){
    cloth?.removeFromParent();
    cloth?.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
  }
  function rebuild(animate=false){
    if(!model)return;
    const start=animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches
      ?cloth?.getObjectByName('Toga').geometry.attributes.position.array:undefined;
    release();
    for(const [o,visible] of body)o.visible=step!==0&&visible;
    cloth=buildToga(p,step,start);
    model.add(cloth);viewer?.invalidate();
  }
  function edit(reframe=false,animate=false){
    sync();
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      rebuild(animate);
      if(reframe||step===0)viewer?.setPortraitFrame(step===0?2.35:2.97,new Vector3(step===1?.72:step===2?-.44:0,1.35,0),[0,149,-32,-12][step],{center:true,fit:true,minWidth:step===0?p.length*.0065:step===3?1.36:3.1});
    });
  }
  panel.addEventListener('input',e=>{
    const {toga:key}=e.target.dataset;
    if(!key)return;
    p[key]=e.target.type==='range'?e.target.valueAsNumber:e.target.value;
    edit();
  },{signal});
  panel.addEventListener('click',e=>{
    const btn=e.target.closest('button,[data-toga-download]');
    if(!btn)return;
    const {togaStep,togaLook,togaReset,togaDownload:format}=btn.dataset;
    if(togaStep!==undefined){step=Number(togaStep);edit(true,true)}
    if(togaLook){Object.assign(p,togaPresets.find(r=>r.id===togaLook).params);edit()}
    if(togaReset!==undefined){p={...togaDefaults};step=3;edit(true)}
    if(format){
      e.preventDefault();
      const data=format==='glb'?togaGLB(p):format==='svg'?togaDrawing(p):JSON.stringify(togaRecipe(p),null,2);
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([data],{type:{glb:'model/gltf-binary',svg:'image/svg+xml',json:'application/json'}[format]}));
      a.download='toga.'+format;a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),1000);
      btn.closest('details').open=false;
    }
  },{signal});
  sync();
  const {mountViewer}=await import('../viewer.js');
  if(signal.aborted)return;
  viewer=mountViewer(stage,{root:stage,staticPose:true,modelUrl:'/experience/profile-granddaughter.glb',
    initialYaw:-12,portraitHeight:2.97,portraitMinWidth:1.36,target:new Vector3(0,1.35,0),
    prepareModel(avatar){
      model=avatar;
      attachSmoothUnderbody(model);
      model.traverse(o=>{if(o.isMesh)body.push([o,o.visible])});
      rebuild();
    },
    onFrame:(...args)=>cloth?.userData.advance(...args),
    onError:error=>{stage.textContent='加载失败：'+error.message}
  });
  signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);release();viewer.cleanup()},{once:true});
}
