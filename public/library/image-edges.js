import {inkMask} from './stickers/cutout.js';

// Work in screen pixels so the filter feels the same at any zoom. Large
// movements catch up immediately, tiny reversals have much less influence.
export function steadyPoint(x,y,dx,dy,strength){
  const distance=Math.hypot(dx,dy);
  const gain=1-strength/100*.94/(1+(distance/8)**2);
  return [x+dx*gain,y+dy*gain];
}

// Supply a clear flood border even when the photograph touches the frame.
export function photoEdges({data,width:w,height:h},threshold=52,gap=5){
  const width=w+4,height=h+4,n=width*height;
  const pixels=new Uint8ClampedArray(n*4),guide=new Uint8Array(n),core=guide.slice(),blocked=guide.slice();
  const margin=Math.max(3,Math.floor(Math.min(w,h)*.055));
  const r=Math.max(1,Math.round(Math.min(w,h)/260));
  for(let y=0;y<h;y++){
    pixels.set(data.subarray(y*w*4,(y+1)*w*4),((y+2)*width+2)*4);
    for(let x=0;x<w;x++){
      const i=(y+2)*width+x+2,j=(y*w+x)*4;
      if(!data[j+3]){blocked[i]=1;continue;}
      if(Math.min(x,w-1-x,y,h-1-y)>=margin)guide[i]=1;
      // A pale cuff may be brighter than the background. Seed sharp local
      // transitions in either direction while ignoring gradual shadows.
      if(Math.max(data[j],data[j+1],data[j+2])-Math.min(data[j],data[j+1],data[j+2])>threshold*.85)core[i]=1;
      if(x<r||x>=w-r||y<r||y>=h-r)continue;
      for(let k=j;k<j+3;k++){
        const dx=data[k+r*4]-data[k-r*4],dy=data[k+r*w*4]-data[k-r*w*4];
        if(dx*dx+dy*dy>=threshold*threshold*.16){core[i]=1;break;}
      }
    }
  }
  // Join pale fabric between two coloured bands. Use a shorter horizontal
  // reach across cuffs so we don't also bridge the space between the feet.
  function bridge(lines,length,stride,step,span){
    if(!span)return;
    for(let line=2;line<lines+2;line++){
      let last=-1;
      for(let a=2;a<length+2;a++){
        const i=line*stride+a*step,j=i*4;
        if(blocked[i]){last=-1;continue;}
        const chroma=Math.max(pixels[j],pixels[j+1],pixels[j+2])-Math.min(pixels[j],pixels[j+1],pixels[j+2]);
        if(chroma<threshold*.85)continue;
        if(last>=0&&a-last<=span)for(let k=last+1;k<a;k++)core[line*stride+k*step]=1;
        last=a;
      }
    }
  }
  bridge(w,h,1,width,Math.min(16*gap,h*.09));
  bridge(h,w,width,1,Math.min(9*gap,w*.08));
  let mask;
  try{mask=inkMask({data:pixels,width,height},guide,core,blocked,{threshold,gap});}
  catch(error){
    if(!/纸边|贴片/.test(error.message))throw error;
    throw Error('未辨出轮廓，请降低阈值，或改用手动修边。');
  }
  // Retain the main connected silhouette, excluding loose background specks.
  const queue=new Int32Array(n),alpha=new Uint8ClampedArray(w*h);
  let end=0,best=0,size=0;
  function add(i){if(mask[i]){mask[i]=0;queue[end++]=i;}}
  for(let i=0;i<n;i++)if(mask[i]){
    const start=end;
    add(i);
    for(let j=start;j<end;j++){
      const p=queue[j];
      add(p-1);add(p+1);add(p-width);add(p+width);
    }
    if(end-start>size){size=end-start;best=start;}
  }
  if(size<20||size>=w*h*.985)throw Error('未分离出主体，请调整阈值或手动修边。');
  for(let j=best;j<best+size;j++){
    const i=queue[j];
    alpha[(Math.floor(i/width)-2)*w+i%width-2]=255;
  }
  return alpha;
}
