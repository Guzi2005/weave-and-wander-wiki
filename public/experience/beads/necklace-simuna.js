// Simuna (Simuna kihelkond, northern Estonia) throat beads and
// the two long red glass strings that leave the folded collar. The reference
// photographs show two very tight rows of small coloured glass beads around the
// base of the neck, plus two strands of large translucent red beads dropping
// over the chest to either side of a brass clasp. These recipes are shared by
// the bead editor presets and the Three.js wear piece.
const GLASS = {
  white: {clarity:.18, marrow:.58, sparkle:.04, frost:.18, gloss:.52, transmit:.12, speckle:.01},
  red:   {clarity:.72, marrow:.12, sparkle:.08, frost:.02, gloss:.70, transmit:.58, speckle:0},
  pink:  {clarity:.62, marrow:.18, sparkle:.06, frost:.06, gloss:.64, transmit:.44, speckle:.02},
  cyan:  {clarity:.66, marrow:.14, sparkle:.05, frost:.04, gloss:.62, transmit:.50, speckle:.02},
  blue:  {clarity:.54, marrow:.22, sparkle:.08, frost:.03, gloss:.60, transmit:.34, speckle:.05},
  ruby:  {clarity:.86, marrow:.08, sparkle:.10, frost:0,   gloss:.76, transmit:.78, speckle:0},
  bright:{clarity:.80, marrow:.10, sparkle:.12, frost:0,   gloss:.72, transmit:.70, speckle:0},
  cherry:{clarity:.74, marrow:.16, sparkle:.08, frost:.02, gloss:.68, transmit:.62, speckle:0},
};

export const SIMUNA_COLORS = {
  white:'#fff4e8', red:'#86243a', pink:'#e89798', cyan:'#387c7e', blue:'#374569',
};

const bead = (finish, color, size) => ({shape:'round', material:'glass', color, size, ...GLASS[finish]});
const redSizes = [13, 12.5, 14, 13, 12, 13.5, 13, 12.5, 14, 13, 12, 13.5];

// Visible groups in 31025: pearl pairs with rose spacers, clusters of
// wine glass and occasional dark teal. Repeat on the unseen neck side.
const multiPatterns = [
  ['white','white','pink','blue','red','pink','white','white','pink','red','cyan','pink'],
  ['white','pink','red','cyan','pink','white','white','pink','blue','red','pink','white'],
];

function multiBeads(pattern, offset = 0) {
  const sizes = {white:6.8, pink:5.6, red:5.2, cyan:5.7, blue:5.7};
  return Array.from({length:60}, (_, i) => {
    const finish = pattern[(i + offset) % pattern.length];
    return bead(finish, SIMUNA_COLORS[finish], sizes[finish]);
  });
}

const redFinishes = ['ruby','bright','cherry','ruby','cherry','bright','ruby','cherry','bright'];
const redColors = ['#b01825','#d42c31','#8f1420','#c21f2a','#a31622','#dc3a3c'];

function redBeads(count) {
  return Array.from({length:count}, (_, i) => ({...bead(
    redFinishes[i % redFinishes.length],
    redColors[(i + Math.floor(i / 3)) % redColors.length],
    redSizes[i % redSizes.length],
  ),shape:'bicone'}));
}

// Four independent designs so the editor can recolour, reorder or remove any
// one row without touching the wear piece's geometry.
export const SIMUNA_STRANDS = [
  {
    id:'simuna-multicolor-1',
    name:'西穆纳 · 彩珠颈串一',
    role:'multicolor',
    layer:0,
    mode:'necklace',
    pinApex:true,
    length:40,
    beads:multiBeads(multiPatterns[0]),
  },
  {
    id:'simuna-multicolor-2',
    name:'西穆纳 · 彩珠颈串二',
    role:'multicolor',
    layer:1,
    mode:'necklace',
    pinApex:true,
    length:40,
    beads:multiBeads(multiPatterns[1]),
  },
  {
    id:'simuna-red-1',
    name:'西穆纳 · 大红玻璃链一',
    role:'red',
    layer:0,
    mode:'necklace',
    pinApex:true,
    length:50,
    beads:redBeads(36),
  },
  {
    id:'simuna-red-2',
    name:'西穆纳 · 大红玻璃链二',
    role:'red',
    layer:1,
    mode:'necklace',
    pinApex:true,
    length:56,
    beads:redBeads(40),
  },
];

export const SIMUNA_NECKLACE = {
  neckY:1.949,
  chestZ:.197,
  shortMinY:1.916,
  redMinY:[1.84, 1.80],
  strands:SIMUNA_STRANDS,
};

export const SIMUNA_PRESETS = SIMUNA_STRANDS;
