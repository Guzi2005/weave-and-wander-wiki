import {beadStamp} from './facets.js';
import {strandLayout} from './model.js';
import {preparePlacement} from './placement.js';

const ns='http://www.w3.org/2000/svg';
export function mountBeadDrag({ui,ring,stage,signal,context,select,edit,orbit,restore,commit,notice}){
  let drag=null,suppressSlot=null;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const ghost=document.createElementNS(ns,'svg');
  ghost.classList.add('bead-ghost');ghost.setAttribute('aria-hidden','true');ghost.setAttribute('hidden','');
  ui.append(ghost);

  function clear(redraw){
    if(!drag)return;
    const current=drag;drag=null;
    if(current.capture.hasPointerCapture(current.id))current.capture.releasePointerCapture(current.id);
    ghost.setAttribute('hidden','');ghost.replaceChildren();
    stage.classList.remove('bead-dragging');
    if(redraw&&current.plan)restore();
  }
  function start(event){
    if(drag||event.button!==0||!event.isPrimary)return;
    const tile=event.target.closest('[data-slot]'),onStage=stage.contains(event.target);
    if(!tile&&!onStage)return;
    suppressSlot=null;
    const {strand,view,tray,pickOnly}=context();
    if(tile&&pickOnly)return;
    const hit=event.target.closest('[data-ring-bead]');
    const from=hit?Number(hit.dataset.ringBead):-1;
    const source=tile?tray.find(s=>s.key===tile.dataset.slot)?.bead:strand.beads[from];
    const capture=tile||stage;
    if(hit)select(from);
    drag={id:event.pointerId,capture,x:event.clientX,y:event.clientY,from,source,tile:tile?.dataset.slot,
      view,strand,moved:false,leftOrigin:false,slot:from};
    capture.setPointerCapture(event.pointerId);
    if(onStage)stage.classList.add('bead-dragging');
    if(hit){
      const origin=new DOMPoint().matrixTransform(hit.getScreenCTM());
      drag.offset={x:origin.x-event.clientX,y:origin.y-event.clientY};
    }
  }
  const tangent=(angle,pitch)=>Math.atan2(Math.sin(angle)*Math.cos(pitch),Math.cos(angle))*180/Math.PI;

  function lift(){
    const {strand,view,from,source}=drag;
    const {positions}=strandLayout(strand,view);
    const nodes=ring.querySelectorAll('[data-ring-bead]');
    const shadows=ring.querySelectorAll('[data-bead-shadow]');
    drag.figures=new Map();
    for(const node of nodes){
      const id=Number(node.dataset.ringBead),shadow=shadows[id];
      if(id===from){node.remove();shadow.remove();continue;}
      node.querySelector('.bead-pointer').setAttribute('visibility','hidden');
      drag.figures.set(id,{node,shadow,tangent:tangent(positions[id].angle,view.pitch)});
    }
    drag.stampAngle=from<0 ? .48 : positions[from].angle;
    ghost.innerHTML=`<g>${beadStamp(source,drag.stampAngle,'bead-in-hand',view.pitch)}</g>`;
    ghost.removeAttribute('hidden');
    drag.slot=null;
  }
  function renderSlot(slot,view){
    const preview=drag.plan.at(slot);
    const {radius,positions}=strandLayout(preview.strand,view);
    const cord=ring.querySelector(':scope > ellipse');
    cord.setAttribute('rx',radius);cord.setAttribute('ry',radius*Math.cos(view.pitch));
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
      const move=`translate(${x} ${y})`;
      const start=starts.get(node);
      node.getAnimations().forEach(animation=>animation.cancel());
      shadow.getAnimations().forEach(animation=>animation.cancel());
      node.setAttribute('transform',move);
      node.lastElementChild.setAttribute('transform',`rotate(${direction-figure.tangent}) scale(${scale})`);
      shadow.setAttribute('transform',`${move} scale(${scale}) translate(2.3 4.7) rotate(${direction-figure.tangent})`);
      if(start&&Math.hypot(start.x-x,start.y-y)>.15){
        const timing={duration:90,easing:'ease-out'};
        node.animate([{transform:`translate(${start.x}px,${start.y}px)`},{transform:`translate(${x}px,${y}px)`}],
          timing);
        shadow.animate([{translate:`${start.x-x}px ${start.y-y}px`},{translate:'0px 0px'}],timing);
      }
    });
    drag.targetPose=positions[slot];
    drag.slot=slot;drag.previewView=view;
  }
  function update(event){
    if(!drag||drag.id!==event.pointerId)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<(event.pointerType==='touch'?3:2))return;
    drag.moved=true;
    if(!drag.source){orbit(drag.view,dx,dy);return;}
    if(!drag.plan){
      drag.plan=preparePlacement(drag.strand,drag.source,drag.from,drag.view);
      if(!drag.plan){notice('线长或珠数已达上限，无法串入这颗珠子。',true);suppressSlot=drag.tile;clear(false);return;}
      lift();
    }
    const screen=new DOMPoint(event.clientX+(drag.offset?.x??0),event.clientY+(drag.offset?.y??0));
    const matrix=ring.getScreenCTM(),units=Math.hypot(matrix.a,matrix.b);
    const point=screen.matrixTransform(matrix.inverse()),touch=event.pointerType==='touch';
    const snap=touch?8:5;
    const approach=Math.max(touch?28:22,Math.min(42,drag.plan.scale*units*9));
    const target=drag.plan.locate(point,approach/units,drag.slot??-1);
    const slot=target?.slot??-1,yaw=target?.yaw??drag.view.yaw;
    if(slot!==drag.slot || yaw!==drag.previewView?.yaw)renderSlot(slot,{...drag.view,yaw});
    const distance=(target?.distance??Infinity)*units;
    if(slot!==drag.from || distance>snap+2)drag.leftOrigin=true;
    // Opening the gap and attracting the bead have different radii. A bead being
    // lifted never sticks to its original slot on the first few pixels of travel.
    const pose=drag.targetPose;
    const gapDistance=pose?Math.hypot(point.x-pose.x,point.y-pose.y)*units:Infinity;
    drag.snapped=!!target && (drag.from<0 || drag.leftOrigin) && gapDistance<=snap+(drag.snapped?2:0);
    const centre=drag.snapped?new DOMPoint(pose.x,pose.y).matrixTransform(matrix):screen;
    const p=centre.matrixTransform(ghost.getScreenCTM().inverse());
    if(drag.snapped&&pose.angle!==drag.stampAngle){
      drag.stampAngle=pose.angle;
      ghost.firstElementChild.innerHTML=beadStamp(drag.source,pose.angle,'bead-in-hand',drag.view.pitch);
    }
    ghost.toggleAttribute('data-snapped',drag.snapped);
    ghost.firstElementChild.setAttribute('transform',`translate(${p.x} ${p.y}) scale(${units*drag.plan.scale})`);

  }
  function finish(event){
    if(drag?.id!==event.pointerId)return;
    update(event);
    if(!drag)return;
    const {from,slot,plan,moved,tile,capture,previewView}=drag;
    if(moved&&tile)suppressSlot=tile;
    const changedOrder=from<0||from!==slot;
    const place=plan&&slot>=0&&(changedOrder||previewView.yaw!==drag.view.yaw);
    clear(!place);
    if(place)commit(plan.at(slot).strand,slot,tile,previewView,changedOrder);
    else if(!moved&&from>=0)edit();
    else if(!moved&&tile&&event.pointerType==='touch'){
      // Some touch browsers omit the compatibility click immediately after a drag.
      capture.click();
      suppressSlot=tile;
    }
  }
  ui.addEventListener('pointerdown',start,{signal});
  ui.addEventListener('pointermove',update,{signal});
  ui.addEventListener('pointerup',finish,{signal});
  for(const type of ['pointercancel','lostpointercapture'])ui.addEventListener(type,event=>{
    if(drag?.id===event.pointerId){if(drag.moved)suppressSlot=drag.tile;clear(true);}
  },{signal});
  signal.addEventListener('abort',()=>clear(false),{once:true});
  return {
    cancel(){if(!drag)return false;if(drag.moved)suppressSlot=drag.tile;clear(true);return true;},
    consumedClick(button,event){
      const consumed=suppressSlot&&event.detail!==0&&button.dataset.slot===suppressSlot;
      suppressSlot=null;return consumed;
    },
  };
}
