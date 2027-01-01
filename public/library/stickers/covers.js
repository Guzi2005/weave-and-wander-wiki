// Work in scan coordinates. A cover never becomes part of the editable bitmap.
export function checkedCovers(page,covers){
  if(!Array.isArray(covers)||covers.length>64)throw Error('每页最多添加 64 张遮盖贴纸');
  return covers.map(item=>{
    if(!Array.isArray(item?.box)||item.box.length!==4||!item.box.every(Number.isInteger)||
       typeof item.text!=='string'||item.text.length>120)throw Error('遮盖贴纸格式无效');
    const [x,y,w,h]=item.box;
    if(x<0||y<0||w<3||h<3||x+w>page.width||y+h>page.height)throw Error('请核对遮盖范围');
    return {box:[x,y,w,h],text:item.text};
  });
}

// Measure at a fixed size so even very narrow stickers can scale below 1px.
export function fitText(ctx,text,width,height){
  const paragraphs=text.trim().split(/\r?\n/).map(line=>Array.from(line));
  let lo=0,hi=Math.min(height/1.3,width,72),lines=[];
  for(let i=0;i<13;i++){
    const size=(lo+hi)/2,limit=width*100/size,rows=[];
    let fits=true;
    for(const chars of paragraphs){
      let line='';
      for(const char of chars){
        if(ctx.measureText(line+char).width>limit){
          if(!line||ctx.measureText(char).width>limit){fits=false;break}
          rows.push(line);line='';
        }
        line+=char;
      }
      rows.push(line);
    }
    if(fits&&rows.length*size*1.3<=height){lo=size;lines=rows}
    else hi=size;
  }
  return {size:lo,lines};
}

export function drawCovers(ctx,covers){
  for(const {box:[x,y,w,h],text} of covers||[]){
    ctx.save();
    ctx.fillStyle='#fff3d7';ctx.fillRect(x,y,w,h);
    const pad=Math.min(w,h)*.045;
    ctx.strokeStyle='#b59868';ctx.lineWidth=Math.min(2,pad/3);
    ctx.strokeRect(x+pad,y+pad,w-2*pad,h-2*pad);
    if(text.trim()){
      ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
      ctx.font='500 100px "Microsoft YaHei", sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#624829';
      const {size,lines}=fitText(ctx,text,w*.81,h*.78);
      ctx.translate(x+w/2,y+h/2);ctx.scale(size/100,size/100);
      lines.forEach((line,i)=>ctx.fillText(line,0,(i-(lines.length-1)/2)*130));
    }
    ctx.restore();
  }
}

// Retain the original pixels for enlarged cutouts without changing saved paper coordinates.
const details=new WeakMap();
export function drawScan(ctx,scan,x,y,w,h,...dest){
  const detail=details.get(scan);
  if(x===undefined)return detail?ctx.drawImage(detail.source,0,0,scan.width,scan.height):ctx.drawImage(scan,0,0);
  if(!detail)return ctx.drawImage(scan,x,y,w,h,...dest);
  const {source,sx,sy}=detail;
  ctx.drawImage(source,x*sx,y*sy,w*sx,h*sy,...dest);
}
export function coveredScan(page,source){
  const sx=source.naturalWidth/page.width,sy=source.naturalHeight/page.height;
  const hd=sx>1&&sy>1;
  if(!page.covers?.length&&!hd)return source;
  const canvas=document.createElement('canvas');
  canvas.width=page.width;canvas.height=page.height;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(source,0,0,page.width,page.height);
  if(page.covers?.length)drawCovers(ctx,page.covers);
  else if(hd)details.set(canvas,{source,sx,sy});
  return canvas;
}
