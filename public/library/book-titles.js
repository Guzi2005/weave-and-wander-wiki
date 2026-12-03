const historicalTitles = new Map([
  ['中国彝族服饰：楚雄彝族自治州博物馆馆藏服饰（The Yi Nationality’s Costumes）', {
    chinese:'中国彝族服饰', foreign:'The Yi Nationality’s Costumes and Ornaments of China',
    subtitle:'楚雄彝族自治州博物馆馆藏服饰', language:'zh'
  }],
  ['东方服饰研究 - Oriental Costume Studies', {
    chinese:'东方服饰研究', foreign:'Oriental Costume Studies', language:'zh'
  }]
]);

export function normalizeBookTitle(record) {
  if (!record.title || !(/^WW-BIB-/.test(record.id) || record.tagIds?.some(id=>id.startsWith('book-format-')) ||
      ['costume_books','bibliography'].includes(record.collection_id))) return record;
  let titles = historicalTitles.get(record.title);
  if (!titles && record.bookTitles && [record.bookTitles.chinese, record.bookTitles.foreign].includes(record.title)) return record;
  if (!titles) {
    const language = record.source?.language || record.language || record.notes?.match(/^(?:语言|语种)[：:]\s*(.+)$/m)?.[1];
    const match = /^(.*?)\s+(?:=|＝|[-–—])\s+(.+)$|^(.+?)[（(]([^()（）]+)[）)]$/u.exec(record.title);
    if (!language || !match) return record;
    const [first,second] = (match[1] ? match.slice(1,3) : match.slice(3)).map(s=>s.trim());
    const chinese = s => /\p{Script=Han}/u.test(s) && !/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(s);
    const foreign = s => /^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}]/u.test(s) && /\s+\p{L}/u.test(s) && !chinese(s);
    if (!(chinese(first) && foreign(second) || foreign(first) && chinese(second))) return record;
    titles = {chinese:chinese(first)?first:second,foreign:foreign(first)?first:second,language};
  }
  const primary = /^(?:zh\b|chi\b|zho\b|chinese|中文|汉语|漢語|简体|繁体)/i.test(titles.language) ? titles.chinese : titles.foreign;
  return {...record, title:primary || record.title, bookTitles:titles};
}

export function normalizeLibraryBookTitles(db) {
  db.records = db.records.map(normalizeBookTitle);
  const byId = new Map(db.records.map(record=>[record.id,record]));
  for (const [id,row] of Object.entries(db.library?.records || {})) {
    const normalized = normalizeBookTitle({...row,id});
    if (normalized.title !== row.title) {
      row.title = normalized.title;
      const base = byId.get(id);
      if (base && !base.bookTitles) base.bookTitles = normalized.bookTitles;
    }
  }
}
