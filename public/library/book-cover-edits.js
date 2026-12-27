import { isBookRecord } from './book-subjects.js';

import coverManifest from './book-covers/manifest.json' with {type:'json'};
const correctedCovers=new Set(['zotero-nf7j6m6m.webp', 'zotero-5ab8bgiw.webp', 'zotero-4yarlc59.webp', 'zotero-k5cvd82b.webp', 'zotero-r7keq75d.webp', 'zotero-qkndbsjz.webp', 'zotero-irde7we2.webp', 'zotero-er5zagnq.webp', 'zotero-mfr4fmwn.webp', 'zotero-47ahrdej.webp', 'book-20000-years-of-fashion.webp', 'zotero-vudxxqim.webp', 'zotero-g96netve.webp', 'zotero-qffxhelu.webp', ...coverManifest]);
export function bookCoverPath(record){
  const path=record.media?.[0]?.path;
  const name=path?.split('/').pop();
  return !record.editedCover&&correctedCovers.has(name)?'/library/book-covers/'+name:path;
}

export const coverKey = id => 'book-cover:' + id;

// Only accept paths issued by the local or hosted media API.
const media = path => typeof path === 'string' && /^\/media\/[a-z0-9_-]+\.webp$/i.test(path);
export function savedCover(row) {
  if (!row) return null;
  try {
    const [change] = JSON.parse(row.changes);
    if (change[1] !== 'cover') return null;
    const value = JSON.parse(change[2]);
    if (!media(value.cutout)) delete value.cutout;
    return media(value.path) && media(value.original) ? value : null;
  } catch { return null; }
}

export function applyBookCovers(records, rows) {
  const edits = new Map(rows.filter(r=>r.id.startsWith('book-cover:')).map(r=>[r.id, savedCover(r)]));
  for (const book of records) {
    const saved = edits.get(coverKey(book.id));
    if (!isBookRecord(book)) continue;
    // Both original cover keys keep their own revisions, crops and source files.
    if(book.media?.some(m=>m.coverId)){
      book.media=book.media.map(image=>{
        const edit=image.coverId&&edits.get(coverKey(image.coverId));
        return edit?{...image,path:edit.path,rawPath:image.rawPath||image.path,original:edit.original,
          label:edit.note||image.label}:image;
      });
    }
    if (!saved) {
      const path=bookCoverPath(book);
      if(path && path!==book.media[0].path)book._previewCover=book.thumbnail=path;
      continue;
    }
    book._previewCover = saved.path;
    book.thumbnail = saved.path;
    const first={path:saved.path, role:'source', label:'封面'};
    if(book.media?.some(m=>m.coverId))Object.assign(first,{rawPath:book.media[0].rawPath||book.media[0].path,original:saved.original});
    book.media = [first, ...(book.media || []).slice(1)];
    book.editedCover = true;
    book.coverNote = saved.note || '';
    delete book.coverSource;
    delete book.faceRatio;
  }
}
