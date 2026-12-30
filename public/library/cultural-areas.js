import areas from './finland-talve.json' with {type:'json'};

export const talveMap={
  label:'民族志区域（Talve）',file:'finland-talve',
  href:'#/atlas?country=finland&layer=culture',
  url:'https://trepo.tuni.fi/bitstream/10024/67510/1/951-44-6367-6.pdf#page=40',
  work:'WW-BIB-TELINKANGAS-2005',locator:'第 40 页图 4',
  note:'Telinkangas（2005）第 40 页图 4 转引 Talve（1990）第 410 页。图中 I 为西芬兰，II 为东芬兰和北芬兰。文化区之间常有过渡带。本站沿带中部概绘，以 Natural Earth 1∶1000 万底图裁切，仅显示芬兰境内部分。'
};
export const talveAreas=areas.map(row=>({
  ...row,href:talveMap.href+'&region='+row.id+'&focus=1'
}));
