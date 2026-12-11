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

// A bent hand is a poor estimate of the forearm axis. Search for two
// persistent, approximately parallel contours heading towards the elbow.
export const PATCH=192;
export function fitForearm(pixels,projected,prior){
  const mid=PATCH/2,step=projected/UNIT;
  const line=new Float32Array(145);
  let best=null;
  for(let degrees=-72;degrees<=72;degrees+=3){
    const angle=degrees*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
    const jump=4*(Math.round(2*c)+PATCH*Math.round(2*s));
    line.fill(0);
    for(let v=-12;v<=52;v+=2){
      for(let u=-72;u<=72;u++){
        const x=Math.round(mid+c*u-s*v),y=Math.round(mid+s*u+c*v);
        if(x<3||x>=PATCH-3||y<3||y>=PATCH-3)continue;
        const i=(x+y*PATCH)*4;
        if(!pixels[i-jump+3]||!pixels[i+jump+3])continue;
        const contrast=Math.abs(pixels[i-jump]-pixels[i+jump])+Math.abs(pixels[i-jump+1]-pixels[i+jump+1])+Math.abs(pixels[i-jump+2]-pixels[i+jump+2]);
        // Cap the contribution from individual rows, e.g. a bright buckle.
        line[72+u]+=Math.min(1,Math.max(0,(contrast-32)/104))*(v<=16?1.22:.82);
      }
    }
    const peaks=[];
    for(let i=1;i<144;i++)if(line[i]>=10&&line[i]>line[i-1]&&line[i]>=line[i+1])peaks.push(i);
    for(const l of peaks)for(const r of peaks){
      const radius=(r-l)/2,offset=(l+r)/2-72;
      if(radius<22||radius>44||Math.abs(offset)>30)continue;
      // A buckle or a stripe across the hand can also have two edges.
      // Reward an unbroken interior on both sides of the centre line.
      let interior=0;
      for(let v=-10;v<=50;v+=5){
        const at=u=>4*(Math.round(mid+c*u-s*v)+Math.round(mid+s*u+c*v)*PATCH);
        const i=at(offset);
        for(const sign of [-1,1]){
          const j=at(offset+sign*radius*.76);
          if(!pixels[j+3])continue;
          const diff=Math.abs(pixels[i]-pixels[j])+Math.abs(pixels[i+1]-pixels[j+1])+Math.abs(pixels[i+2]-pixels[j+2]);
          interior+=Math.max(0,1-diff/220);
        }
      }
      const drift=prior ? .62*Math.abs(Math.sin(angle-prior.angle))+.8*Math.abs(1-radius*step/prior.radius):0;
      const score=(Math.min(line[l],line[r])+.88*Math.max(line[l],line[r]))*(.38+interior/26)/
        (1+.025*Math.abs(radius-UNIT)+.004*Math.abs(offset)+.0015*Math.abs(degrees)+drift);
      if(score<22||score<=best?.score)continue;
      best={score,radius:radius*step,offset:offset*step,angle};
    }
  }
  return best;
}

export function wristSampler(video,canvas){
  const strip=document.createElement('canvas');
  strip.width=strip.height=PATCH;
  const ctx=strip.getContext('2d',{willReadFrequently:true});
  if(!ctx)return null;
  const history=new Map();
  return (x,y,nx,ny,projected,hand)=>{
    // Match the unmirrored object-fit:cover projection used by screenPoint.
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const scale=Math.max(w/video.videoWidth,h/video.videoHeight);
    const dx=(w-video.videoWidth*scale)/2-x,dy=(h-video.videoHeight*scale)/2-y;
    const k=UNIT/projected;
    ctx.resetTransform();
    ctx.clearRect(0,0,PATCH,PATCH);
    ctx.setTransform(nx*k,-ny*k,ny*k,nx*k,PATCH/2,PATCH/2);
    ctx.drawImage(video,dx,dy,video.videoWidth*scale,video.videoHeight*scale);
    const prev=history.get(hand),now=performance.now(),angle=Math.atan2(ny,nx);
    const valid=prev&&now-prev.time<240&&Math.hypot(prev.x-x,prev.y-y)<projected*1.5;
    const pixels=ctx.getImageData(0,0,PATCH,PATCH).data;
    let fit=fitForearm(pixels,projected,valid?{angle:prev.angle-angle,radius:prev.radius}:null);
    // Reject a sudden jump from the silhouette to a watch strap or sleeve.
    // The short history expires even if every subsequent fit is rejected.
    if(valid&&fit&&(Math.abs(Math.log(fit.radius/prev.radius))>.31||
        Math.abs(Math.sin(angle+fit.angle-prev.angle))>.72))return null;
    if(!fit&&!valid){
      // A tightly cropped arm may have only the short section at the wrist.
      const strip=ctx.getImageData((PATCH-WIDTH)/2,(PATCH-ROWS)>>1,WIDTH,ROWS);
      const local=fitWristEdges(strip.data,projected);
      if(local&&Math.abs(local.offset)<projected*.18)fit={...local,angle:0};
    }
    if(fit)history.set(hand,{time:now,x,y,angle:angle+fit.angle,radius:fit.radius});
    return fit;
  };
}
