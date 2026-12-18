import {bands,bandImage,changeRow,maxLength,maxRows,parseRibbon,ribbonEntry,ribbonPreset,ribbonSvg} from './model.js';
import {ribbonStage} from './stage.js';
import {nameDrawing} from '../drawing-name.js';
import {toolIcon} from '../skirt-controls.js';
import {lineIcon} from '../../library/line-icons.js';

const button=(key,label,icon)=>`<button type="button" data-rb="${key}" title="${label}" aria-label="${label}">${icon}</button>`;
const actions=[['replace','替换'],['above','接在上方'],['below','接在下方']];
const preview=new Map(bands.map(b=>[b.id,bandImage(b.id,Math.ceil(b.height*6.5))]));
const sample=id=>`<img draggable="false" src="${preview.get(id)}" alt="">`;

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
      <canvas aria-label="织带预览"></canvas>
      <div class="rb-viewtools">
        <a href="${ribbonEntry}">白俄罗斯织带</a>
        <div>${button('out','缩小','−')}${button('fit','显示全部','全览')}${button('in','放大','＋')}</div>
      </div>
    </div>
    <aside>
      <label class="rb-length">长度<input aria-label="长度（厘米）" type="number" min="0.1" max="${maxLength/10}" step="0.1" inputmode="decimal" required>厘米</label>
      <div class="rb-heading"><h2>拼接</h2>
        ${button('up','上移',toolIcon('ArrowUp'))}${button('down','下移',toolIcon('ArrowDown'))}${button('remove','移除',toolIcon('Trash2'))}
      </div>
      <div class="rb-stack" role="group" aria-label="从上到下"></div>
      <div class="rb-heading"><h2>白俄罗斯织带</h2><a href="${ribbonEntry}" title="查看技艺条目" aria-label="查看技艺条目">${lineIcon('book-2')}</a></div>
      <div class="rb-mode">${actions.map(([k,v])=>button(k,v,v)).join('')}</div>
      <div class="rb-samples">${bands.map(b=>`<button data-choice="${b.id}"><span>${b.id}</span>${sample(b.id)}</button>`).join('')}</div>
    </aside>
  </main>`);
  const length=q('.rb-length input'),stack=q('.rb-stack');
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
  const stage=ribbonStage(q('.rb-view canvas'),read,select,signal);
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
    length.value=recipe.length/10;
    const focused=stack.contains(document.activeElement);
    stack.innerHTML=recipe.rows.map((id,i)=>`<button data-layer-id="${i}" aria-label="第 ${i+1} 层，${id} 号" aria-pressed="${index===i}"><span>${id}</span>${sample(id)}</button>`).join('');
    reveal();
    if(focused)stack.children[index].focus({preventScroll:true});
    controls();stage.draw(reset);
  }
  function reveal(){
    const selected=stack.children[index];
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
  let editing;
  length.addEventListener('input',()=>{
    if(!length.validity.valid)return;
    editing??=read();
    recipe={...recipe,length:Math.round(length.valueAsNumber*10)};
    stage.draw(true);
  },{signal});
  function finish(){
    if(!length.validity.valid){
      if(editing)recipe=editing.recipe;
      stage.draw(true);
      message('长度范围为 0.1 至 100000 厘米，精确到毫米',true);
    }
    length.value=recipe.length/10;
    if(editing&&editing.recipe.length!==recipe.length)remember(editing);
    editing=null;controls();
  }
  length.addEventListener('change',finish,{signal});
  length.addEventListener('blur',()=>{if(editing||!length.validity.valid)finish()},{signal});
  length.addEventListener('keydown',e=>{if(e.key==='Enter')length.blur()},{signal});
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
    if(k==='s'){e.preventDefault();length.blur();save()}
    if(!e.target.matches('input')&&['z','y'].includes(k)){e.preventDefault();history(k==='y'||e.shiftKey)}
  },{signal});
  signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
  update(true);
  if(warning)message(warning,true);
}
