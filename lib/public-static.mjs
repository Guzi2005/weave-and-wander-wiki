import {createHash} from 'node:crypto';
import {readFile,readdir,writeFile} from 'node:fs/promises';
import path from 'node:path';

export const digest=bytes=>createHash('sha256').update(bytes).digest('hex');

// Keep static files on Pages. Only paths with actual server-side behavior
// belong here. In particular, never send the individual .part files to JS.
export function workerRoutes(chunks,mirror){
  // The Wiki entry document receives its image policy from the Worker.
  const include=['/','/index.html','/api/*','/media/ww-research-*','/entry/*','/research-entry/*',
    '/assets/research/metadata-examples/*','/library/metadata/examples.json','/'+mirror+'/metadata/examples.json',
    '/library/subject-worker.js',
    ...['receipt','papercut','palm','beads/try-on','aigala/try-on','palettemaker/original','irisloom/studio']
      .flatMap(name=>['/experience/'+name+'/','/experience/'+name+'/index.html']),
    ...Object.keys(chunks)];
  if(include.length>100||include.some(route=>route.length>100))throw Error('Pages 路由超过长度或数量限制');
  return {version:1,include,exclude:[]};
}

export async function publishStatic(output,chunks,mirror){
  await writeFile(path.join(output,'_routes.json'),JSON.stringify(workerRoutes(chunks,mirror),null,2));
  await writeFile(path.join(output,'_redirects'),'https://weave-and-wander-wiki.fluorescentmice.fun/* https://ww-wiki.fluorescentmice.fun/:splat 301\n');
  const files=(await readdir(output,{recursive:true,withFileTypes:true}))
    .filter(f=>f.isFile()).map(f=>'/'+path.relative(output,path.join(f.parentPath,f.name)).split(path.sep).join('/')).sort();
  const hashes={};
  const pages=[];
  for(const file of files){
    if(file.endsWith('.html')){pages.push(file);continue}
    if(file==='/static-cache.js'||file==='/static-hashes.json')continue;
    if(!/\.(?:js|mjs|css|woff2?|ttf|otf|wasm|glb|gltf|bin|blend|json|svg|webp|avif|jpe?g|gif|png|ico|mp[34]|ogg|webm)$/i.test(file))continue;
    if(/^\/(?:_|api\/|media\/ww-research-|library\/(?:worker-data-|bootstrap-))/.test(file))continue;
    hashes[file]=digest(await readFile(path.join(output,file)));
  }
  for(const [url,chunk] of Object.entries(chunks))hashes[url]=chunk.sha256;
  const script=await readFile(new URL('./static-cache.js',import.meta.url));
  await writeFile(path.join(output,'static-cache.js'),script);
  const register="if('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('/static-cache.js',{updateViaCache:'none'}).catch(()=>{});";
  await writeFile(path.join(output,'register-cache.js'),register);
  hashes['/register-cache.js']=digest(register);
  // A tab can keep the same in-memory module graph across several releases.
  // Only signal changes to the bead tools, not unrelated edits to the wiki.
  const beadFiles=Object.entries(hashes).filter(([url])=>/^\/experience\/beads\/[^/]+\.(?:css|js)$/.test(url));
  const labVersion=beadFiles.length?digest(JSON.stringify(beadFiles)).slice(0,24):'';
  if(labVersion)await writeFile(path.join(output,'bead-version.json'),JSON.stringify({version:labVersion}));
  for(const page of pages){
    const file=path.join(output,page);
    let html=await readFile(file,'utf8');
    if(labVersion&&page==='/index.html')html=html.replace(/<\/head>/i,`<meta name="ww-bead-version" content="${labVersion}">\n</head>`);
    html=html.replace(/<\/head>/i,'<script defer src="/register-cache.js"></script>\n</head>');
    // Give the very first visit fresh entry points before a service worker
    // has taken control. Leave media IDs, fragment URLs and signed URLs alone.
    html=html.replace(/(<(?:link|script|img|source|video|audio|meta)\b[^>]*?\s(?:href|src|poster|content)=)(["'])([^"']+)\2/gi,
      (match,attr,q,value)=>{
        if(!value||/^(?:[a-z]+:|#|\/\/)/i.test(value))return match;
        const url=new URL(value,'https://wiki.invalid'+page);
        if(url.search&&!/^\?v=[\w.-]+$/.test(url.search))return match;
        const hash=hashes[decodeURI(url.pathname)];
        if(!hash)return match;
        return attr+q+value.split(/[?#]/)[0]+'?v='+hash.slice(0,24)+url.hash+q;
      });
    await writeFile(file,html);
  }
  await writeFile(path.join(output,'static-hashes.json'),JSON.stringify(hashes));
  return hashes;
}
