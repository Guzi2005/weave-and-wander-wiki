// All selection coordinates and the radius are in source pixels, never CSS pixels.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,Math.round(v)));
export const maxRadius=box=>Math.floor(Math.min(box.w,box.h)/2);
export const sameBox=(a,b)=>a.x===b.x&&a.y===b.y&&a.w===b.w&&a.h===b.h&&(a.radius||0)===(b.radius||0);

export function cropBox(frame,box){
  const w=clamp(box.w,1,frame.w),h=clamp(box.h,1,frame.h);
  const x=clamp(box.x,frame.x,frame.x+frame.w-w);
  const y=clamp(box.y,frame.y,frame.y+frame.h-h);
  return {x,y,w,h,radius:clamp(box.radius||0,0,maxRadius({w,h}))};
}

export function cropField(frame,box,key,value){
  if(!Number.isFinite(value))return box;
  const next={...box};
  if(key==='x'||key==='y'){
    const size=key==='x'?'w':'h';
    next[key]=frame[key]+clamp(value,0,frame[size]-1);
    next[size]=Math.min(box[size],frame[key]+frame[size]-next[key]);
  }else if(key==='w'||key==='h'){
    const pos=key==='w'?'x':'y';
    next[key]=clamp(value,1,frame[pos]+frame[key]-box[pos]);
  }else next.radius=value;
  return cropBox(frame,next);
}

export function dragBox(frame,box,part,dx,dy){
  if(part==='move')return cropBox(frame,{...box,x:box.x+dx,y:box.y+dy});
  let left=box.x,top=box.y,right=left+box.w,bottom=top+box.h;
  if(part.includes('w'))left=clamp(left+dx,frame.x,right-1);
  if(part.includes('e'))right=clamp(right+dx,left+1,frame.x+frame.w);
  if(part.includes('n'))top=clamp(top+dy,frame.y,bottom-1);
  if(part.includes('s'))bottom=clamp(bottom+dy,top+1,frame.y+frame.h);
  return cropBox(frame,{x:left,y:top,w:right-left,h:bottom-top,radius:box.radius});
}

export function hitBox(box,x,y,slopX,slopY){
  const u=x-box.x,v=y-box.y;
  if(u<-slopX||v<-slopY||u>box.w+slopX||v>box.h+slopY)return 'draw';
  const edge=(d,size,gap)=>Math.min(d,size-d)<=Math.min(gap,size/3);
  const h=edge(u,box.w,slopX)?(u<box.w/2?'w':'e'):'';
  const vEdge=edge(v,box.h,slopY)?(v<box.h/2?'n':'s'):'';
  return vEdge+h||'move';
}

export function cropSettings(frame,box){
  return {width:frame.w,height:frame.h,x:box.x-frame.x,y:box.y-frame.y,w:box.w,h:box.h,radius:box.radius||0};
}

export function reuseCrop(frame,s){
  if(!s||!['width','height','x','y','w','h','radius'].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0)
    ||!s.w||!s.h||s.x+s.w>s.width||s.y+s.h>s.height||s.radius>maxRadius(s))return null;
  // Reuse relative margins, but keep the requested corner radius in pixels.
  const scaleX=frame.w/s.width,scaleY=frame.h/s.height;
  return cropBox(frame,{x:frame.x+s.x*scaleX,y:frame.y+s.y*scaleY,w:s.w*scaleX,h:s.h*scaleY,radius:s.radius});
}
