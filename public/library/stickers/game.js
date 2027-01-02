import {coveredScan} from './covers.js';
import {furniture,furnitureById,furnitureImage,loadFurniture,propScale} from './furniture.js';
import {albumFor,plateLabel} from './books.js';
import {byId,players,movable,toyOutfit,albumPlates,wearable,pageHref,pieceKind,fitting,wearAs,wearers} from './plates.js';
import {placed,clamp,surprise,scene,castFrames,moveActor,leaveStage,worn,stageView,inView,turnAngle} from './model.js';
import {tile,propAt,actorAt,stage,avatar} from './paint.js';
import {backdrop} from './scenery.js';
import {foldFor,nearestFold,projectRoom} from './fold-room.js';
import {sets} from './backdrops.js';
import {pieceNoteStrips,renderCaptions} from './caption.js';
import {lineIcon} from '../line-icons.js';

const tabs=[
  ['people','人物','users-group'],['clothes','衣橱','hanger'],
  ['props','道具','basket'],['furniture','家具','home-move'],['scenes','布景','images']
];
const dimensionIcon=solid=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+
  (solid?'<path d="M12 2 21 7v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/><path d="M12 12 21 7v10l-9 5z" fill="currentColor" opacity=".22" stroke="none"/>':
    '<path d="M3 4h18v16H3z"/><path d="M3 14h18" stroke-dasharray="2 3"/><path d="M3 14h18v6H3z" fill="currentColor" opacity=".14" stroke="none"/>')+'</svg>';

export function gameMarkup(page,btn){
  const plates=albumPlates(albumFor(page));
  const countries=[...new Set(page.pieces.map(p=>p.country).filter(Boolean))];
  const selector=countries.length?'<select class="sb-countries" aria-label="按原版国名筛选衣帽"><option value="">全部衣帽</option>'+
    countries.map(name=>'<option>'+name+'</option>').join('')+'</select>':'';
  const index=plates.findIndex(p=>p.id===page.id);
  const turn=(offset,icon)=>{
    if(plates.length===1)return '';
    const dest=plates[(index+offset+plates.length)%plates.length];
    return '<a href="'+pageHref(dest)+'" aria-label="前往'+plateLabel(dest)+'" title="'+plateLabel(dest)+'">'+lineIcon(icon)+'</a>';
  };
  const tool=(cmd,label,icon)=>'<button type="button" data-cmd="'+cmd+'" aria-label="'+label+'" title="'+label+'">'+lineIcon(icon)+'</button>';
  return '<section class="sb-game" aria-label="换装小游戏">'+
    '<div class="sb-scene"><canvas class="sb-land" aria-hidden="true"></canvas>'+
    '<canvas class="sb-board" aria-label="纸偶舞台，可拖动人物和道具，左右拖动帽子调整角度，方向键微调。立体布景中拖动空白处转动房间"></canvas>'+
    '<div class="sb-note-preview" role="tooltip" hidden></div></div>'+
    '<div class="sb-cast" role="group" aria-label="在场角色，点头像切换衣橱"></div>'+
    '<div class="sb-closet">'+
      '<div class="sb-tabs" role="group" aria-label="打开或收起人物、衣橱、道具、家具和布景">'+
        tabs.map(([key,label,icon])=>btn(key,label,icon)).join('')+
      '</div>'+
      '<div class="sb-leaf">'+
        '<div class="sb-place">'+turn(-1,'chevron-left')+selector+btn('index',plateLabel(page))+turn(1,'chevron-right')+'</div>'+
        '<div class="sb-furniture-guide">'+'<select aria-label="家具图版"><option value="library">书房</option><option value="nursery">1905 儿童房</option><option value="kitchen">厨房</option><option value="cambridge">1910 儿童房</option></select>'+btn('guide','原页','book-2')+'</div>'+
        '<div class="sb-rack"></div><div class="sb-thumb" aria-hidden="true"></div>'+
        '<div class="sb-lucky">'+btn('mix','随机换装','shuffle')+'</div>'+
        '<div class="sb-prop" hidden>'+tool('toy-dress','玩偶换装','hanger')+tool('layer','移到人物后面','layers')+
          tool('smaller','缩小','minus')+tool('larger','放大','plus')+
          tool('turn-back','向左转','rotate')+tool('turn','向右转','rotate')+tool('remove','收起道具','x')+'</div>'+
      '</div>'+
    '</div>'+
    '<div class="sb-tools">'+
      '<div class="sb-dimensions" role="group" aria-label="布景模式">'+
        '<button type="button" data-cmd="flat" aria-label="平面布景" title="展开为平面" aria-pressed="true">'+dimensionIcon(false)+'</button>'+
        '<button type="button" data-cmd="dimension" aria-label="立体布景" title="折起为立体布景" aria-pressed="false">'+dimensionIcon(true)+'</button>'+
      '</div>'+tool('undo','撤回','arrow-back-up')+tool('clear','重来','restore')+
      tool('expand','全屏','maximize')+btn('save','拍照','camera')+'</div>'+
  '</section>';
}

export function dressingRoom({root,action,use,focus,get,restore,render}){
  const q=s=>root.querySelector(s);
  const game=q('.sb-game'),board=q('.sb-board'),rack=q('.sb-rack');
  const sceneBox=q('.sb-scene'),caption=q('.sb-note-preview');
  const past=[];
  let sceneRequest=0,projectionKey;
  const land=q('.sb-land'),toggle=q('[data-cmd=dimension]');
  function roomView(yaw){
    const {state,room,page}=get();
    if(!state||!board.clientWidth||!board.clientHeight)return;
    const {background:id,folded}=state;
    const view=windowView(),angle=yaw??state.yaw??0;
    const key=folded?[id,angle,view.width,view.height,view.x,view.left,view.right,view.floor].join(':'):id+':'+(id==='travel'?page.id:'');
    if(key===projectionKey)return;
    if(folded&&room.images.has(id))projectRoom(land,room.images.get(id),id,angle,view);
    else backdrop(land,page.id,id,room);
    projectionKey=key;
  }
  const collection=q('.sb-furniture-guide select');
  collection.onchange=()=>{active=null;lastCategory=null;draw()};
  let category='clothes',lastPage,lastActor,lastCategory,lastToy,drag,active,anim;
  let noteHover=null,noteFocus=null,noteTouch=null,noteBrief=null,noteTimer=0,noteRenderedPiece=null,noteRenderedImg=null;
  const remember=()=>{
    past.push(structuredClone(get().state));
    if(past.length>40)past.shift();
  };
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  function windowView(){
    const inset=parseFloat(getComputedStyle(game).getPropertyValue('--inset'))/100;
    const view=stageView(board.clientWidth,board.clientHeight,inset||0);
    const r=board.getBoundingClientRect(),s=view.width/r.width;
    const closet=q('.sb-closet').getBoundingClientRect(),tools=q('.sb-tools').getBoundingClientRect();
    const edge=closet.top<r.bottom-2?closet.right:r.left;
    const right=tools.height>tools.width?tools.left:r.right;
    view.left=(edge-r.left+10)*s-view.x;
    view.right=(right-r.left-10)*s-view.x;
    if(tools.width>=tools.height)view.floor=(tools.top-r.top-10)*s-view.y;
    if(view.right-view.left<230){view.left=0;view.right=760}
    return view;
  }
  const paint=(fold,state=get().state)=>{
    if(state&&board.clientWidth&&board.clientHeight)stage(board,get().img,get().page,state,{fold,view:windowView()});
  };
  function clearCaptions(){
    clearTimeout(noteTimer);noteTimer=0;
    noteHover=noteFocus=noteTouch=noteBrief=null;
    noteRenderedPiece=noteRenderedImg=null;
    caption.hidden=true;caption.replaceChildren();delete caption.dataset.piece;
    caption.style.removeProperty('left');caption.style.removeProperty('top');
  }
  function figureBoxes(){
    const {page,state}=get();
    if(!page||!state||!board.clientWidth||!board.clientHeight)return [];
    const view=windowView(),r=board.getBoundingClientRect();
    if(!view.width||!view.height||!r.width||!r.height)return [];
    const sx=r.width/view.width,sy=r.height/view.height;
    return castFrames(page,state,view).map(f=>{
      const doll=byId(page,f.id),look=state.looks[f.id]||{};
      const boxes=[doll.box];
      for(const id of [look.outfit,look.outer,look.expression,look.leftShoe,look.rightShoe,look.shoes,look.hat]){
        const p=byId(page,id),fit=p&&fitting(p,f.id);
        if(!fit?.fit)continue;
        const extra=((p.printScale??1)-1)/2,dx=p.box[2]*extra,dy=p.box[3]*extra;
        boxes.push([fit.fit[0]-dx,fit.fit[1]-dy,p.box[2]+2*dx,p.box[3]+2*dy]);
      }
      let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
      for(const [x,y,w,h] of boxes){
        minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x+w);maxY=Math.max(maxY,y+h);
      }
      const X=px=>r.left+(view.x+f.x+(px-f.center)*f.scale)*sx;
      const Y=py=>r.top+(view.y+f.y+(py-f.baseline)*f.scale)*sy;
      return {left:X(minX),top:Y(minY),right:X(maxX),bottom:Y(maxY)};
    });
  }
  function placeCaption(target){
    const host=sceneBox.getBoundingClientRect();
    const cw=caption.offsetWidth,ch=caption.offsetHeight;
    if(!cw||!ch||!host.width||!host.height)return;
    const pad=8;
    const leftEdge=host.left+pad,topEdge=host.top+pad;
    const maxLeft=Math.max(leftEdge,host.right-cw-pad);
    const maxTop=Math.max(topEdge,host.bottom-ch-pad);
    const clampX=x=>Math.max(leftEdge,Math.min(maxLeft,x));
    const clampY=y=>Math.max(topEdge,Math.min(maxTop,y));
    const obstacles=[];
    for(const sel of ['.sb-closet','.sb-cast','.sb-tools','.sb-prop','.sb-lucky']){
      for(const el of game.querySelectorAll(sel)){
        if(el.hidden)continue;
        const r=el.getBoundingClientRect();
        if(r.width&&r.height)obstacles.push(r);
      }
    }
    obstacles.push(...figureBoxes());
    const targetRect=target?.getBoundingClientRect();
    if(targetRect?.width&&targetRect?.height)obstacles.push(targetRect);
    const xs=[leftEdge,maxLeft,(host.left+host.right-cw)/2];
    const ys=[topEdge,maxTop,(host.top+host.bottom-ch)/2];
    if(targetRect?.width){
      xs.push(targetRect.right+10,targetRect.left-cw-10,targetRect.left,targetRect.right-cw,(targetRect.left+targetRect.right-cw)/2);
      ys.push(targetRect.top-ch-10,targetRect.bottom+10,targetRect.top,targetRect.bottom-ch,(targetRect.top+targetRect.bottom-ch)/2);
    }
    const closet=game.querySelector('.sb-closet')?.getBoundingClientRect();
    if(closet?.width)xs.push(closet.right+12);
    const cast=game.querySelector('.sb-cast')?.getBoundingClientRect();
    if(cast?.width)ys.push(cast.bottom+10);
    const tools=game.querySelector('.sb-tools')?.getBoundingClientRect();
    if(tools?.height)ys.push(tools.top-ch-10);
    const cx=targetRect?.width?targetRect.left+targetRect.width/2:host.left+host.width/2;
    const cy=targetRect?.height?targetRect.top+targetRect.height/2:host.top+host.height/2;
    let best=null,bestScore=Infinity;
    for(const x0 of xs)for(const y0 of ys){
      const left=clampX(x0),top=clampY(y0),rect={left,right:left+cw,top,bottom:top+ch};
      let collision=0;
      for(const o of obstacles){
        const w=Math.min(rect.right,o.right)-Math.max(rect.left,o.left);
        const h=Math.min(rect.bottom,o.bottom)-Math.max(rect.top,o.top);
        if(w>0&&h>0)collision+=w*h;
      }
      const value=collision*10000+Math.hypot(left+cw/2-cx,top+ch/2-cy);
      if(value<bestScore){bestScore=value;best={left,top}}
    }
    if(!best)return;
    caption.style.left=(best.left-host.left)+'px';
    caption.style.top=(best.top-host.top)+'px';
  }
  function syncCaption(){
    const activeTarget=[noteTouch,noteHover,noteFocus].find(el=>el?.isConnected);
    let targetEl=activeTarget||null,piece=targetEl?byId(get().page,targetEl.dataset.item||targetEl.dataset.person):null;
    if(!activeTarget&&noteBrief){
      piece=byId(get().page,noteBrief.piece.id)||noteBrief.piece;
      targetEl=noteBrief.target?.isConnected?noteBrief.target:null;
    }
    const strips=piece?pieceNoteStrips(piece):[];
    const img=get().img;
    if(!piece||!strips.length||!img){
      noteRenderedPiece=noteRenderedImg=null;
      caption.hidden=true;caption.replaceChildren();delete caption.dataset.piece;
      return;
    }
    if(noteRenderedPiece!==piece||noteRenderedImg!==img){
      renderCaptions(caption,img,strips);
      noteRenderedPiece=piece;noteRenderedImg=img;
      caption.dataset.piece=piece.id;
    }
    caption.hidden=false;
    placeCaption(targetEl);
  }
  function briefCaption(piece,target=null){
    if(!piece)return;
    clearTimeout(noteTimer);noteTimer=0;
    if(!pieceNoteStrips(piece).length){
      noteBrief=null;syncCaption();return;
    }
    noteBrief={piece,target};
    syncCaption();
    noteTimer=setTimeout(()=>{
      if(noteBrief?.piece!==piece)return;
      noteBrief=null;noteTimer=0;syncCaption();
    },2600);
  }
  const observer=new ResizeObserver(()=>{if(board.isConnected){clearCaptions();roomView();paint()}else observer.disconnect()});
  observer.observe(board);
  function wear(p,position,target){
    const {page,state}=get();
    if(wearable(p)){
      target??=fitting(p,state.actor)?state.actor:wearers(page,p)[0]?.id;
      if(!fitting(p,target))return;
    }
    remember();
    const toy=byId(page,target)?.toy;
    active=toy?target:movable(p)||p.kind==='head'?p.id:null;
    category=p.furniture?'furniture':movable(p)||toy?'props':'clothes';
    use(p,position,target);
    briefCaption(p,rack.querySelector('[data-item="'+p.id+'"]'));
    if(!worn(get().state,p,target)||reduced())return;
    if(p.tabs.length&&get().fold){
      const start=performance.now();
      function step(time){
        if(!board.isConnected)return;
        const progress=clamp((time-start)/330,0,1);
        paint({id:p.id,actor:target,open:Math.cos(progress*Math.PI/2)});
        if(progress<1)anim=requestAnimationFrame(step);
      }
      anim=requestAnimationFrame(step);
    }else board.animate([{transform:'translateY(-4px)'},{transform:'translateY(0)'}],{duration:190});
  }
  const leaf=q('.sb-leaf'),expand=q('[data-cmd=expand]');
  q('[data-cmd=mix]').title='随机换装';
  q('[data-cmd=save]').title='拍照';
  expand.hidden=!document.fullscreenEnabled;
  root.onfullscreenchange=()=>{
    clearCaptions();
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

  const cast=q('.sb-cast');
  function chooseActor(actor){
    clearCaptions();
    active=null;leaf.hidden=false;category='clothes';focus(actor);
  }
  function drawCast(page,state,img){
    const old=new Map([...cast.children].map(b=>[b.dataset.actor,b]));
    for(const id of state.cast){
      const doll=byId(page,id);
      let b=old.get(id);
      if(!b){
        b=document.createElement('button');b.type='button';
        b.dataset.actor=id;b.append(document.createElement('canvas'));
        b.onclick=()=>chooseActor(byId(get().page,id));
        cast.insertBefore(b,cast.children[state.cast.indexOf(id)]||null);
      }
      b.title=doll.name;b.setAttribute('aria-label','切换到'+doll.name);
      b.setAttribute('aria-pressed',id===state.actor);
      if(lastPage!==page||b.dataset.look!==JSON.stringify(state.looks[id])){
        avatar(b.firstChild,img,page,doll,state.looks[id]);
        b.dataset.look=JSON.stringify(state.looks[id]);
      }
    }
    for(const [id,b] of old)if(!state.cast.includes(id))b.remove();
  }
  // Overlay the scroll thumb so it never takes width from the prints.
  const thumb=q('.sb-thumb');
  let scrolling,grip,touchPreview;
  function positionThumb(){
    const height=rack.clientHeight,range=rack.scrollHeight-height;
    thumb.hidden=range<=1||height<=30||!['scenes','furniture','clothes'].includes(category);
    if(thumb.hidden)return;
    const size=Math.max(30,height*height/rack.scrollHeight);
    thumb.style.height=size+'px';
    thumb.style.top=(rack.offsetTop+(height-size)*rack.scrollTop/range)+'px';
  }
  const rackSize=new ResizeObserver(positionThumb);
  rackSize.observe(rack);
  rack.onscroll=()=>{
    positionThumb();
    if(thumb.hidden)return;
    thumb.classList.add('sb-scrolling');
    clearTimeout(scrolling);
    scrolling=setTimeout(()=>thumb.classList.remove('sb-scrolling'),650);
  };
  thumb.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    thumb.setPointerCapture(e.pointerId);
    grip={y:e.clientY,top:rack.scrollTop,ratio:(rack.scrollHeight-rack.clientHeight)/(rack.clientHeight-thumb.offsetHeight)};
  };
  thumb.onpointermove=e=>{
    if(grip&&thumb.hasPointerCapture(e.pointerId))rack.scrollTop=grip.top+(e.clientY-grip.y)*grip.ratio;
  };
  thumb.onlostpointercapture=()=>{grip=null};
  thumb.onwheel=e=>{
    if(e.ctrlKey)return;
    e.preventDefault();
    rack.scrollTop+=e.deltaY*([1,16,rack.clientHeight][e.deltaMode]||1);
  };
  function scenePreview(b){
    const frame=document.createElement('span');
    frame.className='sb-print';
    frame.append(...b.childNodes);
    if(b.classList.contains('sb-foldable')){
      const badge=document.createElement('i');
      badge.className='sb-fold-badge';badge.innerHTML=dimensionIcon(true);
      frame.append(badge);
    }
    b.append(frame);
    function align(){
      // On the bottom strip, expand towards the middle of the screen.
      const box=b.getBoundingClientRect(),bounds=rack.getBoundingClientRect();
      b.classList.toggle('sb-inward',box.left+box.width/2>bounds.left+bounds.width/2);
    }
    b.onpointerenter=b.onfocus=align;
    b.onpointerup=e=>{
      if(e.pointerType==='mouse')return;
      rack.querySelector('.sb-tapped')?.classList.remove('sb-tapped');
      clearTimeout(touchPreview);
      b.classList.add('sb-tapped');
      touchPreview=setTimeout(()=>b.classList.remove('sb-tapped'),1500);
    };
    return frame.firstChild;
  }
  function bindNote(b,p){
    if(pieceNoteStrips(p).length){
      b.removeAttribute('title');
      b.addEventListener('pointerenter',e=>{
        if(e.pointerType!=='mouse')return;
        noteHover=b;syncCaption();
      });
      b.addEventListener('pointerleave',e=>{
        if(e.pointerType!=='mouse'||noteHover!==b)return;
        noteHover=null;syncCaption();
      });
      b.addEventListener('focus',()=>{
        if(!b.matches(':focus-visible'))return;
        noteFocus=b;syncCaption();
      });
      b.addEventListener('blur',()=>{
        if(noteFocus!==b)return;
        noteFocus=null;syncCaption();
      });
    }
  }
  let rackRequest=0;
  const countries=q('.sb-countries');
  if(countries)countries.onchange=()=>{
    lastCategory=null;draw();rack.scrollTo(0,0);
  };
  function drawRack({page,state,img,room,toy}){
    clearCaptions();
    rack.replaceChildren();
    const request=++rackRequest,button=q('[data-cmd=furniture]');
    button.removeAttribute('aria-busy');
    if(category==='furniture'&&furniture.some(p=>p.furniture===collection.value&&!furnitureImage(p))){
      button.setAttribute('aria-busy','true');
      loadFurniture(null,collection.value).then(()=>{
        if(request!==rackRequest||!root.isConnected)return;
        lastCategory=null;draw();
      },()=>{
        if(request!==rackRequest)return;
        button.removeAttribute('aria-busy');
        lastCategory=null;
        q('.sb-bottom output').textContent='家具未能加载，请重试。';
      });
      return;
    }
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
    if(category==='people'&&page.recordId){
      const {volume,readPages}=get(),pages=readPages();
      for(const other of volume){
        const b=option(other.title);
        b.dataset.sheet=other.id;
        const picture=other===page?img:new Image();
        if(other!==page)picture.src=other.src;
        (other===page?Promise.resolve():picture.decode()).then(()=>{
          if(!b.isConnected)return;
          const saved=other===page?state:pages[other.id];
          stage(b.firstChild,other===page?picture:coveredScan(other,picture),other,scene(other,{looks:saved?.looks}));
        }).catch(()=>b.firstChild.remove());
        b.onclick=()=>{
          if(page!==other)location.hash=pageHref(other);
          category='clothes';draw();
        };
      }
    }else if(category==='people'){
      for(const actor of players(page)){
        const b=option(actor.name);
        b.dataset.person=actor.id;
        bindNote(b,actor);
        tile(b.firstChild,img,actor,0);
        b.onclick=e=>{
          const current=get().state;
          if(current.cast.includes(actor.id)&&current.cast.length>1){
            remember();leaveStage(current,actor.id);
            focus(byId(page,current.actor));
          }else{
            if(!current.cast.includes(actor.id))remember();
            chooseActor(actor);
            briefCaption(actor);
          }
          if(e.detail===0)q('[data-cmd='+category+']').focus({preventScroll:true});
        };
      }
    }else if(category==='scenes'){
      for(const {id,title,detail} of [...sets,{id:'paper',title:'素纸'}]){
        const b=option(title);
        if(detail){
          const source=document.createElement('small');
          source.textContent=detail;
          b.lastChild.append(source);
          b.setAttribute('aria-label',title+' · '+detail);
        }
        b.dataset.background=id;
        if(foldFor(id))b.classList.add('sb-foldable');
        b.removeAttribute('title');
        const canvas=scenePreview(b);
        if(id==='paper'||room.images.has(id))backdrop(canvas,page.id,id,room,true);
        else{
          room.load(id,true).then(image=>{
            if(image&&b.parentNode===rack)backdrop(canvas,page.id,id,room,true);
          });
        }
        b.onclick=async()=>{
          toggle.removeAttribute('aria-busy');
          const request=++sceneRequest;
          const current=get().state;
          const status=q('.sb-bottom output'),error='布景未能加载，请重新选择。';
          if(status.textContent===error)status.textContent='';
          if(current.background===id)return;
          if(id!=='paper'&&!room.images.has(id)){
            b.setAttribute('aria-busy','true');
            const image=await room.load(id);
            b.removeAttribute('aria-busy');
            // A later choice, page turn or undo takes precedence over a slow download.
            if(request!==sceneRequest||get().state!==current||!b.isConnected)return;
            if(!image){
              status.textContent=error;
              return;
            }
            backdrop(canvas,page.id,id,room,true);
          }
          remember();current.background=id;
          if(!foldFor(id)){delete current.folded;delete current.yaw}
          render();
        };
      }
    }else{
      for(const p of category==='furniture'?furniture:page.pieces){
        if(category==='clothes'&&countries?.value&&p.country!==countries.value)continue;
        if(p.furniture&&p.furniture!==collection.value)continue;
        if(toy){
          if(p.id!==toy&&!fitting(p,toy))continue;
        }else if(category!=='furniture'&&(category==='props'?!movable(p):!fitting(p,state.actor)))continue;
        const b=option(p.name);
        b.dataset.item=p.id;
        tile(b.firstChild,img,p);
        if(p.furniture==='library'||p.furniture==='cambridge'){
          const number=document.createElement('small');
          number.textContent=p.id.split('-').at(-1).replace(/[a-d]$/,'');
          b.append(number);
        }
        bindNote(b,p);
        b.onclick=e=>{if(e.detail===0)wear(p,undefined,toy)};
        bindDrag(b,p,toy);
      }
    }
    rack.style.setProperty('--items',rack.childElementCount);
    rack.dataset.size=rack.childElementCount;
    positionThumb();
  }
  let lastBackground;
  function draw(){
    sceneRequest++;
    cancelAnimationFrame(anim);
    const {page,state,img,room}=get();
    if(lastPage!==page||lastActor!==state.actor)clearCaptions();
    if(lastBackground!==state.background){
      const group=sets.find(s=>s.id===state.background)?.furniture;
      if(group&&collection.value!==group){collection.value=group;lastCategory=null}
    }
    drawCast(page,state,img);
    if((lastPage!==page&&state.background==='travel')||lastBackground!==state.background){
      projectionKey=null;
      game.dataset.background=state.background;
      lastBackground=state.background;
    }
    game.dataset.dimension=state.folded?'3d':'2d';
    game.toggleAttribute('data-net',!!foldFor(state.background)&&!state.folded);
    q('[data-cmd=flat]').setAttribute('aria-pressed',!state.folded);
    toggle.title=state.folded?'左右键转动房间，Home 回正':'折起为立体布景';
    toggle.setAttribute('aria-pressed',!!state.folded);
    toggle.removeAttribute('aria-busy');
    board.title=state.folded?'拖动纸偶在地板上移动，拖动空白处转动房间':'';
    const hat=active&&active===state.looks[state.actor].hat;
    if(!hat&&!state.props.some(a=>a.id===active))active=null;
    const clothes=q('[data-cmd=clothes]');
    clothes.disabled=!page.pieces.some(p=>fitting(p,state.actor));
    const props=q('[data-cmd=props]');
    props.disabled=!page.pieces.some(movable);
    if(props.disabled&&category==='props')category='clothes';
    if(clothes.disabled&&category==='clothes')category=props.disabled?'people':'props';
    // Keep the one-piece hanger for Cherry. A larger wardrobe opens beside
    // the selected toy, and touching the props tab returns to the whole tray.
    const companion=category==='props'&&byId(page,active);
    const quick=companion?.toy&&toyOutfit(page,companion);
    const toy=companion?.toy&&page.pieces.some(p=>p!==quick&&fitting(p,active))?active:null;
    const source=furnitureById(active)?.furniture;
    if(source&&collection.value!==source){collection.value=source;lastCategory=null}
    game.dataset.category=category;
    for(const [name] of tabs){
      const tab=q('[data-cmd='+name+']');
      tab.setAttribute('aria-pressed',name===category&&!leaf.hidden);
      tab.setAttribute('aria-expanded',name===category&&!leaf.hidden);
      tab.title=toy&&name==='props'?'返回全部道具':(category===name&&!leaf.hidden?'收起':'打开')+tab.textContent;
    }
    if(lastCategory!==category||(category!=='scenes'&&(lastPage!==page||lastActor!==state.actor||lastToy!==toy))){
      drawRack({page,state,img,room,toy});
    }
    lastPage=page;lastActor=state.actor;lastCategory=category;lastToy=toy;
    for(const b of rack.children){
      const {person,background,item}=b.dataset;
      const p=byId(page,item);
      const on=b.dataset.sheet?b.dataset.sheet===page.id:person?state.cast.includes(person):background?state.background===background:
        wearable(p)?worn(state,p,toy||state.actor):placed(state,item);
      if(person){
        const label=byId(page,person).name;
        b.title=(on?(state.cast.length>1?'离场':'换装'):'登场')+' · '+label;
        b.setAttribute('aria-label',b.title);
        b.lastChild.textContent=label+(!on?' · 登场':state.cast.length>1?' · 离场':'');
      }
      b.setAttribute('aria-pressed',on);b.classList.toggle('sb-used',on);
    }
    q('.sb-prop').hidden=!active;
    const outfit=!toy&&quick;
    const change=q('[data-cmd=toy-dress]');
    change.hidden=!outfit;
    if(outfit){
      change.title=(placed(state,outfit.id)?'脱下':'穿上')+outfit.name;
      change.setAttribute('aria-label',change.title);
    }
    const layer=q('[data-cmd=layer]');
    layer.hidden=!furnitureById(active);
    const behind=!!state.props.find(a=>a.id===active)?.behind;
    layer.title=behind?'移到人物前面':'移到人物后面';
    layer.setAttribute('aria-label',layer.title);
    layer.setAttribute('aria-pressed',String(behind));
    q('[data-cmd=smaller]').hidden=q('[data-cmd=larger]').hidden=!!hat;
    const remove=q('[data-cmd=remove]'),item=byId(page,active);
    remove.title=hat?'摘下头饰':'收起'+(item?.toy||item?.pet?pieceKind(item):'道具');
    remove.setAttribute('aria-label',remove.title);
    q('.sb-lucky').hidden=!!active||category!=='clothes'||rack.childElementCount<2;
    q('[data-cmd=undo]').disabled=!past.length;
    const positions=state.folded?state.floorPositions:state.positions;
    q('[data-cmd=clear]').disabled=!state.props.length&&!positions?.[state.actor]&&!Object.keys(state.looks[state.actor]).length;
    roomView();
    paint();
  }
  action('flat',()=>{
    const {state}=get();
    sceneRequest++;toggle.removeAttribute('aria-busy');
    if(!state.folded)return;
    remember();delete state.folded;delete state.yaw;
    render();
  });
  action('dimension',async()=>{
    const {state,room}=get();
    if(!state.folded){
      const request=++sceneRequest;
      const id=nearestFold(state.background);
      const status=q('.sb-bottom output');
      if(status.textContent==='布景未能加载，请重新选择。')status.textContent='';
      toggle.setAttribute('aria-busy','true');
      const image=await room.load(id);
      if(request!==sceneRequest||get().state!==state||!toggle.isConnected)return;
      toggle.removeAttribute('aria-busy');
      if(!image){q('.sb-bottom output').textContent='布景未能加载，请重新选择。';return}
      remember();state.background=id;state.folded=true;state.yaw=0;
    }
    render();
  });
  toggle.onkeydown=e=>{
    const {state}=get();
    if(!state.folded||!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();remember();
    state.yaw=e.key==='Home'?0:clamp(state.yaw+(e.key==='ArrowLeft'?-5:5),-30,30);
    render();
  };
  for(const [tab] of tabs)action(tab,()=>{
    clearCaptions();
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
    delete reset[state.folded?'floorPositions':'positions']?.[state.actor];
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
  action('layer',()=>changeProp(a=>{if(a.behind)delete a.behind;else a.behind=true}));
  action('smaller',()=>changeProp(a=>a.scale=Math.max(.5,a.scale-.2)));
  action('larger',()=>changeProp(a=>a.scale=Math.min(2,a.scale+.2)));
  action('toy-dress',()=>{
    const {page}=get(),suit=toyOutfit(page,byId(page,active));
    if(suit)wear(suit,undefined,active);
  });
  function tilt(state,id,delta){
    const look=state.looks[state.actor];
    if(id===look.hat)look.hatAngle=turnAngle(look.hatAngle??wearAs(byId(get().page,id),state.actor).angle??0,delta);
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
  action('remove',()=>wear(furnitureById(active)||byId(get().page,active)));
  board.tabIndex=0;
  board.onkeydown=e=>{
    if(active&&(e.key==='['||e.key===']')){
      e.preventDefault();turn((e.key==='['?-1:1)*(e.shiftKey?5:1));return;
    }
    const d={ArrowUp:[0,-15],ArrowDown:[0,15],ArrowLeft:[-15,0],ArrowRight:[15,0]}[e.key];
    if(!d||drag)return;
    e.preventDefault();
    if(!active){
      const {page,state}=get();
      remember();moveActor(page,state,state.actor,windowView(),...d);render();return;
    }
    if(get().state.looks[get().state.actor].hat===active)return turn(Math.sign(d[0]||d[1]));
    changeProp(a=>Object.assign(a,inView({...a,x:a.x+d[0],y:a.y+d[1]},windowView())));
  };
  const point=e=>{
    const r=board.getBoundingClientRect(),view=windowView();
    return [(e.clientX-r.left)*view.width/r.width-view.x,(e.clientY-r.top)*view.height/r.height-view.y];
  };
  function bindDrag(target,piece,toy){
    target.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||drag)return;
      if(e.pointerType==='touch'&&noteBrief){
        clearTimeout(noteTimer);noteTimer=0;noteBrief=null;syncCaption();
      }
      const {state,page}=get(),[x,y]=point(e);
      const ctx=board.getContext('2d');
      const front=piece||propAt(ctx,page,state,x,y,windowView());
      const hit=!front&&actorAt(ctx,page,state,x,y,windowView());
      const object=front||(!hit&&propAt(ctx,page,state,x,y,windowView(),true));
      if(hit?.hat&&hit.doll.id!==state.actor){chooseActor(hit.doll);return}
      const p=object||hit?.hat||hit?.doll;
      if(!p){
        active=null;draw();
        if(state.folded){
          drag={id:e.pointerId,room:state,x:e.clientX,yaw:state.yaw};
          target.setPointerCapture(e.pointerId);
        }
        return;
      }
      const prop=!piece&&state.props.find(i=>i.id===p.id);
      const a=prop&&inView(prop,windowView());
      drag={id:e.pointerId,p,person:!!hit&&!hit.hat,start:[x,y],x:e.clientX,y:e.clientY,dx:a?a.x-x:0,dy:a?a.y-y:0};
      target.setPointerCapture(e.pointerId);
      if(piece&&e.pointerType==='touch'){
        drag.hold=setTimeout(()=>{
          if(!drag||drag.id!==e.pointerId||drag.moved)return;
          drag.previewed=true;
          if(pieceNoteStrips(piece).length){
            noteTouch=target;syncCaption();
          }else target.classList.add('sb-peek');
        },400);
      }
    };
    target.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      if(drag.room){
        drag.yaw=clamp(Math.round(drag.room.yaw+90*(e.clientX-drag.x)/board.clientWidth),-30,30);
        if(drag.room===get().state){
          roomView(drag.yaw);paint(null,{...drag.room,yaw:drag.yaw});
        }
        return;
      }
      if(!drag.moved){
        if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
        clearTimeout(drag.hold);
        if(drag.previewed){
          drag.previewed=false;
          if(noteTouch===target){noteTouch=null;syncCaption()}
        }
        target.classList.remove('sb-peek');
        drag.moved=true;cancelAnimationFrame(anim);clearCaptions();
        if(piece){
          const {img,page,state}=get();
          const copy=drag.copy=document.createElement('canvas');tile(copy,img,piece,0);
          const prop=state.props.find(a=>a.id===piece.id);
          const frame=castFrames(page,state,windowView())[0];
          const scale=propScale(piece,frame.propScale??frame.scale)*(prop?.scale??1);
          copy.style.height=copy.height*scale*board.getBoundingClientRect().height/board.height+'px';
          const tilt=prop?.angle??(state.looks[state.actor].hat===piece.id?state.looks[state.actor].hatAngle:null)??wearAs(piece,toy||state.actor)?.angle??piece.angle;
          if(tilt)copy.style.rotate=tilt+'deg';
          copy.className='sb-drag';game.append(copy);
        }
      }
      if(drag.copy){
        drag.copy.style.left=e.clientX+'px';drag.copy.style.top=e.clientY+'px';
      }else{
        const {state,page}=get(),next=scene(page,state);
        if(drag.person){
          const [x,y]=point(e);
          moveActor(page,next,drag.p.id,windowView(),x-drag.start[0],y-drag.start[1],drag.start);
          paint(null,next);return;
        }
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
      if(drag.room){
        const {room:state,yaw}=drag;drag=null;
        if(e.type==='pointerup'&&state===get().state&&state.yaw!==yaw){
          remember();state.yaw=yaw;render();
        }else{roomView();paint()}
        return;
      }
      const peek=target.classList.contains('sb-peek')||drag.previewed;
      target.classList.remove('sb-peek');
      if(noteTouch===target){noteTouch=null;syncCaption()}
      const {copy,moved,p,dx,dy,tilt:delta,person,start}=drag;drag=null;copy?.remove();
      if(peek)return;
      if(e.type!=='pointerup'){paint();return}
      if(person){
        if(!moved){chooseActor(p);return}
        const [x,y]=point(e),{page,state}=get();
        remember();active=null;
        moveActor(page,state,p.id,windowView(),x-start[0],y-start[1],start);
        focus(p);return;
      }
      if(!moved){
        if(piece)wear(p,undefined,toy);
        else{
          active=active===p.id?null:p.id;
          if(active){category=p.furniture?'furniture':movable(p)?'props':'clothes';leaf.hidden=false}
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
        const {state,page}=get();
        const hit=piece&&wearable(p)&&!toy?actorAt(board.getContext('2d'),page,state,x,y,windowView()):null;
        if(hit&&!fitting(p,hit.doll.id)){paint();return}
        wear(p,[pos.x,pos.y],toy||hit?.doll?.id);
      }
      else paint();
    };
  }
  bindDrag(board);
  function dismiss(){
    rackRequest++;lastCategory=null;
    sceneRequest++;
    clearCaptions();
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
  function turnPage(page){
    rackRequest++;lastCategory=null;
    clearCaptions();
    cancelAnimationFrame(anim);
    if(drag){clearTimeout(drag.hold);drag.copy?.remove();drag=null}
    past.length=0;active=null;
    const pages=albumPlates(albumFor(page)),i=pages.findIndex(p=>p.id===page.id);
    q('[data-cmd=index]').textContent=countries?'原页':plateLabel(page);
    q('[data-cmd=index]').title=page.recordId?'查看馆藏纸偶':'翻阅各篇';
    for(const a of q('.sb-place').querySelectorAll('a')){
      const next=pages[(i+(a.previousElementSibling?1:-1)+pages.length)%pages.length];
      a.href=pageHref(next);a.title='前往'+plateLabel(next);a.setAttribute('aria-label',a.title);
    }
  }
  return {draw,wear,remember,dismiss,photoView,showCompanion,turnPage};
}
