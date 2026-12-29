import {colorChip,syncChip} from './color-chip.js';
import {lineIcon} from './line-icons.js';
import * as T from '../vendor/three/build/three.module.js';
import {heroFields,heroChoices,heroColors} from './hero-settings.js';
import {heroOptions,buildHeroBand} from './hero-band.js';
import {nodeDownloads} from './asset-detail-ui.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {wearableGLB} from './garment-patterns-model.js';
import {placeWear} from './wear-order.js';
import {openWardrobe} from './wear-closet.js';
import {createWearRail} from './wear-rail.js';

const id='yi-hero-band';
const presets=[
  ['红边珠穗',{}],
  ['黑带双排',{heroSide:'right',heroPattern:'double',heroEdge:0,heroGap:.014,heroWidth:.1,heroBeads:'off',heroFringe:'off'}],
  ['黑带密排',{heroSide:'right',heroPattern:'four',heroEdge:0,heroGap:0,heroBeads:'off',heroFringe:'off'}]
];
function page(){
  return `<article class="shell-band-page">${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['民族配饰','#/asset/node-ethnic-accessories'],'英雄带')}
    <header class="ap-detail-heading"><h1>英雄带</h1>${nodeDownloads('data-hero-download')}</header>
    <div class="mp-asset-links">${[['region/513400','凉山'],['ethnic/ethnic-07','彝族'],['ethnic/ethnic-07-liangshan','凉山彝族']].map(([path,name])=>`<a class="ap-bookmark-tag ap-community-tag" data-primary-tag href="#/${path}">${name}</a>`).join('')}</div>
    <div class="shell-band-editor outfit-editor"><div class="hero-layers"><div class="ap-stage" data-hero-stage></div></div>
    <div class="outfit-fields"><div class="modern-acc-actions"><button data-reset class="node-reset-icon" aria-label="还原" title="还原">${lineIcon('arrow-back-up')}</button></div>
    <fieldset><legend>佩带</legend>
    <label>参考款<select name="preset">${presets.map(([name],i)=>`<option value="${i}">${name}</option>`).join('')}</select></label>
    ${heroChoices.map(([key,label,opts])=>`<label>${label}<select name="${key}">${opts.map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select></label>`).join('')}
    ${heroFields.map(([key,label,min,max,step])=>`<label>${label}<input type="range" name="${key}" min="${min}" max="${max}" step="${step}"><output></output></label>`).join('')}
    <div class="node-color-list">${Object.keys(heroColors).map((k,i)=>colorChip(['带色','包边色','圆片色','穗色'][i],heroColors[k],'name="'+k+'"')).join('')}</div>
    </fieldset>
    <fieldset hidden data-garment><legend></legend><label>颜色<input type="color" data-dye></label></fieldset>
    <output role="status"></output></div></div>
    <a class="ap-bookmark-tag" href="#/asset/node-hero-tassel">束头长穗</a>
    <section data-ai-section="node-yi-hero-band:notes"><h2>佩带与佩法</h2>
    <p>苏小燕在《凉山彝族服饰文化与工艺》中把英雄带列作“佩带”，彝语记音为“图塔”。书中记述，早期的刀带以细牛筋编成，饰白色砗磲片，以红布衬里、饰边，后来也用作斜挎的服饰配件。</p>
    <p>书中图 4-95、4-96 分别展示昭觉和布拖男子从右肩斜挎的佩法，图 4-97 记录越西男女通常从左肩佩戴。下列照片中，黑带从右肩斜过胸前，红边带从左肩落到右胯。天安门广场是第三张照片的拍摄地。</p>
    <p>圆片的排列取自照片，材质待考。模型以一根带子搭过肩头，前后两端在胯侧扎合，珠穗从绑点垂下。带宽、背面走向、绑法和片数按照片及模特比例拟合。黑带照片未显示带尾，预设省略珠穗。</p>
    <template data-source-site><div class="rm-toc-site"><small>参考图书</small><a href="#/asset/WW-BIB-LSYZFS-2008">凉山彝族服饰文化与工艺</a><span class="ref-location">第四章图 4-95 至 4-97</span></div></template></section>
    <section><h2>参考影像</h2><div class="ap-card-grid">${['平铺 · 小伞（彝文网课）','右肩 · 上城士OFFICIAL','左肩 · 朱昱铭'].map((name,i)=>`<a class="ap-card" href="#/asset/images-WW-HERO-00${i+1}"><span class="ap-card-image"><img src="/assets/research/hero-band/${i+1}.${i?'webp':'jpg'}" alt="${name}"></span>${name}</a>`).join('')}</div></section></article>`;
}
async function mount(root,signal){
  const [{mountViewer},{createProfileModelRig}]=await Promise.all([import('../viewer.js'),import('./profile-wardrobe.js')]);
  if(signal.aborted)return;
  const stage=root.querySelector('[data-hero-stage]'),fields=root.querySelector('.outfit-fields');
  let params=heroOptions(),rig,viewer;
  const initial=()=>({top:'default',bottom:'default',heroBand:id,topColor:'#233354',bottomColor:'#20202e',
    wearLayers:JSON.stringify({order:['heroBand','top','bottom'],groups:[],colors:{}})});
  let outfit=initial(),active='heroBand';
  const panel=fields.querySelector('[data-garment]'),dye=panel.querySelector('input');
  const rail=createWearRail(stage.parentNode,{top:[['default','上衣']],bottom:[['default','下裙']]},
    ()=>rig?.layerParts(),key=>{active=key;showPanel();},redraw,s=>JSON.parse(s.wearLayers),()=>openWardrobe(fields,(slot,key,name,before)=>{
      const plan=JSON.parse(outfit.wearLayers);
      if(!plan.order.includes(slot))plan.order.unshift(slot);
      outfit.wearLayers=JSON.stringify(placeWear(plan,slot,before));
      outfit[slot]=key;active=slot;redraw();
    },undefined,rail));
  function showPanel(){
    panel.hidden=active==='heroBand';
    fields.querySelector('fieldset').hidden=!panel.hidden;
    if(!panel.hidden){
      panel.querySelector('legend').textContent=({top:'上衣',bottom:'下裙',hat:'帽子',shoes:'鞋履',kraika:'腰带',barkBelt:'腰带',plainApron:'围裙'})[active];
      dye.parentElement.hidden=!['top','bottom','shoes','hat'].includes(active);
      dye.value=outfit[active+'Color']||'#333333';
    }
    rail.render(outfit,active);
  }
  dye.oninput=()=>{outfit[active+'Color']=dye.value;redraw();};
  function redraw(){
    for(const el of fields.querySelectorAll('[name]')){
      if(el.name==='preset')continue;
      el.value=params[el.name];
      if(el.type==='color')syncChip(el);
      if(el.type==='range')el.nextElementSibling.value=el.value;
      el.parentElement.style.display=(['heroLength','heroSpread','heroSwing','heroSoftness','heroDamping'].includes(el.name)&&params.heroFringe==='off'||el.name==='heroSilk'&&params.heroFringe==='off'&&params.heroBeads==='off'||el.name==='heroTrim'&&!params.heroEdge)?'none':'';
    }
    const plan=JSON.parse(outfit.wearLayers);
    plan.order.reverse();
    for(const group of plan.groups)group.reverse();
    rig?.apply({...params,...outfit,wearLayers:JSON.stringify(plan)});
    showPanel();
    viewer?.invalidate();
  }
  redraw();
  fields.addEventListener('input',({target:el})=>{
    if(!el.name)return;
    params=el.name==='preset'?heroOptions(presets[el.value][1]):heroOptions({...params,[el.name]:el.type==='range'?el.valueAsNumber:el.value});
    redraw();
  },{signal});
  fields.querySelector('[data-reset]').onclick=()=>{params=heroOptions();outfit=initial();active='heroBand';rail.reset();fields.querySelector('select').value='0';redraw();viewer.resetView();};
  for(const link of root.querySelectorAll('[data-hero-download]'))link.onclick=e=>{
    e.preventDefault();
    const ext=link.dataset.heroDownload;
    const data=ext==='glb'?wearableGLB(rig?.layerParts().heroBand?.clone()||buildHeroBand(params),id,params):JSON.stringify({schema:'ww-node-recipe-v1',id,model:'yi_hero_band',parameters:params},null,2);
    const a=document.createElement('a');
    a.download=id+'.'+ext;a.href=URL.createObjectURL(new Blob([data]));a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  };
  viewer=mountViewer(stage,{root:stage,staticPose:true,allowStatic:true,initialYaw:0,
    portraitHeight:2.02,portraitMinWidth:1.32,target:new T.Vector3(0,1.21,0),
    prepareModel(model){
      rig=createProfileModelRig(model);rig.setFreezeLook(true);redraw();
    },
    onFrame(dt,yaw,turn,motion){return rig?.tickIdle(dt,true,turn,motion.reset);},
    onError(){fields.querySelector('[role=status]').textContent='模特加载失败，请刷新重试。';}
  });
  signal.addEventListener('abort',()=>{rail.reset();rig?.dispose();viewer.cleanup();},{once:true});
}
export const heroEditor={page,mount};
