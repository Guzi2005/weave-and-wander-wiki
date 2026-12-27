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

// Square closing, with no wraparound from the end of a row to the next.
function morph(a,w,r,value){
  if(!r)return;
  const work=new Uint8Array(a.length);
  for(const stride of [1,w]){
    work.set(a);
    for(let i=0;i<a.length;i++)if(a[i]===value){
      const x=i%w;
      for(let d=stride===1?Math.max(-x,-r):-r;d<=(stride===1?Math.min(w-1-x,r):r);d++)work[i+d*stride]=value;
    }
    a.set(work);
  }
}

// Keep supported islands on the inside of the tracing. A cuff can be separated
// from a hand by a washed-out line, or a paper hinge can cross a narrow ankle.
function isolate(mask,w,h,guide,core,blocked){
  const queue=new Int32Array(mask.length),seen=new Uint8Array(mask.length);
  let kept=0;
  function flood(first,background){
    let n=1,score=0,seeds=0;
    queue[0]=first;seen[first]=1;
    for(let j=0;j<n;j++){
      const i=queue[j],x=i%w;
      score+=guide[i];seeds+=core[i];
      if(x>0)add(i-1);
      if(x<w-1)add(i+1);
      if(i>=w)add(i-w);
      if(i<mask.length-w)add(i+w);
    }
    function add(k){
      if(!seen[k]&&!!mask[k]!==background){seen[k]=1;queue[n++]=k}
    }
    if(!background){
      if(seeds||score>=8&&score>=n*.45)kept+=score;
      else for(let j=0;j<n;j++)mask[queue[j]]=0;
    }
  }
  for(let i=0;i<mask.length;i++)if(mask[i]&&!seen[i])flood(i,false);
  if(kept<20)throw Error('没有找到完整贴片，请降低墨线阈值或重画外轮廓。');
  seen.fill(0);flood(0,true);
  // Fill paper-white cloth, but never fill a closed tab, label or neighbor.
  for(let i=0;i<mask.length;i++)mask[i]=+(!seen[i]&&!blocked[i]);
  return mask;
}

export function inkMask({data,width:w,height:h},guide,core,blocked,{threshold=29,gap=2,folds}={}){
  const paper=paperGrid(data,w,h,guide),ink=new Uint8Array(w*h);
  const weak=ink.slice();
  let support=0;
  for(let i=0;i<ink.length;i++){
    if(blocked[i]||!data[4*i+3])continue;
    let contrast=0;
    for(let k=0;k<3;k++)contrast=Math.max(contrast,paper[3*i+k]-data[4*i+k]);
    if(contrast>=threshold){ink[i]=1;support+=guide[i]}
    else if(guide[i]&&contrast>=threshold*.48)weak[i]=1;
    if(core[i])ink[i]=1;
  }
  if(support<8)throw Error('没有找到完整贴片，请降低墨线阈值或重画外轮廓。');
  // Retain faint ink beside a supported stroke. Weak pixels never seed a flood.
  const strong=ink.slice();
  for(let i=w+1;i<ink.length-w-1;i++)if(weak[i]&&
    (strong[i-1]||strong[i+1]||strong[i-w]||strong[i+w]))ink[i]=1;
  // Close gaps inside the guide, not across open paper between fingers.
  const closed=ink.slice();
  morph(closed,w,gap,1);morph(closed,w,gap,0);
  for(let i=0;i<ink.length;i++){
    if(guide[i]&&closed[i])ink[i]=1;
    if(blocked[i]||i%w<2||i%w>=w-2||i<2*w||i>=(h-2)*w)ink[i]=0;
  }
  isolate(ink,w,h,guide,core,blocked);
  // Prune the thin stroke left at a tab corner *after* filling white clothing.
  // Elsewhere keep fine lace, fingers and flyaways, even a pixel wide.
  if(folds){
    const body=ink.slice();
    morph(body,w,2,0);morph(body,w,3,1);
    for(let i=0;i<ink.length;i++)if((folds[i]||!guide[i])&&!body[i]&&!core[i])ink[i]=0;
  }
  return ink;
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

// Smooth along the boundary (in units of printed pixels) before reducing it.
// Detect a real corner by checking both tangents across two scales. A single
// pixel staircase or a short spike on an ink line is not a corner.
function curve(points,smooth,tolerance){
  const n=points.length,at=i=>points[(i+n)%n],r=Math.min(Math.floor(n/4),1+smooth*2);
  const filtered=points.map(([x,y],i)=>{
    let sx=0,sy=0,weight=0;
    for(let k=-r;k<=r;k++){
      const [u,v]=at(i+k),t=r+1-Math.abs(k);
      sx+=u*t;sy+=v*t;weight+=t;
    }
    const [ax,ay]=at(i-r),[bx,by]=at(i+r);
    const corner=Math.hypot(ax-x,ay-y)>.97*r&&Math.hypot(bx-x,by-y)>.97*r&&
      (ax-x)*(bx-x)+(ay-y)*(by-y)>=0;
    return corner?[x,y]:[sx/weight,sy/weight];
  });
  // Start on a turn rather than cutting a long straight seam in two.
  let start=0;
  for(let j=1;j<n;j++)if(filtered[j][0]+filtered[j][1]<filtered[start][0]+filtered[start][1])start=j;
  const line=simplify([...filtered.slice(start),...filtered.slice(0,start+1)],tolerance);
  if(line.length<3)return '';
  const fmt=v=>Math.round(v*10)/10;
  if(!smooth||line.length<=4)return 'M'+line.flat().map(Math.round).join(' ')+'Z';
  const mix=(a,b,t)=>a.map((v,k)=>fmt(v*(1-t)+b[k]*t)).join(' ');
  let d='';
  for(let j=0;j<line.length;j++){
    const p=line[j],a=line[(j+line.length-1)%line.length],b=line[(j+1)%line.length];
    const u=p[0]-a[0],v=p[1]-a[1],s=b[0]-p[0],t=b[1]-p[1];
    const left=Math.hypot(u,v),right=Math.hypot(s,t);
    const sharp=(u*s+v*t)<.36*left*right;
    const radius=Math.min(sharp ? .35 : 2.5*smooth,left/2,right/2);
    d+=(j?'L':'M')+mix(p,a,radius/left)+'Q'+p.map(fmt).join(' ')+' '+mix(p,b,radius/right);
  }
  return d+'Z';
}

export function outline(mask,w,dx,dy,smooth=2,allowEmpty=false){
  const a=mask.slice(),edges=new Map(),loops=[];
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
  while(edges.size){
    const first=edges.keys().next().value,xy=[];
    let k=first,area=0;
    while(edges.has(k)){
      const to=edges.get(k);edges.delete(k);
      area+=(k%w+to%w)*Math.trunc((to-k)/w);
      xy.push([dx+k%w,dy+Math.floor(k/w)]);
      k=to;if(k===first)break;
    }
    if(k===first&&Math.abs(area)>=(allowEmpty?1:12))loops.push({area,xy});
  }
  if(allowEmpty&&!loops.length)return '';
  if(!allowEmpty&&!loops.some(c=>c.area>=40))throw Error('轮廓未闭合，请调整墨线阈值。');
  for(const error of allowEmpty?[.85,1.2,1.6,2.4]:[.52,.82,1.2,1.6,2.4]){
    const d=loops.map(c=>curve(c.xy,smooth,error+smooth*.08)).join('');
    if(d&&d.length<16000)return d;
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
  ctx.translate(-left,-top);ctx.lineJoin='round';ctx.fill(shape,'evenodd');
  const guide=alpha();
  // Refine a detailed contour within a narrow band. A coarse polygon needs
  // extra room to find the printed edge between widely spaced anchors.
  const detailed=(p.path.match(/\d+(?:\.\d+)?/g)||[]).length>=64;
  ctx.globalCompositeOperation='destination-out';ctx.lineWidth=detailed?4:28;ctx.stroke(shape);
  const core=alpha();
  ctx.globalCompositeOperation='source-over';
  ctx.fillRect(left,top,surface.width,surface.height);
  ctx.globalCompositeOperation='destination-out';ctx.lineWidth=detailed?44:52;ctx.stroke(shape);ctx.fill(shape,'evenodd');
  ctx.globalCompositeOperation='source-over';ctx.lineWidth=5;
  // The pieces on a printed sheet can be separated by a single pixel.
  // Do not bridge to the next doll's shoe, a caption or a neighbor's tabs.
  for(const other of neighbors){
    if(other.id===p.id)continue;
    const obstacle=new Path2D(other.path);
    ctx.fill(obstacle);ctx.stroke(obstacle);
    for(const fold of other.tabs){
      const tab=new Path2D('M'+fold.join(' ')+'Z');ctx.fill(tab);ctx.stroke(tab);
    }
    for(const note of [other.note,other.instructionNote])if(note)ctx.fillRect(...note);
  }
  for(const note of [p.note,p.instructionNote])if(note)ctx.fillRect(...note);
  const blocked=alpha();
  // A caption can overlap the guide's bounding rectangle. Only suppress its
  // exterior pixels. Internal text is part of the printed piece or a face hole.
  for(let i=0;i<guide.length;i++)if(guide[i])blocked[i]=0;
  // The first two points describe the hinge. The flap extends on one side
  // only. Never stroke across the hinge into a sleeve or ankle. A misplaced
  // tab over colored cloth is not a reliable background seed.
  ctx.clearRect(left,top,surface.width,surface.height);
  for(const [x1,y1,x2,y2,x3,y3,x4,y4] of p.tabs){
    const len=Math.hypot(x2-x1,y2-y1);
    if(len<1)continue;
    const ux=(x2-x1)/len,uy=(y2-y1)/len;
    const sign=Math.sign(ux*(y3-y1)-uy*(x3-x1));
    const vx=-uy*sign,vy=ux*sign;
    const tab=new Path2D();
    tab.moveTo(x1+vx*1.5-ux*2,y1+vy*1.5-uy*2);
    tab.lineTo(x2+vx*1.5+ux*2,y2+vy*1.5+uy*2);
    tab.lineTo(x3+vx*2+ux*2,y3+vy*2+uy*2);
    tab.lineTo(x4+vx*2-ux*2,y4+vy*2-uy*2);
    tab.closePath();
    // A hand-marked rectangle often straddles the outline by a few pixels.
    // Only carve into a detailed guide if it really contains the flap.
    let samples=0,inside=0;
    for(let u=.1;u<1;u+=.2)for(let v=.1;v<1;v+=.2){
      const a=Math.round((x1*(1-u)+x2*u)*(1-v)+(x4*(1-u)+x3*u)*v)-left;
      const b=Math.round((y1*(1-u)+y2*u)*(1-v)+(y4*(1-u)+y3*u)*v)-top;
      if(a>=0&&a<surface.width&&b>=0&&b<surface.height)inside+=guide[b*surface.width+a];
      samples++;
    }
    ctx.save();
    if(detailed&&inside<samples*.35){
      const outside=new Path2D(shape);outside.rect(left,top,surface.width,surface.height);
      ctx.clip(outside,'evenodd');
    }
    ctx.fill(tab);ctx.restore();
  }
  let folds;
  if(p.tabs.length){
    const flap=alpha(),data=pixels.data;
    ctx.lineWidth=20;
    for(const tab of p.tabs)ctx.stroke(new Path2D('M'+tab.join(' ')+'Z'));
    folds=alpha();
    for(let i=0;i<flap.length;i++)if(flap[i]){
      const j=i*4,r=data[j],g=data[j+1],b=data[j+2];
      if(Math.max(r,g,b)-Math.min(r,g,b)>50||core[i]&&Math.min(r,g,b)<150)continue;
      blocked[i]=1;core[i]=0;
    }
  }
  return {pixels,left,top,guide,core,blocked,
    trace:settings=>inkMask(pixels,guide,core,blocked,{...settings,folds})};
}
