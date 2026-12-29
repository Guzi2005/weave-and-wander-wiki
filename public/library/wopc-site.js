const url='https://www.wopc.co.uk/';
const logo='/assets/research/wopc-logo.png',cover='/assets/research/wopc-home.jpg';
export const wopcSite={
  id:'wopc',kind:'websites',title:'The World of Playing Cards',url,logo,cover,
  names:[{lang:'en',text:'WOPC'},{lang:'zh',text:'世界纸牌'}],
  siteImages:[{src:logo,alt:'The World of Playing Cards 标志'},{src:cover,alt:'The World of Playing Cards 首页',homepage:true}],
  curated:true,summaryOrigin:'original',summarySourceUrl:url+'about/',
  summary:'Our aim is to increase awareness and appreciation of the cultural and historical significance of playing cards.',
  sources:[{url:url+'about/',title:'About the World of Playing Cards',author:'The World of Playing Cards',accessed:'2026-12-29'}],
  relatedLinks:[{href:'#/assets?type=images&topic=cards&category=playing',category:'卡片',label:'卡牌',cover:'/assets/research/cards/folk-cards/0.jpg'}]
};
