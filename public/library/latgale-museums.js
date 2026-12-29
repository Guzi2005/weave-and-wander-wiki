const folder='/assets/research/latgale/';
const association='https://muzeji.lv/index.php/lv/muzeji-latvija/museum/';
const directory='#/assets?type=images&topic=latgale&';
const museums=[
  {
    id:'lnvm',title:'拉脱维亚国家历史博物馆',native:'Latvijas Nacionālais vēstures muzejs',
    english:'Latvian National Museum of History',place:'里加',address:'Pils laukums 3, Rīga, LV-1050',
    coordinates:{lat:56.95099,lng:24.10124,label:'里加城堡展馆'},
    url:'https://lnvm.gov.lv/',logo:'lnvm.svg',cover:'CVVM_12753.jpg',image:'CVVM 12753 · 衬衫领口与肩部',
    summary:'博物馆在里加设有多处馆址，里加城堡展馆位于城堡广场。馆藏服装和纺织品可通过拉脱维亚国家馆藏联合目录检索。馆方数字博物馆还提供《Latviešu tautas tērpi》各卷图录。',
    sources:[
      ['Darbības vietas','https://lnvm.gov.lv/lnvm-darbibas-vietas/'],
      ['Rīgas pils · Darba laiks un kontakti','https://lnvm.gov.lv/rigas-pils/kontakti/'],
      ['Latviešu tautas tērpi','https://emuzejs.lnvm.lv/resursi/petijumi-un-izdevumi/izdevumi/latviesu-tautasterpi'],
      ['Nacionālā muzeju krājuma kopkatalogs','https://lnvm.gov.lv/kratuve/nmkk/']
    ],photo:16914850
  },{
    id:'lebm',title:'拉脱维亚民族志露天博物馆',native:'Latvijas Etnogrāfiskais brīvdabas muzejs',
    english:'Latvian Ethnographic Open Air Museum',place:'里加',address:'Brīvdabas iela 21, Rīga, LV-1024',
    coordinates:{lat:56.99415,lng:24.26871,label:'露天博物馆入口'},
    url:'https://www.lebm.gov.lv/lv',logo:'lebm.png',cover:'BDM_4619.jpg',image:'BDM 4619 · 女子节庆衬衫',
    summary:'馆内纺织品收藏超过六千件，包含服装、室内织物和日常用品。服装收藏涵盖劳动服与节庆服，保留了各地穿着的特点。',
    sources:[
      ['Tekstiliju krājums','https://www.lebm.gov.lv/lv/tekstiliju-krajums'],
      ['Latvijas Etnogrāfiskais brīvdabas muzejs',association+'latvijas-etnografiskais-brivdabas-muzejs','Latvijas Muzeju biedrība']
    ],photo:15164509
  },{
    id:'pvlmm',title:'普雷利历史与应用艺术博物馆',native:'Preiļu Vēstures un lietišķās mākslas muzejs',
    english:'Preiļi Museum of History and Applied Arts',place:'普雷利',address:'Raiņa bulvāris 28, Preiļi, LV-5301',
    coordinates:{lat:56.289497,lng:26.725742,label:'普雷利历史与应用艺术博物馆'},
    url:'https://www.preili.lv/lv/strukturvieniba/preilu-vestures-un-lietiskas-makslas-muzejs',
    logo:'pvlmm-label.svg',logoLabel:'本站馆藏代号字标',cover:'PVLMM_11516.jpg',image:'PVLMM 11516 · 女子节庆裙装',
    summary:'博物馆于 1985-01-01 成立，隶属普雷利地方政府。展览分布在城内不同建筑中，介绍当地历史与应用艺术。',
    sources:[
      ['Preiļu Vēstures un lietišķās mākslas muzejs',association+'preilu-vestures-un-lietiskas-makslas-muzejs','Latvijas Muzeju biedrība'],
      ['Preiļu Vēstures un lietišķās mākslas muzejs','https://www.visitpreili.lv/lv/objekti/ko-darit-un-apskatit/apskates-vietas/vieta/preilu-vestures-un-lietiskas-makslas-muzejs/','Visit Preiļi']
    ],photo:15164551
  }
];
export const latgaleMuseums=museums.map(({native,english,logo,cover,image,photo,sources,...museum})=>({
  ...museum,kind:'institutions',institutionType:'博物馆',curated:true,summaryOrigin:'original-edited',
  country:'拉脱维亚',regionId:'world-428',nodeRefs:['#/region/world-428'],
  names:[{lang:'lv',text:native},{lang:'en',text:english}],
  logo:folder+logo,cover:folder+cover,nonArchitectural:true,
  buildingName:image+' · Ieva Pīgozne · CC BY 4.0',
  relatedLinks:[{label:'拉特加莱服饰藏品',href:directory+new URLSearchParams({repository:museum.title}),category:'馆藏服饰'}],
  sources:[[native,museum.url],...sources,[image+' · CC BY 4.0','https://zenodo.org/records/'+photo,'Ieva Pīgozne']]
    .map(([title,url,author=native])=>({author,title,url,accessed:'2026-12-29'}))
}));
export const garmentMuseum=name=>latgaleMuseums.find(m=>m.names.some(n=>n.text===name));
