// Stretch the remaining tonal range locally so a bright hand can be detected
// against a much darker background. Only the detector sees this copy.
const columns=6, rows=4;
const luminance = (data,i) => (54*data[i]+183*data[i+1]+19*data[i+2]) >> 8;

function tonalRange(histogram) {
  const count=histogram.reduce((a,b)=>a+b,0);
  let low=0, high=255, sum=0;
  while (low<254 && (sum+=histogram[low])<count*.04) low++;
  sum=0;
  while (high>low && (sum+=histogram[high])<count*.01) high--;
  return {low,high};
}

export function recoverHighlights(data,width,height) {
  const histograms=Array.from({length:columns*rows},()=>new Uint32Array(256));
  const global=new Uint32Array(256);
  let clipped=0;
  for (let y=0;y<height;y+=2) {
    const row=Math.floor(y*rows/height)*columns;
    for (let x=0;x<width;x+=2) {
      const value=luminance(data,4*(y*width+x));
      histograms[row+Math.floor(x*columns/width)][value]++;
      global[value]++;
      if (value>=248) clipped++;
    }
  }
  const fraction=clipped/(Math.ceil(width/2)*Math.ceil(height/2));
  const range=tonalRange(global);
  if (range.low>175 && range.high-range.low>=3) {
    // A uniformly washed-out frame needs chroma as well as luminance restored.
    const gain=235/Math.max(7,range.high-range.low);
    const table=Uint8ClampedArray.from({length:256},(_,v)=>8+(v-range.low)*gain);
    for (let i=0;i<data.length;i+=4) {
      data[i]=table[data[i]]; data[i+1]=table[data[i+1]]; data[i+2]=table[data[i+2]];
    }
    return fraction;
  }
  const maps=histograms.map(histogram=>{
    const {low,high}=tonalRange(histogram);
    const span=Math.max(12,high-low);
    const start=Math.max(0,high-span);
    return Uint8ClampedArray.from({length:256},(_,v)=>
      .18*v+.82*255*Math.max(0,Math.min(1,(v-start)/span))**1.5);
  });
  for (let y=0;y<height;y++) {
    const gy=Math.max(0,Math.min(rows-1,(y+.5)*rows/height-.5));
    const row=Math.floor(gy)*columns, nextRow=Math.min(row+columns,(rows-1)*columns);
    const fy=gy%1;
    for (let x=0;x<width;x++) {
      const gx=Math.max(0,Math.min(columns-1,(x+.5)*columns/width-.5));
      const col=Math.floor(gx), nextCol=Math.min(col+1,columns-1), fx=gx%1;
      const i=4*(y*width+x), value=luminance(data,i);
      const top=maps[row+col][value]*(1-fx)+maps[row+nextCol][value]*fx;
      const bottom=maps[nextRow+col][value]*(1-fx)+maps[nextRow+nextCol][value]*fx;
      const delta=top*(1-fy)+bottom*fy-value;
      data[i]+=delta; data[i+1]+=delta; data[i+2]+=delta;
    }
  }
  return fraction;
}

export function createDetectorFrame() {
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  return (video,region,enhance)=>{
    const sourceWidth=video.videoWidth*region.span, sourceHeight=video.videoHeight*region.span;
    const scale=Math.min(1,512/Math.max(sourceWidth,sourceHeight));
    const w=Math.max(1,Math.round(sourceWidth*scale)), h=Math.max(1,Math.round(sourceHeight*scale));
    if (canvas.width!==w || canvas.height!==h) { canvas.width=w; canvas.height=h; }
    ctx.drawImage(video,video.videoWidth*region.x,video.videoHeight*region.y,sourceWidth,sourceHeight,0,0,w,h);
    if (!enhance) return {canvas,clipped:0};
    const pixels=ctx.getImageData(0,0,w,h);
    const clipped=recoverHighlights(pixels.data,w,h);
    ctx.putImageData(pixels,0,0);
    return {canvas,clipped};
  };
}
