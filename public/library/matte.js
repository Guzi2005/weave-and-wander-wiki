// Only remove sky connected to the top, never isolated blue regions in the foreground.
export function skyMask({width:w,height:h,data:p}){
  const alpha=new Uint8ClampedArray(w*h).fill(255);
  const queue=new Uint32Array(w*h);
  let head=0,end=0;
  function visit(i,from){
    if(!alpha[i])return;
    const k=i*4,r=p[k],g=p[k+1],b=p[k+2];
    const blue=b>r+12&&b>g+4&&g>r-6&&b>112;
    const cloud=Math.max(r,g,b)-Math.min(r,g,b)<40&&Math.min(r,g,b)>130;
    if(!blue&&!cloud)return;
    if(from!==undefined){
      const j=4*from;
      if(Math.max(Math.abs(r-p[j]),Math.abs(g-p[j+1]),Math.abs(b-p[j+2]))>21)return;
    }
    alpha[i]=0;queue[end++]=i;
  }
  for(let x=0;x<w;x++)visit(x);
  while(head<end){
    const i=queue[head++],x=i%w;
    if(x)visit(i-1,i);
    if(x<w-1)visit(i+1,i);
    if(i>=w)visit(i-w,i);
    if(i+w<w*h)visit(i+w,i);
  }
  return end>.003*w*h&&end<.998*w*h?alpha:null;
}

// Sliding extrema in two passes. Use the preview scale for the edge distance
// so that the same settings survive full-resolution export.
export function shiftEdge(mask,w,h,distance){
  if(!distance)return;
  const radius=Math.max(1,Math.round(Math.abs(distance)*Math.max(w,h)/1280));
  const tmp=new Uint8ClampedArray(w*h),queue=new Int32Array(Math.max(w,h));
  function scan(length,read,write){
    let head=0,end=0,next=0;
    for(let i=0;i<length;i++){
      while(head<end&&queue[head]<i-radius)head++;
      for(;next<length&&next<=i+radius;next++){
        const value=read(next);
        while(head<end&&(value-read(queue[end-1]))*distance>=0)end--;
        queue[end++]=next;
      }
      write(i,read(queue[head]));
    }
  }
  for(let y=0;y<h;y++)scan(w,x=>mask[4*(y*w+x)+3],(x,v)=>{tmp[y*w+x]=v;});
  for(let x=0;x<w;x++)scan(h,y=>tmp[y*w+x],(y,v)=>{mask[4*(y*w+x)+3]=v;});
}

// Guided local linear regression, in strips with a halo so large originals don't
// need multiple full-size floating point planes. Fit the matte to image luminance.
export function refineAlpha(pixels,mask,w,h,radius,{threshold=50,feather=57,edge=0}={}){
  shiftEdge(mask,w,h,edge);
  const middle=127+(threshold-50)*2.55;
  const span=Math.max(1,146*feather/57);
  const stride=w+1,rows=Math.min(h,128+2*radius)+1;
  const planes=Array.from({length:4},()=>new Float64Array(rows*stride));
  const [sum,square,matte,product]=planes;
  for(let top=0;top<h;top+=128){
    const bottom=Math.min(h,top+128),start=Math.max(0,top-radius);
    for(let y=start;y<Math.min(h,bottom+radius);y++){
      let a=0,b=0,c=0,d=0;
      for(let x=0;x<w;x++){
        const i=(y*w+x)*4,j=(y-start+1)*stride+x+1;
        const lum=.299*pixels[i]+.587*pixels[i+1]+.114*pixels[i+2],m=mask[i+3];
        sum[j]=sum[j-stride]+(a+=lum);
        square[j]=square[j-stride]+(b+=lum*lum);
        matte[j]=matte[j-stride]+(c+=m);
        product[j]=product[j-stride]+(d+=lum*m);
      }
    }
    for(let y=top;y<bottom;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4;
      if(!pixels[i+3])continue;
      const l=Math.max(0,x-radius),r=Math.min(w,x+1+radius);
      const t=(Math.max(0,y-radius)-start)*stride,b=(Math.min(h,y+radius+1)-start)*stride;
      const n=(r-l)*(b-t)/stride;
      const mean=a=>(a[b+r]-a[t+r]-a[b+l]+a[t+l])/n;
      const m=mean(matte);
      if(m<=1){pixels[i+3]=0;continue;}
      if(m>=254)continue;
      const y0=mean(sum),lum=.299*pixels[i]+.587*pixels[i+1]+.114*pixels[i+2];
      const slope=(mean(product)-y0*m)/(mean(square)-y0*y0+36);
      const estimate=.78*(m+slope*(lum-y0))+.22*mask[i+3];
      const a=Math.max(0,Math.min(1,(estimate-middle)/span+.5));
      pixels[i+3]*=a*a*(3-2*a);
    }
  }
}
