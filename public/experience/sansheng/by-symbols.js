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
// Offset each straight edge and intersect adjacent offsets. Closed paths
// carry opposite windings for the hole, without round caps or a top seam.
function line(t,...coords){
  const pts=[];
  for(let i=0;i<coords.length;i+=2)pts.push(coords.slice(i,i+2));
  const closed=pts[0].every((v,i)=>v===pts.at(-1)[i]);
  if(closed)pts.pop();
  const normals=pts.slice(closed?0:1).map((_,i)=>{
    const [x,y]=pts[i],[u,v]=pts[(i+1)%pts.length],len=Math.hypot(u-x,v-y);
    return [(v-y)/len,(x-u)/len];
  });
  const side=s=>pts.map(([x,y],i)=>{
    const a=normals[i-1]??(closed?normals.at(-1):normals[0]);
    const b=normals[i]??a;
    const k=s*t/(2*(1+a[0]*b[0]+a[1]*b[1]));
    return [num(x+k*(a[0]+b[0])),num(y+k*(a[1]+b[1]))];
  });
  const l=side(1),r=side(-1).reverse();
  if(!closed)return poly(...l.concat(r).flat());
  const contour=p=>'M'+p.map(pt=>pt.join(' ')).join('L')+'Z';
  return contour(l)+contour(r);
}
const diamond=(r,t,x=0,y=0)=>line(t,x,y-r,x+r,y,x,y+r,x-r,y,x,y-r);
const square=(r,t)=>radial(4,rect(-r,-r,2*r,t));
const cross=(r,h,t)=>line(t,-h,-r,h,-r,h,-h,r,-h,r,h,h,h,h,r,-h,r,-h,h,-r,h,-r,-h,-h,-h,-h,-r);
const fourEyes=(r,t,eye,ink)=>diamond(r,t)+radial(4,turn(diamond(r/2,t)+ring(eye,ink),0,1,0,-r/2));
const curl='M-15 -85C5 -83 18 -71 17 -59C16 -47 0 -47 -2 -58C-4 -68 7 -73 -15 -85Z';
const vortex=radial(12,curl)+radial(12,turn(curl,0,.48));
const mirror=path=>path.replace(/(-?[\d.]+) (-?[\d.]+)/g,(_,x,y)=>num(-x)+' '+y);
const arrows=radial(8,poly(-4,-52,-4,-61,-24,-91,-4,-78,0,-99,4,-78,24,-91,4,-61,4,-52));
const bars=repeat(6,i=>rect(-26+i*9,-86,7,30));
const sun=[
  [82,ring(82,6)+ring(40,6)+circle(11)+radial(8,rect(-11,-60,22,23))],
  [87,vortex],
  [81,radial(40,rect(-3.1,-80,6.2,16))+radial(5,rect(-6,-60,12,48))],
  [87,mirror(vortex)],
  [77,ring(50,6)+radial(8,rect(-11,-76,9,23)+rect(2,-76,9,23))],
  [101,ring(55,6)+arrows],
  [87,radial(4,bars)+turn(rect(-54,-13,108,26)+rect(-13,-54,26,108),45)]
];

const fork='M-4 0C-4 -30 33 -41 53 -28C71 -15 54 8 32 -2C21 -7 24 -18 33 -13C50 -4 56 -18 44 -23C25 -30 5 -18 5 0Z';
// Reversed contour keeps the reflected branches filled where they meet the stem.
const leftFork='M4 0L-5 0C-5 -18 -25 -30 -44 -23C-56 -18 -50 -4 -33 -13C-24 -18 -21 -7 -32 -2C-54 8 -71 -15 -53 -28C-33 -41 4 -30 4 0Z';
// Each arrow has its own shaft. The lower shaft overlaps the preceding
// six-unit tip slightly to avoid a hairline seam in raster previews.
function treeWithTips(){
  return repeat(3,i=>{
    const y=-101.5+68.5*i;
    const right=[[5,y+(i?4:.5)],[5,y+50],[35,y+20],[35,y],[69,y]];
    const tip=i===2?[0,y+69]:[3,y+66,-3,y+66];
    const shaft=i?[ -3,y-3,3,y-3 ]:[];
    return poly(...right.flat(),...tip,...right.reverse().flatMap(([x,v])=>[-x,v]),...shaft);
  });
}
const tree=[
  [105,rect(-5,-2,10,105)+line(10,-67,-67,34,33)+line(10,67,-67,-34,33)+line(10,-34,-99,67,1)+line(10,34,-99,-67,1)],
  [104,rect(-5,-65,10,169)+repeat(4,i=>turn(i%2?leftFork:fork,0,1,0,[-65,-43,1,23][i]))],
  [106,rect(-6,-105,12,210)+repeat(2,i=>turn(line(12,-97,0,-48,-63,0,0,48,-63,97,0),0,1,0,-23+i*81))],
  [100,repeat(3,i=>diamond(24,11,0,(i-1)*48))+line(11,-24,-96,0,-72,24,-96)+line(11,-24,96,0,72,24,96)],
  [104,diamond(23,11)+
    turn(line(11,0,-22,25,0,0,23,-25,0,0,-22)+line(11,-24,-47,0,-22,24,-47),0,1,0,-49)+
    turn(line(11,0,-23,25,0,0,22,-25,0,0,-23)+line(11,-25,48,0,22,25,48),0,1,0,48)+
    radial(2,turn(line(11,0,-21,22,0,0,21,-22,0,0,-21)+line(11,55,-33,22,0,55,33),0,1,45,0))+
    line(11,-72,-96,0,-23,72,-96)],
  [100,treeWithTips()],
  [104,rect(-5,-98,10,202)+repeat(3,i=>turn(line(11,-69,0,0,-65,69,0),0,1,0,-31+65*i))]
];

const hook='M-42 -89L-42 -80Q-57 -80 -57 -57Q-80 -57 -80 -42L-89 -42Q-89 -66 -66 -66Q-66 -89 -42 -89Z';
const bow='M-38 -80C7 -99 99 -7 80 38L70 34C86 -4 4 -86 -34 -70Z';
const fertility=[
  [43,cross(37,12,10)],
  [55,square(53,10)+circle(16)],
  [98,diamond(45,11)+radial(4,diamond(22,11,0,-67))],
  [120,turn(fourEyes(46,5,13.5,7),0,1,0,-71.3)+
    diamond(22,11,0,23)+line(11,-86,92,-66,112,0,45,66,112,86,92)],
  [91,diamond(65,10)+radial(4,hook+line(10,-63,-63,-32,-32)+rect(-22,-89,44,10))],
  [81,cross(37,12,10)+radial(4,bow)],
  [110,rect(-5,-65,10,154)+line(10,-16,-90,-16,-65,16,-65,16,-90)+
    line(10,-58,-16,58,-16,58,16,-58,16,-58,-16)+radial(2,line(10,-108,-16,-85,-16,-85,16,-108,16))]
];
const field=[
  [80,ring(79,12)+diamond(70,11)],
  [80,ring(78,9)+radial(4,'M-24 -71L-15 -71Q-8 -35 -25 -25L-32 -31Q-17 -40 -24 -71Z M24 -71Q17 -40 32 -31L25 -25Q8 -35 15 -71Z'+line(9,-53,-53,0,0))],
  [76,ring(75,12)+diamond(66,11)+square(36,11)],
  [69,square(68,10)],
  [95,diamond(89,10)+circle(6)],
  [94,fourEyes(86.5,11,22,12.5)],
  [88,fourEyes(68,10,18,10.5)+radial(4,turn(repeat(5,i=>rect(-38+16*i,-80,11,22)),45))],
  [144,poly(-142,35,-106.5,-38,-71,24,-35.5,-38,0,24,35.5,-38,71,24,106.5,-38,142,35)+
    repeat(4,i=>turn('M-21 25L21 25L0 -18Z',0,1,-106.5+71*i,0))],
  [94,line(10,0,-85,62,0,0,85,-62,0,0,-85)+ring(36,10)],
  [81,poly(-81,-68,81,-68,0,77)+'M-63 -57L0 54L63 -57Z'],
  [153,repeat(4,i=>diamond(29,11,(i-1.5)*58,0))+radial(2,line(11,-148,-30,-116,0,-148,30))],
  [160,repeat(5,i=>line(12,-154+62*i,33,-92+62*i,-33))]
];

export const symbolGroups=[
  ['sun','夜太阳','Ночное солнце',sun],
  ['tree','生命之树','Древо жизни',tree],
  ['fertility','繁衍与丰饶','Плодородие',fertility],
  ['field','土地与田地','Земля, почва, поле',field]
].map(([key,title,native,entries])=>({
  id:'by-symbols-'+key,title,native,
  entries:entries.map(([r,path],i)=>{
    // The two stacked components occupy one slot. Keep all later URLs stable.
    const slot=i+1+(key==='fertility'&&i>=4?1:0);
    const code=key+'_'+String(slot).padStart(2,'0');
    const number={sun:0,tree:7,fertility:14,field:22}[key]+slot;
    const label=number===18?'18–19':String(number).padStart(2,'0');
    const name=(code==='field_05'?'中心带点菱形纹':title)+' · '+label;
    const d=turn(path,0,90/r);
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="-100 -100 200 200"><path fill="#111111" d="'+d+'"/></svg>';
    return {id:'by-ornament-symbol-'+code.replace('_','-'),stamp:'bys_'+code,number,label,title:name,native,group:title,
      path:d,cover:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)};
  })
}));
export const symbols=symbolGroups.flatMap(g=>g.entries);

export const canonicalSymbolStamp=key=>key==='bys_fertility_05'?'bys_fertility_04':key;
