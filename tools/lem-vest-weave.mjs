// Independent reconstruction, in centimetres, based on LIMIS 1266187360.
// The two photographs are comparison references only. No sampled pixels.
// Pattern repeat estimated on the relatively flat centre back. Thread counts
// are illustrative. No textile draft or fibre assignment survives in the entry.
import sharp from 'sharp';
const {PI,sin,cos,floor,abs,sqrt,min,max}=Math;
const f=x=>x-floor(x),wave=x=>sin(2*PI*x);
export const repeat=[3.48,2.58];
const palette={
 navy:[20,29,55],dark:[12,17,34],warp:[35,54,84],slate:[50,80,118],azure:[65,113,164],
 sky:[81,134,183],ochre:[170,130,65],gold:[228,191,114],flax:[250,218,137],
 grey:[182,165,155],pearl:[207,192,182]
};
export async function vestWeave(lining=false){
 const w=lining?384:1024,h=lining?384:768;
 const pixels=Buffer.alloc(w*h*3),z=new Float32Array(w*h),n=Buffer.alloc(w*h*3);
 let seed=72412;
 const rnd=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=x+w*y,u=x/w,v=y/h;
   const a=2*u+.0021*wave(7*v)+.0009*wave(28*v+5*u);
   const b=2*v+.005*wave(4*u+v)+.002*wave(23*u+3*v)+.001*wave(54*u-6*v);
   const warp=a*36,weft=b*38;
   const dx=2*f(warp)-1,dy=2*f(weft)-1;
   const top=(floor(warp)+floor(weft))&1;
   let horizontal=top,tint=lining?(top?'pearl':'grey'):(top?'navy':'dark'),high=.38;
   if(!lining){
     const r=f(b)-.5,dist=abs(r),bx=f(a+.25);
     if(dist<.251){
       // Four rows of alternating long blue floats, with narrow
       // columns of small dashes in the space between flowers.
       const d=bx*10,c=floor(d),row=floor(r*8+2);
       if(c<5&&(c+row)%2===1&&dist<.241&&f(d)>.035&&f(d)<.965){
         horizontal=1;tint=row===1||row===2?'azure':'sky';high=.84;
       }else if(c>=5){
         tint=f(a*26)<.46&&f(b*29)<.68?'slate':top?'warp':'navy';
         high=.46;
       }else tint=top?'navy':'warp';
       if(dist<.021){horizontal=1;tint=f(26*a)<.23&&dist<.009?'ochre':'dark';high=.54}
     }else if(dist>.365){
       // Two staggered yellow picks. Intervals are stippled, not solid.
       const t=f(b+.5)-.5,g=f(3*a+.2),j=abs(t);
       tint=f(35*a)<.16&&top?'ochre':'navy';
       if(j<.11&&f(a*24)<.38&&f(b*22)<.48)tint='gold';
       if(j<.025&&f(a*26)<.27)tint='ochre';
       const lo=g<.50?.088:.011,edge=f(6*a);
       const d=abs(j-lo);
       if(d<.028&&edge>.08&&edge<.88){
         tint=d<.020?'gold':'ochre';horizontal=1;high=1;
         if(f(weft*1.1)<.18)tint='flax';
       }
     }else if(!top)tint='warp';
   }
   const strand=sqrt(max(0,1-(horizontal?dy:dx)**2));
   const gloss=.72+.32*strand+.085*wave((horizontal?warp:weft)*1.8+dx*.2+dy*.2);
   const intensity=(lining?.79+.21*gloss:gloss)*(.86+.26*rnd())*(1+.038*wave(71*u+wave(3*v)));
   for(let c=0;c<3;c++)pixels[3*i+c]=min(255,palette[tint][c]*intensity);
   z[i]=high*(.46+.5*strand)+.05*rnd();
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=x+y*w;
   const dx=2*(z[(x+w-1)%w+y*w]-z[(x+1)%w+y*w]);
   const dy=2*(z[x+(y+1)%h*w]-z[x+(y+h-1)%h*w]);
   const k=127/Math.hypot(dx,dy,1);
   n[3*i]=128+k*dx;n[3*i+1]=128+k*dy;n[3*i+2]=128+k;
 }
 return Promise.all([pixels,n].map(data=>sharp(data,{raw:{width:w,height:h,channels:3}}).jpeg({quality:96,chromaSubsampling:'4:4:4'}).toBuffer()));
}
