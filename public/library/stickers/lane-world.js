import {cuts} from './lane-outlines.js';

// Coordinates refer to the printed sheets at 680 px wide, except for the
// 574 px Japanese sheet. Neck anchors translate the paper without stretching it.
const box=path=>{
  const values=path.match(/[\d.]+/g).map(Number);
  const x=values.filter((_,i)=>!(i%2)),y=values.filter((_,i)=>i%2);
  const left=Math.min(...x),top=Math.min(...y);
  return [left,top,Math.max(...x)-left,Math.max(...y)-top];
};
const rect=(x,y,r,b)=>'M'+x+' '+y+'L'+r+' '+y+'L'+r+' '+b+'L'+x+' '+b+'Z';
function wardrobe(doll,wear,object){
  const models=new Map();
  function person(id,name,caption,note,path,x,y,half,legs){
    const bounds=box(path),[l,t,w,h]=bounds;
    const head=rect(l,t,l+w,y)+rect(x-half,y,x+half,y+36);
    models.set(id,{x,y,head,feet:rect(l,legs,l+w,t+h)});
    doll(id,name,caption,bounds,path,y+24,legs,{note});
  }
  function suit(owner,id,name,caption,note,path,cx,cy,tabs=[],options={}){
    const {x,y,head,feet}=models.get(owner);
    const bounds=box(path);
    const {full=false,show='',keep=head+(full?'':feet)+show,...extra}=options;
    wear(id,name,bounds,path,full?'full':'body',[bounds[0]+x-cx,bounds[1]+y-cy],
      {owner,caption,note,tabs,keep,...extra});
  }
  function hat(owner,id,name,caption,note,path,left,top,angle,front){
    wear(id,name,box(path),path,'head',[left,top],{owner,caption,note,angle,front,inferred:!note});
  }
  function prop(id,name,caption,note,path,holes=[]){
    object(id,name,box(path),path,holes,caption,note);
  }
  return {person,suit,hat,prop};
}

// Fold from the first edge. The displacement is measured outwards on the page.
const tab=(x,y,u,v,a,b)=>[x,y,u,v,u+a,v+b,x+a,y+b];
const sides=(x,y,r,z=y,h=23)=>[tab(x,y,x,y+h,-24,0),tab(r,z,r,z+h,24,0)];
const shoulders=(l,y,r,z=y,h=24,w=21)=>[tab(l,y+12,l+w,y,-16,-h),tab(r-w,z,r,z+12,16,-h)];
export function japan(...api){
  const {person,suit,prop}=wardrobe(...api);
  person('girl','日本女孩','',null,cuts.japan['girl'],360,348,10,525);
  person('boy','日本男孩','',null,cuts.japan['boy'],254,367,11,504);
  const inferred=true;
  suit('girl','green','绿色花纹和服','',null,cuts.japan['green'],293,100,
    [[265,111,284,99,273,79,254,90],[306,98,324,109,337,89,320,77],[249,146,244,165,225,165,225,146],[347,214,349,233,372,233,372,214]],{inferred,full:true});
  suit('girl','purple','紫色袴与浅色和服','',null,cuts.japan['purple'],456,98,
    [[431,108,449,98,438,77,419,88],[466,98,485,108,498,87,479,76],[502,161,505,181,529,178,526,158],[419,256,417,275,396,275,396,256]],{inferred});
  suit('girl','silver','银灰色花纹和服','',null,cuts.japan['silver'],480,319,
    [[454,331,472,320,461,300,443,311],[493,318,511,330,522,309,503,299],[446,470,444,489,421,488,422,469],[519,476,522,496,541,494,538,475]],{inferred});
  suit('girl','yellow','黄色花纹和服','',null,cuts.japan['yellow'],467,544,
    [[436,555,455,544,443,525,425,537],[477,543,495,554,507,535,489,525],[425,579,421,599,401,598,402,578],[508,718,508,737,529,737,529,719]],{inferred,full:true});
  suit('boy','blue','浅蓝色和服','',null,cuts.japan['blue'],107,99,
    [[81,111,99,99,87,79,69,88],[118,100,137,110,149,91,131,80]],{inferred});
  suit('boy','striped','深绿外衣与条纹袴','',null,cuts.japan['striped'],125,349,
    [[97,359,116,349,105,329,89,338],[136,350,153,358,164,338,146,328],[92,448,91,466,71,466,73,447],[163,443,164,462,184,461,183,442]],{inferred});
  suit('boy','rust','茶色外衣与袴','',null,cuts.japan['rust'],108,569,
    [[77,581,96,572,86,547,67,556],[117,569,136,579,149,557,130,547],[85,742,99,744,98,753,76,748],[124,741,136,737,137,746,125,749]],{inferred,full:true});
  suit('boy','floral','深色花纹外衣','',null,cuts.japan['floral'],300,573,
    [[270,586,289,575,278,552,260,563],[312,573,331,585,342,563,323,554],[273,746,286,750,282,757,264,752],[310,748,323,744,327,753,313,758]],{inferred,full:true});
  prop('lantern','圆灯笼','',null,'M159 130Q161 93 178 87L183 81Q191 62 195 82L201 86Q230 114 213 151L199 167L198 172L177 171L177 166Q159 158 159 130Z');
  prop('red','长灯笼','',null,'M356 96L369 89L376 77L380 78L385 89L399 94L402 165L389 176L367 176L356 166Z');
  prop('doll','小人偶','',null,cuts.japan['doll']);
  prop('bird','红色飞鸟','',null,cuts.japan['bird']);
}

export function norway(...api){
  const {person,suit,hat}=wardrobe(...api);
  person('girl','挪威女孩','',null,cuts.norway['girl'],260,555,10,691);
  person('boy','挪威男孩','',null,cuts.norway['boy'],507,558,10,685);
  person('nurse','保姆','',null,cuts.norway['nurse'],380,385,12,678);
  suit('nurse','festival','条纹节庆裙与挎包','Festival Dress',[104,147,62,14],cuts.norway['festival'],137,163,[[102,179,124,166,108,141,85,155],[152,162,177,177,193,150,167,134],[85,343,82,368,59,367,59,343],[196,304,202,330,223,330,223,304]]);
  suit('nurse','pink','粉色节日裙','A Holiday Costume',[95,630,87,14],cuts.norway['pink'],136,646,[[102,661,123,649,112,620,89,631],[149,645,174,660,189,632,165,617],[83,827,77,853,54,853,54,827],[213,887,218,914,245,914,245,887]]);
  suit('nurse','afternoon','条纹围裙午后装','Afternoon Dress',[538,148,75,15],cuts.norway['afternoon'],572,167,[...shoulders(536,168,613,163,29),...sides(507,396,640,351,24)]);
  hat('nurse','cone','尖顶帽','',null,cuts.norway['cone'],342,289,-9,'M65 490L150 490L150 560Q99 532 69 560Z');
  hat('nurse','round','红色圆帽','',null,cuts.norway['round'],341,308,-52,'M142 476L230 476L230 558L206 550Q201 483 149 508L143 508Z');
  suit('girl','daily','日常裙与白头巾','Girl’s Every-day Dress',[235,148,92,13],cuts.norway['daily'],278,216,[[247,229,262,218,246,191,224,204],[294,216,310,226,332,207,312,193],[271,160,293,160,293,136,271,136],[255,390,255,400,244,400,244,390],[303,381,304,392,314,392,314,380]],{face:true,full:true,holes:['M264 175Q279 168 294 172Q299 208 277 213Q259 208 264 175Z']});
  suit('girl','apron','节庆裙与白围裙','Girl’s Festival Dress',[292,759,87,14],cuts.norway['apron'],337,775,[[304,787,324,775,312,750,288,761],[350,774,369,787,383,767,357,752],[309,956,309,966,297,966,297,956],[353,943,354,954,366,954,366,943]],{full:true});
  suit('girl','red','红色宴会裙','Girl’s Party Dress',[424,814,78,14],cuts.norway['red'],462,829,[[429,841,449,829,439,804,416,815],[474,830,496,844,509,821,489,808],[418,936,414,957,394,957,394,936],[505,935,511,957,532,957,532,936]]);
  hat('girl','ribbon','垂带帽','',null,cuts.norway['ribbon'],226,478,0,'M208 773L289 773L286 818Q247 793 212 820Z');
  hat('girl','cap','红色小帽','',null,cuts.norway['cap'],233,483,34,'M437 461L503 461L498 481Q474 478 446 517L436 514Z');
  suit('boy','play','游戏装','Boy’s Play Suit',[576,543,69,13],cuts.norway['play'],612,559,[[578,572,600,558,584,534,562,549],[626,560,649,572,662,546,638,534],[582,726,582,737,570,737,570,726],[640,734,640,745,654,745,654,734]],{full:true});
  suit('boy','holiday','白外套与绣花短裤','Boy’s Holiday Suit',[407,148,77,14],cuts.norway['holiday'],448,167,[...shoulders(410,167,484,165,28),...sides(420,341,459,330,11)],{full:true});
  suit('boy','school','深色上学装','Boy’s School Suit',[564,812,77,13],cuts.norway['school'],603,830,[[567,844,590,830,577,805,552,817],[615,830,637,843,649,816,626,805],[569,958,569,978,546,978,546,958],[635,955,635,975,659,974,659,955]]);
}

export function germany(...api){
  const {person,suit,hat,prop}=wardrobe(...api);
  person('girl','德国女孩','Little German Girl',[322,723,82,14],cuts.germany['girl'],370,446,13,598);
  suit('girl','school','蓝色上学裙与风帽','School Dress',[79,490,63,14],cuts.germany['school'],116,211,[...shoulders(85,214,151,210,23,18),...sides(89,173,140,172,11),...sides(94,420,142,429,11)],{full:true,face:true,holes:['M100 166Q109 160 123 165Q139 202 114 211Q93 206 100 166Z']});
  suit('girl','garden','红色花园披风','For the Garden',[213,452,74,14],cuts.germany['garden'],252,272,shoulders(219,272,287,270));
  suit('girl','holiday','节日盛装','At Holiday Time',[378,156,75,14],cuts.germany['holiday'],416,174,[...shoulders(387,176,447,172),...sides(377,278,459,276)],{show:rect(337,467,389,583)});
  suit('girl','festival','绣花围裙节庆装','Festival Costume',[559,145,82,14],cuts.germany['festival'],599,164,[...shoulders(568,165,631,161),...sides(552,292,638,229)]);
  suit('girl','visiting','访客装','When Visiting',[160,505,69,16],cuts.germany['visiting'],195,526,[...shoulders(161,529,229,525),...sides(150,658,241,645)]);
  suit('girl','daily','日常罩裙','Every-Day Wear',[509,422,80,14],cuts.germany['daily'],550,444,[...shoulders(520,444,582,441),...sides(504,574,602,557)]);
  suit('girl','best','花披肩盛装','When “Dressed Up”',[79,772,94,15],cuts.germany['best'],125,792,[...shoulders(94,794,159,791),...sides(85,896,181,897)]);
  suit('girl','play','游戏裙','Play Dress',[429,769,59,15],cuts.germany['play'],454,795,shoulders(425,797,489,793));
  suit('girl','afternoon','午后裙与花篮','For Afternoon',[557,697,71,14],cuts.germany['afternoon'],592,720,[...shoulders(564,722,627,719),...sides(575,929,624,929,12)],{full:true});
  hat('girl','lace','蕾丝帽','',null,cuts.germany['lace'],332,366,14,'M45 541L125 542L124 597Q91 558 53 612L43 602Z');
  hat('girl','fan','扇形褶帽','',null,cuts.germany['fan'],329,362,-22,'M587 354L669 354L660 438Q634 368 588 400Z');
  hat('girl','straw','花饰草帽','',null,cuts.germany['straw'],323,366,7,'M219 135L314 136L310 160Q260 186 220 182Z');
  hat('girl','ribbon','黑缎垂带帽','',null,cuts.germany['ribbon'],324,357,3,'M420 623L521 623L519 667Q482 634 422 675Z');
  hat('girl','hood','红色风帽','',null,cuts.germany['hood'],321,338,-3,'M166 718L259 718L257 795Q224 728 178 793Z');
  prop('doll','玩偶','Her Doll',[263,776,49,14],cuts.germany['doll']);
}

export function austria(...api){
  const {person,suit,hat}=wardrobe(...api);
  person('girl','奥地利女孩','',null,cuts.austria['girl'],288,447,12,637);
  person('boy','奥地利男孩','',null,cuts.austria['boy'],436,423,12,602);
  suit('girl','sunday','红色短外套与条纹裙','Sunday Dress',[90,129,62,15],cuts.austria['sunday'],122,144,[...shoulders(84,146,163,145),...sides(66,296,176,295,27)]);
  suit('girl','work','工作裙与围裙','Work Dress',[271,134,60,15],cuts.austria['work'],302,146,[...shoulders(261,149,340,146),...sides(244,292,357,294,26)]);
  suit('girl','school','深蓝上学裙','For School',[92,403,55,14],cuts.austria['school'],120,418,[...shoulders(84,418,157,416),...sides(68,502,171,502)]);
  suit('girl','best','盛装与手提包','For Best Wear',[129,666,71,15],cuts.austria['best'],162,682,[...shoulders(126,682,201,681),...sides(139,940,184,936,12)],{full:true});
  hat('girl','school-hat','上学帽','Girl’s School Hat',[184,195,56,18],cuts.austria['school-hat'],258,338,29,'M179 116L256 116L248 152L182 194Z');
  hat('girl','sunday-hat','周日礼帽','Girl’s Sunday Hat',[193,439,62,20],cuts.austria['sunday-hat'],249,350,9,'M176 363L261 363L260 412Q218 401 175 438Z');
  hat('girl','best-hat','浅色礼帽','Girl’s Best Hat',[34,956,73,15],cuts.austria['best-hat'],257,350,17,'M37 884L104 884L105 941Q70 918 40 956Z');
  suit('boy','sunday-boy','周日长外衣','For Sundays',[556,642,63,14],cuts.austria['sunday-boy'],586,658,[...shoulders(552,663,624,658),...sides(559,938,618,968,12)],{full:true});
  suit('boy','sunday-suit','周日套装','Sunday Dress',[552,131,68,14],cuts.austria['sunday-suit'],586,147,[...shoulders(551,151,624,147),...sides(531,246,621,461,21)],{full:true});
  suit('boy','holiday','节庆装','Holiday Dress',[280,751,66,14],cuts.austria['holiday'],311,769,[...shoulders(274,772,353,766),...sides(269,936,351,943,27)]);
  suit('boy','uniform','上学套装','School Suit',[423,753,71,14],cuts.austria['uniform'],454,769,[...shoulders(421,773,491,769),...sides(411,929,497,932)]);
  suit('boy','jacket','上学外套','School Coat',[415,154,63,14],cuts.austria['jacket'],445,169,[...shoulders(408,171,485,168),...sides(387,260,508,246)],{keep:rect(369,350,505,766),holes:['M426 210L451 211L451 249L426 249Z']});
  hat('boy','top','周日礼帽','Boy’s Sunday Hat',[464,413,86,14],cuts.austria['top'],398,321,-17,'M460 336L555 336L548 413Q500 379 461 380Z');
  hat('boy','flat','上学帽','Boy’s School Hat',[532,588,83,15],cuts.austria['flat'],392,322,-39,'M540 509L644 509L642 595Q593 528 542 530Z');
  hat('boy','felt','节日帽','Boy’s Holiday Hat',[29,821,85,15],cuts.austria['felt'],406,304,66,'M29 711L103 711L88 751Q65 766 55 831L27 833Z');
}

export function italy(...api){
  const {person,suit,hat,prop}=wardrobe(...api);
  person('boy','意大利男孩','',null,cuts.italy['boy'],298,461,12,598);
  person('girl','意大利女孩','',null,cuts.italy['girl'],425,448,14,602);
  suit('boy','cloak','户外披风','Country Boy’s Outdoor Costume',[27,150,133,14],cuts.italy['cloak'],94,168,[...shoulders(58,169,129,167),...sides(99,405,119,405,11)],{full:true,holes:['M87 338L99 365L89 368Z']});
  suit('boy','city','城里男孩的节日装','City Boy’s Holiday Suit',[199,181,98,15],cuts.italy['city'],245,198,[...shoulders(215,198,280,198),...sides(216,336,279,335)]);
  suit('boy','daily','日常装','Every-Day Suit',[133,454,68,14],cuts.italy['daily'],166,472,[...shoulders(135,471,198,471),...sides(135,606,200,609)]);
  suit('boy','play','乡间游戏装','Country Boy’s Play Suit',[31,747,104,15],cuts.italy['play'],85,765,[...shoulders(48,766,120,763),...sides(94,999,112,999,10)],{full:true});
  hat('boy','country','乡间便帽','Country Boy’s Hat',[32,441,84,14],cuts.italy['country'],259,388,17,'M26 444L116 444L112 490Q90 463 33 501Z');
  hat('boy','straw','日常帽','Every-Day Hat',[31,592,71,15],cuts.italy['straw'],256,356,9,'M23 596L117 596L117 645Q89 623 23 666Z');
  hat('boy','red','游戏帽','Play Hat',[160,851,51,14],cuts.italy['red'],250,374,-33,'M136 855L225 855L220 935Q196 886 138 885Z');
  suit('girl','sunday','周日裙','For Sunday Wear',[376,152,75,15],cuts.italy['sunday'],413,168,shoulders(384,172,448,168));
  suit('girl','holiday','节日围裙装','Holiday Dress',[548,162,68,14],cuts.italy['holiday'],583,181,[...shoulders(549,181,617,178),...sides(536,320,640,318)]);
  suit('girl','school','上学裙','School Dress',[548,435,63,14],cuts.italy['school'],582,454,shoulders(550,456,615,453),{full:true});
  suit('girl','flowers','花童裙与花篮','Flower-Girl’s Costume',[536,780,96,14],cuts.italy['flowers'],584,797,[...shoulders(550,799,619,797),tab(624,907,631,933,29,0)]);
  hat('girl','school-hat','白色上学头巾','School Hat',[470,356,63,13],cuts.italy['school-hat'],391,357,1,'M456 350L548 350L548 427Q492 359 463 399Z');
  hat('girl','holiday-cap','节日礼帽','Holiday Hat',[465,170,60,14],cuts.italy['holiday-cap'],390,350,-37,'M451 173L540 173L535 255L456 190Z');
  hat('girl','flower-bonnet','花童帽','Flower-Girl’s Hat',[447,676,81,14],cuts.italy['flower-bonnet'],381,364,-6,'M448 684L537 684L535 740Q470 682 452 732Z');
  prop('donkey','花童的驴','Flower-Girl’s Donkey',[303,772,94,15],cuts.italy['donkey']);
}

export function spain(...api){
  const {person,suit,hat}=wardrobe(...api);
  person('girl','西班牙女孩','',null,cuts.spain['girl'],292,679,13,873);
  person('boy','西班牙男孩','',null,cuts.spain['boy'],427,682,13,865);
  suit('girl','flowers','花纹宴会裙','Party Dress',[91,156,61,15],cuts.spain['flowers'],117,171,shoulders(88,170,149,175),{show:'M267 706L304 697L316 734L283 749Z'});
  suit('girl','fan','持扇乡间装','For a Country Girl',[235,237,88,14],cuts.spain['fan'],276,251,[...shoulders(247,254,310,259),tab(258,496,258,507,-11,0)],{full:true});
  suit('girl','dance','黄色舞裙','Dancing Dress',[87,413,70,14],cuts.spain['dance'],122,430,[...shoulders(86,431,154,441),...sides(101,669,133,669,13)],{full:true});
  suit('girl','shawl','流苏披肩宴会裙','Party Dress',[152,755,57,14],cuts.spain['shawl'],126,753,[...shoulders(88,750,155,756,24),...sides(67,905,174,906)]);
  hat('girl','white','白色蕾丝头纱','Party Head-dress',[175,142,81,14],cuts.spain['white'],249,598,6,'M161 150L250 150L245 193Q198 170 164 201Z');
  hat('girl','black','深色舞蹈头纱','Dancer’s Head-dress',[178,624,92,14],cuts.spain['black'],245,598,4,'M166 629L249 631L248 724L216 656L178 687L194 750L166 751Z');
  suit('boy','bull','斗牛士装','Toreador’s Costume',[545,157,90,15],cuts.spain['bull'],591,175,[...shoulders(552,171,625,178),tab(633,334,633,360,28,0)]);
  suit('boy','country','乡间装','For a Country Boy',[389,237,85,14],cuts.spain['country'],428,254,[...shoulders(393,254,467,257),...sides(395,481,464,507,12)],{full:true,holes:['M383 329L392 309L393 357Z']});
  suit('boy','mule','骡夫套装','Muleteer’s Suit',[547,424,76,15],cuts.spain['mule'],583,443,[...shoulders(549,443,622,446),tab(636,555,638,577,22,0),tab(511,528,521,547,-22,14)]);
  suit('boy','fruit','水果摊贩装与果篮','Fruit Vender’s Costume',[530,765,100,15],cuts.spain['fruit'],575,782,[...shoulders(538,783,617,786),...sides(541,934,638,895)]);
  hat('boy','country-hat','乡间宽檐帽','Country Boy’s Hat',[399,139,83,15],cuts.spain['country-hat'],382,592,-17,'M395 150L496 151L495 208L398 160Z');
  hat('boy','bull-hat','斗牛士帽','Toreador’s Hat',[385,596,71,15],cuts.spain['bull-hat'],397,600,-19,'M443 580L518 580L515 627L447 601Z');
}

export function france(...api){
  const {person,suit,hat,prop}=wardrobe(...api);
  person('girl','法国女孩','',null,cuts.france['girl'],343,231,14,389);
  suit('girl','walk','散步装与手袋','Walking Suit',[85,175,62,16],cuts.france['walk'],114,193,[...shoulders(84,191,149,195),...sides(88,400,133,399,12)],{full:true});
  suit('girl','afternoon','蓝白格午后裙','Afternoon Dress',[193,238,78,14],cuts.france['afternoon'],230,252,[...shoulders(194,253,267,254),...sides(194,366,269,342,20)]);
  suit('girl','school','上学装','School Dress',[415,256,66,16],cuts.france['school'],447,274,[...shoulders(410,274,481,275),...sides(399,404,493,400,20)]);
  suit('girl','country','提花篮的乡间装','Country Girl’s Dress',[546,171,84,14],cuts.france['country'],585,188,[...shoulders(555,188,619,187),...sides(560,411,603,411,11)],{full:true});
  suit('girl','work','工作裙与黑围裙','Work Dress',[72,472,61,14],cuts.france['work'],103,491,[...shoulders(70,491,133,492),...sides(80,713,123,712,12)],{full:true});
  suit('girl','peasant','乡村工作裙','Peasant Girl’s Dress',[205,435,88,15],cuts.france['peasant'],247,454,[...shoulders(214,456,282,453),...sides(227,676,270,676,11)],{full:true});
  suit('girl','party','捧花宴会裙','Party Dress',[407,465,58,17],cuts.france['party'],435,484,[...shoulders(400,485,471,484),...sides(392,596,479,608,21)]);
  hat('girl','walk-hat','散步帽','Walking Hat',[193,203,64,14],cuts.france['walk-hat'],303,154,23,'M156 155L238 155L238 179Q207 178 156 222Z');
  hat('girl','afternoon-hat','白色午后帽','Afternoon Hat',[391,237,70,14],cuts.france['afternoon-hat'],302,147,32,'M366 158L457 158L453 201Q435 160 371 239Z');
  hat('girl','white','乡间软帽','Country Girl’s Hat',[452,238,82,15],cuts.france['white'],302,140,0,'M443 158L540 159L538 221Q494 185 444 225Z');
  hat('girl','school-hat','垂带上学帽','School Hat',[317,552,65,15],cuts.france['school-hat'],307,136,10,'M300 495L381 495L381 538L300 554Z');
  hat('girl','bonnet','宴会帽','Party Hat',[598,519,57,17],cuts.france['bonnet'],306,148,19,'M574 461L654 461L648 497Q625 476 584 521Z');
  hat('girl','peasant-cap','乡村头巾','Peasant Girl’s Cap',[99,757,61,23],cuts.france['peasant-cap'],307,142,10,'M146 677L241 679L230 744Q192 687 150 763Z');
  prop('doll','玩偶','Her Doll',[484,660,52,15],cuts.france['doll']);
  prop('stage','木偶戏台','Bend Back This Flap to Make the Puppet-Theater Stand',[232,916,78,52],cuts.france['stage'],['M337 756L427 756L435 765L435 836L330 836L330 770Z']);
  prop('clown','小丑','The Clown',[207,779,46,21],cuts.france['clown']);
  prop('police','警察','Policeman',[494,736,58,13],cuts.france['police']);
  prop('baby','婴儿','The Baby',[559,766,56,17],cuts.france['baby']);
  prop('doctor','医生','The Doctor',[39,985,65,13],cuts.france['doctor']);
  prop('hangman','刽子手','The Hangman',[98,985,73,14],cuts.france['hangman']);
  prop('judy','朱迪','Judy',[175,985,44,13],cuts.france['judy']);
  prop('punch','潘趣','Punch',[529,985,52,14],cuts.france['punch']);
  prop('dog','小狗托比','Toby, the Dog',[584,985,76,14],cuts.france['dog']);
}

export function netherlands(...api){
  const {person,suit,hat}=wardrobe(...api);
  person('girl','荷兰女孩','',null,cuts.netherlands['girl'],300,450,12,638);
  person('boy','荷兰男孩','',null,cuts.netherlands['boy'],446,448,10,617);
  suit('girl','water','挑水装与扁担','Peasant’s Costume',[91,116,79,14],cuts.netherlands['water'],129,205,[[82,209,105,202,95,177,73,190],[151,203,174,211,187,187,165,176],...sides(104,150,155,150,15),...sides(67,351,179,238,16)],{face:true,full:true,holes:['M116 167L142 166L141 201L118 201Z','M67 235L91 222L69 270Z','M67 316L75 353L82 354L86 368L67 368Z','M164 222L200 236L198 357L188 358L181 310L190 287Z']});
  suit('girl','party','宴会裙与郁金香','Party Dress',[302,134,61,14],cuts.netherlands['party'],331,150,[...shoulders(294,151,367,150),...sides(279,273,389,270)]);
  suit('girl','evening','粉色晚装','Evening Dress',[82,463,67,15],cuts.netherlands['evening'],115,480,[...shoulders(75,481,153,481),...sides(64,560,166,562)]);
  suit('girl','rain','雨天装与伞','Rainy-Day Dress',[88,729,77,15],cuts.netherlands['rain'],122,745,[...shoulders(87,744,159,744),...sides(72,854,179,853)]);
  suit('girl','jug','提壶装','For the Water-Carrier',[235,742,93,16],cuts.netherlands['jug'],285,759,[...shoulders(248,760,323,759),...sides(235,839,339,843)]);
  hat('girl','party-hat','宴会帽','Party Hat',[188,199,49,15],cuts.netherlands['party-hat'],252,365,-24,'M177 120L289 120L281 217L251 205Q258 127 190 167L179 183Z');
  hat('girl','evening-hat','晚装帽','Evening Hat',[176,517,70,15],cuts.netherlands['evening-hat'],255,377,-6,'M157 426L254 426L245 478Q216 438 159 485Z');
  hat('girl','rain-hat','雨帽','Rainy-Day Hat',[164,748,73,14],cuts.netherlands['rain-hat'],253,352,25,'M164 658L268 658L268 708Q220 669 171 750Z');
  suit('boy','school','上学装','For School',[563,133,57,16],cuts.netherlands['school'],599,153,[...shoulders(568,161,628,152),tab(635,238,634,260,25,0)]);
  suit('boy','schoolboy','深褐色学生装','Schoolboy’s Suit',[561,421,82,14],cuts.netherlands['schoolboy'],599,440,[...shoulders(570,443,631,440),tab(561,555,561,578,-24,0)]);
  suit('boy','peasant','条纹衫与宽腿裤','Peasant’s Costume',[423,141,83,14],cuts.netherlands['peasant'],468,161,shoulders(448,163,502,166));
  suit('boy','sailor','水手宴会装','Boy’s Party Suit',[353,746,72,16],cuts.netherlands['sailor'],449,738,[[416,746,439,740,423,717,401,727],[463,733,476,748,497,726,483,715]]);
  suit('boy','boat','出游装与帆船','Outing Costume',[550,720,76,15],cuts.netherlands['boat'],587,742,[...shoulders(557,747,621,742),tab(634,824,626,843,22,12)],{holes:['M545 755L558 787L554 813Z']});
  hat('boy','school-hat','上学帽','Schoolboy’s Hat',[474,442,80,14],cuts.netherlands['school-hat'],399,350,-36,'M466 360L557 360L555 437Q540 394 469 385Z');
  hat('boy','outing-hat','出游帽','Outing Hat',[500,696,59,15],cuts.netherlands['outing-hat'],413,346,-37,'M480 618L562 618L562 701Q524 649 481 649Z');
}

export function britain(...api){
  const {person,suit,hat}=wardrobe(...api);
  person('boy','苏格兰男孩','',null,cuts.britain['boy'],301,396,11,549);
  person('girl','爱尔兰女孩','',null,cuts.britain['girl'],422,339,14,547);
  suit('boy','evening','晚装与毛皮袋','For Evening Wear',[73,136,80,15],cuts.britain['evening'],113,154,[...shoulders(76,154,153,151),...sides(78,388,135,402,10)],{full:true});
  suit('boy','party','格子呢宴会装','Boy’s Party Costume',[208,132,92,16],cuts.britain['party'],254,148,[...shoulders(218,151,290,147),tab(314,230,314,254,25,0)],{show:rect(224,496,262,538)});
  suit('boy','soldier','红色军装','For the Soldier',[128,450,77,16],cuts.britain['soldier'],166,463,[...shoulders(142,462,201,464),...sides(137,708,191,705,11)],{full:true});
  suit('boy','school','上学装','Boy’s School Suit',[88,775,81,16],cuts.britain['school'],130,795,[...shoulders(94,796,170,796),tab(74,881,71,902,-23,0)],{show:rect(228,484,262,538)});
  hat('boy','soldier-hat','军帽','Soldier’s Hat',[174,421,67,15],cuts.britain['soldier-hat'],265,284,-4,'M151 346L236 346L234 419Q187 389 155 430Z');
  hat('boy','cap','晚间羽饰帽','Glengarry Cap for Evening',[196,792,78,24],cuts.britain['cap'],274,298,-16,'M198 722L268 722L262 755Q252 787 198 787Z');
  hat('boy','tam','贝雷帽','Tam-o’-Shanter Cap',[197,924,90,15],cuts.britain['tam'],266,281,25,'M197 825L286 825L277 899Q257 865 205 921Z');
  suit('girl','flowers','花童裙与花篮','Flower-Girl’s Costume',[489,135,97,15],cuts.britain['flowers'],538,151,shoulders(503,154,578,150),{holes:['M488 205L497 201L502 208L509 194L515 230L504 234Z']});
  suit('girl','red','红色连帽斗篷','Girl’s Cloak',[503,462,66,16],cuts.britain['red'],584,472,[...shoulders(546,477,625,476),tab(636,505,641,525,23,-7)],{face:true,holes:['M567 440Q570 411 601 425Q615 455 582 475L568 465Z'],keep:rect(344,276,483,675)});
  suit('girl','best','黄色头巾礼服','Girl’s Best Dress',[269,720,80,16],cuts.britain['best'],375,735,[...shoulders(322,739,419,736),tab(366,670,387,671,0,-25),...sides(328,857,420,859)],{face:true,holes:['M353 707Q353 670 385 682Q408 706 371 730Z','M325 789L336 781L343 813L335 811Z']});
  suit('girl','work','工作裙','Girl’s Work Dress',[514,712,79,16],cuts.britain['work'],554,730,[...shoulders(518,731,593,731),...sides(501,895,607,895)],{holes:['M505 787L518 787L521 808Z']});
  hat('girl','bonnet','花童帽','Flower-Girl’s Bonnet',[382,217,63,23],cuts.britain['bonnet'],375,246,0,'M355 118L454 118L458 194Q389 108 361 213Z');
}

export function america(...api){
  const {person,suit,hat}=wardrobe(...api);
  person('girl','美国女孩','',null,cuts.america['girl'],343,426,13,598);
  suit('girl','coat','深色上学大衣','School Coat',[84,97,64,15],cuts.america['coat'],114,121,[...shoulders(81,122,147,128),...sides(84,371,140,391,11)],{full:true});
  suit('girl','afternoon','粉红午后裙','For Afternoon',[242,97,73,16],cuts.america['afternoon'],272,131,[...shoulders(242,130,308,135),...sides(234,238,313,206)]);
  suit('girl','cape','蝴蝶结晚披风','Evening Cape',[431,98,73,16],cuts.america['cape'],454,199,[tab(413,208,429,198,-24,-20),tab(476,197,489,210,18,-15)],{face:true,holes:['M443 148L461 140L472 151L462 179L465 218L441 191Z'],keep:rect(290,346,401,725)});
  suit('girl','party','花边宴会裙','For Party Wear',[562,98,77,16],cuts.america['party'],597,131,[...shoulders(565,130,633,133),tab(644,220,644,239,24,0),...sides(573,378,632,394,11)],{full:true});
  suit('girl','plaid','格纹晨裙','For Morning',[189,422,64,16],cuts.america['plaid'],217,445,[...shoulders(181,444,251,446),...sides(174,555,255,512)]);
  suit('girl','blue','浅蓝色日场裙','Matinée Dress',[556,484,83,16],cuts.america['blue'],595,509,[...shoulders(558,507,636,510),...sides(568,593,640,581)]);
  suit('girl','bath','水手领泳装','Bathing Suit',[74,650,68,15],cuts.america['bath'],106,675,[...shoulders(72,674,142,677),tab(150,739,150,759,22,0),...sides(77,953,134,940,10)],{full:true});
  suit('girl','sunday','棕色周日大衣','Sunday Coat',[235,733,80,16],cuts.america['sunday'],267,756,shoulders(232,756,303,761));
  suit('girl','visit','系带拜访裙','Visiting Dress',[400,742,75,15],cuts.america['visit'],439,764,shoulders(403,764,471,768));
  suit('girl','school','水手领上学裙','For School',[568,746,59,15],cuts.america['school'],598,768,shoulders(563,768,632,773));
  hat('girl','school-hat','蓝灰上学帽','School Hat',[206,335,63,14],cuts.america['school-hat'],298,331,0,'M182 344L288 344L285 401Q232 379 183 404Z');
  hat('girl','straw','缎带上学帽','School Hat',[60,434,61,14],cuts.america['straw'],293,337,23,'M45 437L153 437L152 456Q78 484 47 521Z');
  hat('girl','flowers','花饰午后帽','Afternoon Hat',[454,397,70,16],cuts.america['flowers'],284,322,-2,'M415 403L541 403L541 475Q477 425 413 487Z');
  hat('girl','swim','泳帽','Bathing Cap',[65,544,65,16],cuts.america['swim'],295,339,4,'M44 549L141 549L140 608Q100 572 43 608Z');
  hat('girl','matinee','日场帽','Matinée Hat',[436,521,63,16],cuts.america['matinee'],296,338,7,'M420 529L530 529L524 585Q453 558 420 603Z');
  hat('girl','brown','棕色周日帽','Sunday Hat',[188,647,63,15],cuts.america['brown'],293,338,3,'M185 653L288 653L284 708Q223 689 182 714Z');
  hat('girl','white','白色拜访帽','Visiting Hat',[444,628,66,15],cuts.america['white'],297,333,-11,'M418 636L519 636L516 696Q470 670 418 684Z');
}
