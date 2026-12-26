// Berlin MEK. Each catalogue number identifies one object, including its accessories.
const museum='Museum Europäischer Kulturen';
const paper={
  type:'换装纸偶',nativeType:'Anziehpuppe',place:'德国柏林',department:'玩具',
  date:'20 世纪二三十年代',material:'四色胶印、线绳、纸、纸板'
};
const costume={
  type:'萨米服饰人偶',place:'北欧萨米地区（Sápmi）',acquisitionPlace:'瑞典卡雷苏安多（Karesuando）一带',
  date:'20 世纪 70 年代',dimensions:'站高 68 cm，坐高 × 宽 53 × 32 cm'
};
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
    ...costume,id:516627,accession:'II C 2676',title:'萨米冬装人偶',nativeType:'Puppe in Wintertracht / Costume doll',
    description:'人偶穿浅色毛皮外衣，领口、袖口和靴口都饰有红黄相间的锯齿纹。黑色腰带上，两排银白色圆钉组成波浪纹。馆方将这件人偶列为旅游纪念品。',
    material:'毛皮、皮革、毛织物、黄铜铆钉、乙烯基塑料',photo:['314/003/3314628.II C 2676.JPG',584,1200]
  },
  {
    ...costume,id:516628,accession:'II C 2677',title:'萨米夏装人偶',nativeType:'Puppe in Sommertracht / Costume doll',
    description:'蓝帽顶端缀着一大束红穗。蓝色上衣在腰带下方打褶，下摆的红黄饰带沿着褶裥展开，与袖口的饰带相呼应。馆方将这件人偶列为旅游纪念品。',
    material:'毛织物、毛皮、皮革、毡、黄铜铆钉、乙烯基塑料',photo:['314/003/3314629.II C 2677.JPG',530,1200]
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
      acquisitionPlace,heading:'馆藏说明',photographer:'Staatliche Museen zu Berlin, '+museum
    },
    observations:[row.description],
    source:{
      site_id:'mek-berlin',site:museum,author:museum,language:'de',title:original||accession,
      url:'https://search.smb.museum/object/obj-'+id,accessed:'2026-12-26'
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
}
