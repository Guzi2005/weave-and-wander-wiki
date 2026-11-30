function folio(value) {
  const text = String(value).trim();
  const numeric = /^(?:p\.?\s*)?(\d+)$/i.exec(text);
  return numeric ? 'p' + numeric[1] : text;
}

export function formatBookPages(pages) {
  if (pages == null) return '';
  const parts = Array.isArray(pages) ? pages : String(pages).split(/\s*[-–—~至]\s*/u);
  return [...new Set(parts.map(folio).filter(Boolean))].join('–');
}

// Keep unnumbered headings intact, including titles that end in a year.
export function parseContentsLine(line) {
  if (line && typeof line === 'object') return {title:line.title || '',pages:line.pages ?? line.page};
  const text = String(line || '').trim();
  const match = /^(.*?)\s*(?:[·…]+|\.{2,}|\s+(?=p)|(?=第\s*\d+\s*页))\s*(?:第\s*)?(p?\.?\s*\d+(?:\s*[-–—至]\s*p?\.?\s*\d+)?)\s*页?$/iu.exec(text);
  return match ? {title:match[1].trim(),pages:match[2]} : {title:text};
}
