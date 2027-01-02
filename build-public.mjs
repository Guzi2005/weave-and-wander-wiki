import {museumImageSources,isMuseumPair} from './lib/fu-museum-images.mjs';
import {nationalImageSources} from './lib/ich-image-sources.mjs';
import {practiceCatalogs} from './lib/practice-catalogs.mjs';
import {siteQuestions} from './lib/site-questions.mjs';
import {graphPreviews} from './lib/graph-previews.mjs';
import {includeMapBooks} from './public/library/map-sources.js';
import sharp from 'sharp';
import {isBookRecord} from './public/library/book-subjects.js';
import {isPublicBookNote} from './public/library/book-metadata.js';
import {build as bundleWorker} from 'esbuild';
import {bundlePublicPages} from './lib/bundle-public.mjs';
import {buildRobotsTxt, buildSitemapXml, renderEntryHtml} from './lib/seo-entry.mjs';
import {withResearchPresets} from './public/library/research-presets.js';
import {contributionList} from './lib/contributions.mjs';
import {normalizeImportedBookIds} from './lib/book-identifiers.mjs';
import {canonicalBookId,LEGACY_BOOK_IDS,BOOK_ALIASES} from './public/library/book-identifiers.js';
import {normalizeLibraryBookTitles} from './public/library/book-titles.js';
import {includePrintBook} from './public/library/uyghur-print-book.js';
import {addLithuaniaCounties} from './lib/lithuania-counties.mjs';
import {addRegionalDress,isLithuanianPhoto} from './lib/lt-regional-dress.mjs';
import {addFourDCultureRecords} from './lib/fourdculture.mjs';
import {addEstoniaRecords} from './lib/estonia.mjs';
import {addBuryatRecords} from './lib/buryat.mjs';
import {addEyewearRecords} from './lib/eyewear.mjs';
import {addSyliankaRecords} from './lib/sylianka.mjs';
import {addHeroBandRecords} from './lib/hero-band.mjs';
import {addAduRecords} from './lib/adu.mjs';
import {addBrooklynMuseumRecords} from './lib/brooklyn-museum.mjs';
import {addSearchCultureRecords} from './lib/searchculture.mjs';
import {addTextileObjects} from './lib/japan-textiles.mjs';
import {addKoreanPatternRecords} from './lib/korean-patterns.mjs';
import {addTaquileRecords} from './lib/taquile.mjs';
import {addDollRecords} from './lib/mek-dolls.mjs';
import {addFuClothing} from './lib/fu-clothing.mjs';
import {addLatgale} from './lib/latgale.mjs';
import {addDimuRecords} from './lib/dimu.mjs';
import {addLemVest} from './lib/lem-vest.mjs';
import {addLimisOpenwork} from './lib/limis-openwork.mjs';
import {addStomff} from './lib/stomff.mjs';
import {addLimisTextiles} from './lib/limis-textiles.mjs';
import {addLemBand} from './lib/lem-band.mjs';
import {addLemCostume} from './lib/lem-costume.mjs';
import {addLimisSkirts} from './lib/limis-skirt.mjs';
import {addOceania} from './lib/nmp-oceania.mjs';
import {addSamplerRecords} from './lib/samplers.mjs';
import {addSarafanRecords} from './lib/sarafan.mjs';
import {addFitRecords} from './lib/fit.mjs';
import {addAustralianMuseumRecords} from './lib/australian-museum.mjs';
import {normalizeModelCatalogRecords} from './lib/model-catalog.mjs';
import {addLiangshanRecords} from './lib/liangshan-book.mjs';
import {researchCoverPath} from './lib/store.mjs';
import {catalogRecords} from './public/library/reference-photos.js';
import {collectionStats,loadLibraryAssets} from './lib/library-assets.mjs';
import {collectReferenced,findBrokenRefs,mirrorFilter} from './lib/versioned-mirror.mjs';
import { readFile, writeFile, mkdir, copyFile, readdir, rm, cp, stat, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import {digest,publishStatic} from './lib/public-static.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const source = path.join(root, 'public');
const output = path.join(root, 'dist-public');
let db;
try { db = JSON.parse(await readFile(path.join(root, 'data', 'records.json'), 'utf8')); }
catch (error) { if (error.code !== 'ENOENT') throw error; db = JSON.parse(await readFile(path.join(root, 'seed', 'records.json'), 'utf8')); }
normalizeImportedBookIds(db);
addLiangshanRecords(db); includePrintBook(db); includeMapBooks(db); addFourDCultureRecords(db); addRegionalDress(db); addLithuaniaCounties(db); addBrooklynMuseumRecords(db); addEyewearRecords(db); addSyliankaRecords(db); addAduRecords(db); addHeroBandRecords(db); addBuryatRecords(db); addEstoniaRecords(db); addAustralianMuseumRecords(db); addFitRecords(db); addSarafanRecords(db); addSearchCultureRecords(db); addSamplerRecords(db); addOceania(db); addLimisSkirts(db); addLemCostume(db); addStomff(db); addLemBand(db); addLimisTextiles(db); addLemVest(db); addLimisOpenwork(db); addDimuRecords(db); addLatgale(db); addFuClothing(db); addDollRecords(db); addTextileObjects(db); addKoreanPatternRecords(db); addTaquileRecords(db); normalizeModelCatalogRecords(db);
normalizeLibraryBookTitles(db);
const catalog = JSON.parse(await readFile(path.join(source, 'assets', 'catalog.json'), 'utf8'));
const PART_SIZE = 20 * 1024 * 1024;
const SITE_ORIGIN = 'https://ww-wiki.fluorescentmice.fun';
async function computePublicVersion() {
  // Rotate the module mirror on code changes, not on unrelated Git commits.
  const hash=createHash('sha256');
  const files=(await readdir(source,{recursive:true})).filter(f=>/\.(?:m?js|css)$/i.test(f)&&
    !/^(?:media|assets)[\\/]/.test(f)).sort();
  for(const f of files){
    hash.update(f.replaceAll('\\','/')+'\0').update(digest(await readFile(path.join(source,f))));
  }
  for(const f of ['build-public.mjs','lib/site-questions.mjs','lib/gongji.mjs','lib/craft-questions.mjs','lib/expanded-craft.mjs','lib/ich-attire-rows.mjs','lib/ich-textile-rows.mjs','lib/nmp-images.json','public/library/ich/china-catalog.json','lib/bundle-public.mjs','lib/practice-catalogs.mjs','lib/versioned-mirror.mjs','package-lock.json']){
    hash.update(digest(await readFile(path.join(root,f))));
  }
  return 'wiki-'+hash.digest('hex').slice(0,20);
}
const PUBLIC_VERSION = await computePublicVersion();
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
for (const blendName of ['modern_accessories.blend', 'republican_garments.blend']) {
  try {
    await copyFile(path.join(source, 'assets/models', blendName), path.join(output, 'assets/models', blendName));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}
for (const name of ['account.html', 'account.js', 'account.css', 'admin.html', 'admin-book.html', 'admin.js', 'admin.css', 'app.js', 'atlas.js', 'atlas.css', 'research.js', 'research.css', 'archive-layout.js', 'bead-physics.js', 'index.html', 'motif-preview.js', 'motif-recipe.js', 'motifs.js', 'node-styles.js', 'player-pages.js', 'questions.js', 'styles.css', 'scrollbars.css', 'viewer.js']) {
  await copyFile(path.join(source, name), path.join(output, name));
}
let html = await readFile(path.join(output, 'index.html'), 'utf8');
html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="ww-public" content="true">');
html = html.replace('</head>', `<meta name="ww-library-version" content="library-${PUBLIC_VERSION}"></head>`);
html = html.replace('/styles.css', `/styles.css?v=${PUBLIC_VERSION}`)
  .replace('/library/library.css', `/library/library.css?v=${PUBLIC_VERSION}`)
  .replace('/library/catalog-type.css', `/library/catalog-type.css?v=${PUBLIC_VERSION}`)
  .replace('/library/object-masks.css', `/library/object-masks.css?v=${PUBLIC_VERSION}`)
  .replace('/research.css', `/research.css?v=${PUBLIC_VERSION}`)
  .replace('/experience/workshop.css', `/experience/workshop.css?v=${PUBLIC_VERSION}`)
  .replace('/experience/experience.css', `/experience/experience.css?v=${PUBLIC_VERSION}`)
  .replace('/app.js', `/app.js?v=${PUBLIC_VERSION}-account-return`);
await writeFile(path.join(output, 'index.html'), html);
const accountPath = path.join(output, 'account.html');
const accountHtml = await readFile(accountPath, 'utf8');
const accountVersion = PUBLIC_VERSION;
await writeFile(accountPath, accountHtml.replace(/(src|href)="([^"]+\.(?:css|js))"/g,
  (_, attr, url) => `${attr}="${url}?v=${accountVersion}"`));
const accountJsPath = path.join(output, 'account.js');
const accountJs = await readFile(accountJsPath, 'utf8');
await writeFile(accountJsPath, accountJs
  .replace("'./viewer.js'", `'./viewer.js?v=${accountVersion}'`)
  .replace(/('\.\/library\/[^']+\.js)'/g, `$1?v=${accountVersion}'`));
const adminPath = path.join(output, 'admin.html');
const adminHtml = await readFile(adminPath, 'utf8');
await writeFile(adminPath, adminHtml.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="ww-public" content="true">'));
for (const folder of ['experience', 'library', 'vendor', 'assets/calendar', 'assets/books/liangshan-yi', 'assets/book-analysis', 'assets/guide', 'assets/research', 'assets/sdg', 'assets/ich-photos', 'assets/bench', 'assets/node-styles', 'assets/motifs', 'assets/patterns']) {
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
  chunkedAssets[avatarPath] = {count, sha256:digest(avatarBytes), size:avatarBytes.length, type:'application/octet-stream'};
  await rm(avatarFile);
}
// A new module path invalidates browsers' cached library dependency graph.
// Copy only JS and tiny inlineable metadata into the versioned mirror so heavy
// static assets (fonts, covers, GeoJSON/TopoJSON, catalog JSONs) stay single-copy under /library/.
// Files that mirrored modules reference relatively must come along, otherwise the
// browser resolves them inside the mirror and the whole dynamic import chain fails.
const shelfAsset='/library/shelf-'+PUBLIC_VERSION+'.json';
const versionedLibrary = `library-${PUBLIC_VERSION}`;
await writeFile(path.join(output,'library-version.json'),JSON.stringify({version:versionedLibrary}));
const mirrorKeep = mirrorFilter(await collectReferenced(path.join(output, 'library')));
await cp(path.join(output, 'library'), path.join(output, versionedLibrary), {
  recursive: true,
  force: true,
  filter(src) {
    return mirrorKeep(path.relative(path.join(output, 'library'), src));
  }
});
const mirrorProblems = await findBrokenRefs(path.join(output, versionedLibrary), {root: output, label: versionedLibrary});
if (mirrorProblems.length) throw new Error('版本化模块镜像存在无法解析的引用：\n' + mirrorProblems.join('\n'));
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
const publicPlayerPages = await readFile(path.join(output, 'player-pages.js'), 'utf8');
await writeFile(path.join(output, 'player-pages.js'), publicPlayerPages.replaceAll("'/library/", `'/${versionedLibrary}/`));
for (const entry of ['research.js','atlas.js']) {
  const target=path.join(output,entry);
  const module=await readFile(target,'utf8');
  await writeFile(target,module.replace("const shelfUrl='';","const shelfUrl='"+shelfAsset+"';").replaceAll("'./library/",`'/${versionedLibrary}/`)
    .replace("'./atlas.js'",`'/atlas.js?v=${PUBLIC_VERSION}'`));
}
const publicMotifs=await readFile(path.join(output,'motifs.js'),'utf8');
await writeFile(path.join(output,'motifs.js'),publicMotifs.replace("'./motif-preview.js'",`'./motif-preview.js?v=${PUBLIC_VERSION}'`));
const safeAsset = /^(?:ukrainian-(?:shirt|ribbon|pair)\.webp|[a-z0-9_-]+-cover\.png|[a-z0-9_-]+-uv\.svg|institution-[a-z0-9_-]+\.png|china-folklore-logo\.gif|ww-logo\.jpg|source\.png|ukrainian-source\.jpg)$/i;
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
  'lem_pad_1079_set',
  'lem_ad_7241_1_flat',
  'lem_ad_7241_2_flat',
  'sam_eo_23_shirt', // Try-on layer for split downloads, separate from the five museum pieces.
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
      chunkedAssets[`/assets/models/${name}.glb`] = {count, sha256:digest(bytes), size:bytes.length, type:'model/gltf-binary'};
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

const libraryAssets=await loadLibraryAssets(source);
versionModelCovers(libraryAssets.assets);
const catalogRows=catalogRecords(db.records,libraryAssets.motifs);
await writeFile(path.join(output,'library/collection-stats.json'),JSON.stringify(collectionStats(catalogRows,libraryAssets.patternRecords)));
// Version filenames rather than query strings: the node gallery validates
// image paths strictly. Both the gallery manifest and bootstrap use the alias.
const nodeManifestPath=path.join(output,'assets/node-styles/manifest.json');
const nodeManifest=JSON.parse(await readFile(nodeManifestPath,'utf8'));
for (const entry of libraryAssets.nodes) {
  const original=entry.image;
  entry.image=original.replace(/\.png$/,'-ww-'+digest(await readFile(path.join(source,original))).slice(0,24)+'.png');
  await copyFile(path.join(source,original.slice(1)),path.join(output,entry.image.slice(1)));
  nodeManifest.entries.find(node=>node.id===entry.id).image=entry.image;
}
await writeFile(nodeManifestPath,JSON.stringify(nodeManifest));
const sourceRecords=[...catalogRows,...libraryAssets.patternRecords.filter(pattern=>!db.records.some(record=>record.id===pattern.id))];
const publicMediaPath=/^\/(?:library\/book-covers\/ellis\/[0-9]+(?:-[a-z0-9]+)?\.(?:jpg|png)|library\/book-covers\/jiangnan-restored\.png|library\/book-covers\/(?:shikisai-[1-6]|tudian-3|fushi-[24]|slips\/knk-(?:\d{3}|s[1-6]))\.svg|library\/book-covers\/(?:(?:textiles|slips)\/)?[A-Za-z0-9_-]+\.(?:webp|jpg)|(?:assets\/(?:patterns\/(?:[A-Za-z0-9_-]+\/)*|books\/liangshan-yi\/|research\/(?:nmp-oceania|latgale|fu|by1953|4dculture|limis|stomff|swedish-dolls|rattvik|digitaltmuseum|rear-aprons|black-silk\/plates|rahvaroivas|buryat|eyewear|sylianka|adu|hero-band|brooklyn-museum|australian-museum|fit|sarafan|searchculture|uyghur-print|mek-berlin\/(?:samplers|dolls)|samplers(?:\/(?:nmp|met))?|japan-textiles|travel-dolls|polskie-stroje|paper-dolls|tartan|kcisa)\/)?|media\/)[A-Za-z0-9._-]+)$/;
const mediaDigests=new Map();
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
  mediaDigests.set(mediaPath,digest(await readFile(to)));
}
// 守卫：记录引用了实际存在的媒体文件，却不在公开白名单里，会在线上渲染成空占位符。
// 这类遗漏只能靠肉眼发现，直接让构建失败。
const exists = async file => { try { await access(file); return true; } catch { return false; } };
{
  const dropped=[];
  for (const record of sourceRecords) {
    for (const media of record.media || []) {
      const p=media.path;
      if (!p || publicMediaPath.test(p)) continue;
      if (await exists(path.join(source,p.slice(1)))) dropped.push(`${record.id}  ${p}`);
    }
  }
  if (dropped.length) {
    throw new Error('以下媒体文件存在但被 publicMediaPath 白名单挡掉，线上会缺图；请把目录加进 build-public.mjs 的 publicMediaPath：\n  ' + [...new Set(dropped)].join('\n  '));
  }
}
const publicRecords = sourceRecords.map(r => ({
  id:r.id, title:r.title, record_type:r.record_type, category:r.category,
  status:r.status, parent_id:r.parent_id, collection_id:r.collection_id,
  culture:r.culture, place:r.place, date_text:r.date_text, museumObject:r.museumObject,
  ...(r.collection_id==='ellis-island-vintage'?{
    measurements:r.measurements,photoId:r.photoId,externalPhotos:r.externalPhotos
  }:{}),
  observations:(r.observations || []).filter(x => !/\/(?:assets|media)\//.test(x)),
  names:r.names?.map(({lang,text})=>({lang,text})),
  ethnicities:r.ethnicities, tagIds:r.tagIds, contents:r.contents, bookTitles:r.bookTitles,
  dc:r.dc, paper:r.paper,
  ...(r.periodical&&isBookRecord(r)?{
    periodical:r.periodical,catalogUrl:r.catalogUrl,coverNote:r.coverNote,coverSource:r.coverSource
  }:{}),
  ...(r.id.startsWith('WW-BIB-KNK-')?{
    journal:r.journal,catalogUrl:r.catalogUrl,readingLinks:r.readingLinks
  }:{}),
  ...(isBookRecord(r)&&r.media?.[0]?.path?.startsWith('/library/book-covers/')?{
    coverNote:r.coverNote,coverSource:r.coverSource?.startsWith('https://')?r.coverSource:undefined
  }:{}),
  ...(r.id.startsWith('WW-BIB-FU-')?{
    coverNote:r.coverNote,coverSource:r.coverSource,readingLinks:r.readingLinks
  }:{}),
  region_parent_id:r.region_parent_id, local_entry_ids:r.local_entry_ids,
  illustration_ids:r.illustration_ids, related_ids:r.related_ids, citations:r.citations?.map(({text,source,quote,title,author,site,language,url,date,modified,accessed,passage,anchor,section,figure,documentType,website_id})=>({...(r.id.startsWith('WW-NMP-')?{website_id}:{}),text,source,quote,title,author,site,language,url,date,modified,accessed,passage,anchor,section,figure,documentType})),
  notes:r.collection_id==='costume_books'||r.collection_id==='bibliography'
    ? (r.notes||'').split(/\r?\n/).filter(isPublicBookNote).join('\n') : undefined,
  patternReferences:r.patternReferences?.map(({id,title,part})=>({id,title,part})),
  pattern_text:r.pattern_text, blackSilk:r.blackSilk,blackSilkNumber:r.blackSilkNumber,
  source:{author:r.source?.author || null,title:r.source?.title || null,year:r.source?.year || null,record_id:r.source?.record_id || null,captured_at:r.source?.captured_at || null,
    readerPath:r.source?.readerPath,branchHref:r.source?.branchHref,branchLabel:r.source?.branchLabel,places:r.source?.places,chapter:r.source?.chapter,regionHref:r.source?.regionHref,regionLabel:r.source?.regionLabel,pdfPage:r.source?.pdfPage,
    documentType:r.source?.documentType,language:r.source?.language,site:r.source?.site,date:r.source?.date,modified:r.source?.modified,accessed:r.source?.accessed,passage:r.source?.passage,anchor:r.source?.anchor,
    ...(r.id.startsWith('WW-NMP-')?{branchHref:r.source?.branchHref,branchLabel:r.source?.branchLabel,regionHref:r.source?.regionHref,regionLabel:r.source?.regionLabel}:{}),
    ...(r.collection_id==='doll-catalogs'?{institution_id:r.source?.institution_id}:{}),
    ...(r.id==='WW-4DC-LT-FIG-15'?{
      institution_id:r.source?.institution_id,accession:r.source?.accession,coordinates:r.source?.coordinates
    }:{}),
    ...(r.id==='WW-DIMU-BM78875'?{coordinates:r.source?.coordinates}:{}),
    ...(r.id.startsWith('WW-BIB-FU-')?{publisher:r.source?.publisher}:{}),
    site_id:r.source?.site_id,website_id:r.source?.website_id,country:r.source?.country,section:r.source?.section,figure:r.source?.figure,
    pages:r.source?.pages,contents_url:r.source?.contents_url,
    place:r.source?.place || null,url:r.source?.url || null,license:r.source?.license || null},
  media:(r.media || []).filter(m => publicMediaPath.test(m.path)||isLithuanianPhoto(r.id,m.path)||isMuseumPair(r.id,m))
    .map(m => ({path:m.path, sha256:mediaDigests.get(m.path), role:m.role, coverId:m.coverId, title:m.title, label:m.label, originalUrl:m.originalUrl, ...(isLithuanianPhoto(r.id,m.path)?{sourcePage:m.sourcePage}:{}), passage:m.passage, width:m.width, height:m.height,
      ...(r.collection_id==='neprajz-dolls'?{objectId:m.objectId,accession:m.accession,dimensions:m.dimensions}:{}),
      ...(['fu-clothing','neprajz-dolls'].includes(r.collection_id)?{thumb:m.thumb,commons:m.commons,credit:m.credit,license:m.license,licenseUrl:m.licenseUrl,originalSize:m.originalSize,qid:m.qid}:{}),
      ...(r.collection_id==='kcisa-traditional-patterns'?{credit:m.credit,license:m.license,licenseUrl:m.licenseUrl}:{}), focus:m.focus || {x:50,y:50}})),
  revision:r.revision, created_at:r.created_at, updated_at:r.updated_at,
}));
for(const issue of sourceRecords.filter(r=>r.periodical)){
  const published=publicRecords.find(r=>r.id===issue.id);
  if(published?.periodical?.key!==issue.periodical.key||!published.coverSource||!published.media.length)
    throw new Error('期刊分组、书影或出处缺失：'+issue.id);
}
const journalIssues=publicRecords.filter(r=>r.id.startsWith('WW-BIB-KNK-'));
for(const issue of journalIssues){
  const doll=publicRecords.find(r=>r.id===issue.journal?.dollId);
  if(!issue.media.length||!issue.catalogUrl||!issue.readingLinks?.length||doll?.source.record_id!==issue.id)
    throw new Error('原刊缺少题签、出处或随刊人偶关联：'+issue.id);
}
// 校验正式站实际导出的缩略图和出处，防止预览正常而发布时丢失图注或署名。
for(const r of publicRecords.filter(r=>r.collection_id==='fu-clothing')){
  const original=sourceRecords.find(row=>row.id===r.id);
  if(r.media.length!==original.media.length)throw new Error('服饰影像未完整导出 '+r.id);
  for(const m of r.media){
    if(isMuseumPair(r.id,m)&&m.credit&&m.license&&m.licenseUrl)continue;
    if(!m.commons||!m.originalUrl||!m.credit||!m.license||!m.licenseUrl||
        !/^\/assets\/research\/fu\/[a-f0-9]{12}-sm\.webp$/.test(m.thumb)||!await exists(path.join(output,m.thumb.slice(1)))){
      throw new Error('服饰影像缩略图或来源不完整 '+r.id);
    }
  }
}
const publicQuestions = siteQuestions(db).filter(q => q.status === 'approved' &&
  (!q.image || publicRecords.some(r=>r.id===q.record_id && r.media.some(m=>m.path===q.image))) &&
  (q.source_href || q.record_revision === db.records.find(r => r.id === q.record_id)?.revision))
  .map(q => ({id:q.id,record_id:q.record_id,prompt:q.prompt,theme:q.theme,category:q.category,ordering:q.ordering,comparison:q.comparison,original:q.original,source_href:q.source_href,options:q.options,image:q.image,ai_checked:q.reviewed_by==='Codex（AI 核对）',
    correct_index:q.correct_index,explanation:q.explanation,evidence_note:q.evidence_note,
    game_versions:q.game_versions,status:q.status,needs_review:false}));

const publishedLibrary={...(db.library||{revision:0,topics:null,trees:null,records:{}}),autosaves:[],records:Object.fromEntries(Object.entries(db.library?.records||{}).filter(([id])=>publicRecords.some(r=>r.id===id)).map(([id,row])=>[id,{...row,note:'',source:{author:row.source?.author||'',url:row.source?.url||''}}]))};
// Browse views only need the searchable bibliography, not models or pattern data.
const shelfRecords=[];
const shelfDir='/library/thumbs-'+PUBLIC_VERSION;
await mkdir(path.join(output,shelfDir),{recursive:true});
for(const record of publicRecords){
  const edit=publishedLibrary.records[record.id];
  if(!isBookRecord({...record,tagIds:edit?.tagIds||record.tagIds}))continue;
  const original=record.media[0]?.path;
  if(!original && sourceRecords.find(r=>r.id===record.id)?.media?.length)throw new Error('未导出封面 '+record.id);
  const row={...record,media:record.media.slice(0,1)};
  if(original){
    // Keep filename suffixes for the silhouette selectors in shelf-covers.css.
    const thumb=shelfDir+'/'+path.basename(original)+(/\.webp$/i.test(original)?'':'.webp');
    const {width,height}=await sharp(path.join(output,original)).rotate()
      .resize(520,520,{fit:'inside',withoutEnlargement:true}).webp({quality:78}).toFile(path.join(output,thumb));
    row.thumbnail=thumb;
    row.faceRatio=width/height;
  }
  shelfRecords.push(row);
}
const shelfEdits=Object.fromEntries(shelfRecords.map(r=>[r.id,publishedLibrary.records[r.id]]));
await writeFile(path.join(output,shelfAsset),JSON.stringify({data:{records:shelfRecords},state:{trees:publishedLibrary.trees,records:shelfEdits}}));
// Inline the account handler so the Pages advanced-mode worker stays a single module.
const accountsBundle=await bundleWorker({entryPoints:[path.join(root,'cloud','research.mjs')],bundle:true,write:false,format:'iife',globalName:'accountAPI',target:'es2022'});
const accountHandler=accountsBundle.outputFiles[0].text;
const contributions=Object.fromEntries(Object.entries(db.contributions||{}).map(([uid,ledger])=>
  [uid,contributionList(ledger,publicRecords,researchResources)]));
const bootstrapAsset = '/library/bootstrap-'+PUBLIC_VERSION+'.json';
const workerDataAsset = '/library/worker-data-'+PUBLIC_VERSION+'.json';
const allResearchPresets = withResearchPresets(researchResources);
const previews=await graphPreviews(output,publicRecords);
await writeFile(path.join(output,bootstrapAsset), JSON.stringify({data:{schema:'ww-library-v1',graphPreviews:previews,...libraryAssets,researchResources:allResearchPresets,records:publicRecords},state:publishedLibrary}));
await writeFile(path.join(output,workerDataAsset), JSON.stringify({
  contributions,
  relations: db.relations || [],
  research: researchResources,
  researchBase: allResearchPresets,
  researchSeo: allResearchPresets.map(r => ({id: r.id, kind: r.kind, title: r.title, summary: r.summary || r.place || '', cover: r.wallCover || r.cover || ''})),
  records: publicRecords,
  questions: publicQuestions,
  libraryState: publishedLibrary,
}));
await writeFile(path.join(output, 'robots.txt'), buildRobotsTxt(SITE_ORIGIN));
await writeFile(path.join(output, 'sitemap.xml'), buildSitemapXml(
  SITE_ORIGIN,
  publicRecords.map(r => r.id),
  allResearchPresets.map(r => r.id),
));
const seoEntrySource = (await readFile(path.join(root, 'lib', 'seo-entry.mjs'), 'utf8'))
  .replace(/^export (?=(?:async )?function |const |class )/gm, '');
// The image allowlist exceeds Pages' 2000-character _headers line limit.
const basePolicy="default-src 'self'; img-src 'self' data: blob: https://www.lnkc.lt/eknygos/lt_kostiumas/Foto/ https://www.lnkc.lt/eknygos/lt_kostiumas/Audiniai/ https://www.lnkc.lt/eknygos/lt_kostiumas/Delmonai/ https://ekgt.lt/media/image/etnografiniai-regionai/Tautinis-kostiumas/ https://ekgt.lt/thumbs/image/naujienos/2025/DSC_0046.JPG https://artcol.ru/images/g01899/ https://artcol.ru/components/com_jshopping/files/img_products/full_g01899a01.jpg https://artcol.ru/components/com_jshopping/files/img_products/full_g01899ar.jpg https://artcol.ru/components/com_jshopping/files/img_products/full_g01899b01.jpg https://artcol.ru/components/com_jshopping/files/img_products/full_g01899b02.jpg https://playingcarddecks.com/cdn/shop/products/0cd0790515859cd5f098317d73b52079_original_aab9ecd2-1b6c-42e4-956f-c696c1c74bc0.png https://www.knotplot.com/deco/t0/ https://ich.unesco.org/img/photo/thumb/ https://img.dpm.org.cn/Uploads/Picture/dc/23125%5B1024%5D.jpg https://img.dpm.org.cn/Uploads/Picture/dc/15892%5B1024%5D.jpg https://chat-api.nmkk.lv/file/thumbnail/1312361/592827 https://www.limis.lt/api/media/image/190000006889891/190000007173278/false https://www.limis.lt/api/media/image/190000006889891/190000007173280/false https://cdn.shopify.com/s/files/1/0855/7127/3032/files/ https://www.limis.lt/api/media/image/336816294/1222051712/false https://www.limis.lt/api/media/image/336816294/1222051725/false https://www.limis.lt/api/media/image/1315702683/1317833469/false https://www.limis.lt/api/media/image/1315702683/1317833491/false; style-src 'self'; script-src 'self'; connect-src 'self' blob:; media-src 'self' blob:";
const wikiPolicy=basePolicy.replace("img-src 'self'", "img-src 'self' "+[...nationalImageSources,...museumImageSources].join(' '));
const worker = `const LEGACY_BOOK_IDS=${JSON.stringify(LEGACY_BOOK_IDS)}, BOOK_ALIASES=${JSON.stringify(BOOK_ALIASES)};\n${canonicalBookId.toString()}\nconst renderEntryHtml = (() => {\n${seoEntrySource}\nreturn renderEntryHtml;\n})();\nconst researchAPI = (() => {\n${accountHandler}\nreturn accountAPI;\n})();\n` + `const WORKER_DATA_ASSET=${JSON.stringify(workerDataAsset)};\nconst CHUNKED_ASSETS=${JSON.stringify(chunkedAssets)};\n` + `
let cachedDataPromise;
function loadWorkerData(env, url) {
  return cachedDataPromise ??= env.ASSETS.fetch(new Request(new URL(WORKER_DATA_ASSET, url)))
    .then(res => { if (!res.ok) throw new Error('Snapshot unavailable'); return res.json(); })
    .catch(err => { cachedDataPromise = null; throw err; });
}
const summary=r=>({id:r.id,title:r.title,record_type:r.record_type,category:r.category,
 status:r.status,parent_id:r.parent_id,collection_id:r.collection_id,culture:r.culture,
 media:r.media,revision:r.revision,updated_at:r.updated_at});
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'}});
const htmlPage=(body,status=200)=>new Response(body,{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, max-age=600','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; style-src 'self'; script-src 'self'; connect-src 'self' blob:; media-src 'self' blob:"}});
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(url.hostname==='weave-and-wander-wiki.fluorescentmice.fun'){
   url.hostname='ww-wiki.fluorescentmice.fun';
   return Response.redirect(url.toString(),301);
 }
 if(url.pathname==='/api/bead-library' || url.pathname.startsWith('/api/auth/') || (url.pathname==='/api/admin/reviews'||url.pathname.startsWith('/api/admin/reviews/')) || (url.pathname==='/api/admin/origins'||url.pathname.startsWith('/api/admin/origins/')) || ['/api/origins','/api/media-annotations','/api/section-edits','/api/admin/museum-photo','/api/admin/section-edits','/api/admin/section-edits/history','/api/admin/section-edits/rollback','/api/admin-applications','/api/admin/access','/api/admin','/api/admin/invites','/api/admin/role','/api/admin/revoke'].includes(url.pathname)){
   const contributions = url.pathname==='/api/auth/contributions' ? (await loadWorkerData(env,url)).contributions : {};
   return researchAPI.handleAccounts(request,env.ACCOUNTS,contributions);
 }
 if(url.pathname==='/api/research'||url.pathname.startsWith('/api/research/')||url.pathname==='/api/media'||url.pathname.startsWith('/media/ww-research-')){
   return researchAPI.handleResearch(request,env,()=>loadWorkerData(env,url));
 }
 if(request.method!=='GET' && request.method!=='HEAD') return json({error:'只读站点'},405);
 // Retired handbook files must not fall through to the Pages SPA document.
 if(url.pathname.startsWith('/assets/research/metadata-examples/') ||
    (url.pathname.startsWith('/library') && url.pathname.endsWith('/metadata/examples.json'))){
   return new Response(null,{status:410});
 }
 const entryMatch=url.pathname.match(/^\\/entry\\/([A-Za-z0-9._-]+)$/);
 if(entryMatch){
   const {records}=await loadWorkerData(env,url);
   const id=canonicalBookId(decodeURIComponent(entryMatch[1]));
   const r=records.find(x=>x.id===id);
   if(!r)return htmlPage('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>404 · W&amp;W Wiki</title><p>词条不存在。</p><a href="/">返回首页</a></html>',404);
   const hashTarget=r.blackSilk?'#/asset/images-'+encodeURIComponent(r.id):'#/asset/'+encodeURIComponent(r.id);
   const desc=[r.place||r.source?.country,r.category,(r.observations||[])[0],r.notes].filter(Boolean).join(' · ');
   return htmlPage(renderEntryHtml({origin:url.origin,title:r.title||r.id,description:desc,image:r.media?.[0]?.path||'',canonicalPath:'/entry/'+encodeURIComponent(r.id),hashTarget}));
 }
 const resEntryMatch=url.pathname.match(/^\\/research-entry\\/([A-Za-z0-9._-]+)$/);
 if(resEntryMatch){

   const id=decodeURIComponent(resEntryMatch[1]);
   const r=await researchAPI.lookupResearch(env.ACCOUNTS,id,(await loadWorkerData(env,url)).researchBase);
   if(!r)return htmlPage('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>404 · W&amp;W Wiki</title><p>资料不存在。</p><a href="/">返回首页</a></html>',404);
   const hashTarget='#/research/'+(r.kind||'institutions')+'/entries/'+encodeURIComponent(r.id);
   return htmlPage(renderEntryHtml({origin:url.origin,title:r.title,description:r.summary||r.place||"",image:r.wallCover||r.cover||"",canonicalPath:'/research-entry/'+encodeURIComponent(r.id),hashTarget}));
 }
 if(url.pathname==='/api/relations')return json({relations:(await loadWorkerData(env,url)).relations});
 if(url.pathname==='/api/library/bootstrap'){
   const response=await env.ASSETS.fetch(new Request(new URL(${JSON.stringify(bootstrapAsset)},url)));
   return researchAPI.liveBootstrap(response,env.ACCOUNTS);
 }
 if(url.pathname==='/api/library/state')return json((await loadWorkerData(env,url)).libraryState);
 if(url.pathname==='/api/records'){
   const {records:RECORDS}=await loadWorkerData(env,url);
   const q=(url.searchParams.get('q')||'').toLowerCase();
   const category=url.searchParams.get('category');
   const status=url.searchParams.get('status');
   const rows=RECORDS.filter(r=>(!category||r.category===category)&&(!status||r.status===status)&&
     (!q||[r.id,r.title,r.culture?.text,r.place,r.collection_id].filter(Boolean).some(v=>String(v).toLowerCase().includes(q))));
   return json({count:rows.length,total:RECORDS.length,records:rows.map(summary)});
 }
 const record=url.pathname.match(/^\\/api\\/records\\/([A-Za-z0-9-]+)$/);
 if(record){
   const {records:RECORDS}=await loadWorkerData(env,url);
   const r=RECORDS.find(x=>x.id===canonicalBookId(record[1]));if(!r)return json({error:'记录不存在'},404);
   return json({record:r,children:RECORDS.filter(x=>x.parent_id===r.id).map(summary),
     parent:r.parent_id?summary(RECORDS.find(x=>x.id===r.parent_id)||{id:r.parent_id,title:'关联记录'}):null});}
 if(url.pathname==='/api/questions'){
   const {questions:QUESTIONS}=await loadWorkerData(env,url);
   const id=url.searchParams.get('record_id');
   const rows=QUESTIONS.filter(q=>!id||q.record_id===id);
   return json({questions:rows,count:rows.length});
 }
 if(url.pathname.startsWith('/api/'))return json({error:'未知的 API 路径'},404);
 const chunked=Object.hasOwn(CHUNKED_ASSETS,url.pathname)?CHUNKED_ASSETS[url.pathname]:null;
 if(chunked){
   const headers={'Content-Type':chunked.type,'Content-Length':String(chunked.size),'Cache-Control':'public, max-age=0, must-revalidate','X-Content-Type-Options':'nosniff'};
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
 if(url.pathname==='/'||url.pathname==='/index.html'){
   const wiki=new Response(response.body,response);
   wiki.headers.set('Content-Security-Policy',${JSON.stringify(wikiPolicy)});
   return wiki;
 }
 if(['/experience/receipt/','/experience/receipt/index.html'].includes(url.pathname)){
   const page=new Response(response.body,response);
   page.headers.set('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self' https:; frame-ancestors 'none'; form-action 'none'; base-uri 'none'");
   page.headers.set('Referrer-Policy','no-referrer');
   return page;
 }
 if(['/library/subject-worker.js','/experience/palm/','/experience/palm/index.html','/experience/beads/try-on/','/experience/beads/try-on/index.html','/experience/aigala/try-on/','/experience/aigala/try-on/index.html'].includes(url.pathname)){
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
await writeFile(path.join(output, '_headers'), [
  '/*',
  '  X-Content-Type-Options: nosniff',
  '  Referrer-Policy: strict-origin-when-cross-origin',
  '  Content-Security-Policy: '+basePolicy,
  '/index.html',
  '  Cache-Control: public, max-age=0, must-revalidate',
  '/account.html',
  '  Cache-Control: public, max-age=0, must-revalidate',
  '/admin.html',
  '  Cache-Control: public, max-age=0, must-revalidate',
  // 自包含错误页：样式内联在文档里，需要单独放开 style-src。
  '/library/error.html',
  "  Content-Security-Policy: default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' blob:; media-src 'self' blob:",
  '  Cache-Control: public, max-age=0, must-revalidate',
  // 启动层资源必须每次回源校验，失败兜底不能被旧缓存拖住。
  '/library/boot.css',
  '  Cache-Control: public, max-age=0, must-revalidate',
  '/library/boot.js',
  '  Cache-Control: public, max-age=0, must-revalidate',
  // Revalidate stable URLs when the browser cannot use hashed cache keys.
  ...['/static-cache.js','/static-hashes.json','/register-cache.js','/*.bundle.js','/*.bundle.css',
    '/vendor/*','/assets/*','/experience/*','/media/*'].flatMap(route=>[
      route,'  Cache-Control: public, max-age=0, must-revalidate'
    ]),
  '',
].join('\n'));
// Only the public, revision-checked projection belongs in the practice files.
const quizInputs=await Promise.all(['black-silk-catalog','black-silk-plates','ich/china-catalog'].map(async name=>
  JSON.parse(await readFile(path.join(output,'library',name+'.json'),'utf8'))));
const quizFiles=practiceCatalogs(quizInputs[0],quizInputs[1],quizInputs[2].entries,publicQuestions);
for(const [kind,data] of Object.entries(quizFiles)){
  await writeFile(path.join(output,'library','practice-'+kind+'.json'),JSON.stringify(data));
}
await bundlePublicPages(output, versionedLibrary,['/library/practice-stamps.js']);
await publishStatic(output,chunkedAssets,versionedLibrary);
console.log(`Public build (${PUBLIC_VERSION}): ${publicRecords.length} records, ${publicQuestions.length} approved questions, ${modelNames.size} models; curated source images included.`);
