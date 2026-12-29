// Generate the material maps used by the garment viewer, flat cut and GLB.
// Source plates: 國立臺灣史前文化博物館 20051700036 (CC BY-NC).
// Coordinates below are measured on a 350 x 227 contact proof of each detail.
// Each repeat covers just the weave, excluding beads, the garment edge and ties.
import sharp from 'sharp';
import {mkdir} from 'node:fs/promises';
const root='public/assets/research/nmp-oceania/',out=root+'weaves/';
await mkdir(out,{recursive:true});
const {abs,min,max,cos,sin,floor,PI}=Math,tau=2*PI;
const frac=n=>n-floor(n),mirror=n=>abs(1-2*frac(.5*n));
const clamp=x=>max(0,min(255,x));
const plates={};
for(const n of [23,24,25,28,30,32,34,36,46,48,50,52]){
  plates[n]=await sharp(root+'20051700036-'+n+'.jpg').removeAlpha().raw().toBuffer({resolveWithObject:true});
}
function sample(id,x,y){
 const {data,info:{width,height}}=plates[id];
 const i=3*(width*floor(y*height/227)+floor(x*width/350));
 return [data[i],data[i+1],data[i+2]];
}
// left, top, pitch, height, horizontal repeats on one half-body
const motif={
 28:[66,39,63,144,17],30:[74,25,127,200,8.3],32:[87,25,218,188,6.8],
 34:[80,17,142,183,8.5],36:[86,18,200,178,8],
 46:[57,34,133,155,7.6],48:[60,24,118,162,7.1],
 50:[113,20,164,180,5.6],52:[124,31,112,169,8.2]
};
// Non-overlapping, ordered by distance from the shoulder fold on plates 3 and 4.
// The thin pair of repeated stripes is interspersed with four larger registers.
const front=[[109,12,0],[137,16,28],[176,26,30],[210,10,28],[237,11,0],
 [273,22,32],[306,12,0],[335,9,28],[367,20,34],[397,9,28],[425,12,0],[458,19,36],[488,12,0]];
const back=[[101,10,46],[128,10,1],[162,21,46],[195,10,1],[223,9,46],
 [254,18,48],[286,9,46],[315,10,1],[348,18,50],[380,10,1],[410,9,46],[442,18,52],[474,11,46]];
const plain=[181,25,43],black=[28,15,24],white=[242,220,208],gold=[245,172,29];
function trim(id,u,v){
 if(id===0){
   const d=abs(v-.5);
   return d>.43?black:d>.29?gold:d>.11?plain:d<.06&&frac(u*42)<.5?black:white;
 }
 if(id===1){
   const d=abs(v-.5),x=frac(u*7);
   if(d>.39)return black;
   if(d>.31)return gold;
   return x<.45?(d<.06&&frac(u*55)<.5?black:[225,85,149]):
    frac(u*59)<.35?(x>.72&&x<.8?plain:white):black;
 }
 const [x,y,w,h,count]=motif[id];
 return sample(id,x+frac(u*count)*w,y+v*h);
}
function diamond(x,y,reverse){
 // The long axis runs down the bodice and along the sleeve. Thin nested
 // diamonds are picked on an alternating red/white ground.
 const c=sample(23,105+mirror(x)*120,99+mirror(y)*63);
 if(!reverse)return c;
 return [233,207-.36*c[1],195-.32*c[2]];
}
function longBody(u,v,reverse,rear){
 const y=v*502;
 const start=rear?83:92;
 if(y<start)return diamond(y/23,u*15,reverse);
 for(const [center,height,id] of rear?back:front){
   const t=(y-center)/height+.5;if(t<0||t>=1)continue;
   if(!reverse)return trim(id,u,t);
   const n=floor(u*44),needle=mirror(u*30);
   if(abs(needle-t)<.029)return white;
   if(!id)return [187,144,135];
   // The underside has longer colour floats caught with zigzag thread.
   const col=trim(id,(n+.5)/44,.15+floor(t*4)*.22);
   return col.map((c,j)=>c*.82+[186,123,109][j]*.18);
 }
 if(reverse){
   if(y>488)return [232,209,193];
   return frac(u*136)<.23?[169,123,126]:[226,204,188];
 }
 return plain;
}
function longArm(u,v,reverse){
 const y=v*244;
 if(y<7)return plain;
 if(y<65)return sample(24,45+frac(u*3)*260,10+(y-7)*205/58);
 if(y<72)return plain;
 if(y<166)return diamond((y-72)/23,u*11,reverse);
 if(y<176)return plain;
 if(y<186)return y<181?black:y<183?white:plain;
 if(y<223){
   if(reverse)return [126,39,58];
   return sample(25,4+(y-186)*337/37,63+frac(u*4.3)*94);
 }
 return y<226?[188,54,82]:y>242?plain:black;
}
// Seediq plate 3: two broad red fields with paired dark tracers. Fine
// white weft dashes survive between the two dark floats (plates 9, 11).
const blue=[25,47,73],pale=[228,224,215],red=[181,49,44],ink=[21,17,32];
function checks(x,y,reverse){
 const a=frac(x/7.34),b=frac(y/3.75);
 if(reverse)return a<.48?[71,95,117]:a<.57?[163,165,156]:pale;
 if(b<.26)return ink;
 return a<.34?pale:a<.39||abs(a-.72)<.036?[149,163,173]:blue;
}
function shortBody(u,v,reverse,rear){
 const y=v*255+(rear?4:0),x=u*180;
 if(reverse)return checks(x,y,true);
 const k=frac((y+2)/132)*132;
 if(k<24||k>126||k>26&&k<36||k>40&&k<68||k>72&&k<79||k>115&&k<122)return checks(x,y);
 if(k<79||k>115)return red;
 const d=abs(k-97);
 if(abs(d-10)<.43)return [81,22,26];
 if(abs(d-4)<2.15)return abs(d-4)<.47&&frac(x/2.38)<.42?pale:ink;
 return red;
}
function shortArm(u,v,reverse){
 const y=v*264,x=u*127;
 if(reverse)return checks(x,y,true);
 const d=abs(y-132);
 if(d>125)return red;
 if(d>118||d<48&&(d>40||d<35&&d>9||d<4))return checks(x,y);
 return abs(d-84)<1.7||abs(d-96)<1.7?ink:red;
}
let seed=2337;
function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
for(const short of [true,false])for(const piece of ['front','back','sleeve'])for(const reverse of [false,true]){
 if(short&&reverse&&piece==='back')continue;
 const arm=piece==='sleeve',w=short?768:arm?704:896,h=short?1152:arm?1408:2816;
 const weave=short?arm?shortArm:shortBody:arm?longArm:longBody;
 const buf=Buffer.alloc(w*h*3);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const u=i/w,v=j/h;
  const s=u+.00055*sin(v*162+sin(u*17))+.00031*sin(v*698);
  const t=v+(.00047*sin(u*17+v*31)+.00024*sin(u*61+v*36))*(arm?1.4:1);
  const base=weave(s,t,reverse,piece==='back');
  const x=tau*(i/4+.035*sin(j*.47)),y=tau*(j/4+.041*cos(i*.38));
  const cross=cos(x*.5)*cos(y*.5),light=(cross>0?cos(x):cos(y));
  const k=.98+light*.152+cross*.21+.023*sin(i*.16)+.36*(random()-.5);
  const fleck=random()<.021?56:0;
  for(let c=0;c<3;c++)buf[3*(j*w+i)+c]=clamp(base[c]*k+fleck);
 }
 const name=(short?'seediq':'atayal')+'-'+piece+(reverse?'-inside':'');
 await sharp(buf,{raw:{width:w,height:h,channels:3}}).webp({quality:91,effort:4,smartSubsample:true}).toFile(out+name+'.webp');
 console.log(name);
}
