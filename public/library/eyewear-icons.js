// One optical half, mirrored about the bridge. Negative space stays transparent.
const rims={
 round:'M69 38a26 26 0 1 1-52 0a26 26 0 1 1 52 0Z',
 oval:'M70 38a28 19 0 1 1-56 0a28 19 0 1 1 56 0Z',
 square:'M26 17H58Q70 17 70 29V47Q70 59 58 59H26Q14 59 14 47V29Q14 17 26 17Z',
 aviator:'M69 31C69 47 46 64 31 64C11 64 9 37 18 22C25 11 69 11 69 31Z',
 wayfarer:'M10 19Q35 12 70 21C69 48 62 59 38 59Q18 59 15 32L10 28Z',
 clubmaster:'M14 25Q33 11 69 23C73 45 60 62 40 62S13 44 14 25Z',
 lemtosh:'M11 24C33 10 69 12 69 32Q69 60 42 60Q22 60 17 34L11 31Z',
 'cat-eye':'M7 14C22 21 51 10 70 27Q72 57 49 57C31 57 15 37 7 14Z',
 cable:'M68 35a23 23 0 1 1-46 0a23 23 0 1 1 46 0Z'
};
export function eyewearIcon(shape){
 const path=(d,w=4)=>`<path d="${d}" stroke-width="${w}"/>`;
 const half=path(Object.hasOwn(rims,shape)?rims[shape]:rims.round,
   ['wayfarer','cat-eye','lemtosh'].includes(shape)?7:shape==='clubmaster'?3:4)
   +({clubmaster:path('M12 27Q33 10 67 23',9),cable:path('M22 35H14Q8 65 26 65',3),
     aviator:path('M45 14H80',3),lemtosh:path('M69 37Q74 35 73 31Q72 24 80 24',6),
     wayfarer:path('M12 22Q36 16 68 24',8),'cat-eye':path('M10 17Q45 17 63 24',6)}[shape]||'');
 const body=shape==='monocle'?path('M98 32a25 25 0 1 1-50 0a25 25 0 1 1 50 0Z M57 21Q72 11 89 21 M57 43Q72 53 89 43')
   +path('M93 48a4 4 0 1 0 6-4a4 4 0 1 0-6 4M97 50Q96 69 122 69',3)
   :shape==='snow'?path('M10 39Q10 16 80 20Q150 16 150 39Q150 64 80 51Q10 64 10 39Z')+path('M24 39L60 36M100 36L136 39',6)
   :half+`<g transform="translate(160 0) scale(-1 1)">${half}</g>`+
   (shape==='lemtosh'?'':path(shape==='wayfarer'?'M69 25H91':'M69 32Q80 24 91 32',shape==='wayfarer'?8:4));
 return `<svg viewBox="0 0 160 76" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}
