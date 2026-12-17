// Public builds only. One validated manifest per document. Browser HTTP cache
// eviction handles storage, and changing a file changes just its cache key.
const documents=new Map();
function manifest(id){
  if(!documents.has(id)){
    if(documents.size>=32)documents.delete(documents.keys().next().value);
    documents.set(id,fetch('/static-hashes.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null));
  }
  return documents.get(id);
}
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const {request,clientId}=event;
  if(!clientId||request.method!=='GET'||request.mode==='navigate'||request.cache!=='default'||
    request.headers.has('range')||request.headers.has('authorization')||request.integrity)return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin||url.pathname.startsWith('/api/')||
    url.pathname.startsWith('/media/ww-research-')||url.pathname==='/static-hashes.json'||
    (url.search&&!/^\?v=[\w.-]+$/.test(url.search)))return;
  let file;
  try{file=decodeURI(url.pathname)}catch{return}
  event.respondWith(manifest(clientId).then(async hashes=>{
    const hash=hashes?.[file];
    if(!hash)return fetch(request);
    url.search='?v='+hash.slice(0,24);
    try{
      const result=await fetch(new Request(url,request),{cache:'force-cache'});
      if(result.ok)return result;
    }catch{}
    return fetch(request);
  }));
});
