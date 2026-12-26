import {preciosaCharts} from './preciosa.js';
import {mouline} from './dmc.js';

// 依各套装原卡逐行录入。色号只在本卡内使用，空号不按位置补号。
// 产品图与色卡均取自对应厂家产品页，核对日期 2026-12-26。
const base='/library/paint-charts/';
const kuretakePage=id=>'https://order.kuretake.co.jp/products/detail/'+id;
function kuretake(id,page,model,title,rows,extra={}){
  return {id,brand:'吴竹',aliases:'呉竹 Kuretake 颜彩耽美',lang:'ja',model,title,source:kuretakePage(page),
    product:base+id+'-product.jpg',chart:base+id+'.jpg',
    colors:rows.map(([code,name,reading,english])=>({code:String(code),name,reading,english})),...extra};
}
function maries(id,page,model,title,colors,extra={}){
  return {id,brand:'马利',aliases:"Marie's",lang:'zh',model,title,
    source:'https://www.chinamaries.com/ProductCenter/info.aspx?itemid='+page+'&lcid=141',
    product:base+id+'-product.png',chart:base+id+'.png',colors,...extra};
}
const names=text=>text.split(/\s+/).map(name=>({code:'',name}));
const numbered=rows=>rows.map(([code,name,mark])=>({code:String(code),name,mark}));

// 这五张原卡的前 12、18、24、36 色顺序一致。四季套装另排。
const tambi=[
  [10,'白','しろ'],[20,'黒','くろ'],[31,'朱','しゅ'],[32,'紅','べに'],[36,'臙脂','えんじ'],[40,'黄','き'],
  [44,'黄土','おうど'],[46,'岱赭','たいしゃ'],[53,'黄草','きぐさ'],[55,'緑青','ろくしょう'],[64,'群青','ぐんじょう'],[67,'藍','あい'],
  [34,'紅梅','こうばい'],[51,'若草','わかくさ'],[52,'青草','あおくさ'],[61,'白群','びゃくぐん'],[62,'浅葱','あさぎ'],[139,'紫','むらさき'],
  [43,'山吹','やまぶき'],[47,'焦茶','こげちゃ'],[50,'白緑','びゃくろく'],[54,'鶯緑','うぐいすろく'],[57,'群緑','ぐんろく'],[58,'蓬','よもぎ'],
  [30,'赤朱','あかしゅ'],[33,'橙','だいだい'],[35,'洋紅','ようべに'],[37,'牡丹','ぼたん'],[38,'青紫','あおむらさき'],[42,'藤黄','とうおう'],
  [56,'濃緑','のうりょく'],[63,'水','みず'],[66,'美藍','びあい'],[90,'金','きん'],[91,'青金','あおきん'],[906,'白金色','しろがねいろ'],
  [11,'鳥の子色','とりのこいろ'],[12,'薄橙','うすだいだい'],[13,'藤色','ふじいろ'],[14,'桜色','さくらいろ'],
  [21,'鉛色','なまりいろ'],[48,'鶸色','ひわいろ'],[59,'萌黄','もえぎ'],[60,'瑠璃色','るりいろ'],
  [68,'鉄紺','てつこん'],[69,'勿忘草','わすれなぐさ'],[71,'栗色','くりいろ'],[72,'小豆','あずき']
];
const nouveau=[
  [404,'向日葵色','ひまわりいろ','SAFFRON YELLOW'],[405,'木蘭色','もくらんいろ','GREEN GOLD'],
  [401,'亜麻色','あまいろ','FLAX BEIGE'],[16,'蒸栗色','むしくりいろ','ECRU BEIGE'],
  [18,'石竹色','せきちくいろ','PALE PINK'],[17,'珊瑚色','さんごいろ','CORAL PINK'],
  [19,'退紅','たいこう','POTTER’ S PINK'],[302,'紅緋','べにひ','VERMILLION'],
  [304,'梅紫色','うめむらさきいろ','ALIZARIN CRIMSON'],[303,'牡丹鼠','ぼたんねず','MAUVE TAUPE'],
  [301,'紫苑色','しおんいろ','OLD MAUVE'],[601,'浅縹','あさはなだ','GRAYISH BLUE'],
  [602,'新橋色','しんばしいろ','COBALT TURQUOISE LIGHT'],[15,'薄浅葱','うすあさぎ','PALE AQUA'],
  [503,'青竹色','あおたけいろ','COBALT GREEN'],[502,'錆納戸','さびなんど','BILLIARD GREEN'],
  [506,'納戸鼠','なんどねず','SHADOW GREEN'],[501,'柳色','やなぎいろ','PEA GREEN'],
  [505,'山葵色','わさびいろ','IVY GREEN'],[504,'老竹色','おいたけいろ','GREEN GRAY'],
  [406,'灰汁色','あくいろ','BEIGE GRAY'],[49,'黄橡','きつるばみ','YELLOW BROWN'],
  [402,'飴色','あめいろ','MARS YELLOW'],[403,'鳶色','とびいろ','VENETIAN RED']
];
const japanese=[
  ...[[48,3053],[36,3052],[24,3051],[18,3050],[12,3048]].map(([n,page])=>
    kuretake('tambi-'+n,page,'MC20/'+n+'V','顔彩耽美 '+n+'色セット',tambi.slice(0,n))),
  kuretake('nouveau',53952,'MC20/24V/NW','顔彩耽美 アール・ヌーヴォーカラーセット',nouveau),
  kuretake('seasons',3049,'MC20/12V/NW','顔彩耽美 四季ニュアンスカラーセット',
    [11,12,13,14,48,59,69,60,68,71,72,21].map(n=>tambi.find(([code])=>code===n))),
  kuretake('starry',3054,'MC20SC/6V','顔彩耽美 スターリーカラーズ',[
    [901,'青金色','あおがねいろ'],[902,'赤金色','あかがねいろ'],[903,'黄金色','こがねいろ'],
    [904,'桃金色','ももがねいろ'],[905,'淡金色','あわがねいろ'],[906,'白金色','しろがねいろ']
  ]),
  kuretake('pearl',3055,'MC20PC/6V','顔彩耽美 パールカラーズ',[
    [734,'淡紅梅','あわこうばい'],[731,'淡朱','あわしゅ'],[740,'淡黄','あわき'],
    [751,'淡若草','あわわかくさ'],[762,'淡浅葱','あわあさぎ'],[906,'白金色','しろがねいろ']
  ]),
  kuretake('gem',3056,'MC20GC/6V','顔彩耽美 ジェムカラーズ',[
    [830,'紅玉色','こうぎょくいろ'],[831,'桃玉色','とうぎょくいろ'],[903,'黄金色','こがねいろ'],
    [850,'緑玉色','りょくぎょくいろ'],[860,'青玉色','せいぎょくいろ'],[861,'紫玉色','しぎょくいろ']
  ]),
  kuretake('opal',23955,'MC20OC/6V','顔彩耽美 オパールカラーズ',[
    [634,'遊紅梅','ゆうこうばい'],[692,'遊赤金','ゆうあかがね'],[695,'遊淡金','ゆうあわがね'],
    [651,'遊若草','ゆうわかくさ'],[663,'遊水色','ゆうみずいろ'],[638,'遊紫','ゆうむらさき']
  ],{legend:'白い紙に塗った場合 ／ 黒い紙に塗った場合'}),
  kuretake('graphite',53058,'MC20GR/6V','顔彩耽美 グラファイトカラーズ',[
    [230,'黒艶赤',undefined,'Graphite Red'],[240,'黒艶黄',undefined,'Graphite Yellow'],
    [250,'黒艶緑',undefined,'Graphite Green'],[260,'黒艶青',undefined,'Graphite Blue'],
    [261,'黒艶紫',undefined,'Graphite Violet'],[270,'黒艶茶',undefined,'Graphite Brown']
  ]),
  // 初代海外版的色号在颜料盘上，英文色名同时见于盘面和纸上样色。
  kuretake('granulating-1',55061,'MC20GN/5V','顔彩耽美 グラニュレーティングカラーズ',[
    [771,'Aurora Red'],[772,'Aurora Pink'],[773,'Aurora Orange'],[774,'Aurora Blue'],[775,'Aurora Violet']
  ],{lang:'en',source:'https://www.kuretakezig.us/post/gansai-tambi-granulating-colors',
    imageSource:'https://item.kuretake.co.jp/kuretake-web/DispDetail.do?itemID=t000100133521&lang=en&scode=2470020705&volumeName=00002',
    note:'海外版原卡印英文色名，色号见左图颜料盘。'}),
  kuretake('granulating-2',55714,'MC20GN2/5V','顔彩耽美 グラニュレーティングカラーズ２',[
    [776,'幻黄紫','げんおうし'],[777,'幻紫草','げんしそう'],[778,'幻緑青','げんりょくせい'],
    [779,'幻水朱','げんすいしゅ'],[780,'幻緑紫','げんりょくし']
  ]),
  // 呉竹在初代商品页刊载了第三代的包装和色卡，品番按第三代商品页核对。
  kuretake('granulating-3',56026,'MC20GN3/5V','顔彩耽美 グラニュレーティングカラーズ3',[
    [781,'幻桃朱'],[782,'幻赤黄'],[783,'幻緑黄'],[784,'幻水緑'],[785,'幻青紫']
  ],{imageSource:kuretakePage(55061),note:'原图刊于初代产品页，型号按第三代包装和商品页核对。'})
];

const chinese=[
  maries('z4136',919,'Z-4136','春绛万物36色中国画固体颜料',names(
    '鸭黄 藤黄 杏黄 鹅黄 黄栌 生赭 赭石 硃磦 茶 朱丹 朱砂 曙红 牡丹红 胭脂 玫瑰 绛紫 宝蓝 藤紫 '+
    '石青 二青 头青 湖蓝 群青 葱青 秋香 花青 褐 石绿 二绿 头绿 葱绿 白 黑 银 青金 赤金')),
  maries('z4024',920,'Z-4024','春绛万物中国画颜料 9ml × 24色',names(
    '白 藤黄 鹅黄 硃磦 朱砂 牡丹红 曙红 胭脂 黄栌 生赭 赭石 头绿 石绿 葱绿 头青 二青 石青 湖蓝 宝蓝 群青 藤紫 花青 茶 黑')),
  maries('z4101',922,'Z-4101','春绛万物大瓷碟中国画固体颜料',
    [['A','花青'],['B','曙红 藤黄'],['C','白 朱砂 硃磦 胭脂 石青 石绿 赭石 茶 黑']]
      .flatMap(([level,list])=>names(list).map(c=>({...c,mark:'Price Level '+level})))),
  maries('no64',917,'No.64','中国画颜料 12ml',numbered([
    [104,'Titanium White','Z-6032'],[210,'Naples Yellow'],[215,'Lemon Yellow'],[218,'Gamboge','Z-6032'],[242,'Goose Yellow','Z-6032'],[302,'Scarlet','Z-6032'],
    [316,'Bright Orange Yellow'],[336,'Rose','Z-6032'],[390,'Eosin','Z-6032'],[393,'Peony Red','Z-6032'],[398,'Cinnabar','Z-6032'],[399,'Vermillion','Z-6032'],
    [400,'Rouge','Z-6032'],[439,'Dioxazine Violet','Z-6032'],[443,'Ultramarine','Z-6032'],[448,'Peacock Blue'],[451,'Phthalo Blue','Z-6032'],[453,'Cobalt Blue'],
    [455,'Cerulean Blue'],[491,'Blue Label 1','Z-6032'],[492,'Blue Label 2'],[493,'Blue Label 3','Z-6032'],[495,'Cyanine','Z-6032'],[511,'Emerald'],
    [562,'Yellowish Green'],[569,'Oliver Green'],[591,'Green Label 1','Z-6032'],[592,'Green Label 2'],[593,'Green Label 3','Z-6032'],[601,'Raw Sienna'],
    [684,'Burnt Sienna','Z-6032'],[687,'Burnt Umber'],[676,'Yellow Ochre'],[689,'Umber Deep'],[699,'Dark Brown','Z-6032'],[793,'Black'],[132,'Gold','Z-6032']
  ]),{lang:'en',legend:'Colours in Z-6032',packaging:{451:'酞青蓝'}}),
  maries('no63',915,'No.63','中国画颜料 9ml',numbered([
    [104,'Titanium White'],[218,'Gamboge'],[242,'Goose Yellow'],[393,'Peony Red'],[398,'Cinnabar'],[399,'Vermillion'],
    [400,'Rouge'],[440,'Manganese Violet'],[443,'Ultramarine'],[450,'Phthalo Blue'],[491,'Blue Label 1'],[493,'Blue Label 3'],
    [495,'Cyanine'],[560,'Viridian'],[591,'Green Label 1'],[593,'Green Label 3'],[684,'Burnt Sienna'],[699,'Dark Brown']
  ]),{lang:'en'}),
  maries('z2024',923,'Z-2024','中国墨彩 12ml × 24色',numbered([
    [104,'Titanium','★★★'],[218,'Gamboge','★★★'],[316,'Bright Orange Yellow','★★★'],[336,'Rose','★★★'],[393,'Peony Red','★★★★'],[398,'Cinnabar','★★★'],
    [399,'Vermillion','★★★'],[400,'Rouge','★★★'],[439,'Dioxazine Violet','★★★'],[443,'Ultramarine','★★★'],[451,'Phthalo Blue','★★★'],[453,'Cobalt Blue','★★★'],
    [491,'Blue Label 1','★★★'],[493,'Blue Label 3','★★★'],[495,'Cyanine','★★★'],[560,'Viridian','★★★'],[569,'Oliver Green','★★★'],[591,'Green Label 1','★★★'],
    [593,'Green Label 3','★★★'],[676,'Yellow Ochre','★★★'],[681,'Light Red','★★★★'],[684,'Burnt Sienna','★★★★'],[687,'Burnt Umber','★★★★'],[688,'Raw Umber','★★★★']
  ]),{lang:'en',packaging:{218:'藤黄',495:'花青',681:'土红'}})
];
export const paintCharts=[...chinese,...japanese,...preciosaCharts,mouline];
