import {displayTitle,titleTags} from './title-tags.js';
import {colorChip,syncChip} from './color-chip.js';
import {braidMaterial,matchBraidHair} from './avatar-flat.js';
import {frontTwinBraid} from './braid-catalog.js';
import {buildBraidAssembly} from './braid-assembly.js';
import {createBraidMotion} from './braid-motion.js';
import {nodeDownloads,nodeActions,editorButton} from './asset-detail-ui.js';
import {lineIcon} from './line-icons.js?v=download-types';
import * as T from '../vendor/three/build/three.module.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {hatFitControls,mountHatFit} from './hat-fit.js';
import {winterProfileHTML,mountWinterProfile} from './winter-profile.js';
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
  'buryat-tassel':{color:'帽身',trim:'毛皮',cord:'红缨',metal:'顶饰',tieColor:'系绳'}
};
const defaults={
  yuden:{...yudenPalette('black'),fabric:'wool',mode:'chin'},
  chaobu:{...rainSets[0].params,metal:'#d7d7d9'},
  'buryat-tassel':defaultHat
};
const builders={yuden:buildYuden,chaobu:buildChaobu,'buryat-tassel':buildTasselHat};
function ranges(rows){
  return rows.map(([key,label,min,max,value=1,step=.01])=>{
    const unit=key==='buttons'?'':key==='earOffset'||key==='motifRotation'||key==='topSlope'?'°':'×';
    return `<label>${label}<input data-param="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-unit="${unit}"><output>${value}${unit}</output></label>`;
  }).join('');
}
function choice(label,control,options){
  const labels=options.map(([value,text])=>`<option value="${value}">${text}</option>`).join('');
  return `<div class="bur-choice"><span>${label}</span><select aria-label="${label}" ${control}>${labels}</select></div>`;
}

// Keep the form fields as the single source of truth for previews and exports.
function mountChoices(root,signal){
  const updates=[];
  for(const el of root.querySelectorAll('.bur-choice select')){
    const palette=el.hasAttribute('data-rain');
    const row=document.createElement('div');
    row.className=palette?'bur-palettes':'bur-segments';
    row.setAttribute('role','group');
    row.setAttribute('aria-label',el.getAttribute('aria-label'));
    const buttons=Array.from(el.options,option=>{
      const button=document.createElement('button');
      button.type='button';
      if(palette){
        const {label,source,params}=rainSet(option.value);
        button.title=label+' · '+source;
        button.innerHTML=`<svg width="54" height="8" viewBox="0 0 54 8" aria-hidden="true"><path fill="${params.color}" d="M0 0h29v8H0z"/><path fill="${params.trim}" d="M29 0h14v8H29z"/><path fill="${params.cord}" d="M43 0h11v8H43z"/></svg>${label}`;
      }else button.textContent=option.textContent;
      button.addEventListener('click',()=>{
        if(el.value===option.value)return;
        el.value=option.value;
        el.dispatchEvent(new Event('input',{bubbles:true}));
        el.dispatchEvent(new Event('change',{bubbles:true}));
      },{signal});
      row.append(button);
      return button;
    });
    el.tabIndex=-1;
    el.setAttribute('aria-hidden','true');
    el.after(row);
    const update=()=>{
      buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===el.selectedIndex)));
      if(palette)root.querySelector('[data-rain-source]').textContent=rainSet(el.value).source;
    };
    el.addEventListener('input',update,{signal});
    updates.push(update);
    update();
  }
  return ()=>updates.forEach(fn=>fn());
}
function part(label,content,attr=''){
  return `<details data-bur-part ${attr}><summary>${label}</summary>${content}
    <div class="bur-restore"><button type="button" data-bur-restore>还原${label}</button></div></details>`;
}
function garmentControls(id){
  const dyes=Object.entries(colors[id]).map(([key,label])=>colorChip(label,defaults[id][key],'data-param="'+key+'"')).join('');
  let special='';
  const winter=id==='buryat-tassel';
  if(id==='yuden')special=`<label>面料<select data-param="fabric"><option value="wool">毛呢</option><option value="felt">毡布</option><option value="leather">皮革</option></select></label>
    <label>帽扇刺绣<select data-motif><option value="">无</option><option value="arrow">箭形绣样</option></select></label>
    <div data-motif-fields hidden><label>左右镜像<input type="checkbox" data-param="mirror" checked></label>${ranges(embroidery)}</div>`;
  if(winter)special=`${choice('帽款','data-param="style"',[['dark','深色毛边'],['white','白色卷毛']])}
    ${choice('裁形','data-param="earCut"',[['arc','连弧式'],['lobe','耳罩式']])}
    ${choice('护耳','data-param="flaps"',[['up','翻起'],['down','放下']])}
    ${hatFitControls()}
    ${part('护耳与系绳',`<div data-ear-fields hidden>${ranges([['earOffset','耳罩前后',-18,18,0,1],['earDepth','耳罩垂深',.5,1.4,1,.01]])}</div>
    ${ranges([shapes[id][2],['furTurn','毛边翻出',0,2,1,.01]])}
    <div data-chin-fields hidden>${ranges([['tieLength','绳尾长度',.6,1.6,1,.01]])}</div>`,'open')}`;
  if(id==='chaobu')special=choice('襟扣','data-param="closure"',[['cord','横绳银扣'],['leather','皮质搭扣']]);
  const geometry=winter?
    part('帽胎与截面',winterProfileHTML()+ranges(shapes[id].slice(0,2))+
      `<div data-cut-fields hidden>${ranges([['topSlope','截面坡度',8,32,18,1],['topWidth','截顶宽度',.7,1.5,1,.01]])}</div>`,'data-bur-crown')+
    part('红缨',ranges(shapes[id].slice(3)),'data-bur-silk'):
    id==='yuden'?
      part('帽胎与帽扇',ranges(shapes[id].slice(0,6)))+
      part('帽带与流苏',ranges(shapes[id].slice(6))+'<label>带尾流苏<input type="checkbox" data-param="tassel"></label>'):
      part('袍身与袖口',ranges(shapes[id].slice(0,7)))+part('襟扣排布',ranges(shapes[id].slice(7)));
  return `<fieldset data-piece="${id}"><legend>${winter?'帽款与护耳':id==='yuden'?'尤登帽':'朝布雨袍'}</legend>
    ${special}${geometry}<div class="bur-section">配色</div><div class="bur-dyes node-color-list">${dyes}</div></fieldset>`;
}
function page(id,params){
  const look=id==='chaobu'&&params?.get('look')==='buryat';
  const {title:heading,path}=displayTitle(look?'布里亚特雨具 · 朝布与尤登帽':titles[id]);
  const winter=id==='buryat-tassel',robe=id==='chaobu';
  const parent=robe?['服装版型','#/asset/node-garment-patterns']:['帽子','#/asset/node-hats'];
  const modes=yudenModes.map(([key,label])=>`<button type="button" data-mode="${key}" aria-pressed="${key===(robe?rainLook.yudenMode:'chin')}">${label}</button>`).join('');
  const rain=`<div class="bur-section">帽袍配色 <small data-rain-source></small></div>
    ${choice('配色','data-rain',rainSets.map(set=>[set.id,set.label]))}
    <label>搭配${robe?'尤登帽':'朝布雨袍'}<input type="checkbox" data-pair checked></label>
    <label>帽子款式<select data-style><option value="match">同色毛呢</option><option value="red">红帽金边</option><option value="leather">赭红皮革</option></select></label>
    <div class="bur-modes"><div class="bur-section">尤登帽戴法</div><div class="bur-segments" role="group" aria-label="尤登帽戴法">${modes}</div></div>
    ${robe?'<label>双麻花辫<select data-braid-drop><option value="front">身前</option><option value="back">身后</option><option value="off">不搭配</option></select></label>':''}`;
  const notes=winter?`<p>深色毛边款的红缨束在顶珠下。白色卷毛款的帽顶前高后低。深红色长缨从顶面边缘披下，沿蓝色布面垂入翻起的护耳与帽身之间。侧照中，翻起的毛里在鬓角收窄，向耳后展开。放下后，布面朝外，毛里沿额头和两颊露出，两侧护耳各自收在颊下，用系绳在下巴下打结。</p><p><a href="#/asset/WW-BUR-004">冬帽翻起、放下参考照片</a>（用户供图）。</p>
    <a href="${buryatSources.hat}">内蒙古新闻网 · 布里亚特蒙古族服饰</a> · <a href="${buryatSources.silk}">俄罗斯民族志博物馆 · 帽饰资料</a>`:
    `<p>尤登帽由两片弧形裁片合缝。放下帽扇可以挡风，卷起后檐、把帽扇系至额前或脑后便可露耳。朝布是宽松的御雨外衣，图中五道横绳沿对襟排列。尺寸以模特比例为准。</p>
    <p><a href="#/asset/node-${robe?'yuden':'chaobu'}">${robe?'单独查看尤登帽':'单独查看朝布'}</a> · <a href="#/asset/WW-BUR-002">雨袍平铺图</a> · <a href="#/asset/WW-BUR-003">帽扇与里衬细节</a></p>
    <a href="${buryatSources.paper}">耐日《布里亚特蒙古人的帽饰文化——以尤登帽为例》</a> · <a href="${buryatSources.rain}">内蒙古区情网</a>
    <p><a href="${photoLink}" target="_blank" rel="noreferrer">蒙古族摄影师 srgleng《☄️草原尤登帽～》</a> · <a href="#/asset/WW-BUR-001">查看摄影原图</a></p>
    <img width="145" src="/assets/research/buryat/source-qr.png" alt="草原尤登帽原帖二维码">`;
  return `<article class="shell-band-page">${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],parent,heading)}
    <header class="ap-detail-heading"><h1>${heading}</h1>${nodeActions(winter?'':editorButton('cut'),nodeDownloads('data-buryat-download'))}</header><div class="mp-asset-links">${titleTags(path)}<a class="ap-bookmark-tag ap-community-tag" data-primary-tag href="#/ethnic/ethnic-02">蒙古族</a><a class="ap-bookmark-tag ap-community-tag" data-primary-tag href="#/ethnic/ethnic-buryat">布里亚特蒙古族</a></div>
    <div class="shell-band-editor outfit-editor"><div class="ap-stage" data-bur-stage${winter&&params?.get('cut')==='lobe'?' data-ear-lobe':''}${winter&&params?.get('flaps')==='down'?' data-flaps-down':''}></div>
    <div class="outfit-fields"><div class="modern-acc-actions"><button data-frame>${lineIcon('crosshair')}<span>${robe?'帽饰特写':'全身'}</span></button><button data-spin>${lineIcon('rotate')}转身</button><button data-bur-reset title="还原所有参数和视角">还原</button></div>
    ${winter?'':rain+hatFitControls()}${garmentControls(id)}${winter?'':`<details data-partner${look?' open':''}><summary>调整配套${robe?'尤登帽':'朝布雨袍'}</summary>${garmentControls(robe?'yuden':'chaobu')}</details>`}
    <output role="status" data-bur-status></output></div></div>
    ${robe?`<dl class="ich-facts">
      <dt>别称</dt><dd>朝巴</dd>
      <dt>蒙古文</dt><dd class="bur-scripts"><span lang="mn-Mong" style="writing-mode:vertical-lr;font-family:'Mongolian Baiti','Noto Sans Mongolian',sans-serif;font-size:1.4em;vertical-align:middle">ᠴᠤᠪᠠ</span><span lang="mn-Cyrl">цув</span></dd>
      <dt>布里亚特语</dt><dd><span lang="bua">суба</span></dd>
    </dl>`:''}
    <details data-ai-section="node-${id}:notes"><summary>形制与出处</summary>${notes}
      ${robe?'<p>蒙古文写法参见蒙古语词典的<a href="https://mongoltoli.mn/dictionary/detail/15443">传统蒙古文词条</a>和<a href="https://mongoltoli.mn/print.php?opt=1&amp;ug_id=124929">西里尔蒙古文词条</a>。布里亚特语写法见<a href="#/asset/WW-BIB-SU-BNK-1987">《布里亚特民族服装》</a>注 51。</p>':''}
    </details>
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
  const earView=stage.hasAttribute('data-ear-lobe');
  const initialYaw=earView?-75:15;
  const groups={}, base=[], arms=[];
  let avatar,viewer,underbody,texture,braids,mode=id==='chaobu'?rainLook.yudenMode:'chin',full=id==='chaobu',spin=0;
  const height=()=>full?3.05:1.55;
  const target=()=>new T.Vector3(0,full?1.53:2.34,0);
  const field=key=>$(`[data-piece="${key}"]`);
  const fitKey=id==='buryat-tassel'?id:'yuden';
  const fit=mountHatFit(root,signal,params=>{
    const hat=groups[fitKey];
    hat?.userData.applyHatFit(params);
    viewer?.invalidate();
  },{},()=>viewer);
  const updateProfile=id==='buryat-tassel'?mountWinterProfile(root,signal,()=>parameters(id),(key,value)=>{
    const el=field(id).querySelector('[data-param="'+key+'"]');
    el.value=value;
    el.dispatchEvent(new Event('input',{bubbles:true}));
  }):null;
  function parameters(key){
    const params={};
    for(const el of field(key).querySelectorAll('[data-param]')){
      if(el.type==='color')syncChip(el);
      params[el.dataset.param]=el.type==='checkbox'?el.checked:el.type==='range'?el.valueAsNumber:el.value;
    }
    if(key===fitKey)Object.assign(params,fit.read());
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
  function toggleWinter(){
    updateProfile();
    const white=$('[data-param="style"]').value==='white';
    const up=$('[data-param="flaps"]').value==='up';
    $('[data-ear-fields]').hidden=$('[data-param="earCut"]').value!=='lobe';
    $('[data-param="metal"]').parentElement.hidden=white;
    $('[data-cut-fields]').hidden=!white;
    $('[data-chin-fields]').hidden=up;
    $('[data-param="tieColor"]').parentElement.hidden=up;
  }
  function sync(){
    if(!pair){
      toggleWinter();
      viewer?.invalidate();
      return;
    }
    $('[data-partner]').hidden=!pair.checked;
    $('[data-hat-fit]').hidden=id==='chaobu'&&!pair.checked;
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
      if(el.type==='range')el.nextElementSibling.value=el.value+el.dataset.unit;
    }
    if(key==='buryat-tassel'&&groups[key]&&Object.keys(params).every(v=>['density','stiffness','cordLength','cord'].includes(v)))groups[key].userData.setSilk(params);
    else redraw(key);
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
    if(el.dataset.param==='flaps'&&groups[id]){
      toggleWinter();
      groups[id].userData.setFlaps(el.value,{immediate:matchMedia('(prefers-reduced-motion: reduce)').matches});
      viewer?.invalidate();
      return;
    }
    if(el.dataset.param==='earCut')$('[data-ear-fields]').hidden=el.value!=='lobe';
    if(el.dataset.param==='style'){
      const {color,cord,trim,metal,tieColor,cordLength,density}=el.value==='white'?winterHat:defaultHat;
      applyColors(id,{color,cord,trim,metal,tieColor,cordLength,density});
      return;
    }
    if(el.type==='range')el.nextElementSibling.value=el.value+el.dataset.unit;
    if(id==='buryat-tassel'&&groups[id]&&(el.closest('[data-bur-silk]')||el.dataset.param==='cord')){
      groups[id].userData.setSilk(parameters(id));
    }else redraw(el.closest('[data-piece]').dataset.piece);
    viewer?.invalidate();
  },{signal});
  if(motif){
    const works=createShelf().list().filter(row=>row.payload?.format==='weave-papercut');
    works.forEach(row=>motif.add(new Option(row.title||row.name||'我的纹样',row.id)));
    motif.addEventListener('change',async()=>{
      const choice=motif.value;
      $('[data-motif-fields]').hidden=!choice;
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
        $('[data-motif-fields]').hidden=true;
      }
      texture?.dispose();texture=next;
      redraw('yuden');
    },{signal});
  }
  function frame(showFull,yaw){
    full=showFull;
    $('[data-frame] span').textContent=full?'帽饰特写':'全身';
    viewer?.setPortraitFrame(height(),target(),yaw,{minWidth:1.18,center:true});
    viewer?.invalidate();
  }
  $('[data-frame]').addEventListener('click',()=>frame(!full),{signal});
  $('[data-spin]').addEventListener('click',()=>{if(!spin)spin=1.6;viewer?.invalidate();},{signal});
  for(const button of root.querySelectorAll('[data-buryat-download]')){
    button.addEventListener('click',event=>{
      event.preventDefault();
      const format=button.dataset.buryatDownload, params=parameters(id);
      const outfit=pair?.checked?{
        parts:Object.fromEntries(pieces.map(key=>[key,parameters(key)])),
        braid:$('[data-braid-drop]')?.value
      }:{};
      const data=format==='glb'?wearableGLB(build(id,false),id,params):JSON.stringify({id,params,...outfit},null,2);
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([data],{type:format==='glb'?'model/gltf-binary':'application/json'}));
      a.download=id+'.'+format;a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    },{signal});
  }
  if(earView){
    $('[data-param="earCut"]').value='lobe';
    $('[data-ear-fields]').hidden=false;
    applyColors(id,{style:'white',...winterHat});
  }
  if(stage.hasAttribute('data-flaps-down'))$('[data-param="flaps"]').value='down';
  const syncChoices=mountChoices(root,signal);
  if(!pair)toggleWinter();
  const initial=Array.from($('.outfit-fields').querySelectorAll('input,select'),el=>[el,el.value,el.checked]);
  const initialMode=mode;
  for(const button of root.querySelectorAll('[data-bur-restore]')){
    const part=button.closest('[data-bur-part]');
    button.addEventListener('click',()=>{
      const key=part.closest('[data-piece]').dataset.piece;
      const standard=key==='buryat-tassel'&&parameters(key).style==='white'?{...defaultHat,...winterHat}:defaults[key];
      const patch={};
      for(const el of part.querySelectorAll('[data-param]')){
        const name=el.dataset.param;
        patch[name]=standard[name]??(el.type==='checkbox'?el.defaultChecked:el.defaultValue);
      }
      applyColors(key,patch);
    },{signal});
  }
  $('[data-bur-reset]').addEventListener('click',()=>{
    for(const [el,value,checked] of initial){
      if(el.type==='checkbox')el.checked=checked;
      else el.value=value;
      if(el.type==='range')el.nextElementSibling.value=el.value+el.dataset.unit;
    }
    fit.set();
    mode=initialMode;
    for(const button of root.querySelectorAll('[data-mode]'))button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
    texture?.dispose();texture=null;
    if(motif)$('[data-motif-fields]').hidden=true;
    spin=0;
    if(avatar)avatar.rotation.y=0;
    syncChoices();
    updateBraids();
    pieces.forEach(redraw);
    frame(id==='chaobu',initialYaw);
    status.textContent='';
  },{signal});
  const {mountViewer}=await import('../viewer.js');
  if(signal.aborted)return;
  viewer=mountViewer(stage,{root:stage,staticPose:true,allowStatic:true,initialYaw,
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
