// Compare source URLs with the integrated library, never infer identity from a title alone.
import {readFileSync,readdirSync,statSync,existsSync} from 'node:fs';
import {atlasRecords} from '../public/atlas.js';
import {citedWorks} from '../public/library/cited-works.js';
import assert from 'node:assert/strict';

const records=atlasRecords({data:{records:[]},state:{records:{}}}).filter(r=>r.collection_id==='costume_books');
const urls=s=>s.match(/https?:\/\/[^\s"'<>\\$]+/g)||[];
const key=u=>u.split('#')[0].replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,'');
const index=new Map();
for(const record of records)for(const url of urls(JSON.stringify(record)))index.set(key(url),record.id);
for(const work of citedWorks){
  assert.equal(records.filter(r=>r.id===work.id).length,1,work.id);
  for(const path of [work.paper?.firstPage,work.media[0]?.path].filter(Boolean))assert.ok(existsSync('public'+path),path);
}
const missing=new Map();
for(const f of readdirSync('public',{recursive:true})){
  if(!/\.(m?js|json|html)$/.test(f)||/vendor|node_modules|\.bundle\.|cited-works\.json/.test(f))continue;
  const path='public/'+f;
  if(!statSync(path).isFile())continue;
  for(const u of urls(readFileSync(path,'utf8'))){
    if(!/\.pdf(?:[?#]|$)|doi\.org\/10\.|\/article\/download\//i.test(u)||index.has(key(u)))continue;
    missing.set(key(u),f);
  }
}
console.log(records.length,'library records,',citedWorks.length,'supplemental works,',missing.size,'unmatched links (includes forms, circulars and datasets)');
for(const [url,file] of missing)console.log(file,url);
