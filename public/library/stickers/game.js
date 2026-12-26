import {byId,people,bookPlates as plates,wearable,pageHref} from './plates.js';
import {placed,clamp,surprise,scene,layout} from './model.js';
import {tile,propAt,stage} from './paint.js';
import {backdrop} from './scenery.js';
import {lineIcon} from '../line-icons.js';

export function gameMarkup(page,btn){
  const index=plates.findIndex(p=>p.id===page.id);
  const turn=(offset,icon)=>{
    const dest=plates[(index+offset+plates.length)%plates.length];
    return '<a href="'+pageHref(dest)+'" aria-label="前往'+dest.title+'篇" title="'+dest.title+'篇">'+lineIcon(icon)+'</a>';
  };
  const tool=(cmd,label,icon)=>'<button type="button" data-cmd="'+cmd+'" aria-label="'+label+'" title="'+label+'">'+lineIcon(icon)+'</button>';
  return '<section class="sb-game" aria-label="换装小游戏">'+
    '<div class="sb-scene"><canvas class="sb-land" aria-hidden="true"></canvas>'+
    '<canvas class="sb-board" aria-label="纸偶舞台，可拖动布景道具"></canvas></div>'+
    '<div class="sb-closet">'+
      '<div class="sb-tabs" role="group" aria-label="打开或收起衣橱、布景道具和背景">'+
        btn('clothes','衣橱','hanger')+btn('props','道具','basket')+btn('scenes','布景','images')+
      '</div>'+
      '<div class="sb-leaf">'+
        '<div class="sb-place">'+turn(-1,'chevron-left')+btn('index',page.title+'篇')+turn(1,'chevron-right')+'</div>'+
        '<div class="sb-people" role="group" aria-label="更换纸偶"></div>'+
        '<div class="sb-rack"></div>'+
        '<div class="sb-lucky">'+btn('mix','随机换装','shuffle')+'</div>'+
        '<div class="sb-prop" hidden>'+tool('smaller','缩小','minus')+tool('larger','放大','plus')+tool('turn','转动','rotate')+tool('remove','收起道具','x')+'</div>'+
      '</div>'+
    '</div>'+
    '<div class="sb-tools">'+tool('undo','撤回','arrow-back-up')+tool('clear','重来','restore')+
      tool('expand','全屏','maximize')+btn('save','拍照','camera')+'</div>'+
  '</section>';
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
  const tabs=['clothes','props','scenes'];
  const leaf=q('.sb-leaf'),expand=q('[data-cmd=expand]');
  q('[data-cmd=mix]').title='随机换装';
  q('[data-cmd=index]').title='翻阅各篇';
  q('[data-cmd=save]').title='拍照';
  expand.hidden=!document.fullscreenEnabled;
  root.onfullscreenchange=()=>{
    const full=document.fullscreenElement===root;
    expand.title=full?'退出全屏':'全屏';
    expand.setAttribute('aria-label',expand.title);
    expand.innerHTML=lineIcon(full?'minimize':'maximize');
  };
  action('expand',async()=>{
    try{
      if(document.fullscreenElement===root)await document.exitFullscreen();
      else await root.requestFullscreen();
    }catch{expand.hidden=true}
  });

  function drawPeople(actors,img){
    peopleBox.replaceChildren();
    for(const actor of actors){
      const b=document.createElement('button'),face=document.createElement('canvas'),label=document.createElement('span');
      b.type='button';b.dataset.person=actor.id;b.title=actor.name;
      // Crop only the preview to the head. The sticker retains its complete outline.
      tile(face,img,actor,0);
      face.style.setProperty('--head',actor.box[2]/(actor.neck-actor.box[1]));
      label.textContent=actor.name;
      b.append(face,label);
      b.onclick=()=>{
        if(get().state.actor===actor.id)return;
        active=null;category='clothes';focus(actor);
      };
      peopleBox.append(b);
    }
  }
  function drawRack({page,state,img,room}){
    rack.replaceChildren();
    function option(name){
      const b=document.createElement('button');
      b.type='button';b.title=name;
      b.setAttribute('aria-label',name);
      b.append(document.createElement('canvas'));rack.append(b);
      return b;
    }
    if(category==='scenes'){
      for(const [id,title] of [['room','缝纫室'],['travel',page.title+'风景'],['paper','素纸']]){
        if(!room&&id==='room')continue;
        const b=option(title);
        const label=document.createElement('span');
        label.textContent=title;b.append(label);
        b.dataset.background=id;
        backdrop(b.firstChild,page.id,id,room);
        b.onclick=()=>{
          if(get().state.background===id)return;
          remember();get().state.background=id;render();
        };
      }
    }else{
      for(const p of page.pieces){
        if(category==='props'?p.kind!=='prop':!wearable(p)||p.owner!==state.actor)continue;
        const b=option(p.name);
        b.dataset.item=p.id;
        tile(b.firstChild,img,p);
        b.onclick=e=>{if(e.detail===0)wear(p)};
        bindDrag(b,p);
      }
    }
    rack.style.setProperty('--items',rack.childElementCount);
    rack.dataset.size=rack.childElementCount;
  }
  let lastBackground;
  function draw(){
    cancelAnimationFrame(anim);
    const {page,state,img,room}=get();
    if(lastPage!==page||lastBackground!==state.background){
      backdrop(q('.sb-land'),page.id,state.background,room);
      game.dataset.background=state.background;
      lastBackground=state.background;
    }
    if(lastPage!==page)drawPeople(people(page),img);
    for(const b of peopleBox.children)b.setAttribute('aria-pressed',b.dataset.person===state.actor);
    peopleBox.hidden=peopleBox.childElementCount<2||category!=='clothes';
    game.dataset.category=category;
    for(const name of tabs){
      const tab=q('[data-cmd='+name+']');
      tab.setAttribute('aria-pressed',name===category&&!leaf.hidden);
      tab.setAttribute('aria-expanded',name===category&&!leaf.hidden);
      tab.title=(category===name&&!leaf.hidden?'收起':'打开')+tab.textContent;
    }
    if(lastPage!==page||lastActor!==state.actor||lastCategory!==category){
      drawRack({page,state,img,room});
      lastPage=page;lastActor=state.actor;lastCategory=category;
    }
    for(const b of rack.children){
      const on=b.dataset.background?state.background===b.dataset.background:placed(state,b.dataset.item);
      b.setAttribute('aria-pressed',on);b.classList.toggle('sb-used',on);
    }
    if(!state.props.some(a=>a.id===active))active=null;
    q('.sb-prop').hidden=!active;
    q('.sb-lucky').hidden=category!=='clothes'||rack.childElementCount<2;
    q('[data-cmd=undo]').disabled=!past.length;
    q('[data-cmd=clear]').disabled=!state.props.length&&!Object.keys(state.looks[state.actor]).length;
    paint();
  }
  for(const tab of tabs)action(tab,()=>{
    leaf.hidden=category===tab&&!leaf.hidden;
    category=tab;active=null;draw();
  });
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
      if(piece&&e.pointerType==='touch'){
        drag.hold=setTimeout(()=>target.classList.add('sb-peek'),400);
      }
    };
    target.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      if(!drag.moved){
        if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
        clearTimeout(drag.hold);target.classList.remove('sb-peek');
        drag.moved=true;cancelAnimationFrame(anim);
        if(piece){
          const {img,page,state}=get();
          const copy=drag.copy=document.createElement('canvas');tile(copy,img,piece,0);
          const prop=state.props.find(a=>a.id===piece.id);
          const scale=layout(page,state.actor).scale*(prop?.scale??1);
          copy.style.height=copy.height*scale*board.getBoundingClientRect().height/board.height+'px';
          if(prop)copy.style.rotate=prop.angle+'deg';
          copy.className='sb-drag';game.append(copy);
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
      clearTimeout(drag.hold);
      const peek=target.classList.contains('sb-peek');
      target.classList.remove('sb-peek');
      const {copy,moved,p,dx,dy}=drag;drag=null;copy?.remove();
      if(peek)return;
      if(e.type!=='pointerup'){paint();return}
      if(!moved){
        if(piece)wear(p);
        else{
          active=active===p.id?null:p.id;
          if(active){category='props';leaf.hidden=false}
          draw();
        }
        return;
      }
      const [x,y]=point(e);
      const area=q('.sb-scene').getBoundingClientRect();
      if(q('.sb-closet').contains(document.elementFromPoint(e.clientX,e.clientY))){
        if(!piece)wear(p);else paint();
      }
      else if(e.clientX>=area.left&&e.clientX<=area.right&&e.clientY>=area.top&&e.clientY<=area.bottom)wear(p,[x+dx,y+dy]);
      else paint();
    };
  }
  bindDrag(board);
  function dismiss(){
    active=null;category='clothes';leaf.hidden=false;
    cancelAnimationFrame(anim);
  }
  return {draw,wear,remember,dismiss};
}
