export const chinaIchMuseum = {
  id: 'china-ich-museum',
  title: '中国工艺美术馆 中国非物质文化遗产馆',
  kind: 'institutions',
  buildingSticker: true,
  institutionType: '博物馆',
  cover: '/assets/research/china-ich-museum-cutout.png',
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

const institutions=[
  {id:'cnarts',institutionType:'研究机构',title:'中国艺术研究院',kind:'institutions',summary:'艺术研究、艺术教育与非物质文化遗产保护机构。',url:'https://www.zgysyjy.org.cn/index.html',cover:'/assets/institution-cnarts.png'},
  {id:'cnarts-library',buildingSticker:true,title:'中国艺术研究院艺术与文献馆',kind:'institutions',institutionType:'专题图书馆',summary:'中国艺术研究院的艺术文献收藏与服务机构。',url:'https://lib.zgysyjy.org.cn/',cover:'/assets/research/cnarts-library-building-cutout.png'},
  chinaIchMuseum
];

export function withResearchPresets(resources = []) {
  if (!Array.isArray(resources)) throw new TypeError('resources 必须是数组');
  const ids = new Set(resources.map(row => row?.id));
  return [...resources, ...institutions.filter(row => !ids.has(row.id))];
}
