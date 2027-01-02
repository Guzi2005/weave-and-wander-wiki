const accessed='2027-01-02',base='https://www.lib.ocha.ac.jp/',campus='https://www.ocha.ac.jp/';
const asset='/assets/research/ocha/';
const uni='御茶水女子大学',library=uni+'附属图书馆',archive=uni+'数字档案';
const ref=(title,url,section,author=uni)=>({title,author,url,section,accessed});
const id='da0024-4',title='明治三十五年前后的通学服';
const category='#/assets?type=images&topic=paintings&category=nihonga';
const href=category+'&item='+id;
const plate=ref('明治三十五年頃の通学服',base+'archives/exhibition/da/'+id+'.html',id+' · 作品说明第 1 段及著录栏',archive);
const rights=ref('このサイトについて',base+'06/guide_top.html','大学所蔵資料の利用について');
const location=ref('Ochanomizu University', 'https://mapcarta.com/29355376','Latitude / Longitude','Mapcarta · OpenStreetMap');
const address=ref('交通アクセス・キャンパスマップ',campus+'access/index.html','所在地');
const charter=ref('大学憲章',campus+'introduction/charter/index.html','前文');
const mission=ref('理念と概要',base+'01/rinen.html','第 1–2 段',library);
const gate=ref('2025 Ochanomizu University - Main gate 1','https://commons.wikimedia.org/wiki/File:2025_Ochanomizu_University_-_Main_gate_1.jpg','CC BY-SA 4.0','Kakidai');
const place={country:'日本',regionId:'world-392',place:'东京都文京区',address:'东京都文京区大塚 2-1-1',
  coordinates:{lat:35.71864,lng:139.73126,approximate:true,label:'大塚校区约位'}};
export const painting={id,title,category,href,plate,rights,archive,library,uni,
  ja:'明治三十五年頃の通学服',series:'東京女子高等師範学校附属高等女学校生徒服装の変遷',
  creator:'坂内青嵐',date:'约 1934 年',depicted:'约 1902 年',size:'158.5 × 67.7 cm',
  image:base+'archives/exhibition/images/L/da/'+id+'.jpg',cover:asset+'catalogue.svg',
  motif:'yagasuri',index:'#/asset/WW-PAT-JP?motif=yagasuri',study:'#/experience/sansheng?study=2087'};
const shared={...place,curated:true,summaryOrigin:'original-edited',
  relatedLinks:[{href,label:title,cover:painting.cover,category:'画作 · 日本画'}]};
const names=(ja,en)=>[{lang:'ja',text:ja},...(en?[{lang:'en',text:en}]:[])];
export const ochaResources=[
  {...shared,id:'ocha-university',kind:'institutions',institutionType:'大学',title:uni,url:campus,
    names:names('お茶の水女子大学','Ochanomizu University'),logo:asset+'uni.png',cover:asset+'gate.jpg',coverAspect:2500/1569,
    buildingName:'御茶水女子大学正门 · Kakidai，2025 年，CC BY-SA 4.0',
    summary:'学校的前身东京女子师范学校于 1875 年在御茶水开校。此后历经数次更名，1949 年由东京女子高等师范学校改制为御茶水女子大学。',summaryReference:charter,
    relatedResources:['ocha-library','ocha-archive'],sources:[charter,address,location,gate,ref('大学官网校名标识',campus+'share/imgs/hlogo.png','页眉'),plate]},
  {...shared,id:'ocha-library',kind:'institutions',institutionType:'专题图书馆',title:library,url:base,
    names:names('お茶の水女子大学附属図書館','Ochanomizu University Library'),logo:asset+'lib.png',cover:asset+'slide1.jpg',coverAspect:1500/520,
    buildingName:'附属图书馆外观 · 图书馆官网首页首幅照片',
    summary:'图书馆保存自创设以来的历史资料，也收藏多个领域的学术资料，供学生和教职员学习、教学与研究使用。',summaryReference:mission,
    relatedResources:['ocha-university','ocha-archive'],sources:[mission,ref('交通・地図',base+'01/map.html','所在地',library),location,ref('附属図書館',base,'页眉与首页轮播图 1',library),plate]},
  {...shared,id:'ocha-archive',kind:'websites',title:archive,url:base+'archives/',showHostLocation:true,
    names:names('お茶の水女子大学デジタルアーカイブズ'),logo:asset+'archive.gif',cover:asset+'homepage.png',
    siteImages:[{src:asset+'archive.gif',alt:'数字档案页眉校名'},{src:asset+'homepage.png',alt:'御茶水女子大学数字档案首页，2027-01-02',homepage:true}],
    summary:'数字档案公开御茶水女子大学所藏的女子教育史资料和女性研究者史料。利用馆藏图像前须查阅校方的资料使用说明。',summaryReference:{...rights,section:'先駆的女性研究者データベース、大学所蔵資料の利用について'},
    relatedResources:['ocha-university','ocha-library'],sources:[rights,plate,ref('デジタルアーカイブズ',base+'archives/','首页截图、页眉和页脚'),location]}
];
