import {clamp} from './model.js';
import {byId,wearable,fitting,wearers} from './plates.js';

export function bounds(points){
  const xs=points.map(a=>a[0]),ys=points.map(a=>a[1]);
  const x=Math.min(...xs),y=Math.min(...ys);
  return [x,y,Math.max(...xs)-x,Math.max(...ys)-y];
}
export function corners([x,y,w,h]){
  return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
}
// Shape-preserving cubic interpolation through the chosen points. Work in
// wearing orientation, including the Dutch cap printed on its side.
function slit(line,point){
  const slopes=line.slice(1).map(([x,y],i)=>(y-line[i][1])/(x-line[i][0]));
  const tangent=i=>{
    if(!i)return slopes[0];
    if(i===slopes.length)return slopes[i-1];
    const a=slopes[i-1],b=slopes[i];
    return a*b>0?2*a*b/(a+b):0;
  };
  let path='L'+point(...line[0]);
  for(let i=1;i<line.length;i++){
    const [x,y]=line[i-1],[u,v]=line[i],d=(u-x)/3;
    path+='C'+point(x+d,y+d*tangent(i-1))+' '+point(u-d,v-d*tangent(i))+' '+point(u,v);
  }
  return path;
}

// A narrow live-wire search (Mortensen & Barrett, SIGGRAPH 1995). The
// printed slit may be dashed. A continuous, gently curving seam beats a
// detour around a flower or a nearby fold. User points remain fixed.
function followLine(line,light){
  const points=[];
  for(let i=1;i<line.length;i++){
    const [x,y]=line[i-1],[u,v]=line[i];
    const count=Math.ceil((u-x)/2);
    const a=i===1?y:line[i-2][1],b=i===line.length-1?v:line[i+1][1];
    const secant=(v-y)/(u-x);
    let m=(v-a)/(u-(line[i-2]?.[0]??x)),n=(b-y)/((line[i+1]?.[0]??u)-x);
    if(i===1)m=2*secant-n;
    if(i===line.length-1)n=2*secant-m;
    for(let j=0;j<count;j++){
      const t=j/count,q=1-t;
      points.push([x+(u-x)*t,y*q*q*(1+2*t)+v*t*t*(3-2*t)+(u-x)*t*q*(q*m-t*n),!j]);
    }
  }
  points.push([...line.at(-1),true]);
  const radius=7,size=2*radius+1;
  let cost=new Float32Array(size);
  const links=[];
  for(const [x,y,fixed] of points){
    const next=new Float32Array(size).fill(Infinity),parent=new Uint8Array(size);
    for(let j=0;j<size;j++){
      const d=j-radius;
      if(fixed&&d)continue;
      const a=light(x,y+d-3),b=light(x,y+d+3),c=light(x,y+d);
      const ink=Math.max(0,(a+b)/2-c)+.16*Math.abs(a-b);
      for(let k=Math.max(0,j-2);k<=Math.min(size-1,j+2);k++){
        const e=cost[k]+(k-j)**2*8+.39*d*d-Math.min(90,ink);
        if(e<next[j]){next[j]=e;parent[j]=k}
      }
    }
    links.push(parent);cost=next;
  }
  for(let i=points.length-1,j=radius;i>=0;i--){
    points[i][1]+=j-radius;j=links[i][j];
  }
  const result=[];
  for(let i=0;i<points.length;i++){
    const [x,y,fixed]=points[i];
    if(fixed)result.push([x,y]);
    else if(i%4===0)result.push([x,(points[i-1][1]+2*y+points[i+1][1])/4]);
  }
  return result;
}
export function brimPath(points,angle=0,light){
  const turn=Math.round(angle/90),c=Math.round(Math.cos(turn*Math.PI/2)),s=Math.round(Math.sin(turn*Math.PI/2));
  const line=points.map(([x,y])=>[x*c-y*s,x*s+y*c]);
  if(line.length<2)throw Error('请沿帽檐标出至少两点。');
  if(line[0][0]>line.at(-1)[0])line.reverse();
  if(line.some(([x],i)=>i&&x<=line[i-1][0]))throw Error('请从帽檐的一侧依次描到另一侧。');
  const xy=(x,y)=>[x*c+y*s,y*c-x*s];
  const point=(x,y)=>xy(x,y).map(n=>Math.round(n*10)/10).join(' ');
  const seam=light?followLine(line,(x,y)=>light(...xy(x,y))):line;
  const path='M'+point(-10100,line[0][1])+slit(seam,point)+'L'+point(10100,line.at(-1)[1])+
    'L'+point(10100,-10100)+'L'+point(-10100,-10100)+'Z';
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
// Shift-click continues the previous stroke. A drag always starts at pointer-down.
export function brushSegment(start,anchor,scale,shift){
  let straight=shift,dragged=false;
  return (point,held)=>{
    straight ||= held;
    dragged ||= Math.hypot(point[0]-start[0],point[1]-start[1])*scale>=3;
    return straight?[shift&&anchor&&!dragged?anchor:start,point]:null;
  };
}

export function revertedPiece(piece,original,mode){
  if(mode==='tab')return {...piece,tabs:structuredClone(original.tabs)};
  if(mode!=='trim')return structuredClone(original);
  const result=structuredClone(piece);
  // Keep placement adjustments, even for garments shared by several dolls.
  for(const f of [result,...Object.values(result.fits||{})]){
    if(f.fit)for(const i of [0,1])f.fit[i]+=original.box[i]-piece.box[i];
  }
  for(const key of ['path','box','holes','brim']){
    if(Object.hasOwn(original,key))result[key]=structuredClone(original[key]);
    else delete result[key];
  }
  return result;
}

// The origin of the cutout can change without moving the ink on the doll.
export function recut(p,path){
  const values=path.match(/-?\d+(?:\.\d+)?/g).map(Number),points=[];
  for(let i=0;i<values.length;i+=2)points.push([values[i],values[i+1]]);
  const box=bounds(points);
  if(!box[2]||!box[3]||path.length>=16000)throw Error('轮廓无效，请重新描画。');
  if(wearable(p)){
    for(const f of [p,...Object.values(p.fits||{})]){
      f.fit[0]+=box[0]-p.box[0];
      f.fit[1]+=box[1]-p.box[1];
    }
  }
  p.path=path;p.box=box;
}
export function moveFit(p,frame,initial,dx,dy,actor=p.owner){
  const f=fitting(p,actor);
  if(!f)return;
  f.fit=[initial[0]+Math.round(dx/frame.scale),initial[1]+Math.round(dy/frame.scale),1,1];
}
// Hats and clothing follow the neckline. Shoes follow the sole.
export function initialPosition(page,p,id){
  const from=byId(page,p.owner),to=byId(page,id);
  const cx=d=>Math.round(d.box[0]+d.box[2]/2);
  const anchor=d=>p.kind==='shoe'?d.box[1]+d.box[3]:d.neck;
  return [p.fit[0]+cx(to)-cx(from),p.fit[1]+anchor(to)-anchor(from),1,1];
}
export function setWearer(page,p,id,on){
  if(!wearable(p)||byId(page,id)?.kind!=='person'||!!fitting(p,id)===on)return;
  if(!on&&wearers(page,p).length===1)return;
  if(id===p.owner){
    if(on)delete p.skipOwner;else p.skipOwner=true;
  }else if(on){
    (p.fits??={})[id]={fit:initialPosition(page,p,id),...p.angle?{angle:p.angle}:{}};
  }else{
    delete p.fits[id];
    if(!Object.keys(p.fits).length)delete p.fits;
  }
}
export function reassign(page,p,owner){
  if(wearable(p)){
    if(byId(page,owner)?.kind!=='person')throw Error('请选择纸偶。');
    if(owner===p.owner)return;
    const next=fitting(p,owner);
    if(next){
      if(!p.skipOwner)p.fits[p.owner]={fit:p.fit,...p.angle?{angle:p.angle}:{}};
      p.fit=next.fit;
      if(next.angle)p.angle=next.angle;else delete p.angle;
      delete p.fits[owner];
      if(!Object.keys(p.fits).length)delete p.fits;
    }else p.fit=initialPosition(page,p,owner);
    delete p.skipOwner;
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
