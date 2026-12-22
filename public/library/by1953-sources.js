export const bookId='WW-BIB-BY-1953';
export const scanId=page=>'WW-IMG-BY-1953-'+String(page-8).padStart(2,'0');
export const scanPath=page=>'/assets/research/by1953/'+page+'.jpg';
const url='https://knihi.com/none/Bielaruski_narodny_arnamient.html';
const title='白俄罗斯民间纹样',foreign='Беларускі народны арнамент';
const source={title,language:'be',year:'1953',site:'Беларуская Палічка',
  regionHref:'#/region/world-112',regionLabel:'白俄罗斯'};
const base={record_type:'object',status:'已整理',date_text:'1953',revision:1,category:'其他'};
function scan(page,label,role='source'){
  return {role,label,path:scanPath(page),width:page<4?1500:1498,height:page===1?2039:page===3?2092:2160,
    originalUrl:'https://files.knihi.com/.preview/Knihi/etna/Bielaruski_narodny_arnamient.djvu/'+page+'_1500x2160.jpeg'};
}
export const weavingRecords=[
  {...base,id:bookId,title,collection_id:'costume_books',tagIds:['book-format-illustrated'],
    bookTitles:{chinese:title,foreign,language:'be'},names:[{text:foreign,lang:'be'}],
    source:{...source,url,author:'К. І. Паўлава、А. Л. Анісовіч、Г. А. Ступіна、С. А. Гуткоўскі、М. Г. Галаўнін'},
    notes:'出版地：明斯克\n出版社：Совет прамысловай кааперацыі БССР\n出版年：1953\n语言：白俄罗斯语',
    media:[scan(1,'封面'),scan(3,'扉页','title-page')]},
  ...[12,16,17,18,19,20,21,22,23,24,25].map(page=>{
    const label='民间织造 · 图版 '+(page-8);
    return {...base,category:'图像',id:scanId(page),title:'《'+title+'》'+label,collection_id:'by1953-plates',
      source:{...source,record_id:bookId,chapter:'民间织造',pages:'图版 '+(page-8),url:url+'#'+page},
      media:[scan(page,label+' · 扫描第 '+page+' 页')]};
  })
];
