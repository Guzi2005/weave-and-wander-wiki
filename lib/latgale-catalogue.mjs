// NMKK catalogue fields only. Do not ingest the site's generatedDescription.
const entries={
  'BDM 4619':{
    id:2527770,name:'Krekls',dimensions:'肩宽 50 厘米',colors:['红色'],techniques:['刺绣'],
    original:'Sieviešu, Abrenes. Balts, rotāts sarkaniem izšuvumiem ap pleciem.',
    translation:'阿布雷内女衬衫。白色，肩部周围饰有红色刺绣。'
  },
  'BDM 4698':{
    id:2527881,name:'Krekls',dimensions:'105 × 69 厘米',materials:['麻絮'],
    manufacture:'Bērzpils',map:'Berzpils Parish',years:['19世纪末'],
    original:'Sieviešu, tunikveida, ar virsū šūtiem uzplečiem, divdaļīgs.',
    translation:'女衬衫，通身式，另缝肩片，由两部分组成。'
  },
  'BDM 4699':{
    id:2527950,name:'Krekls',dimensions:'肩宽 54 厘米',manufacture:'Liepna',map:'Liepna Parish',
    original:'Sieviešu. Tunikveida ar virsū šūtiem uzplečiem, divdaļīgs.',
    translation:'女衬衫。通身式，另缝肩片，由两部分组成。'
  },
  'CVVM 10765':{
    id:1312361,name:'Brunči',manufacture:'Latgale',map:'Latgale',materials:['金属'],colors:['棕色','黄色','灰色'],
    original:'Brunči šūti no svītraina auduma, jostasvietā kārtoti sīkās ielocēs.',
    translation:'裙子以条纹布缝制，腰间打细褶。',
    note:'目录另记腰带用未漂白的亚麻布缝制，配金属钩和环。裙身的条纹用色记作蓝、绿、棕各两种，裙边的织带为黄、灰两色。',
    thumbnail:'https://chat-api.nmkk.lv/file/thumbnail/1312361/592827'
  },
  'PVLMM 11516':{
    id:1098626,name:'Brunči',maker:'Anastasija Neretniece',manufacture:'Preiļi',map:'Preiļi',years:['20世纪','1950年'],
    colors:['绿色','蓝色','白色','黄色'],techniques:['手缝','机缝'],
    original:'Melna 2 cm plata kokvilnas josta, piešūta ar roku.',
    translation:'黑色棉腰带宽 2 厘米，手工缝上。',
    note:'馆方记载花纹循环为 14 × 18 厘米，侧缝用黑线机缝。三片裙料分别宽 80、81、82 厘米，相加为 243 厘米。目录另记总宽 233 厘米，两项数值有出入。'
  }
};
export function catalogueEntry(accession){
  const row=entries[accession];
  if(!row)return;
  return {...row,url:'https://www.nmkk.lv/prieksmeti/'+row.id};
}
