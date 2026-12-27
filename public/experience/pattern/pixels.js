import {fromClan,CLANS} from '../plaid/catalogue.js';
import {fromPlaid,plaids} from '../plaid/hickman.js';
import {fromBallFlower,ballFlowers} from '../plaid/ball-flower.js';
import {loomPlan,makeTile,threadSequence} from '../plaid/weave.js';

// A woven stamp keeps a recipe key. Only the displayed tile is rasterized.
const cloth=new Map();
for(const [rows,project] of [[CLANS.filter(r=>r.sett&&!r.restricted),fromClan],[plaids,fromPlaid],[ballFlowers,fromBallFlower]]){
  for(const row of rows){
    const key=row.preset??row.id;
    cloth.set(key,{key,name:row.title??row.name,project:()=>project(key)});
    if(row.sampleId)cloth.set(row.sampleId,{key:row.sampleId,name:row.name+' · 三段织样',project:()=>project(row.sampleId)});
  }
}
export function clothEntry(key){
  const row=cloth.get(key);
  if(!row)return;
  if(!row.aspect){
    const p=row.project(),{w,h}=loomPlan(p);
    const width=threadSequence(p.warp,p.mirror,w).length;
    const height=threadSequence(p.linked?p.warp:p.weft,p.mirror,h).length;
    row.aspect=height/width*(p.draft?p.draft.ends/p.draft.picks:1);
    row.ink=p.warp[0].color;
  }
  return row;
}

// Image selections are self-contained raw pixels, never a user-provided URL.
export function readPixels(value){
  const {w,h,name,mode,data}=value;
  if(![w,h].every(n=>Number.isInteger(n)&&n>=1&&n<=512)||typeof name!=='string'||name.length>180||
     !['mask','rgba'].includes(mode)||typeof data!=='string'||data.length!==4*Math.ceil(w*h*(mode==='mask'?1:4)/3)||
     !/^[A-Za-z0-9+/]+={0,2}$/.test(data)||atob(data).length!==w*h*(mode==='mask'?1:4))throw Error('纹样图像无效');
  return {w,h,name,mode,data};
}
export function capture(img,name,box,mask){
  const [x,y,width,height]=box,k=Math.min(1,512/Math.max(width,height));
  const canvas=document.createElement('canvas');
  const w=canvas.width=Math.max(1,Math.round(width*k)),h=canvas.height=Math.max(1,Math.round(height*k));
  const ctx=canvas.getContext('2d');
  ctx.drawImage(img,x,y,width,height,0,0,w,h);
  const rgba=ctx.getImageData(0,0,w,h).data;
  const bytes=mask?Uint8ClampedArray.from({length:w*h},(_,i)=>rgba[i*4+3]*(1-(rgba[i*4]+rgba[i*4+1]+rgba[i*4+2])/765)):rgba;
  let raw='';
  for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return {w,h,name:name.slice(0,180),mode:mask?'mask':'rgba',data:btoa(raw)};
}
const cache=new Map();
function surface(m){
  const p=m.pixels;
  const key=p?m.color+p.w+':'+p.h+':'+p.data:m.key;
  if(cache.has(key)){
    const item=cache.get(key);cache.delete(key);cache.set(key,item);return item;
  }
  let canvas;
  if(!p)canvas=makeTile(clothEntry(m.key).project(),false,2048);
  else{
    canvas=document.createElement('canvas');canvas.width=p.w;canvas.height=p.h;
    const ctx=canvas.getContext('2d'),image=ctx.createImageData(p.w,p.h);
    const bytes=Uint8Array.from(atob(p.data),c=>c.charCodeAt(0));
    if(p.mode==='rgba')image.data.set(bytes);
    else{
      const rgb=m.color.slice(1).match(/../g).map(v=>parseInt(v,16));
      for(let i=0;i<bytes.length;i++){
        image.data.set(rgb,4*i);image.data[4*i+3]=bytes[i];
      }
    }
    ctx.putImageData(image,0,0);
  }
  const item={canvas};
  cache.set(key,item);
  while(cache.size>10)cache.delete(cache.keys().next().value);
  return item;
}
export function pixelSvg({mark,matrix}){
  const item=surface(mark);
  item.url??=item.canvas.toDataURL('image/png');
  return '<image transform="matrix('+matrix.join(' ')+')" x="-100" y="-100" width="200" height="200" preserveAspectRatio="none" href="'+item.url+'"/>';
}
export function paintPixel(ctx,{mark,matrix}){
  ctx.save();ctx.transform(...matrix);
  ctx.drawImage(surface(mark).canvas,-100,-100,200,200);
  ctx.restore();
}
