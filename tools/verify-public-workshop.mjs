// Exercise the generated Pages worker with local static assets and a fresh
// browser context. Reads dist-public only; never touches research data.
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import worker from '../dist-public/_worker.js';

const root=fileURLToPath(new URL('../dist-public/',import.meta.url));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.bin':'application/octet-stream'};
let assetRequests=0;
const env={ASSETS:{async fetch(input){
  assetRequests++;
  const url=new URL(input.url||input),relative=decodeURIComponent(url.pathname),file=path.resolve(root,'.'+(relative==='/'?'/index.html':relative));
  if(!file.startsWith(root))return new Response(null,{status:403});
  try{
    if(!(await stat(file)).isFile())return new Response(null,{status:404});
    const bytes=await readFile(file);
    return new Response(input.method==='HEAD'?null:bytes,{headers:{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; style-src 'self'; script-src 'self'; connect-src 'self' blob:; media-src 'self' blob:"}});
  }catch(error){if(error.code==='ENOENT')return new Response(null,{status:404});throw error;}
}}};
const server=createServer(async(req,res)=>{
  try{
    const response=await worker.fetch(new Request('http://127.0.0.1'+req.url,{method:req.method}),env);
    res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
  }catch(error){res.writeHead(500);res.end(String(error));}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
try{
  process.env.WORKSHOP_URL=`http://127.0.0.1:${server.address().port}/`;
  const avatar='/experience/papercut/pleated-avatar/frames.bin';
  const requestsBefore=assetRequests;
  const head=await worker.fetch(new Request(new URL(avatar,process.env.WORKSHOP_URL),{method:'HEAD'}),env);
  assert.equal(head.status,200);assert.equal(assetRequests,requestsBefore,'HEAD must not open an unused chunk stream');
  const actual=Buffer.from(await (await fetch(new URL(avatar,process.env.WORKSHOP_URL))).arrayBuffer());
  assert.deepEqual(actual,await readFile(new URL('../public'+avatar,import.meta.url)),'Chunked avatar must match the original bytes');
  const editor=await fetch(new URL('/experience/papercut/index.html',process.env.WORKSHOP_URL));
  assert.match(editor.headers.get('Content-Security-Policy'),/style-src 'self' 'unsafe-inline'; script-src 'self';/);
  const home=await fetch(process.env.WORKSHOP_URL);
  assert.doesNotMatch(home.headers.get('Content-Security-Policy'),/unsafe-inline/);
  assert.match(await home.text(),/ww-public/);
  await import('./verify-workshop.mjs');
  console.log('Public worker passed: scoped editor CSP, bounded avatar chunks, public browser workflow.');
}finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
