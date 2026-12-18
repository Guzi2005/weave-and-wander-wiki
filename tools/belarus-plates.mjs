// Render the existing editable paths, keeping the even-odd rule per piece.
import {mkdirSync} from 'node:fs';
import sharp from 'sharp';
import {stamps} from '../public/experience/sansheng/stamps.js';
import {belarusPlates} from '../public/library/belarus-plates.js';
mkdirSync('public/assets/patterns/belarus',{recursive:true});
for(const {stamp,cover} of belarusPlates){
  const parts=stamps[stamp].paths.map(d=>'<path fill-rule="evenodd" d="'+d+'"/>').join('');
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="-100 -100 200 200" fill="#d90b20">'+parts+'</svg>';
  await sharp(Buffer.from(svg)).png({palette:true}).toFile('public'+cover);
}
