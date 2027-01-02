import {furnitureById,propScale,furnitureImage} from './furniture.js';
import {wearStack,stackRegions} from './layers.js';
import {drawScan} from './covers.js';
import {byId,wearAs} from './plates.js';
import {placed,castFrames,inView} from './model.js';

const hinge=t=>'M'+t.join(' ')+'Z';
const shape=p=>new Path2D([p.path,...p.holes].join(' '));
export function geometry(p){
  const d=shape(p);
  for(const t of p.tabs)d.addPath(new Path2D(hinge(t)));
  return d;
}
function draw(ctx,img,path,bounds){
  ctx.save();
  ctx.clip(path,'evenodd');
  if(bounds)drawScan(ctx,img,...bounds,...bounds);
  else drawScan(ctx,img);
  ctx.restore();
}
export function cut(ctx,img,p,open=0){
  draw(ctx,p.furniture?furnitureImage(p):img,shape(p),p.sheetId?p.box:null);
  if(open>0)for(const tab of p.tabs){
    // Scale along the normal to the crease, preserving the full length of the hinge.
    const [x,y,x2,y2]=tab,a=Math.atan2(y2-y,x2-x);
    ctx.save();
    ctx.translate(x,y);ctx.rotate(a);ctx.scale(1,open);ctx.rotate(-a);ctx.translate(-x,-y);
    draw(ctx,img,new Path2D(hinge(tab)));ctx.restore();
  }
}
export function tile(canvas,image,p,margin=10,showTabs=false,scanSize){
  const tabs=showTabs?p.tabs:[];
  const xs=tabs.flatMap(t=>t.filter((_,i)=>i%2===0)),ys=tabs.flatMap(t=>t.filter((_,i)=>i%2));
  const [x,y,w,h]=p.box;
  const x0=Math.min(x,...xs)-margin,y0=Math.min(y,...ys)-margin;
  const width=Math.max(x+w,...xs)+margin-x0,height=Math.max(y+h,...ys)+margin-y0;
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');
  ctx.translate(-x0,-y0);
  if(scanSize&&!showTabs){
    ctx.clip(shape(p),'evenodd');
    ctx.drawImage(image,0,0,...scanSize);
  }else cut(ctx,image,p,showTabs?1:0);
}
export function pick(ctx,page,x,y){
  return page.pieces.find(p=>ctx.isPointInPath(geometry(p),x,y,'evenodd'))||
    page.pieces.find(p=>[p.note,p.instructionNote].some(b=>b&&x>=b[0]&&x<=b[0]+b[2]&&y>=b[1]&&y<=b[1]+b[3]));
}
export function sheet(canvas,img,page,s,selected,read=false){
  canvas.width=page.width;canvas.height=page.height;
  const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
  if(!read)for(const p of page.pieces)if(placed(s,p.id)){
    const d=geometry(p);ctx.fillStyle='rgba(250,242,220,.9)';ctx.fill(d,'evenodd');
    ctx.setLineDash([9,8]);ctx.lineWidth=2;ctx.strokeStyle='#a38858';ctx.stroke(d);
  }
  if(!selected)return;
  if(read){
    ctx.lineWidth=2.5;ctx.strokeStyle='#a33f47cd';ctx.stroke(geometry(selected));
    ctx.fillStyle='#edbd4f40';
    for(const b of [selected.note,selected.instructionNote])if(b)ctx.fillRect(...b);
    return;
  }
  ctx.setLineDash([11,6]);ctx.lineWidth=4;ctx.strokeStyle='#b74829';
  ctx.stroke(geometry(selected));ctx.setLineDash([]);
  for(const b of [selected.note,selected.instructionNote])if(b){
    ctx.strokeStyle='#286d61';ctx.lineWidth=3;ctx.strokeRect(...b);
    ctx.fillStyle='#f1c95238';ctx.fillRect(...b);
  }
}
function propTransform(p,a,sheetScale){
  const [x,y,w,h]=p.box,scale=propScale(p,sheetScale)*a.scale;
  return new DOMMatrix().translate(a.x,a.y).rotate(a.angle).scale(scale).translate(-x-w/2,-y-h/2);
}
export function propAt(ctx,page,s,x,y,view,behind=false){
  const {scale,propScale:propSize=scale}=castFrames(page,s,view)[0];
  for(const a of [...s.props].reverse()){
    if(!!a.behind!==behind)continue;
    const p=furnitureById(a.id)||byId(page,a.id),pos=propTransform(p,view?inView(a,view):a,propSize).inverse().transformPoint({x,y});
    if(ctx.isPointInPath(shape(p),pos.x,pos.y,'evenodd'))return p;
    const look=p.toy&&s.looks[p.id];
    if(look&&hitLayer(ctx,page,p,look,pos.x,pos.y))return p;
  }
}
function offset(p){
  return [p.fit[0]-p.box[0],p.fit[1]-p.box[1]];
}
export const brim=p=>p.brim===undefined?p.front:p.brim;
function fitMatrix(p,angle=p.angle||0){
  const [x,y,w,h]=p.box,cx=x+w/2,cy=y+h/2;
  return new DOMMatrix().translate(...offset(p)).translate(cx,cy).rotate(angle).scale(p.printScale??1).translate(-cx,-cy);
}
export function hitsFit(ctx,p,x,y,angle,behind=false){
  const pos=fitMatrix(p,angle).inverse().transformPoint({x,y});
  return ctx.isPointInPath(shape(p),pos.x,pos.y,'evenodd')&&
    (!behind||!brim(p)||ctx.isPointInPath(new Path2D(brim(p)),pos.x,pos.y));
}
// Clip the printed shoe on each dressed foot independently, for picking too.
function underShoes(doll,look,inFront){
  if(!doll.shoeMasks)return;
  const keep=new Path2D();
  keep.rect(...doll.box);
  for(const [key,path] of Object.entries(doll.shoeMasks)){
    if(look[key]&&inFront(key))keep.addPath(new Path2D(path));
  }
  return keep;
}
// Both painting and picking use the same per-wearer stack. The automatic
// silhouette rules only apply to pieces worn in front of the printed doll.
function composition(page,doll,look,ghost){
  const stack=wearStack(page,doll,look),body=stack.indexOf(doll);
  const above=stack.slice(body+1);
  const front=id=>above.find(p=>p.id===id&&p.id!==ghost);
  const dress=wearAs(front(look.outfit),doll.id);
  const hat=wearAs(front(look.hat),doll.id);
  const keep=underShoes(doll,look,key=>!!front(look[key]));
  return {stack,body,dress,hat,expression:front(look.expression),keep,layers:stackRegions(doll,stack,ghost)};
}

export function hitLayer(ctx,page,doll,look,x,y){
  const {stack,body,dress,hat,expression,keep,layers}=composition(page,doll,look);
  const inside=path=>ctx.isPointInPath(path,x,y,'evenodd');
  const ink=inside(shape(doll))&&(!keep||inside(keep));
  const region=ink&&layers.find(r=>inside(new Path2D(r.path)));
  const points=ink&&!region;
  const hand=points&&dress?.over&&inside(new Path2D(dress.over));
  let visible=points&&(!dress?.keep||inside(new Path2D(dress.keep)));
  if(dress?.kind==='full'&&y>doll.neck&&!(dress.showLegs&&y>=doll.legs)&&
      !(dress.keepArms&&y<=doll.neck+dress.keepArms)&&
      !(doll.features&&Math.abs(x-doll.features[0])<=17&&y<=doll.neck+16))visible=false;
  if(expression&&Number.isFinite(doll.chin)&&y<doll.chin)visible=false;
  if((hat?.wax||hat?.tuckBow)&&doll.tuck&&inside(new Path2D(doll.tuck)))visible=false;
  if(dress?.face&&!dress.openFace&&!(y>=doll.legs&&(dress.kind!=='full'||dress.showLegs))){
    const [dx,dy]=offset(dress);
    if(!ctx.isPointInPath(new Path2D(dress.path),x-dx,y-dy))visible=false;
  }
  let behind;
  for(let i=stack.length-1;i>=0;i--){
    const item=stack[i];
    if(i===body){if(visible)return doll;continue}
    if(region?.target===item.id&&region.position==='front')return doll;
    if(hand&&item.id===(look.outer||dress.id))return doll;
    const part=wearAs(item,doll.id);
    if(hitsFit(ctx,part,x,y,item.kind==='head'?look.hatAngle:undefined)){
      if(item.id!==hat?.id||!brim(part))return item;
      behind=item;
      const f=doll.features;
      const face=f&&((x-f[0])/f[2])**2+((y-f[1])/f[3])**2<1;
      if(!face&&hitsFit(ctx,part,x,y,look.hatAngle,true))return item;
    }
    if(region?.target===item.id&&region.position==='back')return doll;
    if(item.id===dress?.id)for(const [sx,sy,w,h,dx,dy] of dress.wrists||[]){
      const u=x-dx,v=y-dy;
      if(u>=sx&&u<=sx+w&&v>=sy&&v<=sy+h&&ctx.isPointInPath(shape(doll),u,v,'evenodd')&&
        !layers.some(r=>ctx.isPointInPath(new Path2D(r.path),u,v,'evenodd')))return doll;
    }
  }
  return behind;
}
// Pick in reverse paint order. In a folded room the nearest feet take priority.
function paintOrder(page,s,view){
  const frames=castFrames(page,s,view);
  if(s.folded||s.positions)frames.sort((a,b)=>(s.folded?a.y-b.y:0)||(a.id===s.actor)-(b.id===s.actor));
  return frames;
}
export function actorAt(ctx,page,s,x,y,view){
  for(const f of paintOrder(page,s,view).reverse()){
    const u=(x-f.x)/f.scale+f.center,v=(y-f.y)/f.scale+f.baseline;
    const doll=byId(page,f.id);
    const hit=hitLayer(ctx,page,doll,s.looks[f.id],u,v);
    if(hit)return {doll,hat:hit.kind==='head'?hit:null};
  }
}
function fitted(ctx,img,p,fold,front=false,opacity=1,angle){
  ctx.save();ctx.globalAlpha=opacity;
  const m=fitMatrix(p,angle);
  ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);
  if(front)ctx.clip(new Path2D(brim(p)));
  cut(ctx,img,p,fold?.id===p.id?fold.open:0);
  ctx.restore();
}
// Clip only this doll, never erase pixels from the background or other actors.
// Separate inverse clips also handle holes and overlapping hand masks.
function exclude(ctx,layers){
  for(const {path} of layers){
    const outside=new Path2D(path);
    outside.rect(-20000,-20000,40000,40000);
    ctx.clip(outside,'evenodd');
  }
}
function bodyParts(ctx,img,doll,layers,target,position,shoes){
  for(let i=0;i<layers.length;i++){
    const r=layers[i];
    if(r.target!==target||r.position!==position)continue;
    ctx.save();
    if(shoes)ctx.clip(shoes,'evenodd');
    ctx.clip(new Path2D(r.path),'evenodd');
    exclude(ctx,layers.slice(0,i));
    cut(ctx,img,doll);
    ctx.restore();
  }
}
function clipBody(ctx,doll,outfit,hat,layers,keep){
  const [x,y,w,h]=doll.box;
  exclude(ctx,layers);
  if(keep)ctx.clip(keep,'evenodd');
  // A hood encloses the head even when the costume stops at the knees.
  if(outfit){
    if(outfit.keep)ctx.clip(new Path2D(outfit.keep));
    if(outfit.face&&!outfit.openFace){
      const silhouette=new Path2D();
      silhouette.addPath(new Path2D(outfit.path),new DOMMatrix().translate(...offset(outfit)));
      if(outfit.kind!=='full'||outfit.showLegs)silhouette.rect(x,doll.legs,w,y+h-doll.legs);
      ctx.clip(silhouette);
    }
    if(outfit.kind==='full'){
      ctx.beginPath();ctx.rect(x,y,w,doll.neck-y);
      if(doll.features)ctx.rect(doll.features[0]-17,doll.neck,34,16);
      if(outfit.showLegs)ctx.rect(x,doll.legs,w,y+h-doll.legs);
      // Jane's party dress includes stockings, but the sleeves are open.
      if(outfit.keepArms)ctx.rect(x,doll.neck,w,outfit.keepArms);
      ctx.clip();
    }
  }
  // Tuck the two protruding corners of the hair and bow behind the wig.
  // The cheek, jaw and neck are left to the printed opening itself.
  if((hat?.wax||hat?.tuckBow)&&doll.tuck){
    const keep=new Path2D(doll.tuck);
    keep.rect(...doll.box);
    ctx.clip(keep,'evenodd');
  }
}
function drawDoll(ctx,img,page,doll,look,fold,ghost){
  const {stack,body,dress,hat,expression,keep,layers}=composition(page,doll,look,ghost);
  const split=hat&&brim(hat);
  if(split)fitted(ctx,img,hat,fold,false,1,look.hatAngle);
  const over=dress?.over&&(stack.slice(body+1).findLast(p=>p.id===look.outer||p.id===dress.id));
  for(const item of stack){
    if(item===doll){
      ctx.save();
      clipBody(ctx,doll,dress,hat,layers,keep);
      if(expression&&Number.isFinite(doll.chin)){
        const [x,y,w,h]=doll.box;
        ctx.beginPath();ctx.rect(x,doll.chin,w,y+h-doll.chin);ctx.clip();
      }
      cut(ctx,img,doll);ctx.restore();
      continue;
    }
    const part=wearAs(item,doll.id);
    bodyParts(ctx,img,doll,layers,item.id,'back',keep);
    if(item.id===dress?.id)for(const [sx,sy,w,h,dx,dy] of dress.wrists||[]){
      ctx.save();ctx.translate(dx,dy);exclude(ctx,layers);
      ctx.beginPath();ctx.rect(sx,sy,w,h);ctx.clip();cut(ctx,img,doll);ctx.restore();
    }
    ctx.save();
    if(item===expression)clipBody(ctx,doll,dress,hat,layers,keep);
    const crown=item.id===hat?.id&&!!split;
    if(crown&&doll.features){
      const [cx,cy,rx,ry]=doll.features;
      ctx.beginPath();ctx.rect(-10000,-10000,20000,20000);
      ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);ctx.clip('evenodd');
    }
    fitted(ctx,img,part,fold,crown,ghost===part.id?.57:1,item.kind==='head'?look.hatAngle:undefined);
    ctx.restore();
    if(item===over){
      ctx.save();exclude(ctx,layers);ctx.clip(new Path2D(dress.over));cut(ctx,img,doll);ctx.restore();
    }
    bodyParts(ctx,img,doll,layers,item.id,'front',keep);
  }
}
export function avatar(canvas,img,page,doll,look){
  const [x,y,w]=doll.box,h=doll.neck-y;
  const size=Math.max(w*.82,h)*1.14;
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.translate(64,64);ctx.scale(128/size,128/size);
  ctx.translate(-x-w/2,-y-h*.48);
  drawDoll(ctx,img,page,doll,look);
}
const singleFrame=frame=>({...frame,x:380,y:878});
function positionDoll(ctx,f){
  ctx.translate(f.x,f.y);ctx.scale(f.scale,f.scale);ctx.translate(-f.center,-f.baseline);
}
export function fitGuides(ctx,doll,frame,view,scale){
  const [x,,w]=doll.box,unit=1/(frame.scale*scale);
  ctx.save();ctx.translate(view.x,view.y);positionDoll(ctx,singleFrame(frame));
  ctx.strokeStyle='#228473';ctx.lineWidth=1.7*unit;ctx.setLineDash([4*unit,5*unit]);
  for(const line of [doll.neck,doll.legs]){ctx.beginPath();ctx.moveTo(x-60,line);ctx.lineTo(x+w+60,line);ctx.stroke()}
  ctx.restore();
}
export function stage(canvas,img,page,s,{fold,ghost,active,frame,view}={}){
  canvas.width=view?.width||760;canvas.height=view?.height||940;
  const ctx=canvas.getContext('2d');
  ctx.save();
  if(view)ctx.translate(view.x,view.y);
  const frames=frame?[{...singleFrame(frame),id:s.actor}]:paintOrder(page,s,view);
  const scale=frames[0].propScale??frames[0].scale;
  ctx.imageSmoothingQuality='high';
  for(const f of frames)if(f.shadow){
    ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.shadow,f.shadow*.16);
    const contact=ctx.createRadialGradient(0,0,0,0,0,1);
    contact.addColorStop(0,'#38241582');contact.addColorStop(1,'#38241500');
    ctx.fillStyle=contact;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  for(const a of s.props)if(a.behind)drawProp(a);
  for(const f of frames){
    const doll=byId(page,f.id);
    ctx.save();positionDoll(ctx,f);
    drawDoll(ctx,img,page,doll,s.looks[f.id],fold?.actor===f.id?fold:null,ghost);
    ctx.restore();
  }
  for(const a of s.props)if(!a.behind)drawProp(a);
  function drawProp(a){
    const p=furnitureById(a.id)||byId(page,a.id);
    const m=propTransform(p,view?inView(a,view):a,scale);
    ctx.save();ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);
    if(p.toy&&s.looks[p.id])drawDoll(ctx,img,page,p,s.looks[p.id],fold?.actor===p.id?fold:null,ghost);
    else cut(ctx,img,p);
    if(a.id===active){ctx.lineWidth=3/(propScale(p,scale)*a.scale);ctx.strokeStyle='#ae4529';ctx.setLineDash([9,6]);ctx.stroke(shape(p))}
    ctx.restore();
  }
  ctx.restore();
}
