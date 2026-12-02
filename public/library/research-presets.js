export const chinaIchMuseum = {
  id: 'china-ich-museum',
  title: '中国工艺美术馆 中国非物质文化遗产馆',
  kind: 'institutions',
  buildingSticker: true,
  institutionType: '博物馆',
  cover: '/assets/research/china-ich-museum-cutout.png',
  wallCover: '/assets/research/china-ich-museum-wall.webp',
  place: '北京市朝阳区湖景东路16号',
  regionId: '110000',
  url: 'https://www.gmfyg.org.cn/service',
  nodeRefs: ['#/atlas/region/110000'],
  summary: '中国工艺美术馆、中国非物质文化遗产馆是隶属于文化和旅游部的公益一类事业单位，收藏展示中国工艺美术精品与非物质文化遗产代表性项目，开展研究、数字化保护、展览交流及公共教育。',
  sections: [
    {
      title: '建筑与区位',
      text: '馆舍建筑面积91126平方米，地上六层、地下两层，设7个展厅和1个多功能厅。场馆位于北京中轴线北延长线，处在奥林匹克水系与中国共产党历史展览馆之间，地址为北京市朝阳区湖景东路16号。'
    },
    {
      title: '馆藏',
      text: '馆藏涵盖玉雕、石雕、竹木雕、牙角骨雕、织染绣、陶瓷、漆器漆艺、金属工艺、玻璃、唐卡及民族民间（综合）11个门类，以新中国成立后创作的工艺美术作品为主，其中1895件套为工艺美术精珍。四件大型翡翠艺术珍品《岱岳奇观》《含香聚瑞》《群芳揽胜》《四海腾欢》为代表性馆藏。'
    }
  ],
  sources: [
    {title: '参观服务与馆址', url: 'https://www.gmfyg.org.cn/service'},
    {title: '我馆概况', url: 'https://www.gmfyg.org.cn/overview/info'}
  ]
};

const presets=[
  {
    id:'moroccan-caftan-2026', kind:'exhibitions', title:'天方织绣：摩洛哥传统服饰展',
    posterCover:true, cover:'/assets/research/moroccan-caftan-2026.png',
    host:'中国丝绸博物馆', place:'中国丝绸博物馆 · 纺织品文物修复展示馆、锦绣廊二楼',
    startDate:'2026-06-24', endDate:'2026-09-23',
    url:'https://www.chinasilkmuseum.com/yz/info_18.aspx?itemid=31764',
    gallery:['gallery-1.jpg','gallery-2.jpg','gallery-3.jpg','gallery-4.jpg','gallery-5.jpg','gallery-6.png']
      .map(file=>'/assets/research/moroccan-caftan/'+file),
    articleBlocks:[
      {text:'中国丝绸博物馆主办此次展览，摩洛哥王国文化部及其驻华大使馆提供支持。'},
      {image:'/assets/research/moroccan-caftan/figure-1.jpg'},
      {text:'卡夫坦在摩洛哥的礼仪生活中占有重要地位。其制作结合织造、刺绣与珠饰工艺，相关传统于2025年列入联合国教科文组织人类非物质文化遗产代表作名录。'},
      {image:'/assets/research/moroccan-caftan/figure-2.jpg'},
      {text:'五个展览单元从礼仪、地域风格、配饰、设计传承和婚庆习俗切入。展出的卡夫坦和配饰来自菲斯、拉巴特、得土安、乌季达等地。'},
      {image:'/assets/research/moroccan-caftan/figure-3.jpg'},
      {text:'展品可见盘扣、编带、钉珠及兰达刺绣饰带，也包括特克希塔礼服和各地的新娘婚服。'},
      {image:'/assets/research/moroccan-caftan/figure-4.jpg'},
      {text:'中摩双方共同策划传统服饰部分，摩洛哥设计团队则带来了当代婚礼与庆典服装。'}
    ]
  },
  {id:'cnarts',institutionType:'研究机构',title:'中国艺术研究院',kind:'institutions',summary:'艺术研究、艺术教育与非物质文化遗产保护机构。',url:'https://www.zgysyjy.org.cn/index.html',cover:'/assets/institution-cnarts.png'},
  {id:'cnarts-library',buildingSticker:true,title:'中国艺术研究院艺术与文献馆',kind:'institutions',institutionType:'专题图书馆',summary:'中国艺术研究院的艺术文献收藏与服务机构。',url:'https://lib.zgysyjy.org.cn/',wallCover:'/assets/research/cnarts-library-building-wall.webp',cover:'/assets/research/cnarts-library-building-cutout.png'},
  chinaIchMuseum
];

export function withResearchPresets(resources = []) {
  if (!Array.isArray(resources)) throw new TypeError('resources 必须是数组');
  const ids = new Set(resources.map(row => row?.id));
  return [...resources, ...presets.filter(row => !ids.has(row.id))];
}
