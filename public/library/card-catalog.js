import {fdcHref} from './image-navigation.js';
import {cover2015,postalIssues} from './lt-postal.js';
import {postcardAlbums} from './postcard-albums.js';
import {estonianOutline} from './estonian-card-outlines.js';
import {costumeCards,misfitzBack} from './costume-cards.js';
import {wopcEditions} from './wopc-editions.js';
import {wopcAlbums} from './wopc-albums.js';
import {wopcCards} from './wopc-cards.js';
import {cardsHref,cardCategories} from './image-navigation.js';
import {validPicturePath} from './picture-storage.js';

const playing={
  seriesName:'Misfitz',
  category:'playing',credit:'The World of Playing Cards',keywords:'拼人纸牌',
  id:'golly-misfitz',title:'Golly Misfitz',year:'约 1905–1908 年',locations:[],subject:'各地服饰',publisherPlaces:['world-826','city-gb-london'],
  publisher:'C. W. Faulkner & Co., Ltd.',
  source:'https://www.wopc.co.uk/uk/faulkner/golly-misfitz',
  excerptBy:'Rex Pitts',excerpt:'[…] featuring comic characters as a series of dolls, aimed to please young and older players and arouse hearty laughter […]',
  rules:[
    ['准备与发牌','人数不限。每人领 12 枚筹码，先交 5 枚到公共池。选出发牌人，从其左手边的玩家开始，每次每人发一张。发完半副牌就停，把余牌放在桌子中央作摸牌堆。'],
    ['拼成人物','发牌人左手边的玩家先出一张头部牌。若手里没有，就从余牌中摸一张。仍不能出牌时，向左轮到下一位持有头部牌的玩家。接下来，持有同一人物躯干牌的人把它接在头下，再由持有相配双腿牌的人接上双腿。放下双腿的人收走这三张牌，牌面朝下放在自己面前，算赢一墩。'],
    ['下一墩与整套手牌','刚赢一墩的人可以再出一张头部牌。若没有，便向左轮到下一位有头部牌的人。手里已集齐同一人物三张牌的玩家，可以与其他玩家换牌，也可以把整组牌面朝下放在自己面前，记一墩，从公共池取 5 枚筹码。'],
    ['奖惩','每出一张头部牌，从公共池取 3 枚筹码。每拼完一个人物赢得一墩，取 5 枚。因没有合适的牌而停出一轮，须交 1 枚并摸一张牌。有合适的牌却放过自己的回合，交 1 枚。出错牌，交 2 枚。罚交的筹码都放进公共池。'],
    ['补充筹码','公共池在牌局中用尽时，每人再交 5 枚筹码。'],
    ['胜负','只要有一人出完手牌，牌局立即结束。赢墩最多的人收走公共池里的全部筹码。若有多人并列第一，由他们平分池中筹码。']
  ],
  variant:'只替换第 2 条。起手仍从发牌人左侧开始。有人出头部牌后，下家即使有相配的躯干牌，也可以另出一张头部牌，摆在原来那张旁边。往后的玩家也能这样另起一个人物，既免去停出的罚金，又可领 3 枚筹码。桌上可以同时拼几个人物，每个人物都须先有头和躯干，才能接上双腿。赢墩与奖惩仍按第 3、4 条办理。',
  note:'说明书末尾另注明，也可以在开局时把整副牌发完。',
  // Coordinates in the unscaled scans, measured per figure to account for skew.
  sheets:[1725,1725,1689,1706],
  faces:[
    [1,3,'苏格兰男孩',795,0,405,855],
    [1,5,'瑞士',401,856,391,869],
    [1,6,'土耳其',797,857,403,868],
    [2,3,'荷兰',801,0,399,861],
    [2,4,'布列塔尼农妇',0,862,408,863],
    [2,5,'缅甸',411,863,395,862],
    [2,6,'中国',809,864,391,861],
    [3,5,'日本',399,849,397,840],
    [3,6,'北美原住民',801,854,399,835],
    [4,2,'布洛涅女孩',400,0,394,853],
    [4,4,'挪威',0,854,394,852]
  ],
  // Depictions follow the printed captions. Publication is recorded only on the set.
  depicted:{
    '1-3':['world-826','gb-sct'],'1-5':['world-756'],'1-6':['world-792'],
    '2-3':['world-528'],'2-4':['world-250','fr-bretagne'],'2-5':['world-104'],'2-6':['world-156'],
    '3-5':['world-392'],'3-6':['area-021'],'4-2':['world-250','city-fr-boulogne'],'4-4':['world-578']
  },
  featured:['1-3','4-4','2-4'],
  plates:[['box','牌盒'],misfitzBack,['rules','规则']]
};

// The blue-grey scanner bed is outside the paper. Retain the handwritten margin.
const windows={bukovina:{width:1600,height:1063,rect:[31,48,1538,998]}};
const postcards=[
  ['bukovina','布科维纳的鲁塞尼亚舞蹈','布科维纳','1899 年','作者不详','2_Буковина._Bukovina_1899.jpg','Ruthenischer Nationaltanz'],
  ['ukraine','身穿传统服饰的乌克兰女子','乌克兰','20 世纪初','作者不详','Ukrpostcard.jpg',''],
  ['treal','特雷阿勒的布列塔尼服饰','布列塔尼','约 1910 年','Le Kernec','Tréal_costumes_bretons.jpg','Tréal'],
  ['locmine','洛克米内的布列塔尼服饰','布列塔尼','约 1910 年','Émile Gervais','Locminé_Costumes_bretons_Gervais_1910.jpg','Locminé'],
  ['quimerch','基梅尔克的传统女装','布列塔尼','约 1930 年','Joseph-Marie Villard','Quimerch_Femme_en_costume.jpg','Quimerch']
].map(([id,title,place,year,author,file,keywords])=>({
  id:'postcard-'+id,folder:'postcards',category:'postcards',title,place,year,author,keywords,
  locations:place==='布列塔尼'?['world-250','fr-bretagne']:place==='乌克兰'?['world-804']:[],
  credit:'Wikimedia Commons',source:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file),
  photoTone:['treal','locmine','ukraine'].includes(id)?'monochrome':'color',
  faces:[[id,title]],plates:[]
}));

const labels={
  id:'ussr-1965',title:'火柴盒贴纸',place:'苏联',year:'1965 年',series:'苏联各民族服饰',
  makers:[['橙版',[],'巴尔瑙尔火柴厂'],['蓝版',[],'鲍里索夫联合厂']],
  original:'Костюмы народов СССР',keywords:'火花 火柴商标 火柴盒标签',
  source:'https://kulturologia.ru/blogs/230414/20392/',credit:'Kulturologia.ru',
  scans:'https://www.matchlabel.com/publ/gost_1820_56/gost_1820_56_1965_g/kostjumy_narodov_sssr/112-1-0-1456',
  // Follow the nine pairs in the article, retaining the historical place labels.
  faces:[
    ['russia','俄罗斯'],['ukraine','乌克兰'],['moldavia','摩尔达维亚'],['belarus','白俄罗斯'],
    ['karelia','卡累利阿'],['tataria','鞑靼'],['armenia','亚美尼亚'],['bashkiria','巴什基里亚'],
    ['georgia','格鲁吉亚'],['uzbekistan','乌兹别克斯坦'],['estonia','爱沙尼亚'],['turkmenistan','土库曼斯坦'],
    ['kyrgyzstan','吉尔吉斯斯坦'],['kazakhstan','哈萨克斯坦'],['latvia','拉脱维亚'],['tajikistan','塔吉克斯坦'],
    ['lithuania','立陶宛'],['azerbaijan','阿塞拜疆']
  ],
  plates:[['karelia-blue','卡累利阿（蓝版）']]
};

export const cardSets=[playing,...costumeCards,...wopcCards,...wopcAlbums,...wopcEditions,...postcardAlbums,...postcards,cover2015,...postalIssues,labels].map(set=>{
  const category=set.postalCover?{id:'first-day-covers',name:'首日封',href:fdcHref}:cardCategories.find(c=>c.id===set.category);
  const href=set.postalCover?fdcHref+'&cover='+set.coverId:(category?.href||cardsHref)+'&set='+set.id;
  function image(id,title,file=id,folder=set.folder||set.id){
    const original='/assets/research/cards/'+folder+'/'+file+'.jpg';
    return {id,title,original,cover:original,key:'card-picture:'+set.id+':'+id,href:set.postalCover?href:href+'&plate='+id};
  }
  const faces=set.scansByFace?set.scansByFace.map(pic=>({
    ...image(pic.id??(pic.sheet+'-'+pic.slot),pic.title,pic.sheet),...pic
  })):set.faces.map(([first,second,title,x,y,w,h])=>{
    if(!set.sheets)return {...image(first,second),...windows[first]};
    return {...image(first+'-'+second,title,first),sheet:first,slot:second,rect:[x,y,w,h],width:1200,height:set.sheets[first-1]};
  });
  const extras=set.plates.map(([id,title,pic])=>({...image(id,title,pic?.sheet,pic?.folder),...pic}));
  if(set.id==='ethnographic')for(const pic of [...faces,...extras])Object.assign(pic,estonianOutline(pic.id));
  const backs=new Map(extras.filter(p=>p.id==='back'||p.id.startsWith('back-')).map(p=>[p.id,p]));
  for(const pic of faces){
    pic.depicted??=set.depicted?.[pic.id]||[];
    // Only the unqualified back belongs to the whole deck. Variants opt in by id.
    const ids=pic.backIds??(backs.has('back')?['back']:[]);
    pic.backs=ids.map(id=>backs.get(id));
  }
  for(const pic of extras)if(pic.backIds)pic.backs=pic.backIds.map(id=>backs.get(id));
  const shared=set.shareRules?{rules:playing.rules,variant:playing.variant,note:playing.note}:{};
  // Cover faces run from back to front. Keep the clearest costume unobscured.
  const coverFaces=set.featured?.map(id=>faces.find(pic=>pic.id===id));
  const box=extras.find(pic=>pic.id==='box');
  const defaultCover=coverFaces&&box?[box,...coverFaces]:coverFaces;
  return {...set,...shared,href,category,faces,extras,images:[...faces,...extras],
    defaultCover,coverParts:defaultCover,coverRevision:0,
    get coverFaces(){return this.coverParts?.slice(-this.featured.length);}
  };
});

export const cardPictures=new Map(cardSets.flatMap(set=>set.images.map(pic=>[pic.key,pic])));

// Store only local plate IDs. Reuse the live picture objects so that later
// cropping or restoration of a plate is also reflected in its cover.
export function coverPayload(set,parts){
  if(!set.defaultCover||parts.length!==set.defaultCover.length||
      new Set(parts).size!==parts.length||parts.some(p=>!set.images.includes(p)))throw Error('请选择本套中不同的图片');
  const reset=parts.every((p,i)=>p===set.defaultCover[i]);
  return {id:'card-cover:'+set.id,revision:set.coverRevision,
    changes:reset?[]:parts.map((pic,i)=>[i,i?'sample':'main',pic.id])};
}

export function applyCardCover(set,row){
  set.coverParts=set.defaultCover;
  set.coverRevision=row?.revision||0;
  if(!row)return;
  try{
    const changes=JSON.parse(row.changes);
    if(!Array.isArray(changes)||changes.length!==set.defaultCover.length)return;
    const parts=changes.map((change,i)=>Array.isArray(change)&&change[0]===i&&change[1]===(i?'sample':'main')
      ?set.images.find(pic=>pic.id===change[2]):null);
    if(parts.every(Boolean)&&new Set(parts).size===parts.length)set.coverParts=parts;
  }catch{/* A broken selection must not hide the original cover. */}
}

export function applyCardPictures(rows){
  const edits=new Map(rows.filter(row=>row.id?.startsWith('card-')).map(row=>[row.id,row]));
  for(const set of cardSets)if(set.defaultCover)applyCardCover(set,edits.get('card-cover:'+set.id));
  for(const pic of cardPictures.values()){
    const row=edits.get(pic.key);
    pic.cover=pic.original;
    pic.revision=row?.revision||0;
    try{
      const [change]=JSON.parse(row?.changes||'[]');
      if(change?.[0]===0&&change[1]==='cover'&&validPicturePath(change[2]))pic.cover=change[2];
    }catch{/* Keep the scan if a saved revision is unreadable. */}
  }
}
