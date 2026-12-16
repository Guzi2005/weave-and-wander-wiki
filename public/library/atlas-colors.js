// W&W logo (jade, iris, mulberry) and calendar illustrations, Jan–June.
// Tint the sampled pigments with the atlas paper to keep fine labels legible.
const jade='#3db69f',iris='#38327a',mulberry='#a0729b',sky='#76bfd9',
  coral='#dc7763',gold='#e5c265',leaf='#9ad082',aqua='#52cfc5',
  apricot='#fb9470',fern='#72a07d',blue='#78a2aa',rose='#bb4e59';
export const tint=(ink,percent)=>`color-mix(in srgb, ${ink} ${percent}%, var(--paper,#faf9f2))`;

// Large western regions use lighter washes. Smaller neighbours carry the accents.
const provinces={
  11:[rose,67],12:[iris,48],13:[jade,45],14:[mulberry,54],15:[gold,44],
  21:[coral,49],22:[sky,57],23:[fern,47],31:[rose,61],32:[iris,34],
  33:[jade,57],34:[apricot,53],35:[blue,58],36:[mulberry,49],37:[gold,62],
  41:[sky,61],42:[fern,45],43:[gold,55],44:[coral,43],45:[iris,30],
  46:[jade,62],50:[aqua,64],51:[apricot,57],52:[rose,55],53:[jade,51],
  54:[iris,24],61:[coral,52],62:[blue,47],63:[leaf,46],64:[mulberry,65],
  65:[jade,33],71:[gold,69],81:[aqua,69],82:[iris,51]
};
export const atlasInks={jade,iris,mulberry,sky,coral,gold,leaf,aqua,apricot,fern,blue,rose};
const palette=[
  [iris,36],[apricot,56],[jade,59],[rose,51],[gold,60],[mulberry,51],
  [fern,48],[sky,60],[coral,43],[aqua,49],[leaf,58],[blue,62]
];
const variations=[0,-5,5,-3,6,2,-6,4,-1];

export function divisionTint(id,index){
  if(/^\d{2}0000$/.test(id)&&provinces[id.slice(0,2)])return provinces[id.slice(0,2)];
  const [ink,strength]=palette[index%palette.length];
  return [ink,strength+variations[Math.floor(index/palette.length)%variations.length]];
}

export function relatedColor([ink,strength],index){
  // Alternate sibling lightness while keeping the parent's ink.
  const offsets=[0,12,-10,6,-16,16,-5,9,-13];
  const center=Math.max(35,Math.min(53,strength));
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
