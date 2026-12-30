// The first source of each selection identifies the national registration.
// An edition-specific date can refer to one rite or rehearsal, not the whole festival.
const fixed=(month,day,durationDays=1,label)=>({type:'gregorian',month,day,durationDays,label});
const sunday=(month,nth)=>({type:'nth-weekday',month,nth,weekday:0});
const easter=(easterDelta,label)=>({type:'easter-offset',easterDelta,label});
const lux=['卢森堡联合国教科文组织委员会 · 2008 年首批国家清单段','https://unesco.public.lu/fr/actualites/2020/06/procession-dansante-Echternach.html'];

function item(key,country,code,title,lang,name,dateRule,spot,sources,paragraphs,ichId=null){
  const regionId='world-'+code;
  return {id:'festival-'+key,kind:'calendar',edition:2027,category:'世界节庆',country,regionId,title,
    names:[{lang,text:name}],tags:['世界节庆','国家非遗','服饰与手工艺'],nodeRefs:['#/region/'+regionId],
    ichId,dateRule,spot,artKey:'spot-'+spot,bg:'#fff6df',sources,
    summary:paragraphs.map(([text])=>text).join(''),sentenceNotes:paragraphs.map(([,refs])=>refs)};
}

export const inventoryDays=[
  item('huaconada','秘鲁','604','米托瓦科纳达面具舞','es-PE','Huaconada de Mito',fixed(1,1,3),35,[
    ['秘鲁外贸旅游部 · 第 2094 号档案，国家文化遗产认定 RDN 925-2003','https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=2094'],
    ['UNESCO 00390 · 节期及两类舞者段','https://ich.unesco.org/en/RL/huaconada-ritual-dance-of-mito-00390']
  ],[['米托镇在新年头三天举行仪式舞蹈。',[2]],['长者穿传统服装，戴雕刻精细的面具，另一组舞者着彩衣，面具的表情各不相同。',[2]]],'00390'),
  item('laufarija','斯洛文尼亚','705','采尔克诺木面具巡游季首日','sl','Cerkljanska laufarija',
    {...sunday(1,1),label:'元旦后的第一个星期日，记首位装扮者出场'},35,[
    ['斯洛文尼亚非遗登记册 · 00002，第 1 页，详细说明首段','https://www.gov.si/assets/ministrstva/MK/DEDISCINA/NESNOVNA/RNSD_SI/Rzd-02_00002.pdf#page=1']
  ],[['新年后的第一个星期日，第一位装扮者走上采尔克诺的街道，此后每个星期日都有人加入。',[1]],['当地称作 larfe 的面具由椴木雕成。',[1]]]),
  item('brigid-cross','爱尔兰','372','圣布里吉德日编十字结','en-IE','Weaving of a St. Brigid’s Cross',fixed(2,1),42,[
    ['爱尔兰国家非遗清单 · 编织材料与日期首段','https://nationalinventoryich.ccs.gov.ie/weaving-of-a-st-brigids-cross/']
  ],[['人们在二月一日用灯芯草编十字结。',[1]],['从采集草茎到动手编织，各地的做法有所不同。',[1]]]),
  item('kerry-biddy','爱尔兰','372','凯里郡中部比迪走访','en-IE','Mid Kerry Biddy',fixed(2,1),35,[
    ['爱尔兰国家非遗清单 · Imbolc 日期与走访队伍段','https://nationalinventoryich.ccs.gov.ie/mid-kerry-biddy/']
  ],[['二月一日，凯里郡中部的比迪队伍带着名为 Brídeóg 的人偶走访民居和酒馆。',[1]],['队员穿白衣，戴面具和精心编制的草帽。',[1]]]),
  item('busojaras','匈牙利','348','莫哈奇布绍面具节','hu','Busójárás Mohácson',fixed(2,4,6,'主办方公布的 2027 年节期'),35,[
    ['匈牙利国家非遗名录 · Busójárás Mohácson 项','https://szellemikulturalisorokseg.hu/index0.php?name=f2_nemzeti_jegyzek'],
    ['莫哈奇节庆官网 · 2027 年日期与 A busó öltözete 服装段','https://www.mohacsibusojaras.hu/']
  ],[['布绍装扮者身穿毛朝外的短皮袄，把牛铃挂在腰间。',[2]],['柳木雕成的面具连着羊皮头罩。',[2]]]),
  item('chingay','新加坡','702','新加坡妆艺大游行','en-SG','Chingay Parade',fixed(2,19,2,'人民协会公布的 2027 年两场巡游'),28,[
    ['新加坡国家文物局 · 2021/22 年报，新加坡非遗清单新增项目段','https://www.nhb.gov.sg/-/media/nhb/files/media/annual-reports/2022-annual-report.pdf#page=14'],
    ['妆艺大游行官网 · 2027 年演出日期与花车段','https://www.chingay.gov.sg/chingay-2027/chingay-parade-2027-theme/'],
    ['妆艺大游行官网 · 巡游服装与表演介绍','https://www.chingay.gov.sg/']
  ],[['巡游把各社群的演出、盛装和花车带到同一条路线上。',[2,3]],['2027 年的两场演出安排在二月十九日和二十日。',[2]]]),
  item('gregorcki','斯洛文尼亚','705','圣格雷戈里日前夜放灯筏','sl','Spuščanje gregorčkov',fixed(3,11),10,[
    ['斯洛文尼亚非遗登记册 · 00052，第 1 页，详细说明首段','https://www.gov.si/assets/ministrstva/MK/DEDISCINA/NESNOVNA/RNSD_SI/Rzd-02_00052.pdf#page=1']
  ],[['孩子们在家里或学校制作微型筏子和小屋，用蜡烛照亮它们。',[1]],['三月十一日黄昏前，他们把作品带到水边放漂。',[1]]]),
  item('eimaischen','卢森堡','442','卢森堡复活节陶市','lb','Éimaischen',easter(1,'西方复活节后的星期一'),34,[
    lux,['卢森堡国家清单 · 社会习俗类 Éimaischen 的首段与陶器段','https://iki.lu/post/show_cat/3']
  ],[['复活节后的星期一，陶工在卢森堡老城鱼市广场摆摊。',[2]],['市集上既有各式陶鸟哨，也有陶罐、餐具和玩具。',[2]]]),
  item('ponagar','越南','704','芽庄婆那加塔节换衣礼','vi','Lễ thay y · Lễ hội Tháp Bà Pônagar',
    fixed(4,26,1,'越南农历三月二十，记换衣礼当日'),39,[
    ['越南文化遗产局 · 2012 年列入国家名录段及 Lễ thay y 换衣礼段','https://dsvh.gov.vn/le-hoi-thap-ba-ponagar-3155'],
    ['越南历表 · 2027-04-26 阴阳历对照首段','https://www.lichamhomnay.com/xem/2027/4/26/']
  ],[['节庆自越南农历三月二十延续至二十三。',[1]],['首日午时，仪式人员为神像沐浴，换上民众敬献的衣裳和冠帽，旧衣洗净后陈列。',[1]]]),
  item('echternach','卢森堡','442','埃希特纳赫跳步游行','lb','Iechternacher Sprangprëssessioun',easter(51,'西方圣灵降临主日后的星期二'),31,[
    lux,['卢森堡国家清单 · 社会习俗类埃希特纳赫游行日期段','https://iki.lu/post/category/3'],
    ['卢森堡政府 · 游行队列、服装与手帕段','https://luxembourg.public.lu/content/luxembourg/en/societe-et-culture/fetes-et-traditions/procession-dansante.html']
  ],[['圣灵降临节后的星期二，埃希特纳赫举行跳步游行。',[2]],['参加者五六人一排，上穿白衣，下着深色裤子或裙子，手持白手帕向前跳行。',[3]]]),
  item('vlcnov','捷克','203','弗尔奇诺夫国王骑行','cs','Jízda králů ve Vlčnově',fixed(5,29,2,'弗尔奇诺夫主办方公布的 2027 年节庆周末'),22,[
    ['捷克文化部 · 2009 至 2014 年国家名录，斯洛瓦茨科国王骑行项','https://www.mk.gov.cz/novinky-a-media-cs-4/145cs-seznam-nematerialnich-statku-tradicni-lidove-kultury-cr-obohatily-dve-nove-polozky'],
    ['弗尔奇诺夫主办方 · 2027 年两日节期','https://www.jizdakralu.cz/'],
    ['主办方服饰专文 · 青年骑手与女伴的礼服两段','https://www.jizdakralu.cz/aktuality/kroje-legrutu-a-druzic~a92']
  ],[['捷克国家名录收录的是斯洛瓦茨科地区的国王骑行。',[1]],['这里列出弗尔奇诺夫的节期。',[2]],['当地青年骑手戴以红毛线装饰的黑圆帽，女伴的礼服配有多件组合的花冠。',[3]]],'00564'),
  item('sinjska-alka','克罗地亚','191','锡尼阿尔卡骑士比武','hr','Sinjska alka',sunday(8,1),22,[
    ['UNESCO 决议 5.COM 6.47 · R.5，克罗地亚文化财登记册','https://ich.unesco.org/en/decisions/5.COM/6.47'],
    ['锡尼阿尔卡骑士协会 · 每年八月首个星期日段','https://alka.hr/en/'],
    ['克罗地亚文化与媒体部 · 比武规则与装备制作段','https://min-kulture.gov.hr/djelatnosti/nematerijalna-kulturna-bastina/nematerijalna-kulturna-dobra-upisana-na-unesco-ov-reprezentativni-popis-nematerijalne-kulturne-bastine-covjecanstva/sinjska-alka-viteski-turnir-u-sinju/6288']
  ],[['骑手沿街疾驰，举长矛瞄准悬挂在绳上的铁环。',[3]],['当地居民也参与服装、武器和配套装备的制作与修复。',[3]]],'00357'),
  item('cuadrillas','哥伦比亚','170','圣马丁骑队竞技','es-CO','Cuadrillas de San Martín',{...sunday(11,2),label:'按保护计划所列十一月第二个星期日，记竞技日'},22,[
    ['哥伦比亚文化部 · 国家代表性名录，Cuadrillas de San Martín 项','https://mng.mincultura.gov.co/areas/patrimonio/patrimonio-cultural-en-Colombia/Paginas/Lista-Representativa-del-Patrimonio-Cultural-Inmaterial.aspx'],
    ['哥伦比亚文化部 · 专项保护计划，第 14 页，赛前准备段','https://www.mincultura.gov.co/direcciones/patrimonio-y-memoria/Documents/07-cuadrillas-de-san-martin-PES.pdf#page=14']
  ],[['赛前几天，骑手为马钉蹄铁、洗刷和整理鬃毛，还要检查马具。',[2]],['他们备好演出服，根据扮演的角色剃须或蓄须。',[2]]]),
  item('nino-viajero','厄瓜多尔','218','昆卡旅行圣婴巡游','es-EC','Pase del Niño Viajero',fixed(12,24),39,[
    ['厄瓜多尔国家文化遗产研究所 · 国家代表性名录第 2 辑，旅行圣婴项','https://www.patrimoniocultural.gob.ec/patrimonios-inmateriales-del-ecuador-3/'],
    ['厄瓜多尔国家文化遗产研究所 · 昆卡节期及手艺人筹备段','https://www.patrimoniocultural.gob.ec/pase-del-nino-viajero/']
  ],[['昆卡在十二月二十四日举行巡游，中心是旅行圣婴像。',[2]],['早在几个月前，手艺人就开始缝制巡游服装。',[2]]]),
  item('paixtles','墨西哥','484','哈利斯科帕伊斯特莱舞彩排','es-MX','Danza de los Paixtles',fixed(12,25,1,'国家清单记载的十二月二十五日彩排'),35,[
    ['墨西哥文化部 · 非遗清单 AM3-JAL-1-5，项目说明与 ensayo real 段','https://sic.cultura.gob.mx/ficha.php?disciplina=&table=frpintangible&table_id=24']
  ],[['舞队分组采集当地称为 paixtle 的材料，裁制舞衣，装束还包括面具和小铃。',[1]],['清单明确记载十二月二十五日举行彩排，正式舞蹈只记到十二月。',[1]]]),
  item('wren-day','爱尔兰','372','鹪鹩日草衣巡游','ga','Lá an Dreoilín',fixed(12,26),17,[
    ['爱尔兰国家非遗清单 · 圣斯德望日与草编头饰段','https://nationalinventoryich.ccs.gov.ie/la-an-dreoilin-wrens-day/']
  ],[['十二月二十六日，巡游者穿草衣，戴钟形草编头饰，沿街击鼓、奏乐和歌唱。',[1]]])
];

// These events already have calendar records. Add the register citation, never a second occurrence.
export const registerEvidence={
  'podence':['葡萄牙共和国公报 · 第 13/2017 号公告第 1 条，列入国家清单','https://diariodarepublica.pt/dr/detalhe/anuncio/13-2017-106462402'],
  'surova':['UNESCO 决议 10.COM 10.B.10 · R.5，保加利亚国家清单','https://ich.unesco.org/en/decisions/10.COM/10.B.10'],
  'pahela-baishakh':['UNESCO 决议 11.COM 10.B.3 · R.5，孟加拉国文化部委托调查及清单地位','https://ich.unesco.org/en/decisions/11.COM/10.B.3'],
  'songkran':['UNESCO 决议 18.COM 8.b.10 · R.5，泰国国家清单','https://ich.unesco.org/en/Decisions/18.COM/8.b.10'],
  'watt-town':['UNESCO 决议 19.COM 7.B.43 · R.5，牙买加记忆库目录','https://ich.unesco.org/en/decisions/19.COM/7.B.43'],
  'gorjani':['UNESCO 决议 4.COM 13.34 · R.5，克罗地亚文化财登记册','https://ich.unesco.org/en/decisions/4.COM/13.34'],
  'hvar':['UNESCO 决议 4.COM 13.33 · R.5，克罗地亚文化财登记册','https://ich.unesco.org/en/decisions/4.COM/13.33']
};
