const codes = new Map(Object.entries({
  'fashion-history-timeline':'FIT-FHT',
  zhongbo:'ZB', 'etno-lt':'ETNO-LT', 'lietuvos-tautodaile':'LT-TAUTODAILE',
  minghuaji:'DPM-MHJ', 'china-folklore':'CFS', 'black-silk':'BLACK-SILK',
  'shadow-digital-museum':'CAA-SHADOW', 'chinese-traditional-music-archive':'CNAA-CTMSA',
  fourdculture:'4DC', 'australian-museum-site':'AM'
}));

// 路由键保持不变。新站点默认使用规范化的英文键。
export function websiteCode(id) {
  if (/^WW-WEB-[A-Z0-9]+(-[A-Z0-9]+)*$/.test(id)) return id;
  const key = codes.get(id) || id.toUpperCase().replace(/[^A-Z0-9]+/g,'-').replace(/^-|-$/g,'');
  return key ? 'WW-WEB-' + key : '';
}
