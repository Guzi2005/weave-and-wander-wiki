import {costumePlate} from './costume-plates.js';
import {little} from './sheet-albums.js';
import {unpackPath} from './ink-coordinates.js';
import {ink} from './lands-ink.js';

const data={
  1:{displayLook:["apron","cap"],pieces:[
    {"id":"selma","name":"塞尔玛","box":[305,437,110,360],"kind":"person","neck":520,"legs":695,"note":[313,223,94,48],"caption":"Selma from Sweden"},
    {"id":"rose","name":"玫红外套","box":[117,182,126,164],"owner":"selma","tabs":[[152,188,169,188,169,154,152,154],[198,188,215,188,215,154,198,154]],"kind":"body","fit":[292,503,1,1],"keep":"M0 0 666 0 666 532 0 532ZM0 651 666 651 666 950 0 950Z"},
    {"id":"brown","name":"棕色外套","box":[465,165,129,173],"owner":"selma","tabs":[[495,169,511,169,511,140,495,140],[549,171,566,171,566,142,549,142]],"kind":"body","fit":[292,505,1,1],"keep":"M0 0 666 0 666 532 0 532ZM0 662 666 662 666 950 0 950Z"},
    {"id":"apron","name":"红围裙与长靴","box":[130,547,141,286],"owner":"selma","tabs":[[167,551,184,551,184,511,167,511],[207,551,223,551,225,516,209,516]],"kind":"full","fit":[295,489,1,1]},
    {"id":"gold","name":"绣边裙装","box":[449,541,156,290],"owner":"selma","tabs":[[486,547,503,547,503,501,486,501],[547,547,564,547,564,505,547,505]],"kind":"full","fit":[282,506,1,1]},
    {"id":"bonnet","name":"系带帽","box":[296,293,107,70],"owner":"selma","kind":"head","fit":[304,425,1,1]},
    {"id":"cap","name":"红色花帽","box":[125,388,101,89],"owner":"selma","kind":"head","fit":[307,421,1,1]},
    {"id":"blue","name":"蓝色绣帽","box":[477,405,102,60],"owner":"selma","kind":"head","fit":[306,411,1,1]},
    {"id":"spray","name":"花枝","box":[416,371,37,62],"kind":"prop"},
    {"id":"flower","name":"鲜花","box":[252,487,32,50],"kind":"prop"},
    {"id":"flag","name":"原页旗帜","box":[272,100,171,157],"kind":"prop"}
  ]},
  2:{displayLook:["black","hat"],pieces:[
    {"id":"manuel","name":"曼努埃尔","box":[157,229,71,223],"kind":"person","neck":277,"legs":335,"note":[169,121,58,27],"caption":"Manuel from Mexico"},
    {"id":"plaid","name":"格纹外套","box":[64,99,74,103],"owner":"manuel","tabs":[[83,102,92,102,92,84,83,84],[112,102,121,102,121,84,112,84]],"kind":"body","fit":[157,263,1,1],"keep":"M0 0 371 0 371 284 0 284ZM0 328 371 328 371 529 0 529Z"},
    {"id":"green","name":"绿背心","box":[252,100,71,100],"owner":"manuel","tabs":[[273,102,282,102,282,85,273,85],[300,102,309,102,309,86,300,86]],"kind":"body","fit":[160,269,1,1],"keep":"M0 0 371 0 371 284 0 284ZM0 328 371 328 371 529 0 529Z"},
    {"id":"bull","name":"黄红条纹衣装","box":[57,283,87,183],"owner":"manuel","tabs":[[81,288,91,288,85,270,76,270],[108,287,117,287,119,266,109,266]],"kind":"full","fit":[157,268,1,1]},
    {"id":"black","name":"黑色套装","box":[243,282,78,185],"owner":"manuel","tabs":[[265,285,274,285,270,266,260,266],[291,285,300,285,303,266,294,266]],"kind":"full","fit":[159,267,1,1]},
    {"id":"white","name":"浅色帽","box":[170,170,53,30],"owner":"manuel","kind":"head","fit":[172,219,1,1]},
    {"id":"yellow","name":"宽檐帽","box":[59,225,88,44],"owner":"manuel","kind":"head","fit":[147,209,1,1]},
    {"id":"hat","name":"黑色宽檐帽","box":[247,214,64,49],"owner":"manuel","kind":"head","fit":[167,211,1,1]},
    {"id":"flag","name":"原页旗帜","box":[143,53,96,87],"kind":"prop"}
  ]},
  4:{displayLook:["wrap","red","tiny","tinyhat"],pieces:[
    {"id":"eileen","name":"艾琳","box":[272,412,118,411],"kind":"person","neck":501,"legs":672,"note":[278,186,112,50],"caption":"Eileen from Ireland"},
    {"id":"pink","name":"粉紫裙装","box":[79,181,136,192],"owner":"eileen","tabs":[[107,184,125,184,120,151,103,151],[175,184,193,184,193,149,175,149]],"kind":"body","fit":[258,487,1,1],"keep":"M0 0 698 0 698 514 0 514ZM0 658 698 658 698 995 0 995Z"},
    {"id":"coat","name":"毛边外套","box":[429,160,150,193],"owner":"eileen","tabs":[[470,164,488,164,481,125,464,125],[538,177,556,177,573,142,556,142]],"kind":"body","fit":[256,493,1,1],"keep":"M0 0 698 0 698 514 0 514ZM0 658 698 658 698 995 0 995Z"},
    {"id":"wrap","name":"格纹披肩与绿裙","box":[70,547,144,327],"owner":"eileen","tabs":[[105,549,123,549,112,514,94,514],[173,551,190,551,193,518,175,518]],"kind":"full","fit":[256,490,1,1]},
    {"id":"apron","name":"黄裙与白围裙","box":[446,533,142,188],"owner":"eileen","tabs":[[481,534,499,534,494,505,477,505],[538,534,556,534,556,510,538,510]],"kind":"body","fit":[262,487,1,1],"keep":"M0 0 698 0 698 514 0 514ZM0 658 698 658 698 995 0 995Z"},
    {"id":"red","name":"红帽","box":[265,289,115,77],"owner":"eileen","kind":"head","fit":[276,392,1,1]},
    {"id":"white","name":"白帽","box":[92,410,118,68],"owner":"eileen","kind":"head","fit":[274,379,1,1]},
    {"id":"yellow","name":"黄色系带帽","box":[440,383,140,151],"owner":"eileen","kind":"head","fit":[258,379,1,1]},
    {"id":"doll","name":"小玩偶","box":[492,736,49,146],"kind":"person","toy":true,"neck":770,"legs":827},
    {"id":"tiny","name":"小玩偶的红裙","box":[396,757,72,75],"owner":"doll","tabs":[[409,763,418,763,407,746,398,746],[446,761,455,761,453,750,444,750]],"kind":"body","fit":[479,775,1,1],"keep":"M0 0 698 0 698 788 0 788ZM0 814 698 814 698 995 0 995Z"},
    {"id":"tinyhat","name":"小玩偶的红帽","box":[553,777,60,76],"holes":["M569 807 575 794 584 792 595 796 599 807 597 812 580 812 575 818 569 816Z"],"owner":"doll","tabs":[[580,777,588,777,580,757,571,757]],"kind":"head","fit":[487,731,1,1]},
    {"id":"shamrock","name":"三叶草","box":[37,798,42,59],"kind":"prop"},
    {"id":"flag","name":"原页旗帜","box":[230,48,190,171],"kind":"prop"}
  ]},
  5:{displayLook:["stick","feather"],pieces:[
    {"id":"angelo","name":"安杰洛","box":[164,222,71,220],"kind":"person","neck":273,"legs":339,"note":[169,120,57,26],"caption":"Angelo from Italy"},
    {"id":"green","name":"绿上衣与格纹短裤","box":[66,99,75,101],"owner":"angelo","tabs":[[83,103,92,103,90,84,80,84],[114,103,123,103,123,85,114,85]],"kind":"body","fit":[162,259,1,1],"keep":"M0 0 371 0 371 280 0 280ZM0 332 371 332 371 529 0 529Z"},
    {"id":"blue","name":"深蓝外套","box":[256,92,79,107],"owner":"angelo","tabs":[[278,95,287,95,282,76,273,76],[302,95,312,95,313,76,303,76]],"kind":"body","fit":[160,263,1,1],"keep":"M0 0 371 0 371 280 0 280ZM0 332 371 332 371 529 0 529Z"},
    {"id":"stick","name":"红背心与长杖","box":[52,280,112,177],"owner":"angelo","tabs":[[81,285,91,285,87,272,78,272],[112,285,121,285,122,266,113,266]],"kind":"full","fit":[150,264,1,1]},
    {"id":"red","name":"红衣短裤","box":[252,278,84,177],"owner":"angelo","tabs":[[278,284,287,284,282,265,273,265],[306,281,315,281,316,263,307,263]],"kind":"full","fit":[160,261,1,1]},
    {"id":"straw","name":"宽檐草帽","box":[177,153,62,35],"owner":"angelo","kind":"head","fit":[169,210,1,1]},
    {"id":"navy","name":"蓝帽","box":[136,199,39,40],"owner":"angelo","kind":"head","fit":[178,206,1,1]},
    {"id":"feather","name":"红羽帽","box":[76,225,45,48],"owner":"angelo","kind":"head","fit":[176,211,1,1]},
    {"id":"rim","name":"红色宽檐帽","box":[253,218,75,34],"owner":"angelo","kind":"head","fit":[163,215,1,1]},
    {"id":"flag","name":"原页旗帜","box":[143,51,96,85],"kind":"prop"}
  ]},
  6:{displayLook:["blue","braid"],pieces:[
    {"id":"sonia","name":"索尼娅","box":[144,218,66,214],"kind":"person","neck":268,"legs":356,"note":[163,165,45,31],"caption":"Sonia from Russia"},
    {"id":"pink","name":"粉裙","box":[45,48,75,107],"owner":"sonia","tabs":[[61,51,70,51,65,35,57,35],[93,51,102,51,103,34,94,34]],"kind":"body","fit":[133,259,1,1],"keep":"M0 0 342 0 342 274 0 274ZM0 349 342 349 342 488 0 488Z"},
    {"id":"coat","name":"绿外套","box":[239,50,72,98],"owner":"sonia","tabs":[[255,53,264,53,258,38,250,38],[285,53,294,53,297,36,288,36]],"kind":"body","fit":[139,257,1,1],"keep":"M0 0 342 0 342 274 0 274ZM0 346 342 346 342 488 0 488Z"},
    {"id":"blue","name":"蓝裙与绣花围裙","box":[42,283,80,171],"owner":"sonia","tabs":[[59,289,68,289,65,274,57,274],[89,289,98,289,101,272,92,272]],"kind":"full","fit":[135,260,1,1]},
    {"id":"wrap","name":"棕披肩与红裙","box":[231,282,78,171],"owner":"sonia","tabs":[[245,284,254,284,248,269,239,269],[272,284,281,284,285,265,277,265]],"kind":"full","fit":[131,258,1,1]},
    {"id":"pinkhat","name":"花饰宽檐帽","box":[132,40,75,50],"owner":"sonia","kind":"head","fit":[134,192,1,1],"front":"M108 32 219 32 219 75 108 75Z"},
    {"id":"hat","name":"绿帽橙檐","box":[168,102,57,47],"owner":"sonia","kind":"head","fit":[147,193,1,1],"front":"M150 96 238 96 238 133 150 133Z"},
    {"id":"braid","name":"头冠与双辫","box":[40,178,59,78],"owner":"sonia","tabs":[[65,180,74,180,74,164,65,164]],"kind":"head","fit":[138,203,1,1]},
    {"id":"scarf","name":"系带头巾","box":[221,173,49,73],"holes":["M237 205 245 192 255 196 262 207 253 220 240 221Z"],"owner":"sonia","tabs":[[229,176,238,176,238,162,229,162]],"kind":"head","fit":[148,207,1,1]},
    {"id":"little","name":"小玩偶","box":[122,146,31,64],"kind":"prop"},
    {"id":"flag","name":"原页旗帜","box":[123,34,91,54],"kind":"prop"}
  ]},
  7:{displayLook:["cane","green"],pieces:[
    {"id":"franz","name":"弗朗茨","box":[141,207,68,216],"kind":"person","neck":255,"legs":340,"note":[134,92,84,29],"caption":"Franz from Switzerland"},
    {"id":"cape","name":"蓝披肩","box":[44,79,81,99],"owner":"franz","tabs":[[65,83,74,83,67,66,59,66],[94,83,102,83,111,64,102,64]],"kind":"body","fit":[136,242,1,1],"keep":"M0 0 340 0 340 261 0 261ZM0 333 340 333 340 485 0 485Z"},
    {"id":"coat","name":"棕色外套","box":[236,77,77,137],"owner":"franz","tabs":[[256,82,264,82,255,62,246,62],[286,82,294,82,298,63,290,63]],"kind":"body","fit":[136,243,1,1],"keep":"M0 0 340 0 340 261 0 261ZM0 334 340 334 340 485 0 485Z"},
    {"id":"cane","name":"背带短裤与手杖","box":[17,265,110,173],"owner":"franz","tabs":[[61,269,69,269,64,249,55,249],[92,269,100,269,103,247,95,247]],"kind":"full","fit":[109,246,1,1]},
    {"id":"blue","name":"蓝外套与短裤","box":[232,271,81,176],"owner":"franz","tabs":[[253,274,261,274,254,257,245,257],[286,274,294,274,303,258,294,258]],"kind":"full","fit":[134,245,1,1]},
    {"id":"hat","name":"棕色毡帽","box":[147,141,53,41],"owner":"franz","kind":"head","fit":[150,192,1,1]},
    {"id":"green","name":"羽饰帽","box":[54,188,50,48],"owner":"franz","kind":"head","fit":[150,187,1,1]},
    {"id":"cap","name":"蓝帽","box":[250,209,51,27],"owner":"franz","kind":"head","fit":[149,202,1,1]},
    {"id":"flag","name":"原页旗帜","box":[126,19,100,84],"kind":"prop"}
  ]},
  9:{displayLook:["blue","ribbon"],pieces:[
    {"id":"sigrid","name":"西格丽德","box":[161,210,67,220],"kind":"person","neck":262,"legs":348,"note":[163,129,56,29],"caption":"Sigrid from Norway"},
    {"id":"red","name":"红裙","box":[59,109,77,98],"owner":"sigrid","tabs":[[79,113,88,113,81,96,72,96],[102,113,112,113,114,94,105,94]],"kind":"body","fit":[155,252,1,1],"keep":"M0 0 371 0 371 269 0 269ZM0 341 371 341 371 529 0 529Z"},
    {"id":"plaid","name":"格纹外套","box":[241,107,73,107],"owner":"sigrid","tabs":[[263,112,272,112,267,95,258,95],[286,112,295,112,295,93,286,93]],"kind":"body","fit":[158,249,1,1],"keep":"M0 0 371 0 371 269 0 269ZM0 341 371 341 371 529 0 529Z"},
    {"id":"green","name":"绿裙与蓝围裙","box":[61,298,87,180],"owner":"sigrid","tabs":[[88,302,98,302,92,285,83,285],[112,302,121,302,123,286,114,286]],"kind":"full","fit":[151,250,1,1]},
    {"id":"blue","name":"蓝裙与红边","box":[242,298,88,178],"owner":"sigrid","tabs":[[267,303,277,303,273,293,264,293],[292,303,301,303,301,293,292,293]],"kind":"full","fit":[150,250,1,1]},
    {"id":"brown","name":"棕色帽","box":[165,157,58,50],"owner":"sigrid","kind":"head","fit":[159,197,1,1]},
    {"id":"bonnet","name":"红帽","box":[73,236,58,59],"owner":"sigrid","tabs":[[92,239,101,239,101,227,92,227]],"kind":"head","fit":[163,208,1,1]},
    {"id":"ribbon","name":"红帽与缎带","box":[243,237,78,71],"owner":"sigrid","kind":"head","fit":[153,209,1,1]},
    {"id":"flag","name":"原页旗帜","box":[141,65,96,84],"kind":"prop"}
  ]},
  10:{displayLook:["pink","white"],pieces:[
    {"id":"cecile","name":"塞西尔","box":[120,194,70,223],"kind":"person","neck":241,"legs":339,"note":[130,84,57,32],"caption":"Cecile from France"},
    {"id":"doll","name":"抱玩偶的黄裙","box":[24,63,75,121],"owner":"cecile","tabs":[[37,69,44,69,44,47,37,47],[73,69,81,69,81,46,73,46]],"kind":"body","fit":[114,231,1,1],"keep":"M0 0 315 0 315 247 0 247ZM0 333 315 333 315 449 0 449Z"},
    {"id":"blue","name":"蓝裙","box":[212,60,85,105],"owner":"cecile","tabs":[[234,64,242,64,242,40,234,40],[267,64,275,64,275,41,267,41]],"kind":"body","fit":[112,229,1,1],"keep":"M0 0 315 0 315 247 0 247ZM0 326 315 326 315 449 0 449Z"},
    {"id":"pink","name":"粉色围裙","box":[23,252,76,182],"owner":"cecile","tabs":[[37,258,44,258,44,236,37,236],[74,258,82,258,82,236,74,236]],"kind":"full","fit":[115,231,1,1]},
    {"id":"green","name":"深绿外套与格裙","box":[211,247,80,187],"owner":"cecile","tabs":[[232,252,240,252,239,230,231,230],[267,252,275,252,275,230,267,230]],"kind":"full","fit":[112,231,1,1]},
    {"id":"hat","name":"蓝色花帽","box":[132,123,59,51],"owner":"cecile","kind":"head","fit":[126,169,1,1]},
    {"id":"cap","name":"绿色帽","box":[222,181,54,39],"owner":"cecile","kind":"head","fit":[126,182,1,1]},
    {"id":"white","name":"羽饰帽","box":[16,205,84,31],"owner":"cecile","kind":"head","fit":[113,188,1,1]},
    {"id":"flag","name":"原页旗帜","box":[106,13,100,92],"kind":"prop"}
  ]},
  11:{displayLook:["apron","white","brown","cap"],pieces:[
    {"id":"mina","name":"米娜","box":[102,212,45,135],"kind":"person","neck":243,"legs":295,"note":[113,99,88,22],"caption":"Mina and Hendrick from Holland"},
    {"id":"hendrick","name":"亨德里克","box":[152,191,47,155],"kind":"person","neck":223,"legs":287,"note":[113,99,88,22],"caption":"Mina and Hendrick from Holland"},
    {"id":"apron","name":"蓝裙与白围裙","box":[53,103,52,109],"owner":"mina","tabs":[[68,108,76,108,70,93,62,93],[83,108,92,108,96,94,88,94]],"kind":"full","fit":[106,231,1,1]},
    {"id":"red","name":"红衣与蓝领","box":[123,131,46,76],"owner":"mina","tabs":[[135,135,143,135,140,122,131,122],[153,135,161,135,165,122,157,122]],"kind":"body","fit":[109,234,1,1],"keep":"M0 0 289 0 289 248 0 248ZM0 289 289 289 289 412 0 412Z"},
    {"id":"orange","name":"橙色上衣与格裤","box":[207,104,55,92],"owner":"hendrick","tabs":[[223,104,231,104,229,91,221,91],[243,104,251,104,255,91,247,91]],"kind":"body","fit":[147,214,1,1],"keep":"M0 0 289 0 289 228 0 228ZM0 282 289 282 289 412 0 412Z"},
    {"id":"pink","name":"粉裙与白罩衫","box":[51,262,54,106],"owner":"mina","tabs":[[65,263,73,263,72,248,63,248],[85,263,93,263,94,248,86,248]],"kind":"full","fit":[105,234,1,1]},
    {"id":"brown","name":"棕衣绿裤","box":[207,241,53,127],"owner":"hendrick","tabs":[[220,243,228,243,227,227,218,227],[238,243,247,243,247,227,238,227]],"kind":"full","fit":[148,213,1,1]},
    {"id":"blue","name":"蓝色系带帽","box":[43,64,38,51],"owner":"mina","kind":"head","fit":[113,200,1,1]},
    {"id":"white","name":"白色翼帽","box":[55,215,44,30],"owner":"mina","kind":"head","fit":[111,203,1,1]},
    {"id":"hat","name":"棕色帽","box":[210,198,41,32],"owner":"hendrick","kind":"head","fit":[153,183,1,1]},
    {"id":"cap","name":"浅色格帽","box":[225,60,38,21],"owner":"hendrick","kind":"head","fit":[157,185,1,1]},
    {"id":"flag","name":"原页旗帜","box":[120,45,72,52],"kind":"prop"}
  ]},
  12:{displayLook:["green","bow"],pieces:[
    {"id":"carlotta","name":"卡洛塔","box":[128,181,50,168],"kind":"person","neck":220,"legs":291,"note":[127,98,56,23],"caption":"Carlotta from Germany"},
    {"id":"orange","name":"橙裙","box":[50,74,54,78],"owner":"carlotta","tabs":[[61,76,68,76,68,60,61,60],[83,76,91,76,91,60,83,60]],"kind":"body","fit":[125,209,1,1],"keep":"M0 0 289 0 289 226 0 226ZM0 280 289 280 289 412 0 412Z"},
    {"id":"purple","name":"紫色外套","box":[200,72,58,80],"owner":"carlotta","tabs":[[218,75,225,75,221,61,214,61],[238,75,246,75,246,62,238,62]],"kind":"body","fit":[120,211,1,1],"keep":"M0 0 289 0 289 226 0 226ZM0 283 289 283 289 412 0 412Z"},
    {"id":"green","name":"绿色背带裙","box":[38,226,74,133],"owner":"carlotta","tabs":[[60,227,67,227,66,212,59,212],[84,227,92,227,92,212,84,212]],"kind":"full","fit":[115,207,1,1]},
    {"id":"apron","name":"绣花背心与围裙","box":[197,226,68,135],"owner":"carlotta","tabs":[[215,229,222,229,222,213,215,213],[243,229,250,229,250,213,243,213]],"kind":"full","fit":[117,206,1,1]},
    {"id":"bonnet","name":"蝴蝶结帽","box":[122,128,51,51],"owner":"carlotta","kind":"head","fit":[119,173,1,1]},
    {"id":"bow","name":"黑色大蝴蝶结","box":[49,170,56,61],"owner":"carlotta","kind":"head","fit":[122,167,1,1]},
    {"id":"cap","name":"紫色尖顶帽","box":[203,159,48,54],"owner":"carlotta","kind":"head","fit":[124,166,1,1]},
    {"id":"flag","name":"原页旗帜","box":[112,45,77,66],"kind":"prop"}
  ]}
};

export function littlePlates(plate){
  return little.entries.map(row=>{
    if(['lands-matsue','lands-keith'].includes(row.plate))return costumePlate(plate,row);
    const {plate:id,title,original,number,height,...info}=row;
    const {pieces,displayLook}=data[number];
    return plate(id,title,original,height,pieces.map(p=>({
      tabs:[],holes:[],note:null,caption:'',owner:null,fit:null,
      ...p,path:unpackPath(ink[number][p.id])
    })),{...info,displayLook,credit:'Pinterest'});
  });
}
