const assets='/assets/research/rattvik/';
const base='https://www.rattvikshemslojd.se/';
const museum='Göteborgs stadsmuseum';
const shop='Rättviks Hemslöjd';
const society='Rättviks Hemslöjdsförening';
const portal='https://samlingar.goteborgsstadsmuseum.se/';
const union='https://hemslojden.org/forening/dalarnas-hemslojdsforbund/rattviks-hemslojdsforening/';
const collection='https://digitaltmuseum.se/search/?q=wrhf&aq=owner%3F%3A%22S-HS%22';
const cite=(author,title,url)=>({author,title,url,accessed:'2026-12-30'});
const common={country:'瑞典',regionId:'world-752',curated:true,summaryOrigin:'original-edited'};
const local={...common,place:'瑞典 · 达拉纳 · Rättvik',address:'Hemslöjdsstugan, Torget, 795 30 Rättvik',
  logo:assets+'logo.jpg',coordinates:{lat:60.87222,lng:15.11556,label:'Rättvik 镇区参考点'},
  nodeRefs:['#/region/world-752'],
  relatedLinks:[{href:'#/asset/WW-GSM-39450',category:'地方服饰人偶',label:'Rättvik 服饰人偶',cover:assets+'3.jpg'}]};
const townSources=[cite(shop,'Kontakt · Butiken / Förening',base+'kontakt/'),
  cite('Wikipedia (sv)','Rättvik · 坐标','https://sv.wikipedia.org/wiki/Rättvik'),
  cite(shop,'网站页眉标志','https://rattvikshemslojd.se/wp-content/uploads/2023/01/logga.jpg')];
const city={...common,place:'瑞典 · 哥德堡',logo:assets+'gm.png',address:'Norra Hamngatan 12, 411 14 Göteborg',
  coordinates:{lat:57.706389,lng:11.963333,label:'Ostindiska huset'},nodeRefs:['#/region/world-752']};
export const rattvikResources=[
  {...local,id:'rattviks-hemslojdsforening',kind:'institutions',institutionType:'协会与学会',
    title:'Rättvik 手工艺协会',names:[{lang:'sv',text:society}],url:base+'om-foreningen/',
    cover:assets+'sign.jpg',buildingName:'Hemslöjdsstugan · 店招（Hemslöjden）',
    relatedResources:['rattviks-hemslojd','digitaltmuseum'],
    summary:'协会在 Rättvik 市镇开展地方服饰和手工艺传习，举办手工艺聚会、课程和服饰展示。',
    sections:[
      {key:'shop',title:'手工艺店与服饰陈列',origin:'original-edited',sourceUrl:union,
        text:'协会拥有镇中心的手工艺店，由 Eva 和 Åsa 两位独立经营者经营。楼上设有服饰陈列室，也出售二手服饰部件。'},
      {key:'collection',title:'协会收藏',origin:'original-edited',sourceUrl:base+'vara-samlingar/',
        text:'协会官网的 Våra samlingar 栏目链接至 DigitaltMuseum。检索词为 WRHF，限定收藏方 S-HS。'}
    ],
    sources:[cite(society,'Om föreningen · 首段',base+'om-foreningen/'),cite('Hemslöjden',society+' · Butiken',union),
      cite(society,'Våra samlingar',base+'vara-samlingar/'),cite('DigitaltMuseum','WRHF · S-HS 馆藏检索',collection),
      cite('Hemslöjden','RH-skylt · 店招','https://hemslojden.org/app/uploads/2026/03/RH-skylt-1024x829.jpg'),...townSources]},
  {...local,id:'rattviks-hemslojd',kind:'websites',title:'Rättvik 手工艺店',names:[{lang:'sv',text:shop}],
    url:base,host:'Rättviks Slöjd AB',cover:assets+'association.jpg',relatedResources:['rattviks-hemslojdsforening'],
    siteImages:[{src:local.logo,alt:shop},{src:assets+'association.jpg',alt:'协会介绍页'}],
    summary:'店铺位于 Rättvik 广场喷泉旁的 Hemslöjdsstugan，供应当地服饰用料、纸样和手工艺书籍。',
    sections:[{key:'costume',title:'教区服饰',origin:'original-edited',sourceUrl:base+'museum/',
      text:'楼上的陈列室由地方文化协会展示 Rättvik、Boda 和 Ore 三地的教区服饰。室内备有服饰书籍，免费开放。'}],
    sources:[cite(shop,'Hemslöjdsstugan / Rättviksdräkten',base),cite(shop,'Rättviksdräkten · Sy en dräkt / Hyr dräkt',base+'material/'),
      cite(shop,'Museum · 首段',base+'museum/'),cite(shop,'Webbutik',base+'webbutik/'),...townSources]},
  {...city,id:'goteborgs-stadsmuseum',kind:'institutions',institutionType:'博物馆',title:'哥德堡市立博物馆',
    names:[{lang:'sv',text:museum}],url:'https://goteborgsstadsmuseum.se/',cover:assets+'house.jpg',
    buildingName:'Ostindiska huset · Arild Vågen（CC BY-SA 4.0）',relatedResources:['goteborg-carlotta'],
    summarySourceUrl:'https://sv.wikipedia.org/wiki/Göteborgs_stadsmuseum',summary:'哥德堡市立博物馆设在北港街的东印度公司大楼（Ostindiska huset）。',
    sources:[cite('Wikipedia (sv)',museum+' · 导言与坐标','https://sv.wikipedia.org/wiki/Göteborgs_stadsmuseum'),
      cite(museum,'Sök i samlingarna · 页眉馆徽及页脚地址',portal),cite('Arild Vågen','Ostindiska huset September 2015 03 · CC BY-SA 4.0','https://commons.wikimedia.org/wiki/File:Ostindiska_huset_September_2015_03.jpg')]},
  {...city,id:'goteborg-carlotta',kind:'websites',title:'哥德堡市立博物馆馆藏检索',host:museum,
    names:[{lang:'sv',text:'Sök i samlingarna'}],url:portal,cover:assets+'catalog.jpg',relatedResources:['goteborgs-stadsmuseum'],
    siteImages:[{src:city.logo,alt:museum},{src:assets+'catalog.jpg',alt:'馆藏检索首页',homepage:true}],
    summary:'馆方的 Carlotta 数据库可检索实物、图像和文献。',sources:[cite(museum,'Sök i samlingarna · 首页检索说明',portal)]}
];

for(const entry of rattvikResources){
  const reference=url=>entry.sources.find(source=>source.url===url);
  entry.summaryReference=reference(entry.summarySourceUrl||entry.url);
  for(const section of entry.sections||[])section.reference=reference(section.sourceUrl);
}
