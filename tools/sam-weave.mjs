import {axis,layerAt,strips,halfWidths,picks,pickAt} from '../public/library/sam-bands.js';
import {fileURLToPath} from 'node:url';
// Colour charts in reference-pixel units. Independent woven repeats, no photographic projection.
import sharp from 'sharp';
const {abs,floor,min,max}=Math;
const colours=new Map();
function rgb(s){
  if(!colours.has(s))colours.set(s,[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)));
  return colours.get(s);
}
async function cloth(w,h,paint){
  let seed=1427;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296-.5);
  const raw=Buffer.alloc(w*h*3);
  const warp=Array.from({length:w},()=>noise()*13);
  for(let j=0;j<h;j++){
    const weft=noise()*10;
    for(let i=0;i<w;i++){
      const grain=warp[i]+weft+noise()*21+(((i+j)%4<2)?7:-7);
      const c=rgb(paint(i/2,j/2));
      for(let k=0;k<3;k++)raw[(j*w+i)*3+k]=min(255,max(0,c[k]+grain));
    }
  }
  return sharp(raw,{raw:{width:w,height:h,channels:3}}).png({palette:true,colours:128}).toBuffer();
}
function plaid(x,y){
  const g=x<79, dark=y<143;
  if(x>219)return dark?'6e5440':'926d53';
  if(x>114&&x<121)return dark?'c1b596':'e1cfaf';
  if(y>131&&y<143)return g?'70654b':'b99c80';
  if(y>246&&y<251)return g?'aba884':'ddc6a5';
  if(dark)return g?'686f49':'b2a280';
  return g?'93936a':'d2b591';
}
// Fold only equivalent picks together. Each visible layer is registered
// independently. Reduce its repeated samples to a yarn colour chart.
function measurePhase(pixels,i,l){
  const {pitch,offset,x,count}=strips[i];
  const n=20,p=pitch[l],hw=halfWidths[l];
  let best=-Infinity,fit=0;
  const rows=picks[l].map((line,j)=>{
    const d=offset[l]+hw*(2*(j+.5)/picks[l].length-1);
    const values=[];
    for(let h=0;h<p*count;h++){
      const y=Math.round(axis(i,x+h)+d);
      const k=(781*y+x+h)*3+(l===2?0:1);
      values.push((pixels[k-2343]+pixels[k]*2+pixels[k+2343])/4);
    }
    const mean=values.reduce((a,b)=>a+b)/values.length;
    return values.map(v=>v-mean);
  });
  for(let q=0;q<200;q++){
    let score=0;
    for(let j=0;j<rows.length;j++){
      const row=rows[j];
      for(let h=0;h<row.length;h++){
        const k=floor((h/p+q/200)*n)%n;
        score+=row[h]*(picks[l][j][k]==='1'?1:-1);
      }
    }
    if(score>best){best=score;fit=q/200;}
  }
  return fit;
}
function border(pixels){
  const phases=strips.map((_,i)=>picks.map((_,l)=>measurePhase(pixels,i,l)));
  const colours=['53582f','46522e','383223','5e2821','8c312b','b83731','d64637','622d47','833d58','9c5a69','bb8481','d9b7a9','f3deca','774929','ba8630','eeb62c','ffda42'];
  const palette=colours.map(rgb);
  const gain=[1,1.02,1.05,1.12,1.13];
  return (x,y)=>{
    const i=floor(y/160),d=y-160*i-80;
    if(i>=5||abs(d)>[56,56,54,53,52][i])return '50582d';
    const l=layerAt(i,d),{pitch,count,x:start}=strips[i];
    const u=x/80;
    const j=pickAt(i,l,d);
    if(j>=0){
      const k=floor((u+phases[i][l])*20)%20;
      const float=picks[l][j][k]==='1';
      if(l===2){
        const seam=abs(d)<.49||abs(abs(d)-4.5)<.42;
        return float?(seam?'742627':i>2?'ae2526':'c73031'):'392324';
      }
      const gold=(l===0||l===4)===(i%2===0);
      if(gold)return float?(i>2?'e3ae25':'f7c828'):'493035';
      return float?(i>2?'dfd1bc':'e9ddcf'):'62394c';
    }
    // Rectification and registration at subpixel coordinates.
    const mean=[0,0,0];
    for(let k=0;k<count;k++){
      const xx=start+(k+u)*pitch[l],yy=axis(i,xx)+d;
      const ix=floor(xx),iy=floor(yy),s=xx-ix,t=yy-iy;
      const q=(iy*781+ix)*3;
      for(let c=0;c<3;c++){
        const a=pixels[q+c]*(1-s)+pixels[q+3+c]*s;
        const b=pixels[q+c+2343]*(1-s)+pixels[q+2346+c]*s;
        mean[c]+=(a*(1-t)+b*t)*gain[i]/count;
      }
    }
    const [r,g,b]=mean;
    // Separate red and ground floats from the pale and yellow registers.
    const depth=abs(d);
    const scale=abs(strips[i].offset[d>0?4:0])/37;
    const sy=depth/scale;
    if(depth<12.3)return '4b5029';
    if(sy>51.2)return sy<52.6?'d19d31':'50582d';
    if(abs(sy-28.4)<.86||abs(sy-45.3)<.8)return floor(u*20)%2?'b78078':'d6a097';
    let closest=Infinity,id=0;
    for(let k=0;k<palette.length;k++){
      const [a,h,c]=palette[k];
      const distance=(a-r)**2+(h-g)**2+(c-b)**2;
      if(distance<closest){closest=distance;id=k;}
    }
    return colours[id];
  };
}
// Positions are measured in the LIMIS front view. Each drop narrows and
// twists independently. Classify thread colour on the rectified 31-column
// face, retaining changes of phase rather than tiling a generic diamond.
const left=[[820,377,44],[926,314,49],[972,312,50],[1070,310,49],[1190,309,47],[1360,308,44],[1480,308,41],[1570,309,34],[1670,312,25],[1750,312,18],[1786,312,17],[1810,311,14],[1824,310,10]];
const right=[[820,377,44],[922,429,51],[980,430,52],[1090,431,52],[1200,431,51],[1350,431,50],[1440,433,49],[1540,432,48],[1640,433,48],[1704,436,46],[1728,435,39],[1749,435,31]];
export function span(y,l){
  const stops=l?left:right;
  let i=1;
  while(i<stops.length-1&&y>stops[i][0])i++;
  const a=stops[i-1],b=stops[i],s=max(0,min(1,(y-a[0])/(b[0]-a[0])));
  return [1,2].map(k=>a[k]+(b[k]-a[k])*s);
}
const pixels=await sharp(fileURLToPath(new URL('../public/assets/research/limis/limis-211140388.jpg',import.meta.url))).removeAlpha().raw().toBuffer();
async function threads(l){
  const length=l?1004:929;
  const rows=Array.from({length:Math.ceil(length/1.125)},(_,n)=>{
    let y=820+n*1.125+.5625;
    if(y<950)y+=150;
    const [cx,w]=span(y,l);
    return Array.from({length:31},(_,j)=>{
      const x=cx+(j-15)*w*.634/31;
      const offset=3*(781*Math.round(y)+Math.round(x));
      const sum=k=>.5*pixels[offset+k]+.125*(pixels[offset+k+3]+pixels[offset+k-3]+pixels[offset+k-2343]+pixels[offset+k+2343]);
      return min(4,max(0,Math.round((sum(1)/sum(0)-.32)*7.35)));
    });
  });
  return cloth(96,length*2,(x,y)=>{
    const edge=min(x,48-x);
    const tail=y-length+(l?35:46);
    if(tail>=0&&(!l||edge>=10)){
      const upper=tail<(l?14:22);
      const pick=floor(tail/(upper?7:3));
      const thread=floor(x/(l?4:2));
      if(edge<6&&upper)return pick%2?'254638':'a82836';
      if(l)return (thread+pick)%3?'df4727':'ffdaa1';
      return (thread+pick)%2?'fbe4b7':pick%3?'af321e':'d84a29';
    }
    if(edge<1)return '15362d';
    if(edge<3.2)return floor(y/2)%3?'255349':'d79b63';
    if(edge<6.3)return ['e03448','306454','efdaaa'][floor(y/2)%3];
    if(edge<8.8)return floor(y/1.7)%3?'1f5a44':'b13136';
    const j=min(30,max(0,floor((x-8.8)/30.4*31)));
    const n=floor((y+(j%2)*.1)/1.125);
    const pick=rows[min(n,rows.length-1)][j];
    return (j+n)%3?['ee3322','f46445','f99670','f9c198','ffe8be'][pick]:['c62a1a','de4a37','e88368','efaf8c','f8d8b6'][pick];
  });
}
export async function charts(){
  return {check:await cloth(456,600,plaid),border:await cloth(160,1600,border(pixels)),
    tape:await threads(false),long:await threads(true)};
}
