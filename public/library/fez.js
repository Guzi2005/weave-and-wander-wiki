import * as T from '../vendor/three/build/three.module.js';
import {nodeDownloads} from './asset-detail-ui.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {fezLooks,buildFez,fezGLB,fezRecipe} from './fez-model.js';

const range=(name,title,min,max,unit='mm')=>`<label>${title}<input type="range" min="${min}" max="${max}" step="1" data-fez="${name}"><output data-unit="${unit}"></output></label>`;
const color=(name,title)=>`<label>${title}<input type="color" data-fez="${name}"></label>`;

const greekSource=fezRecipe(fezLooks.naoussa).source;
const greekSidebar=`<template data-source-site><div class="rm-toc-site">
  <small>希腊 · 纳乌萨</small>
  <p>纳乌萨希腊妇女协会藏<br><span lang="el">Φέσι παραδοσιακής φορεσιάς Νάουσας</span></p>
  <div class="rm-source-actions"><a class="rm-site-original" href="${greekSource}" target="_blank" rel="noopener noreferrer">查看馆藏原图</a></div>
</div></template>`;
export function fezPage(params=new URLSearchParams(),reference=''){
  const greek=params.get('preset')==='naoussa';
  return `<article class="shell-band-page fez-page" data-look="${greek?'naoussa':'red'}">
    ${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['帽子','#/asset/node-hats'],'菲兹帽')}
    <header class="ap-detail-heading">
      <div><h1>菲兹帽 <small lang="en">Fez</small></h1><span data-fez-place="fes" ${greek?'hidden':''}><a href="#/region/world-792">土耳其</a> · 1850–1899 年</span><span data-fez-place="naoussa" ${greek?'':'hidden'}><a href="#/region/world-300">希腊</a> · 纳乌萨 · 19 世纪末</span></div>
      ${nodeDownloads('data-fez-download')}
    </header>
    <div class="shell-band-editor">
      <div class="ap-stage" data-portrait></div><div class="headwear-frame" aria-hidden="true"></div>
      <fieldset class="fez-fields" aria-label="菲兹帽参数">
        <div class="fez-looks" role="group" aria-label="帽款">
          ${[['red','土耳其'],['naoussa','纳乌萨'],['plain','素毡'],['midnight','墨黑']].map(([id,label])=>`<button type="button" data-fez-look="${id}"><img src="/assets/node-styles/fez-${id}.webp" alt="">${label}</button>`).join('')}
        </div>
        ${color('color','毡色')}
        ${range('height','帽高',90,180)}
        ${range('diameter','底径',174,216)}
        ${range('taper','上部宽比',60,100,'%')}
        ${range('tilt','佩戴倾角',-20,20,'°')}
        <div class="fez-toggle"><strong>流苏</strong><button type="button" role="switch" aria-label="佩戴流苏" aria-controls="fez-silk"></button></div>
        <div id="fez-silk">
          ${color('silk','穗色')}
          ${range('length','垂长',55,230)}
          ${range('width','穗宽',16,52)}
          ${range('angle','垂坠方向',-180,180,'°')}
        </div>
      </fieldset>
    </div>
    <section class="ap-detail-section" data-ai-section="node-fez:notes"><h2>土耳其的毡帽与帽模</h2>
      <p>菲兹帽在土耳其语中叫作 <span lang="tr">fes</span>。帽顶的平面称为 <span lang="tr">tabla</span>，正中留出一截短柄 <span lang="tr">ibik</span>，用来系住黑色或深蓝色的丝穗。<a href="https://islamansiklopedisi.org.tr/fes">Hülya Tezcan 的《Fes》</a>收录了托普卡帕宫博物馆的两顶帽子（13/2149、13/2133）和一件木帽模（24/1818）。</p>
      <p><a href="https://www.peramuzesi.org.tr/images/pdf/dijital-kitaplar/Imparatorluktan-Portreler.pdf#page=38">佩拉博物馆图录中的马哈茂德二世肖像</a>记录了服制改革后的穿戴。到了 1919 年，<a href="https://www.sakipsabancimuzesi.org/sergiler-ve-etkinlikler/sergi/57/804">萨班哲博物馆的杰拉莱丁·阿里夫肖像</a>仍以菲兹帽表现人物的社会身份。<a href="https://www.kulturportali.gov.tr/turkiye/tokat/kulturatlasi/tokat-yoresnde-gylen-erkek-kiyafetler-le-aksesuar-ve-takilari">土耳其文化门户</a>还记载了托卡特当地男子在红毡帽外缠彩色丝巾的戴法。</p>
      <p>土耳其款的帽高 15 厘米、底径 20 厘米，取自<a href="#/asset/WW-FIT-FEZ">伦敦维多利亚与阿尔伯特博物馆藏品 T.111-1971</a>。馆方记录这件实物的黑色人造丝穗用别针固定，可能是后配。模型采用文献所述的短柄系法，收分和穗长按照片估算。</p>
    </section>
    <section class="ap-detail-section" data-ai-section="node-fez:naoussa"><h2>纳乌萨的男式菲兹帽</h2>
      <p><a href="#/region/world-300">希腊</a>北部纳乌萨的男装也配有红毡帽（<span lang="el">φέσι</span>）。<a href="${greekSource}">纳乌萨希腊妇女协会的 19 世纪末藏品</a>帽顶隆起，带穗的线直接缝在顶上，沿一侧垂下。此款按馆藏照片估算比例。</p>
      <p><a href="https://www.searchculture.gr/aggregator/edm/EIM/000042-352140">希腊国家历史博物馆</a>收藏的一套 19 世纪服装中，红帽配黑色丝穗，和白色褶裙、蓝色绣银背心一同穿戴。</p>
    </section>
    <template data-fez-reference>${reference}</template>
    <div data-fez-sources>${greek?greekSidebar:reference}</div>
  </article>`;
}

export async function mountFez(root,signal,onContentChanged){
  const stage=root.querySelector('[data-portrait]'),fields=root.querySelector('.fez-fields');
  const toggle=fields.querySelector('[role=switch]');
  let choice=root.querySelector('.fez-page').dataset.look,p={...fezLooks[choice]},viewer,head,hat,frame;
  function changeLook(id){
    const last=p.style;
    p={...fezLooks[id]};
    if(last!==p.style){
      const greek=p.style==='naoussa';
      for(const place of root.querySelectorAll('[data-fez-place]'))place.hidden=place.dataset.fezPlace!==p.style;
      root.querySelector('[data-fez-sources]').innerHTML=greek?greekSidebar:root.querySelector('[data-fez-reference]').innerHTML;
      if(location.hash.startsWith('#/asset/node-fez')){
        history.replaceState(history.state,'',greek?'#/asset/node-fez?preset=naoussa':'#/asset/node-fez');
      }
      onContentChanged?.();
    }
    edit(id);
  }
  function sync(){
    const length=fields.querySelector('[data-fez=length]');
    length.min=p.style==='naoussa'?Math.ceil(p.height*.43+10):55;
    p.length=Math.max(p.length,Number(length.min));
    toggle.setAttribute('aria-checked',String(p.tassel));
    fields.querySelector('#fez-silk').hidden=!p.tassel;
    for(const button of fields.querySelectorAll('[data-fez-look]')){
      button.setAttribute('aria-pressed',String(button.dataset.fezLook===choice));
    }
    for(const input of fields.querySelectorAll('[data-fez]')){
      const value=p[input.dataset.fez];
      input.value=value;
      if(input.type==='range'){
        const output=input.nextElementSibling;
        output.value=value+output.dataset.unit;
      }
    }
  }
  function release(){
    hat?.removeFromParent();
    hat?.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
  }
  function build(){
    frame=0;
    if(!head||signal.aborted)return;
    release();hat=buildFez(p);head.add(hat);viewer?.invalidate();
  }
  function edit(look=''){
    choice=look;sync();
    if(!frame)frame=requestAnimationFrame(build);
  }
  fields.addEventListener('input',e=>{
    const el=e.target;
    if(!el.dataset.fez)return;
    p[el.dataset.fez]=el.type==='range'?el.valueAsNumber:el.value;
    edit();
  },{signal});
  fields.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button)return;
    if(button===toggle){p.tassel=!p.tassel;edit();return;}
    const id=button.dataset.fezLook;
    if(id)changeLook(id);
  },{signal});
  root.querySelector('.ap-download-options').addEventListener('click',e=>{
    const format=e.target.closest('[data-fez-download]')?.dataset.fezDownload;
    if(!format)return;
    e.preventDefault();
    const glb=format==='glb',data=glb?fezGLB(p):JSON.stringify(fezRecipe(p),null,2);
    const a=document.createElement('a');
    a.download='fez.'+format;
    a.href=URL.createObjectURL(new Blob([data],{type:glb?'model/gltf-binary':'application/json'}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  },{signal});
  sync();
  const {mountViewer}=await import('../viewer.js');
  if(signal.aborted)return;
  viewer=mountViewer(stage,{root:stage,staticPose:true,modelUrl:'/experience/profile-granddaughter.glb',
    portraitArea:root.querySelector('.headwear-frame'),initialYaw:-19,portraitLift:.83,
    portraitHeight:1.47,portraitMinWidth:1.12,target:new T.Vector3(0,2.31,0),
    prepareModel(model){
      model.traverse(o=>{if(/^(headwear|LowBun\d*|_MeshInstance3D_8)$/.test(o.name))o.visible=false;});
      head=model.getObjectByName('Head');build();
    },
    onFrame:(...args)=>hat?.userData.advance?.(...args),
    onError:error=>{stage.textContent='预览加载失败：'+error.message;}
  });
  signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);release();viewer.cleanup();},{once:true});
}
