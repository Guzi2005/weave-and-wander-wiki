// Small, single-stroke UI icons. Labels remain in the surrounding controls.
const paths={
  needle:'<path d="M2.4 21.5 16.7 4.4c2.4-3 5.5-.8 3 2.2L2.4 21.5Z"/><path d="m16.9 7.2 1.6-1.8M17.8 6.1c-3.5-4-7.8-4.1-9.2-1.5s2.3 4.5.3 6.5c-1.4 1.4-4 .8-5.6-.3"/>',
  'download-model':'<path d="m9 2 7 4-7 4-7-4 7-4Zm-7 4v8l7 4 4-2M9 10v8M16 6v4M18 12v9m-3.5-3.5L18 21l3.5-3.5"/>',
  'download-recipe':'<path d="M13 21H4V3h9l4 4v3M13 3v5h4M7 11h5m-5 4h4M18 12v9m-3.5-3.5L18 21l3.5-3.5"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  'chevron-left':'<path d="m15 5-7 7 7 7"/>',
  'chevron-right':'<path d="m9 5 7 7-7 7"/>',
  all:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  models:'<path d="m12 2 9 5-9 5-9-5 9-5Zm-9 5v10l9 5 9-5V7M12 12v10"/>',
  images:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m4 17 5-5 4 4 3-3 4 4"/>',
  drawings:'<path d="M5 2h10l4 4v16H5zM15 2v5h4M8 11h8M8 15h8M8 19h5"/>',
  motifs:'<path d="m12 2 1.9 5.4 5.2-2.5-2.5 5.2L22 12l-5.4 1.9 2.5 5.2-5.2-2.5L12 22l-1.9-5.4-5.2 2.5 2.5-5.2L2 12l5.4-1.9-2.5-5.2 5.2 2.5z"/>',
  recipes:'<path d="M12 5C9 3 5 3 2 4v15c3-1 7-1 10 1 3-2 7-2 10-1V4c-3-1-7-1-10 1zm0 0v15"/>',
  nodes:'<circle cx="5" cy="12" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 12h5m0 0V5h5m-5 7v7h5"/>',
  files:'<path d="M3 7V5a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-3 3-4 6-4 9s1 6 4 9M12 3c3 3 4 6 4 9s-1 6-4 9"/>',
  map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16"/>',
};
export function lineIcon(name){
  const path=paths[name];
  if(!path)throw new Error(`Unknown line icon: ${name}`);
  return `<svg class="ui-line-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${path}</svg>`;
}

// Category illustrations use the same spot colours as the Wiki masthead.
const blocks={
  all:'<path fill="var(--sage)" d="M0 0h11v11H0zM12 12h12v12H12z"/><path fill="var(--indigo)" d="M12 0h12v11H12z"/><circle cx="5" cy="18" r="5" fill="var(--rust)"/>',
  models:'<path fill="var(--sage)" d="m2 8 10-6 10 6-10 6z"/><path fill="var(--indigo)" d="m2 8 10 6v9L2 17z"/><path fill="var(--line-dark)" d="m12 14 10-6v9l-10 6z"/>',
  images:'<circle cx="17" cy="6" r="4" fill="var(--rust)"/><path fill="var(--sage)" d="M0 22 9 7l12 17H0z"/><path fill="var(--indigo)" d="m10 24 9-12 5 6v6z"/>',
  drawings:'<path fill="var(--sage)" d="m3 3 14-2 5 19-14 3z"/><path fill="var(--paper)" d="m7 6 9-1-3 5 5 5-7 3z"/><path fill="var(--rust)" d="m0 16 8 8H0z"/>',
  motifs:'<path fill="var(--indigo)" d="m12 0 6 6-6 6-6-6zm0 12 6 6-6 6-6-6z"/><path fill="var(--sage)" d="m0 12 6-6 6 6-6 6zm12 0 6-6 6 6-6 6z"/>',
  recipes:'<path fill="var(--indigo)" d="M1 3 12 6v16L1 18z"/><path fill="var(--sage)" d="m12 6 11-3v15l-11 4z"/><path fill="var(--paper)" d="m15 8 6-2v2l-6 2z"/>',
  nodes:'<path d="m4 16 14-11m-14 11 15 3" stroke="var(--sage)" stroke-width="3"/><circle cx="5" cy="16" r="4" fill="var(--indigo)"/><path fill="var(--rust)" d="M15 2h7v7h-7z"/><circle cx="19" cy="19" r="4" fill="var(--sage)"/>',
  files:'<path fill="var(--indigo)" d="M1 4h9l3 3h9v14H1z"/><path fill="var(--paper)" d="M4 9h15v8H4z"/><path fill="var(--sage)" d="m0 12 24-2-3 12H1z"/>',
  globe:'<circle cx="12" cy="12" r="10" fill="var(--indigo)"/><path d="M4 8q6 5 16-2M5 17q9 1 15-6M9 3q-1 12 9 17" stroke="var(--paper-deep)" stroke-width="2" fill="none"/>',
  map:'<path fill="var(--sage)" d="m0 5 8-4v19l-8 4z"/><path fill="var(--line-dark)" d="m8 1 8 4v19l-8-4z"/><path fill="var(--indigo)" d="m16 5 8-4v19l-8 4z"/>',
};
export function categoryIcon(name){
  const artwork=blocks[name];
  if(!artwork)return lineIcon(name);
  return `<svg class="ui-line-icon wiki-block-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect width="24" height="24" fill="var(--paper-deep)"/>${artwork}</svg>`;
}
