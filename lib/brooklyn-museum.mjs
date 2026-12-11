// 布鲁克林博物馆藏阿伊努串绳玻璃珠（12.446）：馆藏页全文摘抄，接入「图像」。
const title = '串绳玻璃珠';
const labelEn = 'On ceremonial occasions, some of which are still celebrated in Ainu communities, both men and women wear necklaces of imported glass beads and other materials. When not worn, the necklaces are displayed with other family treasures in the home. The glass beads for these necklaces initially came from China and Russia, but eventually a Japanese company started making them specifically for sale to Ainu customers. Many Ainu necklaces have other high-status, imported materials, such as Japanese metalwork (thimbles, sword fittings, and even cabinetry hardware) or coins.';

export const brooklynMuseumObjects = [{
  id: 'WW-BKM-12-446', title, names: [{lang: 'en', text: 'Beads Strung on Cord'}],
  category: '图像', record_type: 'object', collection_id: 'brooklyn-museum', status: '已整理', revision: 1,
  culture: { text: '阿伊努（Ainu）' }, date_text: '19 世纪末至 20 世纪初', place: '日本 · 北部地区',
  ethnicities:['ethnic-ainu'],
  museumObject:{
    accession:'12.446',department:'亚洲艺术部（Asian Art）',type:'首饰（Jewelry）',
    material:'玻璃珠（Glass beads）',dimensions:'4 × 126 cm（1 9/16 × 49 5/8 英寸）',
    credit:'Herman Stutzer 捐赠',gallery:'二层 · 亚洲展厅 · 日本艺术',
    photographer:'Brooklyn Museum',
    label:{lang:'en',original:labelEn,translation:'在仪式场合——其中一些至今仍在阿伊努社区中举行——男女都会佩戴由进口玻璃珠和其他材料制成的项链。不佩戴时，项链与其他家宝一同陈列在家中。这些项链所用的玻璃珠最初来自中国和俄国，后来日本一家公司开始专门生产并向阿伊努顾客出售。许多阿伊努项链还缀有其他显示身份的进口材料，如日本金属制品（顶针、刀装具，甚至橱柜五金件）或钱币。'}
  },
  observations:[],
  source: {
    author: 'Brooklyn Museum', title: 'Beads Strung on Cord', language: 'en', site: 'Brooklyn Museum',
    url: 'https://www.brooklynmuseum.org/zh-CN/objects/6265', accessed: '2026-12-07', site_id: 'brooklyn-museum',
    regionHref: '#/region/world-392', regionLabel: '日本', country: '日本',
    license: 'You may use and share images from the website for noncommercial purposes with proper attribution.'
  },
  citations: [{
    author: 'Brooklyn Museum', title: 'Image services', language: 'en',
    url: 'https://www.brooklynmuseum.org/zh-CN/image-services', accessed: '2026-12-07',
    passage: 'You may use and share images from the website for noncommercial purposes with proper attribution.'
  }],
  media: [{
    role: 'source', title, label: title,
    path: '/assets/research/brooklyn-museum/beads-strung-on-cord-12.446.jpg',
    originalUrl: 'https://imgsrv.brooklynmuseum.org/collections/objects/12.446_PS9.jpg?width=3840&quality=75', width: 1051, height: 1536
  }]
}];

export function addBrooklynMuseumRecords(db) {
  const ids = new Set(db.records.map(record => record.id));
  for (const record of brooklynMuseumObjects) {
    if (!ids.has(record.id)) db.records.push(structuredClone(record));
  }
}
