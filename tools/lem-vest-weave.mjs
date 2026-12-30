// Cloth repeats reconstructed from visible features, never photographic maps.
// The museum does not publish a draft. Yarn counts and colour are approximate.
import sharp from 'sharp';
import {writeFile} from 'node:fs/promises';
import {vestPlates,clothBase} from '../public/library/lem-vest-cloth.js';
const {PI,sin,floor,abs,sqrt,min,max}=Math;
const f=x=>x-floor(x),wave=x=>sin(2*PI*x);
const centre=x=>f(x+.5)-.5;
// Motifs repeat after one horizontal step or TWO vertical steps.
export const repeat=[3.48,2.58];
const navy=[11,18,39],indigo=[39,56,91],slate=[64,97,138],blue=[75,125,182],
      bronze=[149,102,58],straw=[229,192,115],gold=[247,213,132],honey=[193,156,95];
export function museumPick(a,b,top){
 // The yellow crest sits above the next flower, the trough below the last.
 const t=centre(b),s=centre(a+floor(b+.5)*.5),x=abs(s);
 const base=top?navy:indigo;
 if(abs(t)<.14){
   // Read from centre to selvedge: two upper floats, one connecting
   // pick, one middle float, then the reflection across the band.
   const d=x>.25?.5-x:x,y=x>.25?-t:t;
   const dist=d<.156?abs(d-.08):d<.197?abs(d-.176):.25-d;
   const rise=d<.156?.091:d<.197?.047:0;
   const width=d<.156?.065:d<.197?.029:.064;
   const dy=abs(y+rise);
   if(dy<.033&&dist<width*(1-.29*(dy/.033)**3))
     return [dy>.025?honey:top?gold:straw,1,.83];
   // Pinpoints appear opposite the long floats in three unequal rows.
   const k=floor((t+.14)/.094),dot=abs(centre(24*a+.11*(k%2)));
   if(y>-.012&&abs(t)<.128&&dot<.28&&abs(centre(t/.094))<.355&&f(48*b)<.67)
     return [dot<.16?straw:honey,1,.62];
   return [base,top,.37];
 }
 const r=f(b)-.5,j=abs(r);
 if(j>.263)return [base,top,.36];
 const q=abs(centre(a+floor(b)*.5));
 const lane=f(24*a);
 if(j<.028){
   const thread=q<.256?abs(q-.089)<.053:lane<.26;
   return [thread&&j<.021&&f(52*b)<.54?bronze:navy,1,.45];
 }
 const outer=j>.143;
 const boundary=outer?abs(j-.204):abs(j-.084);
 // 2 / 3 / 3 / 2 floats. The two centre picks are noticeably narrower.
 const offset=outer?abs(q-.087):q<.083?q:abs(q-.197);
 const width=!outer&&q<.083?.034:.055;
 if(q<.255&&boundary<.052&&offset<width*(1-.15*(boundary/.052)**3))
   return [blue,1,.86];
 if(q>.254&&boundary<.052){
   const pin=abs(lane-.48);
   if(pin<.28&&f(b*40)<.76)return [pin<.135?blue:slate,1,.62];
   return [pin>.4?navy:indigo,top,.43];
 }
 return [base,top,.37];
}

// LNKC Suvalkija IV has individual green dashes on brown. VI has
// alternating warm and cool double rows separated by wide dark gaps.
function stripe(id,u,v,top){
 const twin=id==='vi';
 const y=v*(twin?4:5),gap=abs(centre(y));
 const warm=twin&&floor(y+.5)%2;
 const line=twin?abs(gap-.16):gap;
 const dot=abs(centre(u*(twin?11:10)+.035*wave(v*7)));
 if(line<(twin?.067:.12)&&dot<.316){
   const core=line<(twin?.044:.083)&&dot<.21;
   return [warm?(core?[248,214,135]:[199,161,87]):twin?(core?[223,222,163]:[157,175,119]):
     (core?[211,222,122]:[148,164,67]),1,.83];
 }
 if(twin)return [gap<.13?(warm?[101,58,34]:[64,82,65]):top?[28,28,44]:[44,43,51],top,.42];
 return [gap<.18?[59,62,27]:gap<.28?[37,23,28]:top?[78,51,48]:[55,38,40],top,.43];
}

// Kapsai, X. Widely spaced light drops, with smaller oblique flecks.
function rose(u,v,top){
 const row=floor(v*2),x=centre(u*2+.5*row),y=f(v*2)-.5;
 const lobe=(dx,dy,rx,ry)=>((abs(x)-dx)/rx)**2+((y-dy)/ry)**2<1;
 const petal=lobe(.034,-.012,.034,.033)||lobe(0,-.036,.027,.027)||lobe(0,.021,.033,.035);
 const fleck=(centre(x+.5)-y*1.3)**2/.001+y*y/.0005<1;
 if(petal||fleck)return [lobe(0,-.006,.023,.017)?[163,102,102]:[231,196,174],1,.72];
 return [top?[152,87,97]:[101,53,68],top,.41];
}

// Zanavykai, I. Mirrored acanthus scrolls joining alternating rosettes.
// Coordinates describe one half of a sprig, not a tracing of the photo.
async function damask(w,h){
 const half=`<path d="M0 5 Q22 25 4 47 Q2 49 0 59 M6 53 Q11 22 32 23 Q21 29 28 34 Q26 43 12 49 Q19 47 24 40 Q34 41 35 31 Q50 44 34 55 Q43 49 48 57 Q31 56 32 73 Q28 86 0 93 L0 78 Q26 77 29 58 Q29 49 15 58 Q9 65 17 67 Q23 66 20 61 Q28 62 24 70 Q17 79 8 70 Z" fill="#ddd" stroke="#665" stroke-width="1.4"/>
 <path d="M0 16 Q10 29 0 43 M1 68 Q14 76 0 84 M10 48 Q14 36 22 32 M31 50 Q40 44 36 38 M29 73 Q17 83 6 83" fill="none" stroke="#947" stroke-width="3"/>
 <path d="M0 56 L6 65 L0 74Z M14 24 Q14 15 22 18 Q21 24 14 24" fill="#fef"/> `;
 const frame=`<path d="M0 0 C30 0 23 -42 60 -53 Q32 -38 38 -21 Q46 -33 55 -35 Q45 -25 47 -14 Q37 1 9 3 C44 18 66 41 54 74 Q45 86 40 73 Q40 65 49 65 Q38 32 0 11 Z" fill="#dcd" stroke="#654" stroke-width="1"/>
 <path d="M0 0 Q16 0 30 -18 Q27 -6 23 -6 Q51 -13 59 -30 Q52 -7 19 0 M5 6 Q47 24 50 53 Q36 23 9 18" fill="#886"/>
 <path d="M4 -7 Q2 -20 12 -17 Q20 -12 4 -7 M19 0 Q39 -2 50 6 Q36 4 36 11" fill="#fff"/>`;
 const cell=half=>half+'<g transform="scale(-1 1)">'+half+'</g>';
 const units=[];
 for(let i=-1;i<3;i++)for(let j=-1;j<2;j++){
   const x=i*120,y=j*220+(i%2)*110;
   units.push(`<g transform="translate(${x} ${y})"><g transform="translate(0 112)">${cell(frame)}</g>${cell(half)}<g transform="translate(0 129) scale(.65 .76)">${cell(half)}</g></g>`);
 }
 const drawing=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 240 220" preserveAspectRatio="none"><rect width="240" height="220"/>${units.join('')}</svg>`;
 return sharp(Buffer.from(drawing)).greyscale().raw().toBuffer();
}

async function maps(id,w,h){
 const lining=id==='lining',motif=id==='i'?await damask(w,h):null;
 const pixels=Buffer.alloc(w*h*3),z=new Float32Array(w*h),n=Buffer.alloc(w*h*3);
 let seed=72412;
 const rnd=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=x+w*y,u=x/w,v=y/h;
   const loom=id==='lem';
   const a=2*u+.0021*wave(7*v)+.0009*wave(28*v+5*u)+(loom?.005*wave(9*v-2*u)+.002*wave(42*v):0);
   const b=2*v+.005*wave(4*u+v)+.002*wave(23*u+3*v)+.001*wave(54*u-6*v)+(loom?.008*wave(5*u+4*v)+.003*wave(32*u-5*v):0);
   const warp=a*(lining?36:loom?32:Math.round(w/24)),weft=b*(lining?38:loom?36:h/16);
   const dx=2*f(warp)-1,dy=2*f(weft)-1;
   const top=(floor(warp)+floor(weft))&1;
   let pick;
   if(lining)pick=[top?[207,192,182]:[182,165,155],top,.38];
   else if(id==='lem')pick=museumPick(a,b,top);
   else if(motif){
     const m=motif[i];
     pick=m<55?[top?[31,29,49]:[47,43,62],top,.33]:
       [m<155?[132,92,64]:top?[241,218,190]:[214,172,133],1,.72];
   }else pick=id==='x'?rose(a/2,b/2,top):stripe(id,a/2,b/2,top);
   const [rgb,horizontal,high]=pick;
   const strand=sqrt(max(0,1-(horizontal?dy:dx)**2));
   const gloss=.72+.32*strand+.085*wave((horizontal?warp:weft)*1.8+dx*.2+dy*.2);
   const rib=loom?1+.19*wave(horizontal?weft:warp)+.07*wave(71*u-48*v):1;
   const intensity=rib*(lining?.79+.21*gloss:gloss)*(.86+.26*rnd())*(1+.038*wave(71*u+wave(3*v)));
   for(let c=0;c<3;c++)pixels[3*i+c]=min(255,rgb[c]*intensity);
   z[i]=high*(.46+.5*strand)+.05*rnd();
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=x+y*w;
   const dx=2*(z[(x+w-1)%w+y*w]-z[(x+1)%w+y*w]);
   const dy=2*(z[x+(y+1)%h*w]-z[x+(y+h-1)%h*w]);
   const k=127/Math.hypot(dx,dy,1);
   n[3*i]=128+k*dx;n[3*i+1]=128+k*dy;n[3*i+2]=128+k;
 }
 return [pixels,n].map(data=>sharp(data,{raw:{width:w,height:h,channels:3}}));
}
export async function vestWeave(lining=false){
 const images=await maps(lining?'lining':'lem',lining?384:1152,lining?384:864);
 return Promise.all(images.map(img=>img.jpeg({quality:96,chromaSubsampling:'4:4:4'}).toBuffer()));
}

export async function buildClothStudies(){
 for(const {id,size} of vestPlates){
   const [color,normal]=await maps(id,...size);
   const path='public'+clothBase+id;
   await color.clone().resize(320).webp({quality:93}).toFile(path+'-sample.webp');
   if(id==='lem')continue;
   for(const [img,suffix] of [[color,''],[normal,'-normal']])
     await writeFile(path+suffix+'.jpg',await img.jpeg({quality:93,chromaSubsampling:'4:4:4'}).toBuffer());
 }
}
