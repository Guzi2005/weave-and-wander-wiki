import {outline,prepareCutout} from './cutout.js';
import {rectify} from './rectify.js';
import {clamp} from './model.js';

export function sheetCanvas(page,source){
  const c=document.createElement('canvas');c.width=page.width;c.height=page.height;
  if(source)c.getContext('2d').drawImage(source,0,0,c.width,c.height);
  return c;
}
export function corrected(page,input,{corners,angle,...tone}){
  const {width:w,height:h}=page;
  const buffer=input.getContext('2d').getImageData(0,0,w,h);
  const data=rectify(buffer.data,w,h,corners,tone);
  const tmp=sheetCanvas(page);tmp.getContext('2d').putImageData(new ImageData(data,w,h),0,0);
  if(!angle)return tmp;
  const result=sheetCanvas(page),ctx=result.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
  ctx.translate(w/2,h/2);ctx.rotate(angle*Math.PI/180);ctx.drawImage(tmp,-w/2,-h/2);
  return result;
}
export function inkPath(image,piece,neighbors,threshold,gap,smooth){
  // The trim preview must be reproducible after adding or moving a tab.
  const withoutTabs=p=>p.tabs.length?{...p,tabs:[]}:p;
  const {pixels,left,top,trace}=prepareCutout(image,withoutTabs(piece),neighbors.map(withoutTabs));
  return outline(trace({threshold,gap}),pixels.width,left,top,smooth);
}

// Keep the unsmoothed bitmap between brush strokes. Rasterizing the simplified
// outline repeatedly would erode fine details even far away from the brush.
export function brushMask(page,piece,previous){
  const draft=sheetCanvas(page);
  const ctx=draft.getContext('2d',{willReadFrequently:true});
  if(previous)ctx.drawImage(previous,0,0);
  else ctx.fill(new Path2D(piece.path),'evenodd');
  ctx.lineCap=ctx.lineJoin='round';
  let last,changed=false;
  function stroke([x,y],diameter,erase){
    if(!changed){
      const d=diameter/2;
      // A straight stroke can cross the entire piece with both ends outside it.
      const [a,b]=last||[x,y];
      const pixels=ctx.getImageData(Math.floor(Math.min(x,a)-d),Math.floor(Math.min(y,b)-d),
        Math.abs(x-a)+diameter,Math.abs(y-b)+diameter).data;
      for(let i=3;i<pixels.length;i+=4)if(erase?pixels[i]>0:pixels[i]<255){changed=true;break}
    }
    ctx.globalCompositeOperation=erase?'destination-out':'source-over';
    ctx.lineWidth=diameter;
    ctx.beginPath();ctx.moveTo(...(last||[x,y]));ctx.lineTo(x,y);ctx.stroke();
    last=[x,y];
  }
  function finish(){
    if(!changed)return;
    const {width:w,height:h}=draft,alpha=ctx.getImageData(0,0,w,h).data;
    const mask=new Uint8Array((w+2)*(h+2));
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(alpha[(x+y*w)*4+3]>=128)mask[x+1+(y+1)*(w+2)]=1;
    }
    return outline(mask,w+2,-1,-1,1);
  }
  return {draft,stroke,finish};
}

export function markSheet(canvas,image,p,scale,{mode,hover,points,quad,active,seam,painting}){
  const ctx=canvas.getContext('2d'),unit=1/scale;
  ctx.drawImage(image,0,0);
  ctx.save();
  const line=(path,color,fill)=>{
    ctx.lineWidth=1.7*unit;ctx.strokeStyle=color;ctx.stroke(path);
    if(fill){ctx.fillStyle=fill;ctx.fill(path,'evenodd')}
  };
  const polygon=pts=>new Path2D('M'+pts.flat().join(' ')+'Z');
  const dot=([x,y],color,r=4)=>{
    ctx.beginPath();ctx.arc(x,y,r*unit,0,2*Math.PI);
    ctx.fillStyle='white';ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=2*unit;ctx.stroke();
  };
  const indigo='#3936a5',sage='#08776b',red='#b2394b';
  if(mode==='paper'){
    const veil=new Path2D();veil.rect(0,0,canvas.width,canvas.height);veil.addPath(polygon(quad));
    ctx.fillStyle='#1c28445c';ctx.fill(veil,'evenodd');
    line(polygon(quad),indigo);
    for(const point of quad)dot(point,indigo,6);
  }else{
    const shape=new Path2D([p.path,...p.holes].join(' '));
    if(mode==='fit'){
      const veil=new Path2D();veil.rect(0,0,canvas.width,canvas.height);veil.addPath(shape);
      ctx.fillStyle='#fbfaf343';ctx.fill(veil,'evenodd');
      if(hover&&hover!==p)line(new Path2D(hover.path),sage,'#29978e22');
    }
    if(mode==='notes')ctx.setLineDash([4*unit,4*unit]);
    line(shape,mode==='trim'?sage:indigo);
    ctx.setLineDash([]);
    if(mode==='notes'&&p.note){
      const [x,y,w,h]=p.note;
      const pts=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
      line(polygon(pts),red,'#e8994930');
      for(const pt of pts)dot(pt,red);
    }
    if(mode==='trim'){
      const front=p.brim===undefined?p.front:p.brim;
      if(painting){
        ctx.save();ctx.clip(shape,'evenodd');
        ctx.fillStyle=front?'#ed851d69':'#3936a550';ctx.fill(shape,'evenodd');
        if(front){
          ctx.clip(new Path2D(front));
          ctx.drawImage(image,0,0);ctx.fillStyle='#3936a550';ctx.fill(shape,'evenodd');
        }
        ctx.restore();
      }else if(front){
        ctx.save();ctx.clip(shape,'evenodd');ctx.setLineDash([5*unit,3*unit]);
        line(new Path2D(front),indigo,'#3936a516');ctx.restore();
      }
    }
    if(mode==='tab'){
      p.tabs.forEach((tab,i)=>{
        const current=active?.kind==='tabs'&&active.index===i;
        const color=current?indigo:red;
        line(new Path2D('M'+tab.join(' ')+'Z'),color,'#f8b35b40');
        ctx.setLineDash([3*unit,4*unit]);
        line(new Path2D('M'+tab.slice(0,4).join(' ')),indigo);
        ctx.setLineDash([]);
        for(let j=0;j<8;j+=2)dot(tab.slice(j,j+2),color,current?4:3);
      });
    }
    if(mode==='trim'||mode==='tab'){
      if(active?.kind==='holes')line(new Path2D(p.holes[active.index]),indigo,'#3936a526');
      if(points.length){
        const path=new Path2D('M'+points.flat().join(' '));
        if(!seam)line(path,indigo);
        for(const pt of points)dot(pt,indigo);
      }
    }
  }
  ctx.restore();
}
export const toPage=(page,point)=>point.map((v,i)=>clamp(Math.round(v),0,(i?page.height:page.width)-1));
