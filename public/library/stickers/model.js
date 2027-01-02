import {furnitureById,furnitureStart} from './furniture.js';
import {checkedLayers,checkedStack} from './layers.js';
import {checkedCovers} from './covers.js';
import {byId,people,players,movable,toyOutfit,wearable,slot,editKey,fitting,wearAs,wearers} from './plates.js';

import {upgradeWorldCuts} from './world-cuts.js';
import {upgradeMatsue} from './matsue-cuts.js';
import {priorCuts,priorFolds} from './first-outlines.js';
import {foldFor,roomFrame,roomProjection} from './fold-room.js';
import {sets} from './backdrops.js';

export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const numbers=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<=10000);
const path=d=>typeof d==='string'&&d.length<16000&&/^M[MLQCZ0-9 ,.\-]+Z$/i.test(d);
const box=a=>numbers(a,4)&&a[2]>0&&a[3]>0;
const angle=v=>Number.isFinite(v)&&Math.abs(v)<=180;
export const turnAngle=(v,delta)=>((v+delta+180)%360+360)%360-180;
export function stageView(w,h,inset=0){
  const scale=Math.min(h/940,w*(1-inset)/760);
  const width=clamp(Math.round(w/scale),760,4096),height=clamp(Math.round(h/scale),940,4096);
  return {width,height,x:width*(1+inset)/2-380,y:height-940};
}
export function inView(item,view){
  const {x,y,width,height}=view;
  return {...item,x:clamp(item.x,12-x,width-12-x),y:clamp(item.y,12-y,height-12-y)};
}
export function checkedPage(base,edited){
  if(!edited||!Array.isArray(edited.pieces)||edited.pieces.length!==base.pieces.length||
    !(base.src===edited.src||/^\/media\/[a-z0-9_-]+\.webp$/i.test(edited.src)))throw Error('图版地址或贴片数量无效');
  const pieces=base.pieces.map((original,i)=>{
    const p=edited.pieces[i];
    if(!p||p.id!==original.id||!path(p.path)||!box(p.box)||
       !Array.isArray(p.holes)||!p.holes.every(path)||!Array.isArray(p.tabs)||!p.tabs.every(t=>numbers(t,8))||
       (p.note&&!box(p.note))||typeof p.name!=='string'||!p.name.trim()||typeof p.caption!=='string'||
       p.kind!==original.kind||(p.owner&&!people(base).some(d=>d.id===p.owner))||
       (wearable(p)&&(!numbers(p.fit,4)||p.fit[2]<=0||p.fit[3]<=0||!p.owner))||
       (p.warp&&!numbers(p.warp,4)))throw Error('请核对“'+original.name+'”的归属、文字和轮廓');
    const {path:d,box:bounds,name,caption,note,tabs,holes,owner,inferred}=p;
    // Keep the storage tuple compatible but discard old per-piece stretching and shear.
    const fit=wearable(p)?[p.fit[0],p.fit[1],1,1]:null;
    const piece={...original,path:d,box:bounds,name,caption,note,tabs,holes,owner,fit,inferred:!!inferred};
    if(original.noteParts&&original.note.some((v,i)=>v!==note?.[i]))delete piece.noteParts;
    if(p.layers!==undefined)piece.layers=checkedLayers(base,p,path);
    if(p.stack!==undefined)piece.stack=checkedStack(base,p);
    else delete piece.stack;
    if(p.kind==='head'||movable(original)){
      if(p.angle!==undefined&&!angle(p.angle))throw Error('贴片角度无效');
      if(p.angle)piece.angle=p.angle;else delete piece.angle;
    }
    if(p.kind==='head'&&p.brim!==undefined){
      if(p.brim!==null&&!path(p.brim))throw Error('帽檐分界线无效');
      piece.brim=p.brim;
    }
    if(wearable(piece)){
      delete piece.skipOwner;delete piece.fits;
      if(p.fits!==undefined){
        if(!p.fits||typeof p.fits!=='object'||Array.isArray(p.fits))throw Error('贴片适配无效');
        for(const [id,f] of Object.entries(p.fits)){
          if(id===owner||byId(base,id)?.kind!=='person'||!numbers(f?.fit,4)||
            f.fit[2]!==1||f.fit[3]!==1||f.angle!==undefined&&(p.kind!=='head'||!angle(f.angle)))
            throw Error('请核对“'+original.name+'”的试穿角色和位置');
          (piece.fits??={})[id]={fit:f.fit,...f.angle?{angle:f.angle}:{}};
        }
      }
      if(p.skipOwner){
        if(!piece.fits||p.skipOwner!==true)throw Error('请至少保留一位可穿戴角色');
        piece.skipOwner=true;
      }
    }
    return piece;
  });
  const page={...base,pieces,src:edited.src};
  if(edited.covers!==undefined)page.covers=checkedCovers(base,edited.covers);
  return page;
}
export function currentPage(base,rows){
  const row=rows?.find(r=>r.id===editKey(base));
  if(!row)return base;
  const [[,type,json]]=JSON.parse(row.changes);
  if(type!=='plate')throw Error('图版记录格式有误');
  const saved=JSON.parse(json);
  // The old shopping/pink cut was a shoulder tab of redcoat (December 1917, p. 33).
  if(base.id==='shopping'&&saved.pieces.some(p=>p.id==='pink')){
    saved.pieces=saved.pieces.filter(p=>p.id!=='pink');
    for(const piece of saved.pieces){
      if(piece.stack)piece.stack=piece.stack.filter(id=>id!=='pink');
      for(const layer of piece.layers??[])delete layer.wear.pink;
    }
  }
  // The paired shoes used to occupy the hat slot. Keep hand-fitted feet and
  // custom contours, correcting only the old labels and head-level anchors.
  if(base.id==='popon')for(const p of saved.pieces){
    const shoe=byId(base,p.id);
    if(shoe?.side!=='pair'||p.kind!=='head')continue;
    p.kind='shoe';
    if(p.name===(p.id==='red'?'红蝴蝶结':'红白蝴蝶结'))p.name=shoe.name;
    if(p.fit?.[1]<byId(base,'popon').legs){
      p.fit=shoe.fit.map((v,i)=>i<2?v+p.box[i]-shoe.box[i]:v);
    }
    delete p.angle;delete p.brim;
  }
  const page=checkedPage(base,saved);
  // Migrate only exact matches, preserving admin brush strokes, label edits
  // and each wearer's offset relative to the printed image.
  const prior=priorCuts[base.id];
  if(prior)page.pieces.forEach((piece,i)=>{
    if(piece.path!==prior[piece.id])return;
    const updated=base.pieces[i],id=base.id+'/'+piece.id;
    if(priorFolds[id]&&JSON.stringify(piece.tabs)===JSON.stringify(priorFolds[id])){
      piece.tabs=structuredClone(updated.tabs);
    }
    if(id==='dingle/plumes'&&piece.fit[0]===469&&piece.fit[1]===248)piece.fit=updated.fit.slice();
    for(const f of [piece,...Object.values(piece.fits||{})])if(f.fit){
      f.fit=[f.fit[0]+updated.box[0]-piece.box[0],f.fit[1]+updated.box[1]-piece.box[1],1,1];
    }
    piece.path=updated.path;piece.box=updated.box.slice();
  });
  // Older edits predate the shared wardrobe. Carry the original cutout offset
  // through any later trimming. A saved opt-out must remain an opt-out.
  if(!saved.fitVersion)page.pieces.forEach((piece,i)=>{
    const original=base.pieces[i];
    if(!original.fits||saved.pieces[i].fits!==undefined||piece.owner!==original.owner)return;
    piece.fits=structuredClone(original.fits);
    for(const {fit} of Object.values(piece.fits)){
      for(const axis of [0,1])fit[axis]+=piece.box[axis]-original.box[axis];
    }
  });
  upgradeWorldCuts(base,page);
  upgradeMatsue(base,page,saved);
  return {...page,revision:row.revision};
}
export function scene(page,old={}){
  const actors=people(page),looks={};
  for(const doll of actors){
    const look=looks[doll.id]={};
    if(doll.initialHat&&!old?.looks?.[doll.id])look.hat=doll.initialHat;
    for(const key of ['outfit','outer','expression','hat','leftShoe','rightShoe','shoes']){
      const p=byId(page,old?.looks?.[doll.id]?.[key]);
      if(fitting(p,doll.id)&&slot(p)===key)look[key]=p.id;
    }
    if(page.id==='popon'&&!look.shoes){
      const prior=byId(page,old?.looks?.[doll.id]?.hat);
      if(prior?.side==='pair'&&fitting(prior,doll.id))look.shoes=prior.id;
    }
    if(byId(page,look.outfit)?.face)delete look.hat;
    const tilt=old?.looks?.[doll.id]?.hatAngle;
    if(look.hat&&angle(tilt))look.hatAngle=tilt;
  }
  const props=[];
  for(const item of Array.isArray(old?.props)?old.props:[]){
    if(!movable(furnitureById(item?.id)||byId(page,item?.id))||props.some(p=>p.id===item.id))continue;
    if(!numbers([item.x,item.y,item.scale,item.angle],4))continue;
    props.push({id:item.id,...(item.behind===true&&furnitureById(item.id)?{behind:true}:{}),x:clamp(item.x,-4096,4096),y:clamp(item.y,-4096,4096),scale:clamp(item.scale,.5,2),angle:clamp(item.angle,-180,180)});
  }
  const background=['travel','paper'].includes(old?.background)||sets.some(set=>set.id===old?.background)?old.background:(page.background||'room');
  const actor=actors.some(p=>p.id===old?.actor)?old.actor:actors[0].id;
  const cast=players(page).filter(p=>Array.isArray(old?.cast)&&old.cast.includes(p.id)).map(p=>p.id);
  const state={actor,cast,looks,props,background};
  if(old?.folded===true&&sets.some(set=>set.id===background&&set.fold)){
    state.folded=true;
    state.yaw=Number.isFinite(old.yaw)?clamp(old.yaw,-30,30):0;
  }
  for(const doll of players(page)){
    for(const key of ['positions','floorPositions']){
      const pos=old?.[key]?.[doll.id];
      if(numbers(pos,2)&&pos.every(v=>v>=0&&v<=1))(state[key]??={})[doll.id]=pos.slice();
    }
  }
  invite(page,state,actor);
  return state;
}
// The active paper doll controls the wardrobe. Cast order stays in print order.
export function invite(page,s,id){
  if(!players(page).some(p=>p.id===id))return;
  s.actor=id;
  if(!s.cast.includes(id))s.cast=players(page).filter(p=>p.id===id||s.cast.includes(p.id)).map(p=>p.id);
}
export function leaveStage(s,id){
  if(s.cast.length<2||!s.cast.includes(id))return;
  s.cast=s.cast.filter(key=>key!==id);
  if(s.actor===id)s.actor=s.cast[0];
}
export function worn(s,p,id=s.actor){
  return wearable(p)&&s.looks[id]?.[slot(p)]===p.id;
}
// Earlier photos were taken on the illustrated travel stage.
export function photoScene(page,saved){
  return scene(page,{background:'travel',...saved});
}
export function placed(s,id){
  return s.props.some(p=>p.id===id)||Object.values(s.looks).some(v=>Object.values(v).includes(id));
}
// Measure the complete wardrobe, never the selected look. Everyone on the same
// printed sheet shares a ruler, including the tallest hat and the longest hem.
export function layout(page,actor){
  let height=1,radius=1,center,baseline,span;
  for(const doll of people(page)){
    const [x,y,w,h]=doll.box,cx=x+w/2;
    let top=y,bottom=y+h,half=w/2;
    radius=Math.max(radius,w/2);
    for(const p of page.pieces){
      const f=fitting(p,doll.id);
      if(!f)continue;
      const [left,start]=f.fit;
      const extra=((p.printScale??1)-1)/2,dx=p.box[2]*extra,dy=p.box[3]*extra;
      top=Math.min(top,start-dy);
      bottom=Math.max(bottom,start+p.box[3]+dy);
      half=Math.max(half,cx-left+dx,left+p.box[2]+dx-cx);
      radius=Math.max(radius,half);
    }
    height=Math.max(height,bottom-top);
    if(actor===doll.id){center=cx;baseline=bottom;span=half*2}
  }
  return {center,baseline,span,scale:Math.min(805/height,360/radius)};
}
// Stage, picking and photographs all use the same positions, including the
// portion of the window occupied by the open wardrobe on narrow screens.
export function castFrames(page,s,view){
  const ids=s.cast?.includes(s.actor)?s.cast:[s.actor];
  const frames=ids.map(id=>({id,...layout(page,id),x:380,y:878}));
  if(s.folded)return standOnFloor(page,s,frames,view);
  if(ids.length===1)return positionFrames(page,s,frames,view);
  const valid=Number.isFinite(view?.left)&&Number.isFinite(view.right)&&view.right-view.left>=230;
  const left=valid?view.left:0,right=valid?view.right:760;
  const floor=Number.isFinite(view?.floor)?clamp(view.floor,680,878):878;
  const span=frames.reduce((n,f)=>n+f.span,0);
  const gap=Math.min(54,(right-left)*.045);
  const scale=Math.min(frames[0].scale*(floor-73)/805,((right-left)-gap*(ids.length-1))/span);
  let x=(left+right-span*scale-gap*(ids.length-1))/2;
  for(const f of frames){
    f.x=x+f.span*scale/2;
    f.y=Math.min(floor,f.y-Math.min(140,(1-scale/f.scale)*380));
    f.scale=scale;
    x+=f.span*scale+gap;
  }
  return positionFrames(page,s,frames,view);
}
// Use the bottom of the actual doll and worn shoes, not the longest piece in its wardrobe.
function standOnFloor(page,s,frames,view){
  const room=roomProjection(s.background,s.yaw,view);
  const {zoom}=roomFrame(view,s.background);
  const height=room.height*.86*Math.min(1,3/frames.length);
  return frames.map((f,i)=>{
    const doll=byId(page,f.id),[,y,w,h]=doll.box;
    const at=s.floorPositions?.[f.id]??[(i+.5)/frames.length,.56];
    const foot=room.floorPoint(at);
    let baseline=y+h;
    for(const id of Object.values(s.looks[f.id])){
      const piece=byId(page,id);
      if(piece?.kind!=='shoe')continue;
      const shoe=wearAs(piece,f.id);
      if(shoe)baseline=Math.max(baseline,shoe.fit[1]+shoe.box[3]*(1+(shoe.printScale??1))/2);
    }
    const scale=f.scale/805*height*room.factor*foot.r;
    return {...f,x:foot.x,y:foot.y,baseline,scale,shadow:w*scale*.29,propScale:f.scale*.68*zoom,
      scaleSlope:room.depthSlope/foot.r};
  });
}
// Save the body center as a fraction of the window. Adding a companion changes
// the shared scale, so the feet and the crown are unreliable grab anchors.
function bodyOffset(page,f){
  const [,y,,h]=byId(page,f.id).box;
  return (f.baseline-y-h/2)*f.scale;
}
function centerInView(view,x,y){
  const {width=760,height=940,x:ox=0,y:oy=0,left=-ox,right=width-ox}=view||{};
  return [clamp(x,Math.max(-ox,left)+32,Math.min(width-ox,right)-32),
          clamp(y,32-oy,height-32-oy)];
}
function positionFrames(page,s,frames,view){
  const {width=760,height=940,x=0,y=0}=view||{};
  for(const f of frames){
    if(foldFor(s.background)&&view){
      const aspect=Array.isArray(foldFor(s.background))?752/1024:953/736;
      const height=Math.min(view.height,view.width*aspect);
      f.scale*=Math.min(1,height/1010);
      f.y=view.height/2-view.y+height*.39;
    }
    const pos=s.positions?.[f.id];
    if(!pos)continue;
    const [cx,cy]=centerInView(view,pos[0]*width-x,pos[1]*height-y);
    f.x=cx;f.y=cy+bodyOffset(page,f);
  }
  return frames;
}
export function moveActor(page,s,id,view,dx,dy,grab){
  if(!s.cast.includes(id)||!Number.isFinite(dx)||!Number.isFinite(dy))return;
  const f=castFrames(page,s,view).find(f=>f.id===id);
  if(!f)return;
  if(s.folded){
    const room=roomProjection(s.background,s.yaw,view);
    // Keep the grabbed point under the pointer as the figure changes size.
    if(grab){
      dy/=1+(grab[1]-f.y)*f.scaleSlope;
      dx-=(grab[0]-f.x)*f.scaleSlope*dy;
    }
    (s.floorPositions??={})[id]=room.floorPosition(f.x+dx,f.y+dy,.05);
    s.actor=id;
    return;
  }
  const {width=760,height=940,x=0,y=0}=view||{};
  const [cx,cy]=centerInView(view,f.x+dx,f.y-bodyOffset(page,f)+dy);
  (s.positions??={})[id]=[(cx+x)/width,(cy+y)/height];
  s.actor=id;
}
function moveProp(page,s,p,point){
  const at=s.props.findIndex(a=>a.id===p.id);
  const prev=at<0?null:s.props.splice(at,1)[0];
  if(!prev||point){
    if(p.furniture){
      const initial=prev||furnitureStart(p);
      const [x,y]=point||[initial.x,initial.y];
      s.props.push({id:p.id,scale:1,angle:0,...initial,x,y});
      return;
    }
    const i=s.props.length;
    const size=layout(page,s.actor).scale;
    const inset=Math.max(150,Math.min(380,p.box[2]*size/2+8));
    const [x,y]=point||[i%2?760-inset:inset,Math.min(770-230*Math.floor(i/2),883-p.box[3]*size/2)];
    s.props.push({id:p.id,scale:1,angle:p.angle||0,...prev,x,y});
  }
}
// Preserve the original actor IDs for old photographs, reading and pattern fitting.
export function enterPlay(page,s){
  const doll=byId(page,s.actor);
  if(!doll?.toy){invite(page,s,s.actor);return}
  invite(page,s,s.cast[0]||players(page)[0].id);
  if(!placed(s,doll.id))moveProp(page,s,doll);
}
export function playPiece(page,s,p,point,target){
  if(byId(page,s.actor)?.toy)invite(page,s,s.cast[0]||players(page)[0].id);
  if(wearable(p)){
    if(target&&!fitting(p,target))return;
    p=wearAs(p,target||s.actor)||wearAs(p,wearers(page,p)[0]?.id);
    if(!p)return;
  }
  if(p.toy&&p.kind==='person'){
    const outfit=toyOutfit(page,p);
    if(!placed(s,p.id)&&outfit&&!s.looks[p.id].outfit)s.looks[p.id].outfit=outfit.id;
    moveProp(page,s,p,point);
    if(!placed(s,p.id))s.looks[p.id]={};
    return;
  }
  const toy=byId(page,p.owner);
  if(wearable(p)&&toy?.toy){
    if(!placed(s,toy.id))moveProp(page,s,toy,point);
    dress(page,s,p,!point);
    return;
  }
  applyPiece(page,s,p,point);
}
export function applyPiece(page,s,p,point){
  if(p.kind==='person'){if(p.toy)s.actor=p.id;else invite(page,s,p.id);return}
  if(p.kind==='prop')return moveProp(page,s,p,point);
  if(!fitting(p,p.owner))p=wearAs(p,wearers(page,p)[0]?.id);
  dress(page,s,p,!point&&s.actor===p.owner);
  if(byId(page,p.owner)?.toy)s.actor=p.owner;else invite(page,s,p.owner);
}
function dress(page,s,p,toggle){
  const key=slot(p),look=s.looks[p.owner];
  if(p.face||key==='hat'&&(toggle||look.hat!==p.id))delete look.hatAngle;
  if(toggle&&look[key]===p.id){
    delete look[key];
    if(p.top&&p.top===look.outer)delete look.outer;
    if(p.skirt&&p.skirt===look.outfit){
      delete look.outfit;
      if(byId(page,p.skirt).pair===look.hat){delete look.hat;delete look.hatAngle}
    }
    if(p.pair&&look.hat===p.pair){delete look.hat;delete look.hatAngle}
  }
  else{
    if(key==='outfit'&&byId(page,look.outer)?.skirt)delete look.outer;
    if(p.top&&fitting(byId(page,p.top),p.owner))look.outer=p.top;
    if(p.skirt&&fitting(byId(page,p.skirt),p.owner))look.outfit=p.skirt;
    if(p.pair&&fitting(byId(page,p.pair),p.owner)){
      look.hat=p.pair;
      delete look.hatAngle;
    }
    if(p.face)delete look.hat;
    if(key==='hat'&&byId(page,look.outfit)?.face)delete look.outfit;
    look[key]=p.id;
  }
}
export function related(page,doll){
  return page.pieces.filter(p=>wearable(p)?fitting(p,doll.id):p.owner===doll.id||(!doll.toy&&!p.owner&&p.kind==='prop'));
}
// Pick a different wearable combination, even for a doll with a single outfit.
// The other doll and the scenery are never part of a wardrobe change.
export function surprise(page,s,random=Math.random){
  const available=page.pieces.filter(p=>fitting(p,s.actor));
  const hats=available.filter(p=>p.kind==='head');
  const choices=[];
  const shoes=Object.fromEntries(available.filter(p=>p.kind==='shoe').map(p=>[slot(p),p.id]));
  for(const outfit of available.filter(p=>slot(p)==='outfit')){
    const base={outfit:outfit.id};
    if(outfit.top&&fitting(byId(page,outfit.top),s.actor))base.outer=outfit.top;
    const looks=[base];
    if(!outfit.face)for(const hat of hats)looks.push({...base,hat:hat.id});
    choices.push(...looks);
    if(shoes.leftShoe&&shoes.rightShoe&&outfit.kind!=='full')choices.push(...looks.map(c=>({...c,...shoes})));
    for(const pair of available.filter(p=>p.side==='pair'))choices.push(...looks.map(c=>({...c,shoes:pair.id})));
  }
  if(!choices.length)for(const hat of hats)choices.push({hat:hat.id});
  const look=s.looks[s.actor];
  const next=choices.filter(c=>c.outfit!==look.outfit||c.hat!==look.hat||c.leftShoe!==look.leftShoe||c.rightShoe!==look.rightShoe||c.shoes!==look.shoes);
  if(!next.length)return;
  const expression=available.find(p=>p.id===look.expression&&slot(p)==='expression');
  s.looks[s.actor]={...next[Math.floor(random()*next.length)],...(expression?{expression:expression.id}:{})};
  const {outfit,hat}=s.looks[s.actor];
  return wearAs(byId(page,outfit||hat),s.actor);
}
export const storeKey='ww.sticker.dolly.world.v1';
export function readShelf(key=storeKey){
  try{
    const s=JSON.parse(localStorage.getItem(key));
    if(s?.pages&&Array.isArray(s.album))return s;
  }catch{}
  return {pages:{},album:[]};
}
