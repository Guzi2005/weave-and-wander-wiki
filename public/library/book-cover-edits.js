import { isBookRecord } from './book-subjects.js';

export const coverKey = id => 'book-cover:' + id;

// Only accept paths issued by the local or hosted media API.
const media = path => typeof path === 'string' && /^\/media\/[a-z0-9_-]+\.webp$/i.test(path);
export function savedCover(row) {
  if (!row) return null;
  try {
    const [change] = JSON.parse(row.changes);
    if (change[1] !== 'cover') return null;
    const value = JSON.parse(change[2]);
    return media(value.path) && media(value.original) ? value : null;
  } catch { return null; }
}

export function applyBookCovers(records, rows) {
  const edits = new Map(rows.filter(r=>r.id.startsWith('book-cover:')).map(r=>[r.id, savedCover(r)]));
  for (const book of records) {
    const saved = edits.get(coverKey(book.id));
    if (!saved || !isBookRecord(book)) continue;
    book.thumbnail = saved.path;
    book.media = [{path:saved.path, role:'source', label:'封面'}, ...(book.media || []).slice(1)];
    book.editedCover = true;
    book.coverNote = saved.note || '';
    delete book.coverSource;
    delete book.faceRatio;
  }
}
