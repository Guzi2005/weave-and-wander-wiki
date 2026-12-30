// 原图地址见 public/assets/research/portraits/sources.json。
const asset = file => '/assets/research/portraits/' + file;
const photo = (cover, buildingName, logo) => ({
  cover: asset(cover), buildingName, logoOnly: false,
  ...(logo && {logo: asset(logo)})
});
// 活动、馆藏与室内照可用于详情和分类卡片，但不放入建筑天际线。
const subject = (...args) => ({...photo(...args), nonArchitectural: true});
const institutions = {
  'jp-bunka': photo('jp-bunka.jpg', '文化厅京都厅舍'),
  ekgt: {...subject('ekgt.jpg', '委员会官网的刺绣与织物', 'ekgt-logo.jpg'),
    wallCover:'https://ekgt.lt/thumbs/image/naujienos/2025/DSC_0046.JPG',
    linkedInterior:'委员会维尔纽斯办公场所 · 2025-05-21 画展开幕现场'},
  ptl: subject('ptl.jpg', '学会所属图书馆的书架'),
  'iea-ras': subject('iea.jpg', '研究所九十周年纪念图', 'iea-logo.png'),
  sutd: photo('sutd.jpg', '大学主楼', 'sutd-logo.jpg'),
  'jan-czekanowski-library': {
    ...subject('czekanowski.jpg', '图书馆阅览室'),
    logo: '/assets/research/ptl-logo.png', logoLabel: '所属波兰民族学会标志'
  },
  'university-of-wroclaw': photo('wroclaw.jpg', '奥得河畔的大学主楼', 'wroclaw-logo.webp'),
  'vilnius-ethnic-culture-centre': subject('vilnius.jpg', '维尔纽斯河畔活动'),
  'lt-lts': subject('lts.jpg', '民间艺术作品展陈'),
  rahvaroivas: subject('rahvaroivas.webp', '爱沙尼亚传统服饰'),
  'peking-university': photo('pku.jpg', '北京大学西门', 'pku-logo.png'),
  'peking-university-digital-humanities': subject('pkudh.png', '数字人文会议海报', 'pkudh-logo.png'),
  'fu-jen-catholic-university': photo('fju.jpg', '辅仁大学校园建筑'),
  'fju-chinese-costume-culture-center': subject('ctccc.jpg', '中心首页的织绣纹样', 'ctccc-logo.gif'),
  'university-of-leeds': photo('leeds.jpg', '利兹大学大礼堂', 'leeds-logo.svg'),
  'shanghai-textile-costume-museum': photo('smtc.webp', '东华大学校内馆舍'),
  'guizhou-provincial-museum': photo('guizhou.jpg', '贵州省博物馆新馆'),
  'shanghai-history-museum': photo('shm.jpg', '上海市历史博物馆馆舍', 'shm-logo.png')
};

// 保留站点墙上的原标志和管理员已保存的选择，补充详情页拼图。
const sitePhotos = {
  'china-folklore': {src: asset('folklore.jpg'), alt: '中国民俗学会年会'},
  'black-silk': {src: asset('black-silk.jpg'), alt: '京の黒染屋官网的染色服装'},
  'shadow-digital-museum': {src: asset('shadow.png'), alt: '皮影数字博物馆首页的头茬'},
  'australian-museum-site': {src: asset('am.jpg'), alt: '澳大利亚博物馆正面'},
  minghuaji: {src: '/assets/research/minghuaji/topic-8.webp', alt: '故宫名画记「千秋佳人」专题'},
  'chinese-traditional-music-archive': {src: '/assets/research/chinese-traditional-music-archive-home.png', alt: '中国传统音乐录音档案首页', homepage: true}
};

const credits = {
  'peking-university': ['維基小霸王', '北京大学西门 · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:West_Gate_of_Peking_University.jpg'],
  'jp-bunka': ['Indiana jo', '京都厅舍 · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:文化庁京都庁舎_03.jpg'],
  'guizhou-provincial-museum': ['維基小霸王', '贵州省博物馆 · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:贵州省博物馆_远.jpg'],
  'university-of-wroclaw': ['Jar.ciurus', '弗罗茨瓦夫大学 · CC BY-SA 3.0 PL', 'https://commons.wikimedia.org/wiki/File:Wroclaw_-_Uniwersytet_Wroclawski_o_poranku.jpg'],
  'shanghai-history-museum': ['澎湃新闻', '上海市历史博物馆建筑群', 'https://www.thepaper.cn/newsDetail_forward_22540493'],
  'shanghai-textile-costume-museum': ['Mindtrip', '东华大学馆舍照片', 'https://mindtrip.ai/attraction/shanghai-region/donghua-university/at-LyD04oCd'],
  sutd: ['Forento', '圣彼得堡国立工业技术与设计大学主楼', 'https://forento.ru/rent/spb/guide/place/401079'],
  'china-folklore': ['中国社会科学网', '中国民俗学会年会现场', 'https://www.cssn.cn/skgz/bwyc/202510/t20251025_5920739.shtml']
};

export function withResearchImages(entry) {
  const {id} = entry;
  const credit = credits[id];
  if(id==='ekgt'){
    entry={...entry,sources:[...entry.sources,
      {author:'EKGT',title:'封面 · 维尔纽斯办公场所画展开幕现场（官网配图，未单列摄影署名和转载许可）',
        url:'https://ekgt.lt/naujienos/petroneles-gerlikienes-ir-pranciskaus-gerliko-tapybos-darbu-paroda.html',accessed:'2026-12-30'},
      {author:'EKGT',title:'联系方式 · Gedimino pr. 60, Vilnius',
        url:'https://ekgt.lt/struktura-ir-kontaktine-informacija/kontaktai-pasiteirauti/',accessed:'2026-12-30'}]};
  }
  if (credit) {
    const [author, title, url] = credit;
    entry = {...entry, sources: [...entry.sources, {author, title, url, accessed: '2026-12-16'}]};
  }
  if (institutions[id]) return {...entry, ...institutions[id]};
  if (id === 'fourdculture') return {...entry, logo: entry.cover};
  if (!sitePhotos[id]) return entry;
  const music = id === 'chinese-traditional-music-archive';
  const logo = music ? asset('music-logo.png') : entry.logo || entry.cover;
  const mark = {src: logo, alt: entry.title + '标志'};
  if (music || id === 'black-silk') mark.background = '#302c30';
  return {...entry, logo, siteImages: [mark, sitePhotos[id]]};
}
