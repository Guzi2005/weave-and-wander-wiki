// Reconstructed from the supplied sheet. Coordinates are local to each
// symbol, with a common square viewport for the catalogue and stamp editor.
const num=v=>+v.toFixed(3);
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
function turn(path,angle,scale=1,x=0,y=0){
  const c=scale*Math.cos(angle*Math.PI/180),s=scale*Math.sin(angle*Math.PI/180);
  return path.replace(/(-?[\d.]+) (-?[\d.]+)/g,(_,u,v)=>num(x+c*u-s*v)+' '+num(y+s*u+c*v));
}
const radial=(n,path,start=0)=>repeat(n,i=>turn(path,start+360*i/n));
function poly(...p){
  let area=0;
  for(let i=0;i<p.length;i+=2)area+=p[i]*p[(i+3)%p.length]-p[i+1]*p[(i+2)%p.length];
  const points=Array.from({length:p.length/2},(_,i)=>num(p[2*i])+' '+num(p[2*i+1]));
  return 'M'+(area<0?points.reverse():points).join('L')+'Z';
}
function circle(r,x=0,y=0,reverse=false){
  const k=.55228475*r,d=reverse?-1:1;
  const q=[0,-r,k*d,-r,r*d,-k,r*d,0,r*d,k,k*d,r,0,r,-k*d,r,-r*d,k,-r*d,0,-r*d,-k,-k*d,-r,0,-r];
  return 'M'+q.map((v,i)=>(i%6===2?'C':i?' ':'')+num(v+(i%2?y:x))).join('')+'Z';
}
const ring=(r,t,x=0,y=0)=>circle(r,x,y)+circle(r-t,x,y,true);
const rect=(x,y,w,h)=>poly(x,y,x+w,y,x+w,y+h,x,y+h);
function line(t,...coords){
  let path='';
  for(let i=0;i<coords.length-2;i+=2){
    const [x,y,u,v]=coords.slice(i,i+4),k=t/2/Math.hypot(u-x,v-y),a=(v-y)*k,b=(x-u)*k;
    path+=poly(x+a,y+b,u+a,v+b,u-a,v-b,x-a,y-b);
    if(i)path+=circle(t/2,x,y);
  }
  return path;
}
const diamond=(r,t,x=0,y=0)=>line(t,x,y-r,x+r,y,x,y+r,x-r,y,x,y-r)+circle(t/2,x,y-r);
const square=(r,t)=>radial(4,rect(-r,-r,2*r,t));
const cross=(r,h,t)=>radial(4,line(t,-h,-h,-h,-r,h,-r,h,-h))+radial(4,circle(t/2,h,-h));
const fourEyes=(r,t)=>diamond(r,t)+radial(4,turn(diamond(r/2,t)+ring(r*.187,t),0,1,0,-r/2));
const curl='M-15 -85C5 -83 18 -71 17 -59C16 -47 0 -47 -2 -58C-4 -68 7 -73 -15 -85Z';
const vortex=radial(12,curl)+radial(12,turn(curl,0,.48));
const mirror=path=>path.replace(/(-?[\d.]+) (-?[\d.]+)/g,(_,x,y)=>num(-x)+' '+y);
const arrows=radial(8,poly(-4,-52,-4,-61,-24,-91,-4,-78,0,-99,4,-78,24,-91,4,-61,4,-52));
const bars=repeat(6,i=>rect(-26+i*9,-86,7,30));
const sun=[
  ['八齿圆心',82,ring(82,6)+ring(40,6)+circle(11)+radial(8,rect(-11,-60,22,23))],
  ['双环旋芒（一）',87,vortex],
  ['五辐日轮',81,radial(40,rect(-3.1,-80,6.2,16))+radial(5,rect(-6,-60,12,48))],
  ['双环旋芒（二）',87,mirror(vortex)],
  ['八向双芒',77,ring(50,6)+radial(8,rect(-11,-76,9,23)+rect(2,-76,9,23))],
  ['八向箭芒',101,ring(55,6)+arrows],
  ['四束斜十字',87,radial(4,bars)+turn(rect(-54,-13,108,26)+rect(-13,-54,26,108),45)]
];

const fork='M-4 0C-4 -30 33 -41 53 -28C71 -15 54 8 32 -2C21 -7 24 -18 33 -13C50 -4 56 -18 44 -23C25 -30 5 -18 5 0Z';
// Reversed contour keeps the reflected branches filled where they meet the stem.
const leftFork='M4 0L-5 0C-5 -18 -25 -30 -44 -23C-56 -18 -50 -4 -33 -13C-24 -18 -21 -7 -32 -2C-54 8 -71 -15 -53 -28C-33 -41 4 -30 4 0Z';
const tree=[
  ['交枝菱树',105,rect(-5,-2,10,105)+line(10,-67,-67,34,33)+line(10,67,-67,-34,33)+line(10,-34,-99,67,1)+line(10,34,-99,-67,1)],
  ['卷枝树',104,rect(-5,-65,10,169)+repeat(4,i=>turn(i%2?leftFork:fork,0,1,0,[-65,-43,1,23][i]))],
  ['双层折枝',106,rect(-6,-105,12,210)+repeat(2,i=>turn(line(12,-97,0,-48,-63,0,0,48,-63,97,0),0,1,0,-23+i*81))],
  ['三菱连枝',100,repeat(3,i=>diamond(24,11,0,(i-1)*48))+line(11,-24,-96,0,-72,24,-96)+line(11,-24,96,0,72,24,96)],
  ['五菱交枝',104,diamond(23,11)+radial(4,diamond(23,11,0,-46)+line(11,-26,-97,0,-69,26,-97))+line(11,-72,-97,0,-23,72,-97)],
  ['三层旗枝',105,rect(-5,-100,10,199)+repeat(3,i=>turn(line(10,-54,-52,0,0,54,-52)+poly(-70,-62,-35,-62,-35,-32)+poly(70,-62,35,-62,35,-32),0,1,0,-38+68*i))],
  ['三层直枝',104,rect(-5,-98,10,202)+repeat(3,i=>turn(line(11,-69,0,0,-65,69,0),0,1,0,-31+65*i))]
];

const hook='M-33 -79Q-59 -82 -58 -59Q-82 -60 -81 -33L-91 -33Q-92 -67 -66 -68Q-65 -92 -33 -89Z';
const bow='M-38 -80C7 -99 99 -7 80 38L70 34C86 -4 4 -86 -34 -70Z';
const fertility=[
  ['空心十字',43,cross(37,12,10)],
  ['方框圆心',55,square(53,10)+circle(16)],
  ['四角连菱',98,diamond(46,10)+radial(4,diamond(22,10,0,-68))],
  ['四目小菱',51,diamond(46,5)+radial(4,turn(diamond(23,4)+ring(15,4)+square(8,4),0,1,0,-23))],
  ['菱首分枝',90,diamond(23,11,0,-35)+line(11,-86,31,-66,51,0,-12,66,51,86,31)],
  ['钩角菱框',91,diamond(67,10)+radial(4,hook+line(9,-61,-61,-33,-33)+rect(-22,-89,44,10))],
  ['弧框十字',81,cross(37,12,10)+radial(4,bow)],
  ['横格三叉',110,rect(-5,-63,10,152)+line(10,-16,-87,-16,-61,16,-61,16,-87)+
    rect(-63,-16,126,10)+rect(-63,16,126,10)+radial(2,rect(-63,-10,10,31))+
    line(10,-108,-16,-83,-16,-83,16,-108,16)+line(10,108,-16,83,-16,83,16,108,16)]
];
const field=[
  ['圆内菱田',80,ring(79,12)+diamond(70,11)],
  ['圆内四分田',80,ring(78,9)+radial(4,'M-24 -71L-15 -71Q-8 -35 -25 -25L-32 -31Q-17 -40 -24 -71Z M24 -71Q17 -40 32 -31L25 -25Q8 -35 15 -71Z'+line(9,-53,-53,0,0))],
  ['圆菱方田',76,ring(75,12)+diamond(66,11)+square(36,11)],
  ['方田',69,square(68,10)],
  ['菱心点田',95,diamond(89,10)+circle(6)],
  ['四目菱田',94,fourEyes(87,11)],
  ['齿缘四目菱田',88,fourEyes(69,10)+radial(4,turn(repeat(6,i=>rect(-45+16*i,-79,10,22)),45))],
  ['连山三角',144,repeat(4,i=>line(10,-135+i*67.5,30,-101.25+i*67.5,-30,-67.5+i*67.5,30))+rect(-139,25,278,10)],
  ['菱框圆心',94,line(10,0,-87,62,0,0,87,-62,0,0,-87)+ring(36,10)],
  ['倒三角',81,poly(-81,-68,81,-68,0,77)+'M-63 -57L0 54L63 -57Z'],
  ['四菱连带',153,repeat(4,i=>diamond(29,11,(i-1.5)*58,0))+radial(2,line(11,-148,-30,-116,0,-148,30))],
  ['五道斜线',160,repeat(5,i=>line(12,-154+62*i,33,-92+62*i,-33))]
];

export const symbolGroups=[
  ['sun','夜太阳','Ночное солнце',sun],
  ['tree','生命之树','Древо жизни',tree],
  ['fertility','生育','Плодородие',fertility],
  ['field','土地与田地','Земля, поле',field]
].map(([key,title,native,entries])=>({
  id:'by-symbols-'+key,title,native,
  entries:entries.map(([name,r,path],i)=>{
    const code=key+'_'+String(i+1).padStart(2,'0');
    const d=turn(path,0,90/r);
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="-100 -100 200 200"><path fill="#111111" d="'+d+'"/></svg>';
    return {id:'by-ornament-symbol-'+code.replace('_','-'),stamp:'bys_'+code,title:name,native,group:title,
      path:d,cover:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)};
  })
}));
export const symbols=symbolGroups.flatMap(g=>g.entries);
