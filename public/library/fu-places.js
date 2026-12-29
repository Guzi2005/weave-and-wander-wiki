import {fuDirectory} from './fu-index.js';

// Settlement centres, not the exact collection sites. Keep published IDs stable.
const coordinates=[
  ['Lūžņa',57.59389,21.87444],['Miķeļtornis',57.59722,21.975],['Lielirbe',57.61889,22.10667],
  ['Jaunciems',57.64194,22.16333,'Jaunciems_(Tārgales_pagasts)'],['Sīkrags',57.66056,22.22639],
  ['Mazirbe',57.68083,22.31778],['Košrags',57.6975,22.36083],['Pitrags',57.70417,22.38722],
  ['Saunags',57.71778,22.42972],['Vaide',57.72806,22.46944],['Kolka',57.7425,22.58444],
  ['Ventspils',57.39056,21.57333],
  ['Värska',57.95806,27.63806],['Obinitsa',57.80972,27.4425],['Võmmorski',57.83028,27.53722],
  ['Saatse',57.88167,27.78889],['Võõpsu',58.083,27.533],['Kuutsi',57.58333,26.53333],
  ['Serga',57.75,27.48333]
];
export const fuPlaces=coordinates.map(([name,lat,lon,article],i)=>{
  const country=i<12?'latvia':'estonia';
  const lang=i<12?'lv':name==='Serga'?'et':'en';
  const index=i<12?i:i-12;
  const source='https://'+lang+'.wikipedia.org/wiki/'+encodeURIComponent(article||name);
  return {id:country+'-fu-'+index,country,name,lat,lon,source,ref:'查看 '+name+' 的记录',url:fuDirectory('place',name),
    href:'#/atlas?country='+country+'&layer=fu&region='+country+'-fu-'+index+'&focus=1'};
});
export function fuLayer(country){
  return {label:'服饰与影像地点（Finno-Ugric Dataspace）',org:'fu-dataspace',points:fuPlaces.filter(p=>p.country===country),
    url:country==='latvia'?'https://doi.org/10.5281/zenodo.15668712':'https://et.wikipedia.org/wiki/Vikipeedia:GLAM/Traditional_Seto_Clothing',
    note:'据两展图注及馆藏著录定位。圆点代表聚落，位置据各地维基百科坐标栏，详见地点索引。拍摄、采集、展藏等关系随记录列出。'};
}
