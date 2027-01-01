import {furnitureById,propScale,furnitureImage} from './furniture.js';
import {activeLayers} from './layers.js';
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
  const {scale}=castFrames(page,s,view)[0];
  for(const a of [...s.props].reverse()){
    if(!!a.behind!==behind)continue;
    const p=furnitureById(a.id)||byId(page,a.id),pos=propTransform(p,view?inView(a,view):a,scale).inverse().transformPoint({x,y});
    if(ctx.isPointInPath(shape(p),pos.x,pos.y,'evenodd'))return p;
    const look=p.toy&&s.looks[p.id];
    if(look&&hitsLook(ctx,page,p,look,pos.x,pos.y))return p;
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
function underShoes(doll,look,ghost){
  if(!doll.shoeMasks)return;
  const keep=new Path2D();
  keep.rect(...doll.box);
  for(const [key,path] of Object.entries(doll.shoeMasks)){
    if(look[key]&&look[key]!==ghost)keep.addPath(new Path2D(path));
  }
  return keep;
}
function hitsLook(ctx,page,doll,look,x,y){
  const keep=underShoes(doll,look);
  const dress=byId(page,look.outfit);
  const rule=activeLayers(doll,dress).find(r=>ctx.isPointInPath(new Path2D(r.path),x,y,'evenodd'));
  const covered=rule?.position!=='hide'&&ctx.isPointInPath(shape(doll),x,y,'evenodd')&&(!keep||ctx.isPointInPath(keep,x,y,'evenodd'))&&
    (rule||!dress?.keep||ctx.isPointInPath(new Path2D(dress.keep),x,y)||
      (dress.over&&ctx.isPointInPath(new Path2D(dress.over),x,y)));
  const hat=wearAs(byId(page,look.hat),doll.id);
  if(hat&&hitsFit(ctx,hat,x,y,look.hatAngle,covered))return hat;
  if(covered)return doll;
  for(const [sx,sy,w,h,dx,dy] of dress?.wrists||[]){
    const u=x-dx,v=y-dy;
    if(u>=sx&&u<=sx+w&&v>=sy&&v<=sy+h&&ctx.isPointInPath(shape(doll),u,v)&&
      !activeLayers(doll,dress).some(r=>ctx.isPointInPath(new Path2D(r.path),u,v,'evenodd')))return doll;
  }
  for(const key of ['outer','outfit','expression','leftShoe','rightShoe']){
    const p=wearAs(byId(page,look[key]),doll.id);
    if(p&&hitsFit(ctx,p,x,y))return doll;
  }
}
// Bring the selected figure forward without changing the print-order layout.
function paintOrder(page,s,view){
  const frames=castFrames(page,s,view);
  if(s.positions)frames.sort((a,b)=>(a.id===s.actor)-(b.id===s.actor));
  return frames;
}
export function actorAt(ctx,page,s,x,y,view){
  for(const f of paintOrder(page,s,view).reverse()){
    const u=(x-f.x)/f.scale+f.center,v=(y-f.y)/f.scale+f.baseline;
    const doll=byId(page,f.id);
    const hit=hitsLook(ctx,page,doll,s.looks[f.id],u,v);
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
function bodyParts(ctx,img,doll,layers,position,shoes){
  for(let i=0;i<layers.length;i++){
    const r=layers[i];
    if(r.position!==position)continue;
    ctx.save();
    if(shoes)ctx.clip(shoes,'evenodd');
    ctx.clip(new Path2D(r.path),'evenodd');
    exclude(ctx,layers.slice(0,i));
    cut(ctx,img,doll);
    ctx.restore();
  }
}
function drawDoll(ctx,img,page,doll,look,fold,ghost){
  const layer=id=>wearAs(byId(page,id),doll.id);
  const outfit=layer(look.outfit),hat=layer(look.hat),expression=layer(look.expression);
  const [x,y,w,h]=doll.box;
  // One continuous cutout behind the head fills the entire underside. Only the
  // crown crosses in front. Both passes share the pivot, rotation and outline.
  const split=hat&&brim(hat),opacity=hat&&ghost===hat.id?.57:1;
  if(split)fitted(ctx,img,hat,fold,false,opacity,look.hatAngle);
  ctx.save();
  const keep=underShoes(doll,look,ghost);
  const layers=activeLayers(doll,outfit&&ghost!==outfit.id?outfit:null);
  exclude(ctx,layers);
  if(keep)ctx.clip(keep,'evenodd');
  // A hood encloses the head even when the costume stops at the knees.
  if(outfit&&ghost!==outfit.id){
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
  if(expression){
    ctx.save();
    if(Number.isFinite(doll.chin)){
      ctx.beginPath();ctx.rect(x,doll.chin,w,y+h-doll.chin);ctx.clip();
    }
    cut(ctx,img,doll);ctx.restore();
    fitted(ctx,img,expression,fold,false,ghost===expression.id?.57:1);
  }else cut(ctx,img,doll);
  ctx.restore();
  bodyParts(ctx,img,doll,layers,'back',keep);
  for(const id of [look.leftShoe,look.rightShoe]){
    if(id)fitted(ctx,img,layer(id),fold,false,ghost===id?.57:1);
  }
  // Daisy's ball-jointed forearms meet the cuffs of the long sleeves.
  if(outfit?.wrists&&ghost!==outfit.id){
    for(const [sx,sy,w,h,dx,dy] of outfit.wrists){
      ctx.save();ctx.translate(dx,dy);exclude(ctx,layers);
      ctx.beginPath();ctx.rect(sx,sy,w,h);ctx.clip();cut(ctx,img,doll);ctx.restore();
    }
  }
  if(outfit)fitted(ctx,img,outfit,fold,false,ghost===outfit.id?.57:1);
  const outer=layer(look.outer);
  if(outer)fitted(ctx,img,outer,fold,false,ghost===outer.id?.57:1);
  if(outfit?.over&&ghost!==outfit.id){
    ctx.save();exclude(ctx,layers);ctx.clip(new Path2D(outfit.over));cut(ctx,img,doll);ctx.restore();
  }
  bodyParts(ctx,img,doll,layers,'front',keep);
  if(hat){
    ctx.save();
    // The six Dixon faces sit at different positions inside the same paper hood.
    if(doll.features&&split){
      const [cx,cy,rx,ry]=doll.features;
      ctx.beginPath();ctx.rect(-10000,-10000,20000,20000);
      ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);ctx.clip('evenodd');
    }
    fitted(ctx,img,hat,fold,!!split,opacity,look.hatAngle);
    ctx.restore();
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
export function stage(canvas,img,page,s,{fold,ghost,active,guides,frame,view}={}){
  canvas.width=view?.width||760;canvas.height=view?.height||940;
  const ctx=canvas.getContext('2d');
  ctx.save();
  if(view)ctx.translate(view.x,view.y);
  const frames=frame?[{...frame,id:s.actor,x:380,y:878}]:paintOrder(page,s,view);
  const {scale}=frames[0];
  ctx.imageSmoothingQuality='high';
  for(const a of s.props)if(a.behind)drawProp(a);
  for(const f of frames){
    const doll=byId(page,f.id),[x,,w]=doll.box;
    ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.scale,f.scale);ctx.translate(-f.center,-f.baseline);
    drawDoll(ctx,img,page,doll,s.looks[f.id],fold?.actor===f.id?fold:null,ghost);
    if(guides){
      ctx.strokeStyle='#228473';ctx.lineWidth=2;ctx.setLineDash([4,5]);
      for(const line of [doll.neck,doll.legs]){ctx.beginPath();ctx.moveTo(x-60,line);ctx.lineTo(x+w+60,line);ctx.stroke()}
    }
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
