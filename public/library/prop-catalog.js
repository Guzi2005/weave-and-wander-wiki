import {geography} from './geography.js';

export const propsHref='#/model-assets';
export const propFilter=tag=>propsHref+'?tag='+encodeURIComponent(tag);
const folder='/assets/guide/props/';

export const props=[{
  id:'WW-LIMIS-LNM-EM-4969',accession:'LNM EM 4969',title:'立式脚踏纺车',craft:'wheel',
  original:'Verpimo ratelis',lang:'lt',english:'Upright spinning wheel',date:'20 世纪上半叶',
  tagPaths:[['家具','工坊器具','纺车'],['纺纱'],['木材'],['车木'],['立陶宛','维尔纽斯县','维尔纽斯']],
  keywords:['LNM GRD 902','957198741','立陶宛国家博物馆','飞轮','纺锭','踏板','线轴'],
  museum:'national-museum-of-lithuania',site:'limis',country:'world-440',placeRole:'使用地',
  area:'WW-LT-COUNTY-VL',exhibition:'limis-spinning',
  componentEntries:[
    ['#/assets?type=images&topic=tools&category=textile-tools&item=960910684','车腿与轮毂'],
    ['#/assets?type=images&topic=tools&category=textile-tools&item=960941749','轮辐']
  ],
  imageEntry:'#/assets?type=images&topic=tools&category=textile-tools&item=957198741',
  model:folder+'lnm-em-4969.glb',cover:folder+'lnm-em-4969.webp',turned:true,initial:0,
  views:[
    {label:'纺翼侧',photo:'/assets/research/limis/image-957198766.jpg',azimuth:-46,elevation:17,distance:4.65,fov:14.8,focusHeight:.56},
    {label:'曲柄侧',photo:'/assets/research/limis/image-957198777.jpg',azimuth:-121,elevation:8,distance:4.6,fov:14.8,focusHeight:.56}
  ]
},{
  id:'WW-LAOGUANSHAN-L186',accession:'L.186',title:'滑框式提花织机',craft:'loom',
  original:'老官山汉墓织机模型',lang:'zh',english:'Sliding-frame pattern loom',date:'西汉',
  tagPaths:[['家具','工坊器具','织机'],['提花'],['西汉'],['中国','四川','成都','老官山']],
  keywords:['汉代','一勾多综','花综','地综','经锦','滑框','老官山汉代提花织机'],
  country:'world-156',placeRole:'出土地',initial:0,model:folder+'laoguanshan-l186.glb',cover:folder+'laoguanshan-l186.webp',
  views:[{label:'全貌',azimuth:-31,elevation:17,distance:2.84},{label:'织工侧',azimuth:55,elevation:22,distance:2.81}]
},{
  id:'WW-INDIGO-VAT',title:'蓝染缸',craft:'vat',original:'堤焼藍甕',lang:'ja',english:'Indigo dye vat',
  tagPaths:[['家具','工坊器具','染缸'],['蓝染'],['堤烧'],['日本','仙台']],
  country:'world-392',placeRole:'资料地点',keywords:['三浦染屋','蓝靛','染坊','浸染'],initial:0,
  model:folder+'indigo-vat.glb',cover:folder+'indigo-vat.webp',
  views:[{label:'全貌',azimuth:-144,elevation:21,distance:3.78,focusHeight:.87},{label:'俯视',azimuth:-106,elevation:61,distance:3.58,focusHeight:.8}]
},{
  id:'WW-INDIGO-YARD',title:'四联地下蓝染坊',craft:'yard',original:'藍染め甕場',lang:'ja',english:'Indigo vat workshop',
  tagPaths:[['家具','工坊器具','染缸'],['蓝染'],['常滑烧'],['日本','栃木县','益子町']],
  country:'world-392',placeRole:'所在地',keywords:['日下田','染坊','火床','地下染坊'],initial:0,
  model:folder+'indigo-yard.glb',cover:folder+'indigo-yard.webp',
  views:[{label:'全貌',azimuth:26,elevation:29,distance:3.24,focusHeight:1.16},{label:'俯视',azimuth:0,elevation:84,distance:2.68,focusHeight:.9}]
},{
  id:'WW-GAME-REST-BENCH',game:true,title:'三人长椅',original:'Rest Bench',lang:'en',
  tagPaths:[['家具','座椅','长椅'],['游戏原生模型','店铺设施']],
  keywords:['休息长椅','小睡','坐休','rest_bench','Weave & Wander'],
  model:folder+'rest-bench.glb',cover:folder+'rest-bench.webp',
  initial:0,views:[
    {label:'全貌',azimuth:28,elevation:19,distance:1.92},
    {label:'正面',azimuth:0,elevation:6,distance:1.88},
    {label:'背面',azimuth:180,elevation:12,distance:1.88},
    {label:'俯视',azimuth:0,elevation:82,distance:1.96},
  ]
},{
  id:'WW-LIMIS-LEM-B-1799',accession:'LEM B 1799',title:'收音机小桌',
  original:'Staliukas',lang:'lt',english:'Radio table',date:'约 1930 年',
  tagPaths:[['家具','桌子'],['木材'],['约 1930 年'],['立陶宛','考纳斯县','考纳斯']],
  keywords:['LEM LBM 41952','1282503999','Jonas Aleksejūnas','Kaunas','LIMIS','立陶宛民族志博物馆'],
  museum:'lem-lithuania',site:'limis',country:'world-440',area:'WW-LT-COUNTY-KU',placeRole:'制作与使用地',
  model:folder+'lem-b-1799.glb',cover:folder+'lem-b-1799.webp',
  initial:1,drawer:true,views:[
    {label:'正面',photo:folder+'lem-b-1799-1.jpg',azimuth:-1.65,elevation:15.7,distance:3.16},
    {label:'左前方',photo:folder+'lem-b-1799-2.jpg',azimuth:-42.37,elevation:15.86,distance:3.24,roll:2.75}
  ]
},{
  id:'WW-LIMIS-LEM-B-968',accession:'LEM B 968',title:'三足圆凳',
  original:'Kėdė be atlošo',lang:'lt',english:'Three-legged stool',date:'约 19 世纪末',
  tagPaths:[['家具','凳子'],['木材'],['车木'],['约 19 世纪末'],['立陶宛']],
  keywords:['LEM LBM 36520','1281970955','无靠背椅','琴凳','钢琴','簧风琴','LIMIS','立陶宛民族志博物馆'],
  museum:'lem-lithuania',site:'limis',country:'world-440',
  model:folder+'lem-b-968.glb',cover:folder+'lem-b-968.webp',
  initial:0,turned:true,views:[
    {label:'全貌',photo:folder+'lem-b-968-1.jpg',azimuth:12.83,elevation:16.28,distance:2.94,roll:.64},
    {label:'座面俯视',photo:folder+'lem-b-968-2.jpg',azimuth:12.83,elevation:70,distance:1.96,focusHeight:.38}
  ]
},{
  id:'WW-LIMIS-LEM-B-2164',accession:'LEM B 2164',title:'餐具柜',
  original:'Bufetas',lang:'lt',english:'Sideboard',date:'20 世纪 20 年代',
  tagPaths:[['家具','餐具柜'],['木材'],['玻璃'],['金属'],['贴木皮'],['20 世纪 20 年代'],
    ['立陶宛','潘涅维日县','潘涅维日'],['库皮什基斯区','斯科迪尼艾村']],
  keywords:['LEM LBM 4584','1271068323','碗柜','DUB','Panevėžys','Kupiškis','Skodiniai','LIMIS','立陶宛民族志博物馆'],
  museum:'lem-lithuania',site:'limis',country:'world-440',area:'WW-LT-COUNTY-PN',placeRole:'制作与购入地',
  model:folder+'lem-b-2164.glb',cover:folder+'lem-b-2164.webp',
  parts:[
    ['上柜',['UpperLeft','左门'],['UpperGlass','玻璃门'],['UpperRight','右门']],
    ['抽屉',['DrawerLeft','左屉'],['DrawerRight','右屉']],
    ['下柜',['LowerLeft','左门'],['LowerRight','右门']]
  ],
  initial:0,views:[
    {label:'闭合',photo:folder+'lem-b-2164-1.jpg',azimuth:13,elevation:6,distance:2.14,roll:-.4,fov:35,focusHeight:.716,open:[]},
    {label:'下柜开启',photo:folder+'lem-b-2164-2.jpg',azimuth:6,elevation:6,distance:2.14,roll:-.4,fov:35,focusHeight:.716,open:['LowerLeft','LowerRight']}
  ]
},{
  id:'WW-LIMIS-LEM-B-2162',accession:'LEM B 2162',title:'裁缝用桌',
  original:'Stalas',lang:'lt',english:'Tailor’s table',
  tagPaths:[['家具','桌子'],['木材'],['裁缝'],['立陶宛','克莱佩达县','克莱佩达区']],
  keywords:['LEM LBM 5127','1271044176','Klaipėdos r. sav.','siuvėjas','LIMIS','立陶宛民族志博物馆'],
  museum:'lem-lithuania',site:'limis',country:'world-440',area:'WW-LT-COUNTY-KL',placeRole:'制作地',
  model:folder+'lem-b-2162.glb',cover:folder+'lem-b-2162.webp',
  initial:0,frontFill:true,drawer:true,views:[
    {label:'正面',photo:folder+'lem-b-2162-1.jpg',azimuth:-4.6,elevation:17.4,distance:1.39,roll:.64,fov:48,focusHeight:.376,open:[]}
  ]
},{
  id:'WW-LIMIS-LEM-B-2457',accession:'LEM B 2457',title:'书柜',
  original:'Knygų spinta',lang:'lt',english:'Bookcase',date:'约 1925 年',
  tagPaths:[['家具','柜子','书柜'],['木材'],['玻璃'],['金属'],['贴木皮'],['雕花'],['盖布'],['20 世纪 20 年代'],['立陶宛','考纳斯县','考纳斯'],['奥贝利艾']],
  keywords:['LEM LBM 27620','1281277787','1925','Kaunas','Obeliai','Alfonsas Zauka','LIMIS','立陶宛民族志博物馆'],
  museum:'lem-lithuania',site:'limis',country:'world-440',area:'WW-LT-COUNTY-KU',placeRole:'制作地',
  model:folder+'lem-b-2457.glb',cloth:folder+'lem-b-2457-cloth.glb',cover:folder+'lem-b-2457.webp',
  initial:0,views:[
    {label:'左前方',photo:folder+'lem-b-2457-1.jpg',azimuth:-18,elevation:5.7,distance:1.79,fov:36.8,roll:.48,focusHeight:.94,open:[]}
  ]
},{
  id:'WW-LIMIS-LEM-B-2375',accession:'LEM B 2375',title:'厨房小柜',
  original:'Spintelė',lang:'lt',english:'Kitchen cupboard',date:'20 世纪初',
  tagPaths:[['家具','柜子','厨房小柜'],['木材'],['金属'],['车木'],['雕刻'],['20 世纪初'],['立陶宛']],
  keywords:['LEM LBM 11748','1282597244','Virtuvinė spintelė','橱柜','餐具柜','双门柜','菱格','LIMIS','立陶宛民族志博物馆'],
  museum:'lem-lithuania',site:'limis',country:'world-440',placeRole:'馆藏所在国',
  model:folder+'lem-b-2375.glb',cover:folder+'lem-b-2375.webp',
  parts:[['柜门',['LeftDoor','左门'],['RightDoor','右门']],['抽屉',['Drawer','上屉']]],
  initial:0,rakingLight:true,views:[
    {label:'闭合',photo:folder+'lem-b-2375-1.jpg',azimuth:-37.64,elevation:14.83,distance:2.47,roll:1.71,fov:28.71,focusHeight:.393,focusX:.027,open:[]},
    {label:'右门与抽屉开启',photo:folder+'lem-b-2375-2.jpg',azimuth:-38.5,elevation:14.27,distance:2.65,roll:3.57,fov:29.4,focusHeight:.392,focusX:.118,open:['RightDoor'],partial:{Drawer:.32}}
  ]
},{
  id:'WW-LIMIS-LEM-B-694',accession:'LEM B 694',title:'五角星孔纹靠背椅',
  original:'Kėdė',lang:'lt',english:'Chair',date:'1927–1928 年',
  tagPaths:[['家具','椅子','靠背椅'],['木材'],['钻孔'],['五角星'],['1927–1928 年'],
    ['立陶宛','泰尔夏伊县','普伦盖区','普伦盖']],
  keywords:['LEM LBM 29519','1282525616','Plungė','Plungės r. sav.','星形','LIMIS','立陶宛民族志博物馆'],
  museum:'lem-lithuania',site:'limis',country:'world-440',area:'WW-LT-COUNTY-TE',placeRole:'制作地',
  model:folder+'lem-b-694.glb',cover:folder+'lem-b-694.webp',
  initial:0,views:[
    {label:'全貌',photo:folder+'lem-b-694-1.jpg',azimuth:25.8,elevation:13.25,distance:2.33,roll:-2.32,fov:29.8,focusHeight:.49},
    {label:'椅面俯视',photo:folder+'lem-b-694-2.jpg',azimuth:3.03,elevation:61.8,distance:.956,roll:-1.61,fov:33,focusHeight:.473}
  ]
},{
  id:'WW-LIMIS-LEM-B-2456',accession:'LEM B 2456',title:'木制花架',
  original:'Gėlių staliukas',lang:'lt',english:'Plant stand',date:'约 1935 年',
  tagPaths:[['家具','桌子','花架'],['木材'],['锯切'],['刨削'],['约 1935 年'],['立陶宛','考纳斯县','考纳斯','Kauko al.']],
  keywords:['LEM LBM 29596','1282547960','Jurgis Mažylis','Kazimieras Mažylis','Kaunas','花几','花盆架','LIMIS','立陶宛民族志博物馆'],
  museum:'lem-lithuania',site:'limis',country:'world-440',area:'WW-LT-COUNTY-KU',placeRole:'制作与使用地',
  model:folder+'lem-b-2456.glb',cover:folder+'lem-b-2456.webp',
  single:true,
  initial:0,views:[
    {label:'左前方',photo:folder+'lem-b-2456-1.jpg',azimuth:-37.92,elevation:15.364,distance:2.497,roll:-1.849,fov:29.05,focusHeight:.46,focusX:-.009}
  ]
}].map(row=>({...row,displayTitle:[row.accession,row.title].filter(Boolean).join(' '),tags:row.tagPaths.flat(),href:propsHref+'/'+row.id,category:'模型资产',
  areaHref:geography(row.area)?.href,countryHref:row.country&&'#/region/'+row.country}));

export function modelsForImage(href){
  if(!href)return [];
  return props.flatMap(model=>{
    if(model.imageEntry===href)return [{model,role:'整机原型'}];
    const part=model.componentEntries?.find(([key])=>key===href);
    return part?[{model,role:part[1]+'参考'}]:[];
  });
}

export function relatedProps(id){
  return props.filter(p=>id&&[p.museum,p.site,p.country,p.area,p.exhibition].includes(id))
    .map(p=>({...p,titlePrefix:p.accession,titlePath:p.tagPaths[0]}));
}
