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
    '仕女画的题材随时代而变。早期作品多以女性故事劝诫世人，描绘贵族妇女游乐的题材到唐代已趋成熟。五代、两宋盛行描画历史、传说和文学中的女性。明清画家又从《西厢记》《红楼梦》等作品中取材。'],
  [3, '众生百态', '2022/08/29/zsbt.jpg',
    '「村市生涯」以农人、工匠和商贾为题，展现乡村和市井中的生产与交易。北宋开始出现描写城市经济生活的画作，画家对人物的动作、神态和衣纹服饰的描绘也愈加细致。'],
  [1, '新春文化“佳”宴', '2022/01/28/3fd97af843734820856f6e7982b07e26.jpg',
    '瑞雪兆丰年　紫禁城里过大年　岁朝清供，平安春信']
];

const exhibitions = topics.map(([id, title, imagePath, summary]) => {
  const url = site + '/specialTopic/view/' + id;
  return {
    id:'minghuaji-' + id, kind:'exhibitions', title, url, summary, curated:true,
    summaryOrigin:id===1?'original':'original-edited', summaryHeading:id===1?'展览单元':'简介',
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
