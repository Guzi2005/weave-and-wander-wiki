// Read each thumbnail once at display resolution. A transparent export may
// have a large empty margin or a completely off-centre subject.
const masks=new Map();
const size=96;
export function silhouette(img){
  if(img.src&&masks.has(img.src))return masks.get(img.src);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  const width=img.naturalWidth||img.width,height=img.naturalHeight||img.height;
  const ratio=size/Math.max(width,height);
  const w=width*ratio,h=height*ratio;
  ctx.drawImage(img,(size-w)/2,(size-h)/2,w,h);
  let data;
  try{data=ctx.getImageData(0,0,size,size).data}catch{return null}
  const mask=new Uint8Array(size*size);
  let left=size,right=0,top=size,bottom=0;
  for(let i=0;i<mask.length;i++){
    if(data[i*4+3]<45)continue;
    mask[i]=1;
    const x=i%size,y=Math.floor(i/size);
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  if(right<=left||bottom<=top)return null;
  const result={mask,x:(left+right+1)/size-1,y:(top+bottom+1)/size-1};
  if(img.src){
    if(masks.size>=256)masks.delete(masks.keys().next().value);
    masks.set(img.src,result);
  }
  return result;
}
// Match SVG xMidYMid meet. Pick an interior origin even on a crescent or island chain.
export function landSilhouette(d,{x,y,width,height}){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'),s=size/Math.max(width,height);
  ctx.setTransform(s,0,0,s,size/2-(x+width/2)*s,size/2-(y+height/2)*s);
  ctx.fill(new Path2D(d),'evenodd');
  const data=ctx.getImageData(0,0,size,size).data,mask=new Uint8Array(size*size);
  let nearest=Infinity,origin;
  for(let i=0;i<mask.length;i++){
    if(data[4*i+3]<45)continue;
    mask[i]=1;
    const dx=(i%size+.5)*2/size-1,dy=(Math.floor(i/size)+.5)*2/size-1;
    const distance=dx*dx+dy*dy;
    if(distance<nearest){nearest=distance;origin={mask,x:dx,y:dy}}
  }
  return origin;
}
export function outlinePoint(n){
  if(n.landMask){
    const r=n.landRadius*n.mag;
    return {x:n.px+(n.shift||0)+n.landMask.x*r,y:n.py+n.landMask.y*r,r};
  }
  const r=n.r*n.mag*(n.enlarge||1);
  const x=n.px+(n.mask?.x||0)*r,y=n.py+(n.mask?.y||0)*r;
  return {x,y,r};
}
export function clearance(n,u,v){
  if(n.word&&!n.landMask){
    const width=n.textWidth+Math.sign(u)*(n.tabWidth||0);
    return .5*n.mag*Math.min(width/Math.abs(u),n.textHeight/Math.abs(v));
  }
  if(n.icon)return n.r*n.mag*.46;
  if(!n.mask&&!n.landMask)return n.r*n.mag;
  const {mask,x,y}=n.landMask||n.mask;
  const radius=n.landMask?n.landRadius:n.r*(n.enlarge||1);
  const cx=(1+x)*size/2,cy=(1+y)*size/2;
  for(let i=size*1.42;i>=0;i--){
    const a=Math.floor(cx+u*i),b=Math.floor(cy+v*i);
    if(a>=0&&a<size&&b>=0&&b<size&&mask[b*size+a])return (i+1)*2/size*radius*n.mag;
  }
  return 0;
}
