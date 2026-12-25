import {volumeKey} from './book-match.js';

// 《再见传统》合印目录见壹册第 4–5 页。首册沿用旧档案号，日期据版权页。
const volumes=[
  ['WW-BIB-ZJCT-V1-2004','壹','2003-01','1064761','/assets/zotero-hu997e4p.webp'],
  ['WW-BIB-ZJCT-V2-2003','贰','2003-01','1062017','/library/book-covers/zjct-v2.webp',195,
    '广西各族的娃崽背带由谁赠送，又绣着哪些图案？吕胜中从外婆送背带的习俗写起，分述壮、苗、侗、瑶等民族的做法。第 110 页起谈瑶族纹样中的生命象征，第 120 页起的《五彩衣裳》转向山寨服饰与花纹。'],
  ['WW-BIB-ZJCT-V3-2004','叁','2004-05','1008144','/assets/zotero-hulsbumz.webp'],
  ['WW-BIB-ZJCT-V4-2004','肆','2004-05','1060433','/library/book-covers/zjct-v4.webp',255,
    '吕胜中重读早年到乡村采风的笔记，记下他与民间艺人的交往。《聚焦剪纸》从剪纸的民俗用途和造型手法谈起，按地区介绍各地作品。']
];

export function includeBookSeries(db){
  for(const [id,volume,date,subject,cover,pages,intro] of volumes){
    const title='再见传统·'+volume,year=date.slice(0,4);
    const url='https://book.douban.com/subject/'+subject+'/';
    let book=db.records.find(r=>r.id===id);
    if(!book){
      book={id,title,category:'其他',collection_id:'costume_books',record_type:'object',revision:1,status:'已整理',
        tagIds:['book-format-illustrated'],bookTitles:{chinese:title,language:'zh'},
        media:[{path:cover,role:'source',label:'《'+title+'》封面'}]};
      db.records.push(book);
    }
    book.source={...book.source,author:book.source?.author||'吕胜中',year,language:'zh',url};
    book.catalogUrl=url;
    book.aiSections=['catalog','intro'];
    book.date_text=date;
    const lines=(book.notes||'').split('\n').filter(line=>line&&(!['壹','叁'].includes(volume)||line!=='出版年：2004'));
    for(const line of ['丛书：再见传统','册次：'+volume,'出版社：生活·读书·新知三联书店','出版日期：'+date,
      pages&&'页数：'+pages,intro&&'简介：'+intro]){
      if(line&&!lines.some(s=>s.startsWith(line.split('：')[0]+'：')))lines.push(line);
    }
    book.notes=lines.join('\n');
    if(pages&&!book.editedCover){
      book.coverSource=volume==='贰'?'https://book.kongfz.com/265439/10187092539/':'https://book.kongfz.com/341458/6358633845/';
      book.coverNote='孔夫子旧书网 · '+(volume==='贰'?'中原藏书阁':'鬻书坊')+'书影';
    }
  }
}

export function seriesInfo(record){
  const series=record.notes?.match(/^丛书[：:][ \t]*(.+)$/m)?.[1].trim();
  const volume=record.notes?.match(/^册次[：:][ \t]*(.+)$/m)?.[1].trim();
  return {series,volume};
}
export function seriesMembers(items,current){
  const {series}=seriesInfo(current.record);
  if(!series)return [];
  return items.filter(item=>item.kind==='books'&&seriesInfo(item.record).series===series)
    .map(item=>({id:item.id,title:item.title,volume:seriesInfo(item.record).volume}))
    .sort((a,b)=>a.volume&&b.volume?volumeKey(a.volume).localeCompare(volumeKey(b.volume),'zh',{numeric:true}):a.title.localeCompare(b.title,'zh'));
}
