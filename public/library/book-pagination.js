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

// A printed folio (e.g. p9) need not match the PDF viewer's page index.
export function pdfLocation(source, requested=''){
  if(!/^https?:\/\//i.test(source?.url||''))return '';
  let url;
  try{url=new URL(source.url)}catch{return ''}
  if(!/\.pdf$/i.test(url.pathname))return '';
  const params=new URLSearchParams(url.hash.slice(1));
  const label=String(source.pages??source.page??'');
  const first=label.match(/PDF\s*(?:第|p\.?)?\s*([1-9]\d*)/i)?.[1];
  const page=[requested,source.pdfPage,params.get('page'),first].find(v=>/^[1-9]\d{0,6}$/.test(v));
  return page?String(page):'';
}

export function locatedPDF(source,requested){
  const page=pdfLocation(source,requested);
  if(!page)return '';
  const url=new URL(source.url);
  const params=new URLSearchParams(url.hash.slice(1));
  if(!params.has('page')&&url.hash&&!url.hash.includes('='))return '';
  params.set('page',page);
  url.hash=params.toString();
  return url.href;
}
