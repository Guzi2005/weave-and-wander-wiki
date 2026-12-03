import {beadStamp} from './facets.js';
import {strandDrawing,strandLayout} from './model.js';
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
      view,strand,moved:false,slot:from,order:strand.beads.map((_,i)=>i)};
    capture.setPointerCapture(event.pointerId);
    if(onStage)stage.classList.add('bead-dragging');
    if(hit){
      const origin=new DOMPoint().matrixTransform(hit.getScreenCTM());
      drag.offset={x:origin.x-event.clientX,y:origin.y-event.clientY};
    }
  }
  function renderSlot(slot,view){
    const {plan,from}=drag,preview=plan.at(slot);
    const starts=new Map();
    if(!reduced.matches){
      for(const node of ring.querySelectorAll('[data-ring-bead]')){
        const key=drag.order[Number(node.dataset.ringBead)];
        if(key!==from)starts.set(key,new DOMPoint().matrixTransform(node.getScreenCTM()));
      }
    }
    ring.innerHTML=strandDrawing(preview.strand,{...view,interactive:true,selected:slot,prefix:'bead-ring'});
    if(starts.size){
      const inverse=ring.getScreenCTM().inverse();
      for(const node of ring.querySelectorAll('[data-ring-bead]')){
        const start=starts.get(preview.order[Number(node.dataset.ringBead)]);
        if(!start)continue;
        const a=start.matrixTransform(inverse), b=node.transform.baseVal.getItem(0).matrix;
        if(Math.hypot(a.x-b.e,a.y-b.f)>.15)node.animate([
          {transform:`translate(${a.x}px,${a.y}px)`},{transform:`translate(${b.e}px,${b.f}px)`},
        ],{duration:125,easing:'ease-out'});
      }
    }
    drag.slot=slot;drag.order=preview.order;drag.previewView=view;
  }
  function update(event){
    if(!drag||drag.id!==event.pointerId)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<5)return;
    drag.moved=true;
    if(!drag.source){orbit(drag.view,dx,dy);return;}
    if(!drag.plan){
      drag.plan=preparePlacement(drag.strand,drag.source,drag.from,drag.view);
      if(!drag.plan){notice('线长或珠数已达上限，无法串入这颗珠子。',true);suppressSlot=drag.tile;clear(false);return;}
      const angle=drag.from<0?.48:strandLayout(drag.strand,drag.view).positions[drag.from].angle;
      ghost.innerHTML=`<g>${beadStamp(drag.source,angle,'bead-in-hand',drag.view.pitch)}</g>`;
      drag.slot=null;
    }
    const screen=new DOMPoint(event.clientX+(drag.offset?.x??0),event.clientY+(drag.offset?.y??0));
    const matrix=ring.getScreenCTM(),units=Math.hypot(matrix.a,matrix.b);
    const point=screen.matrixTransform(matrix.inverse());
    const tolerance=Math.max(event.pointerType==='touch'?22:16,Math.min(32,drag.plan.scale*units*5));
    const target=drag.plan.locate(point,tolerance/units,drag.slot??-1);
    const slot=target?.slot??-1, yaw=target?.yaw??drag.view.yaw;
    if(slot!==drag.slot || yaw!==drag.previewView?.yaw)renderSlot(slot,{...drag.view,yaw});
    if(slot>=0)ghost.setAttribute('hidden','');
    else{
      ghost.removeAttribute('hidden');
      const p=screen.matrixTransform(ghost.getScreenCTM().inverse());
      ghost.firstElementChild.setAttribute('transform',`translate(${p.x} ${p.y}) scale(${units*drag.plan.scale})`);
    }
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
