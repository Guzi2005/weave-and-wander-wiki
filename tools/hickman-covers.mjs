import sharp from 'sharp';
import {fileURLToPath} from 'node:url';
import {plaids,fromPlaid} from '../public/experience/plaid/hickman.js';
import {threadSequence,warpFaceUp,WEAVE_PERIOD,pickPeriod} from '../public/experience/plaid/weave.js';

for(const row of plaids){
  const {warp,weft,weave}=fromPlaid(row.preset);
  const colors=(bands,period)=>threadSequence(bands,false,period).map(c=>Buffer.from(c.slice(1),'hex'));
  const x=colors(warp,WEAVE_PERIOD[weave]),y=colors(weft,pickPeriod(weave));
  const width=Math.max(x.length,y.length,72),rgb=Buffer.alloc(width*width*3);
  for(let j=0;j<width;j++)for(let i=0;i<width;i++){
    (warpFaceUp(weave,i,j)?x[i%x.length]:y[j%y.length]).copy(rgb,(j*width+i)*3);
  }
  await sharp(rgb,{raw:{width,height:width,channels:3}}).resize(600,600,{kernel:'nearest'}).webp({lossless:true})
    .toFile(fileURLToPath(new URL('../public'+row.cover,import.meta.url)));
}
