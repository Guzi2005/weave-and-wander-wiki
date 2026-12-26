export const freshUnit=()=>({
  schema:'ww-motif',version:1,w:540,h:540,nx:18,ny:18,grid:true,
  x:[1/3,2/3],y:[1/3,2/3],inset:0,colors:['#fff0dc','#b33a31','#193d46'],marks:[],axis:null
});
const check=ok=>{if(!ok)throw Error('纹样单元数据无效')};
const number=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
const color=c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c);
export function parseUnit(data){
  check(data?.schema==='ww-motif'&&data.version===1);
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
  const strokes=Array.from(marks,m=>{
    check(m&&['line','leaf'].includes(m.type)&&color(m.color)&&number(m.size,1,150)&&number(m.bend,-100,100)&&Number.isSafeInteger(m.group)&&m.group>=0);
    return {type:m.type,color:m.color,size:m.size,bend:m.bend,group:m.group,points:segment(m.points)};
  });
  return {schema:'ww-motif',version:1,w,h,nx,ny,inset,grid,colors:[...colors],x:bounds(data.x),y:bounds(data.y),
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
export function checker(u){
  if(!u.grid)return '';
  const X=divisions(u.nx,u.x,u.w),Y=divisions(u.ny,u.y,u.h);
  let d='';
  for(let j=0;j<u.ny;j++)for(let i=j%2;i<u.nx;i+=2){
    const dx=(X[i+1]-X[i])*u.inset/200,dy=(Y[j+1]-Y[j])*u.inset/200;
    d+='M'+round(X[i]+dx)+' '+round(Y[j]+dy)+'H'+round(X[i+1]-dx)+'V'+round(Y[j+1]-dy)+'H'+round(X[i]+dx)+'Z';
  }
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
  const [x,y,a,b]=m.points;
  if(m.type==='line')return `<path d="M${x} ${y}L${a} ${b}" fill="none" stroke="${m.color}" stroke-width="${m.size}"/>`;
  const length=Math.hypot(a-x,b-y)||1;
  const control=side=>{
    const offset=m.size*(m.bend/50+side*2/3)/length;
    return [(x+a)/2-(b-y)*offset,(y+b)/2+(a-x)*offset].join(' ');
  };
  return `<path fill="${m.color}" d="M${x} ${y}C${control(1)} ${control(1)} ${a} ${b}C${control(-1)} ${control(-1)} ${x} ${y}Z"/>`;
}
export function artwork(u,selected=[]){
  const marks=u.marks.map((m,i)=>`<g data-mark="${i}"${selected.includes(i)?' class="mu-picked"':''}>${stroke(m)}</g>`).join('');
  return `<rect width="${u.w}" height="${u.h}" fill="${u.colors[0]}"/>${checker(u)}${marks}`+
    (u.axis?`<g data-reflected transform="matrix(${reflection(u.axis)})">${marks}</g>`:'');
}
export function unitSvg(input){
  const u=parseUnit(input);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${u.w}" height="${u.h}" viewBox="0 0 ${u.w} ${u.h}">${artwork(u)}</svg>`;
}
