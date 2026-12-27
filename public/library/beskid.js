const base='https://www.beskidartdeco.pl/';
const assets='/assets/research/beskid-art-deco/';
const name='Beskid Art Deco';
const cite=(title,path)=>({author:name,title,url:new URL(path,base).href,accessed:'2026-12-27'});
const about=cite('O nas · 工作室自述','');
const terms=cite('Regulamin · 经营主体与地址','pl/i/Regulamin/1');
const clothing=cite('Stroje ludowe · 地方服饰','pl/c/Stroje-ludowe/89');
const blouse=cite('Bluzeczka dziecięca ręcznie haftowana do stroju krakowskiego · 克拉科夫儿童衬衫','pl/p/Bluzeczka-dziecieca-recznie-haftowana-do-stroju-krakowskiego/254');
const mark=cite('Beskid Art Deco · 标志','skins/user/rwd_shoper_1/images/logo.png');
const common={
  country:'波兰',place:'波兰 · 小波兰省 · Poznachowice Dolne',regionId:'world-616',nodeRefs:['#/region/world-616'],
  curated:true,summaryOrigin:'original-edited',logo:assets+'logo.png',url:base
};
export const beskidResources=[
  {
    ...common,id:'beskid-art-deco',kind:'institutions',institutionType:'复原工作室',
    title:'Beskid Art Deco 工作室',names:[{lang:'pl',text:name}],
    address:'Poznachowice Dolne 52, 32-412 Wiśniowa',
    coordinates:{lat:49.81417,lng:20.11751,label:'Poznachowice Dolne（村庄位置）'},
    cover:assets+'brand.png',nonArchitectural:true,buildingName:'工作室标识 · Made in Małopolska',
    relatedResources:['beskid-art-deco-pl'],
    summary:'Beskid Art Deco 位于波兰南部的小波兰省，量身制作地方服饰，也接做采用民间纹样的现代服装。工作室缝制紧身胸衣、衬衫、裙子、短外套和背心，并为整套服饰配制串珠项链、花冠和帽子。',
    sections:[
      {key:'needlework',title:'刺绣与花边',origin:'original-edited',sourceUrl:base,
        text:'工作室的刺绣全部由手工完成，衣边常用钩针花边或梭编花边装饰。选用的纹样来自克拉科夫、西里西亚、圣十字山区和贝斯基德山区等地。'},
      {key:'krakow',title:'克拉科夫儿童衬衫',origin:'original-edited',sourceUrl:blouse.url,
        text:'一件为克拉科夫地方服饰制作的儿童短袖衬衫，以白色棉布为底，施彩色平绣，袖口接钩针花边。订制时可指定地区，也可提供自己的刺绣图样。'}
    ],
    sources:[about,blouse,terms,mark,cite('工作室标识 · Made in Małopolska','userdata/public/assets//madeinm.PNG'),
      {author:'GeoNames',title:'Poznachowice Dolne · 村庄坐标',url:'https://www.geonames.org/761329/poznachowice-dolne.html',accessed:'2026-12-27'}]
  },
  {
    ...common,id:'beskid-art-deco-pl',kind:'websites',studioCategory:'复原工作室',title:name,
    relatedResources:['beskid-art-deco'],cover:assets+'home.webp',siteSplit:64,siteUpper:60,
    siteImages:[{src:common.logo,alt:name+' 标志'},{src:assets+'home.webp',alt:'首页页眉与尺码表入口',homepage:true},{src:assets+'menu.webp',alt:'首页分类导航'}],
    summary:'Beskid Art Deco 的波兰语官网展示工作室的地方服饰、配件和手工艺品。目录将地方服饰（Stroje ludowe）和民俗风格时装（Styl Folk）分列，另设男装与童装栏目。',
    sections:[{key:'catalogue',title:'服饰目录',origin:'original-edited',sourceUrl:clothing.url,
      text:'在 Stroje ludowe 中可以按单件查看衣装及配饰。Dodatki 栏收录串珠项链、花冠、衬裙和围裙。部分款式页列出样衣实测尺寸、用料和可订制的绣样。'}],
    sources:[about,clothing,blouse,mark]
  }
];
