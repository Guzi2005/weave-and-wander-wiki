export const polishAtlas='https://ptl.info.pl/dzialalnosc-wydawnicza/serie-ptl/52,Atlas-Polskich-Strojow-Ludowych.html';
const society='Polskie Towarzystwo Ludoznawcze';
const university='Uniwersytet Wrocławski';
const history='https://ptl.info.pl/145';
const site='https://uwr.edu.pl/';
const cite=(author,title,url)=>({author,title,url,accessed:'2026-12-13'});
const societyHistory=cite(society,'Biblioteka naukowa im. Jana Czekanowskiego',history);
const bookHistory=cite(society,'The Jan Czekanowski Library of PES','https://en.ptl.info.pl/the-jan-czekanowski-library/the-history-of-library');
const base={
  kind:'institutions',country:'波兰',regionId:'world-616',nodeRefs:['#/region/world-616'],
  curated:true,summaryOrigin:'original-edited'
};

export const polishSociety={
    ...base,logo:'/assets/research/ptl-logo.png',logoOnly:true,cover:'/assets/research/ptl-logo.png',native:society,abbr:'PTL',lang:'pl',code:'616',id:'ptl',title:'波兰民族学会',institutionType:'协会与学会',
    names:[{lang:'pl',text:society},{lang:'pl',text:'PTL'},{lang:'en',text:'Polish Ethnological Society'},{lang:'en',text:'PES'}],
    // GAMMA 楼内定位，OpenStreetMap way/101139661。
    coordinates:{lat:51.10774,lng:16.97038,label:'PTL（GAMMA 楼）'},
    place:'波兰弗罗茨瓦夫',address:'ul. Muchoborska 18, budynek GAMMA, 54-424 Wrocław',url:'https://ptl.info.pl/',
    summary:'波兰民族学会于 1895 年在利沃夫成立。学会记录和研究不同群体的文化生活，尤其关注民间文化与地方传统。除开展田野研究、举办学术会议和讲座外，学会还整理民族志档案，出版民族学、人类学和民俗学著作。',
    sections:[{key:'atlas',title:'服饰图集',origin:'original-edited',text:'1948 年，学会与波兰文化艺术部签订《波兰民俗服饰图集》的出版协议。图集自 1949 年起分地区出版。各册以地图标示服饰的流行范围，分别介绍男女衣装的用料、制作和装饰。'}],
    sources:[
      cite(society,'Aims & Activity','https://en.ptl.info.pl/about-pes/aims-and-activity'),
      cite(society,'Historia Polskiego Towarzystwa Ludoznawczego','https://ptl.info.pl/o-ptl/historia'),
      cite(society,'Atlas Polskich Strojów Ludowych',polishAtlas),
      cite(society,'Kontakt','https://ptl.info.pl/kontakt')
    ]
};

export const leborkMuseum={
  ...base,id:'muzeum-lebork',title:'伦堡博物馆',native:'Muzeum w Lęborku',lang:'pl',institutionType:'博物馆',
  names:[{lang:'pl',text:'Muzeum w Lęborku'}],place:'波兰 · Lębork',address:'ul. Młynarska 14–15, 84-300 Lębork',
  url:'https://www.muzeum.lebork.pl/',logo:'/assets/research/lebork.svg',cover:'/assets/research/lebork.jpg',
  summary:'伦堡博物馆位于波兰伦堡市。馆方在民族志栏目中介绍卡舒比刺绣，刊有一幅带波兰语题名的纹样图表。',
  sections:[],relatedLinks:[
    {href:'#/asset/WW-IMG-PL-KASZUBY',label:'卡舒比刺绣纹样图表',category:'影像'},
    {href:'#/asset/WW-PAT-PL-KASZUBY',label:'卡舒比刺绣',category:'纹样'}
  ],
  sources:[{author:'Tomasz Górny (Nemo5576)',title:'馆舍照片 · Lebork Muzeum DSC 2514 · 2012-07-11 · CC BY-SA 3.0 PL',url:'https://commons.wikimedia.org/wiki/File:Lebork_Muzeum_DSC_2514.jpg',accessed:'2026-12-29'},
    ...[['Kontakt','https://www.muzeum.lebork.pl/dane-kontaktowe/'],['Haft kaszubski','https://www.app.muzeum.lebork.pl/etnografia/haft-kaszubski-2/']].map(([title,url])=>({author:'Muzeum w Lęborku',title,url,accessed:'2026-12-29'}))]
};
export const polishInstitutions=[
  leborkMuseum,
  {
    ...base,id:'jan-czekanowski-library',title:'扬·切卡诺夫斯基图书馆',institutionType:'专题图书馆',
    names:[{lang:'pl',text:'Biblioteka Naukowa im. Jana Czekanowskiego'},{lang:'en',text:'The Jan Czekanowski Library of PES'}],
    institutionLinks:[
      {id:'ptl',label:'创办学会',inverse:'所办图书馆'},
      {id:'university-of-wroclaw',label:'原合作大学',inverse:'原合作图书馆',period:'1953–2024'}
    ],
    summary:'扬·切卡诺夫斯基图书馆与波兰民族学会于 1895 年在利沃夫一同成立，专藏民族学、文化人类学和民俗学文献。图书馆与各国学术机构交换出版物，收集了多种小印数民族志著作，以及《Anthropos》《Man》《Český lid》等期刊的成套卷册。',
    sections:[
      {key:'locations',title:'馆址沿革',origin:'original-edited',text:'图书馆早年与利沃夫的扬·卡齐米日大学有联系。第二次世界大战后，馆藏先迁至卢布林，1952 年短暂迁至波兹南，1953 年迁入弗罗茨瓦夫大学的校舍。此后，该馆曾纳入这所大学的专题图书馆体系。'},
      {key:'transfer',title:'馆藏去向',origin:'original-edited',text:'2024 年 8 月，弗罗茨瓦夫大学终止了向学会提供场地和借用藏书的协议。学会随后将原馆藏无偿移交给位于华沙的波兰国家图书馆，仅在理事会新址留存本会出版的期刊和丛书。'}
    ],
    sources:[societyHistory,bookHistory]
  },
  {
    ...base,id:'university-of-wroclaw',title:'弗罗茨瓦夫大学',institutionType:'大学',
    names:[{lang:'pl',text:university},{lang:'pl',text:'UWr'},{lang:'en',text:'University of Wrocław'}],
    place:'波兰 · 弗罗茨瓦夫',url:site,
    summary:'弗罗茨瓦夫大学的历史可追溯至 1702 年创办的利奥波德大学。1811 年，该校与奥得河畔法兰克福的维亚德里纳大学合并。1945 年，来自利沃夫等地的学者来到弗罗茨瓦夫，参与战后大学的重建。',
    sections:[{key:'ethnology',title:'民族学藏书',origin:'original-edited',text:'1953 年，波兰民族学会的藏书迁入大学校舍。学会的扬·切卡诺夫斯基图书馆曾在大学专题图书馆体系内运行，双方的馆舍和藏书借用协议于 2024 年终止。'}],
    sources:[cite(university,'Historia',site+'o-uniwersytecie/historia/'),societyHistory]
  }
];
