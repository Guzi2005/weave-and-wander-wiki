import {frostPanel,frostMode,frostInput,syncFrost} from './frost-panel.js';
import {seedPanel,seedInput,syncSeed} from './seed-panel.js';
import {axisInput,bindAxes,parameterAxis} from './parameter-axis.js';
import {currentColourway} from './colourways.js';
import {craftPanel,craftInput,craftChoice,diePanel,syncPalette} from './craft-panel.js';
import {hasDie} from './czech.js';
import {isCut,roundness} from './cuts.js';
import {mountTurntable} from './turntable.js';
import {mountGraph,graphMarkup} from './graph-editor.js';
import {SHAPES,MATERIALS,parseBead,MIN_SIZE,MAX_SIZE} from './recipe.js';
import {isRocaille} from './rocailles.js';
import {drawMaterial} from './render.js';
import {STUDIO_PRESETS,newSeed,canVary,setRandomForm} from './materials.js';
import {materialRack,materialSettings} from './material-panel.js';
import {materialStyles} from './material-styles.js';
import {catalogue,baseForm,applyShape,asRecipe,loadLibrary,saveItem,escapeText as esc} from './library.js';
import {beadWidth} from './mesh.js';
import {beadIcon,stamp} from './controls.js';
import {icon as appIcon} from '../app-icons.js';

const groups={studio:'样本',classic:'经典',samples:'珠盘',mine:'我的预设'};
const lights={studio:'柔光',strong:'强光',flat:'图纸'};
const options=(kind,choices,current)=>Object.entries(choices).map(([key,label])=>
  `<button data-${kind}="${key}" aria-pressed="${key===current}">${esc(label)}</button>`).join('');
const button=(cmd,label,title=label)=>`<button data-cmd="${cmd}" title="${title}" aria-label="${title}">${label}</button>`;
function watchVersion(header,signal){
  const version=document.querySelector('meta[name="ww-bead-version"]')?.content;
  if(!version)return;
  let nextCheck=0;
  async function check(){
    if(document.hidden||Date.now()<nextCheck)return;
    nextCheck=Date.now()+60000;
    try{
      const response=await fetch('/bead-version.json',{cache:'no-store',signal});
      const latest=response.ok&&(await response.json()).version;
      if(signal.aborted||!latest||latest===version||!/^[a-f0-9]{24}$/.test(latest))return;
      nextCheck=Infinity;
      const link=document.createElement('a');
      link.className='ml-upgrade';link.href=location.href;link.target='_blank';link.rel='noopener';
      link.textContent='打开新版';link.title='在新标签页打开，保留当前编辑';
      header.append(link);
    }catch{/* The editor also works without a network connection. */}
  }
  window.addEventListener('focus',check,{signal});
  document.addEventListener('visibilitychange',check,{signal});
  const timer=setInterval(check,120000);
  signal.addEventListener('abort',()=>clearInterval(timer),{once:true});
  check();
}
function number(path,label,value,min=0,max=100,step=1,unit='%'){
  return `<label class="ml-value"><span>${label}</span><input type="number" data-value="${path}" aria-label="${label}" value="${Number(value.toFixed(2))}" min="${min}" max="${max}" step="${step}"><small>${unit}</small></label>`;
}
function template(){
  return `<div class="ml">
    <main class="ml-table">
      <header><a href="#/experience/material-lab?preset=button">纽扣</a><div><small data-spec></small></div><div class="ml-modes">${options('light',lights,'studio')}</div><button data-drawer aria-expanded="true" aria-label="打开或收起侧栏" title="打开或收起侧栏"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="4"/><path d="M15 4v16"/></svg></button></header>
      <div class="ml-stage"><canvas aria-label="珠子实时预览，拖动旋转，滚轮或双指缩放，双击复位"></canvas>
        <div class="ml-views" role="group" aria-label="三维视角">
          <button data-view="front">正面</button><button data-view="side">侧面</button><button data-view="top">俯视</button>
          <button data-view="pan" aria-pressed="false" title="拖动平移，再次点击恢复旋转">平移</button>
        </div>
        <button class="ml-graph-open" aria-controls="material-graph" aria-expanded="false">材质节点</button>
        <div class="ml-zoom"><button data-zoom="out" aria-label="缩小" disabled>−</button><button data-zoom="reset" title="复位视角和缩放" aria-label="复位视角和缩放">1×</button><button data-zoom="in" aria-label="放大">＋</button></div><div class="ml-ground">${options('ground',{'#e7e6dc':'浅','#383634':'深'},'#e7e6dc')}</div>
      </div>
      ${graphMarkup()}
    </main>
    <aside class="ml-editor">
      <nav data-tabs></nav><div class="ml-scroll"></div>
      <section class="ml-browser"><nav>${options('group',groups,'studio')}</nav><div class="ml-swatches"></div></section>
      <footer><div class="ml-save"></div></footer>
    </aside></div>`;
}

export function mountMaterialLab({root,frame,preset,shelf,drawing,signal,notice}){
  if(preset==='button'||drawing&&shelf.list().find(s=>s.id===drawing)?.payload?.schema==='ww-button')
    return import('./button.js').then(m=>{if(!signal.aborted)return m.mountButton({root,frame,shelf,drawing,signal,notice})});
  frame(template());
  root.querySelector('.xp-hud-shelf')?.insertAdjacentHTML('beforebegin',
    `<a class="ml-strand-link" href="#/experience/beads" title="珠串编辑器" aria-label="珠串编辑器">${appIcon('beads')}</a>`);
  const ui=root.querySelector('.ml'),get=s=>ui.querySelector(s);
  const canvas=get('canvas'),panel=get('.ml-scroll');
  watchVersion(get('.ml-table>header'),signal);
  let savedId,touched=false,library,items=catalogue(),group='studio',tab='samples';
  let source=STUDIO_PRESETS[0],bead=structuredClone(source.bead),name=source.name;
  let light='studio',raf,timer,busy=false;
  const camera=mountTurntable(get('.ml-stage'),signal,render);
  const rack=materialRack();
  const directStyle=!drawing&&preset&&Object.values(materialStyles).flat().find(s=>s.id===preset&&!s.kind);
  let shapeId='base-round',shapeName=SHAPES.round;
  if(drawing){
    try{
      const row=shelf.list().find(r=>r.id===drawing&&r.payload?.schema==='ww-bead-material');
      if(!row)throw Error('抽屉里找不到该材质。');
      bead=asRecipe(parseBead(row.payload.bead));source=null;name=row.name;touched=true;savedId=row.id;
    }catch(e){notice(e.message,true);}
  }else if(directStyle){
    source=directStyle;name=source.name;bead=structuredClone(asRecipe(source.bead));
  }else if(preset){
    try{
      const key='bead-lab-'+preset,raw=sessionStorage.getItem(key);
      if(raw){bead=asRecipe(parseBead(JSON.parse(raw)));source=null;name='自调'+MATERIALS[bead.material];sessionStorage.removeItem(key);}
    }catch{notice('无法读取编辑器样珠，已打开默认样本。',true);}
  }
  const sampleTab=()=>bead.frosted?'frost':bead.czech||isRocaille(bead.shape)?'czech':bead.shape==='seed'?'shape':'samples';
  tab=directStyle?'nodes':sampleTab();
  const graph=mountGraph(get('.ng'),signal,(preview=true)=>{
    touched=true;notice('');
    const base=get('[data-cz-field=color]');
    if(base)base.value=bead.color;
    if(tab==='czech')syncPalette(panel,bead);
    if(tab==='frost')syncFrost(panel,bead);
    if(tab==='nodes'&&preview)get('.ml-settings').innerHTML=materialSettings(bead);
    if(preview)render(true);
  });
  const narrow=matchMedia('(max-width: 780px)');
  function drawer(open){
    ui.classList.toggle('ml-closed',!open);
    get('[data-drawer]').setAttribute('aria-expanded',String(open));
    get('.ml-editor').hidden=!open;
  }
  drawer(!narrow.matches||!!directStyle);
  narrow.addEventListener('change',()=>drawer(!narrow.matches),{signal});
  let viewingRocaille=false;
  function syncShape(){
    if(viewingRocaille!==isRocaille(bead.shape)){
      viewingRocaille=!viewingRocaille;
      camera.yaw=viewingRocaille?1.16:0;
      camera.pitch=viewingRocaille?.22:.13;
    }
    shapeId=bead.form?.id??'base-'+(bead.shape==='facet'?'round':bead.shape);
    shapeName=items.shapes.find(r=>r.id===shapeId)?.name??SHAPES[bead.shape];
    if(['baroque','seed'].includes(bead.shape))bead.seed??=newSeed();
  }
  // Keep just the most recent pending pose during a drag.
  let worker,pending,active;
  // Derive the footprint from the rendered silhouette, including asymmetric cuts.
  function updateShadow(pixels,w,h,args){
    const stage=canvas.parentElement;
    let left=w,right=0,bottom=-1;
    for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3){
      if(!pixels[(y*w+x)*4+3])continue;
      left=Math.min(left,x);right=Math.max(right,x);bottom=y;
    }
    stage.style.setProperty('--foot-x',((left+right)/2+(right-left)*.045)/w*100+'%');
    stage.style.setProperty('--foot-y',bottom/h*100+'%');
    stage.style.setProperty('--foot-w',Math.max(0,right-left)/w*100+'%');
    stage.style.setProperty('--foot-opacity',bottom<0||bottom>=h-3||args[3]==='flat' ? 0 : args[3]==='strong' ? .72 : .48);
  }
  function paint(args){
    if(!worker){
      drawMaterial(canvas,...args);
      updateShadow(canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height,args);
      return;
    }
    if(active){pending=args;return;}
    active=args;
    worker.postMessage(args);
  }
  try{
    worker=new Worker(new URL('./lab-worker.js',import.meta.url),{type:'module'});
    worker.onmessage=({data:{pixels,width,height}})=>{
      canvas.width=width;canvas.height=height;
      canvas.getContext('2d').putImageData(new ImageData(pixels,width,height),0,0);
      updateShadow(pixels,width,height,active);
      active=null;
      if(pending){const next=pending;pending=null;paint(next);}
    };
    worker.onerror=()=>{
      worker.terminate();worker=null;
      const last=pending||active;
      active=pending=null;
      if(last)paint(last);
    };
    signal.addEventListener('abort',()=>worker?.terminate(),{once:true});
  }catch{worker=null;}
  function render(quick=false){
    cancelAnimationFrame(raf);clearTimeout(timer);
    get('[data-spec]').textContent=[MATERIALS[bead.material],SHAPES[bead.shape],bead.size+' mm'].join('  ·  ');
    raf=requestAnimationFrame(()=>{
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      const span=Math.max(29,beadWidth(bead)*26,27*(bead.form?.depth??1));
      const density=Math.min(Math.max(1.25,devicePixelRatio)*(quick?1:1.45),Math.sqrt((quick?420000:1500000)/(w*h)));
      const width=Math.round(w*density),height=Math.round(h*density);
      paint([bead,0,camera.pitch,light,Math.min(width,height),span/camera.zoom,
        {...camera,width,height}]);
    });
    if(quick)timer=setTimeout(()=>render(),150);
  }
  function samples(){
    return group==='studio'?items.presets.filter(r=>!r.id.startsWith('classic-')):
      group==='classic'?items.presets.filter(r=>r.id.startsWith('classic-')):items[group];
  }
  function browser(){
    get('.ml-browser nav').innerHTML=options('group',groups,group);
    get('.ml-swatches').innerHTML=samples().map((row,i)=>
      `<button data-sample="${i}" aria-pressed="${source?.id===row.id}" title="${esc(row.name)}">${stamp(asRecipe(row.bead),'ml-'+i,1.21)}<span>${esc(row.name)}</span></button>`).join('')||
      `<p>${group==='mine'&&!library?.mine?'登录后可在这里查看自己的预设。':'这里还没有样珠。'}</p>`;
  }
  function variationControls(){
    if(canVary(bead)){
      const random=!!bead.randomForm;
      return `<div class="ml-inline ml-form-mode" role="group" aria-label="珠型变化">
        <button data-cmd="standard" aria-pressed="${!random}">标准型</button>
        <button data-cmd="random" aria-pressed="${random}">随机珠型</button></div>`+
        (random?`<div class="ml-inline">${button('reroll','换一颗')}${button('lock',bead.locked?'解除锁定':'锁定珠形')}</div>
        ${parameterAxis({field:'data-value="variation"',label:'异形度',min:0,max:100,value:Math.round((bead.variation??.52)*100)})}`:'');
    }
    if(!['baroque','seed'].includes(bead.shape))return '';
    return `<div class="ml-inline">${button('reroll','随机珠形')}${button('lock',bead.locked?'解除锁定':'锁定珠形')}</div>`;
  }
  const frostSamples=()=>items.presets.filter(s=>s.id.startsWith('frost-'));
  function frostTab(){
    return `<div class="cz-samples">${frostSamples().map((s,i)=>
      `<button data-frost-sample="${i}" title="${esc(s.name)}" aria-label="${esc(s.name)}" aria-pressed="${source?.id===s.id}">
      ${stamp(s.bead,'frost-'+i,1.27)}<span>${esc(s.name.replace(/珠中珠|磨砂珠/g,''))}</span></button>`).join('')}</div>${frostPanel(bead)}`;
  }
  const glassSamples=()=>items.presets.filter(s=>s.id.startsWith('czech-')||s.id.startsWith('preciosa-'));
  function czechTab(){
    return `<div class="cz-samples">${glassSamples().map((s,i)=>
      `<button data-cz-sample="${i}" title="${esc(s.name)}" aria-label="${esc(s.name)}" aria-pressed="${source?.id===s.id}">
      ${stamp(s.bead,'cz-'+i,1.28)}<span>${esc(isRocaille(s.bead.shape)?SHAPES[s.bead.shape]:s.name.replace(/^(捷克琉璃|蜜糖|松石|晨光|薄荷金|蓝釉|冰蓝)/,''))}</span></button>`).join('')}</div>${craftPanel(bead)}`;
  }
  function shapes(){
    const form=bead.form??baseForm(shapeId);
    const grid=items.shapes.map((s,i)=>
      (isRocaille(s.shape)&&!isRocaille(items.shapes[i-1]?.shape)?'<small>PRECIOSA Rocailles</small>':'')+
      (hasDie(s.shape)&&!hasDie(items.shapes[i-1]?.shape)?'<small>捷克压制珠</small>':'')+
      (isCut(s.shape)&&!isCut(items.shapes[i-1]?.shape)?'<small>宝石切型</small>':'')+
      `<button data-shape="${i}" aria-pressed="${s.id===shapeId}">${stamp(applyShape({material:'ceramic',color:'#988c82'},s),'ms-'+i)}<span>${esc(s.name)}</span></button>`).join('');
    return `<div class="ml-pair">${number('size','珠径',bead.size,MIN_SIZE,MAX_SIZE,.1,'mm')}${number('angle','自转',bead.angle??0,0,360,1,'°')}
      ${number('form.length','长度',form.length*100,50,165)}${number('form.depth','厚度',form.depth*100,35,150)}
      ${number('form.taper','收尖',form.taper*100,-45,45)}
      ${['baroque','cowrie','seed'].includes(bead.shape)?'':number('roundness','圆润度',roundness(bead)*100)}
      ${['baroque','seed'].includes(bead.shape)?number('variation','异形度',(bead.variation??(bead.shape==='seed'?.12:.68))*100):''}</div>
      ${bead.shape==='seed'?seedPanel(bead):''}
      ${diePanel(bead)}
      <div class="ml-shapes">${grid}</div>`;
  }
  function drawPanel(){
    const top=panel.scrollTop,admin=library?.canPublish;
    get('[data-tabs]').innerHTML=options('tab',{samples:'预设',shape:'珠型',nodes:'材质',frost:'磨砂',czech:'捷克珠'},tab);
    get('.ml-browser').hidden=tab!=='samples';
    get('.ml-editor').classList.toggle('ml-forms',tab!=='samples');
    const shape=tab==='shape',own=items.mine.some(r=>r.id===source?.id);
    panel.innerHTML=`<input class="ml-title" data-title aria-label="预设名称" maxlength="32" value="${esc(name)}">`+variationControls()+(tab==='samples'?'':tab==='nodes'?rack.panel(bead):tab==='frost'?frostTab():tab==='czech'?czechTab():shapes());
    if(tab==='frost')syncFrost(panel,bead);
    if(tab==='shape'&&bead.shape==='seed')syncSeed(panel,bead);
    panel.scrollTop=top;
    const selected=shape?items.shapes.find(r=>r.id===shapeId):source;
    const canEdit=selected&&(shape||!own);
    get('.ml-save').innerHTML=button('drawer','存入抽屉')+(library?.mine?
      (own?button('update','更新我的预设')+button('remove','删除'):'')+button('save',own?'另存':'＋ 加入我的预设'):
      `<a href="/account.html" target="_blank" rel="noopener" title="登录后可保存到个人珠库" aria-label="登录后可保存到个人珠库">${beadIcon('account')}</a>`)+
      (admin?`<div class="ml-admin">
        ${shape?`<label class="ml-shape-name">珠型名称<input data-shape-title maxlength="32" value="${esc(shapeName)}"></label>`:''}
        ${button('publish',shape?'发布珠型':'新增全站预设')}
        ${canEdit?button('replace','更新',shape?'更新珠型':'更新全站预设')+button('delete','下架',shape?'下架珠型':'下架全站预设'):''}
      </div>`:'');
    if(bead.locked&&get('[data-cmd=reroll]'))get('[data-cmd=reroll]').disabled=true;
  }
  function draw(){render();drawPanel();browser();}
  async function save(cmd){
    if(busy||!library)return;
    const site=['publish','replace','delete'].includes(cmd),scope=site?'site':'mine';
    if(site&&!library.canPublish)return;
    const shape=site&&tab==='shape',remove=['delete','remove'].includes(cmd);
    const create=['publish','save'].includes(cmd);
    const old=shape?items.shapes.find(r=>r.id===shapeId):source;
    const id=create?crypto.randomUUID():old?.id;
    const title=(shape?shapeName:name).trim();
    if(!title&&!remove)return notice('请先填入名称。',true);
    if(!id||!library[scope])return;
    const item=shape?{kind:'shape',name:title,shape:bead.shape,form:bead.form??baseForm(id)}:
      {kind:'preset',name:title,bead:parseBead(bead)};
    const what=shape?'珠型':'预设';
    if((site||remove)&&!confirm((remove?'移除':create?'发布':'更新')+(site?'全站':'我的')+what+'「'+(create?title:old.name)+'」？'+(site?'此更改会影响所有用户。':'')))return;
    busy=true;
    try{
      await saveItem(library,scope,id,remove?null:item,signal);
      if(signal.aborted)return;
      items=catalogue(library);
      if(shape){
        if(remove){delete bead.form;syncShape();}
        else{bead.form={...item.form,id};shapeId=id;shapeName=title;}
      }else{
        source=remove?null:library[scope].items.find(r=>r.id===id);
        group=!site?'mine':id.startsWith('sample-')?'samples':id.startsWith('classic-')?'classic':'studio';
      }
      draw();notice(remove?'已移除。':site?'已更新全站珠库。':'已保存，可在珠串编辑器的「我的预设」中使用。');
    }catch(e){if(!signal.aborted)notice(e.message,true);}
    finally{busy=false;}
  }
  ui.addEventListener('click',event=>{
    const btn=event.target.closest('button');
    if(!btn||busy)return;
    touched=true;
    const d=btn.dataset;
    if(btn.matches('.ml-graph-open')){
      const board=get('.ng');
      board.hidden=false;btn.setAttribute('aria-expanded','true');
      graph.reveal();return;
    }
    if(d.drawer!==undefined)return drawer(ui.classList.contains('ml-closed'));
    notice('');
    if(d.group){group=d.group;browser();get('.ml-swatches').scrollTop=0;return;}
    if(d.tab){tab=d.tab;panel.scrollTop=0;drawPanel();render();return;}
    if(d.light){light=d.light;get('.ml-modes').innerHTML=options('light',lights,light);render();return;}
    if(d.ground){
      get('.ml-table').classList.toggle('dark',d.ground==='#383634');
      ui.querySelectorAll('[data-ground]').forEach(el=>el.setAttribute('aria-pressed',String(el===btn)));return;
    }
    if(d.frostMode){
      const next=frostMode(bead,d.frostMode);
      if(next.frosted)bead.frosted=next.frosted;else delete bead.frosted;
      drawPanel();render();return;
    }
    if(d.cz){
      const next=craftChoice(bead,btn);
      const previous=currentColourway(bead);
      Object.assign(bead,next);
      if(!next.czech)delete bead.czech;
      if(d.cz==='palette'){
        const shape=SHAPES[bead.shape];
        if(source?.id.startsWith('czech-')&&source.bead.shape===bead.shape&&(name===source.name||name===previous?.name+shape))name=currentColourway(bead).name+shape;
        graph.syncColor();graph.syncTransmission();
      }
      drawPanel();render();return;
    }
    if(d.sample!==undefined||d.czSample!==undefined||d.frostSample!==undefined){
      source=d.frostSample!==undefined?frostSamples()[Number(d.frostSample)]:d.czSample!==undefined?glassSamples()[Number(d.czSample)]:samples()[Number(d.sample)];
      bead=structuredClone(asRecipe(source.bead));name=source.name;
      syncShape();graph.load(bead);rack.reset(bead,source);tab=sampleTab();panel.scrollTop=0;draw();if(narrow.matches)drawer(false);return;
    }
    if(d.shape!==undefined){
      const row=items.shapes[Number(d.shape)];
      bead=applyShape(bead,row);syncShape();graph.load(bead);
    }else if(d.material||d.style){
      if(btn.getAttribute('aria-pressed')==='true')return;
      ({bead,name,source}=rack.select({bead,name,source},d.material??bead.material,d.style));
      graph.load(bead);panel.scrollTop=0;
    }else if(d.cmd==='standard'||d.cmd==='random'){
      bead=setRandomForm(bead,d.cmd==='random');
    }else if(d.cmd==='reroll')bead.seed=newSeed();
    else if(d.cmd==='lock')bead.locked=!bead.locked;
    else if(d.cmd==='drawer'){
      try{
        const existing=savedId&&shelf.list().find(r=>r.id===savedId&&r.name===name.trim()&&r.payload.schema==='ww-bead-material');
        savedId=shelf.put({id:existing?.id,kind:'drawing',name,payload:{schema:'ww-bead-material',version:1,bead:parseBead(bead)}}).id;
        notice('已存入抽屉，可在珠串编辑器的个人预设中使用。');
      }catch(e){notice(e.message,true);}
      return;
    }else if(d.cmd)return save(d.cmd);
    drawPanel();render();
  },{signal});
  bindAxes(panel,signal);
  panel.addEventListener('input',({target})=>{
    const t=axisInput(target);
    if(!t)return;
    touched=true;
    const d=t.dataset;
    if(d.materialField){
      graph.editMaterial(t);
    }else if(d.frostField){
      Object.assign(bead,frostInput(bead,t));
      if(d.frostField==='color')graph.syncColor();
      if(d.frostField==='transmit')graph.syncTransmission();
      syncFrost(panel,bead);
    }else if(d.czField){
      const updated=craftInput(bead,t);
      if(!updated)return;
      Object.assign(bead,updated);
      if(d.czField==='color')graph.syncColor();
      syncPalette(panel,bead);
    }else if(d.seedField){
      Object.assign(bead,seedInput(bead,t));
      syncSeed(panel,bead);
    }else if(d.title!==undefined){name=t.value;return;}
    else if(d.value){
      if(!t.validity.valid||!Number.isFinite(t.valueAsNumber))return;
      const [node,key]=d.value.split('.'),v=t.valueAsNumber;
      if(node==='form'){bead.form??=baseForm(shapeId);bead.form[key]=v/100;}
      else if(node==='roundness'){delete bead.faceted;bead.roundness=v/100;}
      else bead[node]=node==='variation'?v/100:v;
    }
    render(true);
  },{signal});
  get('.ml-save').addEventListener('input',({target})=>{
    if(target.hasAttribute('data-shape-title')){shapeName=target.value;touched=true;}
  },{signal});
  panel.addEventListener('change',({target:t})=>{
    if(t.dataset.materialField)graph.endEdit();
    if(t.dataset.czField&&(!t.validity.valid||!t.value||get('[data-cz=switch][aria-pressed=false]')&&bead.czech))drawPanel();
  },{signal});
  panel.addEventListener('focusout',({target:t})=>{
    if(t.hasAttribute('data-axis-value'))graph.endEdit();
    if(t.dataset.czField&&(!t.validity.valid||!t.value))drawPanel();
    if(t.dataset.value&&(!t.validity.valid||!Number.isFinite(t.valueAsNumber))){
      const path=t.dataset.value;drawPanel();notice('数值超出可用范围，已恢复 '+get('[data-value="'+path+'"]').value,true);
    }
  },{signal});
  signal.addEventListener('abort',()=>{clearTimeout(timer);cancelAnimationFrame(raf);},{once:true});
  syncShape();graph.load(bead);rack.reset(bead,source);
  if(directStyle)source=null;
  draw();
  const observer=new ResizeObserver(()=>render(true));observer.observe(get('.ml-stage'));
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
  function refresh(){return loadLibrary(signal).then(data=>{
    if(signal.aborted)return;
    library=data;items=catalogue(data);
    if(source&&![...items.presets,...items.samples,...items.mine].some(item=>item.id===source.id))source=null;
    if(!touched&&source&&preset){
      const sample=items.presets.find(s=>s.id===preset);
      if(sample){source=sample;bead=structuredClone(asRecipe(sample.bead));name=sample.name;tab=sampleTab();group=preset.startsWith('classic-')?'classic':'studio';graph.load(bead);}
    }
    if(!touched&&source&&!preset){
      const first=items.presets[0];
      if(first){source=first;bead=structuredClone(asRecipe(first.bead));name=first.name;graph.load(bead);}
    }
    if(!touched&&source)rack.reset(bead,source);
    if(!touched)syncShape();
    draw();
  }).catch(e=>{if(!signal.aborted)notice(e.message,true);});}
  refresh();
  window.addEventListener('focus',()=>{if(!busy&&!library?.mine)refresh();},{signal});
}
