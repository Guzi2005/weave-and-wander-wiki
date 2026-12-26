import {references} from '../public/library/sett-comparison.js';
import {CLANS,fromClan} from '../public/experience/plaid/catalogue.js';
import {threadSequence,warpFaceUp,pickPeriod,WEAVE_PERIOD} from '../public/experience/plaid/weave.js';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {mkdir} from 'node:fs/promises';

const dir=new URL('../public/assets/patterns/tartan/',import.meta.url);
await mkdir(dir,{recursive:true});
const ids=new Set(process.argv.slice(2));
const rgb=hex=>Buffer.from(hex.slice(1),'hex');
for(const entry of CLANS){
  if(!entry.sett||entry.restricted||(ids.size&&!ids.has(entry.id)))continue;
  const {warp,weft,linked,mirror,weave}=fromClan(entry.sampleId||entry.id);
  const ends=threadSequence(warp,mirror,WEAVE_PERIOD[weave]).map(rgb);
  const picks=threadSequence(linked?warp:weft,mirror,pickPeriod(weave)).map(rgb);
  // Show several repeats of small setts. Sample yarns before downsampling
  // so a short float keeps its diagonal instead of becoming a blurred blob.
  const period=Math.max(ends.length,picks.length);
  const ref=references[entry.id];
  const plate=ref?.phase!==undefined?ref:null;
  const threads=plate?plate.x.at(-1)[0]-plate.x[0][0]:period*Math.ceil(96/period);
  const pitch=plate||threads<=150?Math.floor(1200/threads):1;
  const x0=plate?.x[0][0]??0,y0=plate?.y[0][0]??0;
  if(plate&&plate.y.at(-1)[0]-y0!==threads)throw Error(entry.id);
  const n=threads*pitch,pixels=Buffer.alloc(n*n*3);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=Math.floor(x/pitch),j=Math.floor(y/pitch);
    // Match the first visible diagonal in the reference, without shifting colour bands.
    const up=warpFaceUp(weave,i+(plate?.phase??entry.coverPhase??0),j);
    const color=up?ends[(i+x0+ends.length)%ends.length]:picks[(j+y0+picks.length)%picks.length];
    const u=2*(((up?x:y)%pitch+.5)/pitch)-1;
    const grain=Math.sin(x*13+y*7+i+j)*.025;
    const light=pitch===1?1:1.05-.18*u*u+grain;
    for(let k=0;k<3;k++)pixels[(y*n+x)*3+k]=Math.min(255,Math.round(color[k]*light));
  }
  await sharp(pixels,{raw:{width:n,height:n,channels:3}}).resize(600,600).webp({quality:pitch===1?92:96})
    .toFile(fileURLToPath(new URL(entry.id+'.webp',dir)));
}
