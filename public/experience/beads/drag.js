import {instantiate} from './materials.js';
import {beadStamp} from './facets.js';
import {strandLayout,cordPath,strandPose} from './model.js';
import {beadWidth} from './mesh.js';
import {updatePose} from './recess.js';
import {preparePlacement} from './placement.js';
import {updateCordPath} from './cord.js';

const ns='http://www.w3.org/2000/svg';
export function mountBeadDrag({ui,ring,stage,signal,notice,context,select,edit,orbit,pan,zoomView,deposit,dragSample,orderScene,pickSample,restore,commit,rotate,focus,discard}){
  let draggedRight=false,drag=null,lastWheel=null,lastTap=null,suppressFreeClick=false;
  const freeButton=ui.querySelector('[data-bead-action=free]');
  const currentList=ui.querySelector('[data-current-list]');
  let suppressSampleClick=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const ghost=document.createElementNS(ns,'svg');
  ghost.classList.add('bead-ghost');ghost.setAttribute('aria-hidden','true');ghost.setAttribute('hidden','');
  ui.append(ghost);

  // The studio paints the drop target; the gesture owns only its transient state.
  const discardNode=ui.querySelector('[data-discard]');
  function clearDiscard(){
    discardNode.removeAttribute('data-visible');
    discardNode.removeAttribute('data-active');
  }
  function trackDiscard(event){
    // A valid dragged bead shows the target. Arming it needs a deliberate
    // leftward move past the painted right edge, anywhere down the strip.
    const showing=drag.discardable&&drag.moved&&(drag.mode==='move'||drag.mode==='thread');
    discardNode.toggleAttribute('data-visible',!!showing);
    const active=!!showing&&drag.travelled&&drag.x-event.clientX>=12&&
      event.clientX<=discardNode.getBoundingClientRect().right;
    discardNode.toggleAttribute('data-active',active);
    drag.discardActive=active;
    return active;
  }
  function showSampleGhost(){
    if(!drag?.sampleStock||drag.sampleGhost)return;
    const {bead,angle}=drag.sampleStock;
    drag.lifted=drag.sample;
    drag.shadow=stage.querySelector('[data-sample-shadows]').children[drag.sampleIndex];
    drag.lifted.setAttribute('opacity','0');
    drag.shadow.setAttribute('opacity','0');
    ghost.innerHTML=`<g>${beadStamp(bead,angle??.48,'bead-in-hand',drag.view.pitch,drag.view.environment)}</g>`;
    ghost.removeAttribute('data-snapped');
    ghost.removeAttribute('hidden');
    drag.sampleGhost=true;
  }
  function moveSampleGhost(event){
    if(!drag?.sampleGhost)return;
    const matrix=ghost.getScreenCTM(),child=ghost.firstElementChild;
    if(!matrix||!child)return;
    const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
    child.setAttribute('transform',`translate(${p.x} ${p.y}) scale(${drag.sampleScale??1})`);
  }
  function hideSampleGhost(){
    if(!drag?.sampleGhost)return;
    drag.lifted.removeAttribute('opacity');
    drag.shadow.removeAttribute('opacity');
    drag.sampleGhost=false;
    ghost.setAttribute('hidden','');ghost.replaceChildren();
  }

  // Coalesce high-frequency stylus and mouse events. Orbit/pan already
  // schedule their own frame. Always apply the final drop synchronously.
  let moveFrame=0,pendingMove;
  function cancelMove(){
    cancelAnimationFrame(moveFrame);moveFrame=0;pendingMove=null;
  }
  function move(event){
    if(!drag||drag.id!==event.pointerId)return;
    if((!drag.source&&!drag.sampleDrag)||drag.mode==='pan'||drag.mode==='zoom')return update(event);
    pendingMove=event;
    if(!moveFrame)moveFrame=requestAnimationFrame(()=>{
      const last=pendingMove;
      pendingMove=null;moveFrame=0;
      update(last);
    });
  }
  function clear(redraw){
    cancelMove();
    clearDiscard();
    if(!drag)return;
    const current=drag;drag=null;
    clearTimeout(current.holdTimer);
    current.lifted?.removeAttribute('opacity');
    current.shadow?.removeAttribute('opacity');
    freeButton.removeAttribute('data-held');
    if(current.capture.hasPointerCapture(current.id))current.capture.releasePointerCapture(current.id);
    ghost.setAttribute('hidden','');ghost.replaceChildren();
    stage.classList.remove('bead-dragging','bead-editing');
    if(redraw)current.sampleDrag?.cancel();
    if(current.freeMarkup!==undefined)freeButton.innerHTML=current.freeMarkup;
    else if(redraw&&(current.plan||current.previewAngle!==undefined))restore();
  }
  function start(event){
    const middle=event.button===1,right=event.button===2;
    const onFree=freeButton.contains(event.target);
    const tile=event.target.closest('[data-current-sample]');
    if(drag||event.button>2||!event.isPrimary||(!onFree&&!tile&&event.target.closest('button')))return;
    draggedRight=false;
    const {strand,view,free,board,samples,currentRows}=context();
    if(event.currentTarget===currentList){
      suppressSampleClick=false;
      if(!tile||!view.track||event.button!==0)return;
    }
    const hit=right?null:event.target.closest('[data-ring-bead]');
    const sample=event.target.matches('use[data-source^="well-stock-"]')?
      document.getElementById(event.target.dataset.source):event.target.closest('[data-board-sample]');
    const from=hit?Number(hit.dataset.ringBead):-1;
    const source=tile?currentRows[+tile.dataset.currentSample].bead:onFree?free:strand.beads[from];
    const sampleIndex=sample?+sample.dataset.boardSample:null;
    const sampleStock=sampleIndex===null?null:samples[sampleIndex];
    if(middle||right)event.preventDefault();
    lastWheel=null;suppressFreeClick=false;
    const origin=hit?new DOMPoint().matrixTransform(hit.getScreenCTM()):null;
    const offset=origin?{x:origin.x-event.clientX,y:origin.y-event.clientY}:null;
    // A vertical stroke down the middle rolls a bead. Its edges and lateral
    // strokes through the centre remain available for reordering.
    const central=!!hit&&Math.abs(offset.x)<=Math.max(2,hit.getBoundingClientRect().width*.22);
    const capture=tile??(onFree?freeButton:stage);
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,from,source,offset,onFree,capture,tile,
      central,view,strand,moved:false,leftOrigin:false,slot:from,sample,sampleIndex,sampleStock,
      discardable:!onFree&&(!!sampleStock||(from>=0&&!!source)),
      mode:right?'pan':middle?(source?'roll':'zoom'):null};
    if(sample){
      const matrix=sample.getScreenCTM();
      drag.sampleScale=matrix?Math.hypot(matrix.a,matrix.b):1;
    }
    if(hit)select(from);
    capture.setPointerCapture(event.pointerId);
    stage.classList.add('bead-dragging');
    if(!middle&&!right&&board&&(sample||onFree)){
      const press=drag;
      press.needsHold=true;
      press.holdTimer=setTimeout(()=>{
        if(drag!==press||press.moved)return;
        press.mode='thread';
        if(sample){
          press.stock=samples[+sample.dataset.boardSample];
          press.source=press.stock.bead;
          const origin=sample.getScreenCTM();
          press.offset={x:origin.e-press.x,y:origin.f-press.y};
          press.stockScale=Math.hypot(origin.a,origin.b);
          press.lifted=sample;
          press.shadow=stage.querySelector('[data-sample-shadows]').children[+sample.dataset.boardSample];
          press.sample=null;
          press.lifted.setAttribute('opacity','0');
          press.shadow.setAttribute('opacity','0');
        }else freeButton.setAttribute('data-held','');
        update(event);
      },340);
    }
  }
  function wheel(event){
    const onFree=freeButton?.contains(event.target);
    if(drag||(!onFree&&event.target.closest('button')))return;
    const {strand,selected,free}=context(),hit=event.target.closest('[data-ring-bead]');
    const distance=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?stage.clientHeight:1);
    if(!distance)return;
    if(event.ctrlKey||(!hit&&!onFree)){
      event.preventDefault();
      zoomView?.(Math.exp(-distance*0.0018),event.clientX,event.clientY);
      return;
    }
    const index=onFree?-1:Number(hit.dataset.ringBead);
    const bead=index<0?free:strand.beads[index];
    if(!bead)return;
    event.preventDefault();
    const delta=Math.sign(distance)*Math.max(1,Math.min(36,Math.round(Math.abs(distance)*.15)));
    const record=lastWheel?.index!==index||lastWheel.bead!==bead||event.timeStamp-lastWheel.time>350;
    rotate(index,(bead.angle??0)-delta,record);
    const after=context();
    lastWheel={index,time:event.timeStamp,bead:index<0?after.free:after.strand.beads[index]};
  }
  const tangent=(angle,pitch)=>Math.atan2(Math.sin(angle)*Math.cos(pitch),Math.cos(angle))*180/Math.PI;

  function lift(){
    const {strand,view,from,source}=drag;
    const {positions,pixelsPerMm}=strandLayout(strand,view);
    drag.scale=positions[from]?.scale??source.size*pixelsPerMm/18;
    const nodes=ring.querySelectorAll('[data-ring-bead]');
    const shadows=ring.querySelectorAll('[data-bead-shadow]');
    drag.figures=new Map();
    for(const node of drag.plan?nodes:[]){
      const id=Number(node.dataset.ringBead),shadow=shadows[id];
      if(id===from){node.remove();shadow.remove();continue;}
      node.removeAttribute('data-selected');
      drag.figures.set(id,{node,shadow,tangent:tangent(positions[id].angle,view.pitch)});
    }
    drag.stampAngle=positions[from]?.angle??drag.stock?.angle??.48;
    ghost.innerHTML=`<g>${beadStamp(source,drag.stampAngle,'bead-in-hand',view.pitch,view.environment)}</g>`;
    ghost.removeAttribute('hidden');
    drag.slot=null;
  }
  function renderSlot(slot,view){
    const preview=drag.plan.at(slot);
    const {radius,positions}=strandLayout(preview.strand,view);
    updateCordPath(ring,cordPath(radius,view.pitch,view.mode,view.track,positions));
    // Reuse the cut and shaded artwork throughout the gesture. Only the poses change.
    const starts=new Map();
    if(!reduced.matches){
      const inverse=ring.getScreenCTM().inverse();
      for(const {node} of drag.figures.values())
        starts.set(node,new DOMPoint().matrixTransform(node.getScreenCTM()).matrixTransform(inverse));
    }
    preview.order.forEach((id,index)=>{
      const figure=drag.figures.get(id);
      if(!figure)return; // The moving bead is drawn once, in the pointer overlay.
      const {node,shadow}=figure,{x,y,angle,scale}=positions[index],direction=tangent(angle,view.pitch);
      const pose=strandPose(positions[index],view.track,view.pitch,beadWidth(preview.strand.beads[index]),view.environment==='flat',direction-figure.tangent);
      const start=starts.get(node);
      node.getAnimations().forEach(animation=>animation.cancel());
      shadow.getAnimations().forEach(animation=>animation.cancel());
      updatePose(node,shadow,pose);
      node.lastElementChild.setAttribute('transform',`rotate(${direction-figure.tangent}) scale(${scale})`);
      if(start&&Math.hypot(start.x-x,start.y-y)>.15){
        const timing={duration:90,easing:'ease-out'};
        node.animate([{transform:`translate(${start.x}px,${start.y}px)`},{transform:`translate(${x}px,${y}px)`}],
          timing);
        shadow.animate([{translate:`${start.x-x}px ${start.y-y}px`},{translate:'0px 0px'}],timing);
      }
    });
    drag.targetPose=positions[slot];
    orderScene();
    drag.slot=slot;drag.previewView=view;
  }
  function update(event){
    if(!drag||drag.id!==event.pointerId)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(Math.hypot(dx,dy)>=(event.pointerType==='touch'?7:4))drag.travelled=true;
    if(!drag.moved&&drag.mode!=='thread'&&Math.hypot(dx,dy)<(event.pointerType==='touch'?7:4))return;
    clearTimeout(drag.holdTimer);
    drag.mode??=drag.central&&Math.abs(dy)>Math.abs(dx)*1.3?'roll':'move';
    drag.moved=true;
    stage.classList.add('bead-editing');
    lastTap=null;
    if(drag.mode==='pan'){
      draggedRight=true;
      pan(drag.view,dx,dy);
      return;
    }
    if(drag.mode==='zoom'){
      zoomView(Math.exp(((drag.lastY??0)-dy)*.009),drag.x,drag.y);
      drag.lastY=dy;
      return;
    }
    if(drag.sample){
      const active=trackDiscard(event);
      if(active){
        drag.sampleDrag?.cancel();
        drag.sampleDrag=null;
        showSampleGhost();moveSampleGhost(event);
      }else{
        hideSampleGhost();
        drag.sampleDrag??=dragSample(drag.sample);
        drag.sampleDrag.move(dx,dy);
      }
      return;
    }
    if(drag.onFree)suppressFreeClick=true;
    if(drag.tile)suppressSampleClick=true;
    if(drag.mode==='roll'){
      const angle=((Math.round((drag.source.angle??0)-dy*1.5)%360)+360)%360;
      if(drag.previewAngle===angle)return;
      if(drag.from<0){
        drag.freeMarkup??=freeButton.innerHTML;
        const art=freeButton.querySelector('svg > g');
        if(art)art.innerHTML=beadStamp({...drag.source,angle},.48,'free-rolling',undefined,drag.view.environment);
      }else{
        const pose=strandLayout(drag.strand,drag.view).positions[drag.from];
        const art=ring.querySelector(`[data-ring-bead="${drag.from}"] .bead-art`);
        if(art)art.innerHTML=beadStamp({...drag.source,angle},pose.angle,'bead-rolling',drag.view.pitch,drag.view.environment);
      }
      drag.previewAngle=angle;
      return;
    }
    if(!drag.source){
      if(event.pointerType==='touch'&&drag.view.zoom>1.05)pan(drag.view,dx,dy);
      else orbit(drag.view,dx,dy,drag.y);
      return;
    }
    trackDiscard(event);
    if(!drag.figures){
      if(drag.onFree||drag.tile)drag.source=instantiate(drag.source);
      if(!drag.tile&&(!drag.needsHold||drag.mode==='thread'))drag.plan=preparePlacement(drag.strand,drag.source,drag.from,drag.view);
      // A full strand still accepts the gesture so the bead can be discarded.
      if(!drag.plan&&!drag.onFree&&!drag.stock&&!drag.tile){clear(false);return;}
      lift();
    }
    const screen=new DOMPoint(event.clientX+(drag.offset?.x??0),event.clientY+(drag.offset?.y??0));
    const matrix=ring.getScreenCTM(),units=Math.hypot(matrix.a,matrix.b);
    const point=screen.matrixTransform(matrix.inverse()),touch=event.pointerType==='touch';
    const snap=touch?8:5;
    if(!drag.plan){
      const p=screen.matrixTransform(ghost.getScreenCTM().inverse());
      ghost.firstElementChild.setAttribute('transform',`translate(${p.x} ${p.y}) scale(${drag.stockScale??units*drag.scale})`);
      return;
    }
    const approach=Math.max(touch?28:22,Math.min(42,drag.plan.scale*units*9));
    const target=drag.discardActive?null:drag.plan.locate(point,approach/units,drag.slot??-1);
    const slot=target?.slot??-1,yaw=target?.yaw??drag.view.yaw;
    if(slot!==drag.slot || yaw!==drag.previewView?.yaw)renderSlot(slot,{...drag.view,yaw});
    const distance=(target?.distance??Infinity)*units;
    if(slot!==drag.from || distance>snap+2)drag.leftOrigin=true;
    // Opening the gap and attracting the bead have different radii. A bead being
    // lifted never sticks to its original slot on the first few pixels of travel.
    const pose=drag.targetPose;
    const gapDistance=pose?Math.hypot(point.x-pose.x,point.y-pose.y)*units:Infinity;
    drag.snapped=!!target && drag.leftOrigin && gapDistance<=snap+(drag.snapped?2:0);
    const centre=drag.snapped?new DOMPoint(pose.x,pose.y).matrixTransform(matrix):screen;
    const p=centre.matrixTransform(ghost.getScreenCTM().inverse());
    if(drag.snapped&&Math.abs(pose.angle-drag.stampAngle)>.025){
      drag.stampAngle=pose.angle;
      ghost.firstElementChild.innerHTML=beadStamp(drag.source,pose.angle,'moving-bead-in-hand',drag.view.pitch,drag.view.environment);
    }
    ghost.toggleAttribute('data-snapped',drag.snapped);
    const scale=drag.snapped?units*pose.scale:drag.stockScale??units*drag.scale;
    ghost.firstElementChild.setAttribute('transform',`translate(${p.x} ${p.y}) scale(${scale})`);

  }
  function finish(event){
    if(drag?.id!==event.pointerId)return;
    cancelMove();
    update(event);
    if(!drag)return;
    const {from,slot,plan,moved,previewView,previewAngle,source,mode,onFree,stock}=drag;
    if(mode==='pan'||mode==='zoom'){
      clear(false);
      if(mode==='zoom'&&!moved){
        const {selected,strand}=context();
        if(selected>=0)rotate(selected,(strand.beads[selected].angle??0)+15,true);
      }
      return;
    }
    if(drag.discardActive&&drag.discardable&&drag.travelled){
      const dropped=stock??drag.sampleStock;
      clear(false);
      discard(from,dropped);
      return;
    }
    if(drag.tile){
      clear(false);
      if(moved)deposit(event.clientX,event.clientY,source);
      return;
    }
    const toWell=mode==='move'||(onFree&&mode==='thread'&&drag.travelled);
    if((onFree||from>=0)&&moved&&drag.view.track&&toWell&&!drag.snapped&&deposit(event.clientX,event.clientY,source,from)){
      clear(true);
      return;
    }
    if(drag.sample){
      const {sample,sampleDrag}=drag;
      clear(false);
      if(moved)sampleDrag.finish();
      else pickSample(+sample.dataset.boardSample);
      return;
    }
    if(mode==='roll'){
      const angle=previewAngle??((source.angle??0)+15);
      clear(true);
      if(angle!==(source.angle??0))rotate(from,angle,true);
      return;
    }
    const changedOrder=from!==slot;
    const place=plan&&slot>=0&&(mode!=='thread'||drag.travelled)&&(changedOrder||previewView.yaw!==drag.view.yaw);
    clear(!place);
    if(place)commit(plan.at(slot).strand,slot,previewView,changedOrder,stock);
    else if(mode==='thread'&&!plan&&(onFree||stock))notice('珠串已达到容量上限。',true);
    else if(!moved&&!onFree){
      if(from<0)select(-1);
      const second=from>=0&&lastTap?.source===source&&lastTap.index===from&&event.timeStamp-lastTap.time<=350;
      lastTap=from>=0&&!second?{source,index:from,time:event.timeStamp}:null;
      if(second&&focus)focus(from);else edit();
    }
  }
  for(const surface of [stage,freeButton,currentList]){
    surface.addEventListener('pointerdown',start,{signal});
    surface.addEventListener('pointermove',move,{signal});
    surface.addEventListener('pointerup',finish,{signal});
    if(surface!==currentList)surface.addEventListener('wheel',wheel,{signal,passive:false});
    surface.addEventListener('auxclick',event=>{if(event.button===1)event.preventDefault();},{signal});
    for(const type of ['pointercancel','lostpointercapture'])surface.addEventListener(type,event=>{
      if(drag?.id===event.pointerId)clear(true);
    },{signal});
  }
  stage.addEventListener('contextmenu',event=>{
    if(drag?.mode==='pan'||drag?.needsHold||draggedRight){
      event.preventDefault();
      event.stopPropagation();
      draggedRight=false;
    }
  },{signal});
  currentList.addEventListener('click',event=>{
    if(!suppressSampleClick||!event.detail)return;
    suppressSampleClick=false;event.preventDefault();event.stopPropagation();
  },{signal});
  freeButton.addEventListener('contextmenu',event=>event.preventDefault(),{signal});
  freeButton.addEventListener('click',event=>{
    if(!suppressFreeClick||!event.detail)return;
    suppressFreeClick=false;event.preventDefault();event.stopPropagation();
  },{signal});
  signal.addEventListener('abort',()=>clear(false),{once:true});
  return {cancel(){lastWheel=null;if(!drag)return false;clear(true);return true;}};
}
