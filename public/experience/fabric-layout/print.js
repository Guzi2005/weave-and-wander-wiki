import {canvas,tile,repeatSize} from '../atles/fabric.js';
import {makeTile} from '../plaid/weave.js';
import {layout,tileCanvas} from '../sansheng/render.js';
import {cutPatch,registeredCloth} from '../flat-cut/chapan-cloth.js';
import {bounds} from '../flat-cut/graph.js';
import {plateMaterial} from '../../library/nmp-cut.js';

export function fabric(source){
  if(source.schema==='plain')return {color:source.color};
  if(source.schema==='ww-atles'){
    const [w,h]=repeatSize(source);
    return {img:tile(source,192),w:w/5,h:h/5};
  }
  const img=source.schema==='ww-plaid'?makeTile(source.project,true,640):tileCanvas(layout(source));
  return {img,w:24,h:24*img.height/img.width};
}
export function swatch(el,source){
  const c=el.getContext('2d');
  if(source.color){c.fillStyle=source.color;c.fillRect(0,0,el.width,el.height);return}
  const pattern=c.createPattern(source.img,'repeat');
  const scale=Math.min(el.width/source.w,el.height*1.55/source.h);
  pattern.setTransform(new DOMMatrix().scale(scale*source.w/source.img.width,scale*source.h/source.img.height));
  c.fillStyle=pattern;c.fillRect(0,0,el.width,el.height);
}
export function clothDesk(paper,refresh){
  const stock=new Map(),cache=new WeakMap(),pieces=paper.pieces;
  const boxes=pieces.map(p=>bounds(p.points));
  const prints=boxes.map(b=>{
    const k=Math.min(7,1024/Math.max(b.w,b.h));
    return canvas(Math.max(1,b.w*k),Math.max(1,b.h*k));
  });
  function original(i){
    if(stock.has(i))return stock.get(i);
    const p=pieces[i],b=boxes[i],value={color:p.color};
    stock.set(i,value);
    const patch=cutPatch(paper,p.name);
    if(patch){
      const front=p.name.endsWith('前身'),w=front?32:b.w;
      Object.assign(value,{img:patch,w,h:b.h,dx:front&&p.x>0?b.w-w:0});
    }else if(['20060300008','20051700036'].includes(paper.source?.collection)&&!p.name.includes('包边')){
      const short=paper.source.collection==='20060300008';
      const part=p.name.endsWith('里布')?'lining':p.name.includes('袖')?'sleeve':short&&p.name.endsWith('通幅')?'fold':'body';
      const m=plateMaterial(short,part,p.place==='back');
      m.ready.then(ok=>{
        if(ok){
          const cuff=p.name.includes('挑花带'),h=b.h/(cuff?.24:part==='sleeve'&&!short?.76:1);
          Object.assign(value,{img:m.map.image,w:b.w,h,dy:cuff?-.76*h:0});
          m.map.dispose();refresh(i);
        }
        m.dispose();
      });
    }
    return value;
  }
  // A new colourway of the same motif keeps the original shoulder, cuff
  // and side-panel registration. Other patterns tile in local paper units.
  const registration=new Map(),registered=new Map();
  function prepare(ids,parts){
    registered.clear();
    if(!paper.atles)return;
    const groups=new Map();
    for(const i of ids){
      const v=parts[i],p=v.cloth||paper.atles.p;
      if(p.schema!=='ww-atles'||p.key!==paper.atles.p.key)continue;
      if(!v.cloth&&!v.x&&!v.y&&!v.angle&&!v.mirror&&v.scale===100)continue;
      if(!cutPatch(paper,pieces[i].name))continue;
      const key=JSON.stringify(p);
      if(!groups.has(key))groups.set(key,{p,ids:[]});
      groups.get(key).ids.push(i);
    }
    for(const [key,group] of groups){
      if(!registration.has(key)){
        if(registration.size>=4)registration.delete(registration.keys().next().value);
        registration.set(key,registeredCloth({...paper,atles:{...paper.atles,p:group.p}}));
      }
      const patches=registration.get(key)(parts.map(v=>v.cloth?{...v,cloth:null}:v));
      for(const i of group.ids)registered.set(i,patches.get(pieces[i].name));
    }
  }
  function print(i,v){
    const patch=registered.get(i);
    if(!patch&&v.cloth&&!cache.has(v.cloth))cache.set(v.cloth,fabric(v.cloth));
    const source=patch||!v.cloth?original(i):cache.get(v.cloth);
    const target=prints[i],ctx=target.getContext('2d'),{w,h}=boxes[i];
    ctx.setTransform(target.width/w,0,0,target.height/h,0,0);
    ctx.fillStyle=source.color||pieces[i].color;ctx.fillRect(0,0,w,h);
    if(source.img){
      if(patch){
        ctx.drawImage(patch,source.dx||0,0,source.w,source.h);
        return target;
      }
      const pattern=ctx.createPattern(source.img,'repeat'),s=v.scale/100;
      const a=new DOMMatrix().translate(w/2+v.x,h/2+v.y).rotate(v.angle).scale(v.mirror?-s:s,s);
      if(!v.cloth)a.translateSelf((source.dx||0)-w/2,(source.dy||0)-h/2);
      else a.translateSelf(-source.w/2,-source.h/2);
      a.scaleSelf(source.w/source.img.width,source.h/source.img.height);
      pattern.setTransform(a);ctx.fillStyle=pattern;ctx.fillRect(0,0,w,h);
    }
    return target;
  }
  return {prints,boxes,print,prepare};
}
