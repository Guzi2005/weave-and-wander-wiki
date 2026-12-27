export const SHELF_KEY = 'ww.workshop.shelf.v1';
export const SHELF_LIMIT = 4 * 1024 * 1024;

const MAX_ENTRIES = 40;
const MAX_NAME_LENGTH = 100;
const KINDS = new Set(['palette', 'drawing']);
const STORAGE_UNAVAILABLE = '本地存储不可用，无法访问工坊缓存。请检查浏览器隐私设置，或换用支持 localStorage 的环境。';
const READ_UNAVAILABLE = '本地存储不可用，无法读取工坊缓存。请检查浏览器隐私设置后重试。';
const WRITE_UNAVAILABLE = '本地存储不可用或空间不足（可能超过 4 MiB 容量上限），无法保存工坊缓存，本次更改未写入。';
const CORRUPT_DATA = '工坊缓存数据损坏，原有内容已保留。请先备份浏览器数据，再修复缓存。';
const QUOTA_EXCEEDED = '工坊缓存已超过 4 MiB 容量上限，本次更改未保存。';
const ENTRY_LIMIT = `工坊作品数量已达 ${MAX_ENTRIES} 件上限，请先删除旧作品。`;
const INVALID_KIND = '作品类型只能是 palette 或 drawing。';
const INVALID_NAME = '作品名称必须是文本。';
const EMPTY_NAME = '作品名称不能为空。';
const LONG_NAME = `作品名称不能超过 ${MAX_NAME_LENGTH} 个字符。`;
const INVALID_ID = '作品 ID 必须是非空文本。';
const INVALID_PAYLOAD = '作品内容必须是可序列化为 JSON 的数据。';
const INVALID_INPUT = '作品数据格式不正确，需要提供 kind、name 和 payload。';

const textEncoder = typeof TextEncoder === 'function' ? new TextEncoder() : null;

function utf8Length(text) {
  if (textEncoder) return textEncoder.encode(text).byteLength;
  if (typeof Buffer !== 'undefined') return Buffer.byteLength(text, 'utf8');
  let bytes = 0;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff
      && index + 1 < text.length
      && text.charCodeAt(index + 1) >= 0xdc00
      && text.charCodeAt(index + 1) <= 0xdfff) {
      bytes += 4;
      index += 1;
    } else bytes += 3;
  }
  return bytes;
}

function defaultStorage() {
  try {
    if(typeof window==='undefined')return globalThis.localStorage;
    // Same-origin embedded editors and the bundled app share the active scope.
    const host=window.parent.location.origin===location.origin?window.parent:window;
    return {
      getItem:key=>localStorage.getItem(host.wwShelfKey||key),
      setItem(key,value){
        localStorage.setItem(host.wwShelfKey||key,value);
        host.dispatchEvent(new Event('ww-shelf-write'));
      }
    };
  } catch {
    throw new Error(STORAGE_UNAVAILABLE);
  }
}

function assertStorage(storage) {
  if (!storage) throw new Error(STORAGE_UNAVAILABLE);
  try {
    if (typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function') {
      throw new Error(STORAGE_UNAVAILABLE);
    }
  } catch {
    throw new Error(STORAGE_UNAVAILABLE);
  }
}

function isTimestamp(value) {
  return typeof value === 'string' && value.length > 0 && Number.isFinite(Date.parse(value));
}

export function isStoredEntry(entry) {
  return Boolean(entry)
    && typeof entry === 'object'
    && !Array.isArray(entry)
    && typeof entry.id === 'string'
    && entry.id.trim().length > 0
    && KINDS.has(entry.kind)
    && typeof entry.name === 'string'
    && entry.name.trim().length > 0
    && entry.name.length <= MAX_NAME_LENGTH
    && Object.hasOwn(entry, 'payload')
    && isTimestamp(entry.createdAt)
    && isTimestamp(entry.updatedAt);
}

function readShelf(storage) {
  let raw;
  try {
    raw = storage.getItem(SHELF_KEY);
  } catch {
    throw new Error(READ_UNAVAILABLE);
  }
  if (raw === null || raw === undefined) return { entries: [], raw: null };
  if (typeof raw !== 'string') throw new Error(CORRUPT_DATA);

  let entries;
  try {
    entries = JSON.parse(raw);
  } catch {
    throw new Error(CORRUPT_DATA);
  }
  if (!Array.isArray(entries)) throw new Error(CORRUPT_DATA);

  const ids = new Set();
  for (const entry of entries) {
    if (!isStoredEntry(entry) || ids.has(entry.id)) throw new Error(CORRUPT_DATA);
    ids.add(entry.id);
  }
  return { entries, raw };
}

function persist(storage, entries) {
  const serialized = JSON.stringify(entries);
  if (utf8Length(serialized) > SHELF_LIMIT) throw new Error(QUOTA_EXCEEDED);
  try {
    storage.setItem(SHELF_KEY, serialized);
  } catch {
    throw new Error(WRITE_UNAVAILABLE);
  }
}

function cloneJsonValue(value, seen) {
  if (value === null) return null;
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(INVALID_PAYLOAD);
    return Object.is(value, -0) ? 0 : value;
  }
  if (typeof value !== 'object') throw new Error(INVALID_PAYLOAD);
  if (seen.has(value)) throw new Error(INVALID_PAYLOAD);

  seen.add(value);
  try {
    if (Array.isArray(value)) {
      const output = [];
      for (let index = 0; index < value.length; index += 1) {
        output.push(cloneJsonValue(value[index], seen));
      }
      return output;
    }
    if (value instanceof Date) {
      if (Number.isNaN(value.getTime())) throw new Error(INVALID_PAYLOAD);
      return value.toISOString();
    }
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) throw new Error(INVALID_PAYLOAD);
    const output = {};
    for (const key of Object.keys(value)) {
      Object.defineProperty(output, key, {
        value: cloneJsonValue(value[key], seen),
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
    return output;
  } finally {
    seen.delete(value);
  }
}

function clonePayload(payload) {
  try {
    return cloneJsonValue(payload, new WeakSet());
  } catch {
    throw new Error(INVALID_PAYLOAD);
  }
}

function normalizeName(name) {
  if (typeof name !== 'string') throw new Error(INVALID_NAME);
  const normalized = name.trim();
  if (!normalized) throw new Error(EMPTY_NAME);
  if (normalized.length > MAX_NAME_LENGTH) throw new Error(LONG_NAME);
  return normalized;
}

function normalizeId(id) {
  if (typeof id !== 'string') throw new Error(INVALID_ID);
  const normalized = id.trim();
  if (!normalized) throw new Error(INVALID_ID);
  return normalized;
}

let fallbackIdCounter = 0;

function generateId(entries) {
  const ids = new Set(entries.map((entry) => entry.id));
  for (;;) {
    let token;
    try {
      token = globalThis.crypto?.randomUUID?.();
    } catch {
      token = undefined;
    }
    if (typeof token === 'string' && token) {
      const id = `shelf-${token}`;
      if (!ids.has(id)) return id;
    }
    fallbackIdCounter += 1;
    const randomPart = Math.random().toString(36).slice(2, 10);
    const fallbackId = `shelf-${Date.now().toString(36)}-${fallbackIdCounter.toString(36)}-${randomPart}`;
    if (!ids.has(fallbackId)) return fallbackId;
  }
}

function nextUpdatedAt(previous) {
  const now = Date.now();
  const previousTime = Date.parse(previous);
  const time = Number.isFinite(previousTime) && now <= previousTime ? previousTime + 1 : now;
  return new Date(time).toISOString();
}

export function createShelf(storage = defaultStorage()) {
  assertStorage(storage);

  const credits=new Map();
  let editing;
  const record=source=>{
    if(source?.id&&['use','adapt'].includes(source.relation))
      credits.set(JSON.stringify([source.id,source.version,source.relation]),source);
  };
  return {
    begin(id){
      editing=id;credits.clear();
      const entry=this.list().find(item=>item.id===id);
      if(entry?.material)return false;
      for(const source of entry?.sources||[])record(source);
      return true;
    },
    use(row,replace=false){
      if(replace&&row?.material){
        for(const [key,source] of credits){
          if(source.id===row.material.id&&source.relation==='use')credits.delete(key);
        }
      }
      if(row?.material)record(row.material);
      else for(const source of row?.sources||[])record(source);
    },
    restore(incoming) {
      if (!Array.isArray(incoming) || incoming.length > MAX_ENTRIES) throw new Error(INVALID_INPUT);
      let staged = readShelf(storage).raw;
      const temporary = createShelf({getItem:()=>staged,setItem:(_key,value)=>{staged=value;}});
      for (const entry of incoming) temporary.put(entry);
      persist(storage, temporary.list());
    },
    list() {
      return readShelf(storage).entries;
    },

    put(input) {
      if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error(INVALID_INPUT);
      if (!KINDS.has(input.kind)) throw new Error(INVALID_KIND);
      const name = normalizeName(input.name);
      const payload = clonePayload(input.payload);
      const providedId = input.id === undefined || input.id === null ? null : normalizeId(input.id);
      const { entries } = readShelf(storage);
      const existingIndex = providedId === null
        ? -1
        : entries.findIndex((entry) => entry.id === providedId);

      const previous=entries[existingIndex];
      if(previous?.material)throw Error('引用素材为固定版本，请从原作页选择改编。');
      let entry;
      if (existingIndex >= 0) {
        const existing = entries[existingIndex];
        entry = {
          id: existing.id,
          kind: input.kind,
          name,
          payload,
          createdAt: existing.createdAt,
          updatedAt: nextUpdatedAt(existing.updatedAt),
        };
        entries[existingIndex] = entry;
      } else {
        if (entries.length >= MAX_ENTRIES) throw new Error(ENTRY_LIMIT);
        const now = new Date().toISOString();
        entry = {
          id: providedId ?? generateId(entries),
          kind: input.kind,
          name,
          payload,
          createdAt: now,
          updatedAt: now,
        };
        entries.push(entry);
      }

      const combined=new Map(credits);
      if(!previous||previous.id!==editing)for(const source of previous?.sources||[]){
        const key=JSON.stringify([source.id,source.version,source.relation]);
        combined.set(key,source);
      }
      if(input.material)entry.material=input.material;
      const refs=input.sources??[...combined.values()];
      if(Array.isArray(refs)&&refs.length)entry.sources=structuredClone(refs);
      persist(storage, entries);
      return entry;
    },

    remove(id) {
      const target = normalizeId(id);
      const { entries } = readShelf(storage);
      const index = entries.findIndex((entry) => entry.id === target);
      if (index < 0) return false;
      entries.splice(index, 1);
      persist(storage, entries);
      return true;
    },

    usage() {
      const { entries, raw } = readShelf(storage);
      return {
        bytes: raw === null ? 0 : utf8Length(raw),
        limit: SHELF_LIMIT,
        count: entries.length,
      };
    },
  };
}
