import sharp from 'sharp';
import {ballFlowers,fromBallFlower} from '../public/experience/plaid/ball-flower.js';
import {draftFace} from '../public/experience/plaid/loom.js';
import {threadSequence} from '../public/experience/plaid/weave.js';

const onlyArg=process.argv.find(arg=>arg==='--only'||arg.startsWith('--only='));
let onlyKey;
if(onlyArg){
  onlyKey=onlyArg.startsWith('--only=')?onlyArg.slice('--only='.length):'';
  if(!onlyKey||!ballFlowers.some(row=>row.key===onlyKey)){
    console.error(onlyKey?'未知的 --only key: '+onlyKey:'--only 需要非空的 row.key');
    process.exit(1);
  }
}

for(const row of ballFlowers){
  if(onlyKey!==undefined&&row.key!==onlyKey)continue;
  if(process.argv.includes('--nantong')&&row.region!=='320600')continue;
  if(process.argv.includes('--registered')&&!row.frame)continue;
  if(process.argv.includes('--jiaxing')&&row.region!=='330400')continue;
  if(process.argv.includes('--chongming')&&row.region!=='310151')continue;
  const {warp,weft,draft}=fromBallFlower(row.preset);
  const rgb=b=>threadSequence(b,false,1).map(c=>Buffer.from(c.slice(1),'hex'));
  const xs=rgb(warp),ys=rgb(weft),face=draftFace(draft);
  const unit=row.frame?Math.max(4,Math.ceil(1050/(xs.length*row.tiles))):4;
  const width=xs.length*unit*(row.tiles||1),height=ys.length*unit*(row.rows||1);
  const aspect=row.frame&&!row.photo?row.frame[7]/row.frame[6]:height*draft.ends/(width*draft.picks);
  const pixels=Buffer.alloc(width*height*3);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=Math.floor(x/unit),j=Math.floor(y/unit)+(row.previewPick||0);
    (face(i,j)?xs[i%xs.length]:ys[j%ys.length]).copy(pixels,(y*width+x)*3);
  }
  await sharp(pixels,{raw:{width,height,channels:3}}).resize(840,Math.round(840*aspect),{fit:'fill'}).webp({quality:96}).toFile('public'+row.cover);
}
