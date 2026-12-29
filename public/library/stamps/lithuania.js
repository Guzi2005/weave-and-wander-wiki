import {paragraphNote} from '../web-reference.js';

// Postal issues and WNS sets are distinct. The 2014 pair has its own registered set.
// Sources checked 2026-12-30. Each URL below points to the issue or its publication plan.
const post='https://www.post.lt/sites/default/files/';
const store='https://eparduotuve.post.lt/products/';
const bulletin=(number,page,file)=>({
  title:'立陶宛邮政 · Ekspresinformacija 第 '+number+' 期，第 '+page+' 页',
  url:post+file+'#page='+page
});
const first={title:'立陶宛邮政 · 2014-06-07 卡拉伊姆人首日封',
  url:store+'2014-06-07-pdv-tautines-mazumos-lietuvoje-karaimai'};
const original='Lietuvos tautinės mažumos ir bendrijos';
const issues=[
  ['LT014.2014','Karaimai',first],
  ['LT015.2014','Karaimai',first],
  ['LT023.2017','Žydai',{title:'立陶宛邮政 · 2017-09-23 犹太人邮票',url:store+'2017-09-23-lietuvos-tautines-mazumos-ir-bendrijos-zydai'}],
  ['LT014.2018','Totoriai',bulletin(108,3,'filatelija/express_108_lt.pdf')],
  ['LT016.2019','Lenkai',bulletin(108,15,'filatelija/express_108_lt.pdf')],
  ['LT021.2020','Baltarusiai',bulletin(116,9,'Ekspresinformacija%20116%20LT%201230%20didesnes%20kokybes.pdf')],
  ['LT011.2021','Rusai',bulletin(118,6,'ekspresinformacija/Ekspresinformacija%20118%20LT%20gera%20kokybe%200629.pdf')]
];
export function lithuanianIssues(registry,topic){
  const id='lt-communities';
  const reading={title:'LRT · 2021-06-11，文末回顾 2014 年以来各次发行',url:'https://www.lrt.lt/naujienos/lietuvoje/2/1429885/pasto-zenkle-iamzinta-vilniaus-dievo-motinos-emimo-i-dangu-katedra'};
  const group={id,postalKey:'LT-COMMUNITIES',href:topic+'&series='+id,region:'world-440',country:'立陶宛',
    code:'440',prefix:'LT',issuer:'Lietuvos paštas',title:'立陶宛少数民族与社群',original,names:[{lang:'lt',text:original}],reading};
  for(const [code,subject,source] of issues){
    const s=registry.get(code);
    const pair=source===first;
    if(!pair)s.group=group;
    s.names.push({lang:'lt',text:(pair?'Tautinės mažumos Lietuvoje':original)+'. '+subject});
    s.edition=pair?s.date:'2017–2021';
    s.size=({ 'LT014.2014':'35.5 × 30 mm','LT015.2014':'35.5 × 30 mm','LT023.2017':'30 × 37 mm','LT014.2018':'30 × 37 mm','LT016.2019':'37 × 30 mm' })[code];
    s.numberSource={...source,accessed:'2026-12-30'};
    s.reading=reading;
    s.scanSource={title:'票图 · Lietuvos paštas / UPU WNS · '+code+' 原始扫描',url:'https://www.wnsstamps.post/images/O/'+code+'.jpg'};
    if(pair)s.artist='I. Balakauskaitė';
    if(code==='LT023.2017')s.titleBasis='立陶宛邮政原题含 Žydai，WNS 英文题名仅列系列名';
    if(code==='LT011.2021')Object.assign(s,{artist:'A. Lubė',size:'37.5 × 30 mm',volume:'2.1',format:'50 枚（5 × 10）',motif:'维尔纽斯圣母安息主教座堂'});
    if(code==='LT021.2020')Object.assign(s,{
      holding:'VDKM S 32772/1',localNumber:'828',artist:'Aušrelė Ratkevičienė',size:'30 × 37.5 mm',volume:'2',
      printing:'拉脱维亚 · Baltijas Banknote SIA · 铜版纸，胶印',format:'自粘邮票，50 枚（10 × 5）',
      museum:{id:'vdkm',title:'维陶塔斯大帝战争博物馆（考纳斯）'},portal:'limis',
      reference:'https://www.limis.lt/valuables/e/805446/625459470',
      referenceTitle:'LIMIS · Vytauto Didžiojo karo muziejus · VDKM S 32772/1 · 馆藏记录与扫描图（2024-01-04 更新）',
      subject:'票面服饰',description:costumeNote(source)
    });
  }
  return group;
}

function costumeNote(source){
  const text='据立陶宛邮政介绍，票中女子穿长袖衬衫、裙子（spadnitsa）和围裙，衬衫领口与袖子上有刺绣，头发藏在头巾（nametka）下。';
  return text+paragraphNote('lt-828-costume',{...source,section:'第 828 号邮票说明首段，译述',accessed:'2026-12-30'},text);
}
