// Dates mark the named observance. Annual traditions are not promises of a public performance.
const cn=(id,part='项目介绍')=>['中国非物质文化遗产网 · '+part,'https://www.ihchina.cn/project_details/'+id];
const jp=id=>['日本文化厅 · 国指定文化财数据库，公开日及详细解说','https://kunishitei.bunka.go.jp/heritage/detail/302/'+id];
const unesco=(id,slug)=>['UNESCO · '+id+' 项目说明','https://ich.unesco.org/en/RL/'+slug+'-'+id];
const fixed=(month,day,durationDays=1)=>({type:'gregorian',month,day,durationDays});
const lunar=(month,day,durationDays=1)=>({type:'lunar',month,day,durationDays});
const easter=(easterDelta,durationDays,label)=>({type:'easter-offset',easterDelta,durationDays,label});
const weekday=(month,weekday)=>({type:'nth-weekday',month,weekday,nth:1});

function festival(key,title,country,code,dateRule,spot,summary,ichId,sources=[],native=null,tags=[]){
  const category=code==='156'?'传统节日':'世界节庆';
  const regionId=code?'world-'+code:null;
  return {id:'festival-'+key,title,country,regionId,kind:'calendar',edition:2027,category,tags:[category,...tags],
    nodeRefs:[...(regionId?['#/region/'+regionId]:[]),...(ichId?['#/research/techniques/element/'+ichId]:[])],
    names:native?[{lang:native[0],text:native[1]}]:[],ichId,sources,summary,dateRule,spot,artKey:'spot-'+spot,bg:'#fff6df'};
}

export const heritageFestivals=[
  festival('gloeckler','埃本塞灯帽夜跑','奥地利','040',fixed(1,5),32,
    '队员穿白衣，背负牛铃，头顶灯帽，排成单列跑过村镇。灯帽由队员动手制作，星形只是多种造型中的一种。',null,[
      ['奥地利国家非遗名录 · 首两段','https://www.unesco.at/kultur/immaterielles-kulturerbe/verzeichnis/element/ebenseer-gloecklerlauf/'],
      ['上奥地利旅游局 · 灯帽形制段','https://www.oberoesterreich.at/advent-silvester-winterbraeuche/gloecklerlaeufe-in-oberoesterreich.html']
    ],['de-AT','Ebenseer Glöcklerlauf'],['国家非遗','服饰与手工艺']),
  festival('old-silvester','外阿彭策尔旧历岁末装扮','瑞士','756',fixed(1,13),33,
    '外阿彭策尔腹地在公历岁末和一月十三日都有装扮走访。这里列后一次。装束分成三类，其中一类的天鹅绒衣饰缀银色织带，帽饰用玻璃珠、薄片和绳带做成。',null,[
      ['瑞士活态传统名录 · 第 1 页，日期及装束分类','https://www.lebendige-traditionen.ch/dam/de/sd-web/m9CmTZBlTtwa/silvesterchlausen.pdf#page=1']
    ],['de-CH','Silvesterchlausen'],['国家非遗','服饰与手工艺']),
  festival('alasita','拉巴斯阿拉西塔节开场','玻利维亚','068',fixed(1,24),34,
    '一月二十四日起，人们在拉巴斯寻购寄托心愿的微型物件。相关活动可延续两三周，这里只标首日。',null,[
      ['玻利维亚公报 · 2004-08-05 法律第 1 条','https://gacetaoficialdebolivia.gob.bo/normas/descargarPdf/12951#page=1'],
      ['UNESCO 01182 · 项目介绍首段','https://ich.unesco.org/en/RL/ritual-journeys-in-la-paz-during-alasita-01182']
    ],['es-BO','Alasita'],['国家非遗','服饰与手工艺']),
  festival('rabinal','拉比纳尔阿奇舞剧','危地马拉','320',fixed(1,25),35,
    '拉比纳尔当地的兄弟会在圣保罗日组织舞剧活动。表演者借面具表现祖先。','00144',[
      ['UNESCO 00144 · 圣保罗日与面具段','https://ich.unesco.org/en/RL/rabinal-achi-dance-drama-tradition-00144?RL=00144']
    ],['es-GT','Rabinal Achí'],['服饰与手工艺']),
  festival('granville','格朗维尔狂欢节','法国','250',{...fixed(2,5,5),label:'按主办方第 153 届日程，2 月 5 至 9 日'},28,
    '纸塑的狂欢节国王从市长手里接过钥匙。随后登场的花车常拿时事开玩笑。2027 年的起止日期采用主办方公布的日程。','01077',[
      ['法国国家非遗目录 · 第 11 页，00321','https://www.culture.gouv.fr/Media/Thematiques/Patrimoine-culturel-immateriel/Files/Fiches-inventaire-du-PCI/repertoire-des-inventaires-du-pci/Liste-a-jour-des-elements-de-l-Inventaire-national-du-PCI-aout-2019#page=11'],
      ['UNESCO 01077 · 纸塑人偶与花车段','https://ich.unesco.org/en/RL/carnival-of-granville-01077?RL=01077'],
      ['格朗维尔狂欢节组委会 · 第 153 届首页','https://www.carnaval-de-granville.fr/']
    ],['fr','Carnaval de Granville'],['国家非遗','服饰与手工艺']),
  festival('fasnet','施瓦本与阿勒曼尼狂欢节周末','德国','276',easter(-50,2,'复活节前第七个周末，仅列周六和周日'),35,
    '德国西南部不少地方在这个周末前后举行狂欢活动。各地有自己的做法，化装是其中的共同特点。',null,[
      ['德国全国非遗名录 · 首段','https://www.unesco.de/staette/schwaebisch-alemannische-fastnacht/'],
      ['德国全国名录 2025 年版 · 第 75 页，化装段','https://www.unesco.de/assets/dokumente/Deutsche_UNESCO-Kommission/02_Publikationen/Publikation_Bundesweites_Verzeichnis_Immaterielles_Kulturerbe_2025.pdf#page=75']
    ],['de','Schwäbisch-Alemannische Fastnacht'],['国家非遗','服饰与手工艺']),
  festival('seollal','韩国岁首穿韩服拜年','韩国','410',{...fixed(2,7),label:'韩国阴历正月初一，以韩国宇宙航空厅年历为准'},39,
    '岁首团聚时，有的家庭穿上韩服，向长辈行礼。国家名录收录的是韩服生活习俗，此处选取新年拜年这个场合。',null,[
      ['韩国政府网 · 岁首家人相聚段','https://www.korea.net/NewsFocus/HonoraryReporters/view?articleId=210099&pageIndex=1'],
      ['韩国国家遗产厅 · 韩服生活，指定类别','https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=127ZZ01480000&pageNo=1_1_1_1'],
      ['韩国宇宙航空厅 · 2027 年历要，公休日与星期日重合段','https://www.kasa.go.kr/prog/plcyBrf/brief/kor/sub01_01_04/view.do?plcyBrfNo=431']
    ],['ko','설날'],['国家非遗','服饰与手工艺']),
  festival('podence','波登塞面具狂欢节','葡萄牙','620',easter(-49,3,'圣灰星期三之前的星期日至星期二'),33,
    '波登塞的装扮者戴铁皮或皮革面具，衣服上密缀彩色羊毛流苏，腰间系铃。三天里，他们穿街过巷，走访邻居。','01463',[
      ['葡萄牙文化遗产研究所 · 首段','https://www.patrimoniocultural.gov.pt/pat_cul_imat_human/festas-de-inverno-carnaval-de-podence/']
    ],['pt','Carnaval de Podence'],['服饰与手工艺']),
  festival('fetzenzug','埃本塞碎布衣游行','奥地利','040',easter(-48,1,'圣灰星期三前的星期一'),35,
    '游行者把布条缝在旧女装上，戴上碎布帽和雕刻的木面具。他们故意变换嗓音，和观众打趣。',null,[
      ['奥地利国家非遗名录 · 首段与游行线路段','https://www.unesco.at/kultur/immaterielles-kulturerbe/verzeichnis/element/ebenseer-fetzenzug/']
    ],['de-AT','Ebenseer Fetzenzug'],['国家非遗','服饰与手工艺']),
  festival('kurtuvenai','库尔图韦奈谢肉节','立陶宛','440',easter(-47,1,'大斋期开始前的星期二'),35,
    '在库尔图韦奈，镇上和附近的居民参加化装走访。有人装扮成山羊、熊或鹤，也有人选水手等新角色。',null,[
      ['立陶宛非遗名录 · 举行时间与装扮角色段','https://savadas.lnkc.lt/lt/vertybes/vertybiu-sarasas/kurtuvenu-uzgavenes/']
    ],['lt','Kurtuvėnų Užgavėnės'],['国家非遗','服饰与手工艺']),
  festival('chalandamarz','格劳宾登迎春摇铃','瑞士','756',fixed(3,1),33,
    '通常在公历三月一日，学童摇响大铃，穿过村里的街巷，还会在广场或住家前唱歌。各村走访的方式和日期略有不同。',null,[
      ['瑞士活态传统名录 · 第 2 页，村落差异及游行段','https://www.lebendige-traditionen.ch/dam/tradition/fr/dokumente/tradition/gr/chalandamarz.pdf.download.pdf/chalandamarz.pdf#page=2']
    ],['de-CH','Chalandamarz'],['国家非遗','服饰与手工艺']),
  festival('virpominen','卡累利阿饰枝祝福','芬兰','246',easter(-7,1,'按芬兰棕枝主日列日'),37,
    '教区在棕枝主日前组织不同年龄的人一起装饰树枝。枝条会带到教堂接受祝福，留待主日清晨使用。',null,[
      ['芬兰活态遗产目录 · 传承人及参与者段','https://wiki.aineetonkulttuuriperinto.fi/wiki/Virpominen_ortodoksisessa_ja_karjalaisessa_perinteess%C3%A4'],
      ['芬兰国家名录 · 2017 年东正教与卡累利阿传统条目','https://wiki.aineetonkulttuuriperinto.fi/wiki/El%C3%A4v%C3%A4n_perinn%C3%B6n_kansallinen_luettelo/valitut/fi']
    ],['fi','Virpominen'],['国家非遗','服饰与手工艺']),
  festival('verba','维尔纽斯地区干花圣枝','立陶宛','440',easter(-7,1,'复活节前的棕枝主日'),42,
    '维尔纽斯地区的圣枝用干花和草叶扎成。人们在棕枝主日把它们带到教堂接受祝福，再放在家中显眼的地方。',null,[
      ['立陶宛非遗名录 · 维尔纽斯地区圣枝扎制，首段','https://savadas.lnkc.lt/lt/vertybes/vertybiu-sarasas/verbu-risimo-tradicija-vilniaus-kraste/']
    ],['lt','Verbos'],['国家非遗','服饰与手工艺']),
  festival('kurpie','库尔皮绿林地区纸花圣枝','波兰','616',easter(-7,1,'复活节前的棕枝主日'),37,
    '棕枝主日的游行上，人们展示自制的圣枝。早年常取时令绿枝，如今常用纸花、彩带和纸叶枝条来装饰。',null,[
      ['波兰国家遗产研究院 · 国家名录第 92 项，材料段','https://niematerialne.nid.pl/krajowa-lista-niematerialnego-dziedzictwa-kulturowego/']
    ],['pl','Palmy wielkanocne'],['国家非遗','服饰与手工艺']),
  festival('logrono','洛格罗尼奥圣周','西班牙','724',easter(-7,8,'棕枝主日至复活节，采用洛格罗尼奥日程'),45,
    '西班牙国家非遗中收录了圣周习俗。洛格罗尼奥的十二个兄弟会把宗教雕像抬上街头，其中一支游行在棕枝主日举行。',null,[
      ['西班牙公报 · 第 384/2017 号皇家法令，声明条款','https://www.boe.es/buscar/doc.php?id=BOE-A-2017-4008&lang=es'],
      ['西班牙旅游局 · 洛格罗尼奥日期与游行段','https://www.spain.info/es/agenda/semana-santa-logrono/']
    ],['es','Semana Santa de Logroño'],['国家非遗','服饰与手工艺']),
  festival('luegde','吕格德复活节滚火轮','德国','276',easter(0,1,'西方教会复活节当晚'),38,
    '人们把专门种植的长秆黑麦秸秆编入橡木轮。复活节晚上，点燃的木轮从老城外的山坡滚下。',null,[
      ['德国全国非遗名录 · 举行时间与编入麦秆段','https://www.unesco.de/staette/osterraederlauf-in-luegde/']
    ],['de','Osterräderlauf in Lügde'],['国家非遗','服饰与手工艺']),
  festival('gauder','采尔高德节传统服饰巡游','奥地利','040',weekday(5,0),39,
    '五月第一个星期日，来自阿尔卑斯山多个地方的人穿着各自的传统服饰参加巡游。组织者每年挑选不同主题。',null,[
      ['奥地利国家非遗名录 · 盛装巡游段','https://www.unesco.at/kultur/immaterielles-kulturerbe/verzeichnis/element/gauder-fest-in-zell-am-ziller']
    ],['de-AT','Gauder Fest'],['国家非遗','服饰与手工艺']),
  festival('yeondeunghoe','韩国燃灯会 · 佛诞日','韩国','410',{...fixed(5,13),label:'韩国阴历四月初八，列佛诞日，巡游另行排期'},36,
    '临近佛诞，街道上挂起各色莲花灯。参加巡游的人也会提着手制的灯笼相聚。',null,[
      ['UNESCO 00882 · 项目说明首段','https://ich.unesco.org/en/RL/yeondeunghoe-lantern-lighting-festival-in-the-republic-of-korea-00882'],
      ['韩国国家遗产厅 · 国家无形遗产「연등회」','https://www.heritage.go.kr/heri/cul/culSelectDivList.do?ccbaBcode=07&ccbaGcode=HK&ccbaMcode=02&pageNo=4_2_1_0&tabGubun=4'],
      ['韩国天文研究院 · 2027 年历公休日表，佛诞栏','https://astro.kasi.re.kr/kor/life/post/calendarData?year=2027']
    ],['ko','연등회'],['国家非遗','服饰与手工艺']),
  festival('vyshyvanka','乌克兰绣衫日','乌克兰','804',{type:'nth-weekday',month:5,weekday:4,nth:3},39,
    '每年五月第三个星期四，人们穿起绣花衬衫，延续制作与穿着乌克兰刺绣服饰的传统。这一天是民间倡议的纪念日。',null,[
      ['乌克兰国家药品管理部门 · 绣衫日日期与倡议段','https://www.dls.gov.ua/for_subject/%D0%B4%D0%B5%D0%BD%D1%8C-%D0%B2%D0%B8%D1%88%D0%B8%D0%B2%D0%B0%D0%BD%D0%BA%D0%B8/']
    ],['uk','День вишиванки'],['服饰与手工艺']),
  festival('spycimierz','斯皮齐梅日圣体节花毯','波兰','616',easter(60,1,'复活节后第 60 日，基督圣体节'),43,
    '在斯皮齐梅日，人们沿圣体节游行路线铺出花毯。村里的这一做法已有约两百年历史。',null,[
      ['波兰国家遗产研究院 · 国家名录第 28 项首段','https://niematerialne.nid.pl/zjawisko/28-boze-cialo/'],
      ['UNESCO 01743 · 波兰花毯传统','https://ich.unesco.org/en/RL/flower-carpets-tradition-for-corpus-christi-processions-01743?RL=01743']
    ],['pl','Boże Ciało w Spycimierzu'],['国家非遗','服饰与手工艺']),
  festival('lajkonik','克拉科夫假马游行','波兰','616',easter(67,1,'基督圣体节后第一个星期四'),22,
    '游行队伍的主角打扮成鞑靼骑手，腰间套着一匹道具马，靠自己的双脚穿过克拉科夫街头。',null,[
      ['波兰国家遗产研究院 · 国家名录 Pochód Lajkonika 前两段','https://niematerialne.nid.pl/krajowa-lista-niematerialnego-dziedzictwa-kulturowego/']
    ],['pl','Pochód Lajkonika'],['国家非遗','服饰与手工艺']),
  festival('inti-raymi','库斯科太阳祭','秘鲁','604',fixed(6,24),41,
    '秘鲁第 27431 号法律将每年六月二十四日在库斯科举行的太阳祭确认为国家文化遗产。',null,[
      ['秘鲁国会 · 第 27431 号法律第 1 条','https://www.leyes.congreso.gob.pe/documentos/Leyes/27431.pdf#page=1']
    ],['es-PE','Inti Raymi'],['国家非遗']),
  festival('ie-day','摩尔多瓦绣衫日','摩尔多瓦','498',fixed(6,24),39,
    '六月二十四日，摩尔多瓦司法部曾邀请公众一起穿上传统女衫，庆祝绣衫日。',null,[
      ['摩尔多瓦司法部 · 绣衫日首两段','https://www.justice.gov.md/ro/content/ziua-universala-iei-la-ministerul-justitiei']
    ],['ro-MD','Ziua Universală a Iei'],['服饰与手工艺']),
  festival('port-popular','摩尔多瓦民族服饰日','摩尔多瓦','498',{type:'nth-weekday',month:6,weekday:0,nth:-1},39,
    '六月最后一个星期日，摩尔多瓦各地通过博物馆展览、手艺人集市和演出介绍传统服饰及其制作技艺。',null,[
      ['摩尔多瓦旅游局 · 民族服饰日首段','https://turism.gov.md/ro/events/ziua-nationala-a-portului-popular/']
    ],['ro-MD','Ziua Națională a Portului Popular'],['服饰与手工艺']),
  festival('tanabata','日本七夕短册','日本','392',fixed(7,7),40,
    '七月七日傍晚，大人和孩子把愿望写在狭长的彩纸上，连同其他纸饰一起挂上竹枝。这里采用公历七月七日的过节方式。',null,[
      ['日本外务省 Web Japan · 七月七日，首段','https://web-japan.org/kidsweb/explore/calendar/july/tanabata.html']
    ],['ja','七夕'],['服饰与手工艺']),
  festival('hakata','博多祇园山笠追山','日本','392',fixed(7,15),28,
    '博多祇园山笠从七月一日起举行，期间要为山笠布置装饰。十五日的追山是各队竞相抬着山笠进入栉田神社的环节。','02292',[
      ['日本文化厅 · 第 133 项，公开日与详细解说','https://kunishitei.bunka.go.jp/bsys/maindetails/302/133']
    ],['ja','博多祇園山笠行事'],['国家非遗','服饰与手工艺']),
  festival('paucartambo','保卡坦博圣母节面具舞','秘鲁','604',fixed(7,16),35,
    '七月十六日是保卡坦博卡门圣母节的正日。秘鲁认定的国家文化遗产是为节庆舞者制作面具的知识和技艺。',null,[
      ['秘鲁文化部 · 第 084-2018 号决议第 3 页，主日与面具段','https://transparencia.cultura.gob.pe/sites/default/files/transparencia/2018/06/resoluciones-del-viceministerio-de-patrimonio-cultural-e-industrias-culturales/rvm084-2018.pdf#page=3'],
      ['秘鲁文化部 · 决议认定事项','https://www.gob.pe/institucion/cultura/normas-legales/203936-084-2018-vmpcic-mc']
    ],['es-PE','Virgen del Carmen de Paucartambo'],['国家非遗','服饰与手工艺']),
  festival('nebuta','青森睡魔灯祭','日本','392',fixed(8,2,6),47,
    '工匠用木、竹等搭骨架，糊出取材于历史或故事的纸人，安在台上。游行中，跳舞的队伍随着笛声和鼓声前行。',null,[
      ['日本文化厅 · 第 3 项，公开日与详细解说','https://kunishitei.bunka.go.jp/heritage/detail/302/3']
    ],['ja','青森のねぶた'],['国家非遗','服饰与手工艺']),
  festival('vollenhove','福伦霍弗花车巡游','荷兰','528',{type:'nth-weekday',month:8,weekday:6,nth:-1},43,
    '各队自己选题，制作花车。除了大丽花，还能用上芦苇、菜叶和沙子等材料。巡游在八月最后一个星期六举行。','01707',[
      ['荷兰非遗名录 · 活动说明，时间与花车材料段','https://www.immaterieelerfgoed.nl/nl/bloemencorsovollenhove']
    ],['nl','Bloemencorso Vollenhove'],['国家非遗','服饰与手工艺']),
  festival('zundert','津德尔特花车巡游','荷兰','528',weekday(9,0),43,
    '九月第一个星期日，巨型花车驶过津德尔特。花车载着立体造型，表面密密覆满花朵，许多居民都参与了制作。','01707',[
      ['荷兰非遗名录 · 活动说明首段与巡游日期段','https://www.immaterieelerfgoed.nl/nl/bloemencorsozundert']
    ],['nl','Bloemencorso Zundert'],['国家非遗','服饰与手工艺']),
  festival('ganggangsullae','韩国秋夕圆舞','韩国','410',{...fixed(9,15),label:'韩国阴历八月十五，取秋夕正日'},6,
    '韩国西南部的这项习俗主要在秋夕举行。月光下，女子手拉手围成圆圈，跟着领唱者边唱边舞。',null,[
      ['UNESCO 00188 · 项目首段','https://ich.unesco.org/en/RL/ganggangsullae-00188'],
      ['韩国国家遗产厅 · 강강술래，国家无形遗产栏','https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1273600080000&pageNo=1_1_1_1'],
      ['韩国天文研究院 · 2027 年阴历八月与秋夕假期表','https://astro.kasi.re.kr/kor/life/post/calendarData?year=2027']
    ],['ko','강강술래'],['国家非遗']),
  festival('sawara','佐原秋祭山车巡行','日本','392',{type:'nth-weekday',month:10,weekday:6,nth:2,offsetDays:-1,durationDays:3,label:'以 10 月第二个星期六为中心，前后共三日'},28,
    '佐原秋祭在诹访神社一带举行。人们把巨型人偶等装在山车上，伴着佐原囃子的乐声巡行。','02292',[
      ['日本文化厅 · 第 767 项，诹访神社公开日与详细解说','https://kunishitei.bunka.go.jp/heritage/detail/302/767']
    ],['ja','佐原の山車行事'],['国家非遗','服饰与手工艺']),
  festival('cirio','贝伦纳扎雷圣母巡游','巴西','076',{type:'nth-weekday',month:10,weekday:0,nth:2},45,
    '十月第二个星期日是贝伦主巡游的日子。队伍把圣母木像从主教座堂抬往圣所广场。',null,[
      ['UNESCO 00602 · 主巡游段','https://ich.unesco.org/en/RL/cirio-de-nazare-a-cultural-expression-of-faith-00602'],
      ['巴西国家历史艺术遗产研究所 · 2004 年庆典登记段','https://www.gov.br/iphan/pt-br/superintendencias/para/patrimonio-mundial']
    ],['pt-BR','Círio de Nazaré'],['国家非遗','服饰与手工艺']),
  festival('barriletes','危地马拉巨型风筝节','危地马拉','320',fixed(11,1),44,
    '十一月一日，圣地亚哥萨卡特佩克斯和孙潘戈两地的人们在墓地上空放起巨型风筝。危地马拉国家名录认定的是制作这些风筝的技艺。',null,[
      ['危地马拉文化体育部 · 诸圣节与第 139-2022 号令段','https://noticias.mcd.gob.gt/2025/10/29/patrimonio-cultural-los-barriletes-gigantes-que-llenan-el-cielo-de-color-y-cultura/'],
      ['UNESCO 01991 · 巨型风筝制作技艺','https://ich.unesco.org/es/RL/tecnica-de-fabricacion-de-las-cometas-gigantes-de-santiago-sacatepequez-y-sumpango-guatemala-01991']
    ],['es-GT','Barriletes Gigantes'],['国家非遗','服饰与手工艺']),
  festival('mardijooksmine','耶尔瓦马迪塞马丁节前夜','爱沙尼亚','233',fixed(11,9),35,
    '十一月九日夜里，装扮者挨家走访，唱歌、跳舞、出谜语。在当地学校，孩子们把深色旧背心、外套等翻过来穿。',null,[
      ['爱沙尼亚民俗文化中心 · 走访与儿童装扮段','https://rahvakultuur.ee/2020/03/19/mardijooksmine-jarva-madise-khk/'],
      ['爱沙尼亚国家非遗目录 · 第 4 页','https://rahvakultuur.ee/wp-content/uploads/2022/12/uue-nimistu-sissekannete-loend-151222.pdf#page=4']
    ],['et','Mardijooksmine Järva-Madise kihelkonnas'],['国家非遗','服饰与手工艺']),
  festival('sint-maarten','乌得勒支圣马丁节提灯走唱','荷兰','528',fixed(11,11),47,
    '十一月十一日晚，乌得勒支的孩子们提着灯笼，边走边唱，逐户拜访邻居。',null,[
      ['荷兰非遗名录 · 儿童提灯走唱段','https://www.immaterieelerfgoed.nl/nl/sintmaartenvieringinutrecht']
    ],['nl','Sint Maarten'],['国家非遗']),
  festival('szopka','克拉科夫圣诞景屋展示','波兰','616',weekday(12,4),45,
    '十二月第一个星期四，制作者把自己的圣诞景屋带到克拉科夫主广场。屋里除了耶稣诞生的场景，还能看到作者重新构想的城市建筑。',null,[
      ['UNESCO 01362 · 建筑与每年展示日期段','https://ich.unesco.org/en/RL/nativity-scene-szopka-tradition-in-krakow-01362'],
      ['波兰国家遗产研究院 · 国家名录第 2 项','https://niematerialne.nid.pl/project/2-szopkarstwo-krakowskie/']
    ],['pl','Szopkarstwo krakowskie'],['国家非遗','服饰与手工艺']),
  festival('chichibu','秩父祭屋台行事','日本','392',{...fixed(12,3),label:'取名录 12 月 3 日，另列有 6 日的行事'},28,
    '秩父祭的屋台行事与神乐合列一项。名录另记有两座笠鉾与四座屋台，它们作为有形民俗文化财受到保护。','02292',[
      ['日本文化厅 · 第 38 项，公开日与有形民俗文化财附注','https://kunishitei.bunka.go.jp/heritage/detail/302/38'],
      ['文化遗产数据库 · 2016 年以山、鉾、屋台行事列入世界名录','https://online.bunka.go.jp/db/heritages/detail/288923']
    ],['ja','秩父祭の屋台行事と神楽'],['国家非遗','服饰与手工艺']),
  festival('oaxaca','瓦哈卡萝卜之夜','墨西哥','484',fixed(12,23),13,
    '十二月二十三日，瓦哈卡城举办萝卜之夜。墨西哥文化部门的节庆记录把它的由来追溯到十九世纪末的市集摊位装饰竞赛。',null,[
      ['墨西哥文化部 · 节庆资料库第 118 条，历史段','https://sic.cultura.gob.mx/ficha.php?table=festividad&table_id=118']
    ],['es-MX','Noche de Rábanos'],['服饰与手工艺']),
  festival('dainichido','大日堂舞乐','日本','392',fixed(1,2),31,
    '正月初二，秋田县鹿角市八幡平的四个社区会聚大日堂，在堂内搭设的舞台上分别表演各自传承的舞蹈。','00275',[jp(15)],['ja','大日堂舞楽']),
  festival('parachicos','帕拉奇科斯节庆开幕','墨西哥','484',fixed(1,4),16,
    '恰帕德科尔索的大节庆从 1 月 4 日延续至 23 日。帕拉奇科斯舞者戴雕木面具，披上刺绣披肩，摇着沙锤走过街道。此处标记首日。','00399'),
  festival('lastovo','拉斯托沃狂欢季开始','克罗地亚','191',fixed(1,17),17,
    '拉斯托沃的波克拉德狂欢季始于 1 月 17 日，延续至圣灰星期三。游行中，一头驴驮着稻草人偶前进。','02314'),
  festival('timkat','埃塞俄比亚主显节','埃塞俄比亚','231',fixed(1,18,2),23,
    '庆祝从 1 月 18 日前夕开始，人们护送教区的约柜复制品前往水边。19 日是正节，队伍伴着歌声返回各自的教堂。',null,
    [unesco('01491','timkat-ethiopian-epiphany')],['en','Ethiopian Epiphany']),
  festival('blaise','杜布罗夫尼克圣布莱斯节','克罗地亚','191',fixed(2,3),26,
    '节日前夕，杜布罗夫尼克响起教堂钟声，人们放飞白鸽。次日，各教区的旗手换上传统服装，走在游行队伍前面。','00232'),
  festival('tryphon','圣特里丰节与科洛舞','克罗地亚','191',fixed(2,3),24,
    '移居克罗地亚的科托尔湾社群以圣特里丰瞻礼日和博卡之夜为节庆中心。博卡海军成员穿传统制服表演科洛链舞。','01891'),
  festival('barranquilla','巴兰基亚狂欢节','哥伦比亚','170',easter(-50,4,'西方教会四旬期开始前四日'),17,
    '在哥伦比亚加勒比海岸，巴兰基亚连续四天举行狂欢活动。多种鼓、沙锤和响棒为舞者伴奏。','00051'),
  festival('march-thread','三月一日红白线习俗','保加利亚、北马其顿、摩尔多瓦、罗马尼亚',null,fixed(3,1),2,
    '人们把红白两色的线编在一起，相赠并佩戴。见到开花的树、燕子或鹳时，就把它解下来。',null,[unesco('01287','cultural-practices-associated-with-the-1st-of-march')]),
  festival('watt-town','瓦特镇朝圣','牙买加','388',weekday(3,4),27,
    '每年三月第一个星期四，各地的乐队前往圣安娜区的瓦特镇。朝圣者身穿色彩鲜明的花衣，带着鲜花、水果和食物相聚。','02137',[
      ['牙买加文化部 · 首段，瓦特镇所在行政区','https://jis.gov.jm/cancellation-of-revival-gathering/']
    ]),
  festival('nauryz-mongolia','蒙古国哈萨克族纳吾鲁孜节','蒙古国','496',fixed(3,22),10,
    '蒙古国哈萨克社群在日出时点起两支蜡烛，把酸奶、牛奶或泉水装进容器，并煮制科杰汤。这里按该社群记载的日期单列。','02097'),
  festival('popayan','波帕扬圣周游行','哥伦比亚','170',easter(-5,5,'复活节前的星期二至星期六'),27,
    '波帕扬连续五晚举行游行。队伍沿街前进，每一支队伍的中心都有一座用鲜花装点的圣像台。','00259'),
  festival('mendrisio','门德里西奥圣周游行','瑞士','756',easter(-3,2,'濯足星期四与耶稣受难日'),10,
    '傍晚，门德里西奥熄灭街灯。木框上半透明的画从内部点亮，映出圣经故事的场景。','01460'),
  festival('hvar','赫瓦尔岛跟随十字架游行','克罗地亚','191',easter(-3,1,'复活节前的濯足星期四'),10,
    '赫瓦尔岛六个村庄的队伍各自出发，依次经过其余村庄。背十字架的人走在前面，两位朋友手持烛台随后。','00242'),
  festival('zhuang-sanyuesan','壮族三月三','中国','156',lunar(3,3),31,
    '广西武鸣是壮族三月三的主要流传地之一。农历三月初三，各地在这一天举行祭祖、祭祀和青年交往等活动。',null,
    [['中国非物质文化遗产网 · 壮族三月三，首段','https://www.ihchina.cn/ccr_detail/14951/']]),
  festival('songkran','泰国宋干节','泰国','764',fixed(4,13,3),23,
    '宋干节迎接泰国传统新年。人们与家人团聚，用水表达敬意与祝福。月历采用泰国政府列出的传统三日。',null,
    [unesco('01719','songkran-in-thailand-traditional-thai-new-year-festival'),['泰国政府 · 宋干节介绍首段','https://thailand.go.th/public/visit-thailand-detail/001_02_250']],['en','Songkran']),
  festival('takayama-spring','高山祭春祭屋台巡行','日本','392',fixed(4,14,2),28,
    '文化厅将高山祭的屋台行事分列在春秋两季。春祭的名录日期为 4 月 14 日和 15 日。','02292',[jp(74)],['ja','高山祭の屋台行事']),
  festival('sisters-meal','台江苗族姊妹节','中国','156',lunar(3,15,3),29,
    '贵州台江老屯、施洞一带的苗族青年在农历三月十五至十七相聚。姑娘们穿上盛装，佩戴银饰到鼓场踩鼓，也一起吃姊妹饭、交换信物。',null,[cn('14964/','苗族姊妹节，首段及踩鼓段')]),
  festival('hidrellez','希德雷莱兹迎春庆典','土耳其、北马其顿',null,fixed(5,6),13,
    '社群把 5 月 6 日视为自然苏醒的日子，围绕大地与水举行仪式，祈求一年安康、丰产。','01284'),
  festival('bruges','布鲁日圣血游行','比利时','056',easter(39,1,'西方教会耶稣升天节'),24,
    '布鲁日市民或步行、或乘车、或骑马，在铜管乐队的引领下演出圣经故事和城市历史。','00263'),
  festival('miao-fourth','苗族四月八','中国','156',lunar(4,8),19,
    '农历四月初八，身着节日盛装的苗族男女赶到歌场对唱。湖南吉首申报的项目介绍中，苗歌分为高腔和平腔，歌唱贯穿节庆活动。',null,[cn('15099/','苗族四月八，申报地区及赶歌场段')]),
  festival('gorjani','戈尔亚尼女王春游','克罗地亚','191',easter(49,1,'西方教会圣灵降临主日'),19,
    '戈尔亚尼的姑娘分饰国王与女王。国王戴男帽、持军刀，女王则戴白色新娘头饰。','00235'),
  festival('mibu','壬生花田植','日本','392',weekday(6,0),30,
    '广岛县北广岛町在实际插秧结束后举行仪式。耕牛披上装饰，少女们边退边插下秧苗，长者领唱。','00411',[jp(121)],['ja','壬生の花田植']),
  festival('gion-saki','祇园祭前祭山鉾巡行','日本','392',fixed(7,17),28,
    '京都祇园祭的前祭在 7 月 16 日迎来宵山，次日举行山鉾巡行。此处标记巡行日。','02292',[jp(97)],['ja','京都祇園祭の山鉾行事']),
  festival('gion-ato','祇园祭后祭山鉾巡行','日本','392',fixed(7,24),28,
    '京都祇园祭的后祭于 7 月 23 日举行宵山，24 日举行山鉾巡行。','02292',[jp(97)],['ja','京都祇園祭の山鉾行事']),
  festival('hezhang-torch','赫章彝族火把节','中国','156',lunar(6,24),18,
    '贵州赫章县的彝族聚居村寨在农历六月二十四日过火把节。此处采用赫章的地方记录。',null,[cn('14948','彝族火把节，贵州赫章项目首段')]),
  festival('hayachine','早池峰神乐','日本','392',fixed(8,1),16,
    '岩手县花卷市早池峰神社的大祭上，舞者佩戴面具，随鼓、钹和笛声演出神乐。此处标记神社祭礼日。','00272',[jp(7)],['ja','早池峰神楽']),
  festival('nadun','三川纳顿节开场','中国','156',lunar(7,12),17,
    '青海民和三川地区各村按收割先后依次举行纳顿。农历七月十二日从宋家纳顿开始，月历只标首日。',null,
    [['中国非物质文化遗产网 · 土族纳顿节，三川各村举行顺序','https://www.ihchina.cn/art/detail/id/14972.html']]),
  festival('algemesi','阿尔赫梅西健康圣母节','西班牙','724',fixed(9,7,2),27,
    '瓦伦西亚的阿尔赫梅西连续两天举行游行，队伍中既有儿童演出的短剧，也有人塔、音乐和舞蹈。','00576'),
  festival('ozren','奥兹伦山采伊瓦草','波斯尼亚和黑塞哥维那','070',fixed(9,11),13,
    '村民登上戈斯蒂利山，在高草间寻找伊瓦草。采集结束后，许多人换上当地服装，一起奏乐、唱歌和跳舞。','01289'),
  festival('takayama-autumn','高山祭秋祭屋台巡行','日本','392',fixed(10,9,2),28,
    '秋祭的屋台行事见于日本文化厅高山祭项目，与同一条目中的四月春祭分别列日。','02292',[jp(74)],['ja','高山祭の屋台行事']),
  festival('zapopan','萨波潘圣母朝圣','墨西哥','484',fixed(10,12),24,
    '人们护送圣母像回到萨波潘大教堂，许多原住民舞蹈团体沿途参与。这一天也是始于五月的仪式周期的尾声。','01400'),
  festival('qiang-year','茂县羌年','中国','156',lunar(10,1),15,
    '四川茂县的日麦节一般从农历十月初一开始，当地人庆丰收、送祝福。各地节期可持续三至五天，这里只标首日。',null,[cn('20110.html','羌年，日麦节介绍首段'),unesco('02155','qiang-new-year-festival')]),
  festival('muertos','墨西哥亡灵节','墨西哥','484',fixed(11,1,2),27,
    '墨西哥不同社区的纪念活动跨越十月底和十一月初。这里选取 11 月 1 日和 2 日，人们用鲜花装饰祭坛，纪念已故亲友。',null,
    [unesco('00054','day-of-the-dead-heritage'),['墨西哥农业部门 · 亡灵节花卉介绍，首段','https://www.gob.mx/agricultura/hidalgo/articulos/cempasuchil-y-mano-de-leon-flores-que-adornan-la-celebracion-del-dia-de-muertos']],['es','Día de Muertos']),
  festival('panwang','瑶族盘王节','中国','156',lunar(10,16),31,
    '盘王节源自农历十月十六的歌会。瑶族群众以歌舞纪念盘王，不同社区的仪式时长有别。',null,[cn('14954/','瑶族盘王节，首段')]),
  festival('colindat','科林达特平安夜歌唱','罗马尼亚、摩尔多瓦',null,fixed(12,24),21,
    '平安夜，青年男子挨家挨户演唱，按各户的情况改编歌词。主人以食物或礼物相赠。','00865'),
  festival('oga','男鹿来访神','日本','392',fixed(12,31),16,
    '秋田县男鹿的来访神行事在日本文化厅的指定记录中有 12 月 31 日和 1 月 16 日两种日期。此处列年末一例。','01271',[jp(17)],['ja','男鹿のナマハゲ'])
];
