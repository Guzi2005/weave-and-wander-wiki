import sharp from 'sharp';
import {ballFlowers,fromBallFlower} from '../public/experience/plaid/ball-flower.js';
import {draftFace} from '../public/experience/plaid/loom.js';
import {threadSequence} from '../public/experience/plaid/weave.js';

for(const row of ballFlowers){
  if(process.argv.includes('--jiaxing')&&!row.tiles)continue;
  const {warp,weft,draft}=fromBallFlower(row.preset);
  const rgb=b=>threadSequence(b,false,1).map(c=>Buffer.from(c.slice(1),'hex'));
  const xs=rgb(warp),ys=rgb(weft),face=draftFace(draft);
  const width=xs.length*4*(row.tiles||1),height=ys.length*4*(row.tiles||1);
  const pixels=Buffer.alloc(width*height*3);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=x>>2,j=y>>2;
    (face(i,j)?xs[i%xs.length]:ys[j%ys.length]).copy(pixels,(y*width+x)*3);
  }
  await sharp(pixels,{raw:{width,height,channels:3}}).resize(840,Math.round(840*height*draft.ends/(width*draft.picks)),{fit:'fill'}).webp({quality:96}).toFile('public'+row.cover);
}
