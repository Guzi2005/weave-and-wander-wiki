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
