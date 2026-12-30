const base='/assets/research/swedish-dolls/';
const nationwide='https://digitaltmuseum.se/';
const common={kind:'institutions',institutionType:'博物馆',country:'瑞典',regionId:'world-752',
  nodeRefs:['#/region/world-752'],relatedResources:['digitaltmuseum'],curated:true,summaryOrigin:'original-edited'};
const cite=(author,title,url)=>({author,title,url,accessed:'2026-12-30'});
const dm='Dalarnas museum',vm='Vänersborgs museum';
const falun='https://dalarnasmuseum.se/',vanersborg='https://www.vanersborgsmuseum.se/';
const dmCollection=cite(dm,'Digitalt Museum · 馆藏概述',falun+'digitalt-museum/');
const vmCollection=cite(vm,'Kulturhistoriska samlingar · 馆史首两段',vanersborg+'samlingar/kulturhistoriska-samlingar/');
export const swedishMuseums=[
  {...common,id:'dalarnas-museum',title:'达拉纳博物馆',names:[{lang:'sv',text:dm}],
    url:falun,address:'Stigaregatan 2–4, Falun',place:'瑞典 · 达拉纳 · 法伦',
    coordinates:{lat:60.605833,lng:15.627222,label:dm},
    logo:base+'dm.png',cover:base+'dm.jpg',coverAspect:960/720,buildingName:'Dalarnas museum · Anna Lögdqvist（CC BY-SA 4.0）',
    summary:'达拉纳博物馆自 1862 年开始收藏实物。馆内的民间艺术收藏包括地方绘画、达拉木马、纺织品和服饰。',
    summarySourceUrl:dmCollection.url,summaryReference:dmCollection,
    sources:[dmCollection,cite(dm,'DigitaltMuseum · 馆藏目录',nationwide+'s-dm/collections/Dalarnas%20museum'),
      cite(dm,'Besöksadress · 页脚',falun),cite(dm,'官网标志',falun+'wp-content/uploads/2019/08/DM_Logo_svart.png'),
      cite('Wikipedia (sv)','Dalarnas museum · 坐标','https://sv.wikipedia.org/wiki/Dalarnas_museum'),
      cite('Anna Lögdqvist (Dalarnas museum)','Dalarnas museum entré · CC BY-SA 4.0','https://commons.wikimedia.org/wiki/File:Dalarnas_museum_entr%C3%A9.jpg')]},
  {...common,id:'vanersborgs-museum',title:'韦纳什堡博物馆',names:[{lang:'sv',text:vm}],
    url:vanersborg,address:'Vallgatan 17 C, Östra Plantaget, Vänersborg',place:'瑞典 · 韦纳什堡',
    coordinates:{lat:58.37972,lng:12.32917,label:vm},
    logo:base+'vm.svg',cover:base+'vm.jpg',coverAspect:960/638,buildingName:'Vänersborgs museum · I99pema（CC BY-SA 4.0）',
    summary:'1872 年，韦纳什堡博物馆依托当地学校的自然史收藏，在校舍内开放。专用馆舍于 1885 年兴建，1891 年开馆时已收藏艺术品、文化史实物和自然标本。',
    summarySourceUrl:vmCollection.url,summaryReference:vmCollection,
    sources:[vmCollection,cite(vm,'DigitaltMuseum · 馆藏目录','https://digitaltmuseum.org/s-vm'),
      cite(vm,'官网页眉标志与页脚地址',vanersborg),
      cite('Wikipedia (sv)','Vänersborgs museum · 坐标','https://sv.wikipedia.org/wiki/V%C3%A4nersborgs_museum'),
      cite('I99pema','Vänersborgs Museum · CC BY-SA 4.0','https://commons.wikimedia.org/wiki/File:V%C3%A4nersborgs_Museum.jpg')]}
];

const sl='Sörmlands museum',nykoping='https://sormlandsmuseum.se/';
const association='Södermanlands läns Hemslöjdsförening';
const collection=cite(sl,'Sörmlands museums samlingar · 首段',nykoping+'samlingar/');
// The archive groups clothing components with their doll. DSLH numbers are not dates.
const listings=[
  [325155,'1987 1-10','Brunstadräkt，约 36 厘米高。纸签记载制作者为 Magda Boalt，人偶名为 Annida。'],
  [325156,'1988 1-9','Västra Vingåker 冬季日常装，约 36 厘米高。'],
  [325157,'1989 1-11','Västra Vingåker 未婚女子礼服，约 36 厘米高。'],
  [325158,'1990 1-8','Västra Vingåker 未婚女子夏季礼服（yvaxla），约 36 厘米高。'],
  [325159,'1991 1-9','Österåker 未婚女子礼服，约 36 厘米高。纸签记载制作者为 Magda Boalt，人偶名为 Annida。'],
  [325160,'1992 1-10','Österåker 已婚女子礼服，约 51 厘米高。'],
  [325165,'1997','Österåker 木制人偶。馆录正文称礼服，底部题字称日常装，两种记载有出入。']
].map(([id,number,text])=>{
  const title='DSLH '+number+' - Docka';
  const ref=cite(sl,title+' · K-samsök · Beskrivning','https://kulturarvsdata.se/ksamsok/api?method=search&query=itemId%3D%22http%3A%2F%2Fkulturarvsdata.se%2FSLM%2Fitem%2F'+id+'%22&recordSchema=rdf');
  return {number,text:'DSLH '+number+'　'+text,ref,original:cite(sl,title,'https://sokisamlingar.sormlandsmuseum.se/objects/c24-'+id+'/')};
});
swedishMuseums.push({...common,id:'sormlands-museum',title:'南曼兰博物馆',names:[{lang:'sv',text:sl}],
  url:nykoping,address:'Tolagsgatan 8, 611 31 Nyköping',place:'瑞典 · 尼雪平',
  coordinates:{lat:58.746334,lng:17.013779,label:sl},relatedResources:[],
  logo:base+'sl.png',cover:base+'sl.jpg',coverAspect:960/579,buildingName:'Sörmlands museum · TS Eriksson（CC BY-SA 4.0）',
  summary:'南曼兰博物馆收藏实物、照片与档案，并设有图书馆。实物收藏包括考古出土物和当代用品。',
  summarySourceUrl:collection.url,summaryReference:collection,
  keywords:[association,'南曼兰省手工艺协会','人偶',...listings.map(row=>row.text)].join(' '),
  sections:[{key:'dslh-costume-dolls',title:'南曼兰省手工艺协会制作的服饰人偶',origin:'original-edited',
    sourceUrl:listings[0].ref.url,citedParagraphs:[
      {text:'馆藏说明将制作单位记为 '+association+'。DSLH 后的数字是馆藏编号。',ref:listings[0].ref},
      ...listings.map(({text,ref})=>({text,ref}))
    ]}],
  relatedLinks:[{href:'#/assets?type=images&topic=dolls&region=瑞典',label:'瑞典地方服饰人偶',category:'人偶'}],
  sources:[collection,cite(sl,'馆藏目录','https://sokisamlingar.sormlandsmuseum.se/'),
    cite(sl,'Kontakta oss · Besöksadress',nykoping+'om-oss/kontakta-oss/'),
    cite(sl,'官网标志',nykoping+'content/images/logotype-new--black.png'),
    cite('Wikipedia (sv)','Sörmlands museum · 坐标','https://sv.wikipedia.org/wiki/S%C3%B6rmlands_museum'),
    cite('TS Eriksson','Sörmlands museum entré nov 2018 · CC BY-SA 4.0','https://commons.wikimedia.org/wiki/File:S%C3%B6rmlands_museum_entr%C3%A9_nov_2018.jpg'),
    ...listings.map(row=>row.original)]});
