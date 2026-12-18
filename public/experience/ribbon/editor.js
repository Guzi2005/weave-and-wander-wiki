import {bands,bandImage,changeRow,insertRow,maxLength,maxRows,moveRow,parseRibbon,resizeRibbon,ribbonEntry,ribbonHeight,ribbonPreset,ribbonSvg} from './model.js';
import {ribbonStage} from './stage.js';
import {nameDrawing} from '../drawing-name.js';
import {toolIcon} from '../skirt-controls.js';
import {lineIcon} from '../../library/line-icons.js';

const button=(key,label,icon)=>`<button type="button" data-rb="${key}" title="${label}" aria-label="${label}">${icon}</button>`;
const actions=[['replace','替换'],['above','接在上方'],['below','接在下方']];
const preview=new Map(bands.map(b=>[b.id,bandImage(b.id,Math.ceil(b.height*6.5))]));
const sample=id=>`<img draggable="false" src="${preview.get(id)}" alt="">`;
const sameSize=(a,b)=>a.length===b.length&&ribbonHeight(a)===ribbonHeight(b)&&a.rows.length===b.rows.length&&a.rows.every((id,i)=>id===b.rows[i]);

export function mountRibbon({root,frame,shelf,drawing,preset,download,signal,notice}){
  const q=s=>root.querySelector(s);
  let recipe=ribbonPreset(),index=0,mode='replace',saved,warning='',timer;
  try{
    if(drawing){
      const row=shelf.list().find(r=>r.id===drawing);
      if(!row)throw Error('抽屉中找不到这条织带');
      recipe=parseRibbon(row.payload);
      saved=row;
    }else if(preset)recipe=ribbonPreset(preset);
  }catch(e){warning=e.message}
  if(!saved||recipe.width===undefined)recipe.fill??='fit';
  const past=[],future=[];
  const read=()=>({recipe,index});
  const message=(text,error=false)=>{
    clearTimeout(timer);notice(text,error);timer=setTimeout(()=>notice(''),2800);
  };
  frame(`<main class="rb-work">
    <div class="rb-view">
      <canvas title="拖动条带排序 · 拖动边缘调整尺寸 · Shift 拖动平移" aria-label="织带预览，拖动边缘调整长宽，拖动条带排序，拖空白处平移"></canvas>
      <div class="rb-viewtools">
        <a href="${ribbonEntry}">白俄罗斯织带</a>
        <div>${button('out','缩小','−')}${button('fit','显示全部','全览')}${button('in','放大','＋')}</div>
      </div>
    </div>
    <aside>
      <div class="rb-size">
        <label class="rb-length"><span>长</span><input aria-label="长度（厘米）" type="number" min="0.1" max="${maxLength/10}" step="0.1" inputmode="decimal" required><em>cm</em></label>
        <label class="rb-width"><span>宽</span><input aria-label="宽度（厘米）" type="number" min="0.1" max="${maxLength/10}" step="0.1" inputmode="decimal" required><em>cm</em></label>
      </div>
      <div class="rb-mode rb-fill" role="group" aria-label="纹样排布">
        <button data-fill="fit" title="按带宽等比缩放，沿长度重复">适应</button>
        <button data-fill="tile" title="按原尺寸重复，裁切超出部分">平铺</button>
        <button data-fill="stretch" title="将一个纹样拉伸至整条">拉伸</button>
      </div>
      <div class="rb-heading"><h2>拼接</h2>
        ${button('up','上移',toolIcon('ArrowUp'))}${button('down','下移',toolIcon('ArrowDown'))}${button('remove','移除',toolIcon('Trash2'))}
      </div>
      <div class="rb-stack" role="group" aria-label="从上到下，可拖动排序"></div>
      <div class="rb-heading"><h2>白俄罗斯织带</h2><a href="${ribbonEntry}" title="查看技艺条目" aria-label="查看技艺条目">${lineIcon('book-2')}</a></div>
      <div class="rb-mode">${actions.map(([k,v])=>button(k,v,v)).join('')}</div>
      <div class="rb-samples" aria-label="织带样本，点击应用或拖入拼接">${bands.map(b=>`<button type="button" draggable="false" data-choice="${b.id}" title="拖入拼接，或点击应用"><span>${b.id}</span>${sample(b.id)}</button>`).join('')}</div>
    </aside>
  </main>`);
  const length=q('.rb-length input'),width=q('.rb-width input'),stack=q('.rb-stack'),canvas=q('.rb-view canvas');
  q('.xp-hud-icon').remove();
  q('.xp-hud-caption').outerHTML=`<div class="rb-actions">
    ${button('undo','撤销',toolIcon('RotateCcw'))}${button('redo','重做',toolIcon('RotateCcw'))}
    ${button('export','下载 SVG',toolIcon('Download'))}
    ${button('save','存入抽屉',toolIcon('Save')+'<span>存入抽屉</span>')}
  </div>`;
  const shelfLink=q('.xp-hud-shelf');
  shelfLink.title='抽屉';shelfLink.setAttribute('aria-label','抽屉');
  shelfLink.innerHTML=lineIcon('archive');
  const control=k=>q(`[data-rb="${k}"]`);
  const stage=ribbonStage(canvas,read,select,signal,resizeStage);
  function syncSize(){
    length.value=recipe.length/10;
    width.value=ribbonHeight(recipe)/10;
  }
  function controls(){
    for(const b of root.querySelectorAll('[data-fill]'))b.setAttribute('aria-pressed',String(recipe.fill===b.dataset.fill));
    control('undo').disabled=!past.length;
    control('redo').disabled=!future.length;
    control('up').disabled=index===0;
    control('down').disabled=index===recipe.rows.length-1;
    control('remove').disabled=recipe.rows.length===1;
    for(const [k] of actions){
      control(k).setAttribute('aria-pressed',String(mode===k));
      control(k).disabled=k!=='replace'&&recipe.rows.length>=maxRows;
    }
    for(const b of root.querySelectorAll('[data-choice]')){
      b.setAttribute('aria-pressed',String(mode==='replace'&&b.dataset.choice===recipe.rows[index]));
      b.setAttribute('aria-label',actions.find(([k])=>k===mode)[1]+' · '+b.dataset.choice);
    }
  }
  function update(reset=false){
    syncSize();
    const focused=stack.contains(document.activeElement);
    stack.innerHTML=recipe.rows.map((id,i)=>`<button type="button" draggable="false" data-layer-id="${i}" aria-label="第 ${i+1} 层，${id} 号" aria-pressed="${index===i}" title="拖动排序"><span>${id}</span>${sample(id)}</button>`).join('');
    clearDrop();
    reveal();
    if(focused&&stack.children[index])stack.children[index].focus({preventScroll:true});
    controls();stage.draw(reset);
  }
  function reveal(){
    const selected=stack.children[index];
    if(!selected)return;
    const offset=selected.offsetTop-stack.scrollTop;
    if(offset<0)stack.scrollTop=selected.offsetTop;
    else if(offset+selected.offsetHeight>stack.clientHeight)stack.scrollTop+=offset+selected.offsetHeight-stack.clientHeight;
  }
  const resize=new ResizeObserver(reveal);
  resize.observe(stack);
  signal.addEventListener('abort',()=>resize.disconnect(),{once:true});
  function select(i){index=i;mode='replace';update()}
  function remember(state){
    past.push(state);if(past.length>80)past.shift();future.length=0;
  }
  function history(redo){
    const source=redo?future:past;
    if(!source.length)return;
    (redo?past:future).push(read());
    ({recipe,index}=source.pop());mode='replace';update(true);
  }
  let editing=null,sizing=null;
  function resizeStage(next,phase,startRecipe){
    if(phase==='move'){
      if(!sizing)sizing={state:{recipe:startRecipe,index}};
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
    else recipe=resizeRibbon(recipe,{width:Math.round(input.valueAsNumber*10)});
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
    stage.insertion(null);
    stack.style.paddingBottom='';
    for(const row of stack.children){
      row.style.transform='';
      row.style.visibility='';
    }
    drag?.ghost?.remove();
    drag?.source?.classList.remove('is-dragging');
  }
  function endDrag(commit){
    if(!drag)return;
    const {moved,from,to,id,pointer}=drag;
    clearDrop();drag=null;
    if(work.hasPointerCapture(pointer))work.releasePointerCapture(pointer);
    if(!moved)return;
    skipClick=true;
    setTimeout(()=>skipClick=false,0);
    if(!commit||to==null||from===to)return;
    try{
      const next=from==null?insertRow(recipe,to,id):moveRow(recipe,from,to);
      remember(read());({recipe,index}=next);mode='replace';update(from==null);
    }catch(err){message(err.message,true)}
  }
  function reserve(to){
    const step=drag.step;
    stack.style.paddingBottom=drag.from==null&&to!=null?step+'px':'';
    for(const [i,row] of [...stack.children].entries()){
      const hidden=i===drag.from&&to!=null;
      row.style.visibility=hidden?'hidden':'';
      let slot=i;
      if(to!=null){
        if(i>drag.from)slot--;
        if(slot>=to)slot++;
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
    }else if(e.target===canvas&&!e.shiftKey){
      item=stage.rowAt(e.clientX,e.clientY);
      if(item)e.stopPropagation();
    }
    if(!item)return;
    const rect=source?.getBoundingClientRect();
    drag={...item,source,pointer:e.pointerId,x:e.clientX,y:e.clientY,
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
        ghost.innerHTML=sample(drag.id);
        ghost.style.width=stack.clientWidth+'px';
        drag.grabX=(drag.x-rect.left)/rect.width*stack.clientWidth;
        drag.ghost=ghost;work.append(ghost);
        drag.source.classList.add('is-dragging');
      }
    }
    if(drag.ghost)drag.ghost.style.transform=`translate3d(${x-drag.grabX}px,${y-drag.grab*34}px,0)`;
    const rect=stack.getBoundingClientRect(),board=canvas.getBoundingClientRect();
    const count=recipe.rows.length-(drag.from==null?0:1);
    if(x>=board.left&&x<=board.right&&y>=board.top&&y<=board.bottom){
      drag.to=stage.insertion(drag,y);
    }else if(drag.source&&x>=rect.left-6&&x<=rect.right+6&&y>=rect.top-10&&y<=rect.bottom+12){
      stage.insertion(null);
      if(y<rect.top+12)stack.scrollTop-=6;
      if(y>rect.bottom-12)stack.scrollTop+=6;
      const center=y-rect.top+stack.scrollTop+(drag.from==null?0:(.5-drag.grab)*34);
      drag.to=Math.max(0,Math.min(count,drag.from==null?Math.round(center/drag.step):Math.floor(center/drag.step)));
    }else{
      stage.insertion(null);drag.to=null;
    }
    reserve(drag.to);
  },{signal});
  window.addEventListener('pointerup',e=>{
    if(!drag||drag.pointer!==e.pointerId)return;
    const item=drag;
    endDrag(true);
    if(!item.source&&!item.moved)select(item.from);
  },{signal});
  for(const type of ['pointercancel','blur'])window.addEventListener(type,()=>endDrag(false),{signal});
  signal.addEventListener('abort',()=>{drag?.ghost?.remove();drag=null},{once:true});
  function save(){
    nameDrawing(root,signal,saved?.name||'白俄罗斯织带 '+recipe.rows.join('·').slice(0,88),name=>{
      saved=shelf.put({id:saved?.name===name?saved.id:undefined,name,kind:'drawing',payload:parseRibbon(recipe)});
      window.history.replaceState(null,'','#/experience/ribbon?drawing='+encodeURIComponent(saved.id));
      message('已存入抽屉');
    });
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||b.disabled)return;
    if(skipClick)return;
    const {rb,choice,layerId,fill}=b.dataset;
    if(fill){
      if(recipe.fill!==fill){remember(read());recipe={...recipe,fill};controls();stage.draw()}
      return;
    }
    if(layerId!==undefined)return select(+layerId);
    if(actions.some(([k])=>k===rb)){mode=rb;controls();return}
    if(choice||['up','down','remove'].includes(rb)){
      if(choice&&mode==='replace'&&recipe.rows[index]===choice)return;
      const next=changeRow(recipe,index,choice?mode:rb,choice);
      remember(read());({recipe,index}=next);mode='replace';return update(true);
    }
    if(rb==='undo'||rb==='redo')history(rb==='redo');
    if(rb==='in'||rb==='out')stage.magnify(rb==='in'?1.5:1/1.5);
    if(rb==='fit')stage.fit();
    if(rb==='save')save();
    if(rb==='export')download((saved?.name||'白俄罗斯织带')+'.svg',ribbonSvg(recipe),'image/svg+xml');
  },{signal});
  window.addEventListener('keydown',e=>{
    if(drag){if(e.key==='Escape')endDrag(false);return}
    if(!(e.metaKey||e.ctrlKey)||root.querySelector('dialog[open]'))return;
    const k=e.key.toLowerCase();
    if(k==='s'){e.preventDefault();length.blur();width.blur();save()}
    if(!e.target.matches('input')&&['z','y'].includes(k)){e.preventDefault();history(k==='y'||e.shiftKey)}
  },{signal});
  signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
  update(true);
  if(warning)message(warning,true);
}
