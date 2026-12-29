import * as T from '../vendor/three/build/three.module.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {lineIcon} from './line-icons.js';
import {nodeDownloads} from './asset-detail-ui.js';
import {wearableGLB} from './garment-patterns-model.js';
import {apronSettings,apronId,fabrics} from './plain-apron.js';
import {openWardrobe,wardrobe} from './wear-closet.js';
import {createWearRail} from './wear-rail.js';
import {wearPlan,placeWear} from './wear-order.js';

function page(){
  return `<article class="shell-band-page">${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['围裙','#/asset/node-aprons'],'基础围裙')}
    <header class="ap-detail-heading"><h1>基础围裙</h1>${nodeDownloads('data-apron-download')}</header>
    <div class="mp-asset-links"><a class="ap-bookmark-tag" href="#/region/world-804">乌克兰</a></div>
    <template data-source-site><div class="rm-toc-site node-object"><small>参考服装</small>
      <a href="#/asset/WW-UKR-001-C03"><img src="/assets/ukrainian_apron_001-cover.png" alt=""><span>紫色围裙</span></a>
      <a href="#/asset/WW-UKR-001">乌克兰套装</a></div></template>
    <div class="shell-band-editor outfit-editor"><div class="ap-stage" data-apron-stage></div>
      <div class="outfit-fields"><div class="modern-acc-actions"><button data-reset class="node-reset-icon" aria-label="还原">${lineIcon('arrow-back-up')}</button></div>
        <label>面料<select name="apronFabric">${Object.entries(fabrics).map(([key,[name]])=>'<option value="'+key+'">'+name+'</option>').join('')}</select></label>
        <label>布色<input name="apronColor" type="color"></label>
        <label>长度<input type="range" name="apronLength" min=".45" max="1.17" step=".01"><output></output></label>
        <label>宽度<input type="range" name="apronWidth" min=".55" max="1.45" step=".01"><output></output></label>
      </div>
    </div>
    <section data-ai-section="node-plain-apron:cut"><h2>围裙的收量</h2><p>参照乌克兰套装中的紫色围裙，腰口收窄，布幅向下展开，裙摆略短于罩裙。长宽按照片比例估算，面料选项用于模拟不同的垂坠感，未核实原件纤维。</p></section>
  </article>`;
}
async function mount(root,signal){
  const [{mountViewer},{createProfileModelRig,OUTFIT_CHOICES}]=await Promise.all([import('../viewer.js'),import('./profile-wardrobe.js')]);
  if(signal.aborted)return;
  const stage=root.querySelector('[data-apron-stage]'),fields=root.querySelector('.outfit-fields');
  let rig,viewer,active='plainApron';
  const state={top:'ukrainian',bottom:'ukrainian',plainApron:apronId,shoes:'ukrainian',...apronSettings()};
  const rail=createWearRail(stage.parentNode,OUTFIT_CHOICES,()=>rig?.layerParts(),slot=>{
    active=slot;rail.render(state,active);
    if(slot!=='plainApron')choose();
  },apply,wearPlan,choose);
  function choose(){
    openWardrobe(fields,(slot,key,name,before)=>{state[slot]=key;
      if(before!==undefined)state.wearLayers=JSON.stringify(placeWear(wearPlan(state),slot,before));
      active=slot;apply()},wardrobe.filter(row=>row[1]!=='plainApron'),rail);
  }
  function apply(){
    rig?.apply(state);rail.render(state,active);viewer?.invalidate();
    for(const el of fields.querySelectorAll('[name]')){
      el.value=state[el.name];
      if(el.type==='range')el.nextElementSibling.value=el.value;
    }
  }
  fields.oninput=e=>{
    const el=e.target;if(!el.name)return;
    state[el.name]=el.type==='range'?el.valueAsNumber:el.value;apply();
  };
  fields.querySelector('[data-reset]').onclick=()=>{Object.assign(state,apronSettings());apply()};
  apply();
  viewer=mountViewer(stage,{root:stage,staticPose:true,allowStatic:true,initialYaw:0,portraitHeight:2.85,portraitMinWidth:1.42,target:new T.Vector3(0,1.21,0),
    prepareModel(m){rig=createProfileModelRig(m,{invalidate:()=>viewer?.invalidate()});rig.setFreezeLook(true);apply()},
    onFrame(dt,yaw,turn,motion){return rig?.tickIdle(dt,true,turn,motion.reset)}});
  for(const link of root.querySelectorAll('[data-apron-download]'))link.onclick=e=>{
    e.preventDefault();
    const obj=rig?.layerParts().plainApron;if(!obj)return;
    const parameters=apronSettings(state),ext=link.dataset.apronDownload;
    const data=ext==='glb'?wearableGLB(obj,apronId,parameters):JSON.stringify({schema:'ww-node-recipe-v1',id:apronId,parameters},null,2);
    const a=document.createElement('a');a.download=apronId+'.'+ext;a.href=URL.createObjectURL(new Blob([data]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  };
  signal.addEventListener('abort',()=>{rail.reset();rig?.dispose();viewer.cleanup()},{once:true});
}
export const apronEditor={page,mount,ownSources:true};
