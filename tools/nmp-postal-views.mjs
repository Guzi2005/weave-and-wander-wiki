// A presentation wrapper: retain the unmodified scan, expose only the paper through a scanline clip.
import sharp from 'sharp';
import {readFile, writeFile} from 'node:fs/promises';
const root='public/assets/research/nmp-oceania/';
for(const [id,x,y,w,h] of [
 ['20112300231',68,85,868,473],['20112300244',232,223,410,555],['20112300246',233,222,407,535],
 ['20112300394',171,25,690,439],['20112300402',118,29,762,460],['20112300403',64,24,887,444],
 ['20132000022',224,186,399,638],['20132000065',230,202,402,626],['20132000231',156,20,720,447],
 ['20112300249',207,220,445,560],['20112300384',130,36,750,445],['20121700314',90,30,860,452],
 ['20132000018',200,72,440,790],['20132000019',225,160,405,650],['20132000095',155,45,700,474],['20132000146',155,93,525,842]
]){
 const scan=await readFile(root+id+'-1.jpg');
 const {width,height}=await sharp(scan).metadata();
 const light=await sharp(scan).extract({left:x,top:y,width:w,height:h}).greyscale().raw().toBuffer();
 // Trace exterior only, so dark lettering is never pierced.
 const outside=new Uint8Array(w*h), q=[];
 function visit(i){if(!outside[i]&&light[i]<95){outside[i]=1;q.push(i)}}
 for(let i=0;i<w;i++){visit(i);visit(w*h-i-1)}
 for(let i=0;i<h;i++){visit(i*w);visit(i*w+w-1)}
 while(q.length){
   const i=q.pop();
   if(i>=w)visit(i-w);if(i<w*(h-1))visit(i+w);
   if(i%w)visit(i-1);if(i%w<w-1)visit(i+1);
 }
 let path='',left=w,right=0,top=h,bottom=0;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   if(outside[j*w+i])continue;
   const from=i;
   while(i<w&&!outside[j*w+i])i++;
   if(i-from<2)continue;
   left=Math.min(left,from);right=Math.max(right,i);top=Math.min(top,j);bottom=j;
   path+='M'+(x+from)+' '+(y+j)+'h'+(i-from)+'v1h-'+(i-from)+'Z';
 }
 console.log(id,left,w-right,top,h-bottom);
 await writeFile(root+id+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+[x+left,y+top,right-left,bottom-top+1].join(' ')+'"><title>國立臺灣史前文化博物館 '+id+' · CC BY-NC</title><clipPath id="paper"><path d="'+path+'"/></clipPath><image clip-path="url(#paper)" width="'+width+'" height="'+height+'" href="data:image/jpeg;base64,'+scan.toString('base64')+'"/></svg>');
}
