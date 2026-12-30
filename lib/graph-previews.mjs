import sharp from 'sharp';
import path from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import {digest} from './public-static.mjs';

// Use only covers already approved for public export. Group by collection
// so a branch fetches a few small static files rather than every original.
export async function graphPreviews(output,records){
  const covers=new Map();
  for(const row of records){
    const media=row.media.find(m=>m.role==='source')||row.media[0];
    // Only site-local images have files in the public build directory.
    if(media&&/^\/(?!\/).*\.(png|jpe?g|webp|avif)$/i.test(media.path)&&!row.blackSilk){
      covers.set(media.path,row.collection_id||'');
    }
  }
  const files=[...covers.keys()].sort((a,b)=>covers.get(a).localeCompare(covers.get(b))||a.localeCompare(b));
  const packs=[],index={};
  await mkdir(path.join(output,'library/graph-previews'),{recursive:true});
  for(let i=0;i<files.length;i+=64){
    const previews=[];
    for(let j=i;j<Math.min(files.length,i+64);j+=4){
      const batch=files.slice(j,j+4);
      const thumbs=await Promise.all(batch.map(file=>sharp(path.join(output,file)).rotate()
        .resize(144,144,{fit:'inside',withoutEnlargement:true}).webp({quality:78}).toBuffer()));
      for(const [k,thumb] of thumbs.entries()){
        index[batch[k]]=[packs.length,previews.length];
        previews.push(thumb.toString('base64'));
      }
    }
    const json=JSON.stringify(previews);
    const file='/library/graph-previews/'+digest(json).slice(0,24)+'.json';
    await writeFile(path.join(output,file),json);
    packs.push(file);
  }
  return {packs,index};
}
