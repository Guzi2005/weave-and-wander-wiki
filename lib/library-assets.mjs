import {blackSilkRecords} from './black-silk.mjs';
import {readFile,open} from 'node:fs/promises';
import path from 'node:path';
let manifestPromise;
// Style edits should appear on the next bootstrap without restarting the local server.
export async function loadLibraryAssets(publicDir){
 const [assets,nodes]=await Promise.all([loadStaticAssets(publicDir),
  readFile(path.join(publicDir,'assets/node-styles/manifest.json'),'utf8').then(JSON.parse)]);
 return {...assets,nodes:nodes.entries};
}
function loadStaticAssets(publicDir){return manifestPromise??= (async()=>{
 const read=async file=>JSON.parse(await readFile(path.join(publicDir,file),'utf8'));
 const [catalog,motifs,patterns,groups,plates]=await Promise.all([read('assets/catalog.json'),read('assets/motifs/manifest.json'),read('library/patterns.json'),read('library/black-silk-catalog.json'),read('library/black-silk-plates.json')]);
 const assets={};for(const [id,asset] of Object.entries(catalog.assets)){let modelAvailable=false;try{const handle=await open(path.join(publicDir,'assets/models',asset.model+'.glb'));try{const buffer=Buffer.alloc(4);await handle.read(buffer,0,4,0);modelAvailable=buffer.toString()==='glTF';}finally{await handle.close();}}catch{}assets[id]={...asset,modelAvailable};}
 return {assets,motifs:motifs.entries,patternRecords:blackSilkRecords(groups,plates,patterns)};
})();}

export function collectionStats(records,patterns){
  const unique=new Map([...patterns,...records].map(record=>[record.id,record]));
  const rows=[...unique.values()];
  return {
    records:rows.length,
    motifs:rows.filter(r=>r.category==='纹样').length,
    books:rows.filter(r=>r.collection_id==='costume_books' || r.collection_id==='bibliography').length,
    kamon:rows.filter(r=>Boolean(r.blackSilk)).length,
    ensembles:rows.filter(r=>r.record_type==='ensemble').length,
    components:rows.filter(r=>r.record_type==='component').length
  };
}
