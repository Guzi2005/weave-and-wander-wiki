const url='https://www.tuckdbpostcards.org/';
const logo='/assets/research/tuckdb-logo.png',cover='/assets/research/tuckdb-home.jpg';
export const tuckSite={
  id:'tuckdb-postcards',kind:'websites',title:'TuckDB Postcards',url,logo,cover,
  names:[{lang:'zh',text:'塔克明信片数据库'}],
  siteImages:[{src:logo,alt:'TuckDB Postcards 标志'},{src:cover,alt:'TuckDB Postcards 首页',homepage:true}],
  curated:true,summaryOrigin:'original',summarySourceUrl:url+'about',
  summary:'TuckDB Postcards is a free database of antique postcards.',
  sources:[['about','About TuckDB Postcards'],['faq','Frequently Asked Questions']].map(([page,title])=>({
    url:url+page,title,author:'TuckDB Postcards',accessed:'2026-12-30'
  })),
  relatedLinks:[
    ['8668','美国原住民骑像','117463'],['9051','印度人物肖像','68175'],['3479','埃及人物肖像','91981'],
    ['2925','巴尔干民俗人物','88374'],['east-africa','东非各族与日常生活','47867'],['9310','英属印度西北边地','69472']
  ].map(([key,label,id])=>({href:'#/assets?type=images&topic=cards&category=postcards&set=postcard-tuck-'+key,
    category:'明信片',label,cover:'/assets/research/cards/postcard-tuck-'+key+'/'+id+'.jpg'}))
};
