export const BRAID_STYLE_CHOICES = [
  ['default', '双低髻'],
  ['none','无'],
  ['double-yak', '双圈粗辫'],
  ['double-mosuo','摩梭套装 · 双盘辫原式'],
  ['legacy-single', '单圈盘旋'],
  ['double-loose', '双圈疏编'],
  ['double-dense', '双圈密编'],
  ['single-copper', '棕色单圈'],
  ['double-soft', '宽厚双圈'],
  ['single-classic', '身前单麻花'],
  ['single-back','背垂松编长辫'],
  ['single-simuna','Simuna · 西穆纳单辫'],
  ['single-ponytail', '单马尾'],
  ['single-fish', '鱼骨辫'],
  ['double-classic', '背垂双麻花'],
  ['double-front','身前双麻花'],
  ['double-ponytail', '双马尾'],
  ['double-ribbon', '丝带双辫'],
  ['scalp-feed', '贴头编辫'],
  ['wreath-classic', '环头冠辫'],
  ['array-loose', '阵列细辫'],
  ['bun-coil', '圆盘发髻'],
];

export const CROWN_IDS = new Set(['legacy-single', 'double-mosuo', 'double-yak', 'double-loose', 'double-dense', 'single-copper', 'double-soft']);
export const isCrown=id=>CROWN_IDS.has(id)||id==='wreath-classic';
