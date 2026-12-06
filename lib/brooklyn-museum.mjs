// 布鲁克林博物馆藏阿伊努串绳玻璃珠（12.446）：馆藏页全文摘抄，接入「图像」。
const title = '串绳玻璃珠';
const caption = '布鲁克林博物馆藏，入藏编号 12.446。阿伊努人，19 世纪末至 20 世纪初，玻璃珠，4 × 126 cm，Herman Stutzer 捐赠。';
const labelEn = 'On ceremonial occasions, some of which are still celebrated in Ainu communities, both men and women wear necklaces of imported glass beads and other materials. When not worn, the necklaces are displayed with other family treasures in the home. The glass beads for these necklaces initially came from China and Russia, but eventually a Japanese company started making them specifically for sale to Ainu customers. Many Ainu necklaces have other high-status, imported materials, such as Japanese metalwork (thimbles, sword fittings, and even cabinetry hardware) or coins.';

export const brooklynMuseumObjects = [{
  id: 'WW-BKM-12-446', title, names: [{lang: 'en', text: 'Beads Strung on Cord'}],
  category: '图像', record_type: 'object', collection_id: 'brooklyn-museum', status: '已整理', revision: 1,
  culture: { text: '阿伊努（Ainu）' }, date_text: '19 世纪末至 20 世纪初', place: '日本 · 北部地区',
  observations: [
    '布鲁克林博物馆（Brooklyn Museum）亚洲艺术部藏阿伊努玻璃珠串，入藏编号 12.446。',
    '题名：Beads Strung on Cord（串绳玻璃珠）。文化：阿伊努（Ainu）。年代：19 世纪末至 20 世纪初（late 19th – early 20th century）。产地：日本北部地区（Northern region, Japan）。',
    '材质：玻璃珠（Glass beads）。类别：首饰（Jewelry）。尺寸：1 9/16 × 49 5/8 英寸，即 4 × 126 cm。',
    '来源：Herman Stutzer 捐赠（Gift of Herman Stutzer）。入藏编号：12.446。展厅：亚洲展厅，日本艺术，二层（Asian Galleries, Arts of Japan, 2nd floor）。所属收藏：亚洲艺术（Asian Art）。',
    '图注：Ainu. Beads Strung on Cord, late 19th – early 20th century. Glass beads, 1 9/16 x 49 5/8 in. (4 x 126 cm). Brooklyn Museum, Gift of Herman Stutzer, 12.446. (Photo: Brooklyn Museum)',
    '展签（Object Label）原文：' + labelEn,
    '展签译文：在仪式场合——其中一些至今仍在阿伊努社区中举行——男女都会佩戴由进口玻璃珠和其他材料制成的项链。不佩戴时，项链与其他家宝一同陈列在家中。这些项链所用的玻璃珠最初来自中国和俄国，后来日本一家公司开始专门生产并向阿伊努顾客出售。许多阿伊努项链还缀有其他显示身份的进口材料，如日本金属制品（顶针、刀装具，甚至橱柜五金件）或钱币。',
    '馆藏页另列「艺术家与制作者：Ainu，馆藏 772 件作品」，照片署名 Brooklyn Museum photograph。图片使用条款：You may use and share images from the website for noncommercial purposes with proper attribution.',
    '珠串编辑器的「项链」预设以本件馆藏照片为复刻对象，按 126 cm 的绳长逐颗记录 95 颗玻璃珠的颜色与直径；「手串」预设取同一组珠色与质感参数组成的 15 颗示例串，并非馆藏实物。'
  ],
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
    role: 'source', title, label: caption,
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
