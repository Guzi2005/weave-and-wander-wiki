import {reviseUnit} from '../pattern/bridge.js';
import {receivedUnit} from '../pattern/transfer.js';
import {unitRibbon,replaceUnit,originalsAt} from './model.js';
import {lineTemplates,lineUnit,plateUnit} from '../pattern/templates.js';
import {editableUnit,catalogBands as bands,defaultColors,basics,bandFor,colorsAt,fillSelection,layerFill,resizeSelection,selectionHeight,reorder,insertRow,maxLength,maxRows,moveGroup,parseRibbon,resizeRibbon,ribbonEntry,ribbonHeight,ribbonPreset,ribbonSvg,imageUri} from './model.js';
import {ribbonStage} from './stage.js';
import {nameDrawing} from '../drawing-name.js';
import {toolIcon} from '../skirt-controls.js';
import {lineIcon} from '../../library/line-icons.js';

const colorLabels=Array.from({length:Math.max(...bands.map(b=>defaultColors(b.id).length))},
  (_,i)=>i===0?'纹色':i===1?'底色':'辅色 '+(i-1));
const button=(key,label,icon)=>`<button type="button" data-rb="${key}" title="${label}" aria-label="${label}">${icon}</button>`;
const actions=[['replace','替换'],['above','接在上方'],['below','接在下方']];
const title=id=>bandFor(id).name||id;
const caption=id=>bandFor(id).name?('<span>'+title(id)+'</span>'):('<span data-number>'+id+'</span>');
function sample(id,colors,square=false,span=120,gaps,grid,unit){
  const band=bandFor(id);
  if(!colors&&!square)span=Math.max(span,Math.ceil(3*band.width),Math.ceil(5*band.height));
  const url=imageUri(ribbonSvg({...ribbonPreset(id),layers:grid||unit?[{height:band.height,fill:'fit',grid,unit}]:undefined,gaps,length:square?bandFor(id).height:span,colors:colors?[colors]:undefined}));
  return `<img draggable="false" src="${url}" alt="">`;
}
const samples=list=>list.map(b=>`<button type="button" draggable="false" data-choice="${b.id}" title="拖入拼接，或点击应用">${caption(b.id)}${sample(b.id)}</button>`).join('');
const sameSize=(a,b)=>a.length===b.length&&ribbonHeight(a)===ribbonHeight(b)&&a.rows.length===b.rows.length&&a.rows.every((id,i)=>id===b.rows[i]);

export function mountRibbon({root,frame,shelf,drawing,preset,download,signal,notice}){
  const q=s=>root.querySelector(s);
  const target=new URLSearchParams(location.hash.split('?')[1]).get('belt');
  const belt=target==='1'||target==='kirivoo';
  let recipe=ribbonPreset(),index=0,mode='replace',saved,warning='',timer;
  try{
    if(drawing){
      const row=shelf.list().find(r=>r.id===drawing);
      if(!row)throw Error('抽屉中找不到这条织带');
      recipe=parseRibbon(row.payload);
      saved=row;
    }else if(preset==='unit')recipe=unitRibbon(receivedUnit());
    else if(preset==='by1953-16')recipe=replaceUnit({...ribbonPreset(preset),fill:'fit'},0,plateUnit());
    else if(Object.hasOwn(lineTemplates,preset))recipe=unitRibbon(lineUnit(preset));
    else if(preset)recipe=ribbonPreset(preset==='by1953-14'?'by1953-14-flower':preset);
  }catch(e){warning=e.message}
  if(!recipe.layers&&(!saved||recipe.width===undefined))recipe.fill??='fit';
  const past=[],future=[];
  let selected=[0],anchor=0;
  const read=()=>({recipe,index,selected,anchor});
  const message=(text,error=false)=>{
    clearTimeout(timer);notice(text,error);timer=setTimeout(()=>notice(''),2800);
  };
  frame(`<main class="rb-work">
    <div class="rb-view">
      <div class="rb-settings">
      <div class="rb-size">
        <label class="rb-length"><span>长</span><input aria-label="全部织带长度（厘米）" type="number" min="0.1" max="${maxLength/10}" step="0.1" inputmode="decimal" required><em>cm</em></label>
        <label class="rb-width"><span title="选中织带合计高度">高</span><input aria-label="选中织带合计高度（厘米）" type="number" min="0.1" max="${maxLength/10}" step="0.1" inputmode="decimal" required><em>cm</em></label>
      </div>
      <div class="rb-mode rb-fill" role="group" aria-label="纹样排布">
        <button data-fill="fit" title="按带宽等比缩放，沿长度重复">适应</button>
        <button data-fill="tile" title="按原尺寸重复，裁切超出部分">平铺</button>
        <button data-fill="stretch" title="按所选层当前图样拉伸，保留重复次数与边缘裁切">拉伸</button>
      </div>

      </div>
      <canvas title="拖空白或按 Shift 拖动框选 · Alt 拖动平移 · 拖动条带排序 · 拖动边缘调整尺寸" aria-label="织带预览，拖动边缘调整长宽，拖动条带排序，拖空白框选，Alt 拖动平移"></canvas>
      <div class="rb-viewtools">
        <button data-rb="unit" hidden>编辑纹样单元</button>
        <span>拖空白框选 · Alt 平移 · 拖动排序</span>
        <div>${button('out','缩小','−')}${button('fit','显示全部','全览')}${button('in','放大','＋')}</div>
      </div>
    </div>
    <aside>
      <div class="rb-tabs" role="tablist" aria-label="编辑织带">
        ${['纹样','格子风格','拼接','配色'].map((name,i)=>`<button role="tab" aria-selected="${!i}" tabindex="${i?-1:0}" data-tab="${i}">${name}</button>`).join('')}
      </div>
      <div class="rb-panel">
        <section data-panel="0" role="tabpanel">
          <div class="rb-catalog">
            <a href="${ribbonEntry}" title="查看技艺条目">白俄罗斯织带 ${lineIcon('book-2')}</a>
            <button data-view="strip" title="条带" aria-label="条带" aria-pressed="true">${toolIcon('Rows3')}</button>
            <button data-view="square" title="方块" aria-label="方块" aria-pressed="false">${toolIcon('Grid2X2')}</button>
          </div>
          <div class="rb-direction" role="group" aria-label="拼接位置" hidden>
            ${actions.slice(1).map(([k,v])=>button(k,v,v)).join('')}
          </div>
          <div class="rb-scroll">
            <div class="rb-samples rb-basics" role="group" aria-label="基础">${samples(basics)}</div>
            <div class="rb-samples">${samples(bands)}</div>
          </div>
        </section>
        <section data-panel="3" role="tabpanel" hidden>
        <select data-shelf-colors aria-label="应用抽屉色卡" style="width:100%;padding:6px;font:inherit;color:inherit;background:transparent;border:1px solid #81968766"><option value="">应用抽屉色卡</option></select><div class="rb-paint">${colorLabels.map((label,i)=>`<label>${label}<input type="color" data-ink="${i}"><span></span></label>`).join('')}</div>
        <div class="rb-mode">${button('swap','交换颜色','交换')}${button('default','恢复原配色','恢复')}${button('all','选中全部','全选')}</div>
      </section>
      <section data-panel="1" role="tabpanel" hidden>
      <label class="rb-gap" hidden>列缝 / 格宽　<output></output>
        <input type="range" min="0" max="50" step="1" aria-label="列缝占格宽百分比">
        <small>同款织纹共用列缝，循环总宽不变</small>
      </label>
      <div class="rb-mode rb-surface" role="group" aria-label="织带表面">
        <button data-surface="grid"><span aria-hidden="true"></span>格子</button><button data-surface="cross"><span aria-hidden="true"></span>十字绣</button>
      </div>
      </section>
      </div>
      <div class="rb-layers">
        <div class="rb-layerbar">
          ${toolIcon('Layers')}<span class="rb-count" title="Ctrl 增减选择 · Shift 连选 · 拖动排序"></span>
          ${button('up','上移',toolIcon('ArrowUp'))}${button('down','下移',toolIcon('ArrowDown'))}${button('remove','移除',toolIcon('Trash2'))}
        </div>
        <div class="rb-stack" role="group" aria-label="从上到下，可拖动排序"></div>
      </div>
    </aside>
  </main>`);
  const length=q('.rb-length input'),width=q('.rb-width input'),stack=q('.rb-stack'),canvas=q('.rb-view canvas');
  q('.xp-hud-icon').remove();
  q('.xp-hud-caption').outerHTML=`<div class="rb-actions">
    ${button('undo','撤销',toolIcon('RotateCcw'))}${button('redo','重做',toolIcon('RotateCcw'))}
    ${button('export','下载 SVG',toolIcon('Download'))}
    ${button('belt','用作腰带',toolIcon('Rows3')+'<span>用作腰带</span>')}
    ${button('save','存入抽屉',toolIcon('Save')+'<span>存入抽屉</span>')}
  </div>`;
  const shelfLink=q('.xp-hud-shelf');
  shelfLink.title='抽屉';shelfLink.setAttribute('aria-label','抽屉');
  shelfLink.innerHTML=lineIcon('archive');
  const control=k=>q(`[data-rb="${k}"]`);
  const stage=ribbonStage(canvas,read,select,signal,resizeStage);
  function syncSize(){
    length.value=recipe.length/10;
    width.value=Math.max(1,Math.round(selectionHeight(recipe,selected)))/10;
  }
  function layerCount(state){
    q('.rb-count').textContent='已选 '+state.selected.length+' / '+state.recipe.rows.length;
  }
  const gapControl=q('.rb-gap input');
  let gapStart;
  gapControl.oninput=()=>{
    const id=recipe.rows[index];
    gapStart??=read();
    recipe=parseRibbon({...recipe,gaps:{...recipe.gaps,[id]:Number(gapControl.value)/100}});
    q('.rb-gap output').textContent=gapControl.value+'%';
    stage.draw();
  };
  gapControl.onchange=()=>{
    if(gapStart){remember(gapStart);gapStart=null;update()}
  };
  function controls(){
    const activeId=recipe.rows[index],band=bandFor(activeId);
    control('unit').hidden=selected.length!==1||!['unit','by1953-16'].includes(activeId);
    const source=q('.rb-catalog a');
    source.hidden=activeId==='unit';
    source.href=band.chart?'#/asset/by-ornament-1953-'+activeId.slice(7).replace(/^14-flower$/,'14'):ribbonEntry;
    source.firstChild.nodeValue=(band.chart?band.name:'白俄罗斯织带')+' ';
    source.title=band.chart?'查看纹样条目':'查看技艺条目';
    q('.rb-gap').hidden=!band.chart;
    if(band.chart){
      gapControl.value=Math.round((recipe.gaps?.[activeId]??band.gap)*100);
      q('.rb-gap output').textContent=gapControl.value+'%';
    }
    if(!q('[data-panel="1"]').hidden)for(const b of root.querySelectorAll('[data-surface] span')){
      const surface=b.parentElement.dataset.surface;
      const url=imageUri(ribbonSvg({...ribbonPreset('check'),length:10,surface,colors:[colorsAt(recipe,index).slice(0,2)]}));
      b.innerHTML=`<img alt="" src="${url}">`;
    }
    for(const b of root.querySelectorAll('[data-surface]'))b.setAttribute('aria-pressed',String((recipe.surface||'grid')===b.dataset.surface));
    for(const b of root.querySelectorAll('[data-fill]'))b.setAttribute('aria-pressed',String(selected.every(i=>layerFill(recipe,i)===b.dataset.fill)));
    control('undo').disabled=!past.length;
    control('redo').disabled=!future.length;
    layerCount(read());
    for(const el of root.querySelectorAll('[data-ink]')){
      const k=+el.dataset.ink;
      const applicable=selected.filter(i=>colorsAt(recipe,i).length>k);
      el.parentElement.style.display=applicable.length?'':'none';
      if(!applicable.length)continue;
      el.value=colorsAt(recipe,applicable.includes(index)?index:applicable[0])[k];
      el.nextElementSibling.textContent=applicable.every(i=>colorsAt(recipe,i)[k]===el.value)?el.value:'多色';
      el.disabled=k===1&&selected.every(i=>recipe.rows[i]==='solid');
    }
    control('up').disabled=selected[0]===0;
    control('down').disabled=selected.at(-1)===recipe.rows.length-1;
    control('remove').disabled=recipe.rows.length===selected.length;
    for(const [k] of actions.slice(1)){
      control(k).setAttribute('aria-pressed',String(mode===k));
      control(k).disabled=recipe.rows.length>=maxRows;
    }
    for(const b of root.querySelectorAll('[data-choice]')){
      const action=mode;
      b.setAttribute('aria-pressed',String(action==='replace'&&selected.every(i=>b.dataset.choice===recipe.rows[i])));
      b.setAttribute('aria-label',actions.find(([k])=>k===action)[1]+' · '+title(b.dataset.choice));
    }
  }
  // Repeat across the entire layer row at fixed height, without cropping its selvedges.
  const layerSample=(i,p=recipe)=>{
    const id=p.rows[i],span=Math.max(1,Math.round(stack.clientWidth*bandFor(id).height/34));
    return sample(id,colorsAt(p,i),false,span,p.gaps,p.layers?.[i]?.grid,p.layers?.[i]?.unit);
  };
  function update(reset=false){
    syncSize();
    const focused=stack.contains(document.activeElement);
    stack.innerHTML=recipe.rows.map((id,i)=>`<button type="button" draggable="false" data-layer-id="${i}" aria-label="第 ${i+1} 层，${id} 号" aria-pressed="${selected.includes(i)}" title="拖动排序">${caption(id)}${layerSample(i)}</button>`).join('');
    clearDrop();
    reveal();
    if(focused&&stack.children[index])stack.children[index].focus({preventScroll:true});
    controls();stage.draw(reset);
  }
  function reveal(){
    const active=stack.children[index];
    if(!active)return;
    const offset=active.offsetTop-stack.scrollTop;
    if(offset<0)stack.scrollTop=active.offsetTop;
    else if(offset+active.offsetHeight>stack.clientHeight)stack.scrollTop+=offset+active.offsetHeight-stack.clientHeight;
  }
  const catalog=q('.rb-scroll');
  const gridHeight=[...bands,...basics].reduce((sum,band)=>sum+band.height,0);
  let sampleSpan=0,stackWidth=0;
  function refreshSamples(){
    const square=work.dataset.view==='square';
    // All strips share one pitch. Add repeats when the pane grows wider.
    const available=catalog.clientHeight-4*(bands.length+basics.length-1);
    const pitch=Math.max(2.4,Math.min(4,available/gridHeight));
    const span=square?-1:Math.ceil(catalog.clientWidth/pitch);
    if(!span||span===sampleSpan)return;
    sampleSpan=span;
    for(const swatch of catalog.querySelectorAll('[data-choice]')){
      swatch.querySelector('img').outerHTML=sample(swatch.dataset.choice,null,square,span);
    }
  }
  const resize=new ResizeObserver(()=>{
    refreshSamples();
    if(stackWidth!==stack.clientWidth){
      stackWidth=stack.clientWidth;
      for(const [i,row] of [...stack.querySelectorAll('[data-layer-id]')].entries())row.querySelector('img').outerHTML=layerSample(i);
    }
    if(!drag)reveal();
  });
  resize.observe(stack);resize.observe(catalog);
  signal.addEventListener('abort',()=>resize.disconnect(),{once:true});
  function select(i,e={}){
    const toggle=e.ctrlKey||e.metaKey;
    if(e.box){selected=e.box;anchor=i;}else if(e.shiftKey){
      const range=Array.from({length:Math.abs(anchor-i)+1},(_,j)=>Math.min(anchor,i)+j);
      selected=toggle?[...new Set([...selected,...range])]:range;
    }else{
      anchor=i;
      if(!toggle)selected=[i];
      else if(!selected.includes(i))selected=[...selected,i];
      else if(selected.length>1)selected=selected.filter(j=>j!==i);
    }
    selected=[...selected].sort((a,b)=>a-b);
    index=selected.includes(i)?i:selected[0];
    update();
  }
  function apply(next,ids,reset=false){
    remember(read());recipe=next;selected=ids;anchor=index=ids[0];update(reset);
  }
  function applyColors(base,fn){
    const colors=base.rows.map((_,i)=>selected.includes(i)?fn([...colorsAt(base,i)],base.rows[i],i):colorsAt(base,i));
    return parseRibbon({...base,colors});
  }
  const cards=q('[data-shelf-colors]');
  function refreshCards(){
    cards.length=1;
    for(const row of shelf.list().filter(r=>r.kind==='palette'))cards.add(new Option(row.name,row.id));
    cards.hidden=cards.length===1;
  }
  refreshCards();
  window.addEventListener('ww-shelf-refresh',refreshCards,{signal});
  cards.onchange=()=>{
    const row=shelf.list().find(r=>r.id===cards.value);
    if(!row)return;
    const colors=row.payload.colors||row.payload.stripes?.map(s=>s.color);
    if(!colors?.length)return;
    apply(applyColors(recipe,pair=>pair.map((_,i)=>colors[i%colors.length])),selected);
    shelf.use(row,selected.length===recipe.rows.length);cards.value='';
  };
  let original;
  for(const el of root.querySelectorAll('[data-ink]')){
    el.addEventListener('input',()=>{
      original??=read();
      recipe=applyColors(original.recipe,pair=>{if(+el.dataset.ink<pair.length)pair[el.dataset.ink]=el.value;return pair});
      el.nextElementSibling.textContent=el.value;stage.draw();
    },{signal});
    function finishColor(){
      if(!original)return;
      remember(original);original=null;update();
    }
    el.addEventListener('change',finishColor,{signal});
    el.addEventListener('blur',finishColor,{signal});
  }
  function remember(state){
    past.push(state);if(past.length>80)past.shift();future.length=0;
  }
  function history(redo){
    const source=redo?future:past;
    if(!source.length)return;
    (redo?past:future).push(read());
    ({recipe,index,selected,anchor}=source.pop());update(true);
  }
  let editing=null,sizing=null;
  function resizeStage(next,phase,startRecipe){
    if(phase==='move'){
      if(!sizing)sizing={state:{...read(),recipe:startRecipe}};
      recipe=next;syncSize();controls();
      return;
    }
    if(phase==='end'){
      const current=sizing;sizing=null;
      recipe=next;syncSize();
      if(current&&!sameSize(current.state.recipe,recipe))remember(current.state);
      controls();
      return;
    }
    if(phase==='cancel'){
      const current=sizing;sizing=null;
      if(current){recipe=current.state.recipe;index=current.state.index;}
      else recipe=startRecipe;
      syncSize();controls();
    }
  }
  function editSize(input,field){
    if(!input.validity.valid)return;
    if(!editing)editing=read();
    if(field==='length')recipe={...recipe,length:Math.round(input.valueAsNumber*10)};
    else recipe=resizeSelection(editing.recipe,selected,Math.round(input.valueAsNumber*10));
    stage.draw(false);
  }
  function finishSize(){
    if(!length.validity.valid||!width.validity.valid){
      if(editing)recipe=editing.recipe;
      editing=null;syncSize();stage.draw(false);controls();
      message('长宽范围为 0.1 至 100000 厘米，精确到毫米',true);
      return;
    }
    const before=editing;editing=null;
    syncSize();
    if(before&&(before.recipe.length!==recipe.length||ribbonHeight(before.recipe)!==ribbonHeight(recipe)))remember(before);
    controls();
  }
  for(const [input,field] of [[length,'length'],[width,'width']]){
    input.addEventListener('input',()=>editSize(input,field),{signal});
    input.addEventListener('change',finishSize,{signal});
    input.addEventListener('blur',()=>{if(editing||!input.validity.valid)finishSize()},{signal});
    input.addEventListener('keydown',e=>{if(e.key==='Enter')input.blur()},{signal});
  }
  let drag=null,skipClick=false;
  const work=q('.rb-work');
  function clearDrop(){
    stage.preview(null);
    if(drag?.moved){syncSize();layerCount(read());}
    stack.style.paddingBottom='';
    for(const row of stack.children){
      row.style.transform='';
      row.style.visibility='';
      row.classList.remove('rb-unselected');
    }
    drag?.slotPreview?.remove();
    drag?.ghost?.remove();
    drag?.source?.classList.remove('is-dragging');
  }
  function endDrag(commit){
    if(!drag)return;
    const {moved,to,pointer,group,draft}=drag;
    clearDrop();drag=null;
    if(work.hasPointerCapture(pointer))work.releasePointerCapture(pointer);
    if(!moved)return;
    skipClick=true;
    setTimeout(()=>skipClick=false,0);
    if(!commit||to==null||group.every((i,j)=>i===to+j)&&group.length)return;
    if(draft)apply(draft.recipe,draft.selected,draft.reset);
  }
  function reserve(to){
    if(drag.slot===to)return;
    drag.slot=to;
    const {step,group,id}=drag;
    drag.draft=to==null?null:group.length
      ?{recipe:moveGroup(recipe,group,to),selected:group.map((_,i)=>to+i),reset:false}
      :{recipe:insertRow(recipe,to,id).recipe,selected:[to],reset:true};
    stage.preview(drag.draft);
    layerCount(drag.draft??read());
    const state=drag.draft??read();width.value=Math.max(1,Math.round(selectionHeight(state.recipe,state.selected)))/10;
    drag.slotPreview?.remove();
    if(drag.draft){
      const slot=document.createElement('div');
      slot.className='rb-slot';
      slot.style.top=to*step+'px';
      const next=drag.draft.recipe;
      slot.innerHTML=drag.draft.selected.map(i=>`<div>${caption(next.rows[i])}${layerSample(i,next)}</div>`).join('');
      drag.slotPreview=slot;
      stack.append(slot);
    }
    stack.style.paddingBottom=drag.from==null&&to!=null?step+'px':'';
    for(const [i,row] of [...stack.querySelectorAll('[data-layer-id]')].entries()){
      const hidden=drag.group.includes(i)&&to!=null;
      row.classList.toggle('rb-unselected',to!=null);
      row.style.visibility=hidden?'hidden':'';
      let slot=i;
      if(to!=null){
        slot-=drag.group.filter(j=>j<i).length;
        if(slot>=to)slot+=drag.group.length||1;
      }
      row.style.transform=hidden?'':`translateY(${(slot-i)*step}px)`;
    }
  }
  work.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||drag)return;
    const source=e.target.closest('[data-choice],[data-layer-id]');
    let item;
    if(source){
      const from=source.hasAttribute('data-layer-id')?+source.dataset.layerId:undefined;
      item={from,id:source.dataset.choice||recipe.rows[from]};
    }else if(e.target===canvas&&!e.shiftKey&&!e.altKey){
      item=stage.rowAt(e.clientX,e.clientY);
      if(item)e.stopPropagation();
    }
    if(!item)return;
    const rect=source?.getBoundingClientRect();
    const group=item.from==null?[]:selected.includes(item.from)?selected:[item.from];
    drag={...item,group,lead:Math.max(0,group.indexOf(item.from)),source,pointer:e.pointerId,x:e.clientX,y:e.clientY,
      grab:rect?(e.clientY-rect.top)/rect.height:.5,
      step:stack.children[0].offsetHeight+parseFloat(getComputedStyle(stack).rowGap)};
    if(!source)work.setPointerCapture(e.pointerId);
  },{capture:true,signal});
  window.addEventListener('pointermove',e=>{
    if(!drag||drag.pointer!==e.pointerId)return;
    const {clientX:x,clientY:y}=e;
    if(!drag.moved){
      if(Math.hypot(x-drag.x,y-drag.y)<4)return;
      if(drag.from==null&&recipe.rows.length>=maxRows){
        message('最多拼接 '+maxRows+' 层',true);endDrag(false);return;
      }
      drag.moved=true;work.setPointerCapture(e.pointerId);
      if(drag.source){
        const rect=drag.source.getBoundingClientRect();
        const ghost=document.createElement('div');
        ghost.className='rb-ghost';
        ghost.innerHTML=drag.group.length?drag.group.map(i=>layerSample(i)).join(''):layerSample(0,{rows:[drag.id]});
        ghost.style.height='auto';
        ghost.style.width=stack.clientWidth+'px';
        drag.grabX=(drag.x-rect.left)/rect.width*stack.clientWidth;
        drag.ghost=ghost;work.append(ghost);
        drag.source.classList.add('is-dragging');
      }
    }
    if(drag.ghost)drag.ghost.style.transform=`translate3d(${x-drag.grabX}px,${y-drag.grab*34-drag.lead*drag.step}px,0)`;
    const rect=stack.getBoundingClientRect(),board=canvas.getBoundingClientRect();
    const count=recipe.rows.length-drag.group.length;
    if(x>=board.left&&x<=board.right&&y>=board.top&&y<=board.bottom){
      drag.to=stage.insertion(drag,y);
    }else if(drag.source&&x>=rect.left-6&&x<=rect.right+6&&y>=rect.top-10&&y<=rect.bottom+12){
      if(y<rect.top+12)stack.scrollTop-=6;
      if(y>rect.bottom-12)stack.scrollTop+=6;
      const center=y-rect.top+stack.scrollTop-drag.lead*drag.step+(drag.from==null?0:(.5-drag.grab)*34);
      drag.to=Math.max(0,Math.min(count,drag.from==null?Math.round(center/drag.step):Math.floor(center/drag.step)));
    }else{
      drag.to=null;
    }
    if(drag.ghost)drag.ghost.hidden=drag.to!=null;
    reserve(drag.to);
  },{signal});
  window.addEventListener('pointerup',e=>{
    if(!drag||drag.pointer!==e.pointerId)return;
    const item=drag;
    endDrag(true);
    if(!item.source&&!item.moved)select(item.from,e);
  },{signal});
  for(const type of ['pointercancel','blur'])window.addEventListener(type,()=>endDrag(false),{signal});
  signal.addEventListener('abort',()=>{drag?.ghost?.remove();drag=null},{once:true});
  function save(apply=false){
    nameDrawing(root,signal,saved?.name||'白俄罗斯织带 '+recipe.rows.join('·').slice(0,88),name=>{
      saved=shelf.put({id:saved?.name===name?saved.id:undefined,name,kind:'drawing',payload:parseRibbon(recipe)});
      if(apply){
        location.hash=(target==='1'?'#/asset/node-woven-belt?weave=':'#/asset/node-kirivoo?weave=')+encodeURIComponent(saved.id.replace(/^shelf-/,'').replace(/-/g,'').slice(0,32));
        return;
      }
      window.history.replaceState(null,'','#/experience/ribbon?'+(belt?'belt='+target+'&':'')+'drawing='+encodeURIComponent(saved.id));
      message('已存入抽屉');
    });
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||b.disabled)return;
    if(skipClick)return;
    const {rb,choice,layerId,fill}=b.dataset;
    if(rb==='unit'){
      const i=index;
      return reviseUnit(editableUnit(recipe,i),signal,unit=>apply(replaceUnit(recipe,i,unit),[i]));
    }
    if(b.dataset.surface){
      if((recipe.surface||'grid')!==b.dataset.surface){
        remember(read());
        recipe=parseRibbon({...recipe,surface:b.dataset.surface});
        controls();stage.draw();
      }
      return;
    }
    if(fill){
      if(selected.some(i=>layerFill(recipe,i)!==fill)){remember(read());recipe=fillSelection(recipe,selected,fill);controls();stage.draw()}
      return;
    }
    if(b.dataset.tab){
      for(const el of root.querySelectorAll('[data-tab]')){
        el.setAttribute('aria-selected',String(el===b));
        el.tabIndex=el===b?0:-1;
      }
      const append=b.dataset.tab==='2';
      for(const el of root.querySelectorAll('[data-panel]'))el.hidden=el.dataset.panel!==(append?'0':b.dataset.tab);
      q('.rb-direction').hidden=!append;
      mode=append?(mode==='above'?'above':'below'):'replace';
      controls();return;
    }
    if(b.dataset.view){
      work.dataset.view=b.dataset.view;
      refreshSamples();
      for(const el of root.querySelectorAll('[data-view][aria-pressed]'))el.setAttribute('aria-pressed',String(el===b));
      return;
    }
    if(layerId!==undefined)return select(+layerId,e);
    if(rb==='all'){selected=recipe.rows.map((_,i)=>i);return update()}
    if(rb==='swap'||rb==='default')return apply(applyColors(recipe,(pair,id,i)=>rb==='swap'?[pair[1],pair[0],...pair.slice(2)]:originalsAt(recipe,i)),selected);
    if(actions.some(([k])=>k===rb)){mode=rb;controls();return}
    if(choice){
      const action=mode;
      if(action==='replace'){
        if(selected.every(i=>recipe.rows[i]===choice))return;
        const rows=recipe.rows.map((id,i)=>selected.includes(i)?choice:id);
        const colors=recipe.colors?.map((pair,i)=>pair.length===defaultColors(rows[i]).length?pair:defaultColors(rows[i]));
        const layers=recipe.layers?.map((l,i)=>rows[i]===recipe.rows[i]?l:{...l,grid:undefined,unit:undefined});
        return apply(parseRibbon({...recipe,rows,colors,layers}),selected,true);
      }
      if(recipe.rows.length>=maxRows)return message('最多拼接 '+maxRows+' 层',true);
      const to=action==='above'?selected[0]:selected.at(-1)+1;
      return apply(insertRow(recipe,to,choice).recipe,[to],true);
    }
    if(['up','down','remove'].includes(rb)){
      const order=recipe.rows.map((_,i)=>i);
      if(rb==='remove'){
        const kept=order.filter(i=>!selected.includes(i));
        return apply(reorder(recipe,kept),[Math.min(kept.length-1,selected[0])],true);
      }
      const step=rb==='up'?-1:1;
      for(const i of (step<0?selected:[...selected].reverse()))[order[i],order[i+step]]=[order[i+step],order[i]];
      return apply(reorder(recipe,order),selected.map(i=>i+step));
    }
    if(rb==='undo'||rb==='redo')history(rb==='redo');
    if(rb==='in'||rb==='out')stage.magnify(rb==='in'?1.5:1/1.5);
    if(rb==='fit')stage.fit();
    if(rb==='belt')save(true);
    if(rb==='save')save();
    if(rb==='export')download((saved?.name||'白俄罗斯织带')+'.svg',ribbonSvg(recipe),'image/svg+xml');
  },{signal});
  window.addEventListener('keydown',e=>{
    if(document.querySelector('.mu-return[open]'))return;
    if(drag){if(e.key==='Escape')endDrag(false);return}
    if(e.target.matches('[data-tab]')&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();
      const tabs=[...root.querySelectorAll('[data-tab]')];
      const next=tabs[(tabs.indexOf(e.target)+(e.key==='ArrowLeft'?tabs.length-1:1))%tabs.length];
      next.focus();next.click();return;
    }
    if(e.key==='Delete'&&!e.target.matches('input')&&!root.querySelector('dialog[open]'))control('remove').click();
    if(!(e.metaKey||e.ctrlKey)||root.querySelector('dialog[open]'))return;
    const k=e.key.toLowerCase();
    if(k==='s'){e.preventDefault();length.blur();width.blur();save()}
    if(!e.target.matches('input')&&['z','y'].includes(k)){e.preventDefault();history(k==='y'||e.shiftKey)}
  },{signal});
  signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
  update(true);
  if(warning)message(warning,true);
}
