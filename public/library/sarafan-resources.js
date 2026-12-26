const title='俄罗斯民族志博物馆',url='https://ethnomuseum.ru/',catalog='https://collection.ethnomuseum.ru/';
const base='/assets/research/sarafan/';
const location={
  curated:true,summaryOrigin:'original-edited',country:'俄罗斯',regionId:'world-643',place:'俄罗斯 · 圣彼得堡',
  address:'Инженерная ул., 4/1',coordinates:{lat:59.93806,lng:30.33444,label:title},logo:base+'rem.jpg'
};
const source=(title,url)=>({title,url,accessed:'2026-12-27'});
export const sarafanResources=[
  {...location,id:'rem-spb',kind:'institutions',institutionType:'博物馆',title,url,
    names:[{lang:'ru',text:'Российский этнографический музей'},{lang:'en',text:'Russian Museum of Ethnography'}],
    nodeRefs:['#/region/world-643'],relatedResources:['rem-collections'],
    summary:'博物馆的前身是 1902 年设立的俄罗斯博物馆民族志部。服饰藏品可与采集地点、采集者和穿用场合一起查阅。研究萨拉凡时，可以用这些记录辨别相近裁法在不同社区中的用途。',
    buildingName:'工程街正立面 · Mikhail Bakunin（据共享资源署名） · CC BY 3.0 · 轮廓遮罩',
    cover:base+'museum.jpg',wallCover:base+'museum.jpg',coverAspect:1.5,facadeWidth:1440,
    coverMask:[[0,28],[6,28],[9,16],[17,19],[23,6],[37,8],[39,6],[66,16],[68,27],[70,28],[68,34],[89,41],[89,45],[100,48],[100,100],[0,100]],
    sources:[source('История музея',url+'about/museum_history/'),source('Контакты',url+'about/contacts/'),
      source('馆舍照片 · Mikhail Bakunin · Wikimedia Commons','https://commons.wikimedia.org/wiki/File:Этнографический_музей_(СПБ).jpg'),
      source('CC BY 3.0 · 署名许可','https://creativecommons.org/licenses/by/3.0/'),source('馆标 · Коллекции онлайн',catalog)]},
  {...location,id:'rem-collections',kind:'websites',title:'俄罗斯民族志博物馆数字馆藏',url:catalog,
    names:[{lang:'ru',text:'Российский этнографический музей · Коллекции онлайн'}],
    host:title,relatedResources:['rem-spb'],cover:base+'museum.jpg',brandHeading:true,
    siteImages:[{src:base+'rem.jpg',alt:'Российский этнографический музей',background:'#ffffff'},{src:base+'museum.jpg',alt:'俄罗斯民族志博物馆 · Mikhail Bakunin · CC BY 3.0'}],
    summary:'从「Экспонаты」查询实物，也可循考察队和采集者浏览。用 сарафан 检索裙装，再对照每件藏品的民族、旧行政区、年代、尺寸和制作技法。馆藏号 РЭМ 1734-2 可见宽肩带黑呢萨拉凡及其胸饰。',
    sources:[source('Коллекции онлайн',catalog),source('馆舍 · Mikhail Bakunin · CC BY 3.0','https://commons.wikimedia.org/wiki/File:Этнографический_музей_(СПБ).jpg'),source('Сарафан · РЭМ 1734-2',catalog+'entity/OBJECT/415582')]}
];
