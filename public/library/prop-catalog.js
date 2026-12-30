import {geography} from './geography.js';

export const propsHref='#/model-assets';
export const propFilter=tag=>propsHref+'?tag='+encodeURIComponent(tag);
const folder='/assets/guide/props/';

export const props=[{
  id:'WW-GAME-REST-BENCH',game:true,title:'三人长椅',original:'Rest Bench',lang:'en',
  tagPaths:[['家具','座椅','长椅'],['游戏原生模型','店铺设施']],
  keywords:['休息长椅','小睡','坐休','rest_bench','Weave & Wander'],
  model:folder+'rest-bench.glb',cover:folder+'rest-bench.webp',
  initial:0,views:[
    {label:'全貌',azimuth:28,elevation:19,distance:1.92},
    {label:'正面',azimuth:0,elevation:6,distance:1.88},
    {label:'背面',azimuth:180,elevation:12,distance:1.88},
    {label:'俯视',azimuth:0,elevation:82,distance:1.96},
    {label:'坐垫条纹',target:[1.12,.68,.37],azimuth:-28,elevation:18,distance:2.05},
    {label:'靠枕',target:[-1.15,1.04,-.26],azimuth:8,elevation:12,distance:2.74},
    {label:'编织篮',target:[0,.24,.44],azimuth:9,elevation:3,distance:2.4},
  ]
},{
  id:'WW-LIMIS-LEM-B-1799',accession:'LEM B 1799',title:'收音机小桌',
  original:'Staliukas',lang:'lt',english:'Radio table',date:'约 1930 年',
  tagPaths:[['家具','桌子'],['木材'],['约 1930 年'],['立陶宛','考纳斯县','考纳斯']],
  keywords:['LEM LBM 41952','1282503999','Jonas Aleksejūnas','Kaunas','LIMIS','立陶宛民族志博物馆'],
  museum:'lem-lithuania',site:'limis',country:'world-440',area:'WW-LT-COUNTY-KU',placeRole:'制作与使用地',
  model:folder+'lem-b-1799.glb',cover:folder+'lem-b-1799.webp',
  initial:1,views:[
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
  details:[
    {label:'上柜雕花',target:[.37,1.076,.076],distance:.79,photoFrame:[1294,846,675]},
    {label:'下柜雕花',target:[.259,.359,.258],distance:.72,photoFrame:[1125,1796,599]}
  ],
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
  initial:0,frontFill:true,details:[{label:'抽屉近看',target:[.037,.669,.342],distance:2.14,azimuth:-6.5,elevation:13.4,fov:23.35,photoFrame:[1337,644,1215]}],views:[
    {label:'正面',photo:folder+'lem-b-2162-1.jpg',azimuth:-4.6,elevation:17.4,distance:1.39,roll:.64,fov:48,focusHeight:.376,open:[]}
  ]
},{
  id:'WW-LIMIS-LEM-B-2457',accession:'LEM B 2457',title:'书柜',
  original:'Knygų spinta',lang:'lt',english:'Bookcase',date:'约 1925 年',
  tagPaths:[['家具','柜子','书柜'],['木材'],['玻璃'],['金属'],['贴木皮'],['雕花'],['盖布'],['20 世纪 20 年代'],['立陶宛','考纳斯县','考纳斯'],['奥贝利艾']],
  keywords:['LEM LBM 27620','1281277787','1925','Kaunas','Obeliai','Alfonsas Zauka','LIMIS','立陶宛民族志博物馆'],
  museum:'lem-lithuania',site:'limis',country:'world-440',area:'WW-LT-COUNTY-KU',placeRole:'制作地',
  model:folder+'lem-b-2457.glb',cloth:folder+'lem-b-2457-cloth.glb',cover:folder+'lem-b-2457.webp',
  initial:0,details:[
    {label:'门板雕花',target:[0,.445,.177],distance:1.53,fov:22.65,photoFrame:[810,1965,760]},
    {label:'盖布刺绣',target:[.042,1.753,.214],distance:1.12,fov:22.65,photoFrame:[935,333,729]}
  ],views:[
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
  details:[
    {label:'左柱刻纹',target:[-.351,.521,.23],distance:1.27,fov:23,azimuth:-14,elevation:3,photoFrame:[616,1125,770]},
    {label:'右柱刻纹',target:[.351,.521,.23],distance:1.27,fov:23,azimuth:-14,elevation:3,photoFrame:[1656,941,664]}
  ],
  initial:0,rakingLight:true,views:[
    {label:'闭合',photo:folder+'lem-b-2375-1.jpg',azimuth:-30,elevation:16.05,distance:3.03,roll:1.07,fov:26.3,focusHeight:.45,focusX:.044,open:[]},
    {label:'右门与抽屉开启',photo:folder+'lem-b-2375-2.jpg',azimuth:-30,elevation:15.8,distance:3.21,roll:2.32,fov:26.3,focusHeight:.441,focusX:.085,open:['RightDoor'],partial:{Drawer:.32}}
  ]
},{
  id:'WW-LIMIS-LEM-B-694',accession:'LEM B 694',title:'五角星孔纹靠背椅',
  original:'Kėdė',lang:'lt',english:'Chair',date:'1927–1928 年',
  tagPaths:[['家具','椅子','靠背椅'],['木材'],['钻孔'],['五角星'],['1927–1928 年'],
    ['立陶宛','泰尔夏伊县','普伦盖区','普伦盖']],
  keywords:['LEM LBM 29519','1282525616','Plungė','Plungės r. sav.','星形','LIMIS','立陶宛民族志博物馆'],
  museum:'lem-lithuania',site:'limis',country:'world-440',area:'WW-LT-COUNTY-TE',placeRole:'制作地',
  model:folder+'lem-b-694.glb',cover:folder+'lem-b-694.webp',
  details:[
    {label:'后脚侧看',view:0,target:[0,.242,-.073],distance:1.34,azimuth:90,elevation:0,fov:24.2,photoFrame:[1304,1630,1114]},
    {label:'五角星孔纹',view:1,target:[0,.469,.017],distance:.827,azimuth:0,elevation:89.8,fov:22.8,photoFrame:[1161,819,1140]}
  ],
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
  details:[
    {label:'左端斜切',target:[-.2866,.6483,.0881],distance:2.021,azimuth:-32.93,elevation:12,fov:3.419,photoFrame:[457,955,284]},
    {label:'右端斜切',target:[.2747,.6489,.1028],distance:2.357,azimuth:-44.85,elevation:10.26,fov:3.058,photoFrame:[1430,780,254]},
    {label:'前撑接头',target:[-.1597,.5563,.0998],distance:2.103,azimuth:-36.1,elevation:14.1,fov:2.275,photoFrame:[723,1118,189]},
    {label:'后撑接头',target:[-.1606,.558,-.102],distance:2.263,azimuth:-32.99,elevation:13.04,fov:2.011,photoFrame:[467,1041,167]}
  ],
  initial:0,views:[
    {label:'左前方',photo:folder+'lem-b-2456-1.jpg',azimuth:-37.92,elevation:15.36,distance:2.497,roll:-1.85,fov:29.05,focusHeight:.46,focusX:-.009}
  ]
}].map(row=>({...row,displayTitle:[row.accession,row.title].filter(Boolean).join(' '),tags:row.tagPaths.flat(),href:propsHref+'/'+row.id,category:'模型资产',
  areaHref:geography(row.area)?.href,countryHref:row.country&&'#/region/'+row.country}));

export function relatedProps(id){
  return props.filter(p=>id&&[p.museum,p.site,p.country,p.area].includes(id))
    .map(p=>({...p,titlePrefix:p.accession,titlePath:p.tagPaths[0]}));
}
