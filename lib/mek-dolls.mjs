import {travelDolls} from './travel-dolls.mjs';

// Berlin MEK. Each catalogue number identifies one object, including its accessories.
const museum='Museum Europäischer Kulturen';
const paper={
  dollKind:'paper',type:'换装纸偶',nativeType:'Anziehpuppe',place:'德国柏林',department:'玩具',
  date:'20 世纪二三十年代',material:'四色胶印、线绳、纸、纸板'
};
const accessed='2026-12-27';
const tag={
  author:'Stadsauktion Sundsvall',title:'Karesuando Hemslöjd · 1608551',figure:'第 5 图，圆形吊牌',
  url:'https://auctionet.com/sv/1608551-dockor-2-st-karesuando-hemslojd-1900-tal',language:'sv',accessed
};
const directory={
  title:'Enontekiö · Muonio · Kautokeino · Karesuando',figure:'电话簿第 11 页，§ 6.4',
  url:'https://sattanen.fi/mixed/Muonio_puhluettelo.pdf#page=6',accessed
};
const sami={
  dollKind:'souvenir',department:'1999 年以前的欧洲藏品',
  type:'萨米服饰人偶',place:'北欧萨米地区（Sápmi）',acquisitionPlace:'瑞典卡雷苏安多（Karesuando）一带',
  date:'20 世纪 70 年代',dimensions:'站高 68 cm，坐高 × 宽 53 × 32 cm',brand:'未详'
};
const toys={dollKind:'costume',type:'地方服饰人偶',department:'玩具'};
const art={dollKind:'souvenir',department:'绘画、版画与雕塑'};
const objects=[
  {
    ...paper,id:549322,accession:'N (35 D) 233/2001,3',title:'Inge Maria',original:'Inge Maria.',
    date:'约 1910 年',material:'彩色石印、压凸硬纸板',dimensions:'最大 24.4 × 9.5 cm',
    description:'纸偶屈膝行礼，背后贴有一道窄纸板，可以支撑她站立。头背面印着编号 59206，下面的纸签上用铅笔写着名字。随附三条连衣裙、三顶帽子和一个提包。',
    photo:['743/004/4743225.N; 35 D; 233-2001,3.jpg',1200,984]
  },
  {
    ...paper,id:549323,accession:'N (35 D) 233/2001,4',title:'Elfchen',original:'Elfchen',
    dimensions:'纸偶 20.8 × 7 cm，信封 16 × 24 cm',
    description:'四件衣服背后都缀着固定用的细绳，另有一顶帽子。收纳纸偶和衣物的旧信封上，绿色的 30 芬尼邮票盖着柏林夏洛滕堡的邮戳，日期为 1929-07-06。',
    photo:['743/004/4743226.N; 35 D; 233-2001,4.jpg',1200,1172]
  },
  {
    ...paper,id:549324,accession:'N (35 D) 233/2001,5',title:'Hans-Lutz',original:'Hans-Lutz.',
    dimensions:'最大 23.5 × 6.5 cm',
    description:'纸偶正面站立，目光朝左。头背面留有铅笔写的名字和彩色涂画。五件衣服背后都缀有细绳，换装时可以系在纸偶身上。',
    photo:['743/004/4743227.N; 35 D; 233-2001,5.jpg',1120,1200]
  },
  {
    ...paper,id:549325,accession:'N (35 D) 233/2001,6',title:'Hildegard',original:'Hildegard.',
    date:'1912—1920 年',material:'四色胶印、纸、纸板',dimensions:'最大 23.5 × 11 cm',
    description:'连衣裙用纸条固定在纸偶背后。同藏的衣物有三条连衣裙和一件衬衫，另有婴儿车、小狗、花束、玩偶等道具。馆方注明，部分配件并非这件纸偶的原配。',
    photo:['743/004/4743229.N; 35 D; 233-2001,6.jpg',1200,873]
  },
  {
    ...sami,id:516627,accession:'II C 2676',title:'萨米冬装人偶',nativeType:'Puppe in Wintertracht / Costume doll',
    related:['WW-MEK-516628'],citations:[tag,directory],
    study:{title:'品牌考证',text:'冬装和夏装两件都高 68 厘米，腰带上都有两排起伏相接的金属圆钉。馆方把卡雷苏安多一带列为征集地，未记载制作者。当地电话簿的手工艺商户栏收有 Karesuando Hemslöjd 这个商号。瑞典拍卖图录中，一对约 56 厘米高的蓝呢服饰人偶带有印着该商号的蓝色圆牌。柏林这件冬装人偶的照片中看不到吊牌或压印，毛皮衣装和塑料本体各出自谁手仍待查。'},
    description:'人偶穿浅色毛皮外衣，领口、袖口和靴口都饰有红黄相间的锯齿纹。黑色腰带上，两排银白色圆钉组成波浪纹。馆方将这件人偶列为旅游纪念品。',
    material:'毛皮、皮革、毛织物、黄铜铆钉、乙烯基塑料',photo:['314/003/3314628.II C 2676.JPG',584,1200]
  },
  {
    ...sami,id:516628,accession:'II C 2677',title:'萨米夏装人偶',nativeType:'Puppe in Sommertracht / Costume doll',
    related:['WW-MEK-516627'],citations:[tag,directory,
      {author:'Ájtte, Svenskt Fjäll- och Samemuseum',title:'AJF:21:2013:0074',figure:'Ájtte 博物馆教学人偶',language:'sv',url:'https://collections.ajtte.com/web/object/391798',accessed}],
    study:{title:'品牌考证',text:'瑞典松兹瓦尔的一份拍卖图录里，约 56 厘米高的男装人偶也穿蓝呢上衣，戴红穗帽。同组照片里的圆牌写着 Karesuando Hemslöjd，当地电话簿把这个商号列在手工艺一栏。瑞典 Ájtte 博物馆的教学人偶也用蓝帽红穗、立领和锯齿带表现卡雷苏安多一带的男装。这些细节能帮助辨认服饰，却不足以认定厂牌。柏林这件高 68 厘米，公开照片未展示后颈压印或吊牌。'},
    description:'蓝帽顶端缀着一大束红穗。蓝色上衣在腰带下方打褶，下摆的红黄饰带沿着褶裥展开，与袖口的饰带相呼应。馆方将这件人偶列为旅游纪念品。',
    material:'毛织物、毛皮、皮革、毡、黄铜铆钉、乙烯基塑料',photo:['314/003/3314629.II C 2677.JPG',530,1200]
  },
  {
    ...art,id:2004161,accession:'N (31 O) 143/2015',title:'比利时蕾丝伞人偶',original:'Souvenir Belgique',
    type:'持伞人偶',nativeType:'Souvenirpuppe aus Belgien',place:'比利时',date:'约 1990 年',
    dimensions:'长 × 宽 × 深 19 × 10 × 13 cm',material:'浇铸塑料、混纺布、蕾丝、塑料包装',
    description:'腰前的白蕾丝上写着「Souvenir Belgique」。硬塑料裙撑把粉红长裙撑开，裙摆上的蕾丝一层层垂下来。左腕缠着一段包了黄布的金属丝，顺着它就能找到那把小伞的伞柄。',
    photo:['879/004/4879096.N; 31 O; 143-2015.JPG',819,1200]
  },
  {
    ...art,id:1512117,accession:'N (31 O) 141/2010',title:'慕尼黑啤酒杯小丑',type:'发声人偶',
    nativeType:'Souvenirpuppe der Brauerei HB',place:'德国慕尼黑',date:'20 世纪 50 年代',mark:'啤酒杯上印有 HB',
    dimensions:'高 17.5 cm',material:'彩绘塑料、印花布、羽毛、彩绘木材',
    description:'这件啤酒厂纪念品把厂名缩写 HB 留在了小丑右手的酒杯上。绿色尖帽插着羽毛，碎花衣领下系着浅蓝围裙。捏一捏圆鼓鼓的塑料身体，人偶就会吱吱作响。',
    photo:['946/002/2946850.N; 31 O; 141-2010.JPG',645,933]
  },
  {
    ...toys,id:3247455,accession:'N (31 O) 1/2023,168',title:'七层花卉套娃',type:'木套娃',dollKind:'souvenir',
    nativeType:'Matroschka/Matrjoschka-Puppe',place:'苏联',acquisitionPlace:'俄罗斯',date:'1993 年以前',
    dimensions:'长 × 宽 × 高 7 × 7 × 16 cm',material:'木材、彩绘、罩漆',mark:'底部印有 Made in USSR',
    description:'金色头巾下露出一圈黑发，花叶沿腹部弯向两侧。整套共有七层，馆方照片只展示最外面一层。底部的英文产地印记让馆方推测，这套娃娃原为出口而制。',
    photographer:'Staatliche Museen zu Berlin, Museum Europäischer Kulturen / Matthias Thaden',license:'Public Domain Mark 1.0',
    related:['WW-MEK-572073','WW-AM-2001-25-960'],photo:['621/006/6621950.N; 31 O; 1-2023,168.JPG',1200,801]
  },
  {
    ...toys,id:1515933,accession:'N (35 A) 166/2010',title:'波兰花冠人偶',nativeType:'Trachtenpuppe mit polnischer Tracht',
    place:'波兰，可能来自克拉科夫一带',date:'20 世纪 70 年代',dimensions:'高 20 cm',material:'木底板、塑料、织物、玻璃珠、皱纸、人造发',
    description:'人偶脚穿红靴，站在方形木座上。白衬衫外罩浅棕色背心，绿地花裙前围着蕾丝围裙。两条辫子系着红带，颈间也有一串红珠。馆方推测它可能来自克拉科夫附近。',
    study:{title:'克拉科夫男装人偶对照',text:'克拉科夫男装人偶常以 Krakowiak 为名。Polish-Dolls 商店的 145 号约高 25 厘米，戴红帽，黑背心镶红边，腰间系白带，裤子有红白条纹。克拉科夫的 Caba 作坊也有穿这身服装的 30 厘米款，衣摆两侧各缀一排红穗。两家目录可供比对服装款式，这件花冠人偶的厂牌仍待查。'},
    citations:[{author:'Polish-Dolls',title:'Doll in Krakow folk outfit 25 cm',figure:'Polish-Dolls · Model 145',language:'en',accessed,
      url:'https://polish-dolls.com/dolls-height-30-cm/124-doll-in-krakow-folk-outfit-25-cm.html'},
      {author:'Radosław Caba',title:'Krakowiak · 30 cm',figure:'Caba · Krakowiak',language:'pl',url:'https://lalkiregionalne.pl/lalkah30.html',accessed}],
    related:['WW-MEK-549062'],photo:['951/002/2951326.N; 35 A; 166-2010.JPG',638,1007]
  },
  {
    ...toys,id:549062,accession:'N (35 J) 1/1994,11957,1-5',title:'波兰羊毛裙挂偶',nativeType:'Trachtenpüppchen (5) in Originaltüten',
    place:'波兰',dimensions:'每件连袋 10 × 10 × 5 cm',material:'彩绘赛璐珞、棉、羊毛',mark:'Made in Poland, Podimex',
    description:'五件小人偶各自缝在原来的包装袋里，头顶留出一根红色挂线。裙子用织成的羊毛布做得蓬松，裙边露出不同颜色。馆方在背面的圆纸签上读到了产地和 Podimex 字样。',
    photo:['441/441268.17N01046.jpg',640,480]
  },
  {
    ...toys,id:538517,accession:'D (35 A 56) 647/1982',title:'施普雷森林绣花帽人偶',nativeType:'Puppe in "Spreewälderin Tracht"',
    place:'德国下卢萨蒂亚科尔克维茨',usePlace:'柏林',date:'约 1979 年',maker:'VEB Spreewaldpuppe',
    dimensions:'人偶 34 × 18 × 5 cm，原盒 37 × 21 × 10 cm',material:'塑料、合成纤维织物、蕾丝、纸板',
    description:'黄帽向两侧展开，帽面绣有彩色花朵。绿裙前系着白色蕾丝围裙，鞋和袜子也都是白色。人偶连同原装纸盒一并保存，馆方记下了生产单位 VEB Spreewaldpuppe。',
    photo:['438/438099.05N06357.jpg',376,623]
  },
  {
    ...toys,id:548756,accession:'N (35 A) 1/1994,11649',title:'巴伐利亚背带短裤人偶',nativeType:'Puppenmädchen in bayerischer Kleidung',
    place:'德国图林根州克佩尔斯多夫',dimensions:'高 × 宽 50 × 18 cm',material:'彩绘复合模塑料、人造发、织物、人造革',mark:'后颈 A M，下方 2966',
    description:'馆方称这件人偶为女孩，身上却穿着巴伐利亚男童的衣服。两条背带跨过白衬衫，外面套着短夹克。人偶有能开合的眼睛，背部装有发声气囊，后颈留有字母和数字。',
    photo:['440/440960.N; 35 A; 1-1994,11649.JPG',620,1200]
  },
  {
    ...toys,id:1611581,accession:'N (35 A) 128/2011',title:'诺曼底木鞋人偶',nativeType:'Puppe aus der Normandie',
    place:'法国诺曼底',date:'20 世纪后半叶',dimensions:'高 × 宽 27 × 16 cm',material:'纸浆模塑、木材、织物',
    description:'蓝白条纹紧身衣在腰间束着粉红色蝴蝶结，帽子上缀有亮片和金属饰带。白裙下面的双腿和鞋都用木头制成，头和手则用纸浆模塑。馆方未能把这套装束细分到当地某个村镇。',
    photo:['280/003/3280202.N; 35 A; 128-2011.JPG',765,1200]
  },
  {
    ...toys,id:1578689,accession:'N (35 A) 558/2010',title:'莫斯科茶壶保温偶',type:'保温罩',dollKind:'gifts',
    nativeType:'"KUKLA" russische Trachtenpuppe als Teekannenwärmer/Samowarwärmer',place:'俄罗斯莫斯科',date:'约 1980 年',
    dimensions:'高 × 宽 × 深 40 × 33 × 30 cm',material:'织物、塑料、纸',mark:'Beriozka 价签',
    description:'人偶一手拿镜，另一只手把金发拢进帽子。宽大的红裙内缝有厚绗缝衬里，罩在茶壶上可以保温。裙边纸签标明出自莫斯科一家纪念品和礼品厂，另贴的 Beriozka 价签同样标着 7 卢布 50 戈比。',
    photo:['171/003/3171950.N; 35 A; 558-2010.jpg',810,1200]
  },
  {
    ...toys,id:572073,accession:'I (35 A) 784/1986,1-6',title:'国礼盒中的六层套娃',type:'木套娃',dollKind:'gifts',
    nativeType:'Matroschka im Souvenirkasten',place:'苏联',date:'1986-04-18 赠送',material:'彩绘木材',
    dimensions:'由大到小高 13.5、10、8.5、6.2、4.3、3 cm',
    description:'橙色衬布托着一组彩绘木套娃，最外一层有小圆足，最小的一件是实心的。赖莎·戈尔巴乔娃访问东柏林时将这套礼盒赠给柏林国立博物馆。照片里两侧还露出同盒的其他礼品。',
    photo:['177/003/3177872.I; 35 A; 784-1986.JPG',696,1200]
  }
];

function record(row){
  const {id,title,accession,original,type,nativeType,department,material,dimensions,acquisitionPlace}=row;
  const [file,width,height]=row.photo;
  const imageId=file.split('/').pop().split('.')[0];
  return {
    id:'WW-MEK-'+id,title,record_type:'object',category:'图像',tagIds:['representation-2'],collection_id:'mek-dolls',
    revision:1,status:'已整理',date_text:row.date,place:row.place,
    museumObject:{
      topic:'dolls',objectId:String(id),accession,original,type,nativeType,department,material,dimensions,
      acquisitionPlace,dollKind:row.dollKind,brand:row.brand,mark:row.mark,maker:row.maker,usePlace:row.usePlace,study:row.study,
      heading:'馆藏说明',photographer:row.photographer||'Staatliche Museen zu Berlin, '+museum
    },
    observations:[row.description],citations:row.citations,related_ids:row.related,
    source:{
      site_id:'mek-berlin',site:museum,author:museum,language:'de',title:original||accession,
      url:'https://search.smb.museum/object/obj-'+id,accessed:row.dollKind==='paper'?'2026-12-26':accessed,license:row.license
    },
    media:[{
      role:'source',title,width,height,path:'/assets/research/mek-berlin/dolls/'+imageId+'.jpg',
      originalUrl:'https://search.smb.museum/media/images/originals/'+encodeURI(file)
    }]
  };
}

export function addDollRecords(db){
  const ids=new Set(db.records.map(r=>r.id));
  for(const row of objects)if(!ids.has('WW-MEK-'+row.id))db.records.push(record(row));
  for(const doll of travelDolls())if(!ids.has(doll.id))db.records.push(doll);
}
