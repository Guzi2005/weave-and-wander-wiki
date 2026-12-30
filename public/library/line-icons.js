// Small, single-stroke UI icons. Labels remain in the surrounding controls.
const paths={
  // Tabler Icons, info-circle (MIT)
  'info-circle':'<path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"/><path d="M12 9h.01M11 12h1v4h1"/>',
  'building-arch':'<path d="M3 21l18 0"/><path d="M4 21v-15a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v15"/><path d="M9 21v-8a3 3 0 0 1 6 0v8"/>',
  'compass':'<circle cx="12" cy="12" r="9"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z"/>',
  'hanger':'<path d="M14 6a2 2 0 1 0 -4 0c0 1.667 .67 3 2 4h-.008l7.971 4.428a2 2 0 0 1 1.029 1.749v.823a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-.823a2 2 0 0 1 1.029 -1.749l7.971 -4.428" />',
  'scissors':'<path d="M6 7m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" /><path d="M6 17m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" /><path d="M8.6 8.6l10.4 10.4" /><path d="M8.6 15.4l10.4 -10.4" />',
  'color-swatch':'<path d="M19 3h-4a2 2 0 0 0 -2 2v12a4 4 0 0 0 8 0v-12a2 2 0 0 0 -2 -2" /><path d="M13 7.35l-2 -2a2 2 0 0 0 -2.828 0l-2.828 2.828a2 2 0 0 0 0 2.828l9 9" /><path d="M7.3 13h-2.3a2 2 0 0 0 -2 2v4a2 2 0 0 0 2 2h12" /><path d="M17 17l0 .01" />',
  'archive':'<path d="M3 4m0 2a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v0a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z" /><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-10" /><path d="M10 12l4 0" />',
  // Tabler Icons 3.31.0 (MIT, icons/tabler/LICENSE).
  ripple:'<path d="M3 7c3 -2 6 -2 9 0s6 2 9 0"/><path d="M3 17c3 -2 6 -2 9 0s6 2 9 0"/><path d="M3 12c3 -2 6 -2 9 0s6 2 9 0"/>',
  'copy':'<path d="M7 7m0 2.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667z" /><path d="M4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1" />',
  'restore':'<path d="M3.06 13a9 9 0 1 0 .49 -4.087" /><path d="M3 4.001v5h5" /><path d="M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />',
  'arrow-back-up':'<path d="M9 14l-4 -4l4 -4" /><path d="M5 10h11a4 4 0 1 1 0 8h-1" />',
  'color-picker':'<path d="M11 7l6 6" /><path d="M4 16l11.7 -11.7a1 1 0 0 1 1.4 0l2.6 2.6a1 1 0 0 1 0 1.4l-11.7 11.7h-4v-4z" />',
  'contrast':'<path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" /><path d="M12 17a5 5 0 0 0 0 -10v10" />',
  'x':'<path d="M18 6l-12 12" /><path d="M6 6l12 12" />',
  'typography':'<path d="M4 20l3 0" /><path d="M14 20l7 0" /><path d="M6.9 15l6.9 0" /><path d="M10.2 6.3l5.8 13.7" /><path d="M5 20l6 -16l2 0l7 16" />',
  'layout-sidebar':'<path d="M4 4m0 2a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z" /><path d="M9 4l0 16" />',
  'cloud-upload':'<path d="M7 18a4.6 4.4 0 0 1 0 -9a5 4.5 0 0 1 11 2h1a3.5 3.5 0 0 1 0 7h-1" /><path d="M9 15l3 -3l3 3" /><path d="M12 12l0 9" />',
  'world-check':'<path d="M20.946 12.99a9 9 0 1 0 -9.46 7.995" /><path d="M3.6 9h16.8" /><path d="M3.6 15h13.9" /><path d="M11.5 3a17 17 0 0 0 0 18" /><path d="M12.5 3a16.997 16.997 0 0 1 2.311 12.001" /><path d="M15 19l2 2l4 -4" />',
  // Game guide symbols from Tabler Icons 3.31.0 (MIT, icons/tabler/LICENSE).
  'building-store':'<path d="M3 21l18 0" /><path d="M3 7v1a3 3 0 0 0 6 0v-1m0 1a3 3 0 0 0 6 0v-1m0 1a3 3 0 0 0 6 0v-1h-18l2 -4h14l2 4" /><path d="M5 21l0 -10.15" /><path d="M19 21l0 -10.15" /><path d="M9 21v-4a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v4" />',
  'layout-dashboard':'<path d="M5 4h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1" /><path d="M5 16h4a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-2a1 1 0 0 1 1 -1" /><path d="M15 12h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1" /><path d="M15 4h4a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-2a1 1 0 0 1 1 -1" />',
  'zzz':'<path d="M4 12h6l-6 8h6" /><path d="M14 4h6l-6 8h6" />',
  'candy':'<path d="M7.05 11.293l4.243 -4.243a2 2 0 0 1 2.828 0l2.829 2.83a2 2 0 0 1 0 2.828l-4.243 4.243a2 2 0 0 1 -2.828 0l-2.829 -2.831a2 2 0 0 1 0 -2.828z" /><path d="M16.243 9.172l3.086 -.772a1.5 1.5 0 0 0 .697 -2.516l-2.216 -2.217a1.5 1.5 0 0 0 -2.44 .47l-1.248 2.913" /><path d="M9.172 16.243l-.772 3.086a1.5 1.5 0 0 1 -2.516 .697l-2.217 -2.216a1.5 1.5 0 0 1 .47 -2.44l2.913 -1.248" />',
  'id-badge-2':'<path d="M7 12h3v4h-3z" /><path d="M10 6h-6a1 1 0 0 0 -1 1v12a1 1 0 0 0 1 1h16a1 1 0 0 0 1 -1v-12a1 1 0 0 0 -1 -1h-6" /><path d="M10 3m0 1a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v3a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1z" /><path d="M14 16h2" /><path d="M14 12h4" />',
  'search':'<path d="M10 10m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0" /><path d="M21 21l-6 -6" />',
  'devices':'<path d="M13 9a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-6a1 1 0 0 1 -1 -1v-10z" /><path d="M18 8v-3a1 1 0 0 0 -1 -1h-13a1 1 0 0 0 -1 1v12a1 1 0 0 0 1 1h9" /><path d="M16 9h2" />',
  'book-2':'<path d="M19 4v16h-12a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h12z" /><path d="M19 16h-12a2 2 0 0 0 -2 2" /><path d="M9 8h6" />',
  'users-group':'<path d="M10 13a2 2 0 1 0 4 0a2 2 0 0 0 -4 0" /><path d="M8 21v-1a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2v1" /><path d="M15 5a2 2 0 1 0 4 0a2 2 0 0 0 -4 0" /><path d="M17 10h2a2 2 0 0 1 2 2v1" /><path d="M5 5a2 2 0 1 0 4 0a2 2 0 0 0 -4 0" /><path d="M3 13v-1a2 2 0 0 1 2 -2h2" />',
  'tools':'<path d="M3 21h4l13 -13a1.5 1.5 0 0 0 -4 -4l-13 13v4" /><path d="M14.5 5.5l4 4" /><path d="M12 8l-5 -5l-4 4l5 5" /><path d="M7 8l-1.5 1.5" /><path d="M16 12l5 5l-4 4l-5 -5" /><path d="M16 17l-1.5 1.5" />',
  'packages':'<path d="M7 16.5l-5 -3l5 -3l5 3v5.5l-5 3z" /><path d="M2 13.5v5.5l5 3" /><path d="M7 16.545l5 -3.03" /><path d="M17 16.5l-5 -3l5 -3l5 3v5.5l-5 3z" /><path d="M12 19l5 3" /><path d="M17 16.5l5 -3" /><path d="M12 13.5v-5.5l-5 -3l5 -3l5 3v5.5" /><path d="M7 5.03v5.455" /><path d="M12 8l5 -3" />',
  'help-square':'<path d="M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14z" /><path d="M12 16v.01" /><path d="M12 13a2 2 0 0 0 .914 -3.782a1.98 1.98 0 0 0 -2.414 .483" />',
  'basket':'<path d="M10 14a2 2 0 1 0 4 0a2 2 0 0 0 -4 0" /><path d="M5.001 8h13.999a2 2 0 0 1 1.977 2.304l-1.255 7.152a3 3 0 0 1 -2.966 2.544h-9.512a3 3 0 0 1 -2.965 -2.544l-1.255 -7.152a2 2 0 0 1 1.977 -2.304z" /><path d="M17 10l-2 -6" /><path d="M7 10l2 -6" />',
  'camera':'<path d="M5 7h1a2 2 0 0 0 2 -2a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1a2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-9a2 2 0 0 1 2 -2" /><path d="M9 13a3 3 0 1 0 6 0a3 3 0 0 0 -6 0" />',
  'layout-board':'<path d="M4 4m0 2a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z" /><path d="M4 9h8" /><path d="M12 15h8" /><path d="M12 4v16" />',
  'home-move':'<path d="M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2" /><path d="M19 12h2l-9 -9l-9 9h2v7a2 2 0 0 0 2 2h5.5" /><path d="M16 19h6" /><path d="M19 16l3 3l-3 3" />',
  'list-check':'<path d="M3.5 5.5l1.5 1.5l2.5 -2.5" /><path d="M3.5 11.5l1.5 1.5l2.5 -2.5" /><path d="M3.5 17.5l1.5 1.5l2.5 -2.5" /><path d="M11 6l9 0" /><path d="M11 12l9 0" /><path d="M11 18l9 0" />',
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
  grid:'<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',
  calendar:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M16 3v4M8 3v4M4 11h16M8 15h2M14 15h2"/>',
  // 书目创建工具用到的操作符号，同样取自 Tabler Icons 3.31.0（MIT）。
  crop:'<path d="M7 3v12a2 2 0 0 0 2 2h12"/><path d="M17 21v-12a2 2 0 0 0 -2 -2h-12"/>',
  upload:'<path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2"/><path d="M7 9l5 -5l5 5"/><path d="M12 4l0 12"/>',
  'crosshair':'<circle cx="12" cy="12" r="8"/><path d="M12 4v4M12 16v4M4 12h4M16 12h4"/>',
  rotate:'<path d="M3 12a9 9 0 1 0 9 -9a9.75 9.75 0 0 0 -6.74 2.74l-2.74 2.74"/><path d="M3 3v5h5"/>',
  layers:'<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  pencil:'<path stroke-width="1.85" d="M2 22l1.25-5.25L18 2l4 4L7.25 20.75z M15 5l4 4 M11.5 22H22"/>',
  eye:'<path d="M2 12Q6 4.75 12 4.75T22 12Q18 19.25 12 19.25T2 12Z"/><circle cx="12" cy="12" r="3.25"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  minus:'<path d="M5 12h14"/>',
  shuffle:'<path d="M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2c2 0 3.5-1.6 5-3.5m4-5C15.5 7.6 17 6 19 6h2m-3-3 3 3-3 3"/>',
  maximize:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  minimize:'<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
  trash:'<path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12"/><path d="M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3"/>',
  check:'<path d="M5 12l5 5l10 -10"/>',
};
export function lineIcon(name){
  if(name==='affiliate')return '<img class="ui-line-icon kg-nav-symbol" src="/library/icons/tabler/affiliate.svg" width="24" height="24" alt="">';
  if(['stripe-fan','sample-cabinet','folk-strand','folk-sylianka-girl'].includes(name))
    return `<img class="ui-line-icon" src="/experience/icons/${name}.webp" width="24" height="24" alt="">`;
  const path=paths[name];
  if(!path)throw new Error(`Unknown line icon: ${name}`);
  return `<svg class="ui-line-icon" data-symbol="${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${path}</svg>`;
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
