// Editorial groupings leave issuing authorities, stamp sets and archive IDs intact.
export const families=[
  ['regions','自治区成立周年','nm16 nm1997 nm2017 nx29 nx2008 gx33 gx2018 xz116 xz2005 xz2015 xz2025 xj119 xj2015 xj2025'],
  ['am','亚美尼亚民族服装','AM008.2006 AM012.2007 AM043.2014'],
  ['by','白俄罗斯民族服装','by by01 BY015.2003 BY029.2005 BY032.2011 BY032.2012'],
  ['ee','爱沙尼亚民间服饰','EE022.2004 EE032.2005 EE011.2011 EE009.2012'],
  ['fo','法罗群岛民族服装','fo FO025.2017'],
  ['hu','匈牙利服装史','HU070.2016 HU004.2020 HU021.2023'],
  ['kr','韩服风格','KR064.2019 KR021.2020 KR077.2021'],
  ['kz','哈萨克斯坦民族服装','KZ026.2012 KZ008.2013'],
  ['lt','立陶宛少数民族与社群（2014–2021）','LT014.2014 lt-communities'],
  ['mm','缅甸历代服饰','MM004.2021 MM006.2021 MM008.2021 MM007.2022 MM009.2022 MM011.2022'],
  ['ro','罗马尼亚民间婚服','RO091.2020 RO132.2020'],
  ['ua','乌克兰民间服装','UA061.2002 UA060.2003 UA076.2004 UA067.2005 UA078.2006 UA088.2007 UA089.2008 UA077.2020 ua'],
  ['uz','乌兹别克民族服装','UZ029.2003 UZ039.2008 UZ028.2016']
].map(([id,title,keys])=>({id,title,keys:keys.split(' ')}));
export const familyFor=g=>families.find(f=>f.keys.includes(g.setKey||g.id));
