import {glosses} from './glossary.js';
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

const weaveNames=['Силянка','Ґердан'];
export const weaveTitle=weaveNames.join(' & ')+'编辑器';

export function verifiedName(text,lang){
  const term=glosses.get(text);
  if(!term||lang?.split('-')[0]!==term.lang)return null;
  return wordGloss(text,term.english,lang);
}

export function wordGloss(base,english,language='uk'){
  return `<ruby class="word-gloss" lang="${escapeHTML(language)}"><span>${escapeHTML(base)}</span><rt lang="en">${escapeHTML(english)}</rt></ruby>`;
}

export function weaveTitleHTML() {
  return weaveNames
    .map(name=>verifiedName(name,'uk'))
    .join(' &amp; ') + '&#8239;编辑器';
}
