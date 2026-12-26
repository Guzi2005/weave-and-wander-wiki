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
    ['7854312.D_18C30_58-1962__Detail_01.jpg',800,1200,'局部 · 中央题字'],
    ['7854313.D_18C30_58-1962__Detail_02.jpg',800,1200,'局部 · 彩色织补']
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
    ['7854326.D_18C37_96-1976__Detail_01.jpg',800,1200,'局部 · 中央题字'],
    ['7854327.D_18C37_96-1976__Detail_02.jpg',914,1200,'局部 · 斜纹织补']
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
    id:540069,accession:'D (18 C 30) 58/1962',title:'花瓶与飞鸟织补样布',original:'MZ ANNO 1728',
    date:'1728 年',usePlace:'柏林（存疑）',material:'细亚麻布',size:'23 × 24.5',
    description:'中央的鸟与花瓶之间用十字绣绣出「MZ ANNO 1728」。四周有十三处彩色补样，其中十处填补了预先剪开的洞，另外三处较小，直接绣在布面上。'
  },
  {
    id:540068,accession:'D (18 C 29) 23/1962',title:'星形镶边织补样布',original:'ADER 1802',
    date:'1802 年',place:'德国',material:'亚麻布、丝线、丝带',size:'39 × 30',
    description:'九块长方形补样用彩色丝线织成。布上还有两小方白色针制蕾丝、三行白绣和红色十字绣题字。馆方引述织补研究者 Anja Leshoff 的观察，补样边缘少见地用了星形，常见的做法是绣十字。'
  },
  {
    id:540076,accession:'D (18 C 37) 96/1976',title:'彩色斜纹织补样布',original:'ANNO 1807 IF MD',
    date:'1807 年',material:'漂白细亚麻布',size:'23 × 21',
    description:'六块白色补样分别练习平纹和斜纹。另有八块彩色补样，其中可以看到菱形的鹅眼纹。中央方格四周也有织补，格内绣着「ANNO 1807 IF MD」。'
  },
  {
    id:540071,accession:'D (18 C 32) 524/1967',title:'裂口与网纱织补样布',original:'SE 1833',
    date:'1833 年',usePlace:'美因河畔法兰克福',material:'亚麻布',size:'37.5 × 37',
    description:'这块样布练习了五处裂口缝补、三处针织物织补和三处纱罗织补。其余十处补样模仿机织物的组织，九处用彩线，一处用白线。下缘绣有「SE 1833」。'
  },
  {
    id:540112,accession:'D (18 C 74) 886/1987',title:'红白围边织补样布',original:'Marie Wilde. 1859',
    date:'1859 年',material:'亚麻布',size:'38 × 37.5',
    description:'十六块红白补样沿抽纱边排成一圈，中央用红线绣着「Marie Wilde. 1859」。馆方引述 Anja Leshoff 的观察，有几块补样的经线拉得过紧，两侧向内收窄，呈沙漏形。'
  },
  {
    id:540043,accession:'A (18 C 4)',title:'留有针线的九格织补样布',
    date:'约 1888 年',usePlace:'Josephinenhof，Eylau 附近',material:'棉质网眼布、纸板',size:'26 × 23',
    description:'红线把布面分成九格，其中八格有红蓝织补。右侧中间一格还留着针和线，翻到背面能看到垫在下方的蓝纸板。馆方说明，教学时用两种颜色的线，便于检查经纬交织的次序。'
  },
  {
    id:540051,accession:'A (18 C 12)',title:'小学织补练习布',
    date:'约 1900 年',usePlace:'布雷斯劳（今波兰弗罗茨瓦夫）',material:'网眼布',size:'13 × 22',
    description:'粗网眼布上有红色、红白相间和白色三处补样。据收藏者 Friedrich Großmann 的记录，Helene Schmidt 在布雷斯劳的一所小学完成了这块样布。'
  },
  {
    id:576303,accession:'I (18 C) 18/1979',title:'十二格织补样布',original:'Else Aurich',
    date:'约 1900 年',maker:'Else Aurich',material:'亚麻布',size:'24 × 30',
    description:'样布分成十二格。九格用不同颜色的线练习机织物织补，另三格分别练习修补裂口、网纱和针织物。背面缝着一张纸签，手写有 Else Aurich 的名字和编号。'
  },
  {
    id:540067,accession:'D (18 C 28) 429/1959',title:'红边未完成织补样布',
    material:'薄亚麻布',size:'56 × 61',
    description:'半幅布留白，另一半有六处白色补样和四处彩色补样，其中红白相间的一处只织到一半。馆方指出，白线和底布的老化程度不同，才让原本难辨的白色补样显出轮廓。'
  },
  {
    id:540065,accession:'D (18 C 26) 5/1956',title:'绿带镶边织补样布',
    date:'1776 年',usePlace:'柏林',material:'亚麻布',size:'30 × 36.5',
    description:'绿色带子包住布边，两个角上饰有红绿花结。中央红框内有七种镂空纹样，四周环绕十八处织补，布上还绣有冠饰、字母组合和「ANNO 1776」。'
  },
  ...[
    [1907252,'d',1890,10,'A. Hearn 10.','亚麻布、毛织物、绣线','24 × 25'],
    [1907259,'g',1891,11,'A. Hearn. 11.','亚麻布、绣线、织补线','29 × 25'],
    [1907261,'h',1892,12,'A. Hearn / Aged 12','亚麻布、绣线、织补线','26 × 33'],
    [1907258,'f',1893,13,'A. Hearn / Aged 13','亚麻布、绣线、缝纫线','30 × 28']
  ].map(([id,suffix,year,age,original,material,size])=>({
    id,accession:'II A 8230 '+suffix,title:'A. Hearn 的 '+age+' 岁样布',original,
    type:'缝纫与织补样布',native:'Näh- und Stopfmustertuch (Sampler)',maker:'Anni Hearn',
    date:year+' 年',place:'英格兰',material,size,
    description:'这块样布上有缝纫、打补丁和织补练习。馆方记录的署名为「A Hearn '+age+'」。'
  }))
];

function record(row){
  const {id,title,accession,original}=row;
  const views=photos[id]||[];
  return {
    id:'WW-MEK-'+id,title,record_type:'object',category:'布艺',collection_id:'mek-samplers',
    revision:1,status:'已整理',date_text:row.date,place:row.place,
    museumObject:{
      topic:'samplers',objectId:String(id),accession,original,type:row.type||'织补样布',
      nativeType:row.native||'Stopfmustertuch',material:row.material,dimensions:row.size+' cm',
      usePlace:row.usePlace,maker:row.maker,heading:'针法与布面',
      ...(views.length?{photographer:credit}:{})
    },
    observations:[row.description],
    source:{
      site_id:'mek-berlin',site:museum,author:museum,language:'de',title:original||accession,
      url:'https://search.smb.museum/object/obj-'+id,accessed:'2026-12-26',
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
