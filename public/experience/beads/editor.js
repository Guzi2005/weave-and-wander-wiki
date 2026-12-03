import {SHAPES,PRESETS,MAX_LENGTH,MAX_BEADS,minimumLength,makePreset,parseStrand,strandDrawing,strandLayout} from './model.js';
import {PITCH} from './facets.js';
import {defaultTray,readTray,saveTray} from './tray.js';
import {pages,studioMarkup,trayGroups,stamp} from './controls.js';

const presetDrawings=PRESETS.map((_,i)=>JSON.stringify(makePreset(i)));
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function mountBeads({root,frame,shelf,drawing,signal,notice}){
  let strand=makePreset(0),name=PRESETS[0].name,id,tray;
  if(drawing){
    try{
      const entry=shelf.list().find(row=>row.id===drawing);
      if(!entry)throw Error('素材柜中找不到这份串珠图纸。');
      strand=parseStrand(entry.payload);name=entry.name;id=entry.id;
    }catch(error){frame('<a href="#/experience/beads">新建串珠图纸</a>');notice(error.message,true);return;}
  }
  let trayError=false;
  try{tray=readTray(localStorage);}catch{tray=defaultTray();trayError=true;}
  // Separate the insertion point from the sample being edited. Linked edits affect only the last copy.
  let state={strand,name,tray,selected:strand.beads.length?0:-1,slot:strand.beads.length?null:'free',linked:false};
  const past=[],future=[];
  let page='tray',pickOnly=false,liveSize=null;
  let view={yaw:0,pitch:PITCH},ringFrame=0,renderedStrand,renderedView,renderedTray;
  frame(studioMarkup());
  const ui=root.querySelector('.bead-studio'),get=s=>ui.querySelector(s);
  const ring=get('[data-ring]'),stage=get('.bead-board-center'),sizeInput=get('[data-bead-field=size]');
  const action=key=>get(`[data-bead-action="${key}"]`);
  const currentSlot=()=>state.tray.find(s=>s.key===state.slot);
  const brush=()=>currentSlot()?.bead??state.strand.beads[state.selected]??state.tray[0].bead;
  const placed=()=>state.selected>=0&&(!state.slot||state.linked);
  function apply(patch,{record=true,typing=false}={}){
    if(record){past.push(state);if(past.length>60)past.shift();future.length=0;}
    const old=state;
    state={...state,...patch};
    notice('');
    if(old.tray!==state.tray){
      try{saveTray(localStorage,old.tray,state.tray);}
      catch{notice('本次珠盘修改只保存在当前页面，浏览器存储不可用。',true);}
    }
    draw(typing);
  }
  function history(redo){
    liveSize=null;
    const from=redo?future:past,to=redo?past:future;
    if(!from.length)return;
    to.push(state);apply(from.pop(),{record:false});
  }
  function showPage(next){
    page=next;
    ui.classList.toggle('bead-open',!!page);
    get('.bead-panel').hidden=!page;
    get('[data-panel-title]').textContent=pages[page]?.[0]??'';
    ui.querySelectorAll('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==page);
    ui.querySelectorAll('[data-page]').forEach(b=>b.setAttribute('aria-expanded',String(b.dataset.page===page)));
    get('.bead-panel-scroll').scrollTop=0;
  }
  function drawRing(){
    const selected=placed()?state.selected:-1;
    if(renderedStrand!==state.strand||renderedView!==view){
      ring.innerHTML=strandDrawing(state.strand,{prefix:'bead-ring',interactive:true,selected,...view});
      renderedStrand=state.strand;renderedView=view;
    }else{
      ring.querySelector('.bead-pointer:not([visibility=hidden])')?.setAttribute('visibility','hidden');
      ring.querySelector(`[data-ring-bead="${selected}"] .bead-pointer`)?.removeAttribute('visibility');
    }
  }
  function draw(typing=false){
    drawRing();
    const {beads,length}=state.strand,bead=brush(),slot=currentSlot();
    if(renderedTray!==state.tray){
      get('[data-tray-groups]').innerHTML=trayGroups(state.tray);renderedTray=state.tray;
    }
    ui.querySelectorAll('[data-slot]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.slot===state.slot)));
    get('[data-tray-hint]').textContent=pickOnly?'点选要修改的样珠':'点一颗，串入一颗';
    action('pick-slot').setAttribute('aria-pressed',String(pickOnly));
    get('[data-reading]').textContent=length+' cm';get('[data-count]').textContent=beads.length+' 颗珠子';
    get('[data-bead-name]').value=state.name;get('[data-bead-length]').value=length;
    get('[data-length-note]').textContent=beads.length?`当前排珠至少需要 ${minimumLength(beads)} cm 线长`:'可从珠盘串入第一颗珠子';
    get('[data-detail-title]').textContent=slot?.name??SHAPES[bead.shape];
    get('[data-detail-index]').textContent=state.linked?`第 ${state.selected+1} 颗 · 同步至珠盘`:slot?'珠盘样珠':`第 ${state.selected+1} / ${beads.length} 颗`;
    get('[data-specimen]').innerHTML=stamp(bead,'bead-specimen',bead.size/21);
    get('.bead-slot-name').hidden=!slot?.key.startsWith('custom-');
    get('[data-slot-name]').value=slot?.name??'';
    if(!typing)sizeInput.value=bead.size;
    get('[data-bead-field=color]').value=bead.color;
    ui.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.value===bead[b.dataset.choice])));
    ui.querySelectorAll('[data-bead-color]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.beadColor===bead.color)));
    const preset=beads.length?String(presetDrawings.indexOf(JSON.stringify(state.strand))):'empty';
    ui.querySelectorAll('[data-bead-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.beadPreset===preset)));
    action('undo').disabled=!past.length;action('redo').disabled=!future.length;
    action('remove').hidden=!placed()&&!slot?.key.startsWith('custom-');
    action('remove').textContent=placed()?'移除珠子':'移出珠盘';
    ui.querySelector('[data-step="-0.1"]').disabled=bead.size<=2;
    ui.querySelector('[data-step="0.1"]').disabled=bead.size>=24;
  }
  function fit(beads,length=state.strand.length){
    const required=Math.max(length,minimumLength(beads));
    if(beads.length>MAX_BEADS||required>MAX_LENGTH){
      notice(`每串最多 ${MAX_BEADS} 颗，线长上限 ${MAX_LENGTH} cm。`,true);return null;
    }
    return {...state.strand,beads,length:required};
  }
  function insert(bead,slot=null){
    const beads=state.strand.beads.slice(), selected=state.selected+1;
    beads.splice(selected,0,{...bead});
    const next=fit(beads);if(!next)return;
    apply({strand:next,selected,slot,linked:!!slot});
  }
  function edit(field,value,typing=false){
    if(brush()[field]===value)return;
    const bead={...brush(),[field]:value},patch={};
    if(placed()){
      const beads=state.strand.beads.slice();beads[state.selected]=bead;
      const next=fit(beads,typing?liveSize.length:state.strand.length);
      if(!next)return;
      patch.strand=next;
    }
    if(state.slot)patch.tray=state.tray.map(s=>s.key===state.slot?{...s,bead}:s);
    apply(patch,{record:!typing||!liveSize.recorded,typing});
    if(typing)liveSize.recorded=true;
  }
  function move(from,to){
    if(to<0||from===to||to>=state.strand.beads.length)return;
    const beads=state.strand.beads.slice();beads.splice(to,0,...beads.splice(from,1));
    apply({strand:{...state.strand,beads},selected:to,slot:null,linked:false});
  }
  sizeInput.addEventListener('input',()=>{
    liveSize??={length:state.strand.length,recorded:false};
    if(sizeInput.value!==''&&sizeInput.validity.valid)edit('size',sizeInput.valueAsNumber,true);
  },{signal});
  sizeInput.addEventListener('blur',()=>{
    liveSize=null;
    if(!sizeInput.value||!sizeInput.validity.valid)notice('珠径可设为 2 至 24 mm，精确到 0.1 mm。',true);
    sizeInput.value=brush().size;
  },{signal});
  ui.addEventListener('change',({target})=>{
    if(target===sizeInput)return;
    if(target.matches('[data-bead-length]')){
      const value=target.valueAsNumber,min=minimumLength(state.strand.beads);
      if(!target.validity.valid||!Number.isFinite(value)||value<min){
        notice(`请输入 ${min} 至 ${MAX_LENGTH} cm 的线长。`,true);target.value=state.strand.length;return;
      }
      if(value!==state.strand.length)apply({strand:{...state.strand,length:value}});
    }else if(target.matches('[data-bead-name]')){
      if(target.value.trim()!==state.name)apply({name:target.value.trim()});
    }else if(target.matches('[data-slot-name]')){
      const name=target.value.trim().slice(0,40);
      if(name&&name!==currentSlot()?.name)apply({tray:state.tray.map(s=>s.key===state.slot?{...s,name}:s)});
      else target.value=currentSlot()?.name??'';
    }else if(target.matches('[data-bead-field=color]')){
      let hex=target.value.trim().replace(/^#/,'').toLowerCase();
      if(/^[0-9a-f]{3}$/.test(hex))hex=hex.replace(/./g,c=>c+c);
      if(!/^[0-9a-f]{6}$/.test(hex)){notice('请输入三位或六位十六进制颜色。',true);target.value=brush().color;return;}
      target.value='#'+hex;edit('color',target.value);
    }
  },{signal});
  ui.addEventListener('click',event=>{
    const b=event.target.closest('button');if(!b)return;
    if(b.dataset.page){showPage(page===b.dataset.page?null:b.dataset.page);return;}
    if(b.dataset.slot){
      const s=state.tray.find(s=>s.key===b.dataset.slot);
      if(pickOnly){pickOnly=false;apply({slot:s.key,linked:false},{record:false});showPage('detail');}
      else insert(s.bead,s.key);
      return;
    }
    if(b.dataset.choice)return edit(b.dataset.choice,b.value);
    if(b.dataset.step)return edit('size',clamp(Number((brush().size+Number(b.dataset.step)).toFixed(1)),2,24));
    if(b.dataset.beadColor)return edit('color',b.dataset.beadColor);
    if(b.dataset.beadPreset!==undefined){
      const key=b.dataset.beadPreset,empty=key==='empty';
      apply({strand:empty?{...state.strand,beads:[]}:makePreset(+key),selected:empty?-1:0,
        name:id?state.name:empty?'我的串珠':PRESETS[+key].name,slot:empty?'free':null,linked:false});return;
    }
    switch(b.dataset.beadAction){
      case 'undo':history(false);break;
      case 'redo':history(true);break;
      case 'collapse':showPage(null);break;
      case 'pick-slot':pickOnly=!pickOnly;draw();break;
      case 'reset-view':view={yaw:0,pitch:PITCH};drawRing();break;
      case 'collect':{
        const key='custom-'+crypto.randomUUID(),bead={...brush()};
        const name=SHAPES[bead.shape]+' · '+bead.size+' mm';
        apply({tray:[...state.tray,{key,name,bead}],slot:key,linked:false});
        pickOnly=false;showPage('tray');break;
      }
      case 'duplicate':insert(brush(),state.slot);break;
      case 'remove':{
        if(placed()){
          const beads=state.strand.beads.filter((_,i)=>i!==state.selected);
          apply({strand:{...state.strand,beads},selected:Math.min(state.selected,beads.length-1),slot:beads.length?null:'free',linked:false});
        }else if(state.slot?.startsWith('custom-')){
          apply({tray:state.tray.filter(s=>s.key!==state.slot),slot:'free',linked:false});
        }
        break;
      }
      case 'save':
        try{id=shelf.put({id,kind:'drawing',name:state.name,payload:parseStrand(state.strand)}).id;notice('串珠图纸已保存到本机素材柜。');}
        catch(error){notice(error.message,true);}break;
    }
  },{signal});
  document.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.isComposing)return;
    if(event.key==='Escape'&&page){showPage(null);return;}
    if(event.target!==sizeInput&&event.target.closest?.('input,textarea,[contenteditable=true]'))return;
    const key=event.key.toLowerCase();
    if((event.ctrlKey||event.metaKey)&&!event.altKey&&(key==='z'||key==='y')){
      event.preventDefault();history(key==='y'||event.shiftKey);
    }
  },{signal});
  ring.addEventListener('keydown',event=>{
    if(state.selected<0||!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();
    const count=state.strand.beads.length,next=(state.selected+(event.key==='ArrowRight'?1:-1)+count)%count;
    if(event.shiftKey)move(state.selected,next);
    else apply({selected:next,slot:null,linked:false},{record:false});
  },{signal});
  let drag=null;
  stage.addEventListener('pointerdown',event=>{
    if(drag||event.button!==0)return;
    const hit=event.target.closest('[data-ring-bead]');
    const index=hit?Number(hit.dataset.ringBead):-1;
    if(hit)apply({selected:index,slot:null,linked:false},{record:false});
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,index,view};
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('bead-dragging');
  },{signal});
  function dropTarget(event){
    const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(ring.getScreenCTM().inverse());
    const {positions}=strandLayout(state.strand,view);
    let best=Infinity,nearest=-1;
    positions.forEach(({x,y},i)=>{
      const d=Math.hypot(point.x-x,point.y-y);
      if(d<best){best=d;nearest=i;}
    });
    return best<=42?nearest:-1;
  }
  function orbit(event){
    const width=Math.max(100,stage.clientWidth),height=Math.max(100,stage.clientHeight);
    view={yaw:drag.view.yaw+(event.clientX-drag.x)*2*Math.PI/width,
      pitch:clamp(drag.view.pitch+(event.clientY-drag.y)*Math.PI/height,-1.38,1.38)};
    if(!ringFrame)ringFrame=requestAnimationFrame(()=>{ringFrame=0;drawRing();});
  }
  stage.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    if(drag.index<0){orbit(event);return;}
    const target=dropTarget(event);
    ring.querySelector('.bead-target')?.classList.remove('bead-target');
    if(target>=0&&target!==drag.index)get(`[data-ring-bead="${target}"]`)?.classList.add('bead-target');
  },{signal});
  stage.addEventListener('pointerup',event=>{
    if(drag?.id!==event.pointerId)return;
    if(drag.index>=0){
      if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>5)move(drag.index,dropTarget(event));
      else showPage('detail');
    }else orbit(event);
    stage.releasePointerCapture(event.pointerId);
  },{signal});
  stage.addEventListener('lostpointercapture',()=>{
    drag=null;stage.classList.remove('bead-dragging');ring.querySelector('.bead-target')?.classList.remove('bead-target');
  },{signal});
  signal.addEventListener('abort',()=>cancelAnimationFrame(ringFrame),{once:true});
  showPage(page);draw();
  if(trayError)notice('本机珠盘暂不可读，已显示初始样珠。',true);
}
