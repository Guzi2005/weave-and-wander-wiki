import {warpCanvas} from '../sansheng/warp.js';
import {align,cuts} from './settings.js';
import {labels} from './labels.js';

// One authored repeat in design coordinates. Numbered swatches are studies, not accession numbers.
const swatches={
  chapan:'a95541 ddc9bd',micro:'536861 e7e2d5',double:'dedbca 291612 e9c210 c61f12 fff9e9',
  green:'eae7d6 20983a 161c17 fffff7',drape:'f2e7d8 661622 ec175d',ears:'e6d7c9 72172c',
  khan:'1d1021 ffdf06 811533 edf3f0 098cc3 00934a f1396a',digits:'435669 783e35 bccdd4',
  peacock:'004049 091d2d 51a6a9 ffdcb4 ff9269',peony:'101921 de0037 ff2382 f4eee2 59dfac 92a459 f3df51',
  piano:'0e2041 f8cb22 286573 f8f4dd',flood:'3e1029 02a6c6 f9decb 009463',pear:'29383e f1e8d4',
  rain:'cb7749 322420 fdf8e3 c6bda6', diamond:'30270e 98215e 9cd8dd'
};
export const names={chapan:'喀什袷袢',diamond:'菱形错列',...Object.fromEntries(labels.filter(x=>x[3].length).map(([k,n])=>[k,n])),green:'大/双花式 · 绿'};
export const axes={
  pitch:['花距',65,160],height:['回长',60,165],spread:['主花宽',55,120],stretch:['主花长',55,115],
  offset:['副花错位',-50,50],teeth:['梳齿数',3,15],ends:['经线数',40,360],bundle:['每束根数',1,16],
  drift:['成束比例',0,100],kasuri:['纵向错位',0,14],ribs:['经线明暗',0,42],seed:['随机种子',0,9999]
};
export function recipe(key='chapan'){
  if(!Object.hasOwn(swatches,key))throw Error('未知花样');
  return {schema:'ww-atles',version:1,key,colors:swatches[key].split(' ').map(c=>'#'+c),
    pitch:100,height:100,spread:100,stretch:100,offset:0,teeth:7,ends:172,bundle:4,drift:38,kasuri:key==='chapan'?4:6,ribs:11,seed:61};
}
export function parseAtles(o){
  if(o?.schema!=='ww-atles'||o.version!==1||typeof o.key!=='string')throw Error('无法读取艾德莱斯配方');
  const p=recipe(o.key);
  if(!Array.isArray(o.colors)||o.colors.length!==p.colors.length||!o.colors.every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)))throw Error('请检查色卡');
  p.colors=o.colors.slice();
  if(o.layout){
    p.layout={};
    for(const [k,[,min,max]] of Object.entries({...align,...cuts})){
      const value=o.layout[k];
      if(!Number.isInteger(value)||value<min||value>max)throw Error('裁片参数越界');
      p.layout[k]=value;
    }
  }
  for(const [k,[,min,max]] of Object.entries(axes)){
    if(!Number.isInteger(o[k])||o[k]<min||o[k]>max)throw Error('参数越界');
    p[k]=o[k];
  }
  return p;
}
export function repeatSize(p){
  const ratio=({chapan:630/112,micro:3.9,green:1.8,double:2.65,peony:2.98,drape:2.4,ears:3.6,diamond:1.24})[p.key]||4.5;
  return [112*p.pitch/100,112*ratio*p.height/100];
}
export function canvas(w,h){
  const c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);return c;
}
export function tile(p,width=336,section='field'){
  const [w,h]=repeatSize(p),src=canvas(width,width*h/w),ctx=src.getContext('2d'),C=p.colors;
  ctx.fillStyle=C[0];ctx.fillRect(0,0,src.width,src.height);ctx.scale(src.width/112,src.height/630);
  const path=(i,d)=>{ctx.fillStyle=C[i];ctx.fill(new Path2D(d),'evenodd')};
  const rect=(i,x,y,b,l)=>{ctx.fillStyle=C[i];ctx.fillRect(x,y,b,l)};
  function comb(i,x,y,b,l,n=p.teeth,ratio=.42){
    const d=b/n;
    for(let j=0;j<n;j++)rect(i,x+(j+(1-ratio)/2)*d,y,d*ratio,l);
  }
  function mirror(fn){fn();ctx.save();ctx.scale(-1,1);fn();ctx.restore()}
  function motif(fn,side=false){
    for(const x of side?[0,112]:[56])for(const y of [-630,0,630]){
      ctx.save();ctx.translate(x,y+315+(side?p.offset*6.3:0));ctx.scale(side?1:p.spread/100,side?1:p.stretch/100);ctx.translate(0,-315);
      fn();ctx.restore();
    }
  }
  function chapan(){
    // Flower axis, top comb, split white canopy, stem and open lozenge.
    comb(1,-36,50,72,95,p.teeth,.34);
    for(let j=0;j<p.teeth;j++)rect(1,-36+(j+.5)*72/p.teeth-3.8,43+Math.abs(j-(p.teeth-1)/2)*5,7.6,29);
    mirror(()=>{
      path(1,'M0 111 Q26 111 38 128 L53 158 53 202 43 231 37 218 34 245 24 226 28 206 38 199 36 177 24 152 16 164 19 139 11 154 0 144Z');
      path(1,'M0 171 L7 158 10 176 4 191 4 247 12 212 12 187 21 169 23 199 17 208 17 257 11 261 11 283 3 294 2 340 0 342Z');
      path(1,'M0 327 L9 329 31 390 54 396 56 414 45 416 45 488 54 487 56 513 32 513 10 551 3 557 2 626 0 626 0 526 24 487 28 407 0 370Z M32 412 L42 413 42 485 32 486Z');
      path(1,'M0 437 L7 445 6 457 0 463Z M0 599 L9 606 9 625 0 625Z');
      path(1,'M24 496 L29 493 30 568 24 582Z');
    });
  }
  function micro(){
    comb(1,-24,60,48,123);
    path(1,'M-25 66 L0 30 25 66 25 84 0 51 -25 84Z');
    mirror(()=>{
      path(1,'M0 162 Q48 124 24 218 L17 227 Q35 152 13 170 L2 224 1 264 0 264 0 202 10 168Z');
      path(1,'M0 258 L12 322 32 322 32 382 14 382 2 438 1 506 Q35 626 22 483 Q39 552 26 572 Q14 577 0 525 L0 412 12 351Z M14 333 L30 333 30 373 14 373Z');
      path(1,'M0 333 L4 350 0 361Z M0 550 L4 584 0 618Z');
    });
  }
  function adjunct(){
    const isMicro=p.key==='micro';
    const y=isMicro?247:252;
    comb(1,-25,y,50,91);
    path(1,'M-25 305 L-14 295 0 319 12 291 25 303 25 343 0 378 -25 341Z');
    if(isMicro)path(0,'M-18 308 Q-17 271 0 334 Q17 271 18 308 L0 355Z');
    comb(1,-26,488,52,98,p.teeth,.30);
    path(1,'M-26 477 L0 506 26 477 26 508 0 536 -26 508Z');
  }
  const leaf=(i,x,y,b,l)=>path(i,`M${x} ${y} q${b} ${l/2} 0 ${l} q${-b} ${-l/2} 0 ${-l}Z`);
  function bloom(){
    const green=p.key==='green',drape=p.key==='drape';
    if(green)comb(2,-23,98,46,148);
    if(!green)rect(1,-6,0,12,630);
    mirror(()=>{
      path(1,'M0 100 Q43 180 36 338 Q33 475 0 534Z');
      path(2,'M0 158 L10 208 14 314 23 235 Q39 355 0 394Z');
      path(green?3:drape?1:3,'M0 210 L7 248 3 303 Q26 375 0 366Z');
    });
    comb(green?0:2,-22,380,44,74);
  }
  function chevrons(){
    let top=p.key==='flood'?220:-280;
    const row=p.key==='rain'?[2,0,3,1,3,0,3,1,3,0,1,2,1,0]:p.key==='flood'?[1,2,0,2,3,0,2,1,3]:[1,5,1,0,4,3,2,3,4,3,2,6,2,1];
    const step=630/row.length;
    for(let n=0;n<(p.key==='flood'?row.length:row.length*2);n++){
      const t=top+n*step*.999+(n>=row.length?.63:0),s=p.key==='flood'?27:step;
      const y=p.key==='flood'?105:205;
      path(row[n%row.length],`M-56 ${t+y} L0 ${t} 56 ${t+y}v${s+.3}L0 ${t+s} -56 ${t+s+y+.3}Z`);
    }
    if(p.key==='rain')comb(0,-56,50,112,400,p.teeth*2,.18);
    if(p.key==='flood'){leaf(1,0,8,62,190);leaf(0,0,36,43,128);leaf(2,0,58,22,84)}
  }
  // At the sleeve join the photograph shows two narrow alternating combs.
  // The larger one opens into an inverted bud and the smaller one hangs by a thread.
  if(section==='cuff'&&p.key==='chapan'){
    motif(()=>{
      path(1,'M-30 42 Q-15 22 -9 28 L-4 16 1 24 12 21 Q34 56 8 87 L-9 89 -23 79Z M-16 54 L-9 69 4 69 10 50 1 44 -9 45Z');
      path(1,'M-57 9 L-43 37 -24 67 -36 73 -46 48 -57 42Z M-42 64 L-29 78 -36 96 -9 115 -23 123 -55 95Z M-54 108 L-32 127 -49 147 -55 131Z');
    });
  }else if(section==='sleeve'&&p.key==='chapan'){
    motif(()=>{
      comb(1,-27,40,54,75,p.teeth+3,.44);
      path(1,'M-27 94 Q0 123 27 92 L26 130 6 154 2 151 2 192 -2 192 -2 152 -6 154 -27 131Z');
    });
    motif(()=>{
      rect(1,-2,-30,4,92);
      path(1,'M-15 44 Q0 26 15 44 L15 80 0 62 -15 80Z');
      comb(1,-16,63,32,66,Math.max(2,p.teeth-1),.42);
    },true);
  }else switch(p.key){
    case 'chapan':case 'micro':motif(p.key==='micro'?micro:chapan);motif(adjunct,true);break;
    case 'green':case 'double':case 'drape':
      motif(bloom);motif(()=>{for(const y of [12,431]){leaf(1,0,y,40,178);leaf(p.key==='double'?4:2,0,y+37,24,104)}},true);break;
    case 'peony':
      motif(()=>{rect(5,-2,201,4,398);for(const [i,b,l] of [[3,91,255],[1,89,235],[2,60,221],[1,46,200],[2,28,185]])leaf(i,0,26,b,l);
        leaf(6,0,177,10,57);mirror(()=>path(4,'M0 401 Q23 261 16 365Z M0 490 Q38 355 38 477Z M29 368 Q13 495 31 548 L22 475Z'))});break;
    case 'khan':case 'flood':case 'rain':motif(chevrons);break;
    case 'piano':
      motif(()=>{for(let j=0;j<p.teeth;j++){const b=112/p.teeth,x=j*b,y=110+j*216/p.teeth;
        rect(2,x-56,y-87,b,146);rect(1,x-56,y,b,137);rect(1,x-56+b*.45,y+120,b*.14,120);rect(3,x-56+b*.3,y+210,b*.47,48)}});break;
    case 'digits':
      motif(()=>{for(let j=-3;j<=3;j++){const y=195-Math.abs(j)*55;leaf(1,j*14,y,24,366-y);leaf(2,j*14,y+36,13,303-y);rect(1,j*14-1,333,2,164)}
        comb(1,-55,470,110,73,p.teeth*3);path(2,'M-56 501 L0 567 56 501 56 537 0 604 -56 537Z')});break;
    case 'peacock':case 'diamond':
      motif(()=>{for(let j=0;j<4;j++){const y=135+j*37,b=46-j*11;
        path((j+1)%p.colors.length,`M0 ${y} L${b} 315 0 ${630-y} ${-b} 315Z`)}
        if(p.key==='peacock')leaf(4,0,401,32,180)});
      motif(()=>{for(const y of [0,460]){leaf(1,0,y,31,170);leaf(2,0,y+21,15,119)}},true);break;
    case 'pear':case 'ears':
      motif(()=>{mirror(()=>{leaf(1,15,20,29,297);leaf(0,15,74,12,105);rect(1,14,274,2,130)});
        path(1,'M-33 348 L0 381 33 348 33 389 0 427 -33 389Z');comb(1,-34,493,68,69,p.teeth,.84)});
      if(p.key==='ears')motif(()=>{leaf(1,0,254,43,236);leaf(0,0,292,29,159)},true);break;
    default:throw Error('未知花样');
  }
  const target=canvas(src.width,src.height);warpCanvas(target,src,p);return target;
}
