import {byId,people,plates,wearable,pageHref} from './plates.js';
import {placed,clamp,surprise,scene} from './model.js';
import {tile,propAt,stage} from './paint.js';
import {backdrop} from './scenery.js';
import {lineIcon} from '../line-icons.js';

export function gameMarkup(page,btn){
  const index=plates.findIndex(p=>p.id===page.id);
  const turn=(offset,icon)=>{
    const dest=plates[(index+offset+plates.length)%plates.length];
    return '<a href="'+pageHref(dest)+'" aria-label="前往'+dest.title+'篇" title="'+dest.title+'篇">'+lineIcon(icon)+'</a>';
  };
  return '<section class="sb-game" aria-label="换装小游戏">'+
    '<div class="sb-scene"><canvas class="sb-land" aria-hidden="true"></canvas>'+
    '<canvas class="sb-board" aria-label="纸偶舞台，可拖动布景道具"></canvas>'+
    '<div class="sb-people" role="group" aria-label="更换纸偶"></div>'+
    '<div class="sb-tools">'+btn('undo','撤回','arrow-back-up')+btn('clear','重来','restore')+'</div>'+
    '<div class="sb-prop" hidden>'+btn('smaller','缩小')+btn('larger','放大')+btn('turn','转动','rotate')+btn('remove','收起','x')+'</div>'+
    '<div class="sb-shutter">'+btn('save','拍照','camera')+'</div></div>'+
    '<div class="sb-closet">'+
    '<div class="sb-place">'+turn(-1,'chevron-left')+btn('index',page.title+'篇','book-2')+turn(1,'chevron-right')+'</div>'+
    '<div class="sb-tabs" role="group" aria-label="挑选贴纸">'+btn('clothes','衣橱','hanger')+btn('props','布景道具','images')+'</div>'+
    '<div class="sb-rack"></div>'+
    '<div class="sb-lucky">'+btn('mix','试试手气')+'</div>'+
    '</div></section>';
}

export function dressingRoom({root,action,use,focus,get,restore,render}){
  const q=s=>root.querySelector(s);
  const game=q('.sb-game'),board=q('.sb-board'),rack=q('.sb-rack'),peopleBox=q('.sb-people');
  const past=[];
  let category='clothes',lastPage,lastActor,lastCategory,drag,active,anim;
  const remember=()=>{
    past.push(structuredClone(get().state));
    if(past.length>40)past.shift();
  };
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paint=(fold,state=get().state)=>stage(board,get().img,get().page,state,{fold});
  function wear(p,position){
    remember();
    active=p.kind==='prop'&&(!placed(get().state,p.id)||position)?p.id:null;
    category=p.kind==='prop'?'props':'clothes';
    use(p,position);
    if(!wearable(p)||!placed(get().state,p.id)||reduced())return;
    if(p.tabs.length&&get().fold){
      const start=performance.now();
      function step(time){
        if(!board.isConnected)return;
        const progress=clamp((time-start)/330,0,1);
        paint({id:p.id,open:Math.cos(progress*Math.PI/2)});
        if(progress<1)anim=requestAnimationFrame(step);
      }
      anim=requestAnimationFrame(step);
    }else board.animate([{transform:'translateY(-4px)'},{transform:'translateY(0)'}],{duration:190});
  }
  function draw(){
    cancelAnimationFrame(anim);
    const {page,state,img}=get(),actors=people(page);
    if(lastPage!==page){
      backdrop(q('.sb-land'),page.id);
      peopleBox.replaceChildren();
      peopleBox.hidden=actors.length<2;
      for(const actor of actors){
        const b=document.createElement('button'),face=document.createElement('canvas');
        b.type='button';b.dataset.person=actor.id;b.title=actor.name;
        tile(face,img,actor);
        b.append(face,document.createTextNode(actor.name));
        b.onclick=()=>{
          if(get().state.actor===actor.id)return;
          active=null;category='clothes';focus(actor);
        };
        peopleBox.append(b);
      }
    }
    for(const b of peopleBox.children)b.setAttribute('aria-pressed',b.dataset.person===state.actor);
    const props=category==='props';
    for(const name of ['props','clothes'])q('[data-cmd='+name+']').setAttribute('aria-pressed',category===name);
    if(lastPage!==page||lastActor!==state.actor||lastCategory!==category){
      const items=page.pieces.filter(p=>props?p.kind==='prop':wearable(p)&&p.owner===state.actor);
      rack.replaceChildren();
      rack.style.setProperty('--items',items.length);
      rack.dataset.size=items.length;
      for(const p of items){
        const b=document.createElement('button'),canvas=document.createElement('canvas');
        b.type='button';b.dataset.item=p.id;b.title=p.name;b.setAttribute('aria-label',p.name);
        tile(canvas,img,p);
        b.append(canvas);
        b.onclick=e=>{if(e.detail===0)wear(p)};
        bindDrag(b,p);
        rack.append(b);
      }
      lastPage=page;lastActor=state.actor;lastCategory=category;
    }
    for(const b of rack.children){
      const on=placed(state,b.dataset.item);
      b.setAttribute('aria-pressed',on);b.classList.toggle('sb-used',on);
    }
    if(!state.props.some(a=>a.id===active))active=null;
    q('.sb-prop').hidden=!active;
    q('[data-cmd=undo]').disabled=!past.length;
    q('[data-cmd=clear]').disabled=!state.props.length&&!Object.keys(state.looks[state.actor]).length;
    paint();
  }
  for(const tab of ['props','clothes'])action(tab,()=>{category=tab;active=null;draw()});
  action('undo',()=>{
    if(!past.length)return;
    active=null;restore(past.pop());
  });
  action('clear',()=>{
    const {state,page}=get();
    remember();active=null;
    const reset=scene(page,state);
    reset.looks[state.actor]={};reset.props=[];
    restore(reset);
  });
  action('mix',()=>{
    const {state,page}=get(),next=scene(page,state);
    if(!surprise(page,next))return;
    remember();active=null;category='clothes';restore(next);
    if(!reduced())board.animate([{transform:'rotate(-2deg)'},{transform:'rotate(2deg)'},{transform:'none'}],{duration:320});
  });
  const changeProp=fn=>{
    const prop=get().state.props.find(a=>a.id===active);
    if(!prop)return;
    remember();fn(prop);render();
  };
  action('smaller',()=>changeProp(a=>a.scale=Math.max(.5,a.scale-.2)));
  action('larger',()=>changeProp(a=>a.scale=Math.min(2,a.scale+.2)));
  action('turn',()=>changeProp(a=>a.angle=(a.angle+210)%360-180));
  action('remove',()=>wear(byId(get().page,active)));
  board.tabIndex=0;
  board.onkeydown=e=>{
    const d={ArrowUp:[0,-15],ArrowDown:[0,15],ArrowLeft:[-15,0],ArrowRight:[15,0]}[e.key];
    if(!d||!active)return;
    e.preventDefault();
    changeProp(a=>{a.x=clamp(a.x+d[0],50,710);a.y=clamp(a.y+d[1],60,880)});
  };
  const point=e=>{
    const r=board.getBoundingClientRect();
    return [(e.clientX-r.left)*760/r.width,(e.clientY-r.top)*940/r.height];
  };
  function bindDrag(target,piece){
    target.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||drag)return;
      const {state,page}=get(),[x,y]=point(e);
      const p=piece||propAt(board.getContext('2d'),page,state,x,y);
      if(!p){active=null;q('.sb-prop').hidden=true;return}
      const a=!piece&&state.props.find(i=>i.id===p.id);
      drag={id:e.pointerId,p,x:e.clientX,y:e.clientY,dx:a?a.x-x:0,dy:a?a.y-y:0};
      target.setPointerCapture(e.pointerId);
    };
    target.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      if(!drag.moved){
        if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
        drag.moved=true;cancelAnimationFrame(anim);
        if(piece){
          const copy=drag.copy=document.createElement('canvas');tile(copy,get().img,piece);
          copy.className='sb-drag';game.append(copy);
          copy.style.height=Math.min(180,board.clientHeight*.35)+'px';
        }
      }
      if(drag.copy){
        drag.copy.style.left=e.clientX+'px';drag.copy.style.top=e.clientY+'px';
      }else{
        const {state,page}=get(),next=scene(page,state);
        const a=next.props.find(i=>i.id===drag.p.id),[x,y]=point(e);
        a.x=clamp(x+drag.dx,50,710);a.y=clamp(y+drag.dy,60,880);
        paint(null,next);
      }
    };
    target.onpointerup=target.onpointercancel=target.onlostpointercapture=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const {copy,moved,p,dx,dy}=drag;drag=null;copy?.remove();
      if(e.type!=='pointerup'){paint();return}
      if(!moved){
        if(piece)wear(p);
        else{active=active===p.id?null:p.id;draw()}
        return;
      }
      const [x,y]=point(e);
      const area=q('.sb-scene').getBoundingClientRect();
      if(e.clientX>=area.left&&e.clientX<=area.right&&e.clientY>=area.top&&e.clientY<=area.bottom)wear(p,[x+dx,y+dy]);
      else if(!piece&&q('.sb-closet').contains(document.elementFromPoint(e.clientX,e.clientY)))wear(p);
      else paint();
    };
  }
  bindDrag(board);
  return {draw,wear,remember,dismiss(){active=null;cancelAnimationFrame(anim)}};
}
