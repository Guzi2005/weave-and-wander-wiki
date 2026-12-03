import {canonicalBookId,canonicalBookRoute} from '../public/library/book-identifiers.js';

// Migrate the in-memory snapshot, including keys in library.records, before applying
// supplements. An ordinary user save persists the snapshot through the store's atomic write.
export function normalizeImportedBookIds(db) {
  const legacy=db.records.filter(row=>canonicalBookId(row.id)!==row.id);
  if(!legacy.length)return;
  const ids=new Set(db.records.map(row=>canonicalBookId(row.id)));
  if(ids.size!==db.records.length)throw new Error('图书编号重复，无法合并书目');

  function translate(value) {
    if(typeof value==='string'){
      if(value.startsWith('#/'))return canonicalBookRoute(value);
      return canonicalBookId(value);
    }
    if(value && typeof value==='object'){
      for(const [key,child] of Object.entries(value)){
        const id=canonicalBookId(key);
        if(id!==key){
          if(Object.hasOwn(value,id))throw new Error('图书关联键重复：'+id);
          delete value[key];
        }
        value[id]=translate(child);
      }
    }
    return value;
  }
  translate(db);
}
