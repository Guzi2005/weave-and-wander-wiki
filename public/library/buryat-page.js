import {braidMaterial,matchBraidHair} from './avatar-flat.js';
import {frontTwinBraid} from './braid-catalog.js';
import {buildBraidAssembly} from './braid-assembly.js';
import {createBraidMotion} from './braid-motion.js';
import {nodeDownloads} from './asset-detail-ui.js';
import * as T from '../vendor/three/build/three.module.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {buildYuden} from './yuden-model.js';
import {buildChaobu} from './chaobu-model.js';
import {buildTasselHat,winterHat,defaultHat} from './buryat-tassel-model.js';
import {rainLook,rainSets,rainSet,yudenPalette,yudenModes,photoLink,buryatSources} from './buryat-presets.js';
import {attachSmoothUnderbody,wearableGLB} from './garment-patterns-model.js';
import {createShelf} from '../experience/shelf-store.js';

const titles={yuden:'尤登帽',chaobu:'布里亚特雨袍（朝布）','buryat-tassel':'红缨角帽 · 布里亚特冬帽'};
const shapes={
  yuden:[['height','帽尖高度',.8,1.25],['width','围度',.97,1.13],['brim','前檐',.75,1.25],['backBrim','后檐',.75,1.25],
    ['flap','帽扇长度',.82,1.2],['edge','包边宽度',.5,2],['cordLength','带长',.7,1.5],['stiffness','挺括度',.5,2]],
  chaobu:[['length','衣长',.76,1.08],['width','胸围余量',.9,1.2],['sleeve','袖长',.84,1.1],['cuff','袖口',.75,1.45],
    ['collar','翻领',.8,1.3],['flare','下摆外扩',.8,1.4],['thickness','厚度',.6,2],['buttons','扣数',3,7,5,1],['spacing','扣距',.8,1.15]],
  'buryat-tassel':[['height','帽顶高度',.85,1.25],['width','帽围',.98,1.12],['brim','毛皮宽度',.75,1.3],
    ['cordLength','缨长',.65,2.4],['density','缨穗密度',.5,1.5],['stiffness','回弹',.5,1.8]]
};
const embroidery=[['motifScale','大小',.5,1.4],['motifRotation','旋转',-180,180,0,5],['motifX','横移',-.6,.6,0],['motifY','纵移',-.6,.6,0]];
const colors={
  yuden:{color:'帽面',lining:'内衬',trim:'包边与中缝',cord:'系带与穗头'},
  chaobu:{color:'袍身',trim:'滚边',cord:'横绳',metal:'扣珠'},
  'buryat-tassel':{color:'帽身',trim:'毛皮',cord:'红缨',metal:'顶饰'}
};
const defaults={
  yuden:{...yudenPalette('black'),fabric:'wool',mode:'chin'},
  chaobu:{...rainSets[0].params,metal:'#d7d7d9'},
  'buryat-tassel':{color:'#224572',trim:'#392c2a',cord:'#d42625',metal:'#dfb360'}
};
const builders={yuden:buildYuden,chaobu:buildChaobu,'buryat-tassel':buildTasselHat};
function ranges(rows){
  return rows.map(([key,label,min,max,value=1,step=.01])=>`<label>${label}<input data-param="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"><output>${value}</output></label>`).join('');
}
function garmentControls(id){
  const dyes=Object.entries(colors[id]).map(([key,label])=>`<label>${label}<input type="color" data-param="${key}" value="${defaults[id][key]}"></label>`).join('');
  let special='';
  if(id==='yuden')special=`<label>面料<select data-param="fabric"><option value="wool">毛呢</option><option value="felt">毡布</option><option value="leather">皮革</option></select></label>
    <label>带尾流苏<input type="checkbox" data-param="tassel"></label>
    <details><summary>帽扇刺绣</summary><label>纹样<select data-motif><option value="">无</option><option value="arrow">箭形绣样</option></select></label>
    <a href="#/experience/papercut">从纹样工坊保存作品后可在此选用</a>
    <label>左右镜像<input type="checkbox" data-param="mirror" checked></label>${ranges(embroidery)}</details>`;
  if(id==='buryat-tassel')special=`<label>帽款<select data-param="style"><option value="dark">深色毛边</option><option value="white">白色卷毛</option></select></label>
    <label>护耳裁形<select data-param="earCut"><option value="arc">连弧式</option><option value="lobe">耳罩式</option></select></label>
    <div data-ear-fields hidden>${ranges([['earOffset','耳罩前后位置（°）',-18,18,0,1],['earDepth','耳罩垂深',.5,1.4,1,.01]])}</div>
    <label>护耳<select data-param="flaps"><option value="up">翻起</option><option value="down">放下</option></select></label>${ranges([['furTurn','毛边翻出距离',0,2,1,.01]])}`;
  if(id==='chaobu')special=`<label>襟扣<select data-param="closure"><option value="cord">横绳银扣</option><option value="leather">皮质搭扣</option></select></label>`;
  return `<fieldset data-piece="${id}"><legend>${titles[id]}</legend><div class="bur-dyes">${dyes}</div>${special}
    <details><summary>尺寸与形态</summary>${ranges(shapes[id])}</details></fieldset>`;
}
function page(id,params){
  const look=id==='chaobu'&&params?.get('look')==='buryat';
  const heading=look?'布里亚特雨具 · 朝布与尤登帽':titles[id];
  const winter=id==='buryat-tassel',robe=id==='chaobu';
  const parent=robe?['服装版型','#/asset/node-garment-patterns']:['帽子','#/asset/node-hats'];
  const modes=yudenModes.map(([key,label])=>`<button type="button" data-mode="${key}" aria-pressed="${key===(robe?rainLook.yudenMode:'chin')}">${label}</button>`).join('');
  const sets=rainSets.map(set=>`<option value="${set.id}">${set.label} · ${set.source}</option>`).join('');
  const rain=`<label>帽袍配色<select data-rain>${sets}</select></label>
    <label>帽子款式<select data-style><option value="match">同色毛呢</option><option value="red">红帽金边</option><option value="leather">赭红皮革</option></select></label>
    <div class="bur-modes modern-acc-actions" role="group" aria-label="尤登帽戴法">${modes}</div>
    <label>搭配${robe?'尤登帽':'朝布雨袍'}<input type="checkbox" data-pair checked></label>
    ${robe?'<label>双麻花辫<select data-braid-drop><option value="front">身前</option><option value="back">身后</option><option value="off">不搭配</option></select></label>':''}`;
  const notes=winter?`<p>深色毛边款的红缨束在顶珠下。白色卷毛款的深红长缨从帽顶垂向蓝色帽身。侧照中，翻起的毛里在鬓角收窄，向耳后展开。放下后，布面朝外，毛里沿额头和两颊露出，在下颌处收窄。</p><p><a href="#/asset/WW-BUR-004">冬帽翻起、放下参考照片</a>（用户供图）。</p>
    <a href="${buryatSources.hat}">内蒙古新闻网 · 布里亚特蒙古族服饰</a> · <a href="${buryatSources.silk}">俄罗斯民族志博物馆 · 帽饰资料</a>`:
    `<p>尤登帽由两片弧形裁片合缝。放下帽扇可以挡风，卷起后檐、把帽扇系至额前或脑后便可露耳。朝布是宽松的御雨外衣，图中五道横绳沿对襟排列。尺寸以模特比例为准。</p>
    <p><a href="#/asset/node-${robe?'yuden':'chaobu'}">${robe?'单独查看尤登帽':'单独查看朝布'}</a> · <a href="#/asset/WW-BUR-002">雨袍平铺图</a> · <a href="#/asset/WW-BUR-003">帽扇与里衬细节</a></p>
    <a href="${buryatSources.paper}">耐日《布里亚特蒙古人的帽饰文化——以尤登帽为例》</a> · <a href="${buryatSources.rain}">内蒙古区情网</a>
    <p><a href="${photoLink}" target="_blank" rel="noreferrer">蒙古族摄影师 srgleng《☄️草原尤登帽～》</a> · <a href="#/asset/WW-BUR-001">查看摄影原图</a></p>
    <img width="145" src="/assets/research/buryat/source-qr.png" alt="草原尤登帽原帖二维码">`;
  return `<article class="shell-band-page">${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],parent,heading)}
    <header class="ap-detail-heading"><h1>${heading}</h1>${nodeDownloads("data-buryat-download")}</header><p><a href="#/ethnic/ethnic-02">蒙古族</a> · <a href="#/ethnic/ethnic-buryat">布里亚特蒙古族</a></p>
    <div class="shell-band-editor outfit-editor"><div class="ap-stage" data-bur-stage${winter&&params?.get('cut')==='lobe'?' data-ear-lobe':''}${winter&&params?.get('flaps')==='down'?' data-flaps-down':''}></div>
    <div class="outfit-fields"><div class="modern-acc-actions"><button data-frame>${robe?'帽饰特写':'全身'}</button><button data-spin>转身</button></div>${winter?'':rain}${garmentControls(id)}${winter?'':`<details data-partner${look?' open':''}><summary>配套参数</summary>${garmentControls(robe?'yuden':'chaobu')}</details>`}
    <output role="status" data-bur-status></output></div></div>
    <details data-ai-section="node-${id}:notes"><summary>形制与出处</summary>${notes}</details>
    ${winter?`<template data-source-site><div class="rm-toc-site node-photos"><small>帽饰资料</small>
      <p><a href="${buryatSources.hat}" target="_blank" rel="noreferrer">内蒙古新闻网 · 布里亚特蒙古族服饰</a></p>
      <p><a href="${buryatSources.silk}" target="_blank" rel="noreferrer">俄罗斯民族志博物馆 · 帽饰资料</a></p>
    </div></template>`:''}</article>`;
}

function release(group){
  group?.removeFromParent();
  group?.traverse(part=>{part.geometry?.dispose();part.material?.dispose();});
}
async function mount(root,signal,id){
  const $=selector=>root.querySelector(selector);
  const stage=$('[data-bur-stage]'), status=$('[data-bur-status]');
  const pair=$('[data-pair]'), motif=$('[data-motif]');
  const pieces=[...root.querySelectorAll('[data-piece]')].map(el=>el.dataset.piece);
  const groups={}, base=[], arms=[];
  let avatar,viewer,underbody,texture,braids,mode=id==='chaobu'?rainLook.yudenMode:'chin',full=id==='chaobu',spin=0;
  const height=()=>full?3.05:1.55;
  const target=()=>new T.Vector3(0,full?1.53:2.34,0);
  const field=key=>$(`[data-piece="${key}"]`);
  function parameters(key){
    const params={};
    for(const el of field(key).querySelectorAll('[data-param]')){
      params[el.dataset.param]=el.type==='checkbox'?el.checked:el.type==='range'?el.valueAsNumber:el.value;
    }
    if(key==='yuden')Object.assign(params,{mode,embroidery:!!motif.value,motif:motif.value});
    return params;
  }
  function build(key,preview){
    const params=parameters(key);
    if(key==='chaobu'&&preview)params.model=avatar;
    if(key==='yuden'&&texture)params.motifTexture=texture;
    return builders[key](params);
  }
  function redraw(key){
    if(!avatar)return;
    release(groups[key]);
    groups[key]=build(key,true);
    (key==='chaobu'?avatar:avatar.getObjectByName('Head')).add(groups[key]);
    sync();
  }
  function sync(){
    if(!pair)return;
    $('[data-partner]').hidden=!pair.checked;
    $('.bur-modes').hidden=$('[data-style]').parentElement.hidden=id==='chaobu'&&!pair.checked;
    for(const key of pieces)if(groups[key])groups[key].visible=key===id||pair.checked;
    if(underbody){
      underbody.visible=id==='chaobu'||pair.checked;
      for(const part of base)part.visible=!underbody.visible;
      for(const {bone,rest,sign} of arms)bone.rotation.z=rest+(underbody.visible?sign*.078:0);
    }
    viewer?.invalidate();
  }
  function updateBraids(){
    const drape=$('[data-braid-drop]')?.value;
    if(!avatar||!drape)return;
    if(braids)release(braids.mesh);
    braids=null;
    if(drape!=='off'){
      const params={...frontTwinBraid,drape};
      const geometry=buildBraidAssembly(params);
      const mesh=new T.Mesh(geometry,braidMaterial());
      mesh.name='RainTwinBraid';
      avatar.getObjectByName('Head').add(mesh);
      braids={mesh,motion:createBraidMotion(geometry,params)};
    }
    viewer?.invalidate();
  }
  $('[data-braid-drop]')?.addEventListener('change',updateBraids,{signal});
  function applyColors(key,params){
    for(const [name,value] of Object.entries(params)){
      const el=field(key).querySelector(`[data-param="${name}"]`);
      if(el.type==='checkbox')el.checked=value;
      else el.value=value;
      if(el.type==='range')el.nextElementSibling.value=el.value;
    }
    if(key==='buryat-tassel'){
      field(key).querySelector('[data-param="metal"]').parentElement.hidden=$('[data-param="style"]').value==='white';
    }
    redraw(key);
    viewer?.invalidate();
  }
  function hatStyle(){
    const style=$('[data-style]').value, set=rainSet($('[data-rain]').value);
    const colors=style==='red'?{color:'#bb2044',trim:'#d8a35a',cord:'#d5a45f',lining:'#96283e'}:
      style==='leather'?{color:'#9a412e',trim:'#60251f',cord:'#823322',lining:'#441823'}:
      yudenPalette(set.id);
    applyColors('yuden',{tassel:false,...colors,fabric:style==='leather'?'leather':'wool'});
  }
  pair?.addEventListener('change',sync,{signal});
  $('[data-style]')?.addEventListener('change',hatStyle,{signal});
  $('[data-rain]')?.addEventListener('change',event=>{
    applyColors('chaobu',rainSet(event.target.value).params);
    hatStyle();
  },{signal});
  for(const button of root.querySelectorAll('[data-mode]')){
    button.addEventListener('click',()=>{
      mode=button.dataset.mode;
      for(const other of root.querySelectorAll('[data-mode]'))other.setAttribute('aria-pressed',String(other===button));
      groups.yuden?.userData.setMode(mode);
      viewer?.invalidate();
    },{signal});
  }
  root.addEventListener('input',event=>{
    const el=event.target;
    if(!el.matches('[data-param]'))return;
    if(el.dataset.param==='earCut')$('[data-ear-fields]').hidden=el.value!=='lobe';
    if(el.dataset.param==='style'){
      const {color,cord,trim,metal,cordLength,density}=el.value==='white'?winterHat:defaultHat;
      applyColors(id,{color,cord,trim,metal,cordLength,density});
      return;
    }
    if(el.type==='range')el.nextElementSibling.value=el.value;
    redraw(el.closest('[data-piece]').dataset.piece);
    viewer?.invalidate();
  },{signal});
  if(motif){
    const works=createShelf().list().filter(row=>row.payload?.format==='weave-papercut');
    works.forEach(row=>motif.add(new Option(row.title||row.name||'我的纹样',row.id)));
    motif.addEventListener('change',async()=>{
      const choice=motif.value;
      const work=works.find(row=>row.id===choice);
      status.textContent='';
      let next;
      try{
        if(work){
          const {generateSvgMarkup}=await import('../experience/papercut/thumbnail-renderer.js');
          const img=new Image();
          img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(generateSvgMarkup(work.payload.project,{includeBackground:false}));
          await img.decode();
          if(signal.aborted||choice!==motif.value)return;
          const canvas=document.createElement('canvas');
          canvas.width=canvas.height=512;
          canvas.getContext('2d').drawImage(img,0,0,512,512);
          next=new T.CanvasTexture(canvas);
          next.colorSpace=T.SRGBColorSpace;
        }
      }catch{
        status.textContent='纹样读取失败，请重新选择。';
        motif.value='';
      }
      texture?.dispose();texture=next;
      redraw('yuden');
    },{signal});
  }
  $('[data-frame]').addEventListener('click',event=>{
    full=!full;
    event.target.textContent=full?'帽饰特写':'全身';
    viewer?.setPortraitFrame(height(),target(),undefined,{minWidth:1.18,center:true});
  },{signal});
  $('[data-spin]').addEventListener('click',()=>{if(!spin)spin=1.6;},{signal});
  for(const button of root.querySelectorAll('[data-buryat-download]')){
    button.addEventListener('click',event=>{
      event.preventDefault();
      const format=button.dataset.buryatDownload, params=parameters(id);
      const data=format==='glb'?wearableGLB(build(id,false),id,params):JSON.stringify({id,params},null,2);
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([data],{type:format==='glb'?'model/gltf-binary':'application/json'}));
      a.download=id+'.'+format;a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    },{signal});
  }
  const earView=stage.hasAttribute('data-ear-lobe');
  if(earView){
    $('[data-param="earCut"]').value='lobe';
    $('[data-ear-fields]').hidden=false;
    applyColors(id,{style:'white',...winterHat});
  }
  if(stage.hasAttribute('data-flaps-down'))$('[data-param="flaps"]').value='down';
  const {mountViewer}=await import('../viewer.js');
  if(signal.aborted)return;
  viewer=mountViewer(stage,{root:stage,staticPose:true,allowStatic:true,initialYaw:earView?-75:15,
    portraitHeight:height(),portraitMinWidth:1.18,target:target(),
    prepareModel(model){
      avatar=model;
      if(id==='chaobu')matchBraidHair(model,frontTwinBraid.发色);
      model.traverse(part=>{if(/LowBun\d*|_MeshInstance3D_8/.test(part.name))part.visible=false;});
      if(pair){
        model.traverse(part=>{if(part.isMesh&&part.visible)base.push(part);});
        underbody=attachSmoothUnderbody(model);
        for(const sign of [-1,1]){
          const bone=model.getObjectByName(sign<0?'UpperArmL':'UpperArmR');
          if(bone)arms.push({bone,rest:bone.rotation.z,sign});
        }
        for(let i=base.length-1;i>=0;i--)if(base[i].visible)base.splice(i,1);
      }
      const sun=new T.DirectionalLight(0xffedcf,1.9);
      sun.position.set(1.2,4,2.2);
      model.add(new T.HemisphereLight(0xfff7df,0x847b76,1.75),sun);
      updateBraids();
      pieces.forEach(redraw);
      stage.dataset.ready='true';
    },
    onFrame(dt,yaw,turn,motion){
      const before=spin;
      spin=Math.max(0,spin-dt);
      const delta=Math.PI*(Math.cos(Math.PI*spin/1.6)-Math.cos(Math.PI*before/1.6));
      avatar.rotation.y+=delta;
      let changed=!!delta;
      if(braids?.motion.advance(dt,turn+delta,motion))changed=true;
      for(const group of Object.values(groups)){
        if(group.visible&&group.userData.advance(dt,yaw+avatar.rotation.y,turn+delta,motion))changed=true;
      }
      return changed;
    },
    onError(){status.textContent='模特加载失败，请刷新重试。';}
  });
  signal.addEventListener('abort',()=>{viewer.cleanup();texture?.dispose();},{once:true});
}
export const buryatEditors=Object.keys(titles).map(id=>[id,{page:params=>page(id,params),mount:(root,signal)=>mount(root,signal,id)}]);
