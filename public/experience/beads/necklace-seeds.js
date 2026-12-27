// Estimated from NMP 20111800045. No species identification on the record.
import {SEED_SECOND} from './seeds.js';

export const SEED_LARGE = {
  shape:'seed', material:'wood', color:'#3d2618', size:9,
  seedShape:.55, hilum:.30, boundary:0, gloss:.46, second:SEED_SECOND,
  variation:.12,
};
export const SEED_SMALL = {
  shape:'seed', material:'wood', color:'#b1231c', size:3.6,
  form:{id:'base-seed', length:.5, depth:1, taper:0},
  seedShape:.20, hilum:.50, boundary:.46, gloss:.78, second:SEED_SECOND,
  variation:.08,
};

export function seedDesign(options = {}) {
  const groups = Number.isInteger(options.groups) && options.groups > 0 && options.groups <= 36 ? options.groups : 30;
  const beads = [];
  for (let group = 0; group < groups; group++) {
    const pairSeed = 2100 + group * 7;
    for (let i = 0; i < 2; i++) {
      beads.push({...SEED_LARGE, seed:pairSeed});
    }
    for (let i = 0; i < 5; i++) {
      beads.push({
        ...SEED_SMALL,
        form:{...SEED_SMALL.form},
        seed:5200 + group * 11 + i,
      });
    }
  }
  const totalMm = beads.reduce((sum, bead) => {
    const length = bead.form?.length ?? 1;
    return sum + bead.size * 2 * length;
  }, 0);
  const length = Number.isFinite(options.length) && options.length > 0
    ? options.length
    : Math.ceil(totalMm / 10);
  return {length, mode:'necklace', pinApex:true, beads};
}

export const SEED_NECKLACE = seedDesign();
