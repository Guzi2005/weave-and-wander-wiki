const title='俄罗斯民族志博物馆',url='https://ethnomuseum.ru/',catalog='https://collection.ethnomuseum.ru/';
const base='/assets/research/sarafan/';
const location={
  curated:true,summaryOrigin:'original-edited',country:'俄罗斯',regionId:'world-643',place:'俄罗斯 · 圣彼得堡',
  address:'Инженерная ул., 4/1',coordinates:{lat:59.93806,lng:30.33444,label:title},logo:base+'rem.jpg'
};
const source=(title,url)=>({title,url,accessed:'2026-12-27'});
const intro=(text,summary,sourceUrl)=>({
  curated:true,summaryOrigin:'original',summary,summarySourceUrl:sourceUrl,summaryTranslation:'original',
  sections:[{key:'original',title:'原文',lang:'ru',origin:'original',text,sourceUrl}]
});
const remPress=url+'files/PDF/PrssReliz/2026/rem_press-reliz_filial_na_sahaline_1.pdf#page=3';
const palace='https://rusmuseum.ru/',portal='https://rusmuseumvrm.ru/',island='https://site.kizhi.karelia.ru/';
export const costumeTour={
  title:'18 至 20 世纪俄罗斯女性民间服饰',
  url:portal+'data/vtours/zhen_nar_kost/index.php?lp=1_1&lang=ru',
  source:portal+'online_resources/virtual_tours/virtualniy_tur_zhenskiy_narodniy_kostyum/index.php',
  text:'2014-03-05 至 2014-05-12，俄罗斯博物馆在贝努瓦馆展出 50 套节庆服饰，合计 400 多件。2022 年推出的俄英双语虚拟展厅可按平面图选厅，放大查看服饰细节，阅读馆员注释，收听部分展品的语音导览。'
};
const russian={sidebarMap:'圣彼得堡 · 米哈伊洛夫宫',country:'俄罗斯',regionId:'world-643',nodeRefs:['#/region/world-643'],
  place:'俄罗斯 · 圣彼得堡',address:'米哈伊洛夫宫 · Инженерная ул., 4',
  coordinates:{lat:59.93872,lng:30.33231,label:'俄罗斯博物馆 · 米哈伊洛夫宫'},cover:base+'palace.webp'};
const kizhi={country:'俄罗斯',regionId:'world-643',nodeRefs:['#/region/world-643'],
  place:'俄罗斯 · 卡累利阿共和国',address:'奥涅加湖基日岛 · остров Кижи',
  coordinates:{lat:62.06775,lng:35.22346,label:'基日岛 · 木构教堂群'},cover:base+'kizhi.webp',logo:base+'kizhi.png'};
const palaceImage='米哈伊洛夫宫 · A.Savin · CC BY-SA 3.0',kizhiImage='基日岛木构教堂群 · Laban66 · CC BY-SA 3.0';
const license=source('CC BY-SA 3.0','https://creativecommons.org/licenses/by-sa/3.0/');
const palaceSources=[source(palaceImage,'https://commons.wikimedia.org/wiki/File:Spb_06-2012_MichaelPalace.jpg'),license];
const kizhiSources=[source(kizhiImage,'https://commons.wikimedia.org/wiki/File:Kishi_church_0.jpg'),license,source('馆标',island+'include/index/logo.png')];
export const sarafanResources=[
  {...location,id:'rem-spb',kind:'institutions',institutionType:'博物馆',title,url,
    names:[{lang:'ru',text:'Российский этнографический музей'},{lang:'en',text:'Russian Museum of Ethnography'}],
    nodeRefs:['#/region/world-643'],relatedResources:['rem-collections'],
    ...intro('Российский этнографический музей – один из крупнейших этнографических музеев мира, расположенный в центре Санкт-Петербурга.',
      '俄罗斯民族志博物馆坐落在圣彼得堡市中心，是世界上规模最大的民族志博物馆之一。',remPress),
    buildingName:'工程街正立面 · Mikhail Bakunin（据共享资源署名） · CC BY 3.0 · 轮廓遮罩',
    cover:base+'museum.jpg',wallCover:base+'museum.jpg',coverAspect:1.5,facadeWidth:1440,
    coverMask:[[0,28],[6,28],[9,16],[17,19],[23,6],[37,8],[39,6],[66,16],[68,27],[70,28],[68,34],[89,41],[89,45],[100,48],[100,100],[0,100]],
    sources:[source('馆方新闻稿 · 第 3 页',remPress),source('История музея',url+'about/museum_history/'),source('Контакты',url+'about/contacts/'),
      source('馆舍照片 · Mikhail Bakunin · Wikimedia Commons','https://commons.wikimedia.org/wiki/File:Этнографический_музей_(СПБ).jpg'),
      source('CC BY 3.0 · 署名许可','https://creativecommons.org/licenses/by/3.0/'),source('馆标 · Коллекции онлайн',catalog)]},
  {...location,id:'rem-collections',kind:'websites',showHostLocation:true,title:'俄罗斯民族志博物馆数字馆藏',url:catalog,
    names:[{lang:'ru',text:'Российский этнографический музей · Коллекции онлайн'}],
    host:title,relatedResources:['rem-spb'],cover:base+'museum.jpg',brandHeading:true,
    siteImages:[{src:base+'rem.jpg',alt:'Российский этнографический музей',background:'#ffffff'},{src:base+'museum.jpg',alt:'俄罗斯民族志博物馆 · Mikhail Bakunin · CC BY 3.0'}],
    ...intro('Этнографические коллекции. Предметы и фотографии, хранящие историю, быт и память народов.',
      '民族志藏品。实物和照片保存着各民族的历史、日常生活与记忆。',catalog),
    sources:[source('Коллекции онлайн',catalog),source('馆舍 · Mikhail Bakunin · CC BY 3.0','https://commons.wikimedia.org/wiki/File:Этнографический_музей_(СПБ).jpg'),source('Сарафан · РЭМ 1734-2',catalog+'entity/OBJECT/415582')]},
  {...russian,id:'state-russian-museum',kind:'institutions',institutionType:'博物馆',title:'俄罗斯博物馆',url:palace,
    names:[{lang:'ru',text:'Государственный Русский музей'}],relatedResources:['virtual-russian-museum'],
    ...intro('Русский музей — это крупнейшее в мире собрание русского искусства.',
      '俄罗斯博物馆拥有世界上规模最大的俄罗斯艺术收藏。',palace+'pages/about/'),
    logo:base+'rmlogo.svg',buildingName:palaceImage,wallCover:russian.cover,coverAspect:1920/869,facadeWidth:1920,
    coverMask:[[0,50],[5,49],[5,33],[2,30],[5,30],[5,26],[17,26],[22,32],[37,32],[37,29],[49,24],[61,29],[61,32],[77,32],[81,26],[93,26],[93,30],[96,30],[93,34],[93,48],[100,45],[100,100],[0,100]],
    sources:[source('О музее · 馆标',palace+'pages/about/'),source('Михайловский дворец',palace+'museums/mikhailovsky-palace/'),...palaceSources]},
  {...russian,id:'virtual-russian-museum',kind:'websites',virtualTour:costumeTour,title:'虚拟俄罗斯博物馆',url:portal,
    names:[{lang:'ru',text:'Виртуальный Русский музей'}],host:'俄罗斯博物馆',relatedResources:['state-russian-museum'],
    ...intro('Портал «Виртуальный Русский музей» отражает деятельность Русского музея в области информационных технологий.',
      '“虚拟俄罗斯博物馆”门户网站展示俄罗斯博物馆在信息技术领域的工作。',portal+'about_project/index.php'),
    logo:base+'vrlogo.png',brandHeading:true,showHostLocation:true,
    siteImages:[{src:base+'vrlogo.png',alt:'Виртуальный Русский музей',background:'#fff'},{src:russian.cover,alt:palaceImage}],
    sources:[source('О проекте',portal+'about_project/index.php'),source('Женский народный костюм в России XVIII–XX веков',costumeTour.source),source('Женский праздничный костюм · В-2823 / Тк-557',portal+'data/collections/folk_art/v-2823_tk-557/index.php'),source('Сарафан · Гр.Б-1611 / Рубаха · В-740',portal+'data/collections/folk_art/gr.b-1611/index.php?lang=ru'),source('Повойник · В-2990',portal+'data/collections/folk_art/v-2990/index.php'),source('站标',portal+'inc/390_logo_ru.png'),...palaceSources]},
  {...kizhi,id:'kizhi-museum',kind:'institutions',institutionType:'博物馆',title:'基日博物馆',url:island,
    names:[{lang:'ru',text:'Государственный историко-архитектурный и этнографический музей-заповедник «Кижи»'}],
    relatedResources:['kizhi-library'],buildingName:kizhiImage,wallCover:kizhi.cover,coverAspect:1.55,facadeWidth:1550,
    coverMask:[[0,90],[21,87],[21,72],[26,72],[29,54],[31,59],[32,51],[34,60],[36,55],[39,68],[37,69],[37,76],[44,76],[45,61],[48,52],[52,42],[55,45],[55,33],[59,20],[62,35],[61,41],[65,40],[71,62],[72,76],[79,77],[82,86],[100,90],[100,100],[0,100]],
    ...intro('Музей-заповедник «Кижи» — один из крупнейших в России музеев под открытым небом.',
      '基日博物馆保护区是俄罗斯规模最大的露天博物馆之一。',island+'info/'),
    sources:[source('О музее-заповеднике «КИЖИ»',island+'info/'),...kizhiSources]},
  {...kizhi,id:'kizhi-library',kind:'websites',title:'基日博物馆电子图书馆',url:island+'library/',
    names:[{lang:'ru',text:'Электронная библиотека музея-заповедника «Кижи»'}],
    host:'基日博物馆',relatedResources:['kizhi-museum'],showHostLocation:true,brandHeading:true,
    ...intro('Электронная библиотека. Публикации о музее-заповеднике «Кижи». Монографии, сборники, материалы научных конференций.',
      '电子图书馆收录有关基日博物馆保护区的出版物，包括专著、文集和学术会议资料。',island+'library/'),
    siteImages:[{src:kizhi.logo,alt:'Музей-заповедник «Кижи»',background:'#fff'},{src:kizhi.cover,alt:kizhiImage}],
    sources:[source('Электронная библиотека',island+'library/'),...kizhiSources]}
];
