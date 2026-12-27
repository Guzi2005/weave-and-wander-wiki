// Try contiguous rows and columns so reordering the pictures also changes their reading order.
export const collageLimit=9;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const aspect=image=>Number.isFinite(image.aspect)&&image.aspect>0?clamp(image.aspect,.18,9):1.5;

function partitions(count,parts=[],out=[]){
  if(!count)out.push(parts);
  else if(parts.length<4){
    for(let n=1;n<=Math.min(count,4);n++)partitions(count-n,[...parts,n],out);
  }
  return out;
}

function arrange(images,parts,vertical,target){
  let offset=0;
  const bands=parts.map(count=>{
    const items=images.slice(offset,offset+count);
    offset+=count;
    const sizes=items.map(item=>{
      const ratio=aspect(item);
      // A long wordmark beside a screenshot should not take most of the available width.
      if(!vertical&&count>1&&item.logo)return Math.min(ratio,1);
      return vertical?1/ratio:ratio;
    });
    return {sizes,thickness:1/sizes.reduce((a,b)=>a+b,0)};
  });
  const total=bands.reduce((n,band)=>n+band.thickness,0);
  const ratio=vertical?total:1/total;
  const cells=[];
  let across=0;
  for(const {sizes,thickness} of bands){
    const height=thickness/total;
    let start=0;
    for(const size of sizes){
      const width=size*thickness;
      cells.push(vertical?[across,start,height,width]:[start,across,width,height]);
      start+=width;
    }
    across+=height;
  }
  // Prefer a banner near the available aspect without reducing any picture to a sliver.
  const balance=cells.reduce((sum,[,,w,h])=>sum+Math.abs(Math.log(w*h*images.length)),0)/images.length;
  const narrowest=Math.min(...cells.map(([,,w,h])=>Math.min(w,h)));
  const score=Math.abs(Math.log(ratio/target))+.35*balance+4*Math.max(0,.15-narrowest);
  return {ratio:clamp(ratio,target*.8,target*1.25),cells,score};
}

export function collageLayouts(images,target){
  if(!images.length||images.length>collageLimit)return [];
  if(images.length===1)return [{cells:[[0,0,1,1]],ratio:target}];
  const choices=[];
  for(const parts of partitions(images.length)){
    choices.push(arrange(images,parts,false,target));
    // A single strip in either direction is already present in the row candidates.
    if(parts.length>1&&parts.length<images.length)choices.push(arrange(images,parts,true,target));
  }
  return choices.sort((a,b)=>a.score-b.score);
}

export function collageTarget(width,height,count){
  const preferred=clamp(width/425,count>3?1:1.2,2.65);
  return Math.max(preferred,width/Math.max(280,height*.62));
}

// Only calculated geometry is applied to the DOM. A saved layout works at any viewport width.
export function flowCollage(board,variant=0,thumbnail=false){
  const tiles=[...board.children];
  if(tiles.length<2)return;
  const images=tiles.map(tile=>{
    const img=tile.firstElementChild;
    const aspect=img.naturalWidth&&img.naturalHeight?img.naturalWidth/img.naturalHeight:Number(tile.dataset.aspect);
    return {aspect,logo:tile.hasAttribute('data-logo')};
  });
  const target=thumbnail?2.5:collageTarget(board.clientWidth||innerWidth,innerHeight,images.length);
  const options=collageLayouts(images,target);
  const choice=options[variant%options.length];
  board.style.setProperty('--auto-aspect',choice.ratio);
  tiles.forEach((tile,i)=>{
    const [x,y,w,h]=choice.cells[i];
    tile.style.left=x*100+'%';tile.style.top=y*100+'%';
    tile.style.width=w*100+'%';tile.style.height=h*100+'%';
  });
  return options.length;
}
