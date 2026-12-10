const site = 'https://minghuaji.dpm.org.cn';
const directory = site + '/specialTopic/list';
const assets = '/assets/research/minghuaji/';
const museumId = 'palace-museum';
const siteId = 'minghuaji';
const address = '北京市东城区景山前街4号';
const coordinates = {lat:39.9163, lng:116.3972, label:'北京 · 紫禁城'};
const source = (title, url) => ({
  author:'故宫博物院', title, url, language:'zh', accessed:'2026-12-10',
  ...(url.startsWith(site) ? {site:'故宫名画记'} : {})
});

// 按馆方专题列表顺序保留原始编号和列表图路径。宣传图中的线下展期不作为线上开放期限。
const topics = [
  [15, '典则：唐宋书画展（二期）', '2026/09/tssh_ent.jpg',
    '二期展出《纺车图卷》《盘车图轴》等作品。前者细写纺线时手、纱线与车轮的配合，后者将视线引向山路上行进的车队。'],
  [14, '典则：唐宋书画展（一期）', '2026/08/26/pc2.jpg',
    '一期从《洛神赋图卷》（宋摹本）、《步辇图卷》到《文苑图卷》，可以对照神话、朝会与文人雅集中的人物衣冠。'],
  [13, '马蹄声起', '2026/02/07/pc_in_v2.jpg',
    '从《王济观马图卷》到郎世宁《乾隆皇帝阅骏图屏》，观马、相马和献马的场面串起了人与马的故事。画中的鞍辔、仪仗与人物装束各有细节可寻。'],
  [12, '百年守护', '2025/10/01/1eba2283863f42c6b4495a75986ff42e.png',
    '专题选自故宫博物院建院百年展「百年守护——从紫禁城到故宫博物院」，汇集《清明上河图卷》《五牛图卷》等作品，回顾书画的收藏与保护。'],
  [10, '万物和生', '2025/06/26/7ccda76c792548d482dbbf23e104b0fc.jpg',
    '画家如何捕捉动物的姿态？黄筌《写生珍禽图卷》将不同物种分列画面，崔白《寒雀图卷》则把一群雀鸟安置在同一段枯枝上。'],
  [9, '嘉兹灵蛇', '2025/01/23/0695e107344c436ab5fc2aa82cb6904b.png',
    '展览把灵蛇与祝寿两个主题并置。从生肖册页、戏曲故事中的蛇，到寿星像与宫廷万寿庆典，画面呈现了不同场合的吉祥寓意。'],
  [8, '千秋佳人', '2024/10/16/2c3bd7d1b19848b8a4307dbd6ddef723.png',
    '故宫博物院藏历代人物画特展第四期以女性形象为主题。对读《湘君湘夫人图轴》《乾隆帝妃古装像轴》，可以观察画家如何用发髻、衣袖和飘带表现想象中的古代女性。'],
  [7, '龙在苍穹', '2024/01/25/lzcq.jpg',
    '从《云龙图卷》中的腾龙，到《法藏寺盘龙松轴》里盘曲的树干，展览将神话中的龙与自然物象中的龙形相互对照。'],
  [6, '绎绎跃新', '2023/01/18/ddyx.jpg',
    '「瑞兔迎新」单元并列《海棠禽兔图轴》《桂花月兔扇》《双兔页》等作品。兔与花木、月色相配，同一题材在立轴、扇面和册页上各有布局。'],
  [3, '众生百态', '2022/08/29/zsbt.jpg',
    '「村市生涯」单元从田间走到街市。《纺车图卷》记录纺线劳作，《货郎图卷》描绘挑担售货的场景，人物的衣着、工具与姿态都能帮助辨认行当。'],
  [2, '青绿意趣', '2022/03/11/bb910a79a7284bddac8e25d0989b2870.jpg',
    '从王希孟《千里江山图卷》到展子虔《游春图卷》，可以沿着山道、水岸与桥梁寻找行旅人物，比较青绿山水中不同尺度的设色与构图。'],
  [1, '新春文化“佳”宴', '2022/01/28/3fd97af843734820856f6e7982b07e26.jpg',
    '专题从「瑞雪兆丰年」展开。除了《渔村小雪图卷》《雪江归棹图卷》中的冬日山水，还可在《冰嬉图卷》中细看冰上活动的队列与冬装。']
];

const exhibitions = topics.map(([id, title, imagePath, summary]) => {
  const url = site + '/specialTopic/view/' + id;
  return {
    id:'minghuaji-' + id, kind:'exhibitions', title, url, summary, curated:true,
    host:'故宫博物院', online:true, posterCover:true, cover:assets + 'topic-' + id + '.webp',
    coverSource:'https://minghuaji-1259446244.cos.ap-beijing.myqcloud.com/ad/' + imagePath,
    relatedResources:[museumId, siteId],
    sources:[source(title, url), source('专题列表（展览主视觉）', directory)]
  };
});
const exhibitionIds = exhibitions.map(row => row.id);

export const palaceMuseumResources = [
  {
    id:museumId, title:'故宫博物院', names:[{lang:'en',text:'The Palace Museum'}],
    kind:'institutions', institutionType:'博物馆', curated:true, buildingSticker:true,
    url:'https://www.dpm.org.cn/', cover:assets + 'taihe-skyline.webp',
    backdropLogo:assets + 'palace-museum.png', logoBox:[20,10,1170,351], facadeWidth:3063,
    place:address, country:'中国', regionId:'110000', coordinates, nodeRefs:['#/atlas/region/110000'],
    summary:'故宫博物院于1925年10月10日在北京紫禁城开院。明清两代的宫殿、清宫旧藏和此后入藏的文物，共同构成这座博物馆的收藏。',
    sections:[{key:'dress', title:'从实物到画中衣冠', text:'院内宫廷历史部保管、研究和陈列织绣等文物。研究服饰时，可以把传世衣物与绘画放在一起看。前者保留用料和针法，后者呈现衣物穿在身上时的层次、姿态与使用场合。'}],
    relatedResources:[siteId, ...exhibitionIds],
    sources:[source('故宫博物院成立','https://www.dpm.org.cn/classify_detail/156833.html'),
      source('太和殿（建筑示意图据馆方照片经 AI 处理）','https://www.dpm.org.cn/explore/building/236465.html'),
      source('关于故宫博物院与内设机构','https://www.dpm.org.cn/About.html'),
      source('联系我们','https://www.dpm.org.cn/singles_detail/252829.html')]
  },
  {
    id:siteId, title:'故宫名画记', kind:'websites', curated:true, host:'故宫博物院',
    url:site + '/', cover:assets + 'minghuaji.png', coverFit:'contain', logo:assets + 'minghuaji.png',
    country:'中国', place:address, regionId:'110000', coordinates, nodeRefs:['#/atlas/region/110000'],
    summary:'故宫名画记是故宫博物院的古代绘画鉴赏网站。读者可以放大画卷，在画面上查看局部标注，并借助音视频导览和研究文章了解作品。',
    sections:[{key:'reading', title:'怎样查找服饰细节', text:'已知画名时，可在「全部作品」中检索。若想比较不同时代的服饰，可从「千秋佳人」看仕女的发式与衣裙，再到「众生百态」看纺织、行商等日常劳作中的装束。画作的创作年代与画中故事的时代有时相隔很远，引用时宜分别注明。'}],
    relatedResources:[museumId, ...exhibitionIds],
    sources:[source('关于名画记',site + '/page/aboutus'),source('全部作品',site + '/paint/list'),
      source('专题列表',directory),source('联系我们',site + '/page/contactus'),source('版权声明',site + '/page/copyright')]
  },
  ...exhibitions
];
