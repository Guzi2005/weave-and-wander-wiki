import * as T from '../vendor/three/build/three.module.js';
import {furDefaults,furFields,furPiles,furColors,furCrowns} from './fur-hat-settings.js';
import {buildFurHat,wornFurHat} from './fur-hat-model.js';
import {nodeDownloads} from './asset-detail-ui.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {wearableGLB} from './garment-patterns-model.js';

const id='fur-hat',record='WW-RO-STOMFF-2065';
function page(){
  const axes=furFields.map(([key,label,min,max,step,value,unit])=>{
    const bounds=`name="${key}" min="${min}" max="${max}" step="${step}" value="${value}"`;
    return `<label class="bf-axis"><span>${label}</span><input type="range" ${bounds} aria-label="${label}">
      <input type="number" ${bounds} aria-label="${label}数值"><small>${unit}</small></label>`;
  });
  return `<article class="shell-band-page fur-hat-page">${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['帽子','#/asset/node-hats'],'筒形毛皮帽')}
    <header class="ap-detail-heading"><h1>筒形毛皮帽</h1><div class="ap-downloads">${nodeDownloads('data-fur-download')}</div></header>
    <div class="shell-band-editor outfit-editor"><div class="ap-stage" data-fur-stage></div>
    <div class="outfit-fields">
      <div class="lp-row"><button type="button" data-try>试戴</button> <button type="button" data-reset-fur>恢复白色 cușmă</button></div>
      <span role="status"></span>
      <fieldset><legend>帽型与翻边</legend>
        <label>帽顶 <select name="furCrown">${furCrowns.map(([v,label])=>`<option value="${v}">${label}</option>`).join('')}</select></label>
        ${axes.slice(0,12).join('')}
      </fieldset>
      <fieldset><legend>毛面</legend>
        <div class="lp-row">${furPiles.map(([label],i)=>`<button type="button" data-pile="${i}">${label}</button>`).join(' ')}</div>
        ${axes.slice(12).join('')}
        ${furColors.map(([key,label,color])=>`<label>${label}<input name="${key}" type="color" value="${color}"></label>`).join('')}
      </fieldset>
    </div></div>
    <section data-ai-section="node-fur-hat:notes"><h2>白色 cușmă</h2>
      <p>默认款取自尼古拉王子的<a href="#/asset/images-${record}?ref=node-fur-hat">第 34 号明信片</a>。
      <a href="https://cartipostale.cimec.ro/Detaliu.php?id=2065" target="_blank" rel="noreferrer">罗马尼亚目录</a>记载为白色 cușmă。头围 51 厘米、冠高 13.7 厘米与毛长 7 毫米均为建模估值。</p>
      <p>尖顶、折顶和外翻帽口用于其他造型。外翻高度设为零可收起翻边。试戴时按角色头型适配，下压深度沿头部调整。</p>
      <a class="kn-source-card" href="#/asset/${record}">查看实例与原图叠合</a>
    </section></article>`;
}
function dispose(hat){
  hat?.removeFromParent();
  hat?.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
}
async function mount(root,signal){
  const {mountViewer}=await import('../viewer.js');
  if(signal.aborted)return;
  const stage=root.querySelector('[data-fur-stage]'),fields=stage.nextElementSibling;
  const params={...furDefaults},status=fields.querySelector('[role=status]');
  const toggle=fields.querySelector('[data-try]');
  let viewer,parent,hat,wear=false,frame,timer;
  function sync(){
    for(const el of fields.querySelectorAll('input,select')){
      if(el!==document.activeElement||el.type!=='number')el.value=params[el.name];
      if(el.type!=='range')continue;
      el.parentElement.hidden=el.name==='furDome'&&params.furCrown!=='round'
        ||el.name==='furPeak'&&params.furCrown==='round'
        ||el.name==='furFold'&&params.furCrown!=='fold'
        ||el.name==='furDepth'&&!wear;
    }
  }
  function redraw(lite){
    if(!parent||signal.aborted)return;
    dispose(hat);hat=wear?wornFurHat(params,lite):buildFurHat(params,lite);
    parent.add(hat);
    if(!wear&&!lite)viewer.refit();
    viewer.invalidate();
  }
  function update(){
    sync();cancelAnimationFrame(frame);clearTimeout(timer);
    frame=requestAnimationFrame(()=>{
      redraw(true);
      timer=setTimeout(()=>redraw(false),160);
    });
  }
  function show(){
    cancelAnimationFrame(frame);clearTimeout(timer);
    viewer?.cleanup();parent=hat=null;
    toggle.textContent=wear?'单独查看':'试戴';
    status.textContent='正在载入…';sync();
    viewer=mountViewer(stage,{root:stage,staticPose:true,allowStatic:true,initialYaw:0,physicalMaterials:true,
      ...(wear?{portraitLift:.42,portraitHeight:1.76,portraitMinWidth:1.45,target:new T.Vector3(0,2.58,0)}
        :{createModel:()=>new T.Group(),portraitLift:.06}),
      prepareModel(model){
        if(wear)model.traverse(m=>{if(/LowBun\d*|_MeshInstance3D_8/.test(m.name))m.visible=false});
        parent=wear?model.getObjectByName('Head'):model;
        if(!wear)parent.scale.setScalar(3);
        hat=wear?wornFurHat(params,false):buildFurHat(params);
        parent.add(hat);status.textContent='';
      },
      onError(){status.textContent='预览加载失败，请重试。'}
    });
  }
  fields.addEventListener('input',({target:e})=>{
    if(!e.validity.valid||!e.value)return;
    params[e.name]=e.type==='color'||e.tagName==='SELECT'?e.value:e.valueAsNumber;
    update();
  },{signal});
  fields.addEventListener('change',({target:e})=>{e.value=params[e.name]},{signal});
  toggle.onclick=()=>{wear=!wear;show()};
  fields.querySelector('[data-reset-fur]').onclick=()=>{Object.assign(params,furDefaults);show()};
  for(const button of fields.querySelectorAll('[data-pile]'))button.onclick=()=>{
    Object.assign(params,furPiles[button.dataset.pile][1]);update();
  };
  for(const link of root.querySelectorAll('[data-fur-download]'))link.onclick=e=>{
    e.preventDefault();
    const ext=link.dataset.furDownload;
    const data=ext==='glb'?wearableGLB(buildFurHat(params),id,params)
      :JSON.stringify({schema:'ww-node-recipe-v1',id,record_id:record,parameters:params},null,2);
    const a=document.createElement('a');a.download=id+'.'+ext;a.href=URL.createObjectURL(new Blob([data]));a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  };
  show();
  signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);clearTimeout(timer);viewer.cleanup()},{once:true});
}
export const furHatEditor={page,mount};
