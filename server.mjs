import {museumPhoto} from './cloud/museum-photo.mjs';
import {museumImageSources} from './lib/fu-museum-images.mjs';
import {nationalImageSources} from './lib/ich-image-sources.mjs';
import {includeMapBooks} from './public/library/map-sources.js';
import {sectionPayload,validSection,allPermissions,allowed,routePermission,profileBodyLimit,originValue} from './cloud/accounts.mjs';
import {buildRobotsTxt, buildSitemapXml, renderEntryHtml} from './lib/seo-entry.mjs';
import {withResearchPresets} from './public/library/research-presets.js';
import {normalizeLibraryBookTitles} from './public/library/book-titles.js';
import {includePrintBook} from './public/library/uyghur-print-book.js';
import {canonicalBookRoute} from './public/library/book-identifiers.js';
import {addLithuaniaCounties} from './lib/lithuania-counties.mjs';
import {addRegionalDress} from './lib/lt-regional-dress.mjs';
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
import {accounts} from './lib/accounts.mjs';
import { generateDrafts } from './lib/ai-drafts.mjs';
import {LibraryError} from './lib/library-schema.mjs';
import {createAdminPageStore, AdminPageError, ADMIN_PAGE_FILES_URL} from './lib/admin-page-store.mjs';
import {createBookEntry, BookEntryError} from './lib/admin-book-entry.mjs';
import {duplicateIndex} from './lib/book-duplicates.mjs';
import {createPageIntake, parseCollectionCsv, collectionEntries, readFeishuTable} from './lib/page-intake.mjs';
import {catalogRecords,retiredRecipeIds} from './public/library/reference-photos.js';
import {collectionStats,loadLibraryAssets} from './lib/library-assets.mjs';
// W&W Wiki 本地服务器。仅监听 127.0.0.1:4318，Node 内置模块，无框架、无外部依赖。
// 写操作（POST/PATCH）要求 Host 为本机回环地址，且 Origin（如存在）与 Host 一致。

import http from 'node:http';
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createStore, ValidationError } from './lib/store.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(HERE, 'public');
const MEDIA_DIR = path.join(PUBLIC_DIR, 'media');
const DATA_FILE = path.join(HERE, 'data', 'records.json');
const SEED_FILE = path.join(HERE, 'seed', 'records.json');

const BIND_HOST = '127.0.0.1';
const BIND_PORT = 4318;

const BODY_LIMIT_JSON = 256 * 1024;        // 记录类请求
const BODY_LIMIT_MEDIA = 12 * 1024 * 1024; // base64 媒体请求（解码后上限 8MB）
const MEDIA_DECODE_LIMIT = 8 * 1024 * 1024;

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary',
  '.task': 'application/octet-stream',
  '.wasm': 'application/wasm',
  '.bin': 'application/octet-stream',
  '.tres': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.pdf':'application/pdf','.mp4':'video/mp4','.webm':'video/webm','.mov':'video/quicktime',
};

const IMAGE_SNIFFS = [
  { ext: 'png', mime: 'image/png', test: (b) => b.length > 4 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  { ext: 'jpg', mime: 'image/jpeg', test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: 'gif', mime: 'image/gif', test: (b) => b.length > 4 && b.toString('ascii', 0, 4) === 'GIF8' },
  { ext: 'webp', mime: 'image/webp', test: (b) => b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP' },
];

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function sendError(res, status, message) {
  sendJson(res, status, { error: message });
}

function isLoopbackHost(host) {
  return /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(host || '');
}

// 写操作防护：Host 必须是回环地址；带 Origin 的请求必须同源，阻断跨站表单/脚本提交。
function guardLocalWrite(req, res) {
  const host = req.headers.host;
  if (!isLoopbackHost(host) && host !== configuredOrigin?.host) {
    sendError(res, 403, '写操作仅允许本机回环地址访问');
    return false;
  }
  const origin = req.headers.origin;
  if (origin) {
    let originUrl = null;
    try {
      originUrl = new URL(origin);
    } catch {
      sendError(res, 403, '无法解析的 Origin 头');
      return false;
    }
    if (originUrl.host !== host || originUrl.origin !== (host === configuredOrigin?.host ? configuredOrigin.origin : 'http://' + host)) {
      sendError(res, 403, 'Origin 与 Host 不一致，拒绝跨源写入');
      return false;
    }
  }
  return true;
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('请求体超过大小上限'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJson(req, limit) {
  const raw = await readBody(req, limit);
  if (raw.length === 0) return {};
  try {
    return JSON.parse(raw.toString('utf8'));
  } catch {
    throw new ValidationError('请求体不是合法 JSON');
  }
}

async function readPageWorkspaceJson(req, limit) {
  try { return await readJson(req, limit); }
  catch (error) {
    if (error instanceof ValidationError || error.message === '请求体超过大小上限') throw new AdminPageError(error.message);
    throw error;
  }
}

const privateHeaders = { 'Cache-Control': 'private, no-store' };
// Called only within the existing admin + content permission gate.
async function handlePageWorkspace(req, res, pathname, workspace, intake, aiOptions) {
  const root = '/api/admin/page-workspace';
  if (pathname === root + '/intake' && req.method === 'GET') return sendJson(res, 200, intake.status(), privateHeaders);
  if (pathname === root + '/import' && req.method === 'POST') {
    const input = await readPageWorkspaceJson(req, 16 * 1024 * 1024);
    const {entries, skipped} = collectionEntries(parseCollectionCsv(input?.csv), input?.since);
    return sendJson(res, 200, {...workspace.importEntries(entries, input?.sourceName || '飞书采集表'), skipped}, privateHeaders);
  }
  if (pathname === root + '/sync' && req.method === 'POST') {
    const input = await readPageWorkspaceJson(req, 8192);
    const {rows, sourceName} = await readFeishuTable(input?.tableUrl, aiOptions);
    const {entries, skipped} = collectionEntries(rows, input?.since);
    return sendJson(res, 200, {...workspace.importEntries(entries, sourceName), skipped,
      attachmentNotice: '飞书附件不会自动搬运，请上传原文件或在「图片网址」列提供公开图片地址。'}, privateHeaders);
  }
  if (pathname === root + '/process' && req.method === 'POST') return sendJson(res, 202, intake.start(await readPageWorkspaceJson(req, 4096)), privateHeaders);
  if (pathname === root + '/stop' && req.method === 'POST') return sendJson(res, 200, intake.stop(), privateHeaders);
  if (pathname === root) {
    if (req.method === 'GET') return sendJson(res, 200, { items: workspace.list() }, privateHeaders);
    if (req.method === 'POST') {
      const item = workspace.create(await readPageWorkspaceJson(req, 1024 * 1024));
      return sendJson(res, 201, { item }, privateHeaders);
    }
    if (req.method === 'PATCH') {
      // Up to 100 rows, each with three independent 40,000-character text fields.
      const items = workspace.patch(await readPageWorkspaceJson(req, 48 * 1024 * 1024));
      return sendJson(res, 200, { items }, privateHeaders);
    }
    return sendError(res, 405, '方法不允许');
  }
  if (pathname === root + '/files') {
    if (req.method !== 'POST') return sendError(res, 405, '方法不允许');
    const file = workspace.upload(await readPageWorkspaceJson(req, BODY_LIMIT_MEDIA));
    return sendJson(res, 201, { file }, privateHeaders);
  }
  if (pathname.startsWith(ADMIN_PAGE_FILES_URL)) {
    if (!['GET', 'HEAD'].includes(req.method)) return sendError(res, 405, '方法不允许');
    const { file, bytes } = workspace.download(pathname.slice(ADMIN_PAGE_FILES_URL.length));
    const encodedName = encodeURIComponent(file.name).replace(/['()*]/g, char => '%' + char.charCodeAt(0).toString(16).toUpperCase());
    const disposition = file.mime.startsWith('image/') ? 'inline' : 'attachment';
    res.writeHead(200, {
      ...privateHeaders,
      'Content-Type': file.mime + (file.mime === 'text/plain' ? '; charset=utf-8' : ''),
      'Content-Length': bytes.length,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Content-Disposition': `${disposition}; filename="attachment${path.extname(file.name).toLowerCase()}"; filename*=UTF-8''${encodedName}`,
    });
    res.end(req.method === 'HEAD' ? undefined : bytes);
    return;
  }
  sendError(res, 404, '未知的 API 路径');
}

async function serveStatic(req, res, pathname) {
  const localPlate=/^\/assets\/research\/polissia\/(eiv-15332-(?:vest|skirt)-proof-[12]\.webp)$/.exec(pathname);
  if(localPlate){
    try{
      const bytes=await readFile(path.join(HERE,'.local-snapshots','polissia',localPlate[1]));
      res.writeHead(200,{'Content-Type':'image/webp','Cache-Control':'private, no-store'});
      res.end(bytes);
    }catch{res.writeHead(404);res.end();}
    return;
  }
  let rel;
  try {
    rel = decodeURIComponent(pathname);
  } catch {
    sendError(res, 400, '路径编码无效');
    return;
  }
  if (['/', '/experience/receipt/', '/experience/palm/', '/experience/beads/try-on/', '/experience/aigala/try-on/', '/experience/palettemaker/original/', '/experience/irisloom/studio/'].includes(rel)) rel += 'index.html';
  const filePath = path.normalize(path.join(PUBLIC_DIR, rel));
  // 路径穿越防护：解析结果必须仍位于 public 目录内。
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) {
    sendError(res, 403, '路径越界');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const type = CONTENT_TYPES[ext];
  if (!type) {
    sendError(res, 404, '不支持的文件类型');
    return;
  }
  try {
    const data = await readFile(filePath);
    const headers = {
      'Content-Type': type,
      'X-Content-Type-Options': 'nosniff',
    // Embedded GLB textures use object URLs: ImageBitmapLoader fetches them,
    // while TextureLoader's browser fallback displays them as images.
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:"+(rel==='/index.html'?" https://www.lnkc.lt/eknygos/lt_kostiumas/Foto/ https://www.lnkc.lt/eknygos/lt_kostiumas/Audiniai/ https://www.lnkc.lt/eknygos/lt_kostiumas/Delmonai/ https://ekgt.lt/media/image/etnografiniai-regionai/Tautinis-kostiumas/ https://ekgt.lt/thumbs/image/naujienos/2025/DSC_0046.JPG https://artcol.ru/images/g01899/ https://artcol.ru/components/com_jshopping/files/img_products/full_g01899a01.jpg https://artcol.ru/components/com_jshopping/files/img_products/full_g01899ar.jpg https://artcol.ru/components/com_jshopping/files/img_products/full_g01899b01.jpg https://artcol.ru/components/com_jshopping/files/img_products/full_g01899b02.jpg https://playingcarddecks.com/cdn/shop/products/0cd0790515859cd5f098317d73b52079_original_aab9ecd2-1b6c-42e4-956f-c696c1c74bc0.png https://www.knotplot.com/deco/t0/ https://ich.unesco.org/img/photo/thumb/ "+[...nationalImageSources,...museumImageSources].join(' ')+" https://img.dpm.org.cn/Uploads/Picture/dc/23125%5B1024%5D.jpg https://img.dpm.org.cn/Uploads/Picture/dc/15892%5B1024%5D.jpg https://chat-api.nmkk.lv/file/thumbnail/1312361/592827 https://www.limis.lt/api/media/image/190000006889891/190000007173278/false https://www.limis.lt/api/media/image/190000006889891/190000007173280/false https://cdn.shopify.com/s/files/1/0855/7127/3032/files/ https://www.limis.lt/api/media/image/336816294/1222051712/false https://www.limis.lt/api/media/image/336816294/1222051725/false https://www.limis.lt/api/media/image/1315702683/1317833469/false https://www.limis.lt/api/media/image/1315702683/1317833491/false":"")+"; style-src 'self'"+((pathname.startsWith('/experience/papercut/') || rel === '/experience/palettemaker/original/index.html' || rel === '/experience/irisloom/studio/index.html' || rel === '/library/error.html')?" 'unsafe-inline'":"")+"; script-src 'self'"+(['/library/subject-worker.js','/experience/palm/index.html','/experience/beads/try-on/index.html','/experience/aigala/try-on/index.html'].includes(rel) ? " 'wasm-unsafe-eval'" : "")+"; connect-src 'self' blob:"+(rel==='/experience/receipt/index.html'?" https:; frame-ancestors 'none'; form-action 'none'; base-uri 'none'":"")+"; media-src 'self' blob:",
    };
    // 与线上 _headers 一致：识别模型与 three 走长期缓存，二次进入不再重新下载。
    if (rel.startsWith('/vendor/')) headers['Cache-Control'] = 'public, max-age=31536000, immutable';
    res.writeHead(200, headers);
    if (req.method === 'HEAD') {
      res.end();
    } else {
      res.end(data);
    }
  } catch {
    sendError(res, 404, '文件不存在');
  }
}

async function handleApi(req, res, pathname, url, store, mediaDir, actorId) {
  if (pathname === '/api/relations') {
    if (req.method === 'GET') {
      sendJson(res, 200, {relations:store.relations()});
    } else if (req.method === 'POST' || req.method === 'DELETE') {
      if (!guardLocalWrite(req, res)) return;
      const input = await readJson(req, BODY_LIMIT_JSON);
      sendJson(res, 200, {relations:store.setRelation(input, req.method === 'POST')});
    } else {
      sendError(res, 405, '方法不允许');
    }
    return;
  }
  if (pathname === '/api/research' && req.method === 'GET') {
    sendJson(res, 200, {resources:store.researchResources()});
    return;
  }
  const researchId = /^\/api\/research\/([a-zA-Z0-9-]+)$/.exec(pathname)?.[1];
  if ((pathname === '/api/research' && req.method === 'POST') || (researchId && req.method === 'PUT')) {
    if (!guardLocalWrite(req, res)) return;
    const resource = store.saveResearch(await readJson(req, BODY_LIMIT_JSON), researchId,actorId);
    if (!resource) sendError(res, 404, '研究资料不存在');
    else sendJson(res, researchId ? 200 : 201, {resource});
    return;
  }
  if(pathname==='/api/library/bootstrap'&&req.method==='GET'){
    const assets=await loadLibraryAssets(PUBLIC_DIR),state=store.libraryState(),managedPaths=new Set((state.autosaves||[]).flatMap(item=>(item.files||[]).map(file=>file.path)));const records=catalogRecords(store.exportDump().records,assets.motifs).map(r=>({...r,note:r.notes||'',media:(r.media||[]).filter(m=>!managedPaths.has(m.path))}));sendJson(res,200,{data:{schema:'ww-library-v1',...assets,researchResources:store.researchResources(),records:[...records,...assets.patternRecords.filter(pattern=>!records.some(record=>record.id===pattern.id))]},state});return;
  }
  if(pathname==='/api/library/state'){
    if(req.method==='GET'){sendJson(res,200,store.libraryState());return;}
    if(req.method==='PATCH'){
      if(!guardLocalWrite(req,res))return;
      const body=await readJson(req,2*1024*1024),vocabulary=JSON.parse(await readFile(path.join(PUBLIC_DIR,'library/vocabulary.json'),'utf8'));
      const state=store.setLibraryPart(body.part,body.value,vocabulary,actorId);sendJson(res,200,state);return;
    }
    sendError(res,405,'方法不允许');return;
  }
  if(pathname==='/api/library/files'&&req.method==='POST'){
    if(!guardLocalWrite(req,res))return;
    const name=url.searchParams.get('name')||'',ext=path.extname(name).toLowerCase(),bytes=await readBody(req,50*1024*1024);
    const types={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.webp':'image/webp','.svg':'image/svg+xml','.glb':'model/gltf-binary','.json':'application/json','.tres':'text/plain','.pdf':'application/pdf','.mp4':'video/mp4','.mov':'video/quicktime','.webm':'video/webm'};
    if(!types[ext]||!bytes.length||name.length>200){sendError(res,422,'文件类型或名称无效');return;}
    let valid=true;
    if(['.png','.jpg','.jpeg','.gif','.webp'].includes(ext))valid=IMAGE_SNIFFS.some(s=>s.mime===types[ext]&&s.test(bytes));
    if(ext==='.glb')valid=bytes.toString('ascii',0,4)==='glTF';
    if(ext==='.pdf')valid=bytes.toString('ascii',0,5)==='%PDF-';
    if(ext==='.webm')valid=bytes.length>4&&bytes.readUInt32BE(0)===0x1a45dfa3;
    if(['.mp4','.mov'].includes(ext))valid=bytes.length>12&&['ftyp','moov','mdat','wide'].includes(bytes.toString('ascii',4,8));
    if(ext==='.json'){try{JSON.parse(bytes.toString('utf8'));}catch{valid=false;}}
    if(ext==='.svg'){const svg=bytes.toString('utf8');valid=/<svg[\s>]/i.test(svg)&&!/<(?:script|foreignObject|iframe|object|embed)\b|\bon[a-z]+\s*=|(?:href|src)\s*=\s*["'](?!#)|<!ENTITY/i.test(svg);}
    if(!valid){sendError(res,422,'文件内容与类型不匹配或包含不支持的内容');return;}
    await mkdir(mediaDir,{recursive:true});const filename='library-'+randomBytes(16).toString('hex')+ext,target=path.join(mediaDir,filename);await writeFile(target+'.tmp',bytes);await rename(target+'.tmp',target);
    sendJson(res,201,{path:'/media/'+filename,name,type:types[ext],size:bytes.length,lastModified:Number(url.searchParams.get('lastModified'))||0});return;
  }
  if(pathname==='/api/library/autosaves'){
    if(req.method==='GET'){sendJson(res,200,{items:store.libraryState().autosaves||[]});return;}
    if(req.method==='PUT'){
      if(!guardLocalWrite(req,res))return;const input=await readJson(req,2*1024*1024);
      if(!input||!/^[-A-Za-z0-9_:]{1,120}$/.test(input.recordId||'')||!Array.isArray(input.files)||input.files.length>50){sendError(res,422,'资料文件信息无效');return;}
      const files=[];for(const file of input.files){if(!file||!/^\/media\/library-[a-f0-9]{32}\.(png|jpe?g|webp|gif|svg|glb|json|tres|pdf|mp4|mov|webm)$/.test(file.path||'')){sendError(res,422,'文件引用无效');return;}const bytes=await readFile(path.join(mediaDir,path.basename(file.path)));if(file.size!==bytes.length){sendError(res,422,'文件大小不符');return;}files.push({path:file.path,name:String(file.name||'').slice(0,200),type:String(file.type||'').slice(0,80),size:bytes.length,lastModified:Number(file.lastModified)||0});}
      const edit=store.libraryState().records[input.recordId];if(!edit){sendError(res,422,'请先保存资料信息');return;}
      const item=store.saveLibraryFiles({recordId:input.recordId,topicId:edit.topicId,files,fields:{title:edit.title,note:edit.note},record:{parent_id:input.record?.parent_id||null,category:input.record?.category},assignments:{tagIds:edit.tagIds},updatedAt:new Date().toISOString()},actorId);sendJson(res,200,item);return;
    }
    sendError(res,405,'方法不允许');return;
  }

  if (pathname === '/api/questions' && req.method === 'GET') {
    const questions = store.listQuestions({ status: url.searchParams.get('status'), record_id: url.searchParams.get('record_id') });
    sendJson(res, 200, { questions, count: questions.length });
    return;
  }
  if (pathname === '/api/questions' && req.method === 'POST') {
    if (!guardLocalWrite(req, res)) return;
    const question = store.createQuestion(await readJson(req, BODY_LIMIT_JSON));
    sendJson(res, 201, { question });
    return;
  }
  const questionMatch = pathname.match(/^\/api\/questions\/([A-Za-z0-9-]+)$/);
  if (questionMatch && ['GET', 'PATCH'].includes(req.method)) {
    if (req.method === 'PATCH' && !guardLocalWrite(req, res)) return;
    const question = req.method === 'GET' ? store.getQuestion(questionMatch[1])
      : store.patchQuestion(questionMatch[1], await readJson(req, BODY_LIMIT_JSON));
    if (!question) sendError(res, 404, '题目不存在');
    else sendJson(res, 200, { question });
    return;
  }
  if (pathname === '/api/game-export' && req.method === 'GET') {
    sendJson(res, 200, store.gameExport(), { 'Content-Disposition': 'attachment; filename="ww-wiki-game-content.json"' });
    return;
  }
  if (pathname === '/api/records' && req.method === 'GET') {
    const q = url.searchParams.get('q');
    const category = url.searchParams.get('category');
    const status = url.searchParams.get('status');
    const {motifs}=await loadLibraryAssets(PUBLIC_DIR);
    const retired=retiredRecipeIds(motifs,id=>store.get(id)?.record);
    const records = store.list({ q, category, status }).filter(r=>!retired.has(r.id));
    sendJson(res, 200, { count: records.length, total: store.count()-retired.size, records });
    return;
  }

  if (pathname === '/api/records' && req.method === 'POST') {
    if (!guardLocalWrite(req, res)) return;
    const input = await readJson(req, BODY_LIMIT_JSON);
    const record = store.create(input,actorId);
    sendJson(res, 201, { record });
    return;
  }

  const recordMatch = pathname.match(/^\/api\/records\/([A-Za-z0-9-]+)$/);
  if (recordMatch && req.method === 'GET') {
    const found = store.get(recordMatch[1]);
    if (!found) {
      sendError(res, 404, '记录不存在');
      return;
    }
    if(found.children?.length){
      const {motifs}=await loadLibraryAssets(PUBLIC_DIR);
      const retired=retiredRecipeIds(motifs,id=>store.get(id)?.record);
      found.children=found.children.filter(child=>!retired.has(child.id));
    }
    sendJson(res, 200, found);
    return;
  }
  if (recordMatch && req.method === 'PATCH') {
    if (!guardLocalWrite(req, res)) return;
    const input = await readJson(req, BODY_LIMIT_JSON);
    const record = store.patch(recordMatch[1], input,actorId);
    if (!record) {
      sendError(res, 404, '记录不存在');
      return;
    }
    sendJson(res, 200, { record });
    return;
  }

  if (pathname === '/api/media' && req.method === 'POST') {
    if (!guardLocalWrite(req, res)) return;
    const input = await readJson(req, BODY_LIMIT_MEDIA);
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new ValidationError('请求体必须是对象');
    if (typeof input.data_base64 !== 'string' || input.data_base64.length === 0) {
      throw new ValidationError('缺少 data_base64');
    }
    const buffer = Buffer.from(input.data_base64, 'base64');
    if (buffer.length === 0 || buffer.length > MEDIA_DECODE_LIMIT) {
      throw new ValidationError(`媒体解码后大小必须在 1 字节到 ${MEDIA_DECODE_LIMIT} 字节之间`);
    }
    const sniff = IMAGE_SNIFFS.find((s) => s.test(buffer));
    if (!sniff) {
      throw new ValidationError('仅允许 PNG / JPEG / GIF / WebP 图片，且内容须与格式匹配');
    }
    await mkdir(mediaDir, { recursive: true });
    const filename = `m${Date.now().toString(36)}${randomBytes(4).toString('hex')}.${sniff.ext}`;
    const tmpPath = path.join(mediaDir, `${filename}.tmp`);
    await writeFile(tmpPath, buffer);
    await rename(tmpPath, path.join(mediaDir, filename));
    sendJson(res, 201, { path: `/media/${filename}`, bytes: buffer.length, mime: sniff.mime });
    return;
  }

  if (pathname === '/api/export' && req.method === 'GET') {
    const dump = store.exportDump();
    const stamp = new Date().toISOString().slice(0, 10).replaceAll('-', '');
    sendJson(res, 200, dump, {
      'Content-Disposition': `attachment; filename="ww-wiki-backup-${stamp}.json"`,
    });
    return;
  }

  sendError(res, 404, '未知的 API 路径');
}

const configuredOrigin = process.env.WIKI_ORIGIN ? new URL(process.env.WIKI_ORIGIN) : null;
if (configuredOrigin && configuredOrigin.protocol !== 'https:') throw new Error('WIKI_ORIGIN 需要 HTTPS');

export function buildServer(store, { mediaDir = MEDIA_DIR, auth, aiOptions, accountFile = path.join(HERE,'data','accounts.sqlite') } = {}) {
  const workspaceDirectory = path.dirname(path.resolve(accountFile));
  for (const exposedDirectory of [PUBLIC_DIR, path.resolve(mediaDir)]) {
    const relative = path.relative(exposedDirectory, workspaceDirectory);
    if (!relative || (!relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative))) {
      throw new Error('私有工作区不能存放在公开资源目录');
    }
  }
  let accountStore = auth;
  const getAccounts = () => accountStore ??= accounts(accountFile);
  let pageWorkspace;
  const getPageWorkspace = () => pageWorkspace ??= createAdminPageStore(accountFile);
  let pageIntake;
  const getPageIntake = () => pageIntake ??= createPageIntake(getPageWorkspace(), aiOptions);
  const server = http.createServer(async (req, res) => {
    try {
      // Apply the loopback Host check to reads too, so DNS rebinding cannot read
      // the local archive under an attacker-controlled same-origin hostname.
      if (!isLoopbackHost(req.headers.host) && req.headers.host !== configuredOrigin?.host) {
        sendError(res, 403, '仅允许本机回环地址访问');
        return;
      }
      const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
      const pathname = url.pathname;
      if(pathname==='/library/collection-stats.json' && req.method==='GET'){
        const {patternRecords,motifs}=await loadLibraryAssets(PUBLIC_DIR);
        return sendJson(res,200,collectionStats(catalogRecords(store.list(),motifs),patternRecords));
      }
      if (pathname.startsWith('/api/')) {
        let actorId;
        if(pathname==='/api/section-edits' && req.method==='GET')return sendJson(res,200,getAccounts().sectionEdits(url.searchParams.get('id')));
        if(pathname==='/api/media-annotations' && req.method==='GET')return sendJson(res,200,{annotations:getAccounts().mediaAnnotations()});
        if(pathname==='/api/origins' && req.method==='GET')return sendJson(res,200,{origins:getAccounts().contentOrigins()});
        const writing = !['GET','HEAD'].includes(req.method);
        if (writing && !guardLocalWrite(req,res)) return;
        if(pathname==='/api/auth/gallery'){
          const {galleryLimit}=await import('./cloud/gallery.mjs');
          const input=writing?await readJson(req,galleryLimit):null;
          res.setHeader('Cache-Control','private, no-store');
          return sendJson(res,...await getAccounts().gallery(req,input,url.searchParams));
        }
        if(pathname==='/api/auth/shelf'){
          const {shelfBodyLimit}=await import('./cloud/shelf.mjs');
          const input=writing?await readJson(req,shelfBodyLimit):null;
          res.setHeader('Cache-Control','private, no-store');
          return sendJson(res,...await getAccounts().shelf(req,input,url.searchParams.get('revision')));
        }
        if(pathname==='/api/auth/patterns'){
          const input=writing?await readJson(req,32768):null;
          res.setHeader('Cache-Control','private, no-store');
          return sendJson(res,...await getAccounts().patterns(req,input,Number(url.searchParams.get('page'))));
        }
        if(pathname==='/api/bead-library'){
          const input=writing?await readJson(req,8192):null;
          res.setHeader('Cache-Control','private, no-store');
          return sendJson(res,...await getAccounts().beadLibrary(req,input));
        }
        if(pathname==='/api/admin-applications' && req.method==='POST'){
          const input=await readJson(req,4096);
          const user=getAccounts().current(req);
          if(!user)return sendError(res,401,'请先登录');
          return sendJson(res,...getAccounts().apply(user,input));
        }
        if(pathname==='/api/auth/contributions' && req.method==='GET'){
          const user=getAccounts().current(req);
          return user ? sendJson(res,200,store.contributions(user.id)) : sendError(res,401,'请先登录');
        }
        if (pathname === '/api/auth/session' && req.method === 'GET')
          return await getAccounts().handle('session',req,res,null,sendJson,req.headers.host === configuredOrigin?.host);
        if (pathname.startsWith('/api/auth/') && req.method === 'POST')
          return await getAccounts().handle(pathname.slice(10),req,res,await readJson(req,pathname === '/api/auth/profile' ? profileBodyLimit : 4096),sendJson,req.headers.host === configuredOrigin?.host);
        if (writing || pathname === '/api/admin' || pathname.startsWith('/api/admin/')) {
          const user = getAccounts().current(req);
          actorId=user?.id;
          if (user?.role !== 'admin') return sendError(res,user ? 403 : 401,'请使用管理员账号登录');
          const permission=routePermission(pathname);
          if(pathname!=='/api/admin' && !allowed(user,permission))return sendError(res,403,'缺少此项权限');
          if (pathname === '/api/admin/page-workspace' || pathname.startsWith('/api/admin/page-workspace/')) {
            return await handlePageWorkspace(req, res, pathname, getPageWorkspace(), getPageIntake(), aiOptions);
          }
          if(pathname==='/api/admin/museum-photo'&&req.method==='GET'){
            const photo=await museumPhoto(url.searchParams.get('id'));
            res.writeHead(photo.status,Object.fromEntries(photo.headers));
            return res.end(Buffer.from(await photo.arrayBuffer()));
          }
          if(pathname==='/api/admin/section-edits' && req.method==='PUT'){
            const input=await readJson(req,262144);
            if(!validSection(input))return sendError(res,422,'小节内容无效');
            return getAccounts().saveSection(input.id,input.revision,sectionPayload(input),user.id)
              ?sendJson(res,200,{revision:input.revision+1}):sendError(res,409,'该小节已被修改，请刷新核对');
          }
          if(pathname==='/api/admin/media-annotations' && req.method==='PUT'){
            const input=await readJson(req,524288);
            const list=Array.isArray(input?.items)?input.items:(input?.path?[input]:null);
            if(!list)return sendError(res,422,'图像标注数据无效');
            const out=getAccounts().saveMediaAnnotations(list,user.id);
            return out.status===200?sendJson(res,200,{saved:out.saved,annotations:out.annotations}):sendError(res,out.status,out.error);
          }
          if(pathname==='/api/admin/section-edits/history' && req.method==='GET'){
            const id=url.searchParams.get('id');
            if(!id||id.length>1024)return sendError(res,422,'缺少小节编号');
            return sendJson(res,200,{id,history:getAccounts().sectionHistory(id)});
          }
          if(pathname==='/api/admin/section-edits/rollback' && req.method==='POST'){
            const input=await readJson(req,4096);
            const {id,revision,targetRevision}=input||{};
            if(typeof id!=='string'||!id||id.length>1024||!Number.isSafeInteger(revision)||revision<1||!Number.isSafeInteger(targetRevision)||targetRevision<1)
              return sendError(res,422,'回滚参数无效');
            const out=getAccounts().rollbackSection(id,revision,targetRevision,user.id);
            return out.status===200?sendJson(res,200,{revision:out.revision,changes:out.changes}):sendError(res,out.status,out.error);
          }
          if(pathname==='/api/admin/access' && req.method==='GET')return sendJson(res,200,getAccounts().accessOverview());
          if(pathname==='/api/admin/access' && req.method==='PATCH')return sendJson(res,...getAccounts().changeAccess(req,await readJson(req,4096)));
          if(pathname==='/api/admin/books/index' && req.method==='GET'){
            const books=await duplicateIndex({db:store.exportDump(),publicDir:PUBLIC_DIR,
              bibliographyPath:path.join(PUBLIC_DIR,'library','research','book-bibliography.json'),
              sectionEdits:getAccounts().sectionEdits()});
            return sendJson(res,200,books,privateHeaders);
          }
          if(pathname==='/api/admin/books' && req.method==='POST'){
            return sendJson(res,201,await createBookEntry({
              publicDir:PUBLIC_DIR,
              sectionEdits:()=>getAccounts().sectionEdits(),
              bibliographyPath:path.join(PUBLIC_DIR,'library','research','book-bibliography.json'),
              input:await readJson(req,BODY_LIMIT_MEDIA),store,actorId,
            }));
          }
          if(pathname === '/api/admin/reviews' && req.method === 'GET')return sendJson(res,200,{accepted:getAccounts().acceptedReviews()});
          const review=/^\/api\/admin\/reviews\/([a-f0-9]{64})$/.exec(pathname);
          if(review && ['GET','POST','DELETE'].includes(req.method)){
            if(req.method==='POST')getAccounts().acceptReview(review[1],user.id);
            else if(req.method==='DELETE')getAccounts().revokeReview(review[1]);
            return sendJson(res,200,{accepted:getAccounts().hasReview(review[1])});
          }
          if (pathname === '/api/admin/origins' && req.method === 'GET')return sendJson(res,200,{origins:getAccounts().contentOrigins()});
          const originPath=/^\/api\/admin\/origins\/([a-f0-9]{64})$/.exec(pathname);
          if(originPath && ['GET','PUT','DELETE'].includes(req.method)){
            if(req.method==='PUT'){
              const value=originValue((await readJson(req,4096))?.origin);
              getAccounts().setContentOrigin(originPath[1],value,user.id);
            }else if(req.method==='DELETE')getAccounts().setContentOrigin(originPath[1],'',user.id);
            return sendJson(res,200,{origin:getAccounts().contentOrigin(originPath[1])});
          }
          if (pathname === '/api/admin' && req.method === 'GET'){
            const result=getAccounts().overview(user.id);
            if(!allowed(user,'users'))result.users=[];
            if(!allowed(user,'invites'))result.invites=[];
            return sendJson(res,200,result);
          }
          if (pathname.startsWith('/api/admin/') && req.method === 'POST') {
            if (pathname === '/api/admin/ai/drafts' || pathname === '/api/admin/ai/confirm') {
              const input = await readJson(req, 512 * 1024);
              if (!allowed(getAccounts().current(req),'content')) return sendError(res,403,'需要管理员权限');
              if (pathname.endsWith('/drafts')) return sendJson(res,200,{drafts:await generateDrafts(input,store,aiOptions)});
              return sendJson(res,200,{records:store.confirmAiDrafts(input?.drafts,actorId)});
            }
            const input = await readJson(req,4096);
            const actor = getAccounts().current(req);
            if (!allowed(actor,permission)) return sendError(res,403,'需要管理员权限');
            if (pathname === '/api/admin/invites') return sendJson(res,201,getAccounts().issueInvite());
            if (typeof input?.id !== 'string') return sendError(res,422,'缺少编号');
            if (pathname === '/api/admin/revoke' && getAccounts().revoke(input.id)) return sendJson(res,200,{ok:true});
            if (pathname === '/api/admin/role') {
              if (actor.id === input.id || !['admin','reader'].includes(input.role))
                return sendError(res,422,'请选择其他用户和有效角色');
              return sendJson(res,...getAccounts().changeAccess(req,{userId:input.id,permissions:input.role==='admin'?allPermissions:[]}));
            }
            return sendError(res,409,'操作未生效，请刷新列表');
          }
        }
        await handleApi(req, res, canonicalBookRoute(pathname), url, store, mediaDir,actorId);
      } else if(pathname.startsWith('/media/')&&mediaDir!==MEDIA_DIR&&(req.method==='GET'||req.method==='HEAD')){
        if(!/^\/media\/[A-Za-z0-9._-]+$/.test(pathname)){sendError(res,403,'路径无效');return;}try{const bytes=await readFile(path.join(mediaDir,path.basename(pathname)));res.writeHead(200,{'Content-Type':CONTENT_TYPES[path.extname(pathname)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'"});res.end(req.method==='HEAD'?undefined:bytes);}catch{sendError(res,404,'文件不存在');}
      } else if ((pathname === '/robots.txt' || pathname === '/sitemap.xml') && (req.method === 'GET' || req.method === 'HEAD')) {
        const origin = url.origin;
        const isRobots = pathname === '/robots.txt';
        let body;
        if (isRobots) {
          body = buildRobotsTxt(origin);
        } else {
          const {patternRecords} = await loadLibraryAssets(PUBLIC_DIR);
          const allRecIds = [...new Set([...store.list().map(r => r.id), ...patternRecords.map(r => r.id)])];
          const allResIds = withResearchPresets(store.researchResources()).map(r => r.id);
          body = buildSitemapXml(origin, allRecIds, allResIds);
        }
        res.writeHead(200, {'Content-Type': isRobots ? 'text/plain; charset=utf-8' : 'application/xml; charset=utf-8', 'X-Content-Type-Options': 'nosniff'});
        res.end(req.method === 'HEAD' ? undefined : body);
      } else if (/^\/(?:entry|research-entry)\/([A-Za-z0-9._-]+)$/.test(pathname) && (req.method === 'GET' || req.method === 'HEAD')) {
        const [, kind, rawId] = /^\/(entry|research-entry)\/([A-Za-z0-9._-]+)$/.exec(pathname);
        const decodedId = decodeURIComponent(rawId);
        let html = '';
        if (kind === 'entry') {
          const id = canonicalBookRoute('/api/records/' + decodedId).slice('/api/records/'.length);
          const {patternRecords} = await loadLibraryAssets(PUBLIC_DIR);
          const rec = store.get(id) || patternRecords.find(r => r.id === id);
          if (rec) {
            const hashTarget = rec.blackSilk ? '#/asset/images-' + encodeURIComponent(rec.id) : '#/asset/' + encodeURIComponent(rec.id);
            const desc = [rec.place || rec.source?.country, rec.category, (rec.observations || [])[0], rec.notes].filter(Boolean).join(' · ');
            html = renderEntryHtml({origin: url.origin, title: rec.title || rec.id, description: desc, image: rec.media?.[0]?.path || '', canonicalPath: '/entry/' + encodeURIComponent(rec.id), hashTarget});
          }
        } else {
          const item = withResearchPresets(store.researchResources()).find(r => r.id === decodedId);
          if (item) {
            const hashTarget = '#/research/' + (item.kind || 'institutions') + '/entries/' + encodeURIComponent(item.id);
            html = renderEntryHtml({origin: url.origin, title: item.title, description: item.summary || item.place || '', image: item.wallCover || item.cover || '', canonicalPath: '/research-entry/' + encodeURIComponent(item.id), hashTarget});
          }
        }
        res.writeHead(html ? 200 : 404, {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self'; script-src 'self'; connect-src 'self' blob:; media-src 'self' blob:",
        });
        res.end(req.method === 'HEAD' ? undefined : (html || '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>404 · W&amp;W Wiki</title><p>词条不存在。</p><a href="/">返回首页</a></html>'));
      } else if (req.method === 'GET' || req.method === 'HEAD') {
        await serveStatic(req, res, pathname);
      } else {
        sendError(res, 405, '方法不允许');
      }
    } catch (err) {
      if (err instanceof AdminPageError) {
        sendError(res, err.status, err.message);
      } else if (err instanceof BookEntryError) {
        if(err.matches)return sendJson(res,409,{error:err.message,matches:err.matches},privateHeaders);
        sendError(res, err.status, err.message);
      } else if (err instanceof ValidationError || err instanceof LibraryError) {
        sendError(res, 422, err.message);
      } else if (err && err.message === '请求体超过大小上限') {
        sendError(res, 413, err.message);
      } else {
        sendError(res, 500, '服务器内部错误');
        console.error(err);
      }
    }
  });
  server.on('close', () => { pageIntake?.stop(); accountStore?.close?.(); });
  return server;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  // npm run dev -- --host 127.0.0.1 --port 7100；默认仍是 4318。
  const argValue = (name) => {
    const index = process.argv.indexOf(name);
    return index >= 0 ? process.argv[index + 1] : null;
  };
  const host = argValue('--host') || BIND_HOST;
  const port = Number(argValue('--port') || BIND_PORT);
  if (!/^(127\.0\.0\.1|localhost|\[::1\])$/.test(host) || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('本地预览仅允许回环 host 与 1–65535 端口');
  }
  const store = createStore({ dataFile: DATA_FILE, seedFile: SEED_FILE, supplement: db => { addLiangshanRecords(db); includePrintBook(db); includeMapBooks(db); addFourDCultureRecords(db); addRegionalDress(db); addLithuaniaCounties(db); addBrooklynMuseumRecords(db); addEyewearRecords(db); addSyliankaRecords(db); addAduRecords(db); addHeroBandRecords(db); addBuryatRecords(db); addEstoniaRecords(db); addAustralianMuseumRecords(db); addFitRecords(db); addSarafanRecords(db); addSearchCultureRecords(db); addSamplerRecords(db); addOceania(db); addLimisSkirts(db); addLemCostume(db); addStomff(db); addLemBand(db); addLimisTextiles(db); addLemVest(db); addLimisOpenwork(db); addDimuRecords(db); addLatgale(db); addFuClothing(db); addDollRecords(db); addTextileObjects(db); addKoreanPatternRecords(db); addTaquileRecords(db); normalizeModelCatalogRecords(db); normalizeLibraryBookTitles(db); } });
  store.load();
  const server = buildServer(store);
  server.listen(port, host, () => {
    console.log(`W&W Wiki 本地档案已启动：http://${host}:${port}/ （仅本机访问，记录 ${store.count()} 条）`);
  });
}
