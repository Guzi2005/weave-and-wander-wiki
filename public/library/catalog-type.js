const escape = text => String(text ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const word = "\\p{Script=Latin}[\\p{Script=Latin}\\p{M}]*";
const latinRuns = new RegExp(word + "(?:[ ’'‐‑-]+" + word + ")*", 'gu');

function latinRun(text, lang) {
  return '<span class="catalog-latin" lang="'+escape(lang)+'">'+escape(text)+'</span>';
}

// Format only verified accession numbers already present as a title segment.
export function splitAccession(title,accession){
  if(!accession||!title)return {title};
  if(title.startsWith(accession+' · '))return {title:title.slice(accession.length+3),accession};
  const parts=title.split(' · ');
  if(parts[0]===accession||parts.at(-1)===accession)
    return {title:parts.filter(p=>p!==accession).join(' · '),accession};
  return {title};
}
export const accessionHTML=value=>value?'<bdi class="ap-accession" aria-label="馆藏号 '+escape(value)+'">'+escape(value)+'</bdi> ':'';
export function objectTitle(title,accession,names){
  const split=splitAccession(title,accession);
  return accessionHTML(split.accession)+catalogText(split.title,names);
}

// Apply spacing inside a word group, leaving adjacent punctuation and other scripts alone.
export function languageRun(text, lang) {
  if (!lang) return escape(text);
  const value = String(text ?? '');
  if (!/^(?:en|und|zxx)(?:-|$)/i.test(lang) && /\p{Script=Latin}/u.test(value)) {
    let locale;
    try { locale = new Intl.Locale(lang); } catch { return escape(text); }
    const script = locale.maximize().script;
    const transcribed = script === 'Cyrl' && !locale.script;
    if (script === 'Latn' || transcribed) {
      const parts = Array.from(value.matchAll(latinRuns));
      if (parts.length === 1 && parts[0][0] === value) return latinRun(value, lang);
      let last = 0, html = '';
      for (const m of parts) {
        html += escape(value.slice(last, m.index)) + latinRun(m[0], lang);
        last = m.index + m[0].length;
      }
      return '<span lang="'+escape(lang)+'">'+html+escape(value.slice(last))+'</span>';
    }
  }
  return '<span lang="'+escape(lang)+'">'+escape(value)+'</span>';
}

// Names in untagged Chinese prose are matched against catalogued spellings, never guessed from accents.
const terms = new Map(['Kupiškio','Biržų','Sėla','Zanavykų','Santaka'].map(name=>[name,'lt']));
let matcher;
export function indexNativeNames(names = []) {
  if (!Array.isArray(names)) return;
  for (const name of names) {
    const {lang,text} = name || {};
    if (typeof lang !== 'string' || typeof text !== 'string' || /^en(?:-|$)/i.test(lang) || !/^\p{Script=Latin}[\p{Script=Latin}\p{M} ’'‐‑-]*$/u.test(text)) continue;
    if (!terms.has(text)) { terms.set(text,lang); matcher = undefined; }
  }
}
export function catalogText(text, names, sourceTerms) {
  if (names) indexNativeNames(names);
  const value = String(text ?? '');
  if (terms.has(value)) return languageRun(value,terms.get(value));
  if (!/\p{Script=Latin}/u.test(value)) return escape(value);
  // A source can identify names embedded in another language, e.g. Polish regions in an English index.
  if (sourceTerms) {
    const local = new Map(Object.entries(sourceTerms).flatMap(([lang,words])=>words.map(word=>[word,lang])));
    return markTerms(value,local,termPattern(local));
  }
  if (!/\p{Script=Han}/u.test(value)) return escape(value);
  matcher ??= termPattern(terms);
  return markTerms(value,terms,matcher);
}
function termPattern(dictionary) {
  const words=[...dictionary.keys()].sort((a,b)=>b.length-a.length).map(word=>word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  return new RegExp('(?<![\\p{Script=Latin}\\p{M}0-9_])(?:'+words.join('|')+')(?![\\p{Script=Latin}\\p{M}0-9_])','gu');
}
function markTerms(value,dictionary,pattern) {
  let last=0, html='';
  for (const m of value.matchAll(pattern)) {
    html += escape(value.slice(last,m.index))+languageRun(m[0],dictionary.get(m[0]));
    last=m.index+m[0].length;
  }
  return html+escape(value.slice(last));
}
