import { randomUUID, createHash } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync, mkdirSync, unlinkSync, lstatSync } from 'node:fs';
import path from 'node:path';
import { PAGE_TYPES, PAGE_CATEGORIES, PAGE_STATUSES } from '../public/library/admin-page-fields.js';

export const ADMIN_PAGE_FILE_LIMIT = 8 * 1024 * 1024;
export const ADMIN_PAGE_FILES_URL = '/api/admin/page-workspace/files/';
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const PAGE_ROOTS = new Set(['asset', 'assets', 'record', 'research', 'atlas', 'culture', 'region', 'regions', 'ethnic', 'topic', 'calendar', 'technique', 'techniques']);
const FIELDS = ['title', 'type', 'category', 'status', 'tags', 'sourceUrl', 'excerpt', 'notes', 'uncertainties', 'attachments', 'links', 'collectedAt', 'imageUrls'];
const evidenceFields = ['title', 'sourceUrl', 'excerpt', 'attachments', 'imageUrls'];
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const FILE_TYPES = {
  'image/png': ['.png'], 'image/jpeg': ['.jpg', '.jpeg'], 'image/gif': ['.gif'],
  'image/webp': ['.webp'], 'application/pdf': ['.pdf'], 'text/plain': ['.txt'],
};

export class AdminPageError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = 'AdminPageError';
    this.status = status;
  }
}

function assert(condition, message) {
  if (!condition) throw new AdminPageError(message);
}

function object(value, keys) {
  assert(value && typeof value === 'object' && !Array.isArray(value), '请求数据必须是对象');
  assert(Object.keys(value).every(key => keys.includes(key)), '含有未知或不可修改的字段');
}

function text(value, field, max, trim = false) {
  assert(typeof value === 'string' && value.isWellFormed(), `${field} 必须是有效字符串`);
  const result = trim ? value.trim() : value;
  assert(result.length <= max, `${field} 超过长度上限 ${max}`);
  return result;
}

function isPageId(id) {
  if (typeof id !== 'string' || id.length > 1024 || !id.startsWith('#/')) return false;
  const parts = id.slice(2).split('/');
  if (!PAGE_ROOTS.has(parts[0])) return false;
  try {
    return parts.every(part => {
      const decoded = decodeURIComponent(part);
      return decoded.trim() && !['.', '..'].includes(decoded) && /^[\p{L}\p{N}\p{M} _~.!'()*-]+$/u.test(decoded);
    });
  } catch { return false; }
}

const isDraftId = id => typeof id === 'string' && id.startsWith('draft:') && UUID.test(id.slice(6));
const sameId = (a, b) => decodeURIComponent(a) === decodeURIComponent(b);

function fileName(name, mime) {
  name = text(name, 'name', 200, true);
  assert(name && !/[\u0000-\u001f\u007f/\\:]/.test(name), '附件名称无效');
  assert(Object.hasOwn(FILE_TYPES, mime) && FILE_TYPES[mime].includes(path.extname(name).toLowerCase()), '附件扩展名与 MIME 类型不匹配');
  return name;
}

function validMagic(bytes, mime) {
  switch (mime) {
    case 'image/png':
      return bytes.length >= 33 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
        bytes.readUInt32BE(8) === 13 && bytes.toString('ascii', 12, 16) === 'IHDR' && bytes.readUInt32BE(16) > 0 && bytes.readUInt32BE(20) > 0;
    case 'image/jpeg':
      return bytes.length >= 4 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    case 'image/gif':
      return bytes.length >= 13 && ['GIF87a', 'GIF89a'].includes(bytes.toString('ascii', 0, 6)) && bytes.readUInt16LE(6) > 0 && bytes.readUInt16LE(8) > 0;
    case 'image/webp':
      return bytes.length >= 20 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.readUInt32LE(4) + 8 === bytes.length &&
        bytes.toString('ascii', 8, 12) === 'WEBP' && ['VP8 ', 'VP8L', 'VP8X'].includes(bytes.toString('ascii', 12, 16));
    case 'application/pdf':
      return /^%PDF-[12]\.\d[\r\n]/.test(bytes.subarray(0, 9).toString('ascii')) && /%%EOF\s*$/.test(bytes.subarray(-1024).toString('ascii'));
    case 'text/plain': {
      try {
        const value = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        // TXT is served as an attachment, but do not accept renamed markup or executable scripts.
        return !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value) &&
          !/<\s*[!?/]?\s*[a-z][\w:-]*\b[^>]*>/i.test(value) && !/^\s*#!/.test(value);
      } catch { return false; }
    }
    default: return false;
  }
}

function atomicWrite(file, contents) {
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporary, contents, { flag: 'wx', mode: 0o600 });
    renameSync(temporary, file);
  } finally {
    try { unlinkSync(temporary); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
}

// Private research never enters the public record export or media directory.
export function createAdminPageStore(accountFile) {
  const directory = path.dirname(path.resolve(accountFile));
  const dataFile = path.join(directory, 'admin-page-workspace.json');
  const filesDirectory = path.join(directory, 'admin-page-files');
  let db;
  try {
    db = JSON.parse(readFileSync(dataFile, 'utf8'));
    if (db?.version !== 1 || !Array.isArray(db.items) || !Array.isArray(db.files)) throw new Error('私有工作区数据格式无效');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    db = { version: 1, items: [], files: [] };
  }

  function persist(next) {
    mkdirSync(directory, { recursive: true });
    atomicWrite(dataFile, JSON.stringify(next, null, 2) + '\n');
    db = next; // A failed write must not advance revisions or publish file metadata.
  }

  function uploadedFile(id) {
    assert(typeof id === 'string' && UUID.test(id), '附件编号无效');
    const file = db.files.find(item => item.id === id);
    if (!file) throw new AdminPageError('附件不存在', 404);
    const target = path.join(filesDirectory, id);
    try {
      const stat = lstatSync(target);
      if (!stat.isFile() || stat.size !== file.size) throw new Error('附件文件无效');
    } catch { throw new AdminPageError('附件不存在', 404); }
    return { file, target };
  }

  function attachments(value) {
    assert(Array.isArray(value), 'attachments 必须是数组');
    const seen = new Set();
    return value.map(reference => {
      object(reference, ['id', 'name', 'mime', 'size', 'url']);
      let file;
      try { ({ file } = uploadedFile(reference.id)); }
      catch (error) { if (error instanceof AdminPageError) throw new AdminPageError(error.message); throw error; }
      assert(!seen.has(file.id), '附件重复');
      seen.add(file.id);
      assert(Object.keys(reference).every(key => reference[key] === file[key]), '附件元数据不能修改');
      return { ...file };
    });
  }

  function normalize(input, id) {
    const result = { ...input };
    result.title = text(input.title, 'title', 120, true);
    assert(!isDraftId(id) || result.title, '草稿标题不能为空');
    result.type = text(input.type, 'type', 40, true);
    result.category = text(input.category, 'category', 40, true);
    assert(!result.type || PAGE_TYPES.includes(result.type), 'type 不在可选范围');
    assert(!result.category || (PAGE_TYPES.includes(result.type) && PAGE_CATEGORIES[result.type].includes(result.category)), 'category 与 type 不匹配');
    assert(PAGE_STATUSES.includes(input.status), 'status 不在可选范围');
    assert(Array.isArray(input.tags) && input.tags.length <= 30, 'tags 最多 30 项');
    result.tags = [...new Set(input.tags.map(tag => {
      const value = text(tag, 'tag', 40, true);
      assert(value, 'tag 不能为空');
      return value;
    }))];
    result.sourceUrl = text(input.sourceUrl, 'sourceUrl', 4096, true);
    if (result.sourceUrl) {
      let parsed;
      try { parsed = new URL(result.sourceUrl); } catch { /* Rejected below. */ }
      assert(parsed && ['http:', 'https:'].includes(parsed.protocol) && !/[\u0000-\u0020\u007f]/.test(result.sourceUrl), 'sourceUrl 仅允许有效 http/https 网址');
    }
    for (const field of ['excerpt', 'notes', 'uncertainties']) result[field] = text(input[field], field, 40000);
    result.collectedAt = text(input.collectedAt ?? '', '采集日期', 10);
    if (result.collectedAt) {
      const date = new Date(result.collectedAt + 'T00:00:00Z');
      assert(/^\d{4}-\d{2}-\d{2}$/.test(result.collectedAt) && Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === result.collectedAt, '采集日期必须是有效的 YYYY-MM-DD 日期');
    }
    assert(Array.isArray(input.imageUrls ?? []) && (input.imageUrls || []).length <= 4, '图片网址最多 4 项');
    result.imageUrls = [...new Set((input.imageUrls || []).map(value => {
      const url = text(value, '图片网址', 4096, true);
      assert(/^https?:\/\//i.test(url) && URL.canParse(url), '图片网址须为 http/https');
      return url;
    }))];
    result.attachments = attachments(input.attachments);
    assert(Array.isArray(input.links), 'links 必须是数组');
    result.links = input.links.map(link => {
      object(link, ['target', 'label']);
      assert(isPageId(link.target) || (isDraftId(link.target) && db.items.some(item => item.id === link.target)), '关系目标不是合法站内页面或现存草稿');
      assert(!sameId(link.target, id), '不能关联自身');
      return { target: link.target, label: text(link.label, '关系标签', 80, true) };
    });
    return result;
  }

  const empty = () => ({ title: '', type: '', category: '', status: PAGE_STATUSES[0], tags: [], sourceUrl: '', excerpt: '', notes: '', uncertainties: '', attachments: [], links: [], collectedAt: '', imageUrls: [] });

  return {
    list() { return structuredClone(db.items); },
    importEntries(entries, sourceName) {
      sourceName = text(sourceName, '采集表标识', 120, true);
      assert(sourceName, '请填写稳定的采集表标识');
      assert(Array.isArray(entries) && entries.length <= 1000, '每次最多导入 1000 行');
      const next = structuredClone(db);
      const seen = new Set();
      const result = {created: 0, updated: 0, unchanged: 0, conflicts: []};
      for (const {externalId, ...fields} of entries) {
        object(fields, FIELDS);
        const key = digest([sourceName, externalId || [fields.sourceUrl, fields.title]]);
        assert(!seen.has(key), '表格有重复记录标识，请填写不同的记录ID');
        seen.add(key);
        const index = next.items.findIndex(item => item.intake?.key === key);
        const existing = next.items[index];
        const id = existing?.id || 'draft:' + randomUUID();
        const original = normalize({...empty(), ...fields}, id);
        assert(original.collectedAt, '导入资料必须有采集日期');
        const hash = digest(original);
        if (existing?.intake.hash === hash) { result.unchanged++; continue; }
        const updated = existing ? {...existing} : {...original};
        if (existing) {
          for (const key of FIELDS) {
            if (JSON.stringify(existing[key]) === JSON.stringify(existing.intake.original[key])) updated[key] = original[key];
            else if (JSON.stringify(original[key]) !== JSON.stringify(existing.intake.original[key])) result.conflicts.push({title: existing.title, field: key});
          }
        }
        const item = {...updated, id, revision: (existing?.revision || 0) + 1, updatedAt: new Date().toISOString(),
          intake: {key, sourceName, externalId: externalId || '', hash, original},
          ai: {...existing?.ai, state: 'pending', error: existing ? '采集表内容更新，等待重新整理' : ''}};
        if (existing) { next.items[index] = item; result.updated++; }
        else { next.items.push(item); result.created++; }
      }
      if (result.created || result.updated) persist(next);
      return result;
    },
    saveAi(id, revision, ai) {
      const existing = db.items.find(item => item.id === id);
      if (!existing) throw new AdminPageError('资料不存在', 404);
      const result = existing.revision === revision ? ai : {...existing.ai, state: 'pending', error: '处理期间资料有修改，请重新整理；旧结果未采用'};
      const item = {...existing, ai: result, revision: existing.revision + 1, updatedAt: new Date().toISOString()};
      persist({...db, items: db.items.map(row => row.id === id ? item : row)});
      return structuredClone(item);
    },
    create(input) {
      object(input, FIELDS);
      const id = 'draft:' + randomUUID();
      const item = { ...normalize({ ...empty(), ...input }, id), id, revision: 1, updatedAt: new Date().toISOString() };
      persist({ ...db, items: [...db.items, item] });
      return structuredClone(item);
    },
    patch(input) {
      object(input, ['items']);
      assert(Array.isArray(input.items) && input.items.length > 0 && input.items.length <= 100, 'items 必须包含 1 至 100 项');
      const seen = new Set();
      const updatedAt = new Date().toISOString();
      const items = input.items.map(change => {
        object(change, ['id', 'revision', ...FIELDS]);
        const { id, revision, ...fields } = change;
        assert(isPageId(id) || isDraftId(id), '页面编号无效');
        assert(!seen.has(decodeURIComponent(id)), '批量操作不能重复同一页面');
        seen.add(decodeURIComponent(id));
        const existing = db.items.find(item => item.id === id);
        assert(existing || !isDraftId(id), '草稿不存在');
        assert(Number.isSafeInteger(revision) && revision >= 0 && revision < Number.MAX_SAFE_INTEGER, 'revision 无效');
        if (revision !== (existing?.revision ?? 0)) throw new AdminPageError('页面已被修改，请刷新后重试', 409);
        const item = { ...normalize({ ...(existing || empty()), ...fields }, id), id, revision: revision + 1, updatedAt };
        if (existing?.ai && evidenceFields.some(key => JSON.stringify(item[key]) !== JSON.stringify(existing[key]))) {
          item.ai = {...existing.ai, state: 'pending', error: '来源资料已修改，需重新处理'};
        }
        return item;
      });
      const replacements = new Map(items.map(item => [item.id, item]));
      const next = db.items.map(item => {
        const replacement = replacements.get(item.id);
        replacements.delete(item.id);
        return replacement || item;
      });
      persist({ ...db, items: [...next, ...replacements.values()] });
      return structuredClone(items);
    },
    upload(input) {
      object(input, ['name', 'mime', 'base64']);
      assert(typeof input.mime === 'string', 'mime 必须是字符串');
      const name = fileName(input.name, input.mime);
      assert(typeof input.base64 === 'string' && input.base64.length > 0 && input.base64.length <= Math.ceil(ADMIN_PAGE_FILE_LIMIT / 3) * 4 &&
        input.base64.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(input.base64), 'base64 无效或附件超过 8 MiB');
      const bytes = Buffer.from(input.base64, 'base64');
      assert(bytes.length > 0 && bytes.length <= ADMIN_PAGE_FILE_LIMIT && bytes.toString('base64') === input.base64, 'base64 无效或附件超过 8 MiB');
      assert(validMagic(bytes, input.mime), '附件内容与 MIME 类型不匹配，或不是安全 UTF-8 TXT');
      const id = randomUUID();
      const file = { id, name, mime: input.mime, size: bytes.length, url: ADMIN_PAGE_FILES_URL + id };
      mkdirSync(filesDirectory, { recursive: true });
      const target = path.join(filesDirectory, id);
      atomicWrite(target, bytes);
      try { persist({ ...db, files: [...db.files, file] }); }
      catch (error) {
        try { unlinkSync(target); } catch { /* Unindexed files are never served. */ }
        throw error;
      }
      return { ...file };
    },
    download(id) {
      const { file, target } = uploadedFile(id);
      return { file: { ...file }, bytes: readFileSync(target) };
    },
  };
}
