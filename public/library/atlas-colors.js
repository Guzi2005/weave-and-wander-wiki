import slots from './atlas-color-index.json' with {type:'json'};

// Six families from the illustrated map and the Wiki category tiles.
// The slot records both the family and a small variation on the paper tint.
export const atlasInks={
  mint:'#77cfb0',wheat:'#fac451',lilac:'#b8a0e3',
  coral:'#f88986',lake:'#7bc6e2',apricot:'#ffa56f'
};
const palette=Object.values(atlasInks);
const washes=[86,76,94,80,90,72,98,82,88,74,96,78,92,70,100,84,68,97];
export const tint=(ink,percent)=>`color-mix(in srgb, ${ink} ${percent}%, var(--paper,#faf9f2))`;

export function divisionTint(id,index){
  const slot=slots[id]??index;
  return [palette[slot%palette.length],washes[Math.floor(slot/palette.length)%washes.length]];
}

export function overviewColor(id){
  if(id==='world-010')return '#fffef9';
  return Object.hasOwn(slots,id)?tint(...divisionTint(id,0)):'#faf9ef';
}

export function relatedColor([ink,strength],index){
  // Keep sibling variation inside the parent's colour family.
  const offsets=[0,14,-12,7,-18,19,-6,10,-15];
  const center=Math.max(69,Math.min(80,strength-8));
  return tint(ink,center+offsets[index%9]+[0,1,-1][Math.floor(index/9)%3]);
}

// Compare the visible parent with the usable map, excluding the cover legend.
// Hysteresis prevents repeated palette changes at the zoom threshold.
export function focusScore(bounds,view,inset,active){
  const [x,y,width,height]=view;
  const w=width*(1-inset),left=x+width*inset;
  const dx=Math.min(x+width,bounds.x+bounds.width)-Math.max(left,bounds.x);
  const dy=Math.min(y+height,bounds.y+bounds.height)-Math.max(y,bounds.y);
  if(dx<=0||dy<=0)return 0;
  const scale=Math.max(bounds.width/w,bounds.height/height);
  const visible=dx*dy/Math.min(w*height,bounds.width*bounds.height);
  if(scale<(active ? .40 : .51)||visible<.32)return 0;
  return dx*dy/(w*height);
}
