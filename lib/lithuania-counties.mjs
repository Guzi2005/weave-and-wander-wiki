import counties from './lithuania-counties.json' with {type:'json'};

const byId = new Map(counties.map(county => [county.id, county]));
const register = {
  author:'VĮ Registrų centras (Adresų registras)', site:'UAB „Hnit Baltic“ / ArcGIS',
  title:'Lietuvos Respublikos apskritys', language:'lt', date:'2026-03', accessed:'2026-12-04',
  documentType:'DS/OL', license:'CC BY 4.0', url:'https://www.arcgis.com/home/item.html?id=130d0bc3cf144fa5a09ea800b64bcc6d',
  regionHref:'#/region/world-440', regionLabel:'立陶宛'
};

const namesGuide = {
  author:'商务部国际贸易经济合作研究院、中国驻立陶宛大使馆经济商务参赞处、商务部对外投资和经济合作司',
  title:'对外投资合作国别（地区）指南：立陶宛（2018 年版）', date:'2018', accessed:'2026-12-04',
  documentType:'M/OL', section:'1.2.2 行政区划，印刷页 3（县名中译）',
  url:'https://www.cnfin.com/upload-xh08/2019/1028/1572232961207.pdf#page=14'
};

export function addLithuaniaCounties(db) {
  const existing = new Set(db.records.map(record => record.id));
  for (const county of counties) {
    if (existing.has(county.id)) continue;
    const neighbors = county.neighbors.map(id => byId.get(id).name).join('、');
    db.records.push({
      id:county.id, title:county.name, names:[{lang:'lt',text:county.nativeName}],
      category:'地区', record_type:'object', status:'已整理', revision:1, place:'立陶宛',
      source:{...register, section:county.registerName}, citations:[namesGuide], related_ids:county.neighbors,
      observations:[
        county.name+'是立陶宛十个县之一。地址登记册以「'+county.registerName+'」著录，县代码为 '+county.registerCode+'。',
        '按登记册的县界，'+county.name+'与'+neighbors+'相邻。'
      ], media:[]
    });
  }
}
