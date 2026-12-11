const site = 'https://minghuaji.dpm.org.cn';
const directory = site + '/specialTopic/list';
const assets = '/assets/research/minghuaji/';
const museumId = 'palace-museum';
const siteId = 'minghuaji';
const address = '北京市东城区景山前街4号';
const coordinates = {lat:39.91743, lng:116.39078, label:'北京 · 紫禁城'};
const source = (title, url) => ({
  author:'故宫博物院', title, url, language:'zh', accessed:'2026-12-10',
  ...(url.startsWith(site) ? {site:'故宫名画记'} : {})
});

// 按馆方专题列表顺序保留原始编号和列表图路径。宣传图中的线下展期不作为线上开放期限。
const topics = [
  [8, '千秋佳人', '2024/10/16/2c3bd7d1b19848b8a4307dbd6ddef723.png',
    ['中国古代描绘女性人物的绘画在广义上被统称为仕女画，是传统绘画中有着悠久历史和重要影响的经典画科。从六朝的秀骨清像，盛唐的秾丽丰肥，以至宋元的端严秀丽和明清的纤细娇柔，仕女画在发展过程中不仅具有显著的时代特征，塑造了众多佳人形象，更反映出各时代随政治、习俗、风尚更迭，女性社会地位和生活状态的变迁。',
     '早期围绕女性展开的绘画多具有劝诫功能，其目的通过图画树立女子道德、行为的典范。此外，六朝时出现的描绘贵族妇女游乐生活的题材至唐已臻成熟，在教化人伦的功用外，仕女画成为展现女性情态、悦人心目的绘画形式。五代、两宋时期，历史、传说和文学中的女性形象被大量描绘，并成为流行题材。明清时期随着市民文化博兴，仕女画创作更趋通俗化、商业化，《西厢记》《红楼梦》等文学作品提供了新的素材来源。',
     '本展是继“庙堂仪范”“林下风雅”“众生百态”之后，故宫博物院藏历代人物画特展第四期。藉此，我们不仅可以欣赏各时代画家笔下女性的绝代风姿，更能从流传千古、情系家国的动人故事中体味和感悟古代女性的精神，以及其日常生活情趣。'].join('\n\n')],
  [3, '众生百态', '2022/08/29/zsbt.jpg',
    '「村市生涯」以农人、工匠和商贾为题，展现乡村和市井中的生产与交易。北宋开始出现描写城市经济生活的画作，画家对人物的动作、神态和衣纹服饰的描绘也愈加细致。'],
  [1, '新春佳宴', '2022/01/28/3fd97af843734820856f6e7982b07e26.jpg',
    '瑞雪兆丰年　紫禁城里过大年　岁朝清供，平安春信']
];

const exhibitions = topics.map(([id, title, imagePath, summary]) => {
  const url = site + '/specialTopic/view/' + id;
  return {
    id:'minghuaji-' + id, kind:'exhibitions', title, url, summary, curated:true,
    summaryOrigin:id===3?'original-edited':'original', summaryHeading:id===1?'展览单元':'简介',
    sections:id===8?[
      {key:'literature',title:'第一单元 · 文本佳话',origin:'original',text:'早在先秦时期的《九歌》、三国时期的《洛神赋》等文学作品中，就已经出现对女子优美形象的描述，“肩若削成，腰如约素”是时人对于女性美的赞叹。此外，也不乏规诫“妇德尚柔，含章贞吉”的《女史箴》言。这些著作成为早期女性人物绘画的依据。而依托文本创作仕女画也形成一种传统，记录于史册列传的宫嫔、女史，吟咏于诗词歌赋间的仙子、红颜，流传在传奇、小说、戏曲中的侠女、闺秀，都成为仕女画的表现对象。第一单元“文本佳话”选取以历史、传说、文学和民俗文本为题材的绘画，借以展示那些具有传奇色彩的女性人物形象。'},
      {key:'life',title:'第二单元 · 生活情态',origin:'original',text:'“品四时之景物，务要明乎物理，度乎人事”，古代宫廷女子长居禁庭，其生活娱乐仰赖四季变换，从而催生出表现她们一年节令活动的宫中岁时行乐图，春时郊游赏花、夏可倦绣采莲、秋能乞巧拜月、冬则围炉观雪。娱乐嬉戏之外，古代女性在社会生产中还承担着纺织、育儿的社会分工，采桑养蚕、纺纱织布、衍嗣后代是上至后妃、下至民妇的重要职责，耕织、宫蚕、婴戏便是表现女子辛勤劳动、慈爱育子的绘画题材。此外，将女子形象与琴、箫等乐器，芭蕉、梧桐等植物相结合，则体现了古代文人士夫对于女性美的优雅追求。第二单元“生活情态”选取表现女性日常生活及劳动的作品，分为宫廷岁时、桑织、婴戏、奏乐及休憩五部分，借以展示古代女子生活的方方面面。'}
    ]:[],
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
    summaryOrigin:'original-edited',
    summary:'1925年10月10日，故宫博物院在紫禁城开院。博物院以明清两代皇宫及其收藏为基础，保存宫殿建筑群、清宫旧藏和建院后征集的文物。',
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
    summaryOrigin:'original-edited',
    summary:'故宫名画记是故宫博物院官网的中国古代绘画鉴赏栏目，收录《清明上河图》《韩熙载夜宴图》《千里江山图》等院藏名作。画面可连续放大，画中标注还提供音视频导览和相关论文。',
    relatedResources:[museumId, ...exhibitionIds],
    sources:[source('关于名画记',site + '/page/aboutus'),source('全部作品',site + '/paint/list'),
      source('专题列表',directory),source('联系我们',site + '/page/contactus'),source('版权声明',site + '/page/copyright')]
  },
  ...exhibitions
];
