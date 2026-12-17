const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

const weaveNames = [
  ['Силянка', 'Sylianka'],
  ['Ґердан', 'Gerdan'],
];

export const weaveTitle = weaveNames.map(([base]) => base).join(' & ') + '编辑器';

// Distribute the short transliterations across their base word even in
// browsers that do not justify Latin letters inside ruby annotations.
const spaced = text => Array.from(String(text??''),c=>`<span>${escapeHTML(c)}</span>`).join('');

export function wordGloss(base,english,language='uk'){
  return `<ruby class="word-gloss" lang="${escapeHTML(language)}"><span>${spaced(base)}</span><rt lang="en">${spaced(english)}</rt></ruby>`;
}

export function weaveTitleHTML() {
  return weaveNames
    .map(([base, gloss]) => wordGloss(base,gloss))
    .join(' &amp; ') + '编辑器';
}
