// Source coordinates on ŠAM E–O 23/1-5, LIMIS 211140388.
// Model row, image y, axis x, width of the patterned field, right minus left
// edge phase in px. Units describe the graph, not a measured yarn count.
const shortStops=[
 [0,950.2,430.1,32.7,-0.2], [8,975.7,429.5,33.5,0.4], [16,1001.6,429.8,33.8,1.4],
 [24,1026.6,430.1,32.4,2.8], [32,1050.7,430.3,31.2,2.4], [40,1075.7,430.8,31.6,3.0],
 [48,1100.9,430.4,31.4,4.3], [56,1125.6,430.5,32.1,3.6], [64,1150.6,430.7,31.9,3.5],
 [72,1174.3,430.7,32.2,4.7], [80,1197.2,430.1,31.6,4.9], [88,1221.7,430.0,32.1,4.6],
 [96,1246.5,429.9,32.2,5.0], [104,1270.1,429.8,32.8,4.3], [112,1293.6,429.7,32.7,4.4],
 [120,1317.0,430.0,32.8,4.0], [128,1340.0,430.1,31.8,4.7], [136,1363.1,430.5,32.2,4.6],
 [144,1386.0,430.3,32.0,4.8], [152,1408.5,430.6,32.3,5.8], [160,1431.5,431.0,31.3,5.1],
 [168,1453.8,431.5,30.3,5.8], [176,1475.7,431.9,29.7,6.5], [184,1497.7,431.8,29.9,6.0],
 [192,1519.7,431.9,29.9,6.7], [200,1541.9,432.1,30.3,7.4], [208,1563.3,432.4,28.6,7.8],
 [216,1584.3,432.7,27.9,8.9], [224,1605.7,432.4,28.7,9.8], [232,1627.9,431.8,28.3,9.4],
 [240,1650.3,432.3,28.3,9.6], [248,1672.9,432.9,29.4,8.4], [256,1695.1,433.5,30.8,7.9],

 [258,1701,434,31,8]
];
const longStops=[
 [8,966.2,312.0,31.6,5.6], [16,990.3,311.5,31.3,4.7],
 [24,1014.6,311.8,30.8,4.2], [32,1039.3,311.8,31.6,4.4], [40,1064.3,311.4,31.1,4.3],
 [48,1088.3,311.0,30.1,5.1], [56,1112.0,310.6,29.6,4.4], [64,1136.8,310.4,29.6,5.1],
 [72,1161.5,310.3,29.3,5.6], [80,1185.6,309.7,29.4,6.5], [88,1209.6,309.2,30.1,7.3],
 [96,1233.7,308.7,29.6,7.7], [104,1257.8,308.7,29.3,7.2], [112,1281.7,308.7,29.0,7.1],
 [120,1306.0,308.4,28.7,7.7], [128,1329.0,308.0,28.4,7.6], [136,1352.5,307.7,28.8,8.3],
 [144,1375.6,307.7,28.5,9.6], [152,1398.6,307.4,28.7,10.2], [160,1420.9,307.2,26.7,9.6],
 [168,1443.1,307.3,26.5,9.6], [176,1465.4,307.6,25.3,10.0], [184,1486.9,307.9,24.9,10.0],
 [192,1509.1,308.3,25.7,12.2], [200,1531.7,308.4,25.3,13.3], [208,1553.1,309.0,23.9,13.6],
 [216,1574.7,309.3,21.8,13.7], [224,1596.1,309.7,21.3,14.5],
 [232,1616,310,20,12],[240,1636,310.6,19.1,14],[248,1657,311.4,18.6,16],
 [256,1678,312.2,16.9,16],[264,1698,312.5,15.3,17],[272,1719,312.1,14.7,19],
 [280,1742,312.7,13.5,17],[288,1764,312.8,13,17],[296,1788,312,12,20]
];


const {abs,round,floor,min,max}=Math;
export function registration(long,row){
  const table=long?longStops:shortStops;
  let i=1;
  while(i<table.length-1&&row>table[i][0])i++;
  const a=table[i-1],b=table[i],t=(row-a[0])/(b[0]-a[0]);
  return a.slice(1).map((v,k)=>v+t*(b[k+1]-v));
}
// The same row registration drives the mesh and the comparison viewer.
export function span(y,long){
  const last=long?296:258;
  const [begin,c0,w0]=registration(long,0);
  const [finish,c1,w1]=registration(long,last);
  if(y<begin){
    const t=min(1,(y-820)/(long?106:102));
    return [377+t*(c0-377),44+(w0*1.6-44)*t];
  }
  if(y>=finish){
    const t=(y-finish)/((long?1824:1749)-finish);
    return [c1+((long?310:435)-c1)*t,w1*1.6+((long?10:31)-w1*1.6)*t];
  }
  const [,cx,w]=registration(long,rowAtY(long,y));
  return [cx,w*1.6];
}
export function rowAtY(long,y){
  const last=long?296:258;
  const [tip]=registration(long,last);
  if(y>=tip)return last+(y-tip)/3;
  let lo=-50,hi=last;
  for(let n=0;n<15;n++){
    const mid=(lo+hi)/2;
    if(registration(long,mid)[0]<y)lo=mid;
    else hi=mid;
  }
  return (lo+hi)/2;
}
// Invert the UV mapping for the inspection plate. Use identical coordinates
// on the photograph and the GLB projection, including across the twist.
export function locate(long,row,x){
  const last=long?296:258;
  const [base]=registration(long,min(row,last));
  const start=base+max(0,row-last)*3;
  let y=start;
  for(let i=0;i<3;i++){
    const tilt=registration(long,max(0,rowAtY(long,y)))[3];
    const fade=min(1,max(0,((long?1824:1749)-y)/30));
    y=start+tilt*x/19.5*fade;
  }
  const [c,w]=span(y,long);
  return [c+w*x/24,y];
}

// Indexed in graph coordinates. The long drop repeats after 50 rows.
// The short drop has two compressed connectors and a different diamond order.
export const diamonds=[[-6,7],[-3,4],[0,1],[3,4],[6,7],[-3,10],[0,13],[3,16],
  [-6,19],[-3,22],[0,25],[3,22],[6,19]];
const hook=['123','0234','01345','012456','123567','23467','345','23456','123567','27'];
// A shorter offset group on the right drop is not a whole translated repeat.
const offsetGroup=[[-1,50],[-4,53],[2,53],[-7,56],[5,56],[-4,57],[-1,60],[2,63],
  [-6,65], [6,65],[-3,68],[3,68],[0,71]];
const fieldStarts=[-46,0,46,104,136,186,232];
const hooked=[-8,38,84,174,220];
const nearest=(a,n)=>a.reduce((p,v)=>abs(n-p)<abs(n-v)?p:v);
// Local 15-column pattern field. A tuple is [row offset from the centre
// diagonal, first column, last column]. Columns are signed about the axis.
// Endpoints stop before the adjacent block. Do not extend lines to a border.
const paired=[[-8,0,6],[-4,-2,6],[4,-6,2],[8,-6,0]];
// The last two points of D touch the lower block on the photograph.
// Keep the full stepped run even when those two floats appear joined.
const shifted=[[-6,-1,6],[-2,-2,5],[4,-3,2],[8,-6,0]];
const single=[[-6,-1,6],[6,-6,0]];
export const dotFields=[
  ...fieldStarts.slice(1).map((start,i)=>({long:false,start,label:'短带 · 第 '+(i+1)+' 组'})),
  ...Array.from({length:6},(_,i)=>({long:true,start:26+50*i,label:'长带 · 第 '+(i+1)+' 组'+(i===5?'（收尾残段）':'')}))
];
function paths(long,start){
  if(long)return paired;
  if(start===46)return shifted;
  return start===104||start===136?single:paired;
}
export function dotLines({long,start}){
  const last=long?296:258;
  return paths(long,start).map(([offset,a,b])=>{
    const points=[];
    for(let col=a;col<=b;col++){
      const row=start+13+offset+col;
      if(row<=last)points.push({col,row});
    }
    return {offset,points};
  });
}
// The odd/even sheds alternate. Successive exposed pattern ends advance
// one column and one pick together, leaving the opposite phase unpicked.
function dotAt(long,col,row,local){
  if(abs(row+col)%2!==1)return false;
  return paths(long,row-local).some(([offset,a,b])=>
    col>=a&&col<=b&&local-col===13+offset);
}
export function element(long,col,row){
  const x=abs(col);
  const h=long?abs(row-14-50*round((row-14)/50)):abs(row-nearest(hooked,row));
  const y=long?row-26-50*round((row-39)/50):row-nearest(fieldStarts,row-13);
  // Above the last short-band crossing the diamond continues straight
  // into the arms. It does not repeat the pair of inward-pointing tips.
  if(!long&&row>=211&&row<=213){
    if(x+row-211<=2)return 'diamond';
    return x+row>=218?'hook':'';
  }
  if(h<10){
    if(hook[h].includes(String(x)))return 'hook';
    if(!long&&abs(row-38)<3&&x-h>=5)return 'corner';
    if(x>=5&&x-h>=5&&(h+x)%2===1)return 'dot';
    if(h===9&&x===6)return 'dot';
    return '';
  }
  if(dotAt(long,col,row,y))return 'diagonal';
  if(!long){
    if(row>=48&&row<=62){
      if(offsetGroup.some(([cx,cy])=>abs(col-cx)+abs(row-cy)<=2))return 'diamond';
      return '';
    }
    const k=min(abs(row-100),abs(row-133));
    if(k<5&&x-k>=2&&x-k<=4)return 'angle';
    if(k===0&&x===0)return 'dot';
    if(row>=94&&row<98)return x+abs(row-95)<=2?'diamond':'';
  }
  if(diamonds.some(([cx,cy])=>abs(col-cx)+abs(y-cy)<=2))return 'diamond';
  if((y===0||y===26)&&x>=6||(y===1||y===25)&&x===7)return 'corner';
  if((y===0||y===26)&&x===3)return 'dot';
  return '';
}

const palette={
  red:['f81206','fa1606','e70a02'],light:['e8d5b4','f1cca8','ebd4b1'],
  bright:['ff2a16','ff3619','ff270e'],pale:['f7dfc8','f8d4b5','fce2c2']
};
function border(x,row,long){
  const a=abs(x)-7.5;
  const even=abs(row-2*round(row/2))<.48;
  // Read from the inside out, reflecting the order at the opposite edge.
  if(a<.69)return even?(long?'8f3d35':'481b19'):(long?'b19594':'a0737d');
  if(a<1.4)return even?'f2c66d':long?'6a7996':'424d86';
  if(a<3.03)return even?(long?'ff1949':'ee024c'):(long?'437867':'266752');
  if(a<3.52)return even?(long?'6c6679':'474773'):(long?'499c56':'21804a');
  if(a<4.12)return long?'4e9555':even?'338445':'40774f';
  if(a<4.4&&abs(row-2*round(row/2))<.32)return 'ffdf86';
  return long?'41713c':'2d5c38';
}
function threadOffset(long,row){
  return long?(row>132?-.1:.06):(row>204&&row<230?-.19:row>232 ? .12 : .03);
}
function pickOffset(long,row){return long?(row<120 ? .11 : .23):.29;}
export function dotPosition(long,{col,row}){
  return [col*(long?1.045:1.054)+threadOffset(long,row),row+pickOffset(long,row)];
}
// Short exposure of one coloured warp. The crown catches light and the
// ground closes around the two ends, separating adjacent visible picks.
function shortFloat(long,dx,dy){
  const side=abs(dx),tip=abs(dy);
  if(side*side+tip*tip*.81>.268)return long?'ffe4c4':'f5d8b0';
  if(tip>.42)return long?'ea3516':'dc1307';
  if(dx<-.34)return long?'d92513':'c1100c';
  return long?(dx<0?'ff321a':'ff1709'):(dx<0?'ff1904':'f40503');
}
export function ink(long,x,row){
  if(abs(x)>=7.5)return border(x,row,long);
  // The centre and the edges have different pitches and a small registration
  // offset. The first short-band transition shortens one side of a diamond.
  const phase=row-pickOffset(long,row);
  const shift=threadOffset(long,row);
  const inner=(x-shift)/(long?1.045:1.054);
  const j=round(inner),i=round(phase);
  let part=element(long,j,i);
  if(part==='diagonal')return shortFloat(long,inner-j,phase-i);
  const v=long?phase-26-50*round((phase-39)/50):phase-nearest(fieldStarts,phase-13);
  const offset=!long&&phase>=47.5&&phase<68;
  const dist=(offset?offsetGroup:diamonds).reduce((r,[cx,cy])=>
    min(r,abs(inner-cx)+abs((offset?phase:v)-cy)),10);
  if(dist<2.66&&(!part||part==='dot')&&(long||phase<45||phase>48))part='diamond';
  if(!long&&phase>=93.5&&phase<97.5&&abs(inner)+abs(phase-95)<2.7)part='diamond';
  if(!offset&&!part&&abs(inner)>5.5&&(v<1.6&&v>-.6||v>24.4&&v<26.6)&&
    abs(abs(inner)-7)+min(abs(v),abs(v-26))<1.9)part='corner';
  const tone=(i+j+300)%3;
  if(part==='dot'&&abs(inner-j)+abs(phase-i)>.82)return 'ffe1bc';
  if(part==='diamond'&&dist>2.44&&dist<3.2)return long?'f88258':'ef683b';
  // Stagger neighbouring colour cells. Keep a thin raised thread visible
  // across a diagonal rather than a solid, flat stroke.
  const parity=(i+j)%2===0;
  if(!part&&parity&&abs(inner-j)<.27&&abs(phase-i)<.41)return long?'efccb7':'e0bb9b';
  const h=long?abs(phase-14-50*round((phase-14)/50)):abs(phase-nearest(hooked,phase));
  if(!part&&h<6&&abs(abs(inner)-h)>.43&&abs(abs(inner)-h)<.96)return long?'ff784a':'f25b37';
  if(!part&&h<7&&abs(abs(inner)-h)<.33)return long?'ffd5b3':'fbb48e';
  if(part==='diamond'&&abs(inner-j)>.4&&abs(phase-i)>.29)return long?'ff7648':'f64b24';
  return (part?(long?palette.bright:palette.red):(long?palette.pale:palette.light))[tone];
}

export function tapeColour(long,x,row){
  const last=long?296:258;
  if(row<last+.5)return ink(long,x,row);
  const tail=(row-last-.5)*3;
  // Three long terminal rows precede the short alternating checks.
  const upper=tail<21;
  const pick=upper?floor(tail/7):3+floor((tail-21)/3);
  if(abs(x)>9&&(upper||long))return ink(long,x,row);
  const thread=floor((x+12)/(upper?1.25:1.34));
  if(long)return (thread+pick)%3?'e43413':'ffcca0';
  return (thread+pick)%2?'ffcba0':pick%3?'a5130c':'d6240c';
}
