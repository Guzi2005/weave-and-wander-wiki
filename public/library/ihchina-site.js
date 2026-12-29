const url='https://www.ihchina.cn/',about=url+'about_us/279.html';
const logo='/assets/research/ihchina-logo.png',cover='/assets/research/ihchina-home.jpg';
const author='中国艺术研究院（中国非物质文化遗产保护中心）',accessed='2026-12-30';
export const ihchinaSite={
  id:'ihchina',kind:'websites',title:'中国非物质文化遗产网',url,logo,cover,
  names:['中国非遗网','非遗网','中国非物质文化遗产数字博物馆'].map(text=>({lang:'zh',text})),
  siteImages:[{src:logo,alt:'中国非物质文化遗产网页眉标志'},{src:cover,alt:'中国非物质文化遗产网首页，2026-12-30',homepage:true}],
  curated:true,summaryOrigin:'original',summarySourceUrl:about,
  summary:'中国非物质文化遗产网·中国非物质文化遗产数字博物馆是根据《国务院关于加强文化遗产保护的通知》精神，在非物质文化遗产保护工作部际联席会议的领导下，由中华人民共和国文化和旅游部主管，中国艺术研究院（中国非物质文化遗产保护中心）主办的公益性非物质文化遗产保护专业网站。',
  sources:[
    {url:about,title:'关于我们 · 二、定位',author,accessed},
    {url,title:'首页及页眉标志',author,accessed},
    {url:url+'project.html',title:'国家级非物质文化遗产代表性项目名录',author,accessed}
  ],
  relatedLinks:[{href:'#/research/techniques/catalog/china',category:'技艺与目录',label:'国家级非遗名录',cover:logo}]
};
