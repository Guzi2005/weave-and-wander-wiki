import {knkGeography} from './knk-geography.js';
import {issueTags} from './doll-tags.js';
import holdings from './knk-rsl.json' with {type:'json'};
import entries from './knk-issues.json' with {type:'json'};

export const series='Куклы в народных костюмах';
export const sourceIndex='https://www.toybytoy.com/doll/dolls_in_national_costumes';
export const restart='https://www.toybytoy.com/doll/Dolls-in-folk-costumes-restart';
export const dollBookId='WW-BIB-RK-MUD-2020';
// 再刊次序与正刊不同。同款只著录一次，不把预告的特刊 7 当作已发行实物。
const second=[26,25,35,38,36,64,37,41,45,32,44,12,81,14,15,70,40,66,39,42,21,69,23,24,33,34,27,82,29,71];
export const issues=new Map(entries.map(row=>{
  const issue=row.issue;
  const special=issue.startsWith('特');
  const number=Number(issue.replace('特',''));
  const code=special?'S'+number:issue.padStart(3,'0');
  const year=String(special?(number===1?2013:2014):number<=25?2012:number<=51?2013:number<=77?2014:2015);
  const reprint=special?(number>=4?issue:null):(second.indexOf(number)+1||null);
  return [issue,{...row,year,reprint,bookId:'WW-BIB-KNK-'+code,id:'WW-CAT-KNK-'+code,label:special?'特刊 '+number:'第 '+number+' 期',
    path:'/assets/research/travel-dolls/knk-'+code+'.jpg'}];
}));

// 馆藏总目含 2011 年试刊。仅按已核对的正式发行实物建档，不用试刊补正刊。
// holdings 按实售期号索引，依次为俄文分期题名、页数、馆藏目录期号。
const rsl='https://search.rsl.ru/ru/record/01004956188';
export const knkBooks=[...issues.values()].map(({bookId,id,issue,name,label,year,url,print,path,pdf,coverKind})=>{
  const [subtitle,pages,libraryNumber]=holdings[issue]||[];
  const special=issue.startsWith('特');
  const number=Number(issue.replace('特',''));
  const title=series+' · '+(special?'Спецвыпуск ':'')+'№ '+number+' ('+year+')';
  const geography=knkGeography.get(id.split('-').at(-1));
  const matched=issue===libraryNumber;
  const coverLabel=pdf?'原刊扫描封面':coverKind||'原刊封面';
  return {
    id:bookId,title,category:'其他',collection_id:'costume_books',record_type:'object',revision:1,status:'已整理',
    tagIds:['book-format-illustrated','book-subject-dolls',...geography.placeIds,...issueTags(geography).map(tag=>tag.id)],
    bookTitles:{foreign:series,language:'ru',...(subtitle?{subtitle}:{})},
    source:{title,language:'ru',year,place:'Москва',url,accessed:'2026-12-30'},
    journal:{key:'KNK',geography,issn:'2225-1871',label,number,special,dollId:id,dollName:name,thumbnail:path,
      ...(!matched&&libraryNumber?{libraryNumber}:{})},
    notes:['出版社：Де Агостини','出版年：'+year,'册次：'+label,'开本：28 cm',
      matched&&pages&&'页数：'+pages,'语言：俄语'].filter(Boolean).join('\n'),
    catalogUrl:issue==='84'?'https://search.rsl.ru/ru/record/01007966956':rsl,
    readingLinks:[['俄罗斯国立图书馆 · 总目与分期书目',rsl],['实售期号与随刊实物 · ToyByToy',url],
      [coverKind==='预告所示封面'?'原刊预告图 · ToyByToy':'原刊图 · ToyByToy',print],['发行目录 · ToyByToy',sourceIndex]],
    coverSource:pdf||print,
    coverNote:coverLabel+' · Де Агостини / '+(pdf?'strdetlib.ru':'ToyByToy')+' · 未见开放许可',
    related_ids:[id],
    media:[{role:'source',label:coverLabel,path:'/library/book-covers/knk-cover-'+bookId.slice(11)+'.jpg'}]
  };
});
