const url='https://agate.lv/';
const name='Agates Lelles';
const nica='https://www.nicaskulturtelpa.lv/kulturas-mantojums/nicas-iedvesmotie/';
const logo='/assets/research/agate/wordmark.jpg';
const picture='/assets/research/travel-dolls/catalog-set-more-agate-';
const cite=(title,path)=>({title,author:name,url:new URL(path,url).href,accessed:'2027-01-01'});
const common={
  url,logo,country:'拉脱维亚',regionId:'world-428',nodeRefs:['#/region/world-428'],
  curated:true,summaryOrigin:'original-edited',
  sources:[cite('Agates Lelles · 人偶目录',''),cite('Agate · 官网横标','static/logo-h.jpg'),
    cite('Agates Lelles · 官方标志','static/logo-v-2x.png'),cite('Baiba un Jānis · 品牌合影','static/baiba-janis-2x.jpg'),
    cite('Spīdola · 品牌合影','static/spidola-2x.jpg'),
    {title:'Nīcas iedvesmotie · Lelles Baiba un Jānis',author:'Nīcas kultūrtelpa',url:nica,accessed:'2027-01-01'}]
};
export const agateResources=[
  {
    ...common,id:'agate',kind:'institutions',institutionType:'文创品牌',title:'阿加特人偶',
    names:[{lang:'lv',text:name}],nonArchitectural:true,cover:'/assets/research/agate/logo.png',
    logo:'/assets/research/agate/logo.png',siteImages:[{src:logo,alt:'Agate 横标'}],relatedResources:['agate-lv'],
    summary:'阿加特人偶（Agates Lelles）是拉脱维亚的人偶品牌。品牌将 Baiba 和 Jānis 介绍为纪念品、室内陈设和教学用具，借人偶呈现拉脱维亚的传统与礼俗。',
    sections:[
      {key:'nica',title:'尼察的地方服饰',origin:'original-edited',sourceUrl:nica,
        text:'尼察地方文化网站在介绍当地民族服饰时列出了 Baiba 和 Jānis。Baiba 穿绣花亚麻衬衫，配银胸针和高珠冠。Jānis 穿白色呢裤和南库尔泽梅式白色绣花外衣，帽上饰有绿色丝带。'},
      {key:'spidola',title:'小型纪念人偶',origin:'original-edited',sourceUrl:url,
        text:'品牌把 Spīdola 设计成小型纪念人偶，用简化的拉脱维亚民族服饰表现不同地方的装束。'}
    ]
  },
  {
    ...common,id:'agate-lv',kind:'websites',title:name,studioCategory:'文创品牌',relatedResources:['agate'],
    cover:picture+'baiba-janis.webp',coverFit:'contain',
    siteImages:[{src:logo,alt:'Agate'},{src:picture+'baiba-janis.webp',alt:'Baiba un Jānis'},{src:picture+'spidola.webp',alt:'Spīdola'}],
    summary:'Agates Lelles 的拉脱维亚语官网按五组人偶展示合影与用途说明。首页可查 Baiba un Jānis、Spīdola、Laimdota un Sprīdītis、Ieviņa un Jancis 和 Aija un Aija Žūža。'
  }
];
