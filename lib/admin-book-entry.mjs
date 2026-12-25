import {ethnicIdentifier,groupIdentifier} from '../public/library/authority.js';
// 管理员书目条目创建：四锚点封面裁切产物落盘 + 书目著录写入。
// 浏览器负责裁切，服务端在写入前用最终成图及最新馆藏复核。
import {checkEntry,duplicateIndex} from './book-duplicates.mjs';
import { readFile, writeFile, rename, mkdir, rm, access } from 'node:fs/promises';
import path from 'node:path';

export class BookEntryError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'BookEntryError';
    this.status = status;
  }
}

const COVER_FILE = /^book-[a-z0-9][a-z0-9-]{0,60}\.webp$/;
const MAX_COVER_BYTES = 8 * 1024 * 1024;
const isWebp = (bytes) => bytes.length > 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';

function field(value, name, max, { required = false } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw new BookEntryError(422, `请填写${name}`);
    return '';
  }
  if (typeof value !== 'string') throw new BookEntryError(422, `${name}必须是文字`);
  const trimmed = value.trim();
  if (trimmed.length > max) throw new BookEntryError(422, `${name}超过长度上限 ${max}`);
  if (required && !trimmed) throw new BookEntryError(422, `请填写${name}`);
  return trimmed;
}

function decodeWebp(value, name) {
  if (typeof value !== 'string' || !value) throw new BookEntryError(422, `缺少${name}`);
  const bytes = Buffer.from(value, 'base64');
  if (!bytes.length || bytes.length > MAX_COVER_BYTES) throw new BookEntryError(422, `${name}大小须在 1 字节到 8MB 之间`);
  if (!isWebp(bytes)) throw new BookEntryError(422, `${name}必须是 WebP 图片`);
  return bytes;
}

// 四锚点：左上、右上、右下、左下，单位为原图像素。
function normalizeAnchors(value) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length !== 4) throw new BookEntryError(422, '封面锚点必须是四个角点');
  return value.map((point, i) => {
    if (!Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite)) {
      throw new BookEntryError(422, `第 ${i + 1} 个锚点必须是 [x, y] 数值`);
    }
    return [Math.round(point[0]), Math.round(point[1])];
  });
}

function bibliographyEntry(input) {
  const entry = {};
  const contributors = Array.isArray(input.contributors) ? input.contributors : [];
  if (contributors.length > 20) throw new BookEntryError(422, '责任者最多 20 项');
  const roles = contributors.map((person, i) => ({
    role: field(person?.role, `第 ${i + 1} 位责任者的角色`, 20),
    name: field(person?.name, `第 ${i + 1} 位责任者的姓名`, 120),
  })).filter(person => person.name);
  if (roles.length) entry.contributors = roles;

  const edition = {};
  for (const [key, label, max] of [['year', '出版年', 20], ['statement', '版次说明', 60], ['place', '出版地', 60], ['publisher', '出版社', 120]]) {
    const value = field(input.edition?.[key], label, max);
    if (value) edition[key] = value;
  }
  const isbn = (Array.isArray(input.edition?.isbn) ? input.edition.isbn : [])
    .map((value, i) => field(value, `第 ${i + 1} 个 ISBN`, 20)).filter(Boolean);
  if (isbn.length) edition.isbn = [...new Set(isbn)];
  const editionSource = field(input.edition?.source, '版次出处', 500);
  if (editionSource) edition.source = editionSource;
  if (Object.keys(edition).length) entry.editions = [edition];

  const introduction = field(input.introduction?.text, '内容简介', 4000);
  if (introduction) {
    entry.introduction = { text: introduction };
    const source = field(input.introduction?.source, '简介出处', 200);
    const url = field(input.introduction?.url, '简介链接', 500);
    if (source) entry.introduction.source = source;
    if (url) {
      try {
        if (!['http:', 'https:'].includes(new URL(url).protocol)) throw new Error();
        entry.introduction.url = url;
      } catch {
        throw new BookEntryError(422, '简介链接必须是有效的 http:// 或 https:// 网址');
      }
    }
  }

  const toc = (Array.isArray(input.toc) ? input.toc : []).slice(0, 400).map((row, i) => {
    const title = field(row?.title, `目录第 ${i + 1} 行标题`, 200);
    if (!title) return null;
    const item = { title };
    const level = Number(row?.level);
    if (Number.isInteger(level) && level >= 1 && level <= 3) item.level = level;
    const page = field(row?.page, `目录第 ${i + 1} 行页码`, 40);
    if (page) item.page = page;
    return item;
  }).filter(Boolean);
  if (toc.length) {
    entry.toc = toc;
    const tocSource = field(input.tocSource, '目录出处', 200);
    if (tocSource) entry.tocSource = tocSource;
  }

  const coverNote = field(input.coverNote, '封面说明', 200);
  if (coverNote) entry.coverNote = coverNote;
  return entry;
}

export function prepareBookEntry(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new BookEntryError(422, '请求体必须是对象');
  const titles = {
    chinese: field(input.bookTitles?.chinese, '中文书名', 200),
    foreign: field(input.bookTitles?.foreign, '外文书名', 300),
    subtitle: field(input.bookTitles?.subtitle, '副标题', 300),
    language: field(input.bookTitles?.language, '书名语种', 40),
  };
  if (!titles.chinese && !titles.foreign) throw new BookEntryError(422, '中文书名与外文书名至少填写一项');
  const primary = /^(?:zh|chi|zho|chinese|中文|汉语|漢語|简体|繁体)/i.test(titles.language) || (!titles.foreign && titles.chinese)
    ? titles.chinese : titles.foreign;

  // notes 逐行著录，bookCatalog 据此渲染「基本信息」。
  const noteLines = [
    ['出版社', field(input.edition?.publisher, '出版社', 120)],
    ['出版年', field(input.edition?.year, '出版年', 20)],
    ['ISBN', (Array.isArray(input.edition?.isbn) ? input.edition.isbn : []).map(v => field(v, 'ISBN', 20)).filter(Boolean).join(' / ')],
    ['页数', field(input.pages, '页数', 60)],
    ['装帧', field(input.binding, '装帧', 40)],
    ['语言', field(input.language, '语言', 60)],
    ['丛书', field(input.series, '丛书', 120)],
    ['册次', field(input.volume, '册次', 40)],
    ['版次', field(input.edition?.statement, '版次', 60)],
    ['副标题', titles.subtitle],
  ].filter(([, value]) => value).map(([label, value]) => `${label}：${value}`);
  const note = field(input.notes, '备注', 2000);
  if (note) noteLines.push(note);

  const record = {
    id: field(input.id, '条目编号', 60),
    title: primary,
    category: '其他',
    collection_id: 'costume_books',
    date_text: field(input.edition?.year, '出版年', 20),
    notes: noteLines.join('\n'),
    source_url: field(input.sourceUrl, '出处链接', 500),
    source_author: (Array.isArray(input.contributors) ? input.contributors : []).map(p => field(p?.name, '责任者', 120)).filter(Boolean).join(' / '),
    bookTitles: Object.fromEntries(Object.entries(titles).filter(([, value]) => value)),
    ethnicities: Array.isArray(input.ethnicities) ? input.ethnicities : [],
    culturalGroups: Array.isArray(input.culturalGroups) ? input.culturalGroups : [],
  };
  if (!record.id) delete record.id;

  let cover = null;
  if (input.cover) {
    const name = field(input.cover.name, '封面文件名', 80, { required: true });
    if (!COVER_FILE.test(name)) throw new BookEntryError(422, '封面文件名须形如 book-xxx.webp（小写字母、数字与连字符）');
    cover = {
      name,
      anchors: normalizeAnchors(input.cover.anchors),
      original: decodeWebp(input.cover.original, '封面原图'),
      cut: decodeWebp(input.cover.cut, '封面裁切图'),
    };
  }
  // 与 store.bookFields 同一套规则，前置到写盘之前。
  for (const [key, label, pattern] of [['ethnicities', '民族', ethnicIdentifier], ['culturalGroups', '族群', groupIdentifier]]) {
    const list = record[key];
    if (!Array.isArray(list) || list.length > 30) throw new BookEntryError(422, `${label}须为不超过 30 项的列表`);
    list.forEach((id, i) => {
      if (typeof id !== 'string' || !pattern.test(id)) throw new BookEntryError(422, `${label}[${i}] 编号无效：${id}`);
    });
    record[key] = [...new Set(list)];
  }
  return { record, cover, bibliography: bibliographyEntry(input) };
}

async function writeAtomic(target, bytes) {
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target + '.tmp', bytes);
  await rename(target + '.tmp', target);
}

async function exists(target) {
  try { await access(target); return true; } catch { return false; }
}

// 封面落盘：原图进 public/assets，裁切图进 public/library/book-covers，并登记进封面清单。
async function writeCover(publicDir, cover) {
  const originalPath = path.join(publicDir, 'assets', cover.name);
  const cutPath = path.join(publicDir, 'library', 'book-covers', cover.name);
  if (await exists(originalPath) || await exists(cutPath)) throw new BookEntryError(409, `封面文件已存在：${cover.name}`);
  const manifestPath = path.join(publicDir, 'library', 'book-covers', 'manifest.json');
  let manifest = [];
  try { manifest = JSON.parse(await readFile(manifestPath, 'utf8')); } catch { manifest = []; }
  if (!Array.isArray(manifest)) manifest = [];
  const before = JSON.stringify(manifest);
  await writeAtomic(originalPath, cover.original);
  await writeAtomic(cutPath, cover.cut);
  await writeAtomic(manifestPath, JSON.stringify([...new Set([...manifest, cover.name])], null, 2) + '\n');
  return { originalPath, cutPath, manifestPath, manifestBefore: before };
}

async function revertCover({ originalPath, cutPath, manifestPath, manifestBefore }) {
  await rm(originalPath, { force: true });
  await rm(cutPath, { force: true });
  await writeAtomic(manifestPath, manifestBefore + '\n');
}

async function writeBibliography(bibliographyPath, id, entry) {
  if (!Object.keys(entry).length) return null;
  const book = JSON.parse(await readFile(bibliographyPath, 'utf8'));
  if (book[id]) throw new BookEntryError(409, `书目著录已存在：${id}`);
  await writeAtomic(bibliographyPath, JSON.stringify({ ...book, [id]: entry }, null, 2) + '\n');
  return entry;
}

// Queue the check and the write together so two tabs cannot pass the same stale check.
const writes=new WeakMap();
export function createBookEntry(options){
  const previous=writes.get(options.store)||Promise.resolve();
  const pending=previous.then(()=>saveBook(options));
  writes.set(options.store,pending.then(()=>{},()=>{}));
  return pending;
}

async function saveBook({ publicDir, bibliographyPath, input, store, actorId, sectionEdits }) {
  const prepared = prepareBookEntry(input);
  if (prepared.record.id && store.get(prepared.record.id)) throw new BookEntryError(409, `条目编号已存在：${prepared.record.id}`);

  const books=await duplicateIndex({db:store.exportDump(),publicDir,bibliographyPath,sectionEdits:sectionEdits?.()});
  let result;
  try { result=await checkEntry(books,prepared); }
  catch { throw new BookEntryError(422,'封面比对失败，请检查图片能否正常打开'); }
  const reviewed=Array.isArray(input.reviewedBooks)?input.reviewedBooks:[];
  if(result.matches.some(match=>!reviewed.includes(match.id))){
    const error=new BookEntryError(409,'可能已收录，请先核对书目');
    error.matches=result.matches;
    throw error;
  }

  let written = null;
  let record = null;
  try {
    if (prepared.cover) written = await writeCover(publicDir, prepared.cover);
    record = store.createBook({ ...prepared.record, media: prepared.cover ? [{ path: '/assets/' + prepared.cover.name, role: 'source', label: '封面' }] : [] }, actorId);
  } catch (error) {
    if (written) await revertCover(written);
    throw error;
  }
  try {
    const bibliography = await writeBibliography(bibliographyPath, record.id, prepared.bibliography);
    return { record, bibliography, cover: prepared.cover ? { name: prepared.cover.name, anchors: prepared.cover.anchors } : null };
  } catch (error) {
    throw new BookEntryError(error.status || 500, `条目已建但书目著录写入失败：${error.message}`);
  }
}
