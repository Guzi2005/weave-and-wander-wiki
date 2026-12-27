// MEK Collections Online · Stopfmustertuch. The numeric key is the museum's
// object ID. Each entry retains its own accession and the original image URLs.
const museum='Museum Europäischer Kulturen';
const credit='Staatliche Museen zu Berlin, Museum Europäischer Kulturen / Christian Krug';
const photos={
  540043:[
    ['7854253.A_18C4__r.jpg',1200,1076,'正面'],
    ['7854254.A_18C4__v.jpg',1200,1076,'背面'],
    ['7854255.A_18C4__r_Detail.jpg',800,1200,'正面局部'],
    ['7854256.A_18C4__v_Detail.jpg',800,1200,'背面局部']
  ],
  540051:[
    ['7854296.A_18C12__r.jpg',800,1200,'正面'],
    ['7854297.A_18C12__v.jpg',800,1200,'背面']
  ],
  540067:[
    ['7854258.D_18C28_429-1959__r.jpg',1120,1200,'正面'],
    ['7854261.D_18C28_429-1959__v.jpg',1120,1200,'背面'],
    ['7854262.D_18C28_429-1959__r_Detail.jpg',800,1200,'正面局部'],
    ['7854284.D_18C28_429-1959__v_Detail.jpg',800,1200,'背面局部']
  ],
  540068:[
    ['7854298.D_18C29_23-1962__r.jpg',985,1200,'正面'],
    ['7854299.D_18C29_23-1962__v.jpg',985,1200,'背面'],
    ['7854300.D_18C29_23-1962__r_Detail_01.jpg',800,1200,'正面局部一'],
    ['7854301.D_18C29_23-1962__r_Detail_02.jpg',800,1200,'正面局部二'],
    ['7854302.D_18C29_23-1962__v_Detail_01.jpg',800,1200,'背面局部一'],
    ['7854304.D_18C29_23-1962__v_Detail_02.jpg',800,1200,'背面局部二']
  ],
  540069:[
    ['7854305.D_18C30_58-1962__r.jpg',1200,1126,'正面'],
    ['7854310.D_18C30_58-1962__v.jpg',1200,1126,'背面'],
    ['7854312.D_18C30_58-1962__Detail_01.jpg',800,1200,'局部 1'],
    ['7854313.D_18C30_58-1962__Detail_02.jpg',800,1200,'局部 2']
  ],
  540071:[
    ['7854315.D_18C32_524-1967__r.jpg',1153,1200,'正面'],
    ['7854316.D_18C32_524-1967__v.jpg',1153,1200,'背面'],
    ['7854320.D_18C32_524-1967__r_Detail.jpg',1200,800,'正面局部'],
    ['7854322.D_18C32_524-1967__v_Detail.jpg',1200,800,'背面局部']
  ],
  540076:[
    ['7854323.D_18C37_96-1976__r.jpg',1101,1200,'正面'],
    ['7854325.D_18C37_96-1976__v.jpg',1101,1200,'背面'],
    ['7854326.D_18C37_96-1976__Detail_01.jpg',800,1200,'局部 1'],
    ['7854327.D_18C37_96-1976__Detail_02.jpg',914,1200,'局部 2']
  ],
  540112:[
    ['7854328.D_18C74_886-1987__r.jpg',1150,1200,'正面'],
    ['7854329.D_18C74_886-1987__v.jpg',1150,1200,'背面'],
    ['7854330.D_18C74_886-1987__r_Detail.jpg',1200,800,'正面局部'],
    ['7854331.D_18C74_886-1987__v_Detail.jpg',1200,800,'背面局部']
  ],
  576303:[
    ['7854334.I_18C_18-1979__r.jpg',952,1200,'正面'],
    ['7854335.I_18C_18-1979__v.jpg',952,1200,'背面']
  ]
};

const objects=[
  {
    id:540069,accession:'D (18 C 30) 58/1962',original:'MZ ANNO 1728',
    date:'1728 年',usePlace:'柏林（存疑）',material:'细亚麻布',size:'23 × 24.5',
    description:'馆录列出十三处织补，其中十处用于补洞，三处直接绣在布上。馆方对使用地柏林存疑。'
  },
  {
    id:540068,accession:'D (18 C 29) 23/1962',original:'ADER 1802',
    date:'1802 年',place:'德国',material:'亚麻布、丝线、丝带',size:'39 × 30',
    description:'馆录列出九处彩丝织补、两块针制蕾丝和三行白绣。'
  },
  {
    id:540076,accession:'D (18 C 37) 96/1976',original:'ANNO 1807 IF MD',
    date:'1807 年',material:'漂白细亚麻布',size:'23 × 21',
    description:'馆录列出六处白线织补和八处彩线织补，涉及平纹和斜纹组织。'
  },
  {
    id:540071,accession:'D (18 C 32) 524/1967',original:'SE 1833',
    date:'1833 年',usePlace:'美因河畔法兰克福',material:'亚麻布',size:'37.5 × 37',
    description:'馆录列有裂口缝补、针织物织补、纱罗织补和机织物织补。'
  },
  {
    id:540112,accession:'D (18 C 74) 886/1987',original:'Marie Wilde. 1859',
    date:'1859 年',material:'亚麻布',size:'38 × 37.5',
    description:'馆录记载了十六种用红白线完成的织样。'
  },
  {
    id:540043,accession:'A (18 C 4)',
    date:'约 1888 年',usePlace:'东普鲁士 Eylau、Josephinenhof',material:'棉质网眼布、纸板',size:'26 × 23',
    description:'据馆方援引的收藏者记录，制作者可能是 Hedwig Schlieper。'
  },
  {
    id:540051,accession:'A (18 C 12)',
    date:'约 1900 年',usePlace:'布雷斯劳（今波兰弗罗茨瓦夫）',material:'网眼布',size:'13 × 22',
    description:'据馆方援引的收藏者记录，Helene Schmidt 约在 1900 年于布雷斯劳的一所小学完成这件样布。'
  },
  {
    id:576303,accession:'I (18 C) 18/1979',original:'Else Aurich',
    date:'约 1900 年',maker:'Else Aurich',material:'亚麻布',size:'24 × 30',
    description:'馆录记载了机织物、针织物、网纱和裂口的修补练习。'
  },
  {
    id:540067,accession:'D (18 C 28) 429/1959',
    material:'薄亚麻布',size:'56 × 61',
    description:'馆录记载了六处白线织补和四处多色织补，其中一处未完成。'
  },
  {
    id:540065,accession:'D (18 C 26) 5/1956',
    date:'1776 年',usePlace:'柏林',material:'亚麻布',size:'30 × 36.5',
    description:'馆方记录了七种镂空纹样和十八处织补。'
  },
  ...[
    [1907252,'d',1890,10,'A. Hearn 10.','亚麻布、毛织物、绣线','24 × 25'],
    [1907259,'g',1891,11,'A. Hearn. 11.','亚麻布、绣线、织补线','29 × 25'],
    [1907261,'h',1892,12,'A. Hearn / Aged 12','亚麻布、绣线、织补线','26 × 33'],
    [1907258,'f',1893,13,'A. Hearn / Aged 13','亚麻布、绣线、缝纫线','30 × 28']
  ].map(([id,suffix,year,age,original,material,size])=>({
    id,accession:'II A 8230 '+suffix,original,
    type:'缝纫与织补样布',native:'Näh- und Stopfmustertuch (Sampler)',maker:'Anni Hearn',
    date:year+' 年',place:'英格兰',material,size,
    description:'柏林馆将这件作品归为缝纫与织补样布，记录了 Anni Hearn 在 '+age+' 岁时的练习。'
  }))
];

function record(row){
  const {id,accession}=row;
  // When there is no separate work title, the SMB catalogue indexes by Ident.-Nummer.
  const title=row.original||accession;
  const views=photos[id]||[];
  return {
    id:'WW-MEK-'+id,title,record_type:'object',category:'布艺',collection_id:'mek-samplers',
    revision:1,status:'已整理',date_text:row.date,place:row.place,
    museumObject:{
      topic:'textile-samples',objectId:String(id),accession,original:title,comparison:'darning',type:row.type||'织补样布',
      nativeType:row.native||'Stopfmustertuch',material:row.material,dimensions:row.size+' cm',
      usePlace:row.usePlace,maker:row.maker,heading:'馆藏著录',
      ...(views.length?{photographer:credit}:{})
    },
    observations:[row.description],
    source:{
      site_id:'mek-berlin',site:museum,author:museum,language:'de',title,
      url:'https://search.smb.museum/object/obj-'+id,accessed:'2026-12-27',
      ...(views.length?{license:'CC BY-SA 4.0'}:{})
    },
    media:views.map(([file,width,height,label])=>({
      role:'source',title:title+' · '+label,label,width,height,
      path:'/assets/research/mek-berlin/samplers/'+file.split('.')[0]+'.jpg',
      originalUrl:'https://search.smb.museum/media/images/originals/854/007/'+file
    }))
  };
}

export function addSamplerRecords(db){
  const ids=new Set(db.records.map(r=>r.id));
  for(const row of objects)if(!ids.has('WW-MEK-'+row.id))db.records.push(record(row));
}
