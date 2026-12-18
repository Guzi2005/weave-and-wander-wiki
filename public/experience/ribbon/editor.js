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
  const past=[],future=[];
  const read=()=>({recipe,index});
  const message=(text,error=false)=>{
    clearTimeout(timer);notice(text,error);timer=setTimeout(()=>notice(''),2800);
  };
  frame(`<main class="rb-work">
    <div class="rb-view">
      <canvas aria-label="织带预览，拖动边缘调整长宽，点击选择层"></canvas>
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
      <div class="rb-heading"><h2>拼接</h2>
        ${button('up','上移',toolIcon('ArrowUp'))}${button('down','下移',toolIcon('ArrowDown'))}${button('remove','移除',toolIcon('Trash2'))}
      </div>
      <div class="rb-stack" role="group" aria-label="从上到下，可拖动排序"></div>
      <div class="rb-heading"><h2>白俄罗斯织带</h2><a href="${ribbonEntry}" title="查看技艺条目" aria-label="查看技艺条目">${lineIcon('book-2')}</a></div>
      <div class="rb-mode">${actions.map(([k,v])=>button(k,v,v)).join('')}</div>
      <div class="rb-samples" aria-label="织带样本，点击应用或拖入拼接">${bands.map(b=>`<button type="button" draggable="true" data-choice="${b.id}" title="拖入拼接，或点击应用"><span>${b.id}</span>${sample(b.id)}</button>`).join('')}</div>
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
    stack.innerHTML=recipe.rows.map((id,i)=>`<button type="button" draggable="true" data-layer-id="${i}" aria-label="第 ${i+1} 层，${id} 号" aria-pressed="${index===i}" title="拖动排序"><span>${id}</span>${sample(id)}</button>`).join('');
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
  let drag=null,dropLine=null;
  function clearDrop(){
    stage.insertion(null);
    stack.classList.remove('is-drop');
    delete stack.dataset.drop;
    if(dropLine){dropLine.remove();dropLine=null;}
    for(const el of root.querySelectorAll('.is-dragging'))el.classList.remove('is-dragging');
  }
  function dropIndex(clientY){
    const rows=[...stack.querySelectorAll('[data-layer-id]')];
    let i=0;
    for(const row of rows){
      const rect=row.getBoundingClientRect();
      if(clientY>rect.top+rect.height/2)i++;
    }
    return i;
  }
  function showDrop(i){
    const rows=[...stack.querySelectorAll('[data-layer-id]')];
    if(!dropLine||!dropLine.isConnected){
      dropLine=document.createElement('i');
      dropLine.className='rb-drop';
      dropLine.setAttribute('aria-hidden','true');
    }
    stack.append(dropLine);
    const gap=parseFloat(getComputedStyle(stack).rowGap)||0;
    let top=0;
    if(i>=rows.length){
      const last=rows[rows.length-1];
      top=last?last.offsetTop+last.offsetHeight+gap/2:0;
    }else{
      top=rows[i].offsetTop-gap/2;
    }
    dropLine.style.top=Math.max(0,top-1)+'px';
    stack.dataset.drop=String(i);
    stack.classList.add('is-drop');
  }
  root.addEventListener('dragstart',e=>{
    const b=e.target.closest('button[data-choice],button[data-layer-id]');
    if(!b||b.disabled)return;
    const from=b.dataset.layerId;
    drag=from!==undefined?{source:'layer',from:+from,id:recipe.rows[+from]}:{source:'sample',id:b.dataset.choice};
    b.classList.add('is-dragging');
    if(e.dataTransfer){
      e.dataTransfer.setData('text/plain',drag.source==='sample'?'ribbon-sample:'+drag.id:'ribbon-row:'+drag.from);
      e.dataTransfer.effectAllowed=drag.source==='layer'?'move':'copy';
    }
  },{signal});
  root.addEventListener('dragend',()=>{drag=null;clearDrop()},{signal});
  for(const target of [canvas,stack]){
    const position=y=>target===canvas?stage.insertion(y):dropIndex(y);
    target.addEventListener('dragover',e=>{
      if(!drag)return;
      if(drag.source==='sample'&&recipe.rows.length>=maxRows)return;
      e.preventDefault();
      if(e.dataTransfer)e.dataTransfer.dropEffect=drag.source==='layer'?'move':'copy';
      showDrop(position(e.clientY));
    },{signal});
    target.addEventListener('dragleave',e=>{if(!target.contains(e.relatedTarget))clearDrop()},{signal});
    target.addEventListener('drop',e=>{
      if(!drag)return;
      e.preventDefault();
      const source=drag,to=position(e.clientY);
      drag=null;clearDrop();
      try{
        if(source.source==='sample'){
          if(recipe.rows.length>=maxRows)throw Error('最多拼接 '+maxRows+' 层');
          const next=insertRow(recipe,to,source.id);
          remember(read());({recipe,index}=next);mode='replace';update(true);
        }else{
          const final=to>source.from?to-1:to;
          if(final===source.from)return;
          const next=moveRow(recipe,source.from,final);
          remember(read());({recipe,index}=next);mode='replace';update(true);
        }
      }catch(err){message(err.message,true)}
    },{signal});
  }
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
    const {rb,choice,layerId}=b.dataset;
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
    if(!(e.metaKey||e.ctrlKey)||root.querySelector('dialog[open]'))return;
    const k=e.key.toLowerCase();
    if(k==='s'){e.preventDefault();length.blur();width.blur();save()}
    if(!e.target.matches('input')&&['z','y'].includes(k)){e.preventDefault();history(k==='y'||e.shiftKey)}
  },{signal});
  signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
  update(true);
  if(warning)message(warning,true);
}
