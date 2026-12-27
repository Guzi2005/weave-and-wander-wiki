import {wikiIndex,wikiGerman,wikiJapanese,wikiAmerican} from '../experience/plaid/wiki-setts.js';
import {CLANS} from '../experience/plaid/catalogue.js';

export const douglasId='WW-BIB-SCOTCH-TARTAN-SETTS-1949';
export const blackId='WW-BIB-BLACK-TARTANS-1959';
import {references} from './sett-comparison.js';
const dir='/assets/research/tartan/';
const museum='https://scottishtartansmuseum.org/';
const clan='https://macinnes.org/';
const register='https://www.tartanregister.gov.uk/';
const archive='https://www2.cs.arizona.edu/patterns/weaving/';
const pdf=archive+'monographs/dhc_tar.pdf';
export const tartanId='WW-PAT-SC-TARTAN';
const album={label:'格纹 Tartan',href:'#/asset/'+tartanId,category:'纹样',cover:'/assets/patterns/tartan/black-watch-277.webp'};
export const accessibleTartans=CLANS.filter(t=>t.sett&&!t.restricted);
export const douglasPatterns=accessibleTartans.filter(t=>t.publication==='1949');
export const bookSetts=new Map([
  [douglasId,douglasPatterns],
  [blackId,accessibleTartans.filter(t=>t.bookId===blackId)]
]);
export function patternCard(t){
  const id=(t.region?'WW-PAT-TARTAN':tartanId)+'-'+t.id;
  return {id,label:t.variant?t.name:t.name.split(' · ')[0],href:'#/asset/'+id,category:t.variant||t.id==='scott-vestiarium'?t.publication:t.ref?'SRT '+t.ref:'PDF 第 '+(t.page||t.countUrl.split('#page=')[1])+' 页',cover:'/assets/patterns/tartan/'+t.id+'.webp'};
}
function site(key,id,title,english,url,host,details,links){
  const logo=dir+(details.mark||key+'.webp'),cover=dir+(details.home||key+'-home.webp');
  return {id,title,names:[{lang:'en',text:english}],kind:'websites',url,host,logo,cover,logoOnly:true,siteSplit:32,
    siteImages:[{src:logo,alt:title+'标志',view:{scale:.9}},{src:cover,alt:title+'首页',homepage:true}],
    curated:true,summarySourceUrl:url,summaryOrigin:'original-edited',...details,
    sections:(details.sections||[]).map(part=>({...part,origin:'original-edited'})),
    sources:[[english,url],...links].map(([title,url])=>({title,url,author:host,accessed:details.checked||'2026-12-21'}))};
}
const wikipedia='https://www.wikipedia.org/';
const commons='https://commons.wikimedia.org/';
export const tartanSites=[
  site('wikipedia','wikipedia','维基百科','Wikipedia',wikipedia,'Wikimedia Foundation',{
    mark:'wikipedia.png',home:'wikipedia-home.jpg',checked:'2026-12-26',
    summary:'自由的百科全书',summaryOrigin:'original',summarySourceUrl:'https://zh.wikipedia.org/',
    relatedResources:['wikimedia-commons'],
    relatedLinks:[album,...accessibleTartans.filter(t=>t.plate||t.region||t.countUrl.startsWith('https://en.wikipedia.org/')).map(patternCard)]
  },[['List of tartans',wikiIndex],['Vestiarium Scoticum','https://en.wikipedia.org/wiki/Vestiarium_Scoticum#Tartans'],['スコットランドの衣類',wikiJapanese],['Liste schottischer Tartans',wikiGerman],['List of U.S. state tartans',wikiAmerican],['Clan MacLeod','https://en.wikipedia.org/wiki/Clan_MacLeod#Clan_tartan']]),
  site('commons','wikimedia-commons','维基共享资源','Wikimedia Commons',commons,'Wikimedia Foundation',{
    mark:'commons.svg',home:'commons-home.jpg',checked:'2026-12-26',
    summary:'维基共享资源收集并提供可自由使用的图像、声音和视频文件。',summarySourceUrl:commons+'wiki/Commons:Welcome',
    relatedResources:['wikipedia'],relatedLinks:accessibleTartans.filter(t=>t.countUrl.startsWith(commons)||t.id.startsWith('macleod-')&&t.ref).map(patternCard)
  },[['Commons:Welcome',commons+'wiki/Commons:Welcome']]),
  site('stm','scottish-tartans-museum','苏格兰格纹博物馆与遗产中心官网','The Scottish Tartans Museum and Heritage Center',museum,'The Scottish Tartans Museum and Heritage Center, Inc.',{
    country:'美国',regionId:'world-840',place:'美国 · 北卡罗来纳州 · 富兰克林',address:'86 E. Main St., Franklin, NC 28734',
    summary:'博物馆于 1988 年在美国北卡罗来纳州海兰兹创立，1994 年迁至富兰克林。馆方通过展陈与教育活动介绍苏格兰高地服饰和格纹，服务当地的苏格兰裔社群。',
    sections:[{key:'collections',title:'展览与教育资源',sourceUrl:museum,text:'从网站的博物馆栏目可以查询参观信息。教育栏目介绍格纹、苏格兰裙和馆藏珍本，馆方另提供通往苏格兰格纹登记册的检索入口。'}],
    relatedResources:['scottish-register-of-tartans'],relatedLinks:[album]
  },[['Old & Rare Books',museum+'education/old-rare-books/']]),
  site('mac','clan-macinnes','麦金尼斯氏族国际协会','Clan MacInnes International',clan,'Clan MacInnes International',{
    summary:'协会网站为散居各地的 MacInnes 氏族成员提供交流渠道。站内可以查阅氏族历史、家谱和纹章资料，也能找到会刊与聚会消息。',
    sections:[{key:'setts',title:'氏族格纹',sourceUrl:clan+'tartans/tartan1.html',text:'协会用 TS 编号区分不同织样。Onich 款、古狩猎款、红格和常规礼服款均列出线数与色码。古狩猎款的归属尚有异说。红格页将 MacInnes 与 Innes 两种近似配方并列，差别可从红色主带的根数看出。'},
      {key:'variants',title:'其他版本',sourceUrl:clan+'tartans/tartan6.html',text:'Dalgliesh 礼服款（TS6766）和 Homecoming（TS7815）在登记册中列有使用限制。The Isle Mill 的红格仅有样图。三者均可从下方来源查阅。'}],
    relatedLinks:accessibleTartans.filter(t=>t.countUrl.startsWith(clan)).map(patternCard),relatedResources:['scottish-register-of-tartans']
  },[...CLANS.filter(t=>t.countUrl?.startsWith(clan)).map(t=>[t.name,t.countUrl]),['Red MacInnes · The Isle Mill',clan+'tartans/tartan5.html']]),
  site('srt','scottish-register-of-tartans','苏格兰格纹登记册','The Scottish Register of Tartans',register,'National Records of Scotland',{
    country:'英国',regionId:'world-826',place:'苏格兰 · 爱丁堡',address:'2 Princes Street, Edinburgh, EH1 3YY',
    summary:'苏格兰国家档案机构管理的格纹登记平台。公众可以检索、比对格纹设计，查询每条记录的名称、类别、设计者和使用限制。网站也受理新设计的登记申请。',
    sections:[{key:'count',title:'织造记录',sourceUrl:register+'threadcount',text:'线数表以字母表示颜色，数字表示该色连续排列的纱线根数。对称格纹可记到折返点，再按相反方向读取。申请获取登记的线数资料需登录。'}],
    relatedLinks:[album,...accessibleTartans.filter(t=>t.ref||t.registration).map(patternCard)]
  },[['Threadcount',register+'threadcount'],['MacInnes',register+'qResults?searchString=macinnes']]),
  site('az','arizona-weaving','亚利桑那大学织造文献数字档案','On-Line Digital Archive of Documents on Weaving and Related Topics',archive,'University of Arizona',{
    country:'美国',regionId:'world-840',summary:'档案收集织造、篮编、蕾丝等领域的图书、期刊、手稿、专利和图版。读者可按文献类型、主题或语言浏览。馆藏多为纸本文献的数字副本，也包括为网络撰写的资料。',
    relatedLinks:[album]
  },[['Monographs',archive+'monographs.html'],['Scotch Tartan Setts',pdf]])
];
export function settSources(t){
  const refs=[];
  if(t.publication==='1949'){
    const page=t.page||Number(t.countUrl.split('#page=')[1]);
    refs.push({record_id:douglasId,title:'Scotch Tartan Setts',pages:'PDF 第 '+page+' 页',site_id:'arizona-weaving',url:t.countUrl,author:'Harriet C. Douglas',year:'1949'});
  }else if(t.bookId===blackId){
    refs.push({record_id:blackId,title:'The Sett and Weaving of Tartans',pages:'PDF 第 '+t.page+' 页',extraPage:references[t.id]?.page?{page:references[t.id].page,label:'实物'}:undefined,site_id:'arizona-weaving',url:t.countUrl,author:'Mary E. Black',year:'1959'});
  }else if(t.countUrl.startsWith(clan)){
    refs.push({site_id:'clan-macinnes',url:t.countUrl,title:t.name,author:'Clan MacInnes International'});
  }
  const addWiki=(url,title,language='en',figure='')=>refs.push({site_id:url.startsWith(commons)?'wikimedia-commons':'wikipedia',title,url,language,figure,accessed:'2026-12-26'});
  if(t.plate){
    addWiki(t.enUrl,'Vestiarium Scoticum','en','Plate '+t.plate);
    addWiki(t.jaUrl,'スコットランドの衣類','ja','図版 '+t.jpPlate);
  }
  if(t.registration)refs.push({site_id:'scottish-register-of-tartans',url:register+'tartanDetails?ref='+t.registration.ref,
    title:t.clan+' · SRT '+t.registration.ref,figure:'Registration notes',author:'The Scottish Register of Tartans',language:'en',accessed:'2026-12-26'});
  if(t.region)addWiki(wikiAmerican,'List of U.S. state tartans','en',t.clan);
  if(t.countUrl.startsWith(commons))addWiki(t.countUrl,t.countUrl.includes('Scott_tartan')?'Scott tartan (Vestiarium Scoticum)':t.clan+' tartan');
  if(t.countUrl.includes('/wiki/Clan_MacLeod'))addWiki(t.countUrl,'Clan MacLeod');
  const image=references[t.id];
  if(image?.author)addWiki(image.url,image.author+' · '+t.name);
  if(t.ref)refs.push({site_id:'scottish-register-of-tartans',url:t.url,title:'SRT '+t.ref,author:'The Scottish Register of Tartans'});
  return refs;
}
