import {SHAPES,PRESETS,MATERIAL_PRESETS,MAX_LENGTH,MAX_BEADS,minimumLength,makePreset,parseStrand,strandDrawing} from './model.js';
import {mountBeadDrag} from './drag.js';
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
  let state={strand,name,tray,selected:-1,slot:'free'};
  const past=[],future=[];
  let page='detail',liveSize=null,renderedMaterial,renderedFree;
  let view={yaw:0,pitch:PITCH},ringFrame=0,renderedStrand,renderedView,renderedTray;
  frame(studioMarkup());
  const ui=root.querySelector('.bead-studio'),get=s=>ui.querySelector(s);
  const ring=get('[data-ring]'),stage=get('.bead-board-center'),sizeInput=get('[data-bead-field=size]');
  const action=key=>get(`[data-bead-action="${key}"]`);
  let cameraDialog;
  function tryOn(){
    if(cameraDialog||!state.strand.beads.length)return;
    const dialog=document.createElement('dialog'),camera=document.createElement('iframe');
    cameraDialog=dialog;dialog.className='bead-camera-dialog';
    camera.title='手串试戴';camera.allow='camera';camera.src='/experience/beads/try-on/';
    dialog.setAttribute('aria-label',camera.title);
    const events=new AbortController();
    function close(){
      events.abort();signal.removeEventListener('abort',close);
      dialog.close();dialog.remove();cameraDialog=null;
    }
    window.addEventListener('message',event=>{
      if(event.origin!==location.origin||event.source!==camera.contentWindow)return;
      if(event.data==='beads:ready')camera.contentWindow.postMessage({type:'beads:strand',strand:state.strand},location.origin);
      if(event.data==='beads:close')close();
    },{signal:events.signal});
    signal.addEventListener('abort',close,{once:true});
    dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
    dialog.append(camera);document.body.append(dialog);dialog.showModal();
  }
  const currentSlot=()=>state.tray.find(s=>s.key===state.slot);
  const free=()=>state.tray[0].bead;
  const placed=()=>state.selected>=0;
  const brush=()=>placed()?state.strand.beads[state.selected]:free();
  const freeTray=bead=>state.tray.map(s=>s.key==='free'?{...s,bead:{...bead}}:s);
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
      ring.querySelector('[data-selected]')?.removeAttribute('data-selected');
      ring.querySelector(`[data-ring-bead="${selected}"]`)?.setAttribute('data-selected','');
    }
  }
  function draw(typing=false){
    drawRing();
    const {beads,length}=state.strand,bead=brush(),slot=placed()?null:currentSlot();
    action('try-on').disabled=!beads.length;
    if(renderedFree!==free()){
      action('free').innerHTML=stamp(free(),'free-preview',Math.min(1.2,.56+free().size/35));renderedFree=free();
    }
    const label=placed()?'用自由珠替换选中珠子':'添加自由珠';
    action('free').title=label;action('free').setAttribute('aria-label',label);
    action('free').setAttribute('aria-pressed',String(!placed()));
    if(renderedTray!==state.tray){
      // The free slot changes during editing but is not a tray tile.
      if(!renderedTray||renderedTray.length!==state.tray.length||state.tray.some((s,i)=>i>0&&s!==renderedTray[i]))
        get('[data-tray-groups]').innerHTML=trayGroups(state.tray);
      renderedTray=state.tray;
    }
    ui.querySelectorAll('[data-slot]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.slot===state.slot)));
    if(renderedMaterial!==bead.material){
      get('[data-classics]').innerHTML=MATERIAL_PRESETS[bead.material].map(({name,bead},i)=>
        `<button data-classic="${i}">${stamp(bead,'classic-'+i)}<span>${name}</span></button>`).join('');
      renderedMaterial=bead.material;
    }
    get('[data-reading]').textContent=length+' cm';get('[data-count]').textContent=beads.length+' 颗珠子';
    get('[data-bead-name]').value=state.name;get('[data-bead-length]').value=length;
    get('[data-length-note]').textContent=beads.length?`当前排珠至少需要 ${minimumLength(beads)} cm 线长`:'空白串线';
    get('[data-detail-title]').textContent=SHAPES[bead.shape==='facet'?'round':bead.shape];
    get('[data-shape-name]').textContent=SHAPES[bead.shape==='facet'?'round':bead.shape];
    get('[data-faceted]').checked=bead.faceted??(bead.shape==='facet');
    get('[data-size-range]').value=bead.size;
    get('[data-color-picker]').value=bead.color;
    get('[data-specimen]').innerHTML=stamp(bead,'bead-specimen',bead.size/21);
    get('.bead-slot-name').hidden=!slot?.key.startsWith('custom-');
    get('[data-slot-name]').value=slot?.name??'';
    if(!typing)sizeInput.value=bead.size;
    get('[data-bead-field=color]').value=bead.color;
    ui.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.value===(b.dataset.choice==='shape'&&bead.shape==='facet'?'round':bead[b.dataset.choice]))));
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
  function useFree(){
    const beads=state.strand.beads.slice();
    if(placed())beads[state.selected]={...free()};else beads.push({...free()});
    const strand=fit(beads);if(strand)apply({strand});
  }
  function setBrush(bead,typing=false){
    const patch={};
    if(placed()){
      const beads=state.strand.beads.slice();beads[state.selected]=bead;
      patch.strand=fit(beads,typing?liveSize.length:state.strand.length);
      if(!patch.strand)return;
    }else{
      patch.tray=freeTray(bead);
      patch.slot='free';
    }
    apply(patch,{record:!typing||!liveSize.recorded,typing});
    if(typing)liveSize.recorded=true;
  }
  function edit(field,value,typing=false){
    const prev=brush();if(prev[field]===value)return;
    const bead={...prev,[field]:value};
    if(prev.shape==='facet'){
      if(field!=='shape')bead.shape='round';
      if(field!=='faceted')bead.faceted=prev.faceted??true;
    }
    setBrush(bead,typing);
  }
  function move(from,to){
    if(to<0||from===to||to>=state.strand.beads.length)return;
    const beads=state.strand.beads.slice();beads.splice(to,0,...beads.splice(from,1));
    apply({strand:{...state.strand,beads},selected:to});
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
  const slider=get('[data-size-range]');
  slider.addEventListener('input',()=>{
    liveSize??={length:state.strand.length,recorded:false};
    edit('size',slider.valueAsNumber,true);sizeInput.value=brush().size;
  },{signal});
  slider.addEventListener('change',()=>{liveSize=null;},{signal});
  ui.addEventListener('change',({target})=>{
    if(target.matches('[data-faceted]'))return edit('faceted',target.checked);
    if(target.matches('[data-color-picker]'))return edit('color',target.value);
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
    gestures.cancel();
    if(b.dataset.page){showPage(page===b.dataset.page?null:b.dataset.page);return;}
    if(b.dataset.slot){
      const s=state.tray.find(s=>s.key===b.dataset.slot);
      apply({tray:freeTray(s.bead),slot:s.key});
      if(!placed())showPage('detail');
      return;
    }
    if(b.dataset.classic!==undefined)return setBrush({...MATERIAL_PRESETS[brush().material][Number(b.dataset.classic)].bead});
    if(b.dataset.choice)return edit(b.dataset.choice,b.value);
    if(b.dataset.step)return edit('size',clamp(Number((brush().size+Number(b.dataset.step)).toFixed(1)),2,24));
    if(b.dataset.beadColor)return edit('color',b.dataset.beadColor);
    if(b.dataset.beadPreset!==undefined){
      const key=b.dataset.beadPreset,empty=key==='empty';
      apply({strand:empty?{...state.strand,beads:[]}:makePreset(+key),selected:-1,
        name:id?state.name:empty?'我的串珠':PRESETS[+key].name,slot:'free'});return;
    }
    switch(b.dataset.beadAction){
      case 'try-on':tryOn();break;
      case 'undo':history(false);break;
      case 'redo':history(true);break;
      case 'collapse':showPage(null);break;
      case 'free':useFree();break;
      case 'reset-view':view={yaw:0,pitch:PITCH};drawRing();break;
      case 'collect':{
        const key='custom-'+crypto.randomUUID(),bead={...brush()};
        const name=SHAPES[bead.shape]+' · '+bead.size+' mm';
        apply({tray:[...freeTray(bead),{key,name,bead}],slot:key});
        showPage('tray');break;
      }
      case 'remove':{
        if(placed()){
          const beads=state.strand.beads.filter((_,i)=>i!==state.selected);
          apply({strand:{...state.strand,beads},selected:-1,slot:'free'});
        }else if(state.slot?.startsWith('custom-')){
          apply({tray:state.tray.filter(s=>s.key!==state.slot),slot:'free'});
        }
        break;
      }
      case 'save':
        try{id=shelf.put({id,kind:'drawing',name:state.name,payload:parseStrand(state.strand)}).id;notice('串珠图纸已保存到本机素材柜。');}
        catch(error){notice(error.message,true);}break;
    }
  },{signal});
  document.addEventListener('keydown',event=>{
    if(cameraDialog||event.defaultPrevented||event.isComposing)return;
    if(event.key==='Escape'&&gestures.cancel()){event.preventDefault();return;}
    if(event.key==='Escape'&&page){showPage(null);return;}
    if(event.target!==sizeInput&&event.target.closest?.('input,textarea,[contenteditable=true]'))return;
    const key=event.key.toLowerCase();
    if((event.ctrlKey||event.metaKey)&&!event.altKey&&(key==='z'||key==='y')){
      event.preventDefault();gestures.cancel();history(key==='y'||event.shiftKey);
    }
  },{signal});
  ring.addEventListener('keydown',event=>{
    if(state.selected<0||!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();
    gestures.cancel();
    const count=state.strand.beads.length,next=(state.selected+(event.key==='ArrowRight'?1:-1)+count)%count;
    if(event.shiftKey)move(state.selected,next);
    else apply({selected:next},{record:false});
  },{signal});
  const gestures=mountBeadDrag({ui,ring,stage,signal,notice,
    context:()=>({strand:state.strand,selected:state.selected,free:free(),view}),
    select:index=>apply({selected:index},{record:false}),
    edit:()=>showPage('detail'),
    restore(){renderedStrand=null;drawRing();},
    rotate(index,angle,record){
      const degrees=((angle%360)+360)%360;
      if(index<0){apply({tray:freeTray({...free(),angle:degrees}),slot:'free'},{record});return;}
      const beads=state.strand.beads.slice();beads[index]={...beads[index],angle:degrees};
      apply({strand:{...state.strand,beads}},{record});
    },
    commit(strand,selected,previewView,changedOrder){
      view=previewView;renderedStrand=null;
      apply({strand,selected},{record:changedOrder});
    },
    orbit(start,dx,dy){
      view={yaw:start.yaw+dx*2*Math.PI/Math.max(100,stage.clientWidth),
        pitch:clamp(start.pitch+dy*Math.PI/Math.max(100,stage.clientHeight),-1.38,1.38)};
      if(!ringFrame)ringFrame=requestAnimationFrame(()=>{ringFrame=0;drawRing();});
    },
  });
  signal.addEventListener('abort',()=>cancelAnimationFrame(ringFrame),{once:true});
  showPage(page);draw();
  if(trayError)notice('本机珠盘暂不可读，已显示初始样珠。',true);
}
