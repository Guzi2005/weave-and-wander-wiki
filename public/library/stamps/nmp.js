export const nmpStamps=[
 ['20112300249','MQM4M6MXM2','1935-07-09','巴布亚','598','乔治五世登基银禧','5d','PAPUA','绿色面具人像票上加印银禧纪年。馆方记录发行量四万枚。'],
 ['20112300384','M8M2MRM7M2','1973','巴布亚新几内亚','598','梅尼亚米亚弓箭手','28c','Papua New Guinea','画面中两人持弓。票面印有 Menyamya Bowmen 与 Morobe，左、上两边留有边纸。'],
 ['20121700314','MCM6MRMCM2','1973-10','英属所罗门群岛','090','乐器 · 竹笛','15c','British Solomon Islands','竹笛斜贯鲑红色票面，右上方有坐姿人物。右侧保留原边纸。'],
 ['20132000018','MKM4MRMCM2','1953-09','法属波利尼西亚','258','高更逝世五十周年','14 F','Établissements français de l’Océanie','高更画中的两位女子以橘红、褐和青绿色套印，四边有齿孔。'],
 ['20132000019','MPM4MRMCM2','1958-11','法属波利尼西亚','258','弹吉他的女子','0 F 10','Polynésie française','浅褐与橄榄绿色的画面中，一名身着当地服饰的大溪地女子怀抱吉他。'],
 ['20132000095','M7M6MSMCM2','1970','法属波利尼西亚','258','波利尼西亚的艺术家 · Yves de Saint Front','20 F','Polynésie française','画面取自 Yves de Saint Front 描绘当地女子的作品。右侧相连的边纸约 4.1 × 0.9 cm。'],
 ['20132000146','MQMYMSMCM2','1974-02-27','法属波利尼西亚','258','阿蒂马奥诺高尔夫球场','16 F','Polynésie française','女子在草地上挥杆，背景可见远山。彩色票面四边有齿孔。']
,['20112300231','MKM6M6MXM2','1974-08-07','巴布亚新几内亚','598','猪只交换','6c','Papua New Guinea','西部高地交易场景，右侧保留宽边纸。'],
 ['20112300244','M8M4M6MXM2','1952-10-30','巴布亚新几内亚','598','布卡头饰','1d','Papua and New Guinea','深棕色双人像，右下有销戳。'],
 ['20112300246','MXM4M6MXM2','1952-10-30','巴布亚新几内亚','598','当地警员','3d','Papua and New Guinea','深绿色人物肖像，右侧有销戳。'],
 ['20112300394','MLMRMRM7M2','1974-01-23','巴布亚新几内亚','598','假发制作者','3c','Papua New Guinea','南部高地两位制作者，四边齿孔。'],
 ['20112300402','MKMRMRM7M2','1974-01-23','巴布亚新几内亚','598','假发制作者 · 带边纸','3c','Papua New Guinea','与 20112300394 同图，保留上、右边纸。'],
 ['20112300403','M8MSMRM7M2','1974-01-23','巴布亚新几内亚','598','蒂法尔明猎人','10c','Papua New Guinea','西塞皮克猎人与弓箭，右侧留有边纸。'],
 ['20132000022','MNMDMRMCM2','1958-11','法属波利尼西亚','258','戴花冠的大溪地男子','7 F','Polynésie française','植物编成冠饰，人物像用棕、橙与橄榄绿套印。'],
 ['20132000065','M7MRMRMCM2','1967','法属波利尼西亚','258','马克萨斯群岛 · 贝雕','10 F','Polynésie française','红框内以蓝色印出贝雕纹饰。'],
 ['20132000231','M8MEMZMCM2','','斐济','242','斐济军乐队','3d','Fiji','军乐队员身着统一制服，右上为伊丽莎白二世侧影。']
].map(([accession,gid,date,country,code,title,value,issuer,description])=>({
 accession,gid,date,title,value,description,id:'nmp-'+accession,postalKey:({'598':'PG','090':'SB','258':'PF','242':'FJ'})[code]+'-TEMP-NMP-'+accession,
 group:{single:true,country,issuer,region:'world-'+code,prefix:'NMP'},
 cover:'/assets/research/nmp-oceania/'+accession+'.svg',subject:'票面与边纸',
 source:'https://collections.culture.tw/nmp_collectionsweb/Collection?GID='+gid,
 sourceTitle:'館藏郵票 '+accession,credit:'國立臺灣史前文化博物館 · CC BY-NC'
}));
