import {rectangle} from './region.js';
import {scanColors} from './extract.js';

export const sleeveSample='/assets/node-styles/irisloom-saekdong.png';

// Positions are image-left to image-right. The two scanlines on the 256×207
// example avoid the cuffs, sash and dress body. Other sources start with
// adjustable guides for a garment laid flat with its sleeves outstretched.
export function sleeveRegions(example){
  return example
    ? [rectangle(20/256,16/207,79/256,34/207),rectangle(156/256,20/207,80/256,40/207)]
    : [rectangle(.08,.1,.31,.2),rectangle(.61,.1,.31,.2)];
}

// Keep the measured pitch independent of any subsequent relative adjustment.
export function adjustedBand(band,value){
  const baseWeight=band.baseWeight??band.weight;
  const weight=baseWeight*(1+value);
  if(!Number.isFinite(weight)||weight<=0||weight>10000)throw Error('权重须大于 -1，调整后宽度不能超过 10000。');
  return value===0?{color:band.color,weight}:{color:band.color,weight,baseWeight};
}

// Search for a persistent discontinuity near each nominal join. Plain cloth
// and weak edges fall back to equal widths. Avoid sampling the seam itself.
export function panelRegions({data,width,height},count){
  const cuts=[0],pitch=width/count;
  for(let i=1;i<count;i++){
    const center=pitch*i,range=pitch*.27;
    let best=24,cut=center;
    const gap=Math.max(1,Math.round(pitch*.012));
    for(let x=Math.max(gap,Math.ceil(center-range));x<=Math.min(width-gap,center+range);x++){
      let contrast=0,n=0;
      for(let y=0;y<height;y+=Math.ceil(height/160)){
        const a=(y*width+x-gap)*4,b=(y*width+x+gap-1)*4;
        if(!data[a+3]||!data[b+3])continue;
        contrast+=Math.abs(data[a]-data[b])+Math.abs(data[a+1]-data[b+1])+Math.abs(data[a+2]-data[b+2]);
        n++;
      }
      const score=contrast/(3*n)-10*Math.abs(x-center)/range;
      if(score>best){best=score;cut=x}
    }
    cuts.push(cut/width);
  }
  cuts.push(1);
  return cuts.slice(1).map((end,i)=>{
    const w=end-cuts[i],margin=count===1?0:.045*w;
    return rectangle(cuts[i]+margin,0,w-2*margin,1);
  });
}

// The axis across the pieces has greater variation in its row/column means.
export function skirtVertical(image){
  function variance(vertical){
    const scan=scanColors(image,vertical,{x:0,y:0,w:1,h:1});
    if(!scan.length)return 0;
    let energy=0;
    for(let c=0;c<3;c++){
      let sum=0,squares=0;
      for(const {rgb} of scan){sum+=rgb[c];squares+=rgb[c]**2}
      energy+=squares/scan.length-(sum/scan.length)**2;
    }
    return energy;
  }
  return variance(true)>variance(false);
}

// A short median removes narrow stitches while retaining sharp panel edges
// and the number of samples. A zero merge setting always exposes raw colours.
export function skirtProfile(scan){
  const radius=Math.min(12,Math.floor(scan.length/100));
  if(!radius)return scan;
  return scan.map((row,i)=>{
    if(i<radius||i>=scan.length-radius)return row;
    const window=scan.slice(i-radius,i+radius+1);
    return {count:row.count,rgb:row.rgb.map((_,c)=>window.map(p=>p.rgb[c]).sort((a,b)=>a-b)[radius])};
  });
}

export function paintRecipe(canvas,palette){
  const ctx=canvas.getContext('2d'),parts=palette.panels||[palette];
  parts.forEach(({stripes,direction},i)=>{
    const left=Math.round(canvas.width*i/parts.length);
    const width=Math.round(canvas.width*(i+1)/parts.length)-left;
    const size=direction==='vertical'?width:canvas.height;
    const total=stripes.reduce((sum,b)=>sum+b.weight,0);
    let start=0,pos=0;
    for(const {weight,color} of stripes){
      pos+=weight;
      const end=Math.round(size*pos/total);
      ctx.fillStyle=color;
      if(direction==='vertical')ctx.fillRect(left+start,0,end-start,canvas.height);
      else ctx.fillRect(left,start,width,end-start);
      start=end;
    }
  });
}
