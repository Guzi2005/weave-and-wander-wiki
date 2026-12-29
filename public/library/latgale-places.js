// Q113, Q116–119 denote former districts. Points represent the seat only.
// The eleven contemporary parish polygons use the CSB territorial unit codes.
const rows=[
  ['Preiļi','LV0042200','普雷利市','Preiļi',26.72007,56.29218],
  ['Daugavpils','Q118','陶格夫皮尔斯旧区','Daugavpils',26.53134,55.90238],
  ['Jekabpils','Q116','叶卡布皮尔斯旧区','Jēkabpils',25.86642,56.50287],
  ['Rezekne','Q117','雷泽克内旧区','Rēzekne',27.3385,56.51172],
  ['Ludza','Q119','卢扎旧区','Ludza',27.71632,56.54521],
  ['Abrene','Q113','阿布雷内旧县','Abrene',27.91542,57.06925],
  ['Vilaka Parish','vilaka','维拉卡旧乡','Viļaka',27.68205,57.18729],
  ['Kalupe Parish','LV0022480','卡卢佩乡','Kalupes pagasts'],
  ['Preili Parish','LV0042440','普雷利乡','Preiļu pagasts'],
  ['Baltinava Parish','LV0024400','巴尔蒂纳瓦乡','Baltinavas pagasts'],
  ['Skilbeni Parish','LV0024530','什基尔贝尼乡','Šķilbēnu pagasts'],
  ['Ezernieki Parish','LV0032460','埃泽尔涅基乡','Ezernieku pagasts'],
  ['Aizkalne Parish','LV0042410','艾兹卡尔内乡','Aizkalnes pagasts'],
  ['Balvi Parish','LV0024410','巴尔维乡','Balvu pagasts'],
  ['Rudzati Parish','LV0036420','鲁扎蒂乡','Rudzātu pagasts'],
  ['Krustpils Parish','LV0031490','克鲁斯特皮尔斯乡','Krustpils pagasts'],
  ['Berzpils Parish','LV0024430','贝尔兹皮尔斯乡','Bērzpils pagasts'],
  ['Liepna Parish','LV0021470','利耶普纳乡','Liepnas pagasts'],
  ['Latgale','LVL','拉特加莱','Latgale']
];
export const placeMap='#/atlas?country=latvia&layer=textilebase';
export const latgalePlaces=rows.map(([key,id,name,nativeName,lon,lat])=>({
  key,id,name,nativeName,lon,lat,label:name+' · '+nativeName,
  href:(id==='LVL'?'#/atlas?country=latvia&layer=culture':placeMap)+'&region='+id+'&focus=1',
  records:'#/assets?type=images&topic=latgale&'+new URLSearchParams({place:key})
}));
export const garmentPlace=key=>latgalePlaces.find(p=>p.key===key);
export const garmentLayer={
  label:'服饰著录地（Textilebase）',file:'latvia-textilebase',url:'https://data.gov.lv/dati/lv/dataset/robezas',
  note:'Textilebase Q141 与 NMKK · 圆点代表旧区治或同名城镇，不代表具体采集或制作位置。色块为拉脱维亚中央统计局 2026-01-01 乡界（CC0），供对照。阿布雷内旧县治今属俄罗斯，位置据 GeoNames（CC BY 4.0）。'
};
