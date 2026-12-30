import * as T from '../vendor/three/build/three.module.js';
import {clocheFields,clocheColors,clocheDefaults,clocheLooks} from './cloche-settings.js';
import {buildCloche,wornCloche} from './cloche-model.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {nodeDownloads} from './asset-detail-ui.js';
import {wearableGLB} from './garment-patterns-model.js';

const id='cloche',label='钟形帽';
function page(){
  const axes=clocheFields.map(([key,name,min,max,step,value,unit])=>{
    const attrs=`name="${key}" min="${min}" max="${max}" step="${step}" value="${value}"`;
    return `<label class="bf-axis"><span>${name}</span><input type="range" aria-label="${name}" ${attrs}>
      <input type="number" aria-label="${name}数值" ${attrs}><small>${unit}</small></label>`;
  }).join('');
  return `<article class="shell-band-page cloche-page">
    ${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['现代配饰','#/asset/node-modern-accessories'],label)}
    <header class="ap-detail-heading"><h1>钟形帽 <small lang="fr">Cloche</small></h1>
      <div class="ap-downloads">${nodeDownloads('data-cloche-download')}</div></header>
    <div class="shell-band-editor outfit-editor">
      <div class="ap-stage" data-cloche-stage></div>
      <div class="outfit-fields">
        <div class="cloche-actions"><button type="button" data-try-on aria-pressed="false">试戴</button>
          <button type="button" data-cloche-reset>恢复默认</button></div>
        <fieldset><legend>款式预设</legend><div class="cloche-looks">${clocheLooks.map(([name,look],i)=>
          `<button type="button" data-cloche-look="${i}" aria-pressed="${i===0}"><svg width="23" height="14" aria-hidden="true"><rect width="23" height="14" fill="${look.clocheFelt}"/><rect y="9" width="23" height="4" fill="${look.clocheRibbon}"/></svg>${name}</button>`).join('')}</div></fieldset>
        <fieldset><legend>帽型与装饰</legend>${axes}</fieldset>
        <fieldset><legend>分区配色</legend><div class="cloche-colors">${clocheColors.map(([key,name,value])=>
          `<label>${name}<input type="color" name="${key}" value="${value}"></label>`).join('')}</div></fieldset>
        <span role="status" aria-live="polite">正在加载钟形帽…</span>
      </div>
    </div>
    <section class="ap-detail-section" data-ai-section="node-cloche:design"><h2>造型参考</h2>
      <p>钟形帽也称盆帽。本款采用深圆帽冠和向下收拢的短檐，折结大小调至零可单留饰带。默认帽口内围约 56 厘米。试戴时按角色头型缩放，下载保留原尺寸。</p>
      <p>帽冠与不对称帽檐参考洛杉矶郡立艺术博物馆藏 <a href="https://collections.lacma.org/object/20249" target="_blank" rel="noreferrer">Marcelle 毡帽（1929，58.8.2）</a>，宽檐与饰带参考同馆藏 <a href="https://collections.lacma.org/object/1905" target="_blank" rel="noreferrer">女式钟形帽（1920–1925，37.24.112）</a>。折结、菱形饰扣和四套配色为本模型设计。</p>
    </section></article>`;
}

function dispose(hat){
  hat?.removeFromParent();
  hat?.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
}

async function mount(root,signal){
  const {mountViewer}=await import('../viewer.js');
  if(signal.aborted)return;
  const stage=root.querySelector('[data-cloche-stage]'),form=stage.nextElementSibling;
  const status=form.querySelector('[role=status]'),toggle=form.querySelector('[data-try-on]');
  const p={...clocheDefaults};
  let viewer,frame,hat,host,worn=false;
  function redraw(){
    if(!host||signal.aborted)return;
    dispose(hat);
    hat=worn?wornCloche(p):buildCloche(p);
    host.add(hat);viewer.invalidate();
  }
  function preview(){
    cancelAnimationFrame(frame);
    viewer?.cleanup();hat=host=null;
    toggle.setAttribute('aria-pressed',String(worn));
    toggle.textContent=worn?'单看帽子':'试戴';
    status.textContent=worn?'正在加载试戴模特…':'正在加载钟形帽…';
    viewer=mountViewer(stage,{root:stage,staticPose:true,allowStatic:true,initialYaw:p.clocheAngle>0?-30:30,
      ...(worn?{
        portraitLift:.08,portraitHeight:1.38,portraitMinWidth:1.34,target:new T.Vector3(0,2.45,0),
        prepareModel(model){
          model.traverse(o=>{if(/LowBun\d*|_MeshInstance3D_8/.test(o.name))o.visible=false});
          host=model.getObjectByName('Head');
          if(!host)throw Error('Missing Head');
          const key=new T.DirectionalLight(0xfff5e7,2.1);
          key.position.set(-3,4,3);model.add(key,new T.HemisphereLight(0xffffff,0xeaded1,1.45));
          hat=wornCloche(p);host.add(hat);status.textContent='';
        }
      }:{
        physicalMaterials:true,portraitHeight:.239,portraitMinWidth:.309,portraitLift:.085,
        target:new T.Vector3(0,.055,0),
        createModel(){host=new T.Group();hat=buildCloche(p);host.add(hat);status.textContent='';return host}
      }),
      onError(){status.textContent='预览加载失败，请刷新后重试。'}
    });
  }
  function update(){
    for(const e of form.querySelectorAll('input')){
      if(e.type!=='number'||e!==document.activeElement)e.value=p[e.name];
    }
    for(const b of form.querySelectorAll('[data-cloche-look]')){
      const preset=clocheLooks[b.dataset.clocheLook][1];
      b.setAttribute('aria-pressed',String(Object.keys(p).every(key=>p[key]===preset[key])));
    }
    cancelAnimationFrame(frame);frame=requestAnimationFrame(redraw);
  }
  form.addEventListener('input',({target:e})=>{
    if(!e.validity.valid||!e.value)return;
    p[e.name]=e.type==='color'?e.value:e.valueAsNumber;update();
  },{signal});
  form.addEventListener('change',({target:e})=>{e.value=p[e.name]},{signal});
  form.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b===toggle){worn=!worn;preview();return}
    if(b.hasAttribute('data-cloche-reset')){Object.assign(p,clocheDefaults);viewer.inspect(-30)}
    else if(b.hasAttribute('data-cloche-look')){
      Object.assign(p,clocheLooks[b.dataset.clocheLook][1]);
      viewer.inspect(p.clocheAngle>0?-30:30);
    }
    update();
  },{signal});
  for(const link of root.querySelectorAll('[data-cloche-download]'))link.addEventListener('click',e=>{
    e.preventDefault();
    const ext=link.dataset.clocheDownload,model=ext==='glb'?buildCloche(p):null;
    const data=model?wearableGLB(model,id,p):JSON.stringify({schema:'ww-node-recipe-v1',id,label,model:id,parameters:p},null,2);
    dispose(model);
    const a=document.createElement('a');a.download=id+'.'+ext;
    a.href=URL.createObjectURL(new Blob([data],{type:model?'model/gltf-binary':'application/json'}));
    a.click();link.closest('details').open=false;setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  },{signal});
  preview();
  signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);viewer.cleanup()},{once:true});
}
export const clocheEditor={page,mount};
