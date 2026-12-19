const photos=[
  ['侧前方的放射褶','帽口密褶向外展开，边缘圆润。',1613],
  ['正面的弧形接缝','两道弧形接缝在额前相交，接缝下方的褶皱向帽口聚拢。',1620],
  ['侧面轮廓','黑白照片中可见上宽下窄的帽身与向后倾斜的顶圈。',1080],
  ['红色系绳','红绳从外沿经耳侧垂至颌下。',2182],
  ['帽口与宽褶','宽窄不同的褶皱汇于帽口，局部被伞柄遮挡。',1440]
];

export function addAduRecords(db){
  const ids=new Set(db.records.map(r=>r.id));
  function add(record){
    if(!ids.has(record.id))db.records.push({record_type:'object',status:'已整理',revision:1,...record});
  }
  const branch={branchHref:'#/ethnic/ethnic-07-liangshan',branchLabel:'凉山彝族'};
  add({id:'WW-BIB-LSYZFS-2008',title:'凉山彝族服饰文化与工艺',collection_id:'bibliography',category:'其他',
    source:{...branch,accessed:'2026-12-19',title:'凉山彝族服饰文化与工艺 · 馆藏书目',author:'苏小燕',year:'2008',url:'https://opac.sta.edu.cn/book/105072?flag=printer&view=simple',site:'上海戏剧学院图书馆'},
    notes:'出版社：中国纺织出版社\n出版年：2008\nISBN：9787506451017\n语言：中文\n目录：第三章 · 布拖、普格圆盘八方帽（图 3-96 至 3-104）',media:[]});
  add({id:'WW-REF-LS-FUSHI',title:'风俗习惯和语言文字 · 生活习俗 · 服饰',collection_id:'local-gazetteer',category:'其他',
    observations:['PDF 第 76 页，第八节“一、生活习俗”下的“（一）服饰”。按以诺、圣乍、所地三个方言区介绍服饰，在所地条下记载竹架圆顶大盘帽。'],
    source:{...branch,accessed:'2026-12-19',site:'四川省情网',title:'第八节 · PDF 第 76 页',url:'https://www.scsqw.cn/upload/main/contentmanage/article/file/201701162210080130.pdf#page=76'},media:[]});
  photos.forEach(([detail,note,height],i)=>{
    const title='圆盘八方帽 · '+detail;
    add({id:'WW-ADU-00'+(i+1),title,category:'图像',collection_id:'adu',culture:{text:'凉山彝族'},ethnicities:['ethnic-07'],
      observations:[note,'摄影者、拍摄时间、地点和首发出处待考。'],
      source:{...branch,title:'用户提供的参考照片 '+(i+1),site:'用户供图',accessed:'2026-12-19',license:'版权归原权利人，未提供再利用许可'},
      media:[{role:'source',title,label:title,width:1080,height,path:'/assets/research/adu/adu-'+(i+1)+'.png'}]});
  });
}
