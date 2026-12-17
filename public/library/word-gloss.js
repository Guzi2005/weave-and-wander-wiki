const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

const weaveNames = [
  ['Силянка', 'Sylianka'],
  ['Ґердан', 'Gerdan'],
];

export const weaveTitle = weaveNames.map(([base]) => base).join(' & ') + '编辑器';

export function wordGloss(base,english,language='uk'){
  return `<ruby lang="${escapeHTML(language)}">${escapeHTML(base)}<rt lang="en">${escapeHTML(english)}</rt></ruby>`;
}

export function weaveTitleHTML() {
  return weaveNames
    .map(([base, gloss]) => wordGloss(base,gloss))
    .join(' &amp; ') + '编辑器';
}
