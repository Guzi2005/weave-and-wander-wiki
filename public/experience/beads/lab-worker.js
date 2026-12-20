import {renderPixels} from './render.js';

// Filter only silhouette pixels. Blend in premultiplied alpha so that
// transparent neighbours do not leave a dark fringe on the light table.
function soften(data,w,h){
  const out=data.slice(),stride=w*4;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const p=(y*w+x)*4;
    const a=data[p+3];
    if(a===data[p-1]&&a===data[p+7]&&a===data[p-stride+3]&&a===data[p+stride+3])continue;
    let weight=0,r=0,g=0,b=0;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const k=p+j*stride+i*4,m=data[k+3]*(i?1:3)*(j?1:3);
      weight+=m;r+=m*data[k];g+=m*data[k+1];b+=m*data[k+2];
    }
    if(weight){out[p]=r/weight;out[p+1]=g/weight;out[p+2]=b/weight;out[p+3]=weight/25;}
  }
  return out;
}
self.onmessage=({data:args})=>{
  const {width,height}=args.at(-1);
  const pixels=soften(renderPixels(...args),width,height);
  self.postMessage({pixels,width,height},[pixels.buffer]);
};
