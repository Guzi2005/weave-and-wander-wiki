const site='https://cartipostale.cimec.ro/',inp='https://patrimoniu.ro/',dir='/assets/research/stomff/';
const author='Institutul Național al Patrimoniului',name='罗马尼亚国家遗产研究所';
const address=inp+'ro/profiles/sediu-si-date-de-contact',role=inp+'ro/articles/viziuni-si-valori';
const common={country:'罗马尼亚',regionId:'world-642',nodeRefs:['#/region/world-642'],place:'罗马尼亚，布加勒斯特',
  curated:true,summaryOrigin:'original-edited'};
const source=(title,url,by=author)=>({author:by,title,url,accessed:'2026-12-30'});
export const stomffResources=[
  {...common,id:'stomff',kind:'websites',showHostLocation:true,sidebarMap:'CIMEC 办公地址',title:'安德烈·什托姆夫明信片集',
    names:[{lang:'ro',text:'Cărți poștale. Colecția Andrei Ștomff'}],url:site,host:name,
    logo:dir+'heading.png',cover:dir+'home.png',relatedResources:['inp-romania'],
    siteImages:[{src:dir+'heading.png',alt:'目录首页原题字'},{src:dir+'home.png',alt:'明信片目录首页，2026-12-30',homepage:true}],
    address:'Piaţa Presei Libere nr. 1, Corp B3, parter, sector 1, Bucureşti 013701',
    coordinates:{lat:44.4800285,lng:26.0697898,label:'CIMEC 办公地址附近'},
    summarySourceUrl:site,summary:'目录按主题陈列安德烈·什托姆夫收藏的明信片，可按寄发状态、单色或彩色及地点筛选，也可从地图浏览。[1]',
    sections:[{key:'edition',title:'目录与版本',origin:'original-edited',text:'第 2065 条收录尼古拉王子肖像的正反两面。正面左下印有 34，检索时要区分这两个号码。[2] 页脚链接至国家遗产研究所的 CIMEC 部门，地图标注该部门的办公地址。[1][3]'}],
    sources:[source('首页检索栏、地图入口与页脚',site),source('Prințul Nicolae，图版及著录字段',site+'Detaliu.php?id=2065'),source('联系方式，CIMEC 办公地址',address)]},
  {...common,id:'inp-romania',kind:'institutions',sidebarMap:'研究所总部',institutionType:'研究机构',title:name,
    names:[{lang:'ro',text:author}],url:inp,relatedResources:['stomff'],brandHeading:true,
    logo:dir+'logo.png',cover:dir+'facade.webp',wallCover:dir+'house.webp',buildingSticker:true,facadeWidth:1300,
    buildingName:'国家遗产研究所总部，依据 Andrei Stroe 的实景照片补绘（CC BY-SA 3.0 RO）',
    address:'Str. Ienăchiţă Văcărescu nr. 16, Sector 4, Bucureşti 040157',
    coordinates:{lat:44.4247142,lng:26.0998104,label:'国家遗产研究所总部'},
    summarySourceUrl:role,summary:'研究所管理历史建筑修复项目，并承担罗马尼亚文化数字资源的国家级汇聚工作。[1]',
    sections:[{key:'cimec',title:'数字资料',origin:'original-edited',text:'2011 年，文化记忆研究所（CIMEC）并入国家遗产研究所。[2] 明信片目录由研究所维护，页面以安德烈·什托姆夫的收藏命名。[3]'},
      {key:'facade',title:'总部与图像',origin:'original-edited',text:'地图标注布加勒斯特总部。机构标志取自官网页眉。[4][5] 建筑立面由 AI 根据 Andrei Stroe 的照片补绘，树木遮挡的门窗及屋檐细节为推定。原照及补绘均按 CC BY-SA 3.0 RO 授权。[6][7]'}],
    sources:[source('Viziuni și valori，Atribuțiile INP',role),source('Istoric，2011 年',inp+'ro/articles/istoric'),source('明信片集首页与页脚',site),
      source('Sediu și date de contact，总部',address),source('官网页眉标志',inp),
      source('RO B Ienachita Vacarescu house.jpg','https://commons.wikimedia.org/wiki/File:RO_B_Ienachita_Vacarescu_house.jpg','Andrei Stroe'),
      source('CC BY-SA 3.0 RO','https://creativecommons.org/licenses/by-sa/3.0/ro/','Creative Commons')]}
];
