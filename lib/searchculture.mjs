const accessed='2026-12-16';
const title='纳乌萨男式菲兹帽';
const provider='Lykeion Hellinidon Naoussa';
const license='CC BY-NC-ND 4.0';
const fez={
  id:'WW-LEN-FEZ',title,names:[{lang:'el',text:'Φέσι παραδοσιακής φορεσιάς Νάουσας'},{lang:'en',text:'Fez of the traditional costume of Naoussa'}],
  category:'图像',record_type:'object',collection_id:'searchculture',status:'已整理',revision:1,
  place:'希腊 · 伊马夏 · 纳乌萨',date_text:'19 世纪末',
  museumObject:{
    type:'男式无檐帽',material:'红毡',heading:'帽顶与垂穗',credit:provider+' · '+license
  },
  observations:['纳乌萨男子传统服饰中的这顶菲兹帽用红毡制成。帽顶略微隆起，缝在顶上的穗线沿帽身一侧垂下。'],
  source:{
    site_id:'len-naoussa',website_id:'searchculture',site:'SearchCulture.gr',author:provider,
    title:'Fez of the traditional costume of Naoussa',language:'en',accessed,
    url:'https://www.searchculture.gr/aggregator/edm/DigLykEllNaousa/000174-1602?language=en',
    regionHref:'#/region/world-300',regionLabel:'希腊',country:'希腊',license
  },
  citations:[
    {author:provider,title:'纳乌萨希腊妇女协会藏品集',url:'https://www.searchculture.gr/aggregator/portal/collections/DigLykEllNaousa?language=en',language:'en',accessed},
    {author:provider,title:'馆藏缩略图 · '+license,url:'https://creativecommons.org/licenses/by-nc-nd/4.0/',accessed}
  ],
  media:[{role:'source',title,label:title,path:'/assets/research/searchculture/fez-1602.jpg',width:380,height:285,
    originalUrl:'https://www.searchculture.gr/aggregator/thumbnails/edm-record/DigLykEllNaousa/000174-1602'}]
};

export function addSearchCultureRecords(db){
  if(!db.records.some(record=>record.id===fez.id))db.records.push(structuredClone(fez));
}
