import {outlines} from './outlines.js';
// Coordinates are in the current page image, including caption boxes and hinges.
// A hinge runs from point 1 to point 2. The other two points fold around it.
export const rootHref='#/research/books/stickers/dolly/world';
export const collection={ip:'Dolly Dingle',title:'环球旅行',original:'Dolly Dingle’s Trip Around the World',artist:'Grace G. Drayton',historical:true};
export const series={magazine:'Pictorial Review',year:1917,book:'Dolly Dingle Paper Dolls',publisher:'Dover Publications',edition:1978,isbn:'0486237117',
  record:'https://openlibrary.org/books/OL15240149M/Dolly_Dingle_paper_dolls',
  museum:'https://search.smb.museum/object/obj-1701474',
  archive:'https://archive.org/details/dollydinglepaper0000dray'};
export const kindNames={person:'纸偶',full:'整身装',body:'衣装',head:'头饰',prop:'布景道具'};
const part=(id,name,caption,note,box,path,owner,kind,fit,extra={})=>
  ({id,name,caption,note,box,path,owner,kind,fit,tabs:[],holes:[],...extra});
const person=(id,name,caption,note,box,path,neck,legs,extra)=>part(id,name,caption,note,box,path,null,'person',null,{neck,legs,...extra});
const prop=(id,name,caption,note,box,path,owner=null)=>part(id,name,caption,note,box,path,owner,'prop',null);
const plate=(id,title,original,height,pieces,extra={})=>({
  id,title,original,width:1080,height,pieces,src:'/library/stickers/'+id+'.webp',revision:0,...extra
});
export const plates=[
  plate('egypt','埃及','Dolly Visits the Land of the Pharaohs',1517,[
    person('dolly','多莉','Dolly',null,[145,88,274,795],
      outlines.egypt_dolly,375,639),
    part('veil','埃及装','Dolly’s Egyptian Costume',[686,709,254,36],[390,125,320,793],
      outlines.egypt_veil,
      'dolly','full',[97,102,1,1],{face:true,holes:['M485 292Q492 232 543 215L538 280Q507 281 485 292Z','M569 216Q628 232 634 301L563 282Z'],
        tabs:[[459,216,481,178,444,155,418,194],[669,167,690,213,749,169,727,125],[500,786,509,824,466,827,462,789],[632,761,644,805,694,792,683,748]],
        instruction:'Cut out white spaces',instructionNote:[489,241,144,45],translation:'剪掉两处白色区域，保留中间的条带。'}),
    part('pink','午后裙装','Dolly’s Afternoon Costume',[756,111,172,72],[680,180,317,535],
      outlines.egypt_pink,
      'dolly','body',[82,326,1,1],{tabs:[[788,224,771,261,716,229,744,190],[917,191,929,236,978,225,968,173]]}),
    person('amul','阿穆尔','Amul Hassein · Dolly’s Little Egyptian Playmate',[846,994,151,117],[637,788,249,721],
      outlines.egypt_amul,1046,1302),
    part('robe','长袍与鸟笼','Amul’s Robe',[320,1110,69,55],[94,1060,358,407],
      outlines.egypt_robe,
      'amul','body',[624,1012,1,1],{tabs:[[138,1107,172,1064,116,1032,85,1074],[292,1075,314,1121,367,1096,345,1050]]}),
    part('turban','头巾','Amul Hassein’s Turban',[434,1263,124,68],[409,1158,254,263],
      outlines.egypt_turban,
      'amul','head',[679,738,1,1],{tabs:[[413,1276,429,1227,392,1204,369,1254],[591,1404,632,1367,671,1396,638,1437]]}),
    prop('toy','玩偶','Toy',[79,579,50,36],[60,624,126,264],
      outlines.egypt_toy),
    prop('box','首饰盒','Jewel Box',[197,1020,115,29],[107,889,186,137],
      outlines.egypt_box),
    prop('camel','玩具骆驼','Toy Camel',[358,1048,116,54],[364,894,282,260],
      outlines.egypt_camel)
  ],{number:7}),
  plate('china','中国','Dolly Visits the Home of the Mandarins',1398,[
    person('dolly','多莉','Dolly',null,[158,104,295,691],
      outlines.china_dolly,374,579,
      {tuck:'M366 106H453V220L403 236L366 178Z M158 195H201V280H158Z'}),
    part('princess','公主装','Chinese Princess Costume',[804,535,91,65],[559,157,330,484],
      outlines.china_princess,
      'dolly','full',[125,313,1,1],{tabs:[[667,195,697,161,648,131,621,169],[807,171,835,216,890,182,865,138]]}),
    part('wig','假发与头饰','Chinese wig and head-dress',[687,825,135,123],[613,644,304,298],
      outlines.china_wig,
      'dolly','head',[158,47,1,1],{wax:true,instruction:'Put a little bees wax on back of this Chinese wig and head-dress and stick to Dolly’s hair',translation:'在假发和头饰背面抹少许蜂蜡，粘在多莉的头发上。'}),
    part('hat','蝴蝶结帽','',null,[276,765,349,261],
      outlines.china_hat,
      'dolly','head',[123,45,1,1],{front:'M280 969Q307 887 448 898Q585 880 620 956L632 737L253 739Z',inferred:true}),
    part('dress','粉色百褶裙装','',null,[93,1020,272,315],
      outlines.china_dress,
      'dolly','body',[166,323,1,1],{inferred:true,tabs:[[118,1104,153,1065,115,1031,80,1066],[284,1043,314,1079,360,1050,330,1013]]}),
    part('book','手捧童话书的裙装','Chinese Fairy Tales',[587,1076,89,79],[564,1020,375,304],
      outlines.china_book,
      'dolly','body',[92,318,1,1],{inferred:true,tabs:[[679,1078,710,1038,671,1009,642,1044],[812,1029,840,1063,893,1032,864,991]]}),
    prop('figurine','小人玩偶','Chin Chin Chinaman',[402,524,180,32],[426,263,162,271],
      outlines.china_figurine),
    prop('vase','花瓶与花枝','',null,[73,248,160,422],
      outlines.china_vase),
    prop('house','玩偶屋','Chinese Doll’s House',[394,721,205,32],[395,559,206,165],
      outlines.china_house),
    prop('bowl','米饭和筷子','Bowl of Rice with Chop-Sticks',[87,964,195,44],[104,759,162,209],
      outlines.china_bowl),
    prop('dog','松狮幼犬','Dolly’s Chinese Chow Puppy “Chinkie”',[518,1163,75,118],[356,1072,175,224],
      outlines.china_dog,'dolly')
  ]),

plate('india','印度','Dolly Visits the Palace of the Grand Moguls',1396,[
    person('dolly','多莉','Dolly Dingle',[875,630,111,45],[681,88,278,713],
      outlines.india_dolly,371,588),
    part('sari','公主装','Dolly’s Indian Princess Costume',[395,840,321,37],[332,124,365,722],
      outlines.india_sari,
      'dolly','full',[630,85,1,1],{face:true,holes:['M460 241Q530 195 588 255L586 338Q532 380 454 340Z'],
        tabs:[[405,226,425,173,379,145,356,191],[500,134,537,128,539,77,496,79],[602,143,628,175,662,134,630,109]],
        instruction:'Cut out this white space very carefully',instructionNote:[459,246,126,71],translation:'沿着脸部边缘小心剪掉这块白色区域。'}),
    part('grey','手捧故事书的外套','Folk Tales of Bengal',[756,1112,102,99],[666,1016,289,329],
      outlines.india_grey,
      'dolly','body',[672,306,1,1],{inferred:true,tabs:[[719,1066,748,1037,714,1004,683,1038],[859,1040,888,1073,926,1041,896,1013]]}),
    part('bonnet','玫瑰花帽','Cut hat on dotted line',[741,1005,133,31],[672,793,317,225],
      outlines.india_bonnet,
      'dolly','head',[664,39,1,1],{front:'M675 976Q810 850 993 997L993 790L665 790Z',inferred:true,translation:'沿虚线剪开帽子。'}),
    person('dalim','达利姆·库马尔','Prince Dalim Kumar',[121,837,95,77],[195,646,231,681],
      outlines.india_dalim,896,1100),
    part('prince','王子装','Prince Dalim Kumar’s Costume',[457,881,154,40],[421,909,275,446],
      outlines.india_prince,
      'dalim','body',[186,840,1,1],{tabs:[[463,966,490,923,447,888,416,927],[596,918,626,959,673,932,647,887]]}),
    part('turban','羽饰头巾','Prince Dalim Kumar’s Turban',[190,244,124,74],[158,60,230,289],
      outlines.india_turban,
      'dalim','head',[194,540,1,1],{tabs:[[161,307,163,274,133,274,134,307],[164,229,192,198,167,175,138,216],[292,168,322,186,339,152,299,140],[372,231,380,253,403,243,391,218]]}),
    prop('elephant','玩具象','Indian Toy Elephant',[131,629,97,52],[133,388,207,246],
      outlines.india_elephant)
  ]),
  plate('italy','意大利','This Month Your Little Playmate Visits Sunny Italy',1396,[
    person('dolly','多莉','Dolly Dingle',[826,606,103,65],[603,65,284,715],
      outlines.italy_dolly,327,550),
    part('costume','意大利装','Dolly’s Italian Costume',[100,495,135,92],[109,56,400,602],
      outlines.italy_costume,
      'dolly','full',[551,187,1,1],{tabs:[[193,191,233,154,198,116,155,154],[343,146,382,187,407,148,386,104]]}),
    part('flower','捧花帽的裙装','Dolly’s Dress and Hat Filled with Flowers',[440,496,169,70],[371,522,326,439],
      outlines.italy_flower,
      'dolly','body',[590,239,1,1],{tabs:[[425,601,469,564,422,527,390,561],[578,564,620,606,653,579,619,540]]}),
    part('scarf','头巾','Dolly’s Head-Dress',[714,1123,87,65],[715,1090,293,295],
      outlines.italy_scarf,
      'dolly','head',[598,23,1,1],{front:'M729 1293Q827 1158 953 1151Q981 1155 998 1213L1000 1080L710 1080Z'}),
    prop('toy','玩具驴','Dolly’s Toy Donkey',[494,431,114,46],[478,253,156,189],
      outlines.italy_toy,'dolly'),
    person('beppo','贝波','Beppo – Dolly’s Little Italian Playmate',[49,1223,183,119],[137,665,303,697],
      outlines.italy_beppo,926,1006),
    part('guitar','吉他与双手','Beppo’s Guitar',[716,807,128,60],[615,815,371,315],
      outlines.italy_guitar,
      'beppo','body',[99,820,1,1],{tabs:[[670,901,714,864,683,827,641,858],[841,869,874,908,919,871,887,828]]}),
    part('hat','红帽子','Beppo’s Hat',[465,1302,137,55],[397,993,340,309],
      outlines.italy_hat,
      'beppo','head',[95,538,1,1],{front:'M437 1239Q543 1047 716 1191L748 953L388 950L387 1244Z'})
  ])
];

export const byId=(page,id)=>page.pieces.find(p=>p.id===id);
export const people=page=>page.pieces.filter(p=>p.kind==='person');
export const wearable=p=>['head','body','full'].includes(p?.kind);
export const slot=p=>p.kind==='head'?'hat':'outfit';
export const pageHref=(p,piece)=>rootHref+'?plate='+p.id+(piece?'&piece='+piece.id:'');
export const editKey=p=>'sticker-page:dolly-world-'+p.id;
