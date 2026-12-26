import {clamp} from './model.js';
import {byId,wearable} from './plates.js';

export function bounds(points){
  const xs=points.map(a=>a[0]),ys=points.map(a=>a[1]);
  const x=Math.min(...xs),y=Math.min(...ys);
  return [x,y,Math.max(...xs)-x,Math.max(...ys)-y];
}
export function corners([x,y,w,h]){
  return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
}
// Trace just the printed slit. Extend both ends past the paper and close above
// the crown. Clipping to the current silhouette also handles later recuts.
export function brimPath(points){
  const line=points.slice();
  if(line.length<2)throw Error('请沿帽檐标出至少两点。');
  if(line[0][0]>line.at(-1)[0])line.reverse();
  if(line.some(([x],i)=>i&&x<=line[i-1][0]))throw Error('请从帽檐的一侧依次描到另一侧。');
  const path='M-100 '+line[0][1]+'L'+line.flat().join(' ')+'L10100 '+line.at(-1)[1]+'L10100 -100L-100 -100Z';
  if(path.length>=16000)throw Error('分界线过长。');
  return path;
}
export function noteBox(page,box,handle,start,point){
  if(handle==='move'){
    const [x,y,w,h]=box;
    return [clamp(x+point[0]-start[0],0,page.width-w),clamp(y+point[1]-start[1],0,page.height-h),w,h];
  }
  return bounds([handle==='new'?start:corners(box)[(handle+2)%4],point]);
}
// The origin of the cutout can change without moving the ink on the doll.
export function recut(p,path){
  const values=path.match(/-?\d+(?:\.\d+)?/g).map(Number),points=[];
  for(let i=0;i<values.length;i+=2)points.push([values[i],values[i+1]]);
  const box=bounds(points);
  if(!box[2]||!box[3]||path.length>=16000)throw Error('轮廓无效，请重新描画。');
  if(wearable(p)){
    p.fit[0]+=box[0]-p.box[0];
    p.fit[1]+=box[1]-p.box[1];
  }
  p.path=path;p.box=box;
}
export function moveFit(p,frame,initial,dx,dy){
  if(!wearable(p))return;
  p.fit=[initial[0]+Math.round(dx/frame.scale),initial[1]+Math.round(dy/frame.scale),1,1];
}
export function reassign(page,p,owner){
  if(wearable(p)){
    const from=byId(page,p.owner),to=byId(page,owner);
    if(to?.kind!=='person')throw Error('请选择纸偶。');
    // Keep the same position relative to the neckline of the new owner.
    const center=doll=>Math.round(doll.box[0]+doll.box[2]/2);
    p.fit[0]+=center(to)-center(from);
    p.fit[1]+=to.neck-from.neck;
  }
  if(p.kind!=='person')p.owner=owner;
}

// Page pixels stay out of the history. Only a replacement scan needs a new reference.
export function history(){
  const back=[],forward=[];
  let group,time;
  function travel(from,to,current){
    group=null;
    if(!from.length)return;
    to.push(current);
    return from.pop();
  }
  return {
    get canUndo(){return !!back.length},
    get canRedo(){return !!forward.length},
    record(before,key){
      const now=Date.now();
      if(!key||key!==group||now-time>650)back.push(before);
      if(back.length>60)back.shift();
      forward.length=0;group=key;time=now;
    },
    undo:current=>travel(back,forward,current),
    redo:current=>travel(forward,back,current)
  };
}
