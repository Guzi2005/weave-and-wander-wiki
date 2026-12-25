const DASHES = /[\u2010-\u2015\u2212\u2043\uFE58\uFE63\u30FC\uFF0D]/g;
const ISBN_CANDIDATE = /(?<!\d)(?<!\d-)(?:97[89](?:[\s-]*\d){10}|\d(?:[\s-]*\d){8}[\s-]*[\dXx])(?!\d)(?!-\d)/gi;

function normalize(value) {
  return value.normalize('NFKC').replace(DASHES, '-');
}

function isbn13CheckDigit(first12) {
  let sum = 0;
  for (let i = 0; i < 12; i += 1) {
    sum += (first12.charCodeAt(i) - 48) * (i % 2 === 0 ? 1 : 3);
  }
  return String((10 - (sum % 10)) % 10);
}

export function validISBN(value){
  const digits=String(value).replace(/[-\s]/g,'').toUpperCase();
  if(/^\d{9}[\dX]$/.test(digits))
    return [...digits].reduce((sum,c,i)=>sum+(10-i)*(c==='X'?10:Number(c)),0)%11===0;
  return /^97[89]\d{10}$/.test(digits)&&
    [...digits].reduce((sum,c,i)=>sum+Number(c)*(i%2?3:1),0)%10===0;
}

/**
 * Extract valid ISBN-13 keys from a string or string array.
 * ISBN-10 values are converted to their 978-prefixed ISBN-13 equivalent.
 */
export function isbnKeys(values = []) {
  const inputs = typeof values === 'string'
    ? [values]
    : Array.isArray(values) ? values : [];
  const seen = new Set();

  for (const value of inputs) {
    if (typeof value !== 'string') continue;
    const text = normalize(value);
    for (const [raw] of text.matchAll(ISBN_CANDIDATE)) {
      const key = raw.replace(/[\s-]/g, '').toUpperCase();
      if (!validISBN(key)) continue;
      const body = '978' + key.slice(0, 9);
      seen.add(key.length === 10 ? body + isbn13CheckDigit(body) : key);
    }
  }
  return [...seen];
}
