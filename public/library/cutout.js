// Distances are in 8-bit sRGB. Read from an immutable input during each pass.
export function cutPixels({data,width:w,height:h}, {mode,color,seed,all,tolerance,soft,border}){
  const out=data.slice(), n=w*h;
  const fringe=mode==='lightEdge'||mode==='darkEdge';
  const matte=mode==='lightEdge'?255:0;
  const seen=new Uint8Array(n);
  const queue=new Uint32Array(n);
  let end=0;
  function visit(p){
    if(seen[p])return;
    seen[p]=1;
    if(border && p%w>=border && p%w<w-border && p>=w*border && p<w*(h-border))return;
    const i=p*4;
    const diff=Math.max(Math.abs(data[i]-color[0]),Math.abs(data[i+1]-color[1]),Math.abs(data[i+2]-color[2]));
    if(data[i+3] && diff>tolerance+soft)return;
    queue[end++]=p;
    const keep=diff<=tolerance?0:(diff-tolerance)/soft;
    out[i+3]=data[i+3]*keep;
    if(keep>0 && keep<1){
      for(let c=0;c<3;c++)out[i+c]=color[c]+(data[i+c]-color[c])/keep;
    }
  }
  if(fringe){
    // Only clean the silhouette. Solid interior whites/blacks are untouched.
    for(let p=0;p<n;p++){
      const i=p*4,a=data[i+3];
      if(!a)continue;
      const x=p%w;
      const near=Math.min(x?data[i-1]:255,x<w-1?data[i+7]:255,
        p>=w?data[i+3-w*4]:255,p<n-w?data[i+3+w*4]:255);
      if(near===255 && a===255)continue;
      const diff=Math.max(Math.abs(data[i]-matte),Math.abs(data[i+1]-matte),Math.abs(data[i+2]-matte));
      if(near<a && diff<=tolerance+soft){
        out[i+3]=near+(a-near)*(diff<=tolerance?0:(diff-tolerance)/soft);
      }
      if(a<255)for(let c=0;c<3;c++)out[i+c]=matte+(data[i+c]-matte)*255/a;
    }
    return out;
  }
  if(all){for(let i=0;i<n;i++)visit(i);return out;}
  if(seed)visit(seed[1]*w+seed[0]);
  else{
    for(let x=0;x<w;x++){visit(x);visit(n-w+x);}
    for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1);}
  }
  for(let k=0;k<end;k++){
    const p=queue[k],x=p%w;
    if(x)visit(p-1);
    if(x<w-1)visit(p+1);
    if(p>=w)visit(p-w);
    if(p<n-w)visit(p+w);
  }
  return out;
}
