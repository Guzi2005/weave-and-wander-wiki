import {fabricPicker} from '../experience/sansheng/fill.js';
import {parsePattern} from '../experience/sansheng/recipe.js';
import {createShelf} from '../experience/shelf-store.js';
import {recipeMenu,bindRecipe} from './asset-detail-ui.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {coordinatesFromHeadLocal} from './braid-placement.js';
import {buildNorseBand,scarfFabrics,norseLooks,maxPlateWidth} from './norse-band-model.js';
import {scarfContact} from './norse-cloth.js';
import * as T from '../vendor/three/build/three.module.js';

const layers=[['scarf','头巾'],['band','发带'],['metal','金属头环']];
const picture=name=>`<img alt="" src="/assets/node-styles/norse-${name}.webp">`;
const swatch=(key,label)=>`<label>${label}<input type="color" data-norse="${key}"></label>`;
const range=(key,label,min,max,step,unit='')=>`<label>${label}<input type="range" data-norse="${key}" min="${min}" max="${max}" step="${step}"><output data-unit="${unit}"></output></label>`;
const fields={
  scarf:`${swatch('color','布色')}
    <div class="norse-options" role="group" aria-label="头巾材质">${Object.entries(scarfFabrics).map(([id,f])=>`<button type="button" data-fabric="${id}">${f.name}</button>`).join('')}</div>
    ${range('edge','方布边长',1.1,2.1,.01,'m')}
    ${range('fullness','褶量',0,1.6,.05,'×')}
    ${range('brow','额前留边',.025,.105,.005,'mm')}`,
  band:`${swatch('bandColor','带色')}
    ${range('bandWidth','带宽',.038,.108,.002,'mm')}
    ${range('bandDepth','厚度',.003,.016,.001,'mm')}`,
  metal:`${swatch('metalColor','金属色')}
    ${swatch('cordColor','穿绳色')}
    ${range('count','隔片数',8,22,1)}
    ${range('rows','管排数',2,6,1)}
    ${range('plateWidth','隔片宽',.022,.064,.002,'mm')}
    ${range('phase','环向转角',-180,180,1,'°')}`
};
export function norsePage(){
  return `<article class="shell-band-page norse-page">${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['绑带：头带，发带，腰带等','#/asset/node-headbands'],'诺斯头环')}
  <header class="ap-detail-heading"><h1>诺斯头环</h1>${recipeMenu()}</header>
  <div class="shell-band-editor norse-editor">
    <div class="ap-stage" data-portrait></div><div class="headwear-frame" aria-hidden="true"></div>
    <nav class="norse-layers" aria-label="佩戴层次">${layers.map(([id,title])=>`<button type="button" data-layer="${id}" aria-controls="norse-${id}">${picture(id)}<span>${title}</span></button>`).join('')}</nav>
    <div class="norse-menu">
      <div class="norse-looks" role="group" aria-label="搭配预设">${[['fjord','雾蓝羊毛'],['snow','白麻藏青']].map(([id,title])=>`<button type="button" data-look="${id}">${picture(id+'-look')}${title}</button>`).join('')}</div>
      ${layers.map(([id,title])=>`<section id="norse-${id}" data-layer-panel="${id}" hidden>
        <div class="norse-enable"><strong>${title}</strong><button type="button" role="switch" data-enable="${id}" aria-label="佩戴${title}"></button></div>
        <fieldset aria-label="${title}参数">${fields[id]}</fieldset>
      </section>`).join('')}
      <fieldset class="norse-fit" aria-label="整体佩戴位置">
        ${range('elevation','佩戴高度',25,39,1,'°')}
        ${range('tilt','前后倾角',-6,9,1,'°')}
        <button type="button" data-pick-root aria-pressed="false">在模特上定位</button>
      </fieldset>
    </div>
  </div>
  <template data-source-site><div class="rm-toc-site node-photos norse-photos" data-photo-label="参考照片"><div>${['蓝色头巾','白色头巾与藏青发带'].map((label,i)=>{
    const src='/assets/node-styles/norse-reference-'+(i+2)+'.webp';
    return `<a href="${src}" target="_blank" rel="noopener"><img src="${src}" loading="lazy" alt="${label}上的串接金属头环"></a>`;
  }).join('')}</div></div></template></article>`;
}

export async function mountNorse(root,signal){
  const stage=root.querySelector('[data-portrait]'),menu=root.querySelector('.norse-editor');
  let prints=[];
  try{prints=createShelf().list().filter(r=>r.payload?.schema==='ww-tessellation')}catch{/* offline storage unavailable */}
  let params={scarfRepeat:5,bandRepeat:12,...norseLooks.fjord},selected='scarf',preset='fjord';
  let head,accessory,viewer,contact,frame,extension=0;
  const pick=menu.querySelector('[data-pick-root]');
  function arm(on){
    pick.setAttribute('aria-pressed',String(on));
    if(on)stage.dataset.pickHead='true';else delete stage.dataset.pickHead;
  }
  function printChoices(){
    for(const id of ['scarf','band']){
      const field=menu.querySelector('#norse-'+id+' fieldset');
      field.querySelector('.norse-pattern')?.remove();
      const pattern=params[id+'Pattern'];
      field.insertAdjacentHTML('beforeend',`<div class="norse-pattern">${fabricPicker(prints,id,pattern)}${pattern?range(id+'Repeat','横向重复',1,32,1):''}</div>`);
      const label=field.querySelector('[type=color]').closest('label');
      label.hidden=!!pattern&&id==='band';
      if(id==='scarf')label.firstChild.textContent=pattern?'卷边色':'布色';
    }
  }
  printChoices();
  function sync(){
    const width=maxPlateWidth(params);
    menu.querySelector('[data-norse=plateWidth]').max=width;
    params.plateWidth=Math.min(params.plateWidth,width);
    for(const b of menu.querySelectorAll('[data-look]'))b.setAttribute('aria-pressed',String(b.dataset.look===preset));
    for(const b of menu.querySelectorAll('[data-fabric]'))b.setAttribute('aria-pressed',String(b.dataset.fabric===params.fabric));
    for(const b of menu.querySelectorAll('[data-layer]')){
      b.setAttribute('aria-pressed',String(b.dataset.layer===selected));
      b.classList.toggle('unworn',!params[b.dataset.layer]);
    }
    for(const panel of menu.querySelectorAll('[data-layer-panel]')){
      const id=panel.dataset.layerPanel;
      panel.hidden=selected!==id;
      panel.querySelector('[role=switch]').setAttribute('aria-checked',String(params[id]));
      panel.querySelector('fieldset').disabled=!params[id];
    }
    for(const input of menu.querySelectorAll('[data-norse]')){
      const value=params[input.dataset.norse];
      input.value=value;
      if(input.type==='range'){
        const output=input.nextElementSibling,unit=output.dataset.unit;
        output.value=unit==='mm'?Math.round(value*1000)+' mm':unit==='m'?value.toFixed(2)+' m':value+unit;
      }
    }
  }
  bindRecipe(root,signal,()=>({id:'norse-band',parameters:{...params}}));
  function release(){
    if(!accessory)return;
    accessory.removeFromParent();
    accessory.traverse(mesh=>{
      if(!mesh.isMesh)return;
      mesh.dispose?.();mesh.geometry.dispose();mesh.material.map?.dispose();mesh.material.dispose();
    });
    accessory=null;
  }
  function rebuild(){
    frame=0;
    if(!head||signal.aborted)return;
    release();accessory=buildNorseBand(params,contact);head.add(accessory);
    const extra=params.scarf?Math.max(0,params.edge-1.62)*1.38:0;
    if(viewer&&extension!==extra){
      extension=extra;
      // Preserve the user's orbit and zoom when a longer cut needs more room.
      const pose=viewer.portraitPose();
      const target=new T.Vector3(0,1.99-extra/2,0),shift=target.clone().sub(pose.home);
      pose.camera.sub(pose.target).multiplyScalar((1.56+extra)/pose.height);
      pose.target.add(shift);pose.camera.add(pose.target);pose.home.copy(target);
      pose.height=1.56+extra;pose.minWidth=1.26+extra*.35;
      viewer.restorePortraitPose(pose);
    }
    viewer?.invalidate();
  }
  function edit(look=''){
    preset=look;sync();
    if(!frame)frame=requestAnimationFrame(rebuild);
  }
  menu.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(!b)return;
    const {layer,enable,look,fabric}=b.dataset;
    if(layer){selected=layer;arm(false);sync();}
    if(enable){params[enable]=!params[enable];edit();}
    if(look){params={scarfRepeat:5,bandRepeat:12,...norseLooks[look]};printChoices();arm(false);edit(look);}
    if(b.hasAttribute('data-print')){
      const key=b.closest('[data-print-target]').dataset.printTarget+'Pattern';
      if(b.dataset.print)params[key]=parsePattern(prints.find(r=>r.id===b.dataset.print).payload);
      else delete params[key];
      printChoices();edit();
    }
    if(fabric){params.fabric=fabric;edit();}
    if(b===pick)arm(!stage.dataset.pickHead);
  },{signal});
  menu.addEventListener('input',event=>{
    const input=event.target,key=input.dataset.norse;
    if(!key)return;
    params[key]=input.type==='range'?input.valueAsNumber:input.value;
    if(input.type==='color'&&accessory&&!frame){
      const names={color:['NorseScarf','NorseRolledHem'],bandColor:['NorseTextileBand'],
        metalColor:['NorseSpacers','NorseRods'],cordColor:['NorseThreads']};
      for(const name of names[key]){
        const material=accessory.getObjectByName(name)?.material;
        if(material&&!material.map)material.color.set(input.value);
      }
      preset='';sync();viewer?.invalidate();
    }else edit();
  },{signal});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')arm(false);},{signal});
  sync();
  try{
    const {mountViewer}=await import('../viewer.js');
    if(signal.aborted)return;
    viewer=mountViewer(stage,{root:stage,modelUrl:'/experience/profile-granddaughter.glb',staticPose:true,
      portraitArea:root.querySelector('.headwear-frame'),
      initialYaw:25,portraitHeight:1.56,portraitMinWidth:1.26,target:new T.Vector3(0,1.99,0),
      prepareModel(model){
        model.traverse(n=>{if(/^(headwear|LowBun\d*|_MeshInstance3D_8)$/.test(n.name))n.visible=false;});
        head=model.getObjectByName('Head');contact=scarfContact(model,head);
        rebuild();
      },
      onFrame:(dt,yaw,turn,{reset})=>accessory?.userData.advanceCloth?.(dt,turn,reset),
      pickSurface:{armed:()=>stage.dataset.pickHead==='true',targets:['Head2','HairCap'],
        accept(model,point){
          const {elevation,azimuth}=coordinatesFromHeadLocal(head.worldToLocal(point.clone()));
          params.elevation=T.MathUtils.clamp(elevation,25,39);
          params.phase=azimuth;arm(false);edit();
        }},
      onError:error=>{stage.textContent='预览加载失败：'+error.message;}
    });
    signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);release();viewer.cleanup();},{once:true});
  }catch(error){if(!signal.aborted)stage.textContent='预览加载失败：'+error.message;}
}
