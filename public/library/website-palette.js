// Rank small RGB bins by visible area. Avoid returning near-identical shades.
export function mainColors(pixels){
  const bins=new Map();
  for(let i=0;i<pixels.length;i+=4){
    const a=pixels[i+3];
    if(a<48)continue;
    const key=(pixels[i]>>4)*256+(pixels[i+1]>>4)*16+(pixels[i+2]>>4);
    if(!bins.has(key))bins.set(key,[0,0,0,0]);
    const bin=bins.get(key);
    for(let c=0;c<3;c++)bin[c]+=pixels[i+c]*a;
    bin[3]+=a;
  }
  // Keep the largest area first, then favour colours distinct from earlier picks.
  const candidates=Array.from(bins.values(),bin=>({
    rgb:bin.slice(0,3).map(n=>Math.round(n/bin[3])),area:bin[3],distance:160
  }));
  const result=[];
  while(result.length<6){
    let best,score=0;
    for(const item of candidates){
      const weight=item.area*item.distance*item.distance;
      if(item.distance>=46&&weight>score){best=item;score=weight;}
    }
    if(!best)break;
    result.push(best.rgb);
    for(const item of candidates){
      const [r,g,b]=item.rgb;
      item.distance=Math.min(item.distance,Math.hypot(r-best.rgb[0],g-best.rgb[1],b-best.rgb[2]));
    }
  }
  return result.map(rgb=>'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join(''));
}

export function imageColors(image){
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,96/Math.max(image.naturalWidth,image.naturalHeight));
  canvas.width=Math.max(1,Math.round(scale*image.naturalWidth));
  canvas.height=Math.max(1,Math.round(scale*image.naturalHeight));
  const ctx=canvas.getContext('2d');
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  return mainColors(ctx.getImageData(0,0,canvas.width,canvas.height).data);
}

// Work on a bounded raster; retain normalized bounds so the original file stays intact.
export function analyzePixels(data,width,height){
  const edge=[];
  let alphaLeft=width,alphaTop=height,alphaRight=-1,alphaBottom=-1,transparentEdge=false;
  let left=width,top=height,right=-1,bottom=-1;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=(y*width+x)*4,r=data[i],g=data[i+1],b=data[i+2],a=data[i+3];
    if(!x||!y||x===width-1||y===height-1){
      edge.push(r,g,b,a);
      if(a<24)transparentEdge=true;
    }
    if(a<24)continue;
    alphaLeft=Math.min(alphaLeft,x);alphaRight=Math.max(alphaRight,x);
    alphaTop=Math.min(alphaTop,y);alphaBottom=Math.max(alphaBottom,y);
    if(Math.min(r,g,b)>=246)continue;
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  // Preserve white lettering on transparent backgrounds.
  if(transparentEdge&&alphaRight>=0&&(alphaLeft>0||alphaTop>0||alphaRight<width-1||alphaBottom<height-1)){
    left=alphaLeft;top=alphaTop;right=alphaRight;bottom=alphaBottom;
  }
  const bounds=right<0?null:[left/width,top/height,(right+1)/width,(bottom+1)/height];
  return {bounds,edge:mainColors(edge)[0]||'transparent'};
}

export function analyzePicture(image){
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,1024/Math.max(image.naturalWidth,image.naturalHeight));
  const width=canvas.width=Math.max(1,Math.round(scale*image.naturalWidth));
  const height=canvas.height=Math.max(1,Math.round(scale*image.naturalHeight));
  const ctx=canvas.getContext('2d');
  ctx.drawImage(image,0,0,width,height);
  return analyzePixels(ctx.getImageData(0,0,width,height).data,width,height);
}

// The bounding rect already includes the preview's pan and zoom.
export function pickPixel(image,event){
  const rect=image.getBoundingClientRect(),style=getComputedStyle(image);
  const pad=parseFloat(style.paddingLeft)||0;
  const w=image.clientWidth-2*pad,h=image.clientHeight-2*pad;
  const ratio=(style.objectFit==='cover'?Math.max:Math.min)(w/image.naturalWidth,h/image.naturalHeight);
  const [px,py]=style.objectPosition.split(' ').map(parseFloat);
  const x=((event.clientX-rect.left)*image.clientWidth/rect.width-pad-(w-image.naturalWidth*ratio)*px/100)/ratio;
  const y=((event.clientY-rect.top)*image.clientHeight/rect.height-pad-(h-image.naturalHeight*ratio)*py/100)/ratio;
  if(x<0||y<0||x>=image.naturalWidth||y>=image.naturalHeight)return null;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(image,Math.floor(x),Math.floor(y),1,1,0,0,1,1);
  return mainColors(ctx.getImageData(0,0,1,1).data)[0]||'transparent';
}
