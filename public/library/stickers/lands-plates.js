import {little} from './sheet-albums.js';
import {unpackPath} from './ink-coordinates.js';
import {ink} from './lands-ink.js';

const data={
  1:{displayLook:["apron","cap"],pieces:[
    {"id":"selma","name":"塞尔玛","box":[305,437,110,360],"kind":"person","neck":520,"legs":695,"note":[313,223,94,48],"caption":"Selma from Sweden"},
    {"id":"rose","name":"玫红外套","box":[117,182,126,164],"owner":"selma","kind":"body","fit":[292,503,1,1],"keep":"M0 0 666 0 666 532 0 532ZM0 651 666 651 666 950 0 950Z"},
    {"id":"brown","name":"棕色外套","box":[465,165,129,173],"owner":"selma","kind":"body","fit":[292,505,1,1],"keep":"M0 0 666 0 666 532 0 532ZM0 662 666 662 666 950 0 950Z"},
    {"id":"apron","name":"红围裙与长靴","box":[130,547,141,286],"owner":"selma","kind":"full","fit":[295,489,1,1]},
    {"id":"gold","name":"绣边裙装","box":[449,541,156,290],"owner":"selma","kind":"full","fit":[282,506,1,1]},
    {"id":"bonnet","name":"系带帽","box":[296,293,107,70],"owner":"selma","kind":"head","fit":[304,425,1,1]},
    {"id":"cap","name":"红色花帽","box":[125,388,101,89],"owner":"selma","kind":"head","fit":[307,421,1,1]},
    {"id":"blue","name":"蓝色绣帽","box":[477,405,102,60],"owner":"selma","kind":"head","fit":[306,411,1,1]},
    {"id":"spray","name":"花枝","box":[416,371,37,62],"kind":"prop"},
    {"id":"flower","name":"鲜花","box":[252,487,32,50],"kind":"prop"},
    {"id":"flag","name":"原页旗帜","box":[272,100,171,157],"kind":"prop"}
  ]},
  2:{displayLook:["black","hat"],pieces:[
    {"id":"manuel","name":"曼努埃尔","box":[157,229,71,223],"kind":"person","neck":277,"legs":335,"note":[169,121,58,27],"caption":"Manuel from Mexico"},
    {"id":"plaid","name":"格纹外套","box":[64,99,74,103],"owner":"manuel","kind":"body","fit":[157,263,1,1],"keep":"M0 0 371 0 371 284 0 284ZM0 328 371 328 371 529 0 529Z"},
    {"id":"green","name":"绿背心","box":[252,100,71,100],"owner":"manuel","kind":"body","fit":[160,269,1,1],"keep":"M0 0 371 0 371 284 0 284ZM0 328 371 328 371 529 0 529Z"},
    {"id":"bull","name":"黄红条纹衣装","box":[57,283,87,183],"owner":"manuel","kind":"full","fit":[157,268,1,1]},
    {"id":"black","name":"黑色套装","box":[243,282,78,185],"owner":"manuel","kind":"full","fit":[159,267,1,1]},
    {"id":"white","name":"浅色帽","box":[170,170,53,30],"owner":"manuel","kind":"head","fit":[172,219,1,1]},
    {"id":"yellow","name":"宽檐帽","box":[59,225,88,44],"owner":"manuel","kind":"head","fit":[147,209,1,1]},
    {"id":"hat","name":"黑色宽檐帽","box":[247,214,64,49],"owner":"manuel","kind":"head","fit":[167,211,1,1]},
    {"id":"flag","name":"原页旗帜","box":[143,53,96,87],"kind":"prop"}
  ]},
  3:{displayLook:["parasol","hair"],pieces:[
    {"id":"matsue","name":"松江","box":[135,216,66,211],"kind":"person","neck":271,"legs":355,"note":[140,91,70,31],"caption":"Matsue from Japan"},
    {"id":"blue","name":"蓝衣格纹裙","box":[32,83,79,137],"owner":"matsue","kind":"body","fit":[126,257,1,1],"keep":"M0 0 342 0 342 278 0 278ZM0 348 342 348 342 488 0 488Z"},
    {"id":"green","name":"绿色外套","box":[228,80,80,101],"owner":"matsue","kind":"body","fit":[129,259,1,1],"keep":"M0 0 342 0 342 278 0 278ZM0 348 342 348 342 488 0 488Z"},
    {"id":"doll","name":"抱玩偶的和服","box":[38,268,79,171],"owner":"matsue","kind":"full","fit":[133,260,1,1]},
    {"id":"parasol","name":"持伞的和服","box":[217,278,111,170],"owner":"matsue","kind":"full","fit":[124,249,1,1]},
    {"id":"hat","name":"绿色帽子","box":[137,128,57,94],"owner":"matsue","kind":"head","fit":[142,192,1,1]},
    {"id":"hair","name":"发髻与花饰","box":[234,225,51,48],"owner":"matsue","kind":"head","fit":[144,199,1,1]},
    {"id":"flower","name":"黄色花饰","box":[70,219,44,40],"owner":"matsue","kind":"head","fit":[148,206,1,1]},
    {"id":"flag","name":"原页旗帜","box":[118,24,100,86],"kind":"prop"}
  ]},
  4:{displayLook:["wrap","red","tiny","tinyhat"],pieces:[
    {"id":"eileen","name":"艾琳","box":[272,412,118,413],"kind":"person","neck":501,"legs":672,"note":[278,186,112,50],"caption":"Eileen from Ireland"},
    {"id":"pink","name":"粉紫裙装","box":[79,181,136,192],"owner":"eileen","kind":"body","fit":[258,487,1,1],"keep":"M0 0 698 0 698 514 0 514ZM0 658 698 658 698 995 0 995Z"},
    {"id":"coat","name":"毛边外套","box":[429,160,150,193],"owner":"eileen","kind":"body","fit":[256,493,1,1],"keep":"M0 0 698 0 698 514 0 514ZM0 658 698 658 698 995 0 995Z"},
    {"id":"wrap","name":"格纹披肩与绿裙","box":[70,547,144,327],"owner":"eileen","kind":"full","fit":[256,490,1,1]},
    {"id":"apron","name":"黄裙与白围裙","box":[446,533,142,188],"owner":"eileen","kind":"body","fit":[262,487,1,1],"keep":"M0 0 698 0 698 514 0 514ZM0 658 698 658 698 995 0 995Z"},
    {"id":"red","name":"红帽","box":[265,289,115,77],"owner":"eileen","kind":"head","fit":[276,392,1,1]},
    {"id":"white","name":"白帽","box":[92,410,118,68],"owner":"eileen","kind":"head","fit":[274,379,1,1]},
    {"id":"yellow","name":"黄色系带帽","box":[440,383,140,151],"owner":"eileen","kind":"head","fit":[258,379,1,1]},
    {"id":"doll","name":"小玩偶","box":[492,736,49,146],"kind":"person","toy":true,"neck":770,"legs":827},
    {"id":"tiny","name":"小玩偶的红裙","box":[397,755,72,76],"owner":"doll","kind":"body","fit":[480,755,1,1],"keep":"M0 0 698 0 698 783 0 783ZM0 814 698 814 698 995 0 995Z"},
    {"id":"tinyhat","name":"小玩偶的红帽","box":[553,777,62,48],"owner":"doll","kind":"head","fit":[483,735,1,1]},
    {"id":"shamrock","name":"三叶草","box":[37,798,42,59],"kind":"prop"},
    {"id":"flag","name":"原页旗帜","box":[230,48,190,171],"kind":"prop"}
  ]},
  5:{displayLook:["stick","feather"],pieces:[
    {"id":"angelo","name":"安杰洛","box":[164,222,71,220],"kind":"person","neck":273,"legs":339,"note":[169,120,57,26],"caption":"Angelo from Italy"},
    {"id":"green","name":"绿上衣与格纹短裤","box":[66,99,75,101],"owner":"angelo","kind":"body","fit":[162,259,1,1],"keep":"M0 0 371 0 371 280 0 280ZM0 332 371 332 371 529 0 529Z"},
    {"id":"blue","name":"深蓝外套","box":[256,92,79,107],"owner":"angelo","kind":"body","fit":[160,263,1,1],"keep":"M0 0 371 0 371 280 0 280ZM0 332 371 332 371 529 0 529Z"},
    {"id":"stick","name":"红背心与长杖","box":[52,280,112,177],"owner":"angelo","kind":"full","fit":[150,264,1,1]},
    {"id":"red","name":"红衣短裤","box":[252,278,84,177],"owner":"angelo","kind":"full","fit":[160,261,1,1]},
    {"id":"straw","name":"宽檐草帽","box":[177,153,62,35],"owner":"angelo","kind":"head","fit":[169,210,1,1]},
    {"id":"navy","name":"蓝帽","box":[136,199,39,40],"owner":"angelo","kind":"head","fit":[178,206,1,1]},
    {"id":"feather","name":"红羽帽","box":[76,225,45,48],"owner":"angelo","kind":"head","fit":[176,211,1,1]},
    {"id":"rim","name":"红色宽檐帽","box":[253,218,75,34],"owner":"angelo","kind":"head","fit":[163,215,1,1]},
    {"id":"flag","name":"原页旗帜","box":[143,51,96,85],"kind":"prop"}
  ]},
  6:{displayLook:["blue","braid"],pieces:[
    {"id":"sonia","name":"索尼娅","box":[144,218,66,214],"kind":"person","neck":268,"legs":356,"note":[163,165,45,31],"caption":"Sonia from Russia"},
    {"id":"pink","name":"粉裙","box":[45,48,75,107],"owner":"sonia","kind":"body","fit":[133,259,1,1],"keep":"M0 0 342 0 342 274 0 274ZM0 349 342 349 342 488 0 488Z"},
    {"id":"coat","name":"绿外套","box":[239,50,72,98],"owner":"sonia","kind":"body","fit":[139,257,1,1],"keep":"M0 0 342 0 342 274 0 274ZM0 346 342 346 342 488 0 488Z"},
    {"id":"blue","name":"蓝裙与绣花围裙","box":[42,283,80,171],"owner":"sonia","kind":"full","fit":[135,260,1,1]},
    {"id":"wrap","name":"棕披肩与红裙","box":[231,282,78,171],"owner":"sonia","kind":"full","fit":[131,258,1,1]},
    {"id":"pinkhat","name":"花饰宽檐帽","box":[132,40,75,50],"owner":"sonia","kind":"head","fit":[134,192,1,1],"front":"M108 32 219 32 219 75 108 75Z"},
    {"id":"hat","name":"绿帽橙檐","box":[168,102,57,47],"owner":"sonia","kind":"head","fit":[147,193,1,1],"front":"M150 96 238 96 238 133 150 133Z"},
    {"id":"braid","name":"头冠与双辫","box":[40,178,59,78],"owner":"sonia","kind":"head","fit":[138,203,1,1]},
    {"id":"scarf","name":"系带头巾","box":[221,173,49,73],"holes":["M237 205 245 192 255 196 262 207 253 220 240 221Z"],"owner":"sonia","kind":"head","fit":[148,207,1,1]},
    {"id":"little","name":"小玩偶","box":[122,146,31,64],"kind":"prop"},
    {"id":"flag","name":"原页旗帜","box":[123,34,91,54],"kind":"prop"}
  ]},
  7:{displayLook:["cane","green"],pieces:[
    {"id":"franz","name":"弗朗茨","box":[141,207,68,216],"kind":"person","neck":255,"legs":340,"note":[134,92,84,29],"caption":"Franz from Switzerland"},
    {"id":"cape","name":"蓝披肩","box":[44,79,81,99],"owner":"franz","kind":"body","fit":[136,242,1,1],"keep":"M0 0 340 0 340 261 0 261ZM0 333 340 333 340 485 0 485Z"},
    {"id":"coat","name":"棕色外套","box":[236,77,77,137],"owner":"franz","kind":"body","fit":[136,243,1,1],"keep":"M0 0 340 0 340 261 0 261ZM0 334 340 334 340 485 0 485Z"},
    {"id":"cane","name":"背带短裤与手杖","box":[17,265,110,173],"owner":"franz","kind":"full","fit":[109,246,1,1]},
    {"id":"blue","name":"蓝外套与短裤","box":[232,271,81,176],"owner":"franz","kind":"full","fit":[134,245,1,1]},
    {"id":"hat","name":"棕色毡帽","box":[147,141,53,41],"owner":"franz","kind":"head","fit":[150,192,1,1]},
    {"id":"green","name":"羽饰帽","box":[54,188,50,48],"owner":"franz","kind":"head","fit":[150,187,1,1]},
    {"id":"cap","name":"蓝帽","box":[250,209,51,27],"owner":"franz","kind":"head","fit":[149,202,1,1]},
    {"id":"flag","name":"原页旗帜","box":[126,19,100,84],"kind":"prop"}
  ]},
  8:{displayLook:["kilt","feather"],pieces:[
    {"id":"keith","name":"基思","box":[135,188,66,236],"kind":"person","neck":242,"legs":343,"note":[145,97,62,31],"caption":"Keith from Scotland","shoeMasks":{"rightShoe":"M124 349 167 349 167 438 124 438Z","leftShoe":"M167 349 208 349 208 438 167 438Z"}},
    {"id":"coat","name":"褐色呢外套","box":[35,96,80,111],"owner":"keith","kind":"body","fit":[128,227,1,1],"keep":"M0 0 341 0 341 248 0 248ZM0 330 341 330 341 486 0 486Z"},
    {"id":"shirt","name":"黄色衬衫与短裤","box":[234,92,79,112],"owner":"keith","kind":"body","fit":[130,227,1,1],"keep":"M0 0 341 0 341 248 0 248ZM0 330 341 330 341 486 0 486Z"},
    {"id":"kilt","name":"红格裙与披肩","box":[36,264,88,187],"owner":"keith","kind":"full","fit":[132,229,1,1]},
    {"id":"dark","name":"深色外套与格裙","box":[226,324,78,130],"owner":"keith","kind":"body","fit":[133,233,1,1],"keep":"M0 0 341 0 341 248 0 248ZM0 337 341 337 341 486 0 486Z"},
    {"id":"beige","name":"棕色帽","box":[144,132,63,42],"owner":"keith","kind":"head","fit":[139,176,1,1]},
    {"id":"feather","name":"羽饰帽","box":[236,218,61,47],"owner":"keith","kind":"head","fit":[140,176,1,1]},
    {"id":"boot1","name":"黑袜与鞋","box":[213,252,19,71],"owner":"keith","kind":"shoe","side":"right","fit":[145,359,1,1]},
    {"id":"boot2","name":"黑袜与鞋","box":[301,258,22,69],"owner":"keith","kind":"shoe","side":"left","fit":[170,360,1,1]},
    {"id":"flag","name":"原页旗帜","box":[123,25,103,93],"kind":"prop"}
  ]},
  9:{displayLook:["blue","ribbon"],pieces:[
    {"id":"sigrid","name":"西格丽德","box":[161,210,67,220],"kind":"person","neck":262,"legs":348,"note":[163,129,56,29],"caption":"Sigrid from Norway"},
    {"id":"red","name":"红裙","box":[59,109,77,98],"owner":"sigrid","kind":"body","fit":[155,252,1,1],"keep":"M0 0 371 0 371 269 0 269ZM0 341 371 341 371 529 0 529Z"},
    {"id":"plaid","name":"格纹外套","box":[241,107,73,107],"owner":"sigrid","kind":"body","fit":[158,249,1,1],"keep":"M0 0 371 0 371 269 0 269ZM0 341 371 341 371 529 0 529Z"},
    {"id":"green","name":"绿裙与蓝围裙","box":[61,298,87,180],"owner":"sigrid","kind":"full","fit":[151,250,1,1]},
    {"id":"blue","name":"蓝裙与红边","box":[242,298,88,178],"owner":"sigrid","kind":"full","fit":[150,250,1,1]},
    {"id":"brown","name":"棕色帽","box":[165,157,58,50],"owner":"sigrid","kind":"head","fit":[159,197,1,1]},
    {"id":"bonnet","name":"红帽","box":[73,236,58,59],"owner":"sigrid","kind":"head","fit":[163,208,1,1]},
    {"id":"ribbon","name":"红帽与缎带","box":[243,237,78,71],"owner":"sigrid","kind":"head","fit":[153,209,1,1]},
    {"id":"flag","name":"原页旗帜","box":[141,65,96,84],"kind":"prop"}
  ]},
  10:{displayLook:["pink","white"],pieces:[
    {"id":"cecile","name":"塞西尔","box":[120,194,70,223],"kind":"person","neck":241,"legs":339,"note":[130,84,57,32],"caption":"Cecile from France"},
    {"id":"doll","name":"抱玩偶的黄裙","box":[24,63,75,121],"owner":"cecile","kind":"body","fit":[114,231,1,1],"keep":"M0 0 315 0 315 247 0 247ZM0 333 315 333 315 449 0 449Z"},
    {"id":"blue","name":"蓝裙","box":[212,60,85,105],"owner":"cecile","kind":"body","fit":[112,229,1,1],"keep":"M0 0 315 0 315 247 0 247ZM0 326 315 326 315 449 0 449Z"},
    {"id":"pink","name":"粉色围裙","box":[23,252,76,182],"owner":"cecile","kind":"full","fit":[115,231,1,1]},
    {"id":"green","name":"深绿外套与格裙","box":[211,247,80,187],"owner":"cecile","kind":"full","fit":[112,231,1,1]},
    {"id":"hat","name":"蓝色花帽","box":[132,123,59,51],"owner":"cecile","kind":"head","fit":[126,169,1,1]},
    {"id":"cap","name":"绿色帽","box":[222,181,54,39],"owner":"cecile","kind":"head","fit":[126,182,1,1]},
    {"id":"white","name":"羽饰帽","box":[16,205,84,31],"owner":"cecile","kind":"head","fit":[113,188,1,1]},
    {"id":"flag","name":"原页旗帜","box":[106,13,100,92],"kind":"prop"}
  ]},
  11:{displayLook:["apron","white","brown","cap"],pieces:[
    {"id":"mina","name":"米娜","box":[102,212,45,135],"kind":"person","neck":243,"legs":295,"note":[113,99,88,22],"caption":"Mina and Hendrick from Holland"},
    {"id":"hendrick","name":"亨德里克","box":[152,191,47,155],"kind":"person","neck":223,"legs":287,"note":[113,99,88,22],"caption":"Mina and Hendrick from Holland"},
    {"id":"apron","name":"蓝裙与白围裙","box":[53,103,52,109],"owner":"mina","kind":"full","fit":[106,231,1,1]},
    {"id":"red","name":"红衣与蓝领","box":[123,131,46,76],"owner":"mina","kind":"body","fit":[109,234,1,1],"keep":"M0 0 289 0 289 248 0 248ZM0 289 289 289 289 412 0 412Z"},
    {"id":"orange","name":"橙色上衣与格裤","box":[207,104,55,92],"owner":"hendrick","kind":"body","fit":[147,214,1,1],"keep":"M0 0 289 0 289 228 0 228ZM0 282 289 282 289 412 0 412Z"},
    {"id":"pink","name":"粉裙与白罩衫","box":[51,262,54,106],"owner":"mina","kind":"full","fit":[105,234,1,1]},
    {"id":"brown","name":"棕衣绿裤","box":[207,241,53,127],"owner":"hendrick","kind":"full","fit":[148,213,1,1]},
    {"id":"blue","name":"蓝色系带帽","box":[43,64,38,51],"owner":"mina","kind":"head","fit":[113,200,1,1]},
    {"id":"white","name":"白色翼帽","box":[55,215,44,30],"owner":"mina","kind":"head","fit":[111,203,1,1]},
    {"id":"hat","name":"棕色帽","box":[210,198,41,32],"owner":"hendrick","kind":"head","fit":[153,183,1,1]},
    {"id":"cap","name":"浅色格帽","box":[225,60,38,21],"owner":"hendrick","kind":"head","fit":[157,185,1,1]},
    {"id":"flag","name":"原页旗帜","box":[120,45,72,52],"kind":"prop"}
  ]},
  12:{displayLook:["green","bow"],pieces:[
    {"id":"carlotta","name":"卡洛塔","box":[128,181,50,168],"kind":"person","neck":220,"legs":291,"note":[127,98,56,23],"caption":"Carlotta from Germany"},
    {"id":"orange","name":"橙裙","box":[50,74,54,78],"owner":"carlotta","kind":"body","fit":[125,209,1,1],"keep":"M0 0 289 0 289 226 0 226ZM0 280 289 280 289 412 0 412Z"},
    {"id":"purple","name":"紫色外套","box":[200,72,58,80],"owner":"carlotta","kind":"body","fit":[120,211,1,1],"keep":"M0 0 289 0 289 226 0 226ZM0 283 289 283 289 412 0 412Z"},
    {"id":"green","name":"绿色背带裙","box":[38,226,74,133],"owner":"carlotta","kind":"full","fit":[115,207,1,1]},
    {"id":"apron","name":"绣花背心与围裙","box":[197,226,68,135],"owner":"carlotta","kind":"full","fit":[117,206,1,1]},
    {"id":"bonnet","name":"蝴蝶结帽","box":[122,128,51,51],"owner":"carlotta","kind":"head","fit":[119,173,1,1]},
    {"id":"bow","name":"黑色大蝴蝶结","box":[49,170,56,61],"owner":"carlotta","kind":"head","fit":[122,167,1,1]},
    {"id":"cap","name":"紫色尖顶帽","box":[203,159,48,54],"owner":"carlotta","kind":"head","fit":[124,166,1,1]},
    {"id":"flag","name":"原页旗帜","box":[112,45,77,66],"kind":"prop"}
  ]}
};

export function littlePlates(plate){
  return little.entries.map(row=>{
    const {plate:id,title,original,number,height,...info}=row;
    const {pieces,displayLook}=data[number];
    return plate(id,title,original,height,pieces.map(p=>({
      tabs:[],holes:[],note:null,caption:'',owner:null,fit:null,
      ...p,path:unpackPath(ink[number][p.id])
    })),{...info,displayLook,credit:'Pinterest'});
  });
}
