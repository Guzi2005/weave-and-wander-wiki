import {albumFor} from './books.js';
import {byId,players,movable,toyOutfit,albumPlates,wearable,pageHref,pieceKind} from './plates.js';
import {placed,clamp,surprise,scene,layout,stageView,inView,turnAngle} from './model.js';
import {tile,propAt,hatAt,stage} from './paint.js';
import {backdrop} from './scenery.js';
import {sets} from './backdrops.js';
import {lineIcon} from '../line-icons.js';

const tabs=[
  ['people','人物','users-group'],['clothes','衣橱','hanger'],
  ['props','道具','basket'],['scenes','布景','images']
];

export function gameMarkup(page,btn){
  const plates=albumPlates(albumFor(page));
  const index=plates.findIndex(p=>p.id===page.id);
  const turn=(offset,icon)=>{
    if(plates.length===1)return '';
    const dest=plates[(index+offset+plates.length)%plates.length];
    return '<a href="'+pageHref(dest)+'" aria-label="前往'+dest.title+'篇" title="'+dest.title+'篇">'+lineIcon(icon)+'</a>';
  };
  const tool=(cmd,label,icon)=>'<button type="button" data-cmd="'+cmd+'" aria-label="'+label+'" title="'+label+'">'+lineIcon(icon)+'</button>';
  return '<section class="sb-game" aria-label="换装小游戏">'+
    '<div class="sb-scene"><canvas class="sb-land" aria-hidden="true"></canvas>'+
    '<canvas class="sb-board" aria-label="纸偶舞台，可拖动道具、左右拖动帽子调整角度"></canvas></div>'+
    '<div class="sb-closet">'+
      '<div class="sb-tabs" role="group" aria-label="打开或收起人物、衣橱、道具和布景">'+
        tabs.map(([key,label,icon])=>btn(key,label,icon)).join('')+
      '</div>'+
      '<div class="sb-leaf">'+
        '<div class="sb-place">'+turn(-1,'chevron-left')+btn('index',page.title+'篇')+turn(1,'chevron-right')+'</div>'+
        '<div class="sb-rack"></div>'+
        '<div class="sb-lucky">'+btn('mix','随机换装','shuffle')+'</div>'+
        '<div class="sb-prop" hidden>'+tool('toy-dress','玩偶换装','hanger')+
          tool('smaller','缩小','minus')+tool('larger','放大','plus')+
          tool('turn-back','向左转','rotate')+tool('turn','向右转','rotate')+tool('remove','收起道具','x')+'</div>'+
      '</div>'+
    '</div>'+
    '<div class="sb-tools">'+tool('undo','撤回','arrow-back-up')+tool('clear','重来','restore')+
      tool('expand','全屏','maximize')+btn('save','拍照','camera')+'</div>'+
  '</section>';
}

export function dressingRoom({root,action,use,focus,get,restore,render}){
  const q=s=>root.querySelector(s);
  const game=q('.sb-game'),board=q('.sb-board'),rack=q('.sb-rack');
  const past=[];
  let category='clothes',lastPage,lastActor,lastCategory,lastToy,drag,active,anim;
  const remember=()=>{
    past.push(structuredClone(get().state));
    if(past.length>40)past.shift();
  };
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  function windowView(){
    const inset=parseFloat(getComputedStyle(game).getPropertyValue('--inset'))/100;
    return stageView(board.clientWidth,board.clientHeight,inset||0);
  }
  const paint=(fold,state=get().state)=>{
    if(board.clientWidth&&board.clientHeight)stage(board,get().img,get().page,state,{fold,view:windowView()});
  };
  const observer=new ResizeObserver(()=>{if(board.isConnected)paint();else observer.disconnect()});
  observer.observe(board);
  function wear(p,position){
    remember();
    const toy=wearable(p)&&byId(get().page,p.owner)?.toy;
    active=toy?p.owner:movable(p)||p.kind==='head'?p.id:null;
    category=movable(p)||toy?'props':'clothes';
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

  function drawRack({page,state,img,room,toy}){
    rack.replaceChildren();
    function option(name){
      const b=document.createElement('button');
      b.type='button';b.title=name;
      b.setAttribute('aria-label',name);
      b.append(document.createElement('canvas'));rack.append(b);
      if(category==='people'||category==='scenes'){
        const label=document.createElement('span');
        label.textContent=name;b.append(label);
      }
      return b;
    }
    if(category==='people'){
      for(const actor of players(page)){
        const b=option(actor.name);
        b.dataset.person=actor.id;
        tile(b.firstChild,img,actor,0);
        b.onclick=e=>{
          category='clothes';focus(actor);
          if(e.detail===0)q('[data-cmd='+category+']').focus({preventScroll:true});
        };
      }
    }else if(category==='scenes'){
      for(const {id,title} of [...sets,{id:'paper',title:'素纸'}]){
        if(id!=='paper'&&!room[id])continue;
        const b=option(title);
        b.dataset.background=id;
        backdrop(b.firstChild,page.id,id,room,true);
        b.onclick=()=>{
          if(get().state.background===id)return;
          remember();get().state.background=id;render();
        };
      }
    }else{
      for(const p of page.pieces){
        if(toy){
          if(p.id!==toy&&!(wearable(p)&&p.owner===toy))continue;
        }else if(category==='props'?!movable(p):!wearable(p)||p.owner!==state.actor)continue;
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
    const hat=active&&active===state.looks[state.actor].hat;
    if(!hat&&!state.props.some(a=>a.id===active))active=null;
    const clothes=q('[data-cmd=clothes]');
    clothes.disabled=!page.pieces.some(p=>wearable(p)&&p.owner===state.actor);
    if(clothes.disabled&&category==='clothes')category='props';
    // Keep the one-piece hanger for Cherry. A larger wardrobe opens beside
    // the selected toy, and touching the props tab returns to the whole tray.
    const toy=category==='props'&&byId(page,active)?.toy&&
      page.pieces.filter(p=>wearable(p)&&p.owner===active).length>1?active:null;
    game.dataset.category=category;
    for(const [name] of tabs){
      const tab=q('[data-cmd='+name+']');
      tab.setAttribute('aria-pressed',name===category&&!leaf.hidden);
      tab.setAttribute('aria-expanded',name===category&&!leaf.hidden);
      tab.title=toy&&name==='props'?'返回全部道具':(category===name&&!leaf.hidden?'收起':'打开')+tab.textContent;
    }
    if(lastPage!==page||lastActor!==state.actor||lastCategory!==category||lastToy!==toy){
      drawRack({page,state,img,room,toy});
      lastPage=page;lastActor=state.actor;lastCategory=category;lastToy=toy;
    }
    for(const b of rack.children){
      const {person,background,item}=b.dataset;
      const on=person?state.actor===person:background?state.background===background:placed(state,item);
      b.setAttribute('aria-pressed',on);b.classList.toggle('sb-used',on);
    }
    q('.sb-prop').hidden=!active;
    const outfit=!toy&&toyOutfit(page,byId(page,active));
    const change=q('[data-cmd=toy-dress]');
    change.hidden=!outfit;
    if(outfit){
      change.title=(placed(state,outfit.id)?'脱下':'穿上')+outfit.name;
      change.setAttribute('aria-label',change.title);
    }
    q('[data-cmd=smaller]').hidden=q('[data-cmd=larger]').hidden=!!hat;
    const remove=q('[data-cmd=remove]'),item=byId(page,active);
    remove.title=hat?'摘下头饰':'收起'+(item?.toy||item?.pet?pieceKind(item):'道具');
    remove.setAttribute('aria-label',remove.title);
    q('.sb-lucky').hidden=!!active||category!=='clothes'||rack.childElementCount<2;
    q('[data-cmd=undo]').disabled=!past.length;
    q('[data-cmd=clear]').disabled=!state.props.length&&!Object.keys(state.looks[state.actor]).length;
    paint();
  }
  for(const [tab] of tabs)action(tab,()=>{
    leaf.hidden=category===tab&&!leaf.hidden&&!lastToy;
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
    for(const a of state.props)if(reset.looks[a.id])reset.looks[a.id]={};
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
  action('toy-dress',()=>{
    const {page}=get(),suit=toyOutfit(page,byId(page,active));
    if(suit)wear(suit);
  });
  function tilt(state,id,delta){
    const look=state.looks[state.actor];
    if(id===look.hat)look.hatAngle=turnAngle(look.hatAngle??byId(get().page,id).angle??0,delta);
    else{
      const prop=state.props.find(a=>a.id===id);
      prop.angle=turnAngle(prop.angle,delta);
    }
  }
  function turn(delta){
    if(!active||!delta)return;
    remember();tilt(get().state,active,delta);render();
  }
  for(const [key,sign] of [['turn-back',-1],['turn',1]]){
    const btn=q('[data-cmd='+key+']');
    btn.title+=' 5°，按住 Shift 微调，拖动可连续旋转';
    let start,moved=false;
    btn.onpointerdown=e=>{
      if(!e.isPrimary||e.button||!active||drag)return;
      start={id:e.pointerId,x:e.clientX,y:e.clientY,active};
      moved=false;btn.setPointerCapture(e.pointerId);
    };
    btn.onpointermove=e=>{
      if(!start||start.id!==e.pointerId||start.active!==active)return;
      const dx=e.clientX-start.x,dy=start.y-e.clientY;
      if(!moved&&Math.hypot(dx,dy)<5)return;
      moved=true;cancelAnimationFrame(anim);
      const next=structuredClone(get().state);
      start.delta=Math.round(Math.abs(dx)>Math.abs(dy)?dx:dy);
      tilt(next,active,start.delta);paint(null,next);
    };
    btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=e=>{
      if(!start||start.id!==e.pointerId)return;
      const last=start;start=null;
      if(moved&&e.type==='pointerup'&&last.active===active&&last.delta)turn(last.delta);
      else if(moved)paint();
    };
    action(key,e=>{if(!moved||!e.detail)turn(sign*(e.shiftKey?1:5))});
  }
  action('remove',()=>wear(byId(get().page,active)));
  board.tabIndex=0;
  board.onkeydown=e=>{
    if(active&&(e.key==='['||e.key===']')){
      e.preventDefault();turn((e.key==='['?-1:1)*(e.shiftKey?5:1));return;
    }
    const d={ArrowUp:[0,-15],ArrowDown:[0,15],ArrowLeft:[-15,0],ArrowRight:[15,0]}[e.key];
    if(!d||!active)return;
    e.preventDefault();
    if(get().state.looks[get().state.actor].hat===active)return turn(Math.sign(d[0]||d[1]));
    changeProp(a=>Object.assign(a,inView({...a,x:a.x+d[0],y:a.y+d[1]},windowView())));
  };
  const point=e=>{
    const r=board.getBoundingClientRect(),view=windowView();
    return [(e.clientX-r.left)*view.width/r.width-view.x,(e.clientY-r.top)*view.height/r.height-view.y];
  };
  function bindDrag(target,piece){
    target.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||drag)return;
      const {state,page}=get(),[x,y]=point(e);
      const ctx=board.getContext('2d');
      const p=piece||propAt(ctx,page,state,x,y,windowView())||hatAt(ctx,page,state,x,y);
      if(!p){active=null;draw();return}
      const prop=!piece&&state.props.find(i=>i.id===p.id);
      const a=prop&&inView(prop,windowView());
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
          const tilt=prop?.angle??(state.looks[state.actor].hat===piece.id?state.looks[state.actor].hatAngle:null)??piece.angle;
          if(tilt)copy.style.rotate=tilt+'deg';
          copy.className='sb-drag';game.append(copy);
        }
      }
      if(drag.copy){
        drag.copy.style.left=e.clientX+'px';drag.copy.style.top=e.clientY+'px';
      }else{
        const {state,page}=get(),next=scene(page,state);
        if(drag.p.kind==='head'){
          drag.tilt=Math.round((e.clientX-drag.x)/2);
          tilt(next,drag.p.id,drag.tilt);
          paint(null,next);return;
        }
        const a=next.props.find(i=>i.id===drag.p.id),[x,y]=point(e);
        a.x=x+drag.dx;a.y=y+drag.dy;
        paint(null,next);
      }
    };
    target.onpointerup=target.onpointercancel=target.onlostpointercapture=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      clearTimeout(drag.hold);
      const peek=target.classList.contains('sb-peek');
      target.classList.remove('sb-peek');
      const {copy,moved,p,dx,dy,tilt:delta}=drag;drag=null;copy?.remove();
      if(peek)return;
      if(e.type!=='pointerup'){paint();return}
      if(!moved){
        if(piece)wear(p);
        else{
          active=active===p.id?null:p.id;
          if(active){category=movable(p)?'props':'clothes';leaf.hidden=false}
          draw();
        }
        return;
      }
      if(delta!==undefined){
        active=p.id;category='clothes';leaf.hidden=false;
        if(delta)turn(delta);else draw();
        return;
      }
      const [x,y]=point(e);
      const area=q('.sb-scene').getBoundingClientRect();
      if(q('.sb-closet').contains(document.elementFromPoint(e.clientX,e.clientY))){
        if(!piece)wear(p);else paint();
      }
      else if(e.clientX>=area.left&&e.clientX<=area.right&&e.clientY>=area.top&&e.clientY<=area.bottom){
        const pos=inView({x:x+dx,y:y+dy},windowView());
        wear(p,[pos.x,pos.y]);
      }
      else paint();
    };
  }
  bindDrag(board);
  function dismiss(){
    active=null;category='clothes';leaf.hidden=false;
    cancelAnimationFrame(anim);
  }
  function photoView(){
    const land=q('.sb-land').getBoundingClientRect(),r=board.getBoundingClientRect();
    return {...windowView(),landWidth:land.width/r.width,landLeft:(land.left-r.left)/r.width};
  }
  // Following the album link twice must not put an already placed companion away.
  function showCompanion(p){
    if(!placed(get().state,p.id))return wear(p);
    active=p.id;category='props';render();
  }
  return {draw,wear,remember,dismiss,photoView,showCompanion};
}
