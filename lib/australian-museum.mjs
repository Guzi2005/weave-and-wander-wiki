// 澳大利亚博物馆藏北昆士兰贝片额带：馆藏页全文摘抄与来源引文，接入「图像」。
const title = '北昆士兰贝片额带';

export const australianMuseumObjects = [{
  id: 'WW-AM-SHELL-BAND',
  title,
  names: [
    { lang: 'en', text: 'Shell forehead band from northern Queensland' },
    { lang: 'gvn', text: 'jil-nga' },
  ],
  category: '图像',
  record_type: 'object',
  collection_id: 'australian-museum',
  status: '已整理',
  revision: 1,
  culture: { text: '古古亚兰吉（Gugu-Yalanji）' },
  date_text: '1905 年采集',
  place: '澳大利亚 · 昆士兰北部 · 库克敦附近',
  museumObject:{
    department:'原住民与托雷斯海峡岛民文化收藏 · Roth Collection',
    material:'鹦鹉螺贝片、树皮纤维、红色植物纤维',dimensions:'全长 119 cm，贝片约 1.8 × 0.8 cm',
    credit:'Walter Edmund Roth 采集，澳大利亚博物馆购藏',photographer:'© Australian Museum',
    heading:'制作与佩戴'
  },
  observations:[
    '全器由 59 片规整矩形鹦鹉螺壳（nautilus shell）裁片缀连而成，每片中心以骨、齿或贝壳制成的钻器钻出圆孔；裁片尺寸约为 1.8 cm × 0.8 cm。',
    '以富有纤维韧皮的树皮经大腿搓捻制成长 119 cm 的双股手工绳线，穿入贝片中孔并拉紧，使各贝片呈微叠瓦状紧密相接；两端留出余绳以便打结佩戴，在贴肤绳面及系结过渡段另紧密缠绕赤红色植物纤维。',
    '在领地涵盖今昆士兰北部的古古亚兰吉人群体中，男性将此类饰件系于前额作额带（forehead band），女性则改作颈间项链佩戴；约克角半岛（Cape York Peninsula）沿岸及周边内陆语群之间亦有贸易往来，部分邻近语群男性同样将其作为项链佩戴。',
    '1905 年由北昆士兰首任原住民事务保护官 Walter Edmund Roth 博士（1898–1905 年任职）在库克敦（Cooktown）附近采集，同年由澳大利亚博物馆整批购藏逾两千件藏品，即馆内著录之 Roth Collection。',
  ],
  source: {
    author: 'Australian Museum',
    title: 'Shell forehead band from northern Queensland',
    language: 'en',
    site: 'The Australian Museum',
    url: 'https://australian.museum/learn/cultures/first-nations-collections/cultural-objects/shell-forehead-band/',
    accessed: '2026-12-07',
    modified: '2023-06-13',
    site_id: 'australian-museum',
    website_id: 'australian-museum-site',
    regionHref: '#/region/world-036',
    places: [
      {href:'#/region/world-036',label:'澳大利亚'},
      {href:'#/region/world-036/adm1/au-qld',label:'昆士兰州 · 库克敦附近'}
    ],
    regionLabel: '澳大利亚',
    country: '澳大利亚',
    coordinates: { lat: -15.4758, lng: 145.2471, label: '昆士兰北部 · 库克敦附近（Butchers Hill）' },
    license: 'Image: unknown © Australian Museum',
  },
  citations: [{
    author: 'Australian Museum',
    title: 'Shell forehead band from northern Queensland',
    language: 'en',
    url: 'https://australian.museum/learn/cultures/first-nations-collections/cultural-objects/shell-forehead-band/',
    accessed: '2026-12-07',
    modified: '2023-06-13',
    passage: 'This is an shell forehead band made from 59 rectangular pieces of nautilus shell, each with a centrally drilled hole. The total length of the twine is 119 cm and each shell segment is 1.8 cm x 0.8 cm.',
  }],
  media: [{
    role: 'source',
    title,
    label: title,
    path: '/assets/research/australian-museum/shell-forehead-band.jpg',
    originalUrl: 'https://media.australian.museum/media/dd/images/Shell_forehead_band.width-1600.a6f831b.jpg',
    width: 900,
    height: 663,
  }],
}];

export function addAustralianMuseumRecords(db) {
  const ids = new Set(db.records.map(record => record.id));
  for (const record of australianMuseumObjects) {
    if (!ids.has(record.id)) db.records.push(structuredClone(record));
  }
}
