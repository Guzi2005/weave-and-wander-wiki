import {fuCurators,fuDirectory,fuHref,fuMuseums,fuOrigin,fuTitle,roomNames} from './fu-index.js';
import {fuRooms} from './fu-rooms.js';

const folder='/assets/research/fu/';
const accessed='2026-12-30';
const source=(title,url,section,author)=>({title,url,section,author,accessed});
const seto='https://www.setomuuseum.ee/en/';
const commons='https://commons.wikimedia.org/wiki/File:';
const siteId='fu-dataspace',liv='livonian-clothing',set='seto-clothing';
const hub={label:fuTitle,href:fuHref,category:'馆藏与影像'};
const museums=[
  ['skm-fi','fi','Suomen kansallismuseo','National Museum of Finland','赫尔辛基','Mannerheimintie 34, Helsinki',
    60.1749,24.9294,'https://suomenkansallismuseo.fi/en/','fi2-logo.svg','fi0','Kansallismuseo_Helsinki.jpg','Mahlum',
    '赫尔辛基的馆舍建于 1906 至 1910 年，1916 年向公众开放。','https://suomenkansallismuseo.fi/kohde/kansallismuseo/kansallismuseon-historia/',
    'Kansallismuseon historia','Yleisölle vuonna 1916 avautunut museorakennus','赫尔辛基主楼入口'],
  ['erm-ee','et','Eesti Rahva Muuseum','Estonian National Museum','塔尔图','Muuseumi tee 2, Tartu',
    58.395645,26.745595,'https://www.erm.ee/en','erm-logo.svg','erm0','Eesti_Rahva_Muuseumi_peahoone_13.jpg','Arp Karm',
    '博物馆于 1909 年在塔尔图成立，纪念民俗资料收集者 Jakob Hurt，并保存他留下的资料。馆方从民族学角度研究日常生活与文化。','https://www.erm.ee/en/about-us/about-the-museum/the-museum/',
    'The Museum · 1909','The Estonian National Museum is a cultural history museum with an ethnological focus.','拉迪主楼 · 鸟瞰'],
  ['neprajz','hu','Néprajzi Múzeum','Museum of Ethnography','布达佩斯','Dózsa György út 35, Budapest',
    47.5115,19.0814,'https://www.neprajz.hu/en','hu-logo.svg','hu0','Néprajzi_Múzeum_(40).jpg','Elekes Andor',
    '馆史以 1872-03-05 为创立日。这一天，János Xántus 受任为匈牙利国家博物馆民族志部的保管人。','https://www.neprajz.hu/en/muzeumrol/a-muzeum-tortenete.html',
    'The History of the Museum of Ethnography','The history of science considers March 5, 1872, to be the museum’s founding date.','城市公园新馆'],
  ['varska','et','Värska talumuuseum','Värska Farm Museum','韦尔斯卡','Pikk 56, Värska',
    57.94306,27.65083,seto+'varska-farm-museum','varska-logo.png','vb1','Setu_museum_entry.jpg','Onchigor',
    '这座露天博物馆以农庄为展场，展示约一百年前塞托家庭的生活。',null,
    'Värska Farm Museum','This open-air museum farm provides a great insight into the life of a Seto family a hundred years ago.','农庄入口'],
  ['obinitsa','et','Obinitsa muuseum','Obinitsa Museum','奥比尼察','Muuseumi 10, Obinitsa',
    57.81,27.44278,seto+'obinitsa-museum','obinitsa-logo.png','ob1','Obinitsa_muuseum_(2015).jpg','Ivo Kruusamägi',
    '馆内展览以百年前塞托妇女的生活为主题，涉及歌唱传统与手工艺。',null,
    'Obinitsa museum','The museum features an exciting exhibition about the lives of Seto women a hundred years ago.','木屋展馆'],
  ['saatse','et','Saatse muuseum','Saatse Museum','萨采','Muuseumi, Samarina küla, Setomaa vald',
    57.88194,27.785,seto+'saatse-museum','saatse-logo.png','sa0','Saatse_Seto_Museum1.jpg','NOSSER',
    '一楼分为两个展区。其中较早布置的展区用照片、实物、故事和影片片段讲述萨采地区的历史。',null,
    'Saatse museum',"On the first floor, you'll find two different exhibition spaces.",'萨采馆正面'],
  ['moniste','et','Mõniste Talurahvamuuseum','Mõniste Rural Life Museum','库齐','Kuutsi küla, Rõuge vald, Võrumaa',
    57.58333,26.53333,'https://vanavorumaamuuseumid.ee/monistemuuseum/','mo-logo.svg','mo0','Mõniste_muuseum.jpg','Taurus404',
    '这座露天博物馆介绍周边农民在 19 世纪下半叶的生活。其前身是默尼斯泰地方史小组，成立会议于 1948-10-22 召开。','https://vanavorumaamuuseumid.ee/monistemuuseum/muuseumist/',
    'Muuseumi lugu','Mõniste Talurahvamuuseum on vabaõhumuuseum, mille põhieesmärk on anda tõetruu pilt ümbruskonna talurahva eluolust 19. sajandi teisel poolel.','乡村博物馆 · 冬季']
];
const orgs=museums.map(([id,lang,native,english,place,address,lat,lng,url,logo,key,file,author,summary,about,title,quote,buildingName])=>{
  const [country,regionId]=({fi:['芬兰','world-246'],hu:['匈牙利','world-348'],et:['爱沙尼亚','world-233']})[lang];
  const summaryReference=source(title,about||url,'馆史与展陈介绍',native);
  const facadeSource=commons+encodeURIComponent(file);
  const branch={varska:'varska-talumuuseum',obinitsa:'obinitsa-muuseum',saatse:'saatse-muuseum'}[id];
  const sources=[summaryReference,branch
    ?source(native,'https://www.setomuuseum.ee/et/'+branch,'分馆联系信息区的专属馆徽与地址','Setomaa Muuseumid')
    :source(native,url,'馆方页首标志、联系地址',native),
    source(buildingName,facadeSource,'馆舍示意图据实景补绘',author)];
  const sections=[];
  if(id==='erm-ee'){
    const reference=source('Setu rahvariietes naine','https://www.muis.ee/museaalview/1777166','Tartumaa Muuseumi fotokogu · ERM TM Fk 2001',native);
    sections.push({key:'tartumaa',title:'原塔尔图县博物馆摄影收藏',text:'爱沙尼亚博物馆门户将这张塞托妇女照片登记在爱沙尼亚国家博物馆的塔尔图县博物馆摄影收藏下。',reference,sourceUrl:reference.url,origin:'original-edited'});
    sources.push(reference);
  }
  if(id==='moniste')sources.push(source('Kuutsi','https://en.wikipedia.org/wiki/Kuutsi','村落定位，非入口坐标','Wikipedia'));
  return {id,title:fuMuseums[id],kind:'institutions',institutionType:'博物馆',curated:true,country,regionId,nodeRefs:['#/region/'+regionId],
    place,address,url,coordinates:{lat,lng,label:id==='moniste'?'Kuutsi 村 · 示意位置':buildingName},
    names:[{lang,text:native},{lang:'en',text:english}],logo:folder+logo,logoLabel:branch?native+' · 分馆标志':undefined,buildingSticker:true,buildingName,cover:folder+key+'-skyline.webp',
    facadeSource,facadeCredit:author+(lang==='fi'?' · 原图公有领域，馆舍由 AI 补绘':' · 原图与 AI 补绘均依 CC BY-SA 4.0 许可'),facadeLabel:'参考实景',
    facadeLicense:lang==='fi'?'https://creativecommons.org/publicdomain/mark/1.0/':'https://creativecommons.org/licenses/by-sa/4.0/',
    facadeWidth:lang==='fi'?1030:2150,logoBox:branch?[80,8,300,378]:lang==='fi'?[65,20,980,288]:[36,10,800,255],
    summary,summaryOrigin:'original-edited',summaryHeading:'馆史与展陈',summaryReference,summarySourceUrl:summaryReference.url,
    summaryQuote:quote,summaryLanguage:id==='moniste'?'et':lang==='fi'?'fi':'en',sections,sources,
    relatedResources:[siteId,...(['skm-fi','erm-ee'].includes(id)?[liv,set]:[set])],
    relatedLinks:[{...hub,href:fuDirectory('repository',fuMuseums[id])}]};
});
const siteSource=source('Finno-Ugric Dataspace',fuOrigin+'index.php?title=Main_Page','Photographs、Garments','Reprex');
const site={id:siteId,title:'芬兰－乌戈尔数据共享空间',names:[{lang:'en',text:'Finno-Ugric Data Sharing Space'}],
  kind:'websites',url:siteSource.url,curated:true,logo:folder+'fu-logo.jpg',cover:folder+'fu-site.webp',coverFit:'contain',
  summary:'这个项目把不同机构保存的有形与非物质文化资料联系起来。本站收录利沃尼亚与塞托服饰集合、两场线上展及相关摄影记录。摄影原件与局部、修整图分别标注。',
  summaryOrigin:'original-edited',summaryReference:siteSource,summarySourceUrl:siteSource.url,relatedLinks:[hub],
  relatedResources:[liv,set,'textilebase','lebm',...orgs.map(m=>m.id)],
  sources:[siteSource,...[['Item:Q1099','Traditional Livonian Clothing Collection'],['Item:Q4052','Traditional Seto Clothing Collection'],
    ['Traditional_Seto_Clothing_Collection','Seto · Original collection'],['Seto_Historical_Photography_Collection','Seto Historical Photography Collection'],
    ['Item:Q896','Livonian Photography Collection'],['Item:Q4665','Livonian Historical Photography Collection']].map(([path,title])=>source(title,fuOrigin+path,'集合与图像记录','Reprex')),
    source('Finno-Ugric Data Sharing Space','https://zenodo.org/communities/finnougricdataspace/','项目标志','Zenodo'),
    source('The Finno-Ugric Data Sharing Space','https://reprex.nl/project/finnougricdataspace/','项目介绍及站点截图','Reprex')]};

function exhibition(prefix,id,title,foreign,url){
  const keys=Object.keys(fuRooms).filter(k=>k.startsWith(prefix));
  const intro=source(foreign,url,'Introduction',fuCurators);
  const sections=keys.map(k=>{
    const {url,texts,quote,images}=fuRooms[k];
    const reference=source(roomNames[k],url,'展厅正文及图注',fuCurators);
    return {key:k,title:roomNames[k],origin:'original-edited',original:quote,originalLang:'en',sourceUrl:url,
      text:texts.map(([,s])=>s).join('\n'),reference,
      citedParagraphs:texts.map(([p,text])=>({text,ref:{...reference,section:p?'正文第 '+p+' 段'+(k==='l0'&&p===2?' · 转引 Dērings 2016，第 165 页':''):'图廊及展签'}})),
      directory:images.length?fuDirectory('room',roomNames[k]):null};
  });
  const exhibits=keys.flatMap(k=>fuRooms[k].images.map(([recordId,hash])=>({recordId,cover:folder+hash+'-sm.webp',room:k})));
  const isLiv=id===liv;
  const sources=[intro,...sections.map(s=>s.reference),source('CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/','展览文字摘译，图片按各文件授权','Wikipedia')];
  if(isLiv)sources.push({bookId:'WW-BIB-FU-15668562',title:'Linked Open Datasets on Traditional Livonian Clothing'},
    {bookId:'WW-BIB-FU-15668712',title:'Remapping the Livonian Coast'});
  return {id,title,kind:'exhibitions',online:true,names:[{lang:'en',text:foreign}],curator:fuCurators,host:'Reprex · Vikipeedia GLAM',curated:true,
    url,country:isLiv?'拉脱维亚':'爱沙尼亚',regionId:isLiv?'world-428':'world-233',cover:exhibits[isLiv?2:1].cover.replace('-sm.webp','.webp'),posterCover:true,
    summary:isLiv?'原展按服装、头饰、鞋袜、手套、配件、婚服与历史照片分厅。103 件实物中，新娘头饰 SU4106:410 有四幅图。':'这是一场线上试展。导言之后有六个展厅，布达佩斯厅原页仅列标题。连指手套厅与利沃尼亚展共用五双手套。',
    summaryReference:intro,summaryOrigin:'original-edited',summarySourceUrl:url,sections,exhibits,sources,
    relatedResources:[siteId,...(isLiv?['skm-fi','erm-ee','lnvm']:orgs.map(m=>m.id))],relatedLinks:[hub]};
}
// The museum owns the objects. Its catalogue and the Finno-Ugric portal
// describe the same coat under different identifiers.
const museum=orgs.find(row=>row.id==='neprajz');
const home='https://gyujtemeny.neprajz.hu/hu/';
const ref=(title,url,section)=>({title,url,section,author:'Néprajzi Múzeum',accessed:'2027-01-02'});
const collections=ref('Online gyűjtemény',home,'Gyűjteményeink');
const search=ref('Műtárgyak',home+'collection/','Összetett keresés');
const textiles=ref('Collection of Textiles and Costumes',
  'https://www.neprajz.hu/en/gyujtemenyek/collections-of-artefacts/collection-of-textiles/collection_of_textiles_and_costumes.html',
  '馆藏范围与早期征集，第 1–2 段');
const collection={id:'neprajz-collection',kind:'websites',title:'匈牙利民族志博物馆馆藏数据库',
  names:[{lang:'hu',text:'Online gyűjtemény'},{lang:'en',text:'Online Collection'}],
  host:museum.title,catalogLabel:'馆藏数据库',url:home,country:museum.country,place:museum.place,regionId:museum.regionId,
  nodeRefs:[...museum.nodeRefs],relatedResources:[museum.id],curated:true,
  logo:museum.logo,cover:folder+'neprajz-collection.jpg',coverFit:'contain',
  siteImages:[{src:museum.logo,alt:'Néprajzi Múzeum',view:{scale:.86}},
    {src:folder+'neprajz-collection.jpg',alt:'Online gyűjtemény ｜ Online Collection'}],
  summary:'馆藏分为纺织与服饰、习俗与游戏、摄影、手稿等专藏。地域专藏包括非洲、美洲、亚洲、欧洲和大洋洲。',
  summaryOrigin:'original-edited',summaryReference:collections,summarySourceUrl:home,
  sections:[{key:'search',title:'馆藏检索',origin:'original-edited',reference:search,sourceUrl:search.url,
    text:'高级检索可按藏品名称、题名或登录号查找。制作、使用和采集各有独立的起止时间，还可筛选附图、有题记、有文献引用或展出的藏品。'}],
  sources:[collections,search,ref('Online gyűjtemény','https://gyujtemeny.neprajz.hu/hero.jpg','馆方首页分享题图 © Néprajzi Múzeum'),
    ref('Online Collection','https://www.neprajz.hu/en','Collections 导航及页首馆徽')]};
museum.names.push({lang:'zh',text:'匈牙利民族志博物馆'});
museum.relatedResources.unshift(collection.id);
museum.sections.push({key:'textiles',title:'纺织与服饰收藏',origin:'original-edited',reference:textiles,sourceUrl:textiles.url,
  text:'这项专藏收录历史上匈牙利疆域内的匈牙利民间服饰、民族服装和家用织物，制作工具另行归类。早期征集与三次展览有关，分别是 1873 年维也纳世界博览会、1885 年布达佩斯全国展览会和 1896 年千年纪念展。'});
museum.sources.push(textiles,collections);
site.relatedLinks.push({label:'NM 97015 男式厚呢外套',category:'服饰图鉴',href:'#/asset/WW-FU-NM-97015'});
export const fuResources=[...orgs,site,collection,
  exhibition('l',liv,'利沃尼亚传统服饰','Traditional Livonian Clothing','https://et.wikipedia.org/wiki/Vikipeedia:GLAM/Traditional_Livonian_Clothing/Introduction'),
  exhibition('s',set,'塞托传统服饰','Traditional Seto Clothing','https://et.wikipedia.org/wiki/Vikipeedia:GLAM/Traditional_Seto_Clothing')];
