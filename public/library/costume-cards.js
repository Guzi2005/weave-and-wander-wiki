import {facet,roundCard} from './wopc-cards.js';
import {austrianPlaces,estonianPlaces,estonianCardPaths} from './card-places.js';

// The original scans stay intact. Each pair of cuts locates one complete figure or card.
function sheet(number,x,y,rows){
  const cuts=[0,...x,1200],lines=[0,...y],cols=cuts.length-1;
  return rows.map(([title,tags,original],i)=>{
    const c=i%cols,r=Math.floor(i/cols);
    return {sheet:number,slot:i+1,title,depicted:tags,printed:original,
      width:1200,height:y.at(-1),rect:[cuts[c],lines[r],cuts[c+1]-cuts[c],lines[r+1]-lines[r]]};
  });
}

function triptychs(scans,titles,codes,printed=[]){
  return scans.flatMap(([x1,x2,h],i)=>sheet(i+1,[x1,x2],[h],titles.slice(3*i,3*i+3).map((title,k)=>{
    const n=3*i+k,code=codes[n];
    const tags=code==='-'?[]:code.split('/').map(id=>/^\d{3}$/.test(id)?'world-'+id:id);
    return [title,tags,printed[n]];
  })));
}

const faulkner={locations:[],subject:'各地服饰',publisherPlaces:['world-826','city-gb-london'],publisher:'C. W. Faulkner & Co.',keywords:'Misfitz 拼人纸牌 各地服饰',seriesName:'Misfitz'};
const common={category:'playing',credit:'The World of Playing Cards'};
const wopc='https://www.wopc.co.uk/';
const trachtenImage=name=>wopc+'images/countries/austria/piatnik/trachten-quartett-'+name+'.jpg';
function trachtenBox(rect=[0,0,1804,1389],radius){
  return {sheet:'box',width:1804,height:1389,rect,originalUrl:trachtenImage('box'),path:radius&&roundCard(rect,radius)};
}
// The three Misfitz sets use the same scanned back. Keep their edit keys separate.
export const misfitzBack=['back','牌背',{folder:'golly-misfitz',backRows:3}];
const box=['box','牌盒'],rules=['rules','规则'];
export const costumeCards=[
  {...faulkner,id:'many-folk-misfitz',title:'Many Folk Misfitz',year:'约 1906 年',
    source:wopc+'uk/faulkner/many-folk-misfitz',plates:[box,misfitzBack,rules],featured:['4-1','3-2','5-2'],
    pack:'72 张（24 组，每组 3 张）',
    excerptBy:'Rex Pitts',excerpt:'Many Folk Misfitz published by C.W. Faulkner & Co., c.1906. 72 cards. Issued later in a 54 card version.',
    shareRules:true,
    scansByFace:triptychs([[400,800,845],[400,800,859],[400,800,855],[400,797,851],[400,800,856],[400,801,860],[402,800,857],[399,804,864]],
      '非洲 加拿大 中国 希腊 法国 英格兰 拉普兰 日本 意大利 威尔士 西班牙 苏格兰 墨西哥 德国 亚述 俄罗斯 挪威 北美 爱尔兰 印度 荷兰 蒂罗尔 土耳其 摩洛哥'.split(' '),
      'area-002 124 156 300 250 826/gb-eng area-150/lapland 392 380 826/gb-wls 724 826/gb-sct 484 276 area-145/assyria 643 578 area-021 372 356 528 area-150/tyrol 792 504'.split(' '))},
  {...faulkner,id:'national-misfitz',title:'National Misfitz',year:'约 1900 年',illustrator:'George Lambert',
    source:wopc+'uk/faulkner/national-misfitz',plates:[box,misfitzBack],featured:['6-1','8-2','4-3'],
    pack:'72 张（24 组，每组 3 张）',
    excerptBy:'Rex Pitts',excerpt:'National Misfitz published by C.W. Faulkner & Co with representations of people from different parts of the world illustrated by George Lambert, c.1900.',
    scansByFace:triptychs([[407,806,854],[400,801,859],[401,802,862],[400,802,870],[401,800,864],[400,802,864],[405,802,867],[400,800,859]],
      '澳大利亚 法国 布洛涅 印度 爱尔兰 意大利 祖国 中国 荷兰人 土耳其帕夏 山姆大叔 威尔士 阳光南方 瑞士 吟游诗人 挪威 波斯 苏格兰 日本 Jappie_Chappie 约翰牛 加拿大 荷兰 东方'.split(' ').map(s=>s.replace('_',' ')),
      '036 250 250/city-fr-boulogne 356 372 380 - 156 528 792 840 826/gb-wls - 756 - 578 area-145/persia 826/gb-sct 392 392 826 124 528 -'.split(' '),
      ['Advance Australia','La Belle France','Boulogne','The Star of India','Old Ireland','From Italy','The Fatherland','The Heathen Chinee','A Hollander','A Turkish Pasha','Uncle Sam','Pretty Little Wales','The Sunny South','Switzerland','Troubador','Norway','From Persia','Scottie','From Far Japan','Jappie Chappie','John Bull','Canada','Dutch Land','From the East'])},
  {id:'trachten-quartett',featured:['4-1','4-3','2-4'],title:'Österreichisches Trachten-quartett',keywords:'奥地利 民族服饰 四联牌',locations:['world-040'],publisherPlaces:['world-040','at-9'],
    publisher:'Ferd Piatnik & Söhne',number:'282',year:'约 1960 年',source:wopc+'austria/piatnik/osterreichisches-trachten-quartett',
    columns:4,topics:['costume','folklore','games','quartet'].map(facet),reading:['rules','规则'],
    plates:[
      ['box','牌盒',trachtenBox([40,43,838,1284])],
      ['rules','Quartett-Spielregel　德文规则',{originalUrl:trachtenImage('rules')}],
      ['back','牌背　鹰与九州盾徽',trachtenBox([972,68,792,1260],.075)],
      ['pair','牌盒与牌背合照',trachtenBox()]
    ],pack:'36 张（9 组，每组 4 张）',
    context:['凭州徽凑成四联','左上角的盾徽把同一州的风景、男子、女子和儿童四张牌串在一起。随盒规则举了两个索牌的例子，「蒂罗尔，儿童」和「克恩顿，风景」。孩子即使还不识字，也能凭画面和盾徽找齐一组。'],
    excerptBy:'Rex Pitts',excerpt:'Each set shows a landscape, a man, woman and children, and the shield from the community or region of origin.',
    rules:[
      ['发牌','至少四人参加。洗牌后把牌平均发完。先将手里已经凑齐的四联牌放到桌上。'],
      ['索牌','发牌人右边的玩家先问。选自己已有一张或多张的一组，向任意一人索取所缺的牌。报出州名和画面类别即可，例如「蒂罗尔，儿童」或「克恩顿，风景」。'],
      ['轮替','被问的人有这张牌就须交出，提问者可以继续向任意玩家索牌。若对方没有，改由对方提问。最后集齐四联牌最多的人获胜。'],
      ['奖罚','开局时每人向公共池交相同金额。每放下一组完整的四联牌，从池中领取约定的奖励。误称自己没有被索取的牌，须向提问者付罚金。']
    ],
    // One row per state. The final scan holds three rows, with the original slot keys retained.
    scansByFace:[
      [1,'女子 儿童 风景 男子',283,449,[[6,4],[307,4],[608,4],[909,4]]],
      [1,'儿童 男子 女子 风景',282,447,[[6,465],[307,463],[608,466],[910,467]]],
      [2,'风景 男子 儿童 女子',286,455,[[8,6],[307,6],[608,5],[906,4]]],
      [2,'儿童 男子 风景 女子',286,454,[[8,471],[309,471],[609,472],[907,471]]],
      [3,'女子 男子 儿童 风景',286,450,[[9,5],[309,7],[608,7],[907,7]]],
      [3,'风景 女子 男子 儿童',285,450,[[10,463],[309,463],[608,463],[909,463]]],
      [4,'男子 女子 儿童 风景',280,445,[[6,6],[308,6],[611,6],[913,4]]],
      [4,'女子 儿童 男子 风景',280,444,[[6,460],[309,462],[611,463],[914,460]]],
      [4,'女子 男子 儿童 风景',280,444,[[6,919],[307,918],[609,918],[912,918]]]
    ].flatMap(([sheet,kinds,w,h,origins],i)=>austrianPlaces[i].map(({tags,label,group},k)=>{
      const rect=[...origins[k],w,h],slot=(i-(sheet-1)*2)*4+k+1;
      return {sheet,slot,group,title:kinds.split(' ')[k],printed:label,depicted:tags,
        width:1200,height:[921,932,920,1370][sheet-1],rect,path:roundCard(rect,.06),originalUrl:trachtenImage(sheet)};
    }))},
  {id:'ethnographic',featured:['1-2','2-5','2-2'],title:'Estonian Ethnographic Playing Cards',keywords:'爱沙尼亚 民族服饰 服饰纹样',locations:['world-233'],publisherPlaces:['world-233','city-ee-tallinn'],
    publisher:'Vprojekt',publisherRole:'委托方',year:'约 2005 年或更早',source:wopc+'estonia/estonian-ethnographic-playing-cards',plates:[box],
    pack:'52 张正牌、2 张 BUCK 牌、1 张标题牌',
    excerptBy:'Roddy Somerville',excerpt:'The court cards depict men, women, maids and boys in various traditional costumes from around Estonia.',
    scansByFace:['男子 姑娘 男孩 袖饰 男子 姑娘 男子 围裙下缘','男子 姑娘 男子 腰带 男子 女子 男子 头巾末端'].flatMap((line,i)=>
      sheet(i+1,[300,600+i,900],i?[440,881]:[443,886],line.split(' ').map((kind,j)=>{
        const place=i?[8,9,10,2,12,12,11,12][j]:j;
        return [kind,estonianCardPaths[place],estonianPlaces[place]];
      })))},
  {id:'national-costume',featured:['2-5','3-5','1-5','2-3'],title:'National Costumes of Mongolia',locations:['world-496'],keywords:'蒙古国 民族服饰 摄影 面具',publisher:'Wuyi Giant Colour Printing Co., Ltd.',publisherRole:'印制',publisherPlaces:['world-156','cn-zj'],
    source:wopc+'mongolia/national-costumes-of-mongolia',plates:[],pack:'54 张',
    excerptBy:'Peter Burnett',excerpt:'All 54 cards in this pack display different photographic examples of Mongolian national costume. The Aces of each suit portray characters wearing a mask, and perhaps performing a religious Mongolian dance.',
    scansByFace:['♦A Joker（黑） Joker（红）','♠A ♠2 ♠3 ♠8 ♠9 ♠10','♠J ♥K ♥Q ♥9 ♥8 ♥7','♥6 ♥5 ♥4 ♥A ♣K ♣Q','♣7 ♣6 ♣5 ♣2 ♣A ♦K','♦J ♦10 ♦9 ♦6 ♦5 ♦4'].flatMap((line,i)=>
      sheet(i,i===0?[402,803]:i===4?[408,802]:i===5?[399,800]:[400,800],[[634],[609,1218],[613,1226],[609,1218],[627,1250],[609,1217]][i],
        line.split(' ').map(title=>[title,['world-496']])))}
].map(set=>({...common,...set}));
