import {outlines} from './outlines.js';
import {applyHatFittings} from './hat-fittings.js';
import {travelOutlines as travel} from './travel-outlines.js';
import {applyWorldCuts} from './world-cuts.js';
import {applyWorldFittings} from './world-fittings.js';
import {tourPlates} from './tour-plates.js';
// Coordinates are in the current page image, including caption boxes and hinges.
// A hinge runs from point 1 to point 2. The other two points fold around it.
import {albums,world,albumFor,series,lane} from './books.js';
import {firstPlates} from './first-plates.js';
import {issuePlates} from './issue-plates.js';
import {daisyPlate} from './daisy.js';
import {costumes} from './sheet-albums.js';
import {costumePlate} from './costume-plates.js';
import {littlePlates} from './lands-plates.js';
import {dixonPlate} from './dixon.js';
import {folioPlates} from './folio-plates.js';
import {travelerPlates} from './mckim-plates.js';
import {berlinPlates} from './berlin-plates.js';
export {rootHref,collection,series} from './books.js';
export const kindNames={person:'纸偶',faceplate:'替换头像',full:'整身装',body:'衣装',outer:'上衣',head:'头饰',shoe:'鞋袜',prop:'布景道具'};
export const pieceKind=p=>p.toy?'玩偶':p.pet?'宠物':kindNames[p.kind];
const part=(id,name,caption,note,box,path,owner,kind,fit,extra={})=>
  ({id,name,caption,note,box,path,owner,kind,fit,tabs:[],holes:[],...extra});
const person=(id,name,caption,note,box,path,neck,legs,extra)=>part(id,name,caption,note,box,path,null,'person',null,{neck,legs,...extra});
const prop=(id,name,caption,note,box,path,owner=null,extra)=>part(id,name,caption,note,box,path,owner,'prop',null,extra);
const plate=(id,title,original,height,pieces,extra={})=>{
  const album=albums.find(a=>a.entries.some(row=>row.plate===id));
  const {number,end}=album.entries.find(row=>row.plate===id);
  return {id,title,original,album:album.key,number,end,width:1080,height,pieces,src:'/library/stickers/'+id+'.webp',revision:0,...extra};
};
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
      outlines.egypt_toy,null,{toy:true}),
    prop('box','首饰盒','Jewel Box',[197,1020,115,29],[107,889,186,137],
      outlines.egypt_box),
    prop('camel','玩具骆驼','Toy Camel',[358,1048,116,54],[364,894,282,260],
      outlines.egypt_camel)
  ],{source:'https://i.etsystatic.com/14484307/r/il/9ab570/3895255688/il_fullxfull.3895255688_te1x.jpg',
    credit:'阿穆尔鞋部据同版第 7 图实拍补全'}),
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
      'dolly','head',[123,45,1,1],{front:'M258 964L282 951C306 879 566 875 611 939L639 958V735H253Z',inferred:true}),
    part('dress','粉色百褶裙装','',null,[93,1020,272,315],
      outlines.china_dress,
      'dolly','body',[166,323,1,1],{inferred:true,tabs:[[118,1104,153,1065,115,1031,80,1066],[284,1043,314,1079,360,1050,330,1013]]}),
    part('book','手捧童话书的裙装','Chinese Fairy Tales',[587,1076,89,79],[564,1020,375,304],
      outlines.china_book,
      'dolly','body',[92,318,1,1],{inferred:true,tabs:[[679,1078,710,1038,671,1009,642,1044],[812,1029,840,1063,893,1032,864,991]]}),
    prop('figurine','小人玩偶','Chin Chin Chinaman',[402,524,180,32],[426,263,162,271],
      outlines.china_figurine,null,{toy:true}),
    prop('vase','花瓶与花枝','',null,[73,248,160,422],
      outlines.china_vase),
    prop('house','玩偶屋','Chinese Doll’s House',[394,721,205,32],[395,559,206,165],
      outlines.china_house),
    prop('bowl','米饭和筷子','Bowl of Rice with Chop-Sticks',[87,964,195,44],[104,759,162,209],
      outlines.china_bowl),
    prop('dog','松狮幼犬','Dolly’s Chinese Chow Puppy “Chinkie”',[518,1163,75,118],[356,1072,175,224],
      outlines.china_dog,'dolly',{pet:true})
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
      'dolly','head',[664,39,1,1],{front:'M659 973L704 957C737 905 939 915 963 977L1006 997V772H653Z',inferred:true,translation:'沿虚线剪开帽子。'}),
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
      'beppo','head',[95,538,1,1],{front:'M389 1227L441 1214C435 1103 665 1106 688 1196L731 1223V970H377Z'})
  ]),
  plate('japan','日本','In the Land of the Cherry Blossom',1024,[
    person('dolly','多莉','Dolly Dingle',null,[71,79,210,515],travel.japan_dolly,253,452),
    part('kimono','和服与纸伞','',null,[387,65,261,372],travel.japan_kimono,
      'dolly','full',[40,233,1,1],{inferred:true,tabs:[[450,112,476,80,435,45,408,77],[563,87,587,113,621,91,601,57]]}),
    part('wig','发髻','Wig for Japanese Costume',[104,701,79,50],[14,588,230,194],travel.japan_wig,
      'dolly','head',[60,55,1,1],{tabs:[[45,665,65,634,37,611,11,642],[224,689,230,718,249,715,244,685]]}),
    part('dress','午后裙装','Afternoon Dress',[272,765,84,39],[45,781,290,231],travel.japan_dress,
      'dolly','body',[22,238,1,1],{tabs:[[127,806,144,790,123,775,106,796],[240,801,255,821,280,807,261,781]]}),
    part('hat','蝴蝶结帽','',null,[370,574,295,196],travel.japan_hat,
      'dolly','head',[34,40,1,1],{inferred:true,front:'M358 759C422 686 529 648 633 700Q658 711 681 735V552H350Z',
        instruction:'Cut on dotted line',instructionNote:[421,766,190,18],translation:'沿虚线剪开。'}),
    part('coat','旅行外套','Travelling Coat',[362,845,86,48],[395,793,277,228],travel.japan_coat,
      'dolly','body',[42,237,1,1],{tabs:[[463,851,483,812,432,798,418,834],[577,806,598,834,627,814,602,788]]}),
    person('cherry','樱花','Cherry Blossom',[281,403,116,19],[260,93,132,314],travel.japan_cherry,202,359,{toy:true}),
    part('cherry-kimono','樱花的和服','Cherry Blossom’s Kimono',[265,680,116,48],[260,471,134,208],travel.japan_cherry_kimono,
      'cherry','body',[259,184,1,1],{tabs:[[287,495,305,483,296,457,277,465],[347,478,359,489,377,466,360,460]]}),
    prop('fan','折扇','Cherry Blossom’s Fan',[4,451,122,40],[5,475,126,103],travel.japan_fan,'cherry'),
    prop('dog','小狗皮克','“Peek” Dolly’s Doggie',[603,492,57,64],[391,413,222,175],travel.japan_dog,'dolly',{pet:true})
  ],{width:700,src:'/library/stickers/japan.jpg',source:series.vdc,credit:'Virtual Doll Convention'}),
  plate('spain','西班牙','This Month Dolly Visits the Spanish Dons',1077,[
    person('dolly','多莉','Dolly Dingle',[36,457,77,50],[81,73,233,534],travel.spain_dolly,267,455),
    part('costume','持扇裙装','Dolly’s Spanish Costume',[311,364,149,49],[287,53,313,330],travel.spain_costume,
      'dolly','body',[29,197,1,1],{tabs:[[389,115,414,96,391,57,356,77],[546,224,550,252,587,243,580,216]]}),
    part('mantilla','蕾丝披纱','Dolly’s Spanish Mantilla',[29,528,119,44],[32,601,245,290],travel.spain_mantilla,
      'dolly','head',[68,41,1,1],{front:'M42 743C78 685 185 691 240 771L268 811L283 584H25Z',
        instruction:'Cut on dotted line',instructionNote:[28,574,100,34],translation:'沿虚线剪开。'}),
    part('dress','午后裙装','Dolly’s Afternoon Costume',[301,452,154,49],[262,508,234,231],travel.spain_dress,
      'dolly','body',[76,242,1,1],{tabs:[[317,541,340,516,317,488,288,510],[428,523,448,547,480,520,457,498]]}),
    part('hat','粉色花帽','Dolly’s Hat',[309,997,110,20],[17,887,264,172],travel.spain_hat,
      'dolly','head',[58,41,1,1],{front:'M23 1015Q140 996 277 1017V877H15Z',
        instruction:'Cut on dotted line',instructionNote:[308,1017,123,34],translation:'沿虚线剪开。'}),
    person('juan','小胡安','Little Don Juan, Dolly’s Spanish Playmate',[626,639,84,114],[469,488,202,577],travel.spain_juan,677,939),
    part('jacket','斗牛士短上衣','Don Juan’s Bull-Fighting Jacket',[312,931,180,49],[253,741,232,307],travel.spain_jacket,
      'juan','body',[438,649,1,1],{tabs:[[310,771,326,748,296,721,274,748],[413,744,436,772,480,758,471,720]]}),
    part('juan-hat','黑帽','Don Juan’s Hat',[601,311,99,40],[463,343,235,154],travel.spain_juan_hat,
      'juan','head',[448,441,1,1],{front:'M465 463Q490 428 694 488V325H458Z',
        instruction:'Cut on dotted line',instructionNote:[618,349,75,46],translation:'沿虚线剪开。'}),
    prop('bouquet','玫瑰花束','',null,[571,137,128,158],travel.spain_bouquet)
  ],{width:732,src:'/library/stickers/spain.jpg',source:series.vdc,credit:'Virtual Doll Convention'}),
  plate('scotland','苏格兰','This Month Dolly Visits the Land o’ the Heather',1440,[
    person('dolly','多莉','Dolly Dingle',[499,111,186,77],[685,67,287,704],travel.scotland_dolly,315,564),
    part('costume','苏格兰装','Dolly’s Scotch Costume',[143,418,152,58],[205,111,271,346],travel.scotland_costume,
      'dolly','body',[688,281,1,1],{tabs:[[246,173,277,130,233,98,198,145],[406,139,438,185,484,145,450,104]]}),
    part('bonnet','格纹便帽','Dolly’s Scotch Bonnet',[146,615,180,51],[197,463,190,185],travel.scotland_bonnet,
      'dolly','head',[685,-2,1,1],{tabs:[[203,582,229,555,197,521,165,549],[372,600,382,638,434,620,419,582]]}),
    part('right-shoe','右脚鞋袜','Dolly’s Shoes for Scotch Costume',[488,347,189,50],[464,198,117,153],travel.scotland_right_shoe,
      'dolly','shoe',[720,622,1,1],{side:'right',tabs:[[498,221,499,246,473,244,475,221],[565,274,562,298,583,301,585,276]]}),
    part('left-shoe','左脚鞋袜','Dolly’s Shoes for Scotch Costume',[488,347,189,50],[600,200,99,162],travel.scotland_left_shoe,
      'dolly','shoe',[825,619,1,1],{side:'left',tabs:[[678,230,677,257,700,254,699,230],[612,284,614,306,592,304,593,282]]}),
    part('dress','百褶裙装','Dolly’s Dress',[677,1095,61,52],[705,1050,280,306],travel.scotland_dress,
      'dolly','body',[690,282,1,1],{tabs:[[754,1097,784,1062,753,1034,717,1067],[896,1069,934,1108,978,1084,946,1042]]}),
    part('hat','红色花帽','Dolly’s Hat',[559,798,144,33],[367,556,356,250],travel.scotland_hat,
      'dolly','head',[643,-6,1,1],{front:'M370 743C433 799 452 688 487 671Q530 649 569 669Q627 698 679 702Q706 702 718 729V545H352Z',
        instruction:'Cut on dotted line',instructionNote:[536,827,178,22],translation:'沿虚线剪开。'}),
    person('mary','高地玛丽','Little Highland Mary',[141,1157,82,82],[150,697,263,658],travel.scotland_mary,935,1165,{
      shoeMasks:{rightShoe:'M150 1230L291 1230L294 1300L295 1357H150Z',leftShoe:'M291 1230H414V1357H295L294 1300Z'}
    }),
    part('plaid','连衣裙与格纹披肩','Highland Mary’s Dress and Plaidie',[382,1261,176,70],[397,1001,292,347],travel.scotland_plaid,
      'mary','body',[143,897,1,1],{tabs:[[461,1056,485,1020,442,999,417,1043],[613,1011,640,1046,681,1018,661,981]]}),
    prop('annie','玩偶安妮·劳里','Highland Mary’s Doll “Annie Laurie”',[596,911,150,64],[403,801,221,208],travel.scotland_annie,'mary',{toy:true}),
    prop('duck','小鸭鲍比·伯恩斯','Bobbie Burns, Dolly’s Pet Duck',[397,452,156,90],[507,397,128,163],travel.scotland_duck,'dolly',{pet:true}),
    prop('dog','小狗桑迪','Sandy MacGregor, Dolly’s Wee Scotch Doggie',[890,870,116,130],[670,762,268,286],travel.scotland_dog,'dolly',{pet:true})
  ],{source:series.scotland,credit:'书页照片'}),
  ...tourPlates({plate,person,part,prop,series})
];

applyWorldFittings(plates);
applyWorldCuts(plates);

// Storage and photo references are keyed by id. Navigation follows the print order.
export const allPlates=[...plates,...firstPlates({plate,person,part,prop,series,lane}),
  ...berlinPlates({plate,person,part,prop}),daisyPlate({plate,person,part}),
  ...issuePlates({plate,person,part,prop}),...travelerPlates(plate),...littlePlates(plate),
  ...costumes.flatMap(a=>a.entries.map(row=>costumePlate(plate,row))),dixonPlate(plate),...folioPlates(plate)];
allPlates.forEach(applyHatFittings);
export const albumPlates=(album=world)=>allPlates.filter(p=>p.album===album.key).sort((a,b)=>a.number-b.number);
export const bookPlates=albumPlates();
export const plateNumber=p=>p.end?p.number+'–'+p.end:String(p.number);
export const byId=(page,id)=>page.pieces.find(p=>p.id===id);
export const people=page=>page.pieces.filter(p=>p.kind==='person');
// A dressable toy still owns its pattern and captions, but shares the stage with the player.
export const players=page=>people(page).filter(p=>!p.toy);
// The printed attribution stays independent from the fit used by each wearer.
export function fitting(p,id){
  if(!wearable(p))return;
  if(p.owner===id)return p.skipOwner?undefined:p;
  if(p.fits&&Object.hasOwn(p.fits,id))return p.fits[id];
}
export function wearAs(p,id){
  const f=fitting(p,id);
  if(f)return f===p?p:{...p,owner:id,skipOwner:false,fit:f.fit,angle:f.angle};
}
export const wearers=(page,p)=>people(page).filter(d=>fitting(p,d.id));
export const movable=p=>p?.kind==='prop'||!!p?.toy;
export const toyOutfit=(page,toy)=>toy?.toy&&page.pieces.find(p=>p.kind==='body'&&fitting(p,toy.id));
export const wearable=p=>['head','body','full','outer','shoe','faceplate'].includes(p?.kind);
export const slot=p=>p.kind==='outer'?'outer':p.kind==='faceplate'?'expression':p.kind==='head'?'hat':p.kind==='shoe'?(p.side==='pair'?'shoes':p.side+'Shoe'):'outfit';
export const pageHref=(p,piece)=>albumFor(p).href+'?plate='+p.id+(piece?'&piece='+piece.id:'');
export const editKey=p=>'sticker-page:'+albumFor(p).ipId+'-'+p.album+'-'+p.id;
