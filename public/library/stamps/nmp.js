export const nmpStamps=[
 ['20112300249','MQM4M6MXM2','1935-07-09','巴布亚','598','乔治五世登基银禧','5d','PAPUA','绿色面具人像票上加印银禧纪年。馆方记录发行量四万枚。'],
 ['20112300384','M8M2MRM7M2','1973','巴布亚新几内亚','598','梅尼亚米亚弓箭手','28c','Papua New Guinea','画面中两人持弓。票面印有 Menyamya Bowmen 与 Morobe，左、上两边留有边纸。'],
 ['20121700314','MCM6MRMCM2','1973-10','英属所罗门群岛','090','乐器 · 竹笛','15c','British Solomon Islands','竹笛斜贯鲑红色票面，右上方有坐姿人物。右侧保留原边纸。'],
 ['20132000018','MKM4MRMCM2','1953-09','法属波利尼西亚','258','高更逝世五十周年','14 F','Établissements français de l’Océanie','高更画中的两位女子以橘红、褐和青绿色套印，四边有齿孔。'],
 ['20132000019','MPM4MRMCM2','1958-11','法属波利尼西亚','258','弹吉他的女子','0 F 10','Polynésie française','浅褐与橄榄绿色的画面中，一名身着当地服饰的大溪地女子怀抱吉他。'],
 ['20132000095','M7M6MSMCM2','1970','法属波利尼西亚','258','波利尼西亚的艺术家 · Yves de Saint Front','20 F','Polynésie française','画面取自 Yves de Saint Front 描绘当地女子的作品。右侧相连的边纸约 4.1 × 0.9 cm。'],
 ['20132000146','MQMYMSMCM2','1974-02-27','法属波利尼西亚','258','阿蒂马奥诺高尔夫球场','16 F','Polynésie française','女子在草地上挥杆，背景可见远山。彩色票面四边有齿孔。']
].map(([accession,gid,date,country,code,title,value,issuer,description])=>({
 accession,gid,date,title,value,description,id:'nmp-'+accession,postalKey:({'598':'PG','090':'SB','258':'PF'})[code]+'-TEMP-NMP-'+accession,
 group:{single:true,country,issuer,region:'world-'+code,prefix:'NMP'},
 cover:'/assets/research/nmp-oceania/'+accession+'.svg',subject:'票面与边纸',
 source:'https://collections.culture.tw/nmp_collectionsweb/Collection?GID='+gid,
 sourceTitle:'館藏郵票 '+accession,credit:'國立臺灣史前文化博物館 · CC BY-NC'
}));
