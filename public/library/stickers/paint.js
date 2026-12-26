import {byId} from './plates.js';
import {placed} from './model.js';

const hinge=t=>'M'+t.join(' ')+'Z';
const shape=p=>new Path2D([p.path,...p.holes].join(' '));
export function geometry(p){
  const d=shape(p);
  for(const t of p.tabs)d.addPath(new Path2D(hinge(t)));
  return d;
}
function draw(ctx,img,path){
  ctx.save();
  ctx.clip(path,'evenodd');
  ctx.drawImage(img,0,0);
  ctx.restore();
}
export function cut(ctx,img,p,open=0){
  draw(ctx,img,shape(p));
  if(open>0)for(const tab of p.tabs){
    // Scale along the normal to the crease, preserving the full length of the hinge.
    const [x,y,x2,y2]=tab,a=Math.atan2(y2-y,x2-x);
    ctx.save();
    ctx.translate(x,y);ctx.rotate(a);ctx.scale(1,open);ctx.rotate(-a);ctx.translate(-x,-y);
    draw(ctx,img,new Path2D(hinge(tab)));ctx.restore();
  }
}
export function tile(canvas,image,p,margin=10,showTabs=false){
  const tabs=showTabs?p.tabs:[];
  const xs=tabs.flatMap(t=>t.filter((_,i)=>i%2===0)),ys=tabs.flatMap(t=>t.filter((_,i)=>i%2));
  const [x,y,w,h]=p.box;
  const x0=Math.min(x,...xs)-margin,y0=Math.min(y,...ys)-margin;
  const width=Math.max(x+w,...xs)+margin-x0,height=Math.max(y+h,...ys)+margin-y0;
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');
  ctx.translate(-x0,-y0);cut(ctx,image,p,showTabs?1:0);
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
  ctx.setLineDash([11,6]);ctx.lineWidth=4;ctx.strokeStyle='#b74829';
  ctx.stroke(geometry(selected));ctx.setLineDash([]);
  for(const b of [selected.note,selected.instructionNote])if(b){
    ctx.strokeStyle='#286d61';ctx.lineWidth=3;ctx.strokeRect(...b);
    ctx.fillStyle='#f1c95238';ctx.fillRect(...b);
  }
}
export function propSize(p,a){return 215*a.scale/Math.max(...p.box.slice(2))}
function propTransform(p,a){
  const [x,y,w,h]=p.box,scale=propSize(p,a);
  return new DOMMatrix().translate(a.x,a.y).rotate(a.angle).scale(scale).translate(-x-w/2,-y-h/2);
}
export function propAt(ctx,page,s,x,y){
  for(const a of [...s.props].reverse()){
    const p=byId(page,a.id),pos=propTransform(p,a).inverse().transformPoint({x,y});
    if(ctx.isPointInPath(geometry(p),pos.x,pos.y,'evenodd'))return p;
  }
}
function region(ctx,x,y,w,h){
  ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
}
function fitted(ctx,img,p,fold,front=false,opacity=1){
  const [x,y,sx,sy,angle=0]=p.fit;
  const [left,top,w,h]=p.box;
  ctx.save();ctx.globalAlpha=opacity;
  ctx.translate(x,y);ctx.rotate(angle*Math.PI/180);ctx.scale(sx,sy);ctx.translate(-left,-top);
  if(front)ctx.clip(new Path2D(p.front));
  const open=fold?.id===p.id?fold.open:0;
  if(p.warp?.some(Boolean)){
    // Piecewise shear about the waist. Each half keeps the centre line fixed.
    for(const half of [0,1]){
      ctx.save();
      const cy=top+h/2,dx=p.warp[half*2],dy=p.warp[half*2+1],r=(half?2:-2)/h;
      ctx.translate(0,cy);ctx.transform(1,0,dx*r,1+dy*r,0,0);ctx.translate(0,-cy);
      region(ctx,0,half?cy:0,2000,half?2000:cy);
      cut(ctx,img,p,open);ctx.restore();
    }
  }else cut(ctx,img,p,open);
  ctx.restore();
}
export function stage(canvas,img,page,s,{fold,ghost,active,guides}={}){
  canvas.width=760;canvas.height=940;
  const ctx=canvas.getContext('2d');
  const doll=byId(page,s.actor),look=s.looks[s.actor];
  const outfit=byId(page,look.outfit),hat=byId(page,look.hat);
  const [x,y,w,h]=doll.box;
  const top=Math.min(y,...[outfit,hat].filter(Boolean).map(p=>p.fit[1]));
  const bottom=Math.max(y+h,...[outfit,hat].filter(Boolean).map(p=>p.fit[1]+p.box[3]*p.fit[3]));
  const scale=Math.min(805/(bottom-top),475/w);
  ctx.imageSmoothingQuality='high';
  ctx.save();ctx.translate(380,878);ctx.scale(scale,scale);ctx.translate(-x-w/2,-bottom);
  if(hat?.front)fitted(ctx,img,hat,fold);
  ctx.save();
  if(outfit&&ghost!==outfit.id){
    if(outfit.face){
      const [ox,oy,sx,sy]=outfit.fit;
      const face=new Path2D();
      face.addPath(new Path2D(outfit.path),new DOMMatrix().translate(ox,oy).scale(sx,sy).translate(-outfit.box[0],-outfit.box[1]));
      ctx.clip(face);region(ctx,x,y,w,doll.neck-y);
    }
    else{
      ctx.beginPath();ctx.rect(x,y,w,doll.neck-y);
      if(outfit.kind==='body'&&!outfit.coversLegs)ctx.rect(x,doll.legs,w,y+h-doll.legs);
      ctx.clip();
    }
  }
  if(hat?.wax&&doll.facePath){
    const path=new Path2D(doll.facePath);path.rect(0,doll.neck-25,1080,1500);ctx.clip(path);
  }
  cut(ctx,img,doll);ctx.restore();
  if(outfit)fitted(ctx,img,outfit,fold,false,ghost===outfit.id?.57:1);
  if(hat)fitted(ctx,img,hat,fold,!!hat.front,ghost===hat.id?.57:1);
  if(guides){
    ctx.strokeStyle='#228473';ctx.lineWidth=2;ctx.setLineDash([4,5]);
    for(const line of [doll.neck,doll.legs]){ctx.beginPath();ctx.moveTo(x-60,line);ctx.lineTo(x+w+60,line);ctx.stroke()}
  }
  ctx.restore();
  for(const a of s.props){
    const p=byId(page,a.id);
    ctx.save();ctx.setTransform(propTransform(p,a));cut(ctx,img,p);
    if(a.id===active){ctx.lineWidth=3/propSize(p,a);ctx.strokeStyle='#ae4529';ctx.setLineDash([9,6]);ctx.stroke(shape(p))}
    ctx.restore();
  }
}
