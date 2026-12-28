// Centre the projection in image space. Bound the result by projecting all
// four corners, so levelling a photograph never clips its outer edges.
export function projection(w,h,{angle=0,turn=0,horizontal=0,vertical=0},limit=Infinity){
  const rad=(angle+turn)*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
  // Keep the sliders aligned with the displayed axes after a quarter turn.
  const q=turn*Math.PI/180;
  const a=(horizontal*Math.cos(q)+vertical*Math.sin(q))/(100*w);
  const b=(vertical*Math.cos(q)-horizontal*Math.sin(q))/(100*h);
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(const x of [-w/2,w/2])for(const y of [-h/2,h/2]){
    const z=1+a*x+b*y,u=(c*x-s*y)/z,v=(s*x+c*y)/z;
    left=Math.min(left,u);right=Math.max(right,u);
    top=Math.min(top,v);bottom=Math.max(bottom,v);
  }
  const width=right-left,height=bottom-top;
  const k=Math.min(1,limit/Math.max(width,height),Math.sqrt(32000000/(width*height)),16384/Math.max(width,height));
  const outW=Math.max(1,Math.round(width*k));
  const outH=Math.max(1,Math.min(Math.round(height*k),Math.floor(32000000/outW)));
  return {left,top,c,s,a,b,outW,outH,dx:width/outW,dy:height/outH};
}

export function projectPixels(source,output,geometry){
  const {width:w,height:h,data:p}=source;
  const {left,top,c,s,a,b,outW,outH,dx,dy}=geometry;
  // Sample at pixel centres with premultiplied weights. Transparent RGB
  // must never bleed into a neighbouring opaque pixel.
  for(let j=0;j<outH;j++){
    const v=top+(j+.5)*dy;
    for(let i=0;i<outW;i++){
      const u=left+(i+.5)*dx,x=c*u+s*v,y=c*v-s*u,z=1-a*x-b*y;
      if(z<=0)continue;
      const px=x/z+(w-1)/2,py=y/z+(h-1)/2;
      if(px<=-1||py<=-1||px>=w||py>=h)continue;
      const x0=Math.floor(px),y0=Math.floor(py),fx=px-x0,fy=py-y0;
      let r=0,g=0,blue=0,alpha=0;
      for(let n=0;n<4;n++){
        const xx=x0+(n&1),yy=y0+(n>>1);
        if(xx<0||yy<0||xx>=w||yy>=h)continue;
        const off=4*(yy*w+xx),weight=(n&1?fx:1-fx)*(n&2?fy:1-fy)*p[off+3];
        alpha+=weight;r+=p[off]*weight;g+=p[off+1]*weight;blue+=p[off+2]*weight;
      }
      if(!alpha)continue;
      const pos=4*(j*outW+i);
      output[pos]=r/alpha;output[pos+1]=g/alpha;output[pos+2]=blue/alpha;output[pos+3]=alpha;
    }
  }
}

export function correctCanvas(canvas,settings,limit){
  const {width,height}=canvas,ctx=canvas.getContext('2d');
  const geometry=projection(width,height,settings,limit);
  const source=ctx.getImageData(0,0,width,height);
  canvas.width=geometry.outW;canvas.height=geometry.outH;
  const target=ctx.createImageData(canvas.width,canvas.height);
  projectPixels(source,target.data,geometry);
  ctx.putImageData(target,0,0);
  return canvas;
}
