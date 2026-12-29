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

const faulkner={place:'英国',region:'world-826',publisher:'C. W. Faulkner & Co.',keywords:'Misfitz 拼人纸牌 各地服饰',seriesName:'Misfitz'};
const common={category:'playing',credit:'The World of Playing Cards'};
const wopc='https://www.wopc.co.uk/';
const box=['box','牌盒'],back=['back','牌背'],rules=['rules','规则'];
export const costumeCards=[
  {...faulkner,id:'many-folk-misfitz',title:'Many Folk Misfitz',year:'约 1906 年',city:'伦敦',cityId:'city-gb-london',
    source:wopc+'uk/faulkner/many-folk-misfitz',plates:[box,back,rules],featured:['4-1','3-2','5-2'],
    description:'此版共 72 张，按原牌题签拼成 24 个人物。每个人物由头部、躯干和双腿三张牌组成。后出的版本减为 54 张。',
    shareRules:true,
    scansByFace:triptychs([[400,800,845],[400,800,859],[400,800,855],[400,797,851],[400,800,856],[400,801,860],[402,800,857],[399,804,864]],
      '非洲 加拿大 中国 希腊 法国 英格兰 拉普兰 日本 意大利 威尔士 西班牙 苏格兰 墨西哥 德国 亚述 俄罗斯 挪威 北美 爱尔兰 印度 荷兰 蒂罗尔 土耳其 摩洛哥'.split(' '),
      'area-002 124 156 300 250 826/gb-eng area-150/lapland 392 380 826/gb-wls 724 826/gb-sct 484 276 area-145/assyria 643 578 area-021 372 356 528 area-150/tyrol 792 504'.split(' '))},
  {...faulkner,id:'national-misfitz',title:'National Misfitz',year:'约 1900 年',illustrator:'George Lambert',
    source:wopc+'uk/faulkner/national-misfitz',plates:[box,back],featured:['6-1','8-2','4-3'],
    description:'George Lambert 为这套牌绘制了 24 个人物，每人分作三张，共 72 张。其中既有布洛涅、威尔士等地的服饰，也有山姆大叔、约翰牛等拟人形象。',
    scansByFace:triptychs([[407,806,854],[400,801,859],[401,802,862],[400,802,870],[401,800,864],[400,802,864],[405,802,867],[400,800,859]],
      '澳大利亚 法国 布洛涅 印度 爱尔兰 意大利 祖国 中国 荷兰人 土耳其帕夏 山姆大叔 威尔士 阳光南方 瑞士 吟游诗人 挪威 波斯 苏格兰 日本 Jappie_Chappie 约翰牛 加拿大 荷兰 东方'.split(' ').map(s=>s.replace('_',' ')),
      '036 250 250/city-fr-boulogne 356 372 380 - 156 528 792 840 826/gb-wls - 756 - 578 area-145/persia 826/gb-sct 392 392 826 124 528 -'.split(' '),
      ['Advance Australia','La Belle France','Boulogne','The Star of India','Old Ireland','From Italy','The Fatherland','The Heathen Chinee','A Hollander','A Turkish Pasha','Uncle Sam','Pretty Little Wales','The Sunny South','Switzerland','Troubador','Norway','From Persia','Scottie','From Far Japan','Jappie Chappie','John Bull','Canada','Dutch Land','From the East'])},
  {id:'trachten-quartett',title:'Österreichisches Trachten-quartett',keywords:'奥地利 民族服饰 四联牌',place:'奥地利',region:'world-040',
    publisher:'Ferd Piatnik & Söhne',number:'282',year:'约 1960 年',source:wopc+'austria/piatnik/osterreichisches-trachten-quartett',
    plates:[box,rules],description:'全套 36 张，按奥地利九个州分为九组。每组用相同的州徽标识，分别画出当地的风景、男子、女子和儿童。牌下方印有州名和地点，维也纳组的人物牌标注比德迈时期。',
    rules:[
      ['发牌','至少四人参加。洗牌后把牌平均发完。先将手里已经凑齐的四联牌放到桌上。'],
      ['索牌','发牌人右边的玩家先问。选自己已有一张或多张的一组，向任意一人索取所缺的牌。报出州名和画面类别即可，例如「蒂罗尔，儿童」或「克恩顿，风景」。'],
      ['轮替','被问的人有这张牌就须交出，提问者可以继续向任意玩家索牌。若对方没有，改由对方提问。最后集齐四联牌最多的人获胜。'],
      ['奖罚','开局时每人向公共池交相同金额。每放下一组完整的四联牌，从池中领取约定的奖励。误称自己没有被索取的牌，须向提问者付罚金。']
    ],
    scansByFace:[[[300,600,900],[458,921]],[[301,600,900],[465,932]],[[302,601,900],[460,920]],[[298,599,900],[455,912,1370]]].flatMap(([x,y],i)=>{
      const kinds=['女子 儿童 风景 男子','儿童 男子 女子 风景','风景 男子 儿童 女子','儿童 男子 风景 女子','女子 男子 儿童 风景','风景 女子 男子 儿童','男子 女子 儿童 风景','女子 儿童 男子 风景','女子 男子 儿童 风景'];
      const rows=austrianPlaces.slice(i*2,i*2+y.length).flatMap((group,j)=>group.map(({tags,label},k)=>[kinds[i*2+j].split(' ')[k],tags,label]));
      return sheet(i+1,x,y,rows);
    })},
  {id:'ethnographic',featured:['1-4','2-5','2-2'],title:'Estonian Ethnographic Playing Cards',keywords:'爱沙尼亚 民族服饰 服饰纹样',place:'爱沙尼亚',region:'world-233',
    publisher:'Vprojekt',publisherRole:'委托方',year:'约 2005 年或更早',source:wopc+'estonia/estonian-ethnographic-playing-cards',plates:[box],
    description:'人物牌以 K、E、S 标示，牌脚用英文注明人物与地方。四张 Ä 牌分别展示袖饰、围裙下缘、腰带和头巾末端的纹样。这里收录全部 12 张人物牌和 4 张纹样牌。',
    scansByFace:['男子 姑娘 男孩 袖饰 男子 姑娘 男子 围裙下缘','男子 姑娘 男子 腰带 男子 女子 男子 头巾末端'].flatMap((line,i)=>
      sheet(i+1,[300,600+i,900],i?[440,881]:[443,886],line.split(' ').map((kind,j)=>{
        const place=i?[8,9,10,2,12,12,11,12][j]:j;
        return [kind,estonianCardPaths[place],estonianPlaces[place]];
      })))},
  {id:'national-costume',title:'National Costumes of Mongolia',place:'蒙古',keywords:'蒙古国 民族服饰 摄影',publisher:'Wuyi Giant Colour Printing Co., Ltd.',publisherRole:'印制',region:'world-156',year:'',
    source:wopc+'mongolia/national-costumes-of-mongolia',plates:[],description:'全套 54 张，每张采用不同的蒙古服饰照片。图录公开的六幅合图共展示 33 张，包括四张 A 和两张 Joker。牌面未列各套服饰的族属或地方名称。',
    scansByFace:['♦A Joker（黑） Joker（红）','♠A ♠2 ♠3 ♠8 ♠9 ♠10','♠J ♥K ♥Q ♥9 ♥8 ♥7','♥6 ♥5 ♥4 ♥A ♣K ♣Q','♣7 ♣6 ♣5 ♣2 ♣A ♦K','♦J ♦10 ♦9 ♦6 ♦5 ♦4'].flatMap((line,i)=>
      sheet(i,i===0?[402,803]:i===4?[408,802]:i===5?[399,800]:[400,800],[[634],[609,1218],[613,1226],[609,1218],[627,1250],[609,1217]][i],
        line.split(' ').map(title=>[title,['world-496']])))}
].map(set=>({...common,...set}));
