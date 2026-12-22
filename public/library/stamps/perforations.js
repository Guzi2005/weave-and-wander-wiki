import {cutPixels} from '../cutout.js';

// Estimate the backing from opaque perimeter samples, ignoring transparent padding.
export function perforations(image,depth,tolerance,soft){
  const {width:w,height:h,data}=image;
  const samples=[];
  function sample(p){
    if(data[4*p+3]>240)samples.push(p*4);
  }
  for(let x=0;x<w;x++){sample(x);sample((h-1)*w+x);}
  for(let y=1;y<h-1;y++){sample(y*w);sample(y*w+w-1);}
  if(!samples.length)return null;
  const color=[0,1,2].map(c=>samples.map(i=>data[i+c]).sort((a,b)=>a-b)[samples.length>>1]);
  const matches=samples.filter(i=>color.every((v,c)=>Math.abs(data[i+c]-v)<=tolerance));
  if(matches.length<samples.length*.55)return null;
  const border=Math.ceil(Math.min(w,h)*depth/100);
  const out=cutPixels(image,{color,tolerance,soft,border});
  // A uniform band reaching the guard on every side is likely unperforated
  // paper or an oversized backing. Do not cut a rectangle through it.
  let protectedEdges=0;
  for(let y=border;y<h-border;y++){
    for(const x of [border-1,w-border])if(out[(y*w+x)*4+3]>128)protectedEdges++;
  }
  for(let x=border;x<w-border;x++){
    for(const y of [border-1,h-border])if(out[(y*w+x)*4+3]>128)protectedEdges++;
  }
  if(!protectedEdges)return null;
  // A relative mask preserves any alpha already present on the scan.
  for(let i=0;i<out.length;i+=4)out[i+3]=data[i+3]?255*out[i+3]/data[i+3]:255;
  return out;
}
