// Catalogue data is shared by object pages, the topic rail and institution back-links.
const folder='/assets/research/japan-textiles/';
const accessed='2026-12-26';
export const exhibition='https://www.ntj.jac.go.jp/assets/files/nou/pdf/20151001_special_list.pdf#page=3';
const cite=(title,url,author)=>({title,url,author,accessed});
const venues=[
  ['tnm','东京国立博物馆','東京国立博物館','ja','日本','392','东京','東京都台東区上野公園13-9',35.7189,139.7764,
    'https://www.tnm.jp/','东京国立博物馆的染织藏品包括能装束和町火消的半纏。通过国立文化财机构的 ColBase 可以对照衣物正反两面的织纹和染纹。','https://ja.wikipedia.org/wiki/東京国立博物館'],
  ['ntj','国立能乐堂','国立能楽堂','ja','日本','392','东京','東京都渋谷区千駄ヶ谷4-18-1',35.68028,139.708139,
    'https://www.ntj.jac.go.jp/nou/','国立能乐堂由日本艺术文化振兴会运营，演出能和狂言，也通过展览介绍能面与能装束。这里使用运营机构的标志。','https://ja.wikipedia.org/wiki/国立能楽堂'],
  ['mak','维也纳应用艺术博物馆','MAK – Museum für angewandte Kunst','de','奥地利','040','维也纳','Stubenring 5, 1010 Wien',48.207669,16.381369,
    'https://www.mak.at/en','维也纳应用艺术博物馆的亚洲收藏包括日本染型纸。馆方在线目录分别记录整张纸的尺寸和花纹所占的范围。','https://de.wikipedia.org/wiki/Museum_für_angewandte_Kunst_(Wien)'],
  ['mkg','汉堡工艺美术博物馆','Museum für Kunst und Gewerbe Hamburg','de','德国','276','汉堡','Steintorplatz, Hamburg',53.551111,10.009444,
    'https://www.mkg-hamburg.de/en','汉堡工艺美术博物馆的东亚收藏包括日本染型纸。馆藏目录保留了纹样与刻制技法的日文名称。','https://de.wikipedia.org/wiki/Museum_für_Kunst_und_Gewerbe_Hamburg']
];
const buildings={
  tnm:['东京国立博物馆本馆','Wiiii','CC BY-SA 3.0','https://commons.wikimedia.org/wiki/File:Tokyo_National_Museum%2C_Honkan_2010.jpg'],
  ntj:['国立能乐堂外观','Abasaa','公有领域','https://commons.wikimedia.org/wiki/File:National_Noh_Theatre.JPG'],
  mak:['斯图本环路上的馆舍','MAK / Christian Mendez','CC BY-SA 4.0','https://commons.wikimedia.org/wiki/File:MAK_Au%C3%9Fenansicht_Stubenring.jpg'],
  mkg:['汉堡工艺美术博物馆东立面与正门','UweRohwedder','CC BY-SA 4.0','https://commons.wikimedia.org/wiki/File:Museum_f%C3%BCr_Kunst_und_Gewerbe_Hamburg%2C_Ostfassade_mit_Hauptportal.jpg']
};
const portals=[
  ['colbase','ColBase','国立文化財機構所蔵品統合検索システム','https://colbase.nich.go.jp/?locale=ja','国立文化财机构提供的馆藏检索系统。可按收藏机构和管理编号查询藏品，并查看同一件藏品的多幅照片。',['tnm']],
  ['bunka','日本文化遗产在线','文化遺産オンライン','https://online.bunka.go.jp/','日本文化厅的文化遗产门户，汇集各收藏单位提供的作品资料。馆藏名称、年代和图像使用条件依各条记录核对。',['tnm','ntj']]
];
const col=(number,code,label)=>({path:folder+code+'.jpg',width:number==='I-3208'?609:514,height:686,
  role:'source',label,title:label+' · 东京国立博物馆 / ColBase',originalUrl:'https://colbase.nich.go.jp/media/tnm/'+number+'/image/slideshow_l/'+number+'_'+code+'.jpg'});
const ns63Catalogue='https://online.bunka.go.jp/heritages/detail/256870';
export const textiles=[
  {key:'TNM-I-3208',owner:'tnm',portal:'colbase',accession:'I-3208',title:'蓝白段籠目唐草纹厚板',original:'厚板 藍白段籠目唐草模様',
    type:'能装束 · 厚板',material:'丝，浮织',date:'江户时代 · 17 世纪',url:'https://colbase.nich.go.jp/collection_items/tnm/I-3208?locale=ja',other:'https://online.bunka.go.jp/heritages/detail/479116',
    text:'蓝、白两色经线分段织出横条。白段以浮织显出籠目，蓝段织出捻子花和唐草。馆方将蓝段的花称为「捻子花」，读作ねじばな，与ねじ梅的名称不同。',
    media:[col('I-3208','C0094436','背面'),col('I-3208','C0094435','正面')]},
  {key:'TNM-I-3119',owner:'tnm',portal:'colbase',accession:'I-3119',title:'绀色刺子人物纹火消半纏',original:'火消半纏 紺木綿刺子地人物模様',
    type:'町火消服装 · 半纏',material:'棉，刺子绣、友禅染',date:'江户时代 · 19 世纪',url:'https://colbase.nich.go.jp/collection_items/tnm/I-3119?locale=ja',other:'https://online.bunka.go.jp/heritages/detail/491111/1',
    text:'外层的籠目用型染印在棉布上，衣领染出火消组名「平野」。里层有彩绘人物。馆方记载，灭火后队员会把带画的一面翻到外面穿。',
    media:[col('I-3119','E0107367','外侧正面'),col('I-3119','E0107368','外侧背面'),col('I-3119','E0107370','里侧背面'),col('I-3119','E0107369','里侧正面')]},
  {key:'TNM-I-2027',owner:'tnm',portal:'colbase',accession:'I-2027',title:'淡红地籠目秋草花丸纹唐织',original:'唐織 淡紅地籠目秋草花丸模様',
    type:'能装束 · 唐织',dimensions:'衣长 156.2 厘米，裄长 69.8 厘米',date:'江户时代 · 18 世纪',
    url:'https://colbase.nich.go.jp/collection_items/tnm/I-2027?locale=ja',other:'https://online.bunka.go.jp/heritages/detail/489438',
    text:'淡红地上织出籠目，成团的花丸与散布的秋草相间。从背面看，深蓝、朱红和浅蓝的花叶从后身延伸到两袖。国立能乐堂在 NS63 的藏品说明中提到，这件唐织由上杉家传藏。',
    related:['WW-NTJ-NS63'],references:[cite('上杉家传藏及两件唐织的比较 · NS63',ns63Catalogue,'国立能楽堂')],
    imageNumber:'E0096353',photographed:'2018-11-05',archiveUrl:'https://webarchives.tnm.jp/imgsearch/show/E0096353',
    license:'东京国立博物馆研究信息档案 · 非商业使用须署名并注明加工',rights:'https://www.tnm.jp/modules/r_free_page/index.php?id=1841&lang=ja',rightsLanguage:'ja',
    media:[{path:folder+'E0096353.jpg',width:936,height:1250,role:'source',label:'背面全貌 · 东京国立博物馆提供 · E0096353',
      title:'唐織 淡紅地籠目秋草花丸模様 · I-2027 · 东京国立博物馆',originalUrl:'https://image.tnm.jp/image/1024/E0096353.jpg'}]},
  {key:'NTJ-NS63',owner:'ntj',portal:'bunka',accession:'NS63',title:'浅红地籠目花丸纹唐织',original:'薄紅地籠目花丸模様唐織',
    type:'能装束 · 唐织',material:'彩纬、金线',dimensions:'衣长 154.5 厘米，裄长 75 厘米',date:'江户后期 · 19 世纪',url:ns63Catalogue,
    related:['WW-TNM-I-2027'],comparison:{id:'WW-TNM-I-2027',imageNumber:'E0096353',x:286,y:284,width:356,height:386},
    text:'浅红地上以金线织出籠目，以彩纬织成梅、芍药、菊三种花丸，间饰萩与铁线莲。馆方没有将梅花细分为捻梅。国立能乐堂指出，本件与东京国立博物馆藏 I-2027 的剪裁有别，推测两件可能同时织成。本件照片见侧栏的馆方原页。'},
  {key:'MAK-OR-3925-7523',owner:'mak',accession:'OR 3925-7523',title:'捻梅与花苞纹染型纸',original:'stencil (katagami 型紙) · “twisted” plum blossoms (nejiume ねじ梅) and buds',
    language:'en',type:'染型纸 · 组套之一',material:'涩纸，突雕',dimensions:'纸高 23.4 厘米，宽 41.5 厘米。纹区高 13.7 厘米，宽 35.5 厘米',
    place:'日本 · 三重',date:'江户时代 · 19 世纪',url:'https://sammlung.mak.at/en/collect/part-of-a-set-plant-pattern-shokubutsu-monyo-%E6%A4%8D%E7%89%A9%E6%96%87%E6%A7%98-nature-pattern-shizen-monyo-%E8%87%AA%E7%84%B6%E6%96%87%E6%A7%98-surface-pattern-waritsuke-monyo-%E5%89%B2_354546',
    text:'馆方将捻梅（ねじ梅）和花苞一同列入纹样说明，还列有七宝、雪轮与青海波。褐色来自型纸本身，不能据此推定染成的衣料颜色。图像由 MAK 的 Georg Mayer 摄影，依 CC BY-NC-ND 4.0 原样展示。',
    license:'CC BY-NC-ND 4.0',rights:'https://creativecommons.org/licenses/by-nc-nd/4.0/',photographer:'MAK / Georg Mayer',
    media:[{path:folder+'mak-photo.jpg',width:1680,height:1259,role:'source',label:'染型纸全貌',title:'MAK / Georg Mayer · OR 3925-7523 · CC BY-NC-ND 4.0',originalUrl:'https://mak-media.azureedge.net/l/68ca78b68a1cd585dc5aff4900bc613f.jpg'}]},
  {key:'MKG-1989-52-N9',owner:'mkg',accession:'1989.52.n9',title:'籠目六角纹染型纸',original:'Färbeschablone (katagami 型紙) mit Sechseckmuster (kagome 籠目)',
    language:'de',type:'染型纸',material:'涩纸、丝线，突雕、糸入れ',date:'19 世纪',url:'https://www.mkg-hamburg.de/sammlung/objekt/farbeschablone-katagami-xingzhi-sechseckmuster-kagome-longmu/1989.52.n9/mkg',
    text:'馆方将纸上连续的六角纹著录为籠目。纸面上可对照六角形与三角形的排列，目录另列刻纸和加丝线两道工序。',
    license:'Public Domain',rights:'https://creativecommons.org/publicdomain/mark/1.0/',
    media:[{path:folder+'mkg-photo.jpg',width:1000,height:612,role:'source',label:'染型纸全貌',title:'染型纸全貌 · Museum für Kunst und Gewerbe Hamburg · Public Domain',originalUrl:'https://www.mkg-hamburg.de/sites/default/files/externals/3/8/3899cfd40c2c6cb1bc5cc272399b66a3.jpg'}]}
].map(o=>({...o,id:'WW-'+o.key,href:'#/asset/'+(o.media?'images-':'')+'WW-'+o.key}));

const related=o=>({href:o.href,label:o.title,category:'藏品',cover:o.media?.[0].path});
const brand=(id,title,summary,url)=>({id,title,url,logo:folder+id+'.svg',cover:folder+id+'.jpg',curated:true,summaryOrigin:'original-edited',summary});
export const textileSources=[
  ...venues.map(([id,title,name,lang,country,code,city,address,lat,lng,url,summary,geo])=>{
    const objects=textiles.filter(o=>o.owner===id);
    const [buildingName,author,license,photo]=buildings[id];
    return {...brand(id,title,summary,url),kind:'institutions',buildingName,cover:folder+id+'-building.jpg',institutionType:id==='ntj'?'文化中心':'博物馆',names:[{lang,text:name}],
      country,regionId:'world-'+code,nodeRefs:['#/region/world-'+code],place:country+' · '+city,address,coordinates:{lat,lng,label:title},
      relatedResources:portals.filter(row=>row[5].includes(id)).map(row=>row[0]),
      sources:[cite(name,url,name),cite(buildingName+' · '+license,photo,author),cite('地图坐标',geo,'Wikipedia'),...objects.map(o=>cite(o.original,o.url,name)),
        ...(id==='ntj'?[cite('能装束展品目录 · 第 28 号',exhibition,name),cite('资料照片利用申请','https://www.ntj.jac.go.jp/assets/files/nou/pdf/youkou20220112.pdf',name)]:[])]};
  }),
  ...portals.map(([id,title,name,url,summary,owners])=>({...brand(id,title,summary,url),kind:'websites',brandHeading:true,coverFit:'contain',
    siteImages:[{src:folder+id+'.svg',alt:title+'标志'},{src:folder+id+'.jpg',alt:id==='colbase'?'厚板馆藏页':'日本文化遗产在线首页'}],
    names:[{lang:'ja',text:name}],country:'日本',regionId:'world-392',nodeRefs:['#/region/world-392'],relatedResources:owners,
    relatedLinks:textiles.filter(o=>id==='bunka'&&o.other).map(related),
    sources:[cite(name,url,title),...(id==='colbase'?[cite('图像使用与署名','https://cpcp.nich.go.jp/modules/r_free_page/index.php?id=122','国立文化財機構')]:[])]}))
];
