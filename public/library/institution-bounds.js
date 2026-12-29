// Measure transparent margins once per asset. Keep only the normalized bounds.
const metrics=new Map();
export function measure(img,interactive=false){
  const ratio=img.naturalWidth/img.naturalHeight;
  const result={ratio,box:[0,0,1,1]};
  if(/\.jpe?g($|\?)/i.test(img.src)){
    if(interactive)result.solid=true;
    return result;
  }
  try{
    const canvas=document.createElement('canvas');
    const k=Math.min(1,(interactive?1536:512)/Math.max(img.naturalWidth,img.naturalHeight));
    const w=canvas.width=Math.max(1,Math.round(img.naturalWidth*k));
    const h=canvas.height=Math.max(1,Math.round(img.naturalHeight*k));
    const ctx=canvas.getContext('2d');
    ctx.drawImage(img,0,0,w,h);
    const pixels=ctx.getImageData(0,0,w,h).data;
    // Only the open editor needs pixel hit testing. Gallery metrics retain no pixel buffers.
    if(interactive){
      const alpha=new Uint8Array(w*h);
      for(let i=0;i<alpha.length;i++)alpha[i]=pixels[i*4+3];
      result.solid=alpha.every(a=>a>=250);
      result.opaque=(x,y)=>alpha[Math.floor(y*h)*w+Math.floor(x*w)]>=4;
    }
    let left=w,top=h,right=0,bottom=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(pixels[(y*w+x)*4+3]<4)continue;
      left=Math.min(left,x);right=Math.max(right,x+1);
      top=Math.min(top,y);bottom=y+1;
    }
    if(right>left)result.box=[left/w,top/h,right/w,bottom/h];
  }catch{/* Cross-origin images retain their natural dimensions. */}
  return result;
}
function dimensions(src){
  if(!metrics.has(src)){
    const img=new Image();
    const pending=new Promise(resolve=>{
      img.onload=()=>{const value=measure(img);metrics.set(src,value);resolve(value)};
      img.onerror=()=>{metrics.delete(src);resolve(null)};
    });
    metrics.set(src,pending);
    img.src=src;
  }
  return metrics.get(src);
}

export function contentBox([x,y,w,h],{ratio,box},mask,[dx,dy,percent]){
  const iw=Math.min(w,h*ratio),ih=iw/ratio;
  const scale=percent/100;
  let [l,t,r,b]=box;
  if(mask?.length>=3){
    const xs=mask.map(p=>p[0]/100),ys=mask.map(p=>p[1]/100);
    l=Math.max(l,Math.min(...xs));r=Math.min(r,Math.max(...xs));
    t=Math.max(t,Math.min(...ys));b=Math.min(b,Math.max(...ys));
  }
  if(l>=r||t>=b)return null;
  const left=x+dx+(w-iw)*scale/2,top=y+dy+(h-ih)*scale/2;
  return [left+l*iw*scale,top+t*ih*scale,left+r*iw*scale,top+b*ih*scale];
}

export function fitScene(scene,images){
  const sizes=images.map(i=>dimensions(i.href.baseVal));
  function fit(resolved){
    if(scene.dataset.dragging)return;
    const boxes=images.map((img,i)=>{
      if(!resolved[i])return null;
      const rect=['x','y','width','height'].map(k=>img[k].baseVal.value);
      const [mask,offset]=JSON.parse(img.dataset.crop);
      return contentBox(rect,resolved[i],mask,offset);
    }).filter(Boolean);
    if(!boxes.length)return;
    const x=Math.min(...boxes.map(b=>b[0])),y=Math.min(...boxes.map(b=>b[1]));
    const width=Math.max(...boxes.map(b=>b[2]))-x,height=Math.max(...boxes.map(b=>b[3]))-y;
    if(width>0&&height>0)scene.setAttribute('viewBox',[x,y,width,height].join(' '));
  }
  if(sizes.some(s=>s instanceof Promise))Promise.all(sizes).then(fit);
  else fit(sizes);
}
