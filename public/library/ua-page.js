import * as T from '../vendor/three/build/three.module.js';
import {createWearRail} from './wear-rail.js';
import {wearPlan,placeWear} from './wear-order.js';
import {openWardrobe,wardrobe as clothes} from './wear-closet.js';
import {wovenId,chosenWeave,weaveOptions,drawings} from './woven-belt.js';
import {bindBand} from './kraika-grab.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {lineIcon} from './line-icons.js';
import {nodeDownloads} from './asset-detail-ui.js';
import {wearableGLB} from './garment-patterns-model.js';
import {skirtId,beltId,settings,styles,fields,uaDress} from './ua-dress.js';
const steps=['留出第一端','绕腰','翻折穿压','放下第二端'];
const guide=[
 '先留左侧长尾。右端斜越腰前，折入腰圈，让散穗一长一短。',
 '将带身向中间收拢，两端在腰圈内翻折，露出折耳。束穗分列两侧。',
 '腰前铺平，保持两条黑边连续。两个折耳从上缘露出，垂带从下缘穿出，末端系毛球。',
 '先垂下一端，绕腰收紧，再把另一端从各层下方穿入，向上抽出后翻下。教材也允许两端留在同侧。',
 '从绕背的两条自由端开始，先将一端横过另一端，固定交点，再将另一端提起，从圈中穿回。解除固定后分次收紧。'
];
const select=(key,label,options)=>'<label>'+label+'<select name="'+key+'">'+options.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label>';
function editor(id){
 const belt=id===beltId,woven=id===wovenId,title=woven?'织纹腰带':belt?'乌克兰腰带系法':'横折抽褶裙';
 const keys=Object.keys(fields).filter(k=>woven?k==="uaWidth":belt===['uaWidth','uaTail','uaBias','uaSpread','uaSwing','uaBend','uaElastic','uaThickness','uaFriction'].includes(k));
 function page(){
  // The sidebar becomes clickable before the asynchronous viewer mounts.
  const selected=woven||belt?chosenWeave():'auto';
  const drawing=woven?drawings().find(r=>r.key===selected):null;
  const transfer=selected==='auto'?'':'?weave='+encodeURIComponent(selected);
  const source=woven?'#/experience/ribbon?belt=1'+(drawing?'&drawing='+encodeURIComponent(drawing.id):''):'#/asset/node-woven-belt'+transfer;
  return `<article class="shell-band-page">${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],belt||woven?['腰带','#/asset/node-waist-band']:['半身裙','#/asset/node-skirts'],title)}
   <header class="ap-detail-heading"><h1>${title}</h1>${nodeDownloads('data-ua-download')}</header>
   ${woven?'':'<div class="mp-asset-links"><a class="ap-bookmark-tag" data-primary-tag href="#/region/world-804">乌克兰</a></div>'}
   <template data-source-site><div class="rm-toc-site node-object"><small>关联节点样式</small>
    <a href="#/asset/node-${belt?skirtId:beltId}${woven?transfer:''}"><img src="/assets/node-styles/${belt?skirtId:beltId}.webp" alt=""><span>${belt?'横折抽褶裙':'乌克兰腰带系法'}</span></a>
   </div></template>
   ${woven||belt?`<template data-source-site><div class="rm-toc-site node-object"><small>${woven?'工坊体验':'带身'}</small>
    <a data-weave-link href="${source}"><img src="/assets/node-styles/woven-belt.webp" alt=""><span>${woven?'织带生成器':'织纹腰带'}</span></a></div></template>`:''}
   ${woven?'':belt?`<template data-source-site><div class="rm-toc-site"><small>系法与实物</small>
    <a href="https://disted.edu.vn.ua/media/doc/9_form/Trudove/9_kl_trudove_tereschuk2_2017.pdf#page=187" target="_blank" rel="noopener">穿带图解 · 第 187 页</a>
    <a href="https://www.instagram.com/p/DSZVjgNDGX6/" target="_blank" rel="noopener">毛球款 · 原帖线索</a></div></template>`:
    '<template data-source-site><div class="rm-toc-site node-object"><small>工坊体验</small><a data-cut href="#/experience/flat-cut?preset=ua-tucked-skirt-green"><img src="/assets/node-styles/ua-tucked-skirt.webp" alt=""><span>平裁版型</span></a></div></template>'}
   <div class="shell-band-editor outfit-editor"><div class="ap-stage" data-ua-stage></div><div class="outfit-fields">
    <div class="modern-acc-actions"><button type="button" data-restore class="node-reset-icon" aria-label="还原">${lineIcon('arrow-back-up')}</button></div>
    ${belt||woven?select('uaWeave','织纹',[...(belt?[['auto','随示例']]:[]),...weaveOptions()])+'<output data-weave-status></output>':''}
    ${woven?'':belt?select('uaTie','穿法',styles.map((s,i)=>[i,s]))+select('stage','步骤',steps.map((s,i)=>[i+1,(i+1)+' · '+s])):select('uaBlack','裙款',[['green','绿裙 · 单带'],['black','黑裙 · 双带']])}
    ${belt?`<div data-hand><label>松手时固定<input type="checkbox" name="hold"></label>
    <button type="button" class="ap-bookmark-tag" data-unpin disabled>解除固定</button>
    <button type="button" class="ap-bookmark-tag" data-undo disabled>撤回上一步</button>
    <button type="button" class="ap-bookmark-tag" data-open-knot>导入结形</button>
    <input type="file" data-knot-file hidden accept=".json"><output data-knot-status role="status"></output>
    <p>把带尾拖到腰前松手，演示穿带。拖动中滚轮调前后。按住 Shift 松手固定，拖空白处转身。改穿法或尺寸会重新起结。</p></div>`:''}
    ${woven?'':`<label>${belt?'显示模特':'搭配织腰带'}<input type="checkbox" name="pair"></label>`}
    ${keys.map(k=>{const [label,min,max,step,v]=fields[k];return '<label>'+label+'<input type="range" name="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"><output>'+v+'</output></label>'}).join('')}
   </div></div>
   <section data-ai-section="node-${id}:construction"><h2>${woven?'带身与织纹':belt?'腰圈与留垂':'腰褶与横折'}</h2>
   ${woven?'<p>在织带生成器中设计条带，存入抽屉后即可在织纹中选用。带面沿长度展开，宽度随带身缩放。</p>':belt?`<p data-guide>${guide[0]}</p><p>Крайка 是织腰带的名称。下列步骤演示腰带的系法。前三款依穿着照片估算，折耳后方的走带路径为推演。第四款据乌克兰九年级劳动技术教材第二种系法，示范两端分列的情形。</p>
`:
    '<p>两幅裙片在腰头收拢，细密的纵褶向下逐渐展开。横折由裙布折回后缝住，彩带另行缝上。绿裙和黑裙按穿着照片估算。</p><p>迪坎卡地方史博物馆的褐色棉裙可对照腰褶与平行横折。馆方登记为 68 × 82 厘米，未说明腰围，平裁示例另设尺寸。</p>'}
   </section>
   ${belt||woven?'':`<section data-ai-section="node-ua-tucked-skirt:types"><h2>裙类与横折</h2>
   <p>乌克兰语 Спідниця 指半身裙。波迪利亚服饰研究按裁制方式将它归入缝合成筒的下装。腰部怎样收拢、裙身怎样装饰，还要看实物。</p>
   <p>奥博迪夫卡馆藏 122115 号的说明写到深蓝棉布和系带收腰，未提及横折。迪坎卡馆藏 149477 号则明确记有腰部细褶与下部平行横折。本站按这两处结构将后一种款式称为横折抽褶裙。</p></section>
   <template data-source-site><div class="rm-toc-site"><small>裙类形制对照</small>
   <a href="https://museum.mincult.gov.ua/collections/spidnytsya-122115">奥博迪夫卡馆藏 · 122115</a>
   <a href="https://www.etnolog.org.ua/pdf/stories/monografiji/2021/ivanevych_mon.pdf#page=92">波迪利亚服饰研究 · 下装分类</a></div></template>`}
   </article>`;
 }
 async function mount(root,signal){
  const {mountViewer}=await import('../viewer.js');if(signal.aborted)return;
  const stage=root.querySelector('[data-ua-stage]'),holder=new T.Group(),panel=root.querySelector('.outfit-fields');
  const wardrobe=belt?await import('./profile-wardrobe.js'):null;
  if(signal.aborted)return;
  const defaults=()=>{
   const p=settings();
   if(woven||belt){
    p.uaWeave=chosenWeave();
    const width=Number(new URLSearchParams(location.hash.split('?')[1]).get('width'));
    if(width>=.75&&width<=1.22)p.uaWidth=width;
   }
   if(woven&&p.uaWeave==='auto')p.uaWeave='stripe';
   return p;
  };
  let p=defaults(),step=4,pair=belt,viewer,rig,model,skirtColor;
  const outfit={top:'ukrainian',bottom:skirtId,shoes:'ukrainian'};
  let selected='bottom';
  const rail=belt?createWearRail(stage.parentNode,wardrobe.OUTFIT_CHOICES,()=>rig?.layerParts(),
    slot=>{selected=slot;choose()},applyOutfit,wearPlan,choose):null;
  function choose(){
    openWardrobe(panel,(slot,key,name,before)=>{
      selected=slot;outfit[slot]=key;
      if(before!==undefined)outfit.wearLayers=JSON.stringify(placeWear(wearPlan(outfit),slot,before));
      applyOutfit();
    },clothes.filter(([,slot])=>!['kraika','barkBelt'].includes(slot)),rail);
  }
  function applyOutfit(){
    rig?.apply({...outfit,uaBlack:p.uaBlack});
    rail?.render(outfit,selected);
    holder.children[0]?.userData.cloth?.setSkirt(pair,rig?.layerParts().bottom?.userData);
    viewer?.invalidate();
  }
  const target=()=>new T.Vector3(0,pair&&belt?1.42:1,0);
  function frame(){
   if(model)model.visible=pair;
   if(rail)stage.parentNode.querySelector('.wear-rail').hidden=!pair;
   viewer?.setPortraitFrame(pair?3.04:1.52,target(),undefined,{minWidth:1.4,center:true,fit:true});
  }
  function dress(){
   if(!rig||skirtColor===p.uaBlack)return;
   skirtColor=p.uaBlack;
   applyOutfit();
  }
  const history=[];
  const release=()=>{holder.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});holder.clear()};
  function update(){
   if(belt)panel.querySelector("[data-knot-status]").textContent="";
   history.length=0;
   release();holder.add(uaDress(id,p,step));
   if(pair&&!belt){
    const sash=uaDress(beltId,p);holder.add(sash);
    sash.userData.cloth.setSkirt(true,holder.children[0].userData);
   }
   if(belt||woven){
    const choice=drawings().find(r=>r.key===p.uaWeave);
    const weave='?weave='+encodeURIComponent(p.uaWeave)+'&width='+p.uaWidth;
    const link=document.querySelector('[data-weave-link]');
    if(link)link.href=woven?'#/experience/ribbon?belt=1'+(choice?'&drawing='+encodeURIComponent(choice.id):''):'#/asset/node-woven-belt'+weave;
    if(woven){
     const tie=document.querySelector('.rm-toc-site a[href^="#/asset/node-kraika"]');
     if(tie)tie.href='#/asset/node-kraika'+weave;
    }
    const mesh=holder.children[0].children[0],out=panel.querySelector('[data-weave-status]');
    out.textContent=mesh.ready?'正在铺设织纹':'';
    mesh.ready?.then(()=>{
     if(signal.aborted||mesh!==holder.children[0]?.children[0])return;
     out.textContent=mesh.userData.failed?'无法读取织纹，请重新选择':'';
     viewer?.invalidate();
    });
   }
   dress();
   for(const el of panel.querySelectorAll('[name]')){
    if(el.name==='hold')continue;
    if(el.name==='pair')el.checked=pair;
    else if(el.name==='stage')el.value=step;
    else {el.value=p[el.name];if(el.type==='range')el.nextElementSibling.value=el.value}
   }
   if(belt){
    holder.children[0].userData.cloth.setSkirt(pair,rig?.layerParts().bottom?.userData);
    root.querySelector('[data-guide]').textContent=guide[p.uaTie];
    panel.querySelector('[data-hand]').hidden=step!==4;
    panel.querySelector('[data-unpin]').disabled=true;
    panel.querySelector('[data-undo]').disabled=true;
    panel.querySelector('[name=stage]').closest('label').hidden=p.uaTie==='4';
   }
   else if(!woven)for(const a of document.querySelectorAll('[data-cut][href*=ua-tucked-skirt]')){
    a.href='#/experience/flat-cut?preset=ua-tucked-skirt-'+p.uaBlack;
    a.onclick=()=>{try{sessionStorage.setItem('ww-cut-ua-tucked-skirt-'+p.uaBlack,JSON.stringify(p))}catch{}};
   }
   viewer?.invalidate();
  }
  update();
  const current=()=>step===4&&holder.children[0]?.userData.cloth;
  if(belt)panel.querySelector('[data-undo]').onclick=e=>{
   const c=current(),prev=history.pop();
   if(c&&prev)c.restore(prev);
   panel.querySelector("[data-unpin]").disabled=!c?.pins.size;
   e.currentTarget.disabled=!history.length;viewer.invalidate();
  };
  viewer=mountViewer(stage,{root:stage,onViewport:viewport=>{
   if(belt)bindBand(viewport,panel,current,()=>viewer?.invalidate(),signal,history);
  },createModel:belt?undefined:()=>new T.Group(),prepareModel:m=>{
   if(belt){
    model=new T.Group();model.add(...m.children.slice());m.add(model);model.visible=pair;
    rig=wardrobe.createProfileModelRig(model,{invalidate:()=>viewer?.invalidate()});
    dress();holder.children[0].userData.cloth.setSkirt(pair,rig.layerParts().bottom?.userData);
   }
   const light=new T.DirectionalLight(0xfff7ed,2.25);light.position.set(-3,3,3);
   if(belt)light.intensity=1.25;
   m.add(holder,light,new T.HemisphereLight(0xffffff,0xe7dfde,belt?.82:1.7));
  },allowStatic:true,staticPose:true,portraitHeight:belt?3.04:1.52,portraitMinWidth:1.65,target:target(),
  onFrame:(dt,yaw,turn,motion)=>{
   const moved=rig?.tickIdle(dt,true,turn,motion.reset);
   let active=false;for(const o of holder.children)active=o.userData.advance?.(dt,turn,motion.reset)||active;
   const hint=belt&&current()?current().hint():undefined;
   if(hint!==undefined&&hint!==stage.dataset.hint){
    stage.dataset.hint=hint;panel.querySelector('[data-knot-status]').textContent=hint;
   }
   return active||moved;
  }});
  if(belt){
   const file=panel.querySelector('[data-knot-file]'),status=panel.querySelector('[data-knot-status]');
   panel.querySelector('[data-open-knot]').onclick=()=>file.click();
   file.onchange=async()=>{
    const source=file.files[0];if(!source)return;
    file.value='';
    try{
     if(source.size>500000)throw Error();
     const data=JSON.parse(await source.text());
     if(data.id!==beltId||!data.cloth)throw Error();
     const next=settings(data.parameters),trial=uaDress(id,next);
     const valid=trial.userData.cloth.restore(data.cloth);
     trial.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
     if(!valid||signal.aborted)throw Error();
     p=next;step=4;update();current().restore(data.cloth);panel.querySelector("[data-unpin]").disabled=!current().pins.size;status.textContent='已导入结形';
    }catch{status.textContent='请选择包含织腰带结形的 JSON 配方'}
   };
  }
  panel.oninput=({target:t})=>{
   if(t.type==='file')return;
   if(t.name==='hold')return;
   if(t.name==='uaSwing'&&belt){
    p.uaSwing=+t.value;t.nextElementSibling.value=t.value;
    holder.children[0].userData.cloth.setSwing(p.uaSwing);return;
   }
   if(t.name==='pair'){
    pair=t.checked;
    if(belt){
     holder.children[0].userData.cloth.setSkirt(pair,rig?.layerParts().bottom?.userData);
     frame();
     viewer.invalidate();return;
    }
   }
   else if(t.name==='stage')step=+t.value;
   else {
    const previous=['uaWeave','uaBend','uaElastic','uaFriction'].includes(t.name)&&belt&&current()?.checkpoint();
    p[t.name]=t.type==='range'?+t.value:t.value;
    if(t.name==='uaTie'){step=4;p.uaBias=t.value==='2'?-.09:t.value==='1'?.19:.14;p.uaBlack=t.value==='1'?'black':'green'}
    if(previous){update();current().restore(previous);panel.querySelector('[data-unpin]').disabled=!current().pins.size;return}
    if(t.name==='uaBlack')p.uaTie=t.value==='black'?'1':'0';
   }
   update();
  };
  panel.querySelector('[data-restore]').onclick=()=>{p=defaults();step=4;pair=belt;if(belt)frame();update()};
  for(const b of root.querySelectorAll('[data-ua-download]'))b.onclick=e=>{
   e.preventDefault();const ext=b.dataset.uaDownload,a=document.createElement('a');
   const data=ext==='glb'?wearableGLB(holder.children[0],id,p):JSON.stringify({schema:'ww-node-recipe-v1',id,parameters:p,...(belt&&current()?{cloth:current().checkpoint()}: {})},null,2);
   a.href=URL.createObjectURL(new Blob([data]));a.download=id+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  signal.addEventListener('abort',()=>{rail?.reset();rig?.dispose();viewer.cleanup()},{once:true});
 }
 return [id,{page,mount}];
}
export const uaEditors=[editor(skirtId),editor(beltId),editor(wovenId)];
