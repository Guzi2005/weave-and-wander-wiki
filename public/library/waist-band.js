import {drawings,escapeName,chosenWeave} from './woven-belt.js';
import {createBraidMotion} from './braid-motion.js';
import {applyAvatarFlat} from './avatar-flat.js';
import {nodeDownloads} from './asset-detail-ui.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {beltDefaults,buildKirivoo,estonianOutfit,fitPastlad} from './estonian-model.js';
import {wearableGLB} from './garment-patterns-model.js';

const defaults={style:'single-loop',color:'#fffaf1',width:.065,span:.15,length:.27,fit:1,height:1.36,angle:0,tailRatio:.91,spread:1,damping:52,swing:1};
const fitRanges=[['fit','腰围倍率',1,1.22,.005],['height','佩戴高度',1.32,1.43,.002]];
const ranges=[
  ...fitRanges,
  ['angle','结的位置',-180,180,5],
  ['width','带宽',.03,.09,.005],
  ['span','结耳跨度',.15,.25,.005],
  ['length','左带长度',.14,.48,.005],
  ['tailRatio','右带比例',.45,1.5,.01],
  ['spread','垂带张幅',.35,1.85,.05],
  ['damping','摆动阻尼',0,100,1],
  ['swing','惯性强度',0,1.8,.05],
];
const wovenRanges=[['width','带宽倍率',.8,1.32,.01],['repeat','菱纹循环',8,28,1],['wraps','重叠圈数',1,4,1]];
const presets={tied:'系结',wrap:'摩梭无结',kirivoo:'Kirivöö'};
const storageKey=id=>id==='tied'?'ww:waist-band:v1':'ww:waist-band:'+id+':v1';

export function beltFields(preset='kirivoo',embedded=false){
  const choices=embedded?{...presets,off:'不佩戴'}:presets;
  return `<fieldset data-belt-fields><legend>${embedded?'腰带':'腰带参数'}</legend>
    <div class="bur-choice"><span>预设</span><select aria-label="腰带预设" data-belt-preset>${Object.entries(choices).map(([k,title])=>`<option value="${k}" ${preset===k?'selected':''}>${title}</option>`).join('')}</select></div>
    ${Object.keys(presets).map(id=>{
      const woven=id==='kirivoo';
      return `<div data-belt-part="${id}" ${id===preset?'':'hidden'}>
        ${id!=='tied'?'':'<div class="bur-choice"><span>结法</span><select aria-label="结法" name="style"><option value="single-loop">单耳结</option><option value="bow">蝴蝶结</option></select></div>'}
        ${woven?`<label>腰带纹样<select name="weave"><option value="auto">菱纹</option>${drawings().map(r=>`<option value="${r.key}">${escapeName(r.name)}</option>`).join('')}</select></label><a href="#/experience/ribbon?belt=kirivoo">织带编辑器 ↗</a>`:''}
        <label>带色<input name="color" type="color"></label>
        ${woven?'<label>纹线<input name="thread" type="color"></label>':''}
        ${(woven?wovenRanges:id==='wrap'?[['width','带宽',.06,.16,.002],...fitRanges]:ranges).map(([key,title,min,max,step])=>`<label>${title}<input type="range" name="${key}" min="${min}" max="${max}" step="${step}"><output></output></label>`).join('')}
      </div>`;
    }).join('')}
    <div class="modern-acc-actions"><button type="button" data-belt-store>保存腰带</button><button type="button" data-belt-reset>恢复默认</button></div>
    <small role="status"></small>
    ${embedded?'<a data-belt-link href="#/asset/node-waist-band?preset=kirivoo">单独编辑腰带</a>':''}
  </fieldset>`;
}

export function bindBeltFields(root,signal,changed,standalone=false){
  const form=root.querySelector('[data-belt-fields]');
  const select=form.querySelector('[data-belt-preset]'),status=form.querySelector('small');
  const parts=[...form.querySelectorAll('[data-belt-part]')];
  const inputs=part=>[...part.querySelectorAll('[name]')];
  const read=()=>{
    const preset=select.value;
    if(preset==='off')return {withBelt:false};
    const part=parts.find(p=>p.dataset.beltPart===preset);
    const beltOptions=Object.fromEntries(inputs(part).map(i=>[i.name,i.type==='range'?i.valueAsNumber:i.value]));
    return {withBelt:true,beltOptions:{...beltOptions,preset,...(preset==='wrap'?{style:'wrap'}:{})}};
  };
  function apply(part,stored){
    const id=part.dataset.beltPart;
    const initial=id==='kirivoo'?beltDefaults:id==='wrap'?{...defaults,width:.124,height:1.346}:defaults;
    for(const i of inputs(part)){
      i.value=stored?.[i.name]??initial[i.name];
      if(!i.value)i.value=initial[i.name];
    }
  }
  const controls=[];
  for(const field of form.querySelectorAll('.bur-choice select')){
    field.hidden=true;
    const row=document.createElement('div');
    row.className='bur-segments';
    row.setAttribute('role','group');
    row.setAttribute('aria-label',field.getAttribute('aria-label'));
    if(field.options.length===3)row.style.gridTemplateColumns='repeat(3,minmax(0,1fr))';
    for(const option of field.options){
      const b=document.createElement('button');
      b.type='button';b.textContent=option.text;
      b.addEventListener('click',()=>{
        if(field.value===option.value)return;
        field.value=option.value;
        field.dispatchEvent(new Event('input',{bubbles:true}));
      },{signal});
      controls.push(()=>b.setAttribute('aria-pressed',String(option.selected)));
      row.append(b);
    }
    field.after(row);
  }
  const editHref=()=>'#/asset/node-waist-band'+(select.value==='tied'?'':'?preset='+select.value);
  function sync(){
    controls.forEach(update=>update());
    for(const part of parts){
      part.hidden=part.dataset.beltPart!==select.value;
      if(part.hidden)continue;
      for(const i of inputs(part))if(i.type==='range'){
        i.nextElementSibling.value=select.value!=='kirivoo'&&['width','height','span','length'].includes(i.name)
          ?(100*i.valueAsNumber).toFixed(1)+' cm'
          :i.value+({angle:'°',damping:'%',width:'×',fit:'×',tailRatio:'×',spread:'×',swing:'×'}[i.name]||'');
      }
    }
    form.querySelector('.modern-acc-actions').hidden=select.value==='off';
    const link=form.querySelector('[data-belt-link]');
    if(link){
      link.hidden=select.value==='off';
      link.href=editHref();
    }
    status.textContent='';
  }
  for(const part of parts){
    let saved;
    try{saved=JSON.parse(localStorage.getItem(storageKey(part.dataset.beltPart)))}catch{}
    if(standalone&&part.dataset.beltPart==='kirivoo'&&chosenWeave()!=='auto')saved={...saved,weave:chosenWeave()};
    apply(part,saved);
  }
  sync();
  form.addEventListener('input',e=>{
    if(standalone&&e.target===select){
      location.hash=editHref();
      return;
    }
    sync();changed(read());
  },{signal});
  form.querySelector('[data-belt-reset]').addEventListener('click',()=>{
    apply(parts.find(p=>!p.hidden));sync();changed(read());status.textContent='已恢复默认，保存后生效。';
  },{signal});
  form.querySelector('[data-belt-store]').addEventListener('click',()=>{
    try{localStorage.setItem(storageKey(select.value),JSON.stringify(read().beltOptions));status.textContent='已保存到本机。'}
    catch{status.textContent='本机存储不可用。'}
  },{signal});
  return read;
}

export function waistBandPage(params){
  const woven=params?.get('preset')==='kirivoo';
  return `<article data-waist-editor class="shell-band-page">
    ${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['绑带：头带，发带，腰带等','#/asset/node-headbands'],'腰带')}
    ${[['woven-belt','织纹腰带'],['kraika','乌克兰腰带系法']].map(([key,title])=>`<template data-source-site><div class="rm-toc-site node-object"><small>腰带</small><a href="#/asset/node-${key}"><img src="/assets/node-styles/${key}.webp" alt=""><span>${title}</span></a></div></template>`).join('')}
    <header class="ap-detail-heading"><h1>腰带</h1>${nodeDownloads('data-belt-download')}</header>
    <div class="shell-band-editor outfit-editor"><div class="ap-stage" data-waist-view></div>
      <div class="outfit-fields">
        <div class="modern-acc-actions"><button data-wear-belt type="button" aria-pressed="false">穿着</button><button data-turn-belt type="button">转身</button><button type="button" data-fit-belt>复位</button></div>
        ${beltFields(woven?'kirivoo':params?.get('preset')==='wrap'?'wrap':'tied')}

        <p>${woven?'<a href="#/asset/node-kiutkuub">Kihelkonna 压褶裙</a> · <a href="#/asset/node-estonian-skirt">Pikitriibuline seelik</a>':'<a href="#/asset/WW-MOS-001-C04">摩梭白色腰带</a>'} · <a href="#/asset/node-bark-belt">树皮腰带</a></p>
      </div>
    </div>
    ${woven?`<details data-ai-section="node-kirivoo:notes"><summary>形制与出处</summary>
      <p>绕腰重叠的织带覆盖裙腰，外层的菱形纹由两种线色交织。纹样依照片简化。</p>
      <a href="https://rahvaroivad.ee/regioonid/pohja-eesti/juuru/juuru-naine" target="_blank" rel="noreferrer">Eesti Rahvarõivad · 形制资料</a> · <a href="#/asset/WW-EST-001">参考影像</a></details>`:''}
  </article>`;
}

function dispose(group){
  group?.removeFromParent();
  group?.traverse(o=>{o.geometry?.dispose();for(const m of [o.material].flat()){m?.map?.dispose();m?.dispose()}});
}

export async function mountWaistBand(root,signal){
  const form=root.querySelector('[data-waist-editor]');
  const stage=form.querySelector('[data-waist-view]');
  let refresh=()=>{};
  const read=bindBeltFields(form,signal,()=>refresh(),true);
  try{
    const [T,{OrbitControls},{waistTieGeometry}]=await Promise.all([
      import('../vendor/three/build/three.module.js'),import('./preview-orbit.js'),import('./tied-strip.js')
    ]);
    if(signal.aborted)return;
    const build=p=>p.preset==='kirivoo'?buildKirivoo(p):new T.Mesh(waistTieGeometry(p.style,'mosuo',p),
      new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,color:p.color}));
    for(const link of form.querySelectorAll('[data-belt-download]'))link.addEventListener('click',event=>{
      event.preventDefault();
      const p=read().beltOptions,fmt=link.dataset.beltDownload,id=p.preset==='kirivoo'?'kirivoo':'waist-band';
      const mesh=fmt==='glb'?build(p):null;
      const payload=mesh?wearableGLB(mesh,id,p):JSON.stringify({schema:'ww-node-recipe-v1',id,parameters:p},null,2);
      dispose(mesh);
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([payload],{type:mesh?'model/gltf-binary':'application/json'}));
      a.download=id+'.'+fmt;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
    },{signal});
    const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    stage.append(renderer.domElement);
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.01,15);
    const controls=new OrbitControls(camera,renderer.domElement);
    renderer.domElement.setAttribute('aria-label','腰带预览，左键拖动旋转，右键拖动平移，滚轮缩放');
    const light=new T.DirectionalLight(0xfff8ee,1.8);
    light.position.set(-1,3,2);
    scene.add(light,new T.HemisphereLight(0xffffff,0xb6b3c2,1.9));
    const pivot=new T.Group();
    scene.add(pivot);
    const wear=form.querySelector('[data-wear-belt]');
    let belt,radius,avatar,loading,worn=false,motion,spin=0,last=0,frame=0,yaw=0,swing=1;
    const render=()=>renderer.render(scene,camera);
    function animate(now){
      frame=0;
      const dt=Math.min(.06,Math.max(.001,(now-last)/1000));last=now;
      const before=spin;
      spin=Math.max(0,spin-dt);
      const turn=Math.PI*(Math.cos(Math.PI*spin/1.8)-Math.cos(Math.PI*before/1.8));
      pivot.rotation.y+=turn;
      const angle=controls.getAzimuthalAngle(),change=yaw-angle;
      yaw=angle;
      const moved=motion?.advance(dt,swing*(turn+Math.atan2(Math.sin(change),Math.cos(change))));
      render();
      if(moved||spin)request();
    }
    function request(){if(!frame&&!signal.aborted)frame=requestAnimationFrame(animate)}
    function fit(reset=false){
      const w=stage.clientWidth,h=stage.clientHeight;
      if(!w||!h||!radius)return;
      camera.aspect=w/h;
      const half=Math.atan(Math.tan(camera.fov*Math.PI/360)*Math.min(1,camera.aspect));
      const distance=radius*1.08/Math.sin(half);
      if(reset){
        controls.target.set(0,0,0);
        camera.position.set(.22,worn?.09:.34,1);
        spin=pivot.rotation.y=0;
        motion?.reset();
      }
      camera.position.sub(controls.target).setLength(distance).add(controls.target);
      controls.minDistance=radius*.45;controls.maxDistance=distance*3;
      camera.far=distance*4;camera.updateProjectionMatrix();
      renderer.setSize(w,h);controls.update();yaw=controls.getAzimuthalAngle();request();
    }
    function compose(reset=false){
      if(avatar)avatar.visible=worn;
      pivot.position.set(0,0,0);pivot.updateMatrixWorld(true);
      const box=new T.Box3().setFromObject(belt,true);
      const center=box.getCenter(new T.Vector3());
      pivot.position.set(0,worn?-1.36:-center.y,0);
      radius=worn?1.49:Math.max(.32,box.getBoundingSphere(new T.Sphere()).radius);
      fit(reset);
    }
    async function mannequin(){
      const [{GLTFLoader},{nodeVisibility}]=await Promise.all([import('../vendor/three/addons/loaders/GLTFLoader.js'),import('../viewer.js')]);
      const woven=read().beltOptions.preset==='kirivoo';
      const {scene:model}=await new GLTFLoader().register(nodeVisibility).loadAsync(woven?'/experience/profile-granddaughter.glb':'/assets/models/mosuo_ensemble.glb');
      if(signal.aborted){dispose(model);return}
      applyAvatarFlat(model);
      model.traverse(o=>{if(/^Mosuo(BroadWaistSash|SashWovenLine)/.test(o.name))o.visible=false});
      if(woven){
        const {skinStaticArmMeshesToHost}=await import('./umbrella-hold.js');
        if(signal.aborted){dispose(model);return}
        const outfit=estonianOutfit({top:'estonian',bottom:'estonian',shoes:'pastlad',estonianBelt:'off'});
        skinStaticArmMeshesToHost(outfit,model);fitPastlad(outfit,model);
        for(const side of ['L','R'])model.getObjectByName('shoe'+side).visible=false;
        model.add(outfit);
      }
      avatar=model;pivot.add(model);
    }
    wear.addEventListener('click',async()=>{
      wear.disabled=true;
      try{
        if(!avatar)await (loading??=mannequin());
        if(signal.aborted)return;
        worn=!worn;wear.textContent=worn?'单独查看':'穿着';
        wear.setAttribute('aria-pressed',String(worn));compose(true);
      }catch{
        loading=null;
        form.querySelector('[role=status]').textContent='穿着模型加载失败，请重试。';
      }finally{wear.disabled=false}
    },{signal});
    form.querySelector('[data-turn-belt]').addEventListener('click',()=>{spin=1.8;request()},{signal});
    controls.addEventListener('change',request);
    const observer=new ResizeObserver(()=>fit());
    observer.observe(stage);
    form.querySelector('[data-fit-belt]').addEventListener('click',()=>fit(true),{signal});
    signal.addEventListener('abort',()=>{
      cancelAnimationFrame(frame);observer.disconnect();controls.dispose();dispose(pivot);renderer.dispose();
    },{once:true});
    refresh=()=>{
      const p=read().beltOptions;
      dispose(belt);
      belt=build(p);
      belt.getObjectByName('EstonianBelt')?.ready?.then(()=>{if(!signal.aborted)request()});
      motion=belt.geometry?.userData.ribbonMotion?.length?createBraidMotion(belt.geometry,{motion:{damping:p.damping}}):null;
      swing=p.swing??1;
      pivot.add(belt);
      compose();
    };
    camera.position.set(.26,.36,1);
    refresh();
  }catch(error){
    if(!signal.aborted)stage.textContent='三维预览加载失败。'+error.message;
  }
}
