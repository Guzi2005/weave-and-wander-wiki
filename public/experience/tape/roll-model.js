import {clamp} from './model.js';

export const core=15.5,thickness=.085,maxPull=200;
const tau=2*Math.PI;
export const radiusAt=length=>Math.sqrt(24.5**2-length*thickness/Math.PI);

// Follow the centreline from the free end to the winding. U=0 is the cut edge.
// The paper bends in the horizontal plane, so both edges travel the same distance.
export function pathFor(pull,repeat){
  const r=radiusAt(pull),start=.26;
  const path=[];
  let x=r*Math.sin(start),z=r*Math.cos(start);
  const sample=(a,s)=>({x,z,u:s/repeat,nx:Math.sin(a),nz:Math.cos(a)});
  const n=Math.ceil(pull/.45),step=pull/(n||1);
  const bend=t=>start+Math.min(1,pull/44)*(.35*Math.sin(t*tau)-.44*t);
  for(let i=1;i<=n;i++){
    const a=bend((i-.5)/n);
    x-=step*Math.cos(a);z+=step*Math.sin(a);
    path.push(sample(bend(i/n),pull-i*step));
  }
  path.reverse();
  let s=pull;
  // The last turn sits one paper thickness below the leading edge.
  for(let i=0;i<=320;i++){
    const t=i/320,a=start+t*tau,radius=r-t*thickness;
    const nextX=radius*Math.sin(a),nextZ=radius*Math.cos(a);
    if(i)s+=Math.hypot(nextX-x,nextZ-z);
    x=nextX;z=nextZ;path.push(sample(a,s));
  }
  return {r,path,join:n};
}
export function bitmapSize(doc,length,density){
  if(!Number.isFinite(length)||length<.1||!Number.isFinite(density)||density<=0)throw Error('请填写有效的长度与分辨率');
  const w=Math.max(1,Math.round(length*density)),h=Math.max(1,Math.round(doc.width*density));
  if(w>16384||h>16384||w*h>32000000)throw Error('图片过大，请缩短长度或降低分辨率');
  return {w,h,period:doc.length*density};
}
export function cuts(w,period){
  if(!(period>=1&&Number.isFinite(period)&&Number.isFinite(w)))throw Error('循环宽度无效');
  const list=[];
  for(let i=0;Math.round(i*period)<w;i++){
    // Round absolute positions only, never accumulate rounding across repeats.
    const x=Math.round(i*period),end=Math.round((i+1)*period);
    list.push([x,end-x]);
  }
  return list;
}
export function paramsFor(doc){
  return {pull:clamp(doc.length,42,90),azimuth:12,tilt:27,zoom:100,light:-32,power:95};
}
