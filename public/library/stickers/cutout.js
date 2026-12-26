// Paper doll cutouts are opaque inside the ink line. Face windows, folds and
// labels have their own geometry. Never key out all white pixels on the page.
// Local paper estimation adapted from Gatos et al., doi:10.1016/j.patcog.2005.09.010.
// Here we estimate RGB from blank margins, keeping the original print untouched.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));

function paperGrid(data,w,h,guide){
  const pitch=64,cols=Math.ceil(w/pitch)+1,rows=Math.ceil(h/pitch)+1;
  const grid=[],samples=[];
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const colors=[];
    for(let v=Math.max(0,y*pitch-48);v<Math.min(h,y*pitch+48);v+=3){
      for(let u=Math.max(0,x*pitch-48);u<Math.min(w,x*pitch+48);u+=3){
        const i=u+v*w,j=i*4;
        if(guide[i]||!data[j+3])continue;
        const r=data[j],g=data[j+1],b=data[j+2];
        if(Math.min(r,g,b)<115||Math.max(r,g,b)-Math.min(r,g,b)>64)continue;
        colors.push([r,g,b]);
      }
    }
    const node={x,y};grid.push(node);
    if(colors.length<12)continue;
    // Dark specks, adjacent type and a few blown highlights must not set white.
    colors.sort((a,b)=>(a[0]+a[1]+a[2])-(b[0]+b[1]+b[2]));
    const mid=colors.slice(Math.floor(.52*colors.length),Math.ceil(.85*colors.length));
    node.rgb=[0,1,2].map(k=>mid.reduce((n,c)=>n+c[k],0)/mid.length);
    samples.push(node);
  }
  if(!samples.length)throw Error('未找到空白纸边，请缩小轮廓或留出纸边。');
  for(const n of grid)if(!n.rgb){
    let best=Infinity;
    for(const s of samples){
      const d=(s.x-n.x)**2+(s.y-n.y)**2;
      if(d<best){best=d;n.rgb=s.rgb}
    }
  }
  const paper=new Float32Array(w*h*3);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=Math.floor(y/pitch)*cols+Math.floor(x/pitch),a=x%pitch/pitch,b=y%pitch/pitch;
    for(let k=0;k<3;k++){
      const top=grid[i].rgb[k]*(1-a)+grid[i+1].rgb[k]*a;
      const bottom=grid[i+cols].rgb[k]*(1-a)+grid[i+cols+1].rgb[k]*a;
      paper[(y*w+x)*3+k]=top*(1-b)+bottom*b;
    }
  }
  return paper;
}

function morph(a,w,r,value){
  if(!r)return;
  const work=new Uint8Array(a.length);
  for(const stride of [1,w]){
    work.set(a);
    for(let i=0;i<a.length;i++)if(a[i]===value){
      for(let d=-r;d<=r;d++)work[i+d*stride]=value;
    }
    a.set(work);
  }
}

// Prefer the connected print supported by the guide. Discard disconnected
// lettering, then flood from outside only, to retain unprinted white cloth.
function isolate(mask,w,h,guide){
  const queue=new Int32Array(mask.length),seen=new Int32Array(mask.length);
  let id=0,winner=0,best=0;
  function flood(first,tag,background){
    let n=1,score=0;
    queue[0]=first;seen[first]=tag;
    for(let j=0;j<n;j++){
      const i=queue[j];
      if(guide[i])score++;
      const x=i%w;
      if(x>0)add(i-1);
      if(x<w-1)add(i+1);
      if(i>=w)add(i-w);
      if(i<mask.length-w)add(i+w);
    }
    function add(k){
      if(!seen[k]&&!!mask[k]!==background){seen[k]=tag;queue[n++]=k}
    }
    return score;
  }
  for(let i=0;i<mask.length;i++)if(mask[i]&&!seen[i]){
    const score=flood(i,++id,false);
    if(score>best){best=score;winner=id}
  }
  if(best<20)throw Error('没有找到完整贴片，请降低墨线阈值或重画外轮廓。');
  for(let i=0;i<mask.length;i++)mask[i]=+(seen[i]===winner);
  seen.fill(0);flood(0,1,true);
  for(let i=0;i<mask.length;i++)mask[i]=+!seen[i];
  return mask;
}

export function inkMask({data,width:w,height:h},guide,core,blocked,{threshold=29,gap=2}={}){
  const paper=paperGrid(data,w,h,guide),ink=new Uint8Array(w*h);
  for(let i=0;i<ink.length;i++){
    if(blocked[i])continue;
    let contrast=0;
    for(let k=0;k<3;k++)contrast=Math.max(contrast,paper[3*i+k]-data[4*i+k]);
    if(core[i]||contrast>=threshold)ink[i]=1;
  }
  // Close hairline gaps in faded outlines, without eroding fine twigs or lace.
  morph(ink,w,gap,1);morph(ink,w,gap,0);
  for(let i=0;i<ink.length;i++)if(blocked[i]||i%w<2||i%w>=w-2||i<2*w||i>=(h-2)*w)ink[i]=0;
  return isolate(ink,w,h,guide);
}

// Compact a pixel boundary for the same Path2D used for painting and hit tests.
// Use a stack so a lace edge with many turns cannot exhaust the call stack.
function simplify(points,tolerance){
  const stack=[[0,points.length-1]],keep=new Uint8Array(points.length);keep[0]=1;
  while(stack.length){
    const [i,j]=stack.pop(),[x,y]=points[i],[a,b]=points[j],dx=a-x,dy=b-y,d=dx*dx+dy*dy;
    let max=tolerance*tolerance,f=-1;
    for(let k=i+1;k<j;k++){
      const px=points[k][0]-x,py=points[k][1]-y;
      const q=d?clamp((px*dx+py*dy)/d,0,1):0;
      const error=(px-dx*q)**2+(py-dy*q)**2;
      if(error>max){max=error;f=k}
    }
    if(f>0){keep[f]=1;stack.push([i,f],[f,j])}
  }
  return points.filter((_,i)=>keep[i]);
}

export function outline(mask,w,dx,dy){
  // Walk exposed pixel sides clockwise. Keep diagonal joins unambiguous.
  const a=mask.slice(),edges=new Map();
  for(let i=w;i<a.length-w;i++){
    if(!a[i]&&a[i+1]&&a[i+w]&&!a[i+w+1])a[i]=1;
    if(a[i]&&!a[i+1]&&!a[i+w]&&a[i+w+1])a[i+1]=1;
  }
  for(let i=w;i<a.length-w;i++)if(a[i]){
    if(!a[i-w])edges.set(i,i+1);
    if(!a[i+1])edges.set(i+1,i+1+w);
    if(!a[i+w])edges.set(i+w+1,i+w);
    if(!a[i-1])edges.set(i+w,i);
  }
  let best=0,points=[];
  while(edges.size){
    const first=edges.keys().next().value,xy=[];
    let k=first,area=0;
    while(edges.has(k)){
      const to=edges.get(k);edges.delete(k);
      area+=(k%w+to%w)*Math.trunc((to-k)/w);
      xy.push([dx+k%w,dy+Math.floor(k/w)]);
      k=to;if(k===first)break;
    }
    if(k===first&&area>best){best=area;points=xy}
  }
  if(best<40)throw Error('轮廓未闭合，请调整墨线阈值。');
  const smoothed=points.map(([x,y],j)=>{
    const a=points[(j+points.length-2)%points.length],b=points[(j+2)%points.length];
    return [Math.round((x*2+a[0]+b[0])/4),Math.round((y*2+a[1]+b[1])/4)];
  });
  smoothed.push(smoothed[0]);
  for(const tol of [.94,1.25,1.6,2.4]){
    const line=simplify(smoothed,tol);
    const d='M'+line.flat().join(' ')+'Z';
    if(line.length>=3&&d.length<16000)return d;
  }
  throw Error('轮廓过于复杂，请缩小选区。');
}

export function prepareCutout(image,p,neighbors=[]){
  const [x,y,w,h]=p.box;
  const left=Math.max(0,Math.floor(x)-10),top=Math.max(0,Math.floor(y)-10);
  const surface=document.createElement('canvas');
  surface.width=Math.min(image.width,Math.ceil(x+w)+10)-left;
  surface.height=Math.min(image.height,Math.ceil(y+h)+10)-top;
  const ctx=surface.getContext('2d',{willReadFrequently:true});
  const pixels=image.getContext('2d').getImageData(left,top,surface.width,surface.height);
  const bounds=[0,0,surface.width,surface.height];
  const alpha=()=>{
    const rgba=ctx.getImageData(...bounds).data,mask=new Uint8Array(surface.width*surface.height);
    for(let i=0;i<mask.length;i++)mask[i]=+(rgba[i*4+3]>=128);
    return mask;
  };
  const shape=new Path2D(p.path);
  ctx.translate(-left,-top);ctx.lineJoin='round';ctx.fill(shape);
  const guide=alpha();
  // Refine a detailed contour within a narrow band. A coarse polygon needs
  // extra room to find the printed edge between widely spaced anchors.
  const detailed=(p.path.match(/\d+(?:\.\d+)?/g)||[]).length>=160;
  ctx.globalCompositeOperation='destination-out';ctx.lineWidth=detailed?6:32;ctx.stroke(shape);
  const core=alpha();
  ctx.globalCompositeOperation='source-over';
  ctx.fillRect(left,top,surface.width,surface.height);
  ctx.globalCompositeOperation='destination-out';ctx.lineWidth=detailed?12:52;ctx.stroke(shape);ctx.fill(shape);
  ctx.globalCompositeOperation='source-over';ctx.lineWidth=5;
  // The pieces on a printed sheet can be separated by a single pixel.
  // Do not bridge to the next doll's shoe, a caption or a neighbor's tabs.
  for(const other of new Set([p,...neighbors])){
    if(other!==p&&other.id===p.id)continue;
    if(other!==p){
      const obstacle=new Path2D(other.path);
      ctx.fill(obstacle);ctx.stroke(obstacle);
    }
    for(const fold of other.tabs){
      const tab=new Path2D('M'+fold.join(' ')+'Z');ctx.fill(tab);ctx.stroke(tab);
    }
    for(const note of [other.note,other.instructionNote])if(note)ctx.fillRect(...note);
  }
  const blocked=alpha();
  // A caption can overlap the guide's bounding rectangle. Only suppress its
  // exterior pixels. Internal text is part of the printed piece or a face hole.
  for(let i=0;i<guide.length;i++)if(guide[i])blocked[i]=0;
  return {pixels,left,top,guide,core,blocked,
    trace:settings=>inkMask(pixels,guide,core,blocked,settings)};
}
