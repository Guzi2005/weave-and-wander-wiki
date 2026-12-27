import {readPixels} from './pixels.js';
import {entry,stampLayers,stampSvg} from './catalog.js';
import {validFrame,framePath} from './frames.js';
import {lineTemplates} from './lines.js';
import {readTracks,positions} from './lattice.js';
export const freshUnit=(transparent=true)=>({
  ...(transparent?{transparent:true}:{}),
  schema:'ww-motif',version:1,w:540,h:540,nx:18,ny:18,grid:true,
  x:[1/3,2/3],y:[1/3,2/3],inset:0,colors:[transparent?'#ffffff':'#fff0dc','#b33a31','#193d46'],marks:[],axis:null
});
const check=ok=>{if(!ok)throw Error('纹样单元数据无效')};
const number=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
const color=c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c);
export function parseUnit(data){
  check(data?.schema==='ww-motif'&&data.version===1);
  check(data.transparent===undefined||typeof data.transparent==='boolean');
  check(data.frame===undefined||validFrame(data.frame));
  const {w,h,nx,ny,inset,colors,marks,grid}=data;
  check([w,h].every(v=>number(v,180,960))&&[nx,ny].every(v=>Number.isInteger(v)&&number(v,3,60)));
  check(typeof grid==='boolean'&&number(inset,0,80)&&Array.isArray(colors)&&colors.length===3&&Array.from(colors).every(color));
  const bounds=a=>{
    check(Array.isArray(a)&&a.length===2&&number(a[0],.04,.91)&&number(a[1],a[0]+.039999,.96));
    return [...a];
  };
  const segment=a=>{
    check(Array.isArray(a)&&a.length===4&&Array.from(a).every(v=>number(v,-10000,10000)));
    return [...a];
  };
  check(Array.isArray(marks)&&marks.length<=1000);
  let vertices=0,pixelBytes=0,stamps=0,grids=grid?1:0;
  const strokes=Array.from(marks,m=>{
    check(m&&color(m.color)&&Number.isSafeInteger(m.group)&&m.group>=0);
    const flags=m.hidden===true?{hidden:true}:{};
    if(m.type==='stamp'){
      const points=segment(m.points);
      const pixels=m.pixels?readPixels(m.pixels):null;
      if(pixels)check((pixelBytes+=pixels.data.length)<=8000000&&typeof m.key==='string'&&/^image:[\w.-]{1,180}$/.test(m.key));
      check(entry(m.key,pixels)&&++stamps<=64&&Math.hypot(points[0]-points[2],points[1]-points[3])>0);
      return {...flags,type:'stamp',key:m.key,...(pixels?{pixels}:{}),color:m.color,group:m.group,points,...(m.paper===true?{paper:true}:{})};
    }
    if(m.type==='checker'){
      const {nx,ny,x,y,inset,color}=m;
      check(++grids<=16&&[nx,ny].every(v=>Number.isInteger(v)&&number(v,3,60))&&number(inset,0,80));
      return {...flags,type:'checker',group:0,color,nx,ny,x:bounds(x),y:bounds(y),inset,
        ...(m.tracks?{tracks:readTracks(m.tracks,nx,ny)}:{})};
    }
    if(m.type==='willow'){
      check(['chord','symmetric'].includes(m.mode));
      check(Array.isArray(m.points)&&m.points.length>=6&&m.points.length%2===0&&
        (vertices+=m.points.length/2)<=50000&&Array.from(m.points).every(v=>number(v,-10000,10000)));
      return {...flags,type:m.type,mode:m.mode,color:m.color,group:m.group,points:[...m.points]};
    }
    check(['line','leaf'].includes(m.type)&&number(m.size,1,150)&&number(m.bend,-100,100));
    let repeat;
    if(m.repeat!=null){
      const {count,dx,dy}=m.repeat;
      check(m.type==='line'&&Number.isInteger(count)&&number(count,2,32)&&number(dx,-10000,10000)&&number(dy,-10000,10000));
      repeat={count,dx,dy};
    }
    return {...flags,...(repeat?{repeat}:{}),type:m.type,color:m.color,size:m.size,bend:m.bend,group:m.group,points:segment(m.points)};
  });
  return {schema:'ww-motif',version:1,w,h,nx,ny,inset,grid,colors:[...colors],x:bounds(data.x),y:bounds(data.y),
    ...(data.transparent?{transparent:true}:{}),
    ...(data.frame?{frame:data.frame}:{}),
    ...(Object.hasOwn(lineTemplates,data.reference)?{reference:data.reference}:{}),
    ...(data.tracks?{tracks:readTracks(data.tracks,nx,ny)}:{}),
    ...(Number.isInteger(data.plateStep)&&data.plateStep>=1&&data.plateStep<=5?{plateStep:data.plateStep}:{}),
    marks:strokes,axis:data.axis===null?null:segment(data.axis)};
}
// Each third retains its cell count while the seams move.
export function divisions(n,seams,length){
  if(Math.abs(seams[0]-1/3)<1e-9&&Math.abs(seams[1]-2/3)<1e-9)
    return Array.from({length:n+1},(_,i)=>length*i/n);
  const k=Math.round(n/3),from=[0,k,n-k,n],to=[0,...seams,1];
  return Array.from({length:n+1},(_,i)=>{
    const j=i<k?0:i<n-k?1:2;
    return length*(to[j]+(to[j+1]-to[j])*(i-from[j])/(from[j+1]-from[j]));
  });
}
const round=n=>+n.toFixed(4);
export function gridAxes(u){
  const t=u.tracks;
  return t?[positions(t.x,t.cx,u.x,u.w),positions(t.y,t.cy,u.y,u.h)]:
    [divisions(u.nx,u.x,u.w),divisions(u.ny,u.y,u.h)];
}
export function gridCells(u,rect){
  const [X,Y]=gridAxes(u);
  let d='';
  for(let j=0;j<u.ny;j++)for(let i=j%2;i<u.nx;i+=2){
    const [l,t,r,b]=u.tracks?.boxes[j*u.nx+i]??[0,0,1,1];
    const dx=X[i+1]-X[i],dy=Y[j+1]-Y[j],mx=(r-l)*u.inset/200,my=(b-t)*u.inset/200;
    d+=rect(X[i]+(l+mx)*dx,Y[j]+(t+my)*dy,X[i]+(r-mx)*dx,Y[j]+(b-my)*dy);
  }
  return d;
}
export function checker(u){
  if(!u.grid)return '';
  const d=gridCells(u,(l,t,r,b)=>'M'+round(l)+' '+round(t)+'H'+round(r)+'V'+round(b)+'H'+round(l)+'Z');
  return `<path fill="${u.colors[1]}" d="${d}"/>`;
}
export function snapLine([x,y,a,b],step){
  const r=Math.hypot(b-y,a-x),unit=step*Math.PI/180;
  let t=Math.atan2(b-y,a-x);
  if(step)t=Math.round(t/unit)*unit;
  return [x,y,x+r*Math.cos(t),y+r*Math.sin(t)];
}
export function reflection([x,y,a,b]){
  const t=2*Math.atan2(b-y,a-x),c=Math.cos(t),s=Math.sin(t);
  return [c,s,s,-c,x-c*x-s*y,y-s*x+c*y].map(round).join(' ');
}
export function stroke(m){
  if(m.type==='willow')return `<path fill="${m.color}" d="${willowPath(m.points,m.mode)}"/>`;
  const [x,y,a,b]=m.points;
  if(m.type==='line')return `<path d="M${x} ${y}L${a} ${b}" fill="none" stroke="${m.color}" stroke-width="${m.size}"/>`;
  const length=Math.hypot(a-x,b-y)||1;
  const control=side=>{
    const offset=m.size*(m.bend/50+side*2/3)/length;
    return [(x+a)/2-(b-y)*offset,(y+b)/2+(a-x)*offset].join(' ');
  };
  return `<path fill="${m.color}" d="M${x} ${y}C${control(1)} ${control(1)} ${a} ${b}C${control(-1)} ${control(-1)} ${x} ${y}Z"/>`;
}
function instances(m,mirror){
  const {count,dx,dy}=m.repeat??{count:1,dx:0,dy:0};
  const strokes=[];
  for(let j=0;j<count;j++){
    const points=j?m.points.map((v,i)=>v+j*(i%2?dy:dx)):m.points;
    if(mirror&&m.type==='line'&&[0,2].every(i=>
      mirror(points[i],points[i+1]).every((v,k)=>Math.abs(v-points[i+k])<1e-7)))continue;
    strokes.push(j?{...m,points}:m);
  }
  return strokes;
}
// Older recipes keep their first checkerboard on the unit. Expose it as
// an ordinary layer while editing, and keep the compact form on round trips.
export function checkerLayer({nx,ny,x,y,inset,colors,tracks}){
  return {type:'checker',group:0,color:colors[1],nx,ny,x,y,inset,...(tracks?{tracks}:{})};
}
export function openLayers(unit){
  const u=parseUnit(unit);
  if(u.grid){
    u.marks.unshift(checkerLayer(u));
    delete u.tracks;u.grid=false;
  }
  return u;
}
export function saveLayers(u){
  const first=u.marks[0];
  if(first?.type!=='checker'||first.hidden)return parseUnit(u);
  const {nx,ny,x,y,inset,tracks,color}=first;
  return parseUnit({...u,nx,ny,x,y,inset,tracks,grid:true,marks:u.marks.slice(1),
    colors:[u.colors[0],color,u.colors[2]]});
}
export function gridView(u,m){
  return {...m,w:u.w,h:u.h,grid:true,colors:[u.colors[0],m.color,u.colors[2]]};
}
export function layerArt(u,m){
  if(m.type==='checker')return checker(gridView(u,m));
  if(m.type==='stamp'){
    const art=stampSvg(m);
    return art+(u.axis?`<g data-reflected transform="matrix(${reflection(u.axis)})">${art}</g>`:'');
  }
  const draw=mirror=>instances(m,mirror).map(stroke).join('');
  return draw()+(u.axis?`<g data-reflected transform="matrix(${reflection(u.axis)})">${draw(reflector(u.axis))}</g>`:'');
}
export function artwork(u,selected=[]){
  const marks=u.marks.map((m,i)=>m.hidden?'':`<g data-mark="${i}"${selected.includes(i)&&m.type!=='checker'?' class="mu-picked"':''}>${layerArt(u,m)}</g>`).join('');
  const ground=u.transparent?'':`<rect width="${u.w}" height="${u.h}" fill="${u.colors[0]}"/>`;
  return ground+checker(u)+marks;
}
export function unitSvg(input){
  const u=parseUnit(input);
  const body=u.frame?`<defs><clipPath id="frame"><path d="${framePath(u.frame,u.w,u.h)}"/></clipPath></defs><g clip-path="url(#frame)">${artwork(u)}</g>`:artwork(u);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${u.w}" height="${u.h}" viewBox="0 0 ${u.w} ${u.h}">${body}</svg>`;
}

// The drawn edge is the silhouette. Close it with a chord or its reflection.
export function willowPath(points,mode){
  const p=[];
  for(let i=0;i<points.length;i+=2)p.push([points[i],points[i+1]]);
  const pair=([x,y])=>round(x)+' '+round(y);
  function edge(list){
    let d='L'+pair([(list[0][0]+list[1][0])/2,(list[0][1]+list[1][1])/2]);
    for(let i=1;i<list.length-1;i++){
      const [x,y]=list[i],next=list[i+1];
      d+='Q'+pair([x,y])+' '+pair([(x+next[0])/2,(y+next[1])/2]);
    }
    return d+'L'+pair(list.at(-1));
  }
  let d='M'+pair(p[0])+edge(p);
  const [x,y]=p[0],[a,b]=p.at(-1);
  if(mode==='symmetric'&&Math.hypot(x-a,y-b)>1){
    const mirror=reflector([x,y,a,b]);
    d+=edge(p.reverse().map(([u,v])=>mirror(u,v)));
  }
  return d+'Z';
}
function reflector(axis){
  const [a,b,c,d,e,f]=reflection(axis).split(' ').map(Number);
  return (x,y)=>[a*x+c*y+e,b*x+d*y+f];
}
function outline(m){
  if(m.type==='willow')return willowPath(m.points,m.mode);
  if(m.type==='leaf')return stroke(m).match(/ d="([^"]+)"/)[1];
  const [x,y,a,b]=m.points,k=m.size/2/(Math.hypot(a-x,b-y)||1),dx=(y-b)*k,dy=(a-x)*k;
  return 'M'+[x+dx,y+dy]+'L'+[a+dx,b+dy]+'L'+[a-dx,b-dy]+'L'+[x-dx,y-dy]+'Z';
}
// Both receiving editors paint filled paths. Convert only our own absolute commands.
export function unitLayers(u,w,h,left=0,top=0){
  const point=(x,y)=>round(left+x*w/u.w)+' '+round(top+y*h/u.h);
  const rect=(a,b,c,d)=>'M'+point(a,b)+'L'+point(c,b)+'L'+point(c,d)+'L'+point(a,d)+'Z';
  const clip=framePath(u.frame,w,h,left,top),mask=u.frame?{clip}:{},layers=u.transparent?[]:[{slot:u.colors[0],path:clip}];
  if(u.grid){
    const path=gridCells(u,rect);
    layers.push({slot:u.colors[1],path,...mask});
  }
  const mirror=u.axis&&reflector(u.axis);
  for(const mark of u.marks){
    if(mark.hidden)continue;
    if(mark.type==='stamp'){
      layers.push(...stampLayers(mark,point,clip));
      if(mirror)layers.push(...stampLayers(mark,(x,y)=>point(...mirror(x,y)),clip));
      continue;
    }
    if(mark.type==='checker'){
      layers.push({...mask,slot:mark.color,path:gridCells(gridView(u,mark),rect)});
      continue;
    }
    for(const transform of mirror?[null,mirror]:[null])for(const m of instances(mark,transform)){
      const path=outline(m).replace(/([-+.\deE]+)[, ]+([-+.\deE]+)/g,(_,x,y)=>
        transform?point(...transform(+x,+y)):point(+x,+y));
      layers.push({path,slot:m.color,clip});
    }
  }
  return layers;
}
