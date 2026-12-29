// Compare parallel colour profiles to the centre of the rectified panel.
// The fitted offsets affect sampling only. No source pixels are blended.
export function levelBands(image,vertical=false){
  const {width,height,data}=image;
  const across=vertical?height:width,along=vertical?width:height;
  if(across<5||along<12)return image;
  const offset=(x,y)=>vertical?x*width+y:y*width+x;

  // Bound the cost of estimation independently of the output resolution.
  const half=Math.min(32,Math.floor((across-1)/2));
  const pitch=(across-1)/(2*half);
  const length=Math.min(1280,along),scale=along/length;
  const input=new Uint32Array(data.buffer,data.byteOffset,width*height);
  const samples=Array.from({length:2*half+1},(_,j)=>{
    const pixels=new Uint32Array(length);
    const x=Math.round(j*pitch);
    for(let i=0;i<length;i++){
      pixels[i]=input[offset(x,Math.floor((i+.5)*scale))];
    }
    return new Uint8Array(pixels.buffer);
  });
  const ref=samples[half];
  const radius=Math.min(32,Math.max(8,Math.round(length/6)));
  const blocks=Math.ceil(length/radius);
  const field=samples.map(()=>new Float32Array(blocks));
  const reach=Math.ceil(pitch*.7/scale)+1;
  const limit=Math.min(Math.floor(length/4),Math.ceil(across*.45/scale));
  let original=0,corrected=0,usable=0;
  for(let b=0;b<blocks;b++){
    const mid=Math.min(length-1,Math.floor((b+.5)*radius));
    const first=Math.max(0,mid-radius),end=Math.min(length,mid+radius);
    // Clipping the residual keeps an isolated blemish from moving the stripe.
    function error(profile,shift){
      let sum=0,n=0;
      for(let i=Math.max(first,-shift);i<Math.min(end,length-shift);i++){
        const f=i*4,g=(i+shift)*4;
        if(!ref[f+3]||!profile[g+3])continue;
        sum+=Math.min(240,Math.abs(ref[f]-profile[g])+Math.abs(ref[f+1]-profile[g+1])+Math.abs(ref[f+2]-profile[g+2]));
        n++;
      }
      return n<(end-first)*.55?Infinity:sum/n;
    }
    // Work outwards so a repeated motif cannot cause a jump by a full repeat.
    for(const direction of [-1,1]){
      let previous=0;
      for(let j=half+direction;j>=0&&j<samples.length;j+=direction){
        const profile=samples[j],base=error(profile,0);
        if(!Number.isFinite(base))continue;
        let best=previous,score=Infinity,residual=base;
        for(let d=Math.max(-limit,previous-reach);d<=Math.min(limit,previous+reach);d++){
          const cost=error(profile,d);
          const penalty=1.5*Math.abs(d-previous)+.12*Math.abs(d);
          if(cost+penalty<score){score=cost+penalty;best=d;residual=cost}
        }
        field[j][b]=previous=best;
        original+=base;corrected+=residual;usable++;
      }
    }
  }
  // Flat colours, noise, already level bands and unrelated motifs stay intact.
  if(!original||original-corrected<Math.max(usable*2,original*.18))return image;

  // Reject isolated bad matches and keep the warp monotone along the panel.
  for(const displacements of field){
    const raw=displacements.slice();
    for(let b=1;b<blocks-1;b++){
      const a=raw[b-1],m=raw[b],c=raw[b+1];
      displacements[b]=Math.min(Math.max(a,c),Math.max(Math.min(a,c),m));
    }
    for(let b=1;b<blocks;b++){
      const prior=displacements[b-1];
      displacements[b]=Math.max(prior-radius*.5,Math.min(prior+radius*.5,displacements[b]));
    }
  }
  const output=new Uint32Array(width*height);
  for(let x=0;x<across;x++){
    const u=x/pitch,j=Math.min(field.length-2,Math.floor(u)),fraction=u-j;
    const shift=b=>(field[j][b]*(1-fraction)+field[j+1][b]*fraction)*scale;
    for(let y=0;y<along;y++){
      const v=Math.max(0,Math.min(blocks-1,(y+.5)/scale/radius-.5));
      const b=Math.floor(v),dy=shift(b);
      const source=y+Math.round(dy+(shift(Math.min(blocks-1,b+1))-dy)*(v-b));
      // Out-of-bounds wedges remain transparent and don't affect scan averages.
      if(source>=0&&source<along)output[offset(x,y)]=input[offset(x,source)];
    }
  }
  return {width,height,data:new Uint8ClampedArray(output.buffer)};
}
