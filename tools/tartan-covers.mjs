import {CLANS,fromClan} from '../public/experience/plaid/catalogue.js';
import {threadSequence,warpFaceUp,WEAVE_PERIOD} from '../public/experience/plaid/weave.js';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {mkdir} from 'node:fs/promises';

const dir=new URL('../public/assets/patterns/tartan/',import.meta.url);
await mkdir(dir,{recursive:true});
for(const entry of CLANS){
  if(!entry.sett||entry.restricted)continue;
  const {warp,mirror,weave}=fromClan(entry.id);
  const colors=threadSequence(warp,mirror,WEAVE_PERIOD[weave]).map(hex=>Buffer.from(hex.slice(1),'hex'));
  const n=colors.length,pixels=Buffer.alloc(n*n*3);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    colors[warpFaceUp(weave,x,y)?x:y].copy(pixels,(y*n+x)*3);
  }
  await sharp(pixels,{raw:{width:n,height:n,channels:3}}).resize(600,600).webp({quality:92})
    .toFile(fileURLToPath(new URL(entry.id+'.webp',dir)));
}
