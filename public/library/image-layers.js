import {cutPixels} from './cutout.js';
import {refineAlpha} from './matte.js';
import {projection,correctCanvas} from './photo-correction.js';

export function surface(width,height){
  const c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(width));
  c.height=Math.max(1,Math.round(height));
  return c;
}

export function layer(img,name,frame){
  const scale=Math.min(frame.w/img.naturalWidth,frame.h/img.naturalHeight);
  return {img,name,x:frame.x+frame.w/2,y:frame.y+frame.h/2,scale,opacity:100,visible:true,ops:[],tone:{}};
}

export function bounds(l){
  const w=l.img.naturalWidth*l.scale,h=l.img.naturalHeight*l.scale;
  return {x:l.x-w/2,y:l.y-h/2,w,h};
}

export function tonePixels(p,{brightness=0,contrast=0,saturation=0,warmth=0,highlights=0,shadows=0}){
  const gain=2**(contrast/80), sat=1+saturation/100;
  for(let i=0;i<p.length;i+=4){
    if(!p[i+3])continue;
    const y=.2126*p[i]+.7152*p[i+1]+.0722*p[i+2], t=y/255;
    const level=(y-128)*gain+128+brightness+highlights*t*t+shadows*(1-t)*(1-t);
    for(let c=0;c<3;c++)p[i+c]=level+(p[i+c]-y)*sat*gain+(1-c)*warmth*.65;
  }
}

// Retain the original layers and rebuild each corrected image at the requested
// resolution. This avoids putting a full-size bitmap in every undo snapshot.
export function correctLayers(state,settings){
  const {outW:w,outH:h}=projection(state.frame.w,state.frame.h,settings);
  const frame={x:0,y:0,w,h};
  const layers=state.layers.map(l=>{
    const img={naturalWidth:w,naturalHeight:h,raster(limit){
      const c=surface(1,1);
      const original={...l,opacity:100,visible:true,tone:{}};
      composite(c,{frame:state.frame,layers:[original]},limit,item=>renderLayer(item,limit));
      return correctCanvas(c,settings,limit);
    }};
    return {...layer(img,l.name,frame),tone:l.tone,opacity:l.opacity,visible:l.visible};
  });
  // Correction rasterizes the current crop in a new coordinate system.
  return {...state,layers,frame,cropBase:undefined};
}

export function renderLayer(l,limit){
  const {naturalWidth:w,naturalHeight:h}=l.img,k=Math.min(1,limit/Math.max(w,h));
  const c=l.img.raster?l.img.raster(limit):surface(w*k,h*k),ctx=c.getContext('2d',{willReadFrequently:true});
  if(!l.img.raster)ctx.drawImage(l.img,0,0,c.width,c.height);
  for(const op of l.ops){
    if(op.exact){
      // Keep the actual perforation contour instead of refining it as an AI matte.
      ctx.save();
      ctx.globalCompositeOperation='destination-in';
      ctx.drawImage(op.mask,0,0,c.width,c.height);
      ctx.restore();
    }else if(op.mask){
      const pixels=ctx.getImageData(0,0,c.width,c.height);
      ctx.clearRect(0,0,c.width,c.height);
      ctx.drawImage(op.mask,0,0,c.width,c.height);
      const guide=ctx.getImageData(0,0,c.width,c.height);
      refineAlpha(pixels.data,guide.data,c.width,c.height,Math.max(2,Math.round(Math.max(c.width,c.height)/180)),op.subject);
      ctx.putImageData(pixels,0,0);
    }else{
      const pixels=ctx.getImageData(0,0,c.width,c.height);
      const seed=op.point?.map((v,i)=>Math.floor(v*((i?c.height:c.width)-1)));
      pixels.data.set(cutPixels(pixels,{...op,seed}));
      ctx.putImageData(pixels,0,0);
    }
  }
  if(Object.values(l.tone).some(Boolean)){
    const pixels=ctx.getImageData(0,0,c.width,c.height);
    tonePixels(pixels.data,l.tone);
    ctx.putImageData(pixels,0,0);
  }
  return c;
}

export function composite(canvas,{layers,frame},limit,getLayer){
  const k=Math.min(1,limit/Math.max(frame.w,frame.h));
  canvas.width=Math.max(1,Math.round(frame.w*k));
  canvas.height=Math.max(1,Math.round(frame.h*k));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.save();
  ctx.setTransform(canvas.width/frame.w,0,0,canvas.height/frame.h,0,0);
  if(frame.radius){
    ctx.beginPath();
    ctx.roundRect(0,0,frame.w,frame.h,frame.radius);
    ctx.clip();
  }
  ctx.imageSmoothingQuality='high';
  for(const l of layers){
    if(!l.visible||!l.opacity)continue;
    const b=bounds(l);
    ctx.globalAlpha=l.opacity/100;
    const source=getLayer(l);
    ctx.drawImage(source,b.x-frame.x,b.y-frame.y,b.w,b.h);
  }
  ctx.restore();
  return ctx;
}
