// Sample a narrow strip across the wrist. The estimated radius spans 30 pixels
// regardless of camera resolution, cropping or distance from the lens.
const WIDTH=128,ROWS=9,CENTER=WIDTH/2,UNIT=30;

function edge(pixels,row,side){
  let best=0,position=0;
  for(let d=18;d<CENTER-2;d++){
    const i=(row*WIDTH+CENTER+side*d)*4;
    if(pixels[i-8+3]<255||pixels[i+8+3]<255)continue;
    let contrast=0;
    for(let c=0;c<3;c++){
      const diff=pixels[i-8+c]+pixels[i-4+c]-pixels[i+4+c]-pixels[i+8+c];
      contrast+=Math.abs(diff);
    }
    // Prefer the expected boundary when there are also folds or shadows.
    const score=contrast/(1+Math.abs(d-UNIT)*.025);
    if(score>best){best=score;position=d;}
  }
  return best>=105?position:0;
}

export function fitWristEdges(pixels,projected){
  const left=[],right=[];
  for(let row=0;row<ROWS;row++){
    const a=edge(pixels,row,-1),b=edge(pixels,row,1);
    if(a&&b){left.push(a);right.push(b);}
  }
  if(left.length<5)return null;
  const median=values=>values.slice().sort((a,b)=>a-b)[Math.floor(values.length/2)];
  const l=median(left),r=median(right);
  // Require both edges to persist across the strip. A single high-contrast
  // background line or a cropped wrist should not resize the bracelet.
  const stable=left.filter((v,i)=>Math.abs(v-l)<=4&&Math.abs(right[i]-r)<=4);
  if(stable.length<5||l+r<46||l+r>84||Math.abs(l-r)>23)return null;
  const unit=projected/UNIT;
  // The beads themselves extend past the centreline of the cord.
  return {radius:(l+r)*.5*unit,offset:(r-l)*.5*unit};
}

export function wristSampler(video,canvas){
  const strip=document.createElement('canvas');
  strip.width=WIDTH;strip.height=ROWS;
  const ctx=strip.getContext('2d',{willReadFrequently:true});
  if(!ctx)return null;
  return (x,y,nx,ny,projected)=>{
    // Match the unmirrored object-fit:cover projection used by screenPoint.
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const scale=Math.max(w/video.videoWidth,h/video.videoHeight);
    const dx=(w-video.videoWidth*scale)/2-x,dy=(h-video.videoHeight*scale)/2-y;
    const k=UNIT/projected;
    ctx.resetTransform();
    ctx.clearRect(0,0,WIDTH,ROWS);
    ctx.setTransform(nx*k,-ny*k/2,ny*k,nx*k/2,CENTER,ROWS/2);
    ctx.drawImage(video,dx,dy,video.videoWidth*scale,video.videoHeight*scale);
    return fitWristEdges(ctx.getImageData(0,0,WIDTH,ROWS).data,projected);
  };
}
