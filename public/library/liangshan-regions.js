export const liangshanBookId = 'WW-BIB-LSYZWWTP-2026';
export const liangshanId = 'ethnic-07-liangshan';
export const bookTitle = '凉山彝族文物图谱·服装';

// 曲木铁西、叶康杰（2026），第78页。地区是关联索引，可在不同支系间重叠。
export const localBranches = [
  ['yinuo','义诺',['美姑','昭觉','雷波','峨边','马边']],
  ['shizha','什乍',['喜德','冕宁','越西','昭觉','盐源','甘洛']],
  ['adu','阿都',['金阳','布拖','宁南']],
  ['suodi','所地',['会理','普格','会东','德昌','米易']],
  ['huosu','伙苏',['甘洛','金口河','汉源']],
  ['tianba','田坝',['甘洛']],
  ['muheisu','木黑苏',['冕宁','喜德','西昌','越西','德昌','石棉']]
].map(([slug,name,places])=>({id:liangshanId+'-branch-'+slug,name,places}));
const counties = {
  meigu:'美姑', leibo:'雷波', mabian:'马边', ebian:'峨边', ganluo:'甘洛', yuexi:'越西',
  zhaojue:'昭觉', xide:'喜德', mianning:'冕宁', xichang:'西昌', yanyuan:'盐源', muli:'木里',
  butuo:'布拖', puge:'普格', ningnan:'宁南', huili:'会理', huidong:'会东', jinyang:'金阳'
};
export const localityEntries = Object.entries(counties).map(([slug,name]) => ({id:liangshanId+'-'+slug,name}));
export const localitiesIn = label => localityEntries.filter(place=>String(label || '').includes(place.name));
