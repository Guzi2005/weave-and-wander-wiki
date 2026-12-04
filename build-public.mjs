import {bundlePublicPages} from './lib/bundle-public.mjs';
import {contributionList} from './lib/contributions.mjs';
import {normalizeImportedBookIds} from './lib/book-identifiers.mjs';
import {canonicalBookId} from './public/library/book-identifiers.js';
import {normalizeLibraryBookTitles} from './public/library/book-titles.js';
import {includePrintBook} from './public/library/uyghur-print-book.js';
import {addLithuaniaCounties} from './lib/lithuania-counties.mjs';
import {addFourDCultureRecords} from './lib/fourdculture.mjs';
import {addLiangshanRecords} from './lib/liangshan-book.mjs';
import {researchCoverPath} from './lib/store.mjs';
import {collectionStats,loadLibraryAssets} from './lib/library-assets.mjs';
import { readFile, writeFile, mkdir, copyFile, readdir, rm, cp, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const source = path.join(root, 'public');
const output = path.join(root, 'dist-public');
let db;
try { db = JSON.parse(await readFile(path.join(root, 'data', 'records.json'), 'utf8')); }
catch (error) { if (error.code !== 'ENOENT') throw error; db = JSON.parse(await readFile(path.join(root, 'seed', 'records.json'), 'utf8')); }
normalizeImportedBookIds(db);
addLiangshanRecords(db); includePrintBook(db); addFourDCultureRecords(db); addLithuaniaCounties(db);
normalizeLibraryBookTitles(db);
const catalog = JSON.parse(await readFile(path.join(source, 'assets', 'catalog.json'), 'utf8'));
const PART_SIZE = 20 * 1024 * 1024;
const PUBLIC_VERSION = 'wiki-20261204-kamon-geography';
const chunkedAssets = {};

try {
  await rm(output, { recursive: true, force: true });
} catch {}
await mkdir(path.join(output, 'assets', 'models'), { recursive: true });
await copyFile(path.join(source, 'tag-presets.js'), path.join(output, 'tag-presets.js'));
await copyFile(path.join(source, 'assets/models/lhasa-recipe.json'), path.join(output, 'assets/models/lhasa-recipe.json'));
// The Lhasa outfit registry supplies its model and recipe variants directly.
// Ship its full referenced files alongside the catalog-backed game models.
for(const name of await readdir(path.join(source,'assets/models'))){
  if(/^lhasa(?:_|-recipe)[a-z0-9_-]*\.(?:glb|webp|blend|json)$/.test(name))await copyFile(path.join(source,'assets/models',name),path.join(output,'assets/models',name));
}
for (const name of ['account.html', 'account.js', 'account.css', 'admin.html', 'admin.js', 'admin.css', 'app.js', 'atlas.js', 'atlas.css', 'research.js', 'research.css', 'archive-layout.js', 'bead-physics.js', 'index.html', 'motif-preview.js', 'motif-recipe.js', 'motifs.js', 'node-styles.js', 'player-pages.js', 'questions.js', 'styles.css', 'scrollbars.css', 'viewer.js']) {
  await copyFile(path.join(source, name), path.join(output, name));
}
let html = await readFile(path.join(output, 'index.html'), 'utf8');
html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="ww-public" content="true">');
html = html.replace('/styles.css', `/styles.css?v=${PUBLIC_VERSION}`)
  .replace('/library/library.css', `/library/library.css?v=${PUBLIC_VERSION}`)
  .replace('/library/catalog-type.css', `/library/catalog-type.css?v=${PUBLIC_VERSION}`)
  .replace('/library/object-masks.css', `/library/object-masks.css?v=${PUBLIC_VERSION}`)
  .replace('/research.css', `/research.css?v=${PUBLIC_VERSION}`)
  .replace('/experience/experience.css', `/experience/experience.css?v=${PUBLIC_VERSION}`)
  .replace('/app.js', `/app.js?v=${PUBLIC_VERSION}-account-return`);
await writeFile(path.join(output, 'index.html'), html);
const accountPath = path.join(output, 'account.html');
const accountHtml = await readFile(accountPath, 'utf8');
const accountVersion = 'profile-20261204-return';
await writeFile(accountPath, accountHtml.replace(/(src|href)="([^"]+\.(?:css|js))"/g,
  (_, attr, url) => `${attr}="${url}?v=${accountVersion}"`));
const accountJsPath = path.join(output, 'account.js');
const accountJs = await readFile(accountJsPath, 'utf8');
await writeFile(accountJsPath, accountJs.replace("'./viewer.js'", `'./viewer.js?v=${accountVersion}'`));
const adminPath = path.join(output, 'admin.html');
const adminHtml = await readFile(adminPath, 'utf8');
await writeFile(adminPath, adminHtml.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="ww-public" content="true">'));
for (const folder of ['experience', 'library', 'vendor', 'assets/books/liangshan-yi', 'assets/book-analysis', 'assets/guide', 'assets/research', 'assets/sdg', 'assets/ich-photos', 'assets/bench', 'assets/node-styles', 'assets/motifs', 'assets/patterns']) {
  const from = path.join(source, folder);
  const to = path.join(output, folder);
  await mkdir(to, { recursive: true });
  await cp(from, to, { recursive: true, force: true });
}
// Pages accepts files up to 25 MiB. Keep the editor's legacy avatar available
// through the same bounded chunk stream used by large library models.
const avatarPath = '/experience/papercut/pleated-avatar/frames.bin';
const avatarFile = path.join(output, avatarPath.slice(1));
const avatarBytes = await readFile(avatarFile);
if (avatarBytes.length > PART_SIZE) {
  const count = Math.ceil(avatarBytes.length / PART_SIZE);
  for (let i = 0; i < count; i++) await writeFile(`${avatarFile}.part${i}`, avatarBytes.subarray(i * PART_SIZE, (i + 1) * PART_SIZE));
  chunkedAssets[avatarPath] = {count, size:avatarBytes.length, type:'application/octet-stream'};
  await rm(avatarFile);
}
// A new module path invalidates browsers' cached library dependency graph.
const versionedLibrary = `library-${PUBLIC_VERSION}`;
await cp(path.join(output, 'library'), path.join(output, versionedLibrary), {recursive:true,force:true});
for (const entry of ['app.js', 'library/asset-preview.js', `${versionedLibrary}/asset-preview.js`]) {
  const target = path.join(output, entry);
  const source = await readFile(target, 'utf8');
  await writeFile(target, source.replaceAll("'/viewer.js'", `'/viewer.js?v=${PUBLIC_VERSION}'`));
}
const publicApp=await readFile(path.join(output,'app.js'),'utf8');
await writeFile(path.join(output,'app.js'),publicApp.replaceAll("'/library/",`'/${versionedLibrary}/`)
  .replace("'/motifs.js'",`'/motifs.js?v=${PUBLIC_VERSION}'`)
  .replace("'/research.js'",`'/research.js?v=${PUBLIC_VERSION}'`)
  .replace("'/atlas.js'",`'/atlas.js?v=${PUBLIC_VERSION}'`));
for (const entry of ['research.js','atlas.js']) {
  const target=path.join(output,entry);
  const module=await readFile(target,'utf8');
  await writeFile(target,module.replaceAll("'./library/",`'/${versionedLibrary}/`)
    .replace("'./atlas.js'",`'/atlas.js?v=${PUBLIC_VERSION}'`));
}
const publicMotifs=await readFile(path.join(output,'motifs.js'),'utf8');
await writeFile(path.join(output,'motifs.js'),publicMotifs.replace("'./motif-preview.js'",`'./motif-preview.js?v=${PUBLIC_VERSION}'`));
const safeAsset = /^(?:[a-z0-9_-]+-cover\.png|[a-z0-9_-]+-uv\.svg|institution-[a-z0-9_-]+\.png|china-folklore-logo\.gif|ww-logo\.jpg|source\.png|ukrainian-source\.jpg)$/i;
for (const name of await readdir(path.join(source, 'assets'))) {
  if (safeAsset.test(name)) await copyFile(path.join(source, 'assets', name), path.join(output, 'assets', name));
}
function versionModelCovers(assets) {
  for (const asset of Object.values(assets)) {
    if (asset.cover) asset.cover += `?v=${PUBLIC_VERSION}`;
  }
}
versionModelCovers(catalog.assets);
await writeFile(path.join(output, 'assets', 'catalog.json'), JSON.stringify(catalog));

// Node-style hats ship their models through the node-style manifest, not the
// catalog. Read it here so those GLBs are versioned and copied with the rest.
const nodeStyleManifest = JSON.parse(await readFile(path.join(source, 'assets', 'node-styles', 'manifest.json'), 'utf8'));
const modelNames = new Set([
  ...Object.values(catalog.assets).map(a => a.model).filter(Boolean),
  ...nodeStyleManifest.entries.map(entry => entry.model).filter(Boolean),
]);

for (const name of ['bench', ...modelNames]) {
  const file = path.join(source, 'assets', 'models', `${name}.glb`);
  const target = path.join(output, 'assets', 'models', `${name}.glb`);
  try {
    const bytes = await readFile(file);
    if (bytes.length <= PART_SIZE) await writeFile(target, bytes);
    else {
      const count = Math.ceil(bytes.length / PART_SIZE);
      for (let i = 0; i < count; i++) await writeFile(`${target}.part${i}`, bytes.subarray(i * PART_SIZE, (i + 1) * PART_SIZE));
      chunkedAssets[`/assets/models/${name}.glb`] = {count, size:bytes.length, type:'model/gltf-binary'};
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

const libraryAssets=await loadLibraryAssets(source);
versionModelCovers(libraryAssets.assets);
await writeFile(path.join(output,'library/collection-stats.json'),JSON.stringify(collectionStats(db.records,libraryAssets.patternRecords)));
// Version filenames rather than query strings: the node gallery validates
// image paths strictly. Both the gallery manifest and bootstrap use the alias.
const nodeManifestPath=path.join(output,'assets/node-styles/manifest.json');
const nodeManifest=JSON.parse(await readFile(nodeManifestPath,'utf8'));
for (const entry of libraryAssets.nodes) {
  const original=entry.image;
  entry.image=original.replace(/\.png$/,`-${PUBLIC_VERSION}.png`);
  await copyFile(path.join(source,original.slice(1)),path.join(output,entry.image.slice(1)));
  nodeManifest.entries.find(node=>node.id===entry.id).image=entry.image;
}
await writeFile(nodeManifestPath,JSON.stringify(nodeManifest));
const sourceRecords=[...db.records,...libraryAssets.patternRecords.filter(pattern=>!db.records.some(record=>record.id===pattern.id))];
const publicMediaPath=/^\/(?:assets\/(?:patterns\/(?:[A-Za-z0-9_-]+\/)*|books\/liangshan-yi\/|research\/(?:4dculture|limis|black-silk\/plates)\/)?|media\/)[A-Za-z0-9._-]+$/;
const mediaPaths = sourceRecords.flatMap(record => (record.media || []).map(media => media.path).filter(p => publicMediaPath.test(p)));
const researchResources = db.researchResources || [];
for (const resource of researchResources) {
  if (!resource.cover) continue;
  const cover = resource.cover;
  resource.cover = '';
  if (!researchCoverPath.test(cover)) continue;
  try {
    if ((await stat(path.join(source, cover.slice(1)))).isFile()) {
      mediaPaths.push(cover);
      resource.cover = cover;
    }
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
  }
}
for (const mediaPath of new Set(mediaPaths)) {
  const relative=mediaPath.slice(1),from=path.join(source,relative),to=path.join(output,relative);
  await mkdir(path.dirname(to),{recursive:true});
  await copyFile(from,to);
}
const publicRecords = sourceRecords.map(r => ({
  id:r.id, title:r.title, record_type:r.record_type, category:r.category,
  status:r.status, parent_id:r.parent_id, collection_id:r.collection_id,
  culture:r.culture, place:r.place, date_text:r.date_text,
  observations:(r.observations || []).filter(x => !/\/(?:assets|media)\//.test(x)),
  names:r.names?.map(({lang,text})=>({lang,text})),
  ethnicities:r.ethnicities, tagIds:r.tagIds, contents:r.contents, bookTitles:r.bookTitles,
  region_parent_id:r.region_parent_id, local_entry_ids:r.local_entry_ids,
  illustration_ids:r.illustration_ids, related_ids:r.related_ids, citations:r.citations?.map(({text,source,quote,title,author,site,language,url,date,modified,accessed,passage,anchor,section,figure,documentType})=>({text,source,quote,title,author,site,language,url,date,modified,accessed,passage,anchor,section,figure,documentType})),
  notes:r.collection_id==='costume_books'||r.collection_id==='bibliography'
    ? (r.notes||'').split(/\r?\n/).filter(line=>/^(出版社|出版年|ISBN|页数|装帧|语言|丛书|版次|册次|副标题|目录|简介)：/.test(line)).join('\n') : undefined,
  pattern_text:r.pattern_text, blackSilk:r.blackSilk,blackSilkNumber:r.blackSilkNumber,
  source:{author:r.source?.author || null,title:r.source?.title || null,year:r.source?.year || null,record_id:r.source?.record_id || null,captured_at:r.source?.captured_at || null,
    readerPath:r.source?.readerPath,branchHref:r.source?.branchHref,branchLabel:r.source?.branchLabel,places:r.source?.places,chapter:r.source?.chapter,regionHref:r.source?.regionHref,regionLabel:r.source?.regionLabel,pdfPage:r.source?.pdfPage,
    documentType:r.source?.documentType,language:r.source?.language,site:r.source?.site,date:r.source?.date,modified:r.source?.modified,accessed:r.source?.accessed,passage:r.source?.passage,anchor:r.source?.anchor,
    site_id:r.source?.site_id,country:r.source?.country,section:r.source?.section,figure:r.source?.figure,
    pages:r.source?.pages,contents_url:r.source?.contents_url,
    place:r.source?.place || null,url:r.source?.url || null,license:r.source?.license || null},
  media:(r.media || []).filter(m => publicMediaPath.test(m.path))
    .map(m => ({path:m.path, role:m.role, title:m.title, label:m.label, originalUrl:m.originalUrl, passage:m.passage, width:m.width, height:m.height, focus:m.focus || {x:50,y:50}})),
  revision:r.revision, created_at:r.created_at, updated_at:r.updated_at,
}));
const publicQuestions = db.questions.filter(q => q.status === 'approved' &&
  q.record_revision === db.records.find(r => r.id === q.record_id)?.revision)
  .map(q => ({id:q.id,record_id:q.record_id,prompt:q.prompt,options:q.options,
    correct_index:q.correct_index,explanation:q.explanation,evidence_note:q.evidence_note,
    game_versions:q.game_versions,status:q.status,needs_review:false}));

const publishedLibrary={...(db.library||{revision:0,topics:null,trees:null,records:{}}),autosaves:[],records:Object.fromEntries(Object.entries(db.library?.records||{}).filter(([id])=>publicRecords.some(r=>r.id===id)).map(([id,row])=>[id,{...row,note:'',source:{author:row.source?.author||'',url:row.source?.url||''}}]))};
// Inline the account handler so the Pages advanced-mode worker stays a single module.
const accountModule = await readFile(path.join(root, 'cloud', 'accounts.mjs'), 'utf8');
const accountHandler = accountModule.replace(/^export (?=(?:async )?function |const |class )/gm, '');
const contributions=Object.fromEntries(Object.entries(db.contributions||{}).map(([uid,ledger])=>
  [uid,contributionList(ledger,publicRecords,researchResources)]));
const bootstrapAsset = '/library/bootstrap-'+PUBLIC_VERSION+'.json';
await writeFile(path.join(output,bootstrapAsset), JSON.stringify({data:{schema:'ww-library-v1',...libraryAssets,researchResources:researchResources,records:publicRecords},state:publishedLibrary}));
const worker = `${canonicalBookId.toString()}\nconst handleAccounts = (() => {\n${accountHandler}\nreturn handleAccounts;\n})();\n` + `const CONTRIBUTIONS=${JSON.stringify(contributions)};\nconst RELATIONS=${JSON.stringify(db.relations || [])};\nconst RESEARCH=${JSON.stringify(researchResources)};\nconst RECORDS=${JSON.stringify(publicRecords)};\nconst QUESTIONS=${JSON.stringify(publicQuestions)};\nconst LIBRARY_STATE=${JSON.stringify(publishedLibrary)};\nconst CHUNKED_ASSETS=${JSON.stringify(chunkedAssets)};\n` + `
const summary=r=>({id:r.id,title:r.title,record_type:r.record_type,category:r.category,
 status:r.status,parent_id:r.parent_id,collection_id:r.collection_id,culture:r.culture,
 media:r.media,revision:r.revision,updated_at:r.updated_at});
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'}});
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(url.hostname==='weave-and-wander-wiki.fluorescentmice.fun'){
   url.hostname='ww-wiki.fluorescentmice.fun';
   return Response.redirect(url.toString(),301);
 }
 if(url.pathname.startsWith('/api/auth/') || (url.pathname==='/api/admin/reviews'||url.pathname.startsWith('/api/admin/reviews/')) || ['/api/section-edits','/api/admin/section-edits','/api/admin-applications','/api/admin/access','/api/admin','/api/admin/invites','/api/admin/role','/api/admin/revoke'].includes(url.pathname)){
   return handleAccounts(request,env.ACCOUNTS,CONTRIBUTIONS);
 }
 if(request.method!=='GET' && request.method!=='HEAD') return json({error:'只读站点'},405);
 // Retired handbook files must not fall through to the Pages SPA document.
 if(url.pathname.startsWith('/assets/research/metadata-examples/') ||
    (url.pathname.startsWith('/library') && url.pathname.endsWith('/metadata/examples.json'))){
   return new Response(null,{status:410});
 }
 if(url.pathname==='/api/relations')return json({relations:RELATIONS});
 if(url.pathname==='/api/research')return json({resources:RESEARCH});
 if(url.pathname==='/api/library/bootstrap')return env.ASSETS.fetch(new Request(new URL(${JSON.stringify(bootstrapAsset)},url),{method:request.method}));
 if(url.pathname==='/api/library/state')return json(LIBRARY_STATE);
 if(url.pathname==='/api/records'){
   const q=(url.searchParams.get('q')||'').toLowerCase();
   const category=url.searchParams.get('category');
   const status=url.searchParams.get('status');
   const rows=RECORDS.filter(r=>(!category||r.category===category)&&(!status||r.status===status)&&
     (!q||[r.id,r.title,r.culture?.text,r.place,r.collection_id].filter(Boolean).some(v=>String(v).toLowerCase().includes(q))));
   return json({count:rows.length,total:RECORDS.length,records:rows.map(summary)});
 }
 const record=url.pathname.match(/^\\/api\\/records\\/([A-Za-z0-9-]+)$/);
 if(record){const r=RECORDS.find(x=>x.id===canonicalBookId(record[1]));if(!r)return json({error:'记录不存在'},404);
   return json({record:r,children:RECORDS.filter(x=>x.parent_id===r.id).map(summary),
     parent:r.parent_id?summary(RECORDS.find(x=>x.id===r.parent_id)||{id:r.parent_id,title:'关联记录'}):null});}
 if(url.pathname==='/api/questions'){
   const id=url.searchParams.get('record_id');
   const rows=QUESTIONS.filter(q=>!id||q.record_id===id);
   return json({questions:rows,count:rows.length});
 }
 if(url.pathname.startsWith('/api/'))return json({error:'未知的 API 路径'},404);
 const chunked=Object.hasOwn(CHUNKED_ASSETS,url.pathname)?CHUNKED_ASSETS[url.pathname]:null;
 if(chunked){
   const headers={'Content-Type':chunked.type,'Content-Length':String(chunked.size),'Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'};
   if(request.method==='HEAD')return new Response(null,{headers});
   let index=0,reader=null;
     const stream=new ReadableStream({async pull(controller){
       while(true){if(!reader){if(index>=chunked.count){controller.close();return;}
         const part=await env.ASSETS.fetch(new URL(url.pathname+'.part'+index++,url));
         if(!part.ok){controller.error(new Error('Asset chunk unavailable'));return;}reader=part.body.getReader();}
         const {value,done}=await reader.read();if(done){reader=null;continue;}
         controller.enqueue(value);return;}
     },cancel(){return reader?.cancel();}});
     return new Response(stream,{headers});
 }
 const response=await env.ASSETS.fetch(request);
 if(['/experience/palm/','/experience/palm/index.html','/experience/beads/try-on/','/experience/beads/try-on/index.html'].includes(url.pathname)){
   const palmResponse=new Response(response.body,response);
   palmResponse.headers.set('Content-Security-Policy',"default-src 'self'; img-src 'self' data: blob:; style-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self' blob:; media-src 'self' blob:");
   return palmResponse;
 }
 if(response.ok && url.pathname.startsWith('/assets/ich-photos/')){
   const cached=new Response(response.body,response);
   const type=url.pathname.endsWith('.json')?'public, max-age=300':
     url.pathname.includes('/galleries/')?'public, max-age=31536000, immutable':'public, max-age=86400';
   cached.headers.set('Cache-Control',type);
   return cached;
 }
 if(url.pathname.startsWith('/experience/papercut/') || ['/experience/palettemaker/original/','/experience/palettemaker/original/index.html','/experience/irisloom/studio/','/experience/irisloom/studio/index.html'].includes(url.pathname)){
   const editorResponse=new Response(response.body,response);
   editorResponse.headers.set('Content-Security-Policy',"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' blob:; media-src 'self' blob:");
   return editorResponse;
 }
 return response;
}};
`;
await writeFile(path.join(output, '_worker.js'), worker);
await writeFile(path.join(output, '_headers'), `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Content-Security-Policy: default-src 'self'; img-src 'self' data: blob:; style-src 'self'; script-src 'self'; connect-src 'self' blob:; media-src 'self' blob:\n`);
await bundlePublicPages(output, versionedLibrary);
console.log(`Public build: ${publicRecords.length} records, ${publicQuestions.length} approved questions, ${modelNames.size} models; curated source images included.`);
