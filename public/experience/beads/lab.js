import {SHAPES,MATERIALS,SURFACE,LAYERS,parseBead,GEM_KEYS} from './recipe.js';
import {drawMaterial} from './render.js';
import {STUDIO_PRESETS,layer,materialNodes,newSeed} from './materials.js';
import {catalogue,baseForm,applyShape,asRecipe,loadLibrary,saveItem,escapeText as esc} from './library.js';
import {beadWidth} from './mesh.js';
import {stamp} from './controls.js';

const groups={studio:'材质样本',classic:'经典',samples:'珠盘',mine:'我的预设'};
const lights={studio:'柔光',strong:'强光',flat:'图纸'};
const options=(kind,choices,current)=>Object.entries(choices).map(([key,label])=>
  `<button data-${kind}="${key}" aria-pressed="${key===current}">${esc(label)}</button>`).join('');
const button=(cmd,label,title=label)=>`<button data-cmd="${cmd}" title="${title}" aria-label="${title}">${label}</button>`;
function number(path,label,value,min=0,max=100,step=1,unit='%'){
  return `<label class="ml-value"><span>${label}</span><input type="number" data-value="${path}" aria-label="${label}" value="${Number(value.toFixed(2))}" min="${min}" max="${max}" step="${step}"><small>${unit}</small></label>`;
}
function color(path,label,value){
  return `<label class="ml-color"><input data-color="${path}" aria-label="${label}" type="color" value="${value}"><output>${value.toUpperCase()}</output></label>`;
}
function template(){
  return `<div class="ml">
    <main class="ml-table">
      <header><div><h2 data-name></h2><small data-spec></small></div><div class="ml-modes">${options('light',lights,'studio')}</div></header>
      <div class="ml-stage"><canvas aria-label="珠子实时预览，拖动旋转，双击复位"></canvas>
        <span>拖动旋转 · 双击复位</span><div class="ml-ground">${options('ground',{'#e7e6dc':'浅','#383634':'深'},'#e7e6dc')}</div>
      </div>
      <section class="ml-browser"><nav>${options('group',groups,'studio')}</nav><div class="ml-swatches"></div></section>
    </main>
    <aside class="ml-editor">
      <nav data-tabs></nav><div class="ml-scroll"></div>
      <footer><div class="ml-save"></div><a href="#/experience/beads">前往串珠编辑器 →</a></footer>
    </aside></div>`;
}

export function mountMaterialLab({root,frame,preset,signal,notice}){
  frame(template());
  const ui=root.querySelector('.ml'),get=s=>ui.querySelector(s);
  const canvas=get('canvas'),panel=get('.ml-scroll');
  let touched=false,library,items=catalogue(),group='studio',tab='nodes',openTypes=false;
  let source=STUDIO_PRESETS[0],bead=structuredClone(source.bead),name=source.name;
  let light='studio',yaw=0,pitch=.21,raf,timer,drag,busy=false;
  let shapeId='base-round',shapeName=SHAPES.round;
  if(preset){
    try{
      const key='bead-lab-'+preset,raw=sessionStorage.getItem(key);
      if(raw){bead=asRecipe(parseBead(JSON.parse(raw)));source=null;name='自调'+MATERIALS[bead.material];sessionStorage.removeItem(key);}
    }catch{notice('无法读取编辑器样珠，已打开默认样本。',true);}
  }
  function syncShape(){
    shapeId=bead.form?.id??'base-'+(bead.shape==='facet'?'round':bead.shape);
    shapeName=items.shapes.find(r=>r.id===shapeId)?.name??SHAPES[bead.shape];
    if(bead.shape==='baroque')bead.seed??=newSeed();
  }
  function render(quick=false){
    cancelAnimationFrame(raf);clearTimeout(timer);
    get('[data-name]').textContent=tab==='site'?shapeName:name;
    get('[data-spec]').textContent=[MATERIALS[bead.material],SHAPES[bead.shape],bead.size+' mm'].join('  ·  ');
    raf=requestAnimationFrame(()=>{
      const span=Math.max(25,beadWidth(bead)*22,23*(bead.form?.depth??1));
      const n=quick?216:Math.min(840,Math.max(360,Math.ceil(canvas.clientWidth*devicePixelRatio*1.35)));
      drawMaterial(canvas,bead,yaw,pitch,light,n,span);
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
  function layerMarkup(node,i){
    const name=LAYERS[node.type];
    return `<section class="ml-node" data-node="${i}" data-muted="${!node.enabled}">
      <header><button data-toggle="${i}" aria-pressed="${node.enabled}" title="启用或停用${name}">${node.enabled?'●':'○'}</button>
      <b>${name}</b>${color(i,'纹理颜色',node.color)}
      <button data-up="${i}" aria-label="上移${name}" ${i?'':'disabled'}>↑</button>
      <button data-down="${i}" aria-label="下移${name}" ${i===bead.finish.layers.length-1?'disabled':''}>↓</button>
      <button data-drop="${i}" aria-label="移除${name}">×</button></header>
      <div class="ml-pair">${number(i+'.scale','密度',node.scale,.5,24,.5,'×')}${number(i+'.amount','混合',node.amount*100)}</div>
    </section>`;
  }
  function nodes(){
    const {layers,surface}=bead.finish;
    return `<div class="ml-blocks">${options('material',MATERIALS,bead.material)}</div>
      <section class="ml-node ml-base"><header><b>底色</b>${color('base','底色',bead.color)}</header></section>
      ${layers.map(layerMarkup).join('')}
      ${layers.length<5?`<div class="ml-add">${button('add',openTypes?'收起纹理':'＋ 添加纹理节点')}${openTypes?'<div class="ml-blocks">'+options('type',LAYERS)+'</div>':''}</div>`:''}
      <section class="ml-node ml-output"><header><b>表面</b><small>材质输出</small></header>
        <div class="ml-pair">${Object.entries(SURFACE).map(([key,label])=>number('surface.'+key,label,surface[key]*100)).join('')}</div></section>`;
  }
  function shapes(){
    const form=bead.form??baseForm(shapeId);
    return `<div class="ml-shapes">${items.shapes.map((s,i)=>
      `<button data-shape="${i}" aria-pressed="${s.id===shapeId}">${stamp(applyShape({material:'ceramic',color:'#6d9a89'},s),'ms-'+i)}<span>${esc(s.name)}</span></button>`).join('')}</div>
      <div class="ml-pair">${number('size','珠径',bead.size,2,32,.1,'mm')}${number('angle','自转',bead.angle??0,0,360,1,'°')}
      ${number('form.length','长度',form.length*100,50,165)}${number('form.depth','厚度',form.depth*100,35,150)}
      ${number('form.taper','收尖',form.taper*100,-45,45)}
      ${bead.shape==='baroque'?number('variation','异形度',(bead.variation??.68)*100):''}</div>
      ${bead.shape==='baroque'?`<div class="ml-inline">${button('reroll','换一颗')}${button('lock',bead.locked?'已锁定珠形':'锁定珠形')}</div>
      <small>种子 ${bead.seed} · ${bead.locked?'串入时复用这一颗':'每次串入生成独立轮廓'}</small>`:
      bead.shape==='cowrie'?'':`<div class="ml-inline">${button('cut',(bead.faceted??bead.shape==='facet')?'改为光滑':'改为切面')}</div>`}`;
  }
  function drawPanel(){
    const top=panel.scrollTop,admin=library?.canPublish;
    get('[data-tabs]').innerHTML=options('tab',{nodes:'材质节点',shape:'珠型',...(admin?{site:'全站珠型'}:{})},tab);
    const site=tab==='site',own=items.mine.some(r=>r.id===source?.id);
    panel.innerHTML=`<input class="ml-title" data-title aria-label="${site?'珠型名称':'预设名称'}" maxlength="32" value="${esc(site?shapeName:name)}">`+(tab==='nodes'?nodes():shapes());
    panel.scrollTop=top;
    const selected=site?items.shapes.find(r=>r.id===shapeId):source;
    const canEdit=selected&&(site||!own);
    get('.ml-save').innerHTML=(site?'':library?.mine?
      (own?button('update','更新我的预设')+button('remove','删除'):'')+button('save',own?'另存':'＋ 加入我的预设'):
      '<a href="/account.html" target="_blank" rel="noopener">登录后可保存到个人珠库 ↗</a>')+
      (admin?`<div class="ml-admin">${button('publish',site?'新增全站珠型':'新增全站预设')}${canEdit?button('replace','更新')+button('delete','下架'):''}</div>`:'');
    if(bead.locked&&get('[data-cmd=reroll]'))get('[data-cmd=reroll]').disabled=true;
  }
  function draw(){render();drawPanel();browser();}
  async function save(cmd){
    if(busy||!library)return;
    const site=['publish','replace','delete'].includes(cmd),scope=site?'site':'mine';
    const shape=tab==='site',remove=['delete','remove'].includes(cmd);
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
      draw();notice(remove?'已移除。':site?'已更新全站珠库。':'已保存，可在串珠编辑器的「我的预设」中使用。');
    }catch(e){if(!signal.aborted)notice(e.message,true);}
    finally{busy=false;}
  }
  ui.addEventListener('click',event=>{
    const btn=event.target.closest('button');
    if(!btn||busy)return;
    touched=true;
    const d=btn.dataset,{layers}=bead.finish;
    notice('');
    if(d.group){group=d.group;browser();get('.ml-swatches').scrollTop=0;return;}
    if(d.tab){tab=d.tab;panel.scrollTop=0;drawPanel();render();return;}
    if(d.light){light=d.light;get('.ml-modes').innerHTML=options('light',lights,light);render();return;}
    if(d.ground){
      get('.ml-table').style.setProperty('--ground',d.ground);
      get('.ml-table').classList.toggle('dark',d.ground==='#383634');
      ui.querySelectorAll('[data-ground]').forEach(el=>el.setAttribute('aria-pressed',String(el===btn)));return;
    }
    if(d.sample!==undefined){
      source=samples()[Number(d.sample)];bead=structuredClone(asRecipe(source.bead));name=source.name;
      syncShape();openTypes=false;tab='nodes';panel.scrollTop=0;draw();return;
    }
    if(d.shape!==undefined){
      const row=items.shapes[Number(d.shape)];
      bead=applyShape(bead,row);syncShape();
    }else if(d.material){
      bead.material=d.material;delete bead.finish;
      for(const key of GEM_KEYS)delete bead[key];
      bead.finish=materialNodes(bead);openTypes=false;
    }else if(d.type){layers.push(layer(d.type));openTypes=false;}
    else if(d.toggle!==undefined)layers[d.toggle].enabled=!layers[d.toggle].enabled;
    else if(d.drop!==undefined)layers.splice(Number(d.drop),1);
    else if(d.up!==undefined||d.down!==undefined){
      const i=Number(d.up??d.down),j=i+(d.up===undefined?1:-1);
      [layers[i],layers[j]]=[layers[j],layers[i]];
    }else if(d.cmd==='add')openTypes=!openTypes;
    else if(d.cmd==='reroll')bead.seed=newSeed();
    else if(d.cmd==='lock')bead.locked=!bead.locked;
    else if(d.cmd==='cut')bead.faceted=!(bead.faceted??bead.shape==='facet');
    else if(d.cmd)return save(d.cmd);
    drawPanel();render();
  },{signal});
  panel.addEventListener('input',({target:t})=>{
    touched=true;
    const d=t.dataset;
    if(d.title!==undefined){if(tab==='site')shapeName=t.value;else name=t.value;}
    else if(d.color){
      if(d.color==='base')bead.color=t.value;
      else bead.finish.layers[d.color].color=t.value;
      t.nextElementSibling.textContent=t.value.toUpperCase();
    }else if(d.value){
      if(!t.validity.valid||!Number.isFinite(t.valueAsNumber))return;
      const [node,key]=d.value.split('.'),v=t.valueAsNumber;
      if(node==='form'){bead.form??=baseForm(shapeId);bead.form[key]=v/100;}
      else if(node==='surface')bead.finish.surface[key]=v/100;
      else if(key)bead.finish.layers[node][key]=key==='scale'?v:v/100;
      else bead[node]=node==='variation'?v/100:v;
    }
    render(true);
  },{signal});
  panel.addEventListener('focusout',({target:t})=>{
    if(t.dataset.value&&(!t.validity.valid||!Number.isFinite(t.valueAsNumber))){
      const path=t.dataset.value;drawPanel();notice('数值超出可用范围，已恢复 '+get('[data-value="'+path+'"]').value,true);
    }
  },{signal});
  canvas.addEventListener('pointerdown',e=>{
    canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,pitch};
  },{signal});
  canvas.addEventListener('pointermove',e=>{
    if(!drag)return;
    yaw=drag.yaw+(e.clientX-drag.x)*.014;pitch=drag.pitch+(e.clientY-drag.y)*.014;render(true);
  },{signal});
  canvas.addEventListener('lostpointercapture',()=>{drag=null;render();},{signal});
  canvas.addEventListener('dblclick',()=>{yaw=0;pitch=.21;render();},{signal});
  signal.addEventListener('abort',()=>{clearTimeout(timer);cancelAnimationFrame(raf);},{once:true});
  syncShape();draw();
  function refresh(){return loadLibrary(signal).then(data=>{
    if(signal.aborted)return;
    library=data;items=catalogue(data);
    if(source&&![...items.presets,...items.samples,...items.mine].some(item=>item.id===source.id))source=null;
    if(!touched&&source&&!preset){
      const first=items.presets[0];
      if(first){source=first;bead=structuredClone(asRecipe(first.bead));name=first.name;}
    }
    syncShape();draw();
  }).catch(e=>{if(!signal.aborted)notice(e.message,true);});}
  refresh();
  window.addEventListener('focus',()=>{if(!busy&&!library?.mine)refresh();},{signal});
}
