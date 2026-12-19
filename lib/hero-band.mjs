const posts=[
  ['1.jpg','三条英雄带平铺','彝族英雄带的秘密','小伞（彝文网课）','https://www.xiaohongshu.com/explore/68cc2b2f00000000120165bf',918,1227],
  ['2.webp','两人右肩斜挎黑带','上城士24小时｜彝族文化','上城士OFFICIAL','https://www.xiaohongshu.com/explore/678084a7000000001a010a87',1916,2560],
  ['3.webp','北京天安门广场左肩红边带与红穗','天安门广场56个民族~彝族(四川凉山)','朱昱铭','https://www.xiaohongshu.com/explore/68745b150000000010010c55',1920,2560]
];

export function addHeroBandRecords(db){
  const ids=new Set(db.records.map(r=>r.id));
  function add(record){
    if(!ids.has(record.id))db.records.push({record_type:'object',status:'已整理',revision:1,...record});
  }
  const branch={branchHref:'#/ethnic/ethnic-07-liangshan',branchLabel:'凉山彝族'};
  posts.forEach(([file,detail,postTitle,publisher,url,width,height],i)=>{
    const title=postTitle+' · '+detail;
    add({id:'WW-HERO-00'+(i+1),title,category:'图像',collection_id:'hero-band',culture:{text:'凉山彝族'},ethnicities:['ethnic-07'],
      observations:[
        detail+'。',
        '原帖链接据图片元数据，未独立核验。摄影者、拍摄日期及圆片材质待考。'
      ],
      source:{...branch,title:postTitle,publisher,author:'发布者 · '+publisher,site:'小红书',url,accessed:'2026-12-19',license:'版权归原权利人，未提供再利用许可'},
      media:[{role:'source',title,label:title,width,height,path:'/assets/research/hero-band/'+file}]});
  });
}
