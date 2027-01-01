import {tuckAlbums} from './tuck-postcards.js';

const culture='https://spbcult.ru/articles/iskusstvo/narody-v-pochtovykh-otkrytkakh/';
const farEast='postcard-pavlishin',russia='postcard-peoples-of-russia';
const archive='https://collectionerus.ru/collections/fareast-cards/1649/';

// The three printed captions on the address side identify the people depicted.
// Numbers follow the collector's checklist, not an inferred postal issue number.
const names={
  nanai:['那乃人','Нанайцы','The Nanays','ナナイ'],
  ulchi:['乌尔奇人','Ульчи','The Ulchi','ウリチ'],
  orok:['奥罗克人','Ороки','The Oroki','オロキ'],
  aleut:['阿留申人','Алеуты','The Aleuts','アリユト'],
  udege:['乌德盖人','Удэгейцы','The Udegeh','ウデヘ'],
  nivkh:['尼夫赫人','Нивхи','The Nivkhs','ニフヒ'],
  itelmen:['伊捷尔缅人','Ительмены','The Itelmen','イテルメヌ'],
  evenki:['鄂温克人','Эвенки','The Evenks','エベンキ'],
  koryak:['科里亚克人','Коряки','The Koryaks','コリャキ'],
  oroch:['奥罗奇人','Орочи','The Orochi','オロチ'],
  even:['埃文人','Эвены','The Evens','エベヌ'],
  yukaghir:['尤卡吉尔人','Юкагиры','The Yukagirs','ユカギル'],
  ainu:['阿伊努人','Айны','The Ainu','アイヌ'],
  eskimo:['爱斯基摩人','Эскимосы','The Eskimos','エスキモス'],
  chukchi:['楚科奇人','Чукчи','The Chukchi','チュクチ'],
  negidal:['涅吉达尔人','Негидальцы','The Negidals','ニギダリシ']
};
const locations=['world-643','ru-far-east'];
const preview=id=>'/assets/research/cards/'+farEast+'/preview/'+id+'.jpg';
const scenes=[
  ['nanai','渔获与渔网'],['ulchi','雪地里的女子与犬'],['nanai','绣纹前的孩子'],
  ['orok','海岸与木屋'],['aleut','风浪中的小舟'],['udege','围坐在火塘旁'],
  ['nivkh','雪林中的两位女子'],['itelmen','河边的高脚屋'],['evenki','渡过山涧的驯鹿'],
  ['ulchi','摇篮与缀饰衣摆'],['ulchi','岸边的火塘'],['koryak','雪地里的皮衣'],
  ['oroch','林间行舟'],['udege','鼓与鼓槌'],['even','彩带装饰的摇篮'],
  ['nanai','雪地里的纹饰石刻'],['yukaghir','锥形帐篷与驯鹿'],['ainu','岸边的两位女子'],
  ['nivkh','木屋中的孩子'],['eskimo','岸边处理猎物'],['chukchi','搭帐与炊烟'],
  ['chukchi','雪橇与村落'],['negidal','花帽与长凳']
];
const faces=scenes.map(([key,scene],i)=>{
  const [people,ru,en,ja]=names[key],id=String(i+1).padStart(2,'0');
  return {id,title:people+'　'+scene,people:[people],aliases:key==='nanai'?['赫哲族']:[],inscriptions:[ru,en,ja],depicted:locations,
    thumbnail:preview(id),backIds:['back-'+id]};
});
const pavlishin={
  id:farEast,title:'俄罗斯远东原住民族',category:'postcards',postcardSeries:true,locations,
  source:archive,credit:'Коллекционерус',year:'2010 年',seriesName:'Коренные народы Дальнего Востока России',
  publisher:'俄罗斯科学院远东分院历史、考古与民族学研究所考古与民族学博物馆',publisherPlaces:locations,
  makers:[['印制',[...locations,'city-ru-vladivostok'],'ГИПК «Дальпресс»（Dalpress）']],
  illustrator:'根纳季·帕夫利申（Геннадий Павлишин）',pack:'23 张，涉及 16 个族群，另附封套',
  keywords:'The Aboriginal peoples of the Russian Far East 远东原住民 俄罗斯远东',
  references:[['发行资料','圣彼得堡文化门户',culture]],
  context:['背面的三种文字','每张地址面左下角都用俄、英、日三种文字标出族名。第 4 张写的是 Ороки，第 13 张是 Орочи，中文分别作奥罗克人和奥罗奇人。第 9 张的鄂温克人和第 15 张的埃文人也各有题名。顺序依藏家目录，场景名按画面补记。'],
  columns:4,featured:['17','07','14','06'],scansByFace:faces,
  plates:[
    ['wrapper','封套外侧',{thumbnail:preview('wrapper'),ratio:'6896/3708'}],['imprint','封套内侧　画家与印厂署名',{thumbnail:preview('imprint'),ratio:'6896/3708'}],
    // The museum imprint on the right edge reads upright after a left turn.
    ...faces.map(face=>['back-'+face.id,face.title+'　地址面',{pairedWith:face.id,portraitRotation:-90,people:face.people,depicted:locations}])
  ]
};

const scenesOfRussia=[
  ['bashkir','巴什基尔人','Башкиры','吹笛人与石磨'],
  ['buryat','布里亚特人','Буряты','佛龛前的礼拜'],
  ['kalmyk','卡尔梅克人','Калмыки','锅灶与木桶'],
  ['tatar','克里米亚鞑靼人与西伯利亚鞑靼人','Крымские и сибирские татары','', ['克里米亚鞑靼人','西伯利亚鞑靼人']],
  ['pomor','波莫尔人','Русские. Поморы','海岸与渔船'],
  ['south','俄罗斯南部的俄罗斯人','Русские южных областей России','农事图景',['俄罗斯人']],
  ['evenki','鄂温克人','Тунгусы (эвенки)','雪地弓手'],
  ['udmurt','乌德穆尔特人','Вотяки (удмурты)','古斯里琴与舞蹈'],
  ['mordvin','莫尔多维亚人','Мордва','节庆与供品'],
  ['mari','马里人','Черемисы (марийцы)','农事与节装'],
  ['chuvash','楚瓦什人','Чуваши','节日乐队']
];
const peoples={
  id:russia,title:'俄罗斯各民族',category:'postcards',postcardSeries:true,locations:['world-643'],
  source:culture,credit:'圣彼得堡文化门户（图源为俄罗斯国家博物馆藏品目录）',
  publisher:'АО «Марка»',publisherPlaces:['world-643'],year:'2017 年',seriesName:'Народы России',
  makers:[['合作',[],'俄罗斯地理学会、俄罗斯联邦通信署'],['图册编者',[],'Николай Андреевич Янчук']],
  references:[['发行资料','俄罗斯地理学会，2017-05-12','https://rgo.ru/activity/redaction/news/narody-rossii/']],
  pack:'全套 14 张，收录 11 张图画面和 1 张地址面样本',
  context:['从教学挂图到明信片','画面取自俄罗斯地理学会科学图书馆所藏的《俄罗斯各民族》。这部图册由扬丘克编纂，克涅别尔于 1911 年出版，共收 24 幅彩色挂图。明信片沿用了图版上的旧称，例如乌德穆尔特人题作 Вотяки，括号内另列今称。两支鞑靼人同在一张明信片上。'],
  columns:3,featured:['mordvin','mari','chuvash'],
  scansByFace:scenesOfRussia.map(([id,label,ru,scene,people=[label]],i)=>({
    id,title:label+(scene?'　'+scene:''),inscriptions:[ru],people,depicted:['world-643'],
    group:i<8?'横幅':'竖幅',ratio:i<8?'1.415':'0.708'
  })),
  plates:[['address','地址面样本　B 字邮资符志',{ratio:'606/424'}]]
};

export const postcardAlbums=[...tuckAlbums,peoples,pavlishin];
