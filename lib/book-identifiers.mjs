import {canonicalBookId,canonicalBookRoute,MERGED_BOOKS} from '../public/library/book-identifiers.js';

const approved={
  'WW-BIB-YNSSMZFS-YNB':{
    title:'云南少数民族服饰',subtitle:'云南省博物馆馆藏服饰精品',date:'2002-02',
    author:'李昆声；周文林',city:'昆明',publisher:'云南美术出版社',pages:152,binding:'精装',language:'中文'
  },
  'WW-BIB-GZMZFQTJ':{
    title:'贵州民族风情图鉴',date:'2002-12',author:'戴文年；杨民生；冒国安',
    city:'贵阳',publisher:'贵州人民出版社',pages:209,binding:'盒装',language:'中文、英语、日语'
  }
};
const union=(a,b)=>[...new Set([...(a||[]),...(b||[])])];

// Retain both pre-merge records and their library overlays privately. Public
// records contain only the reconciled fields and original media references.
function mergeCopies(db,{id,copy,ten,thirteen}){
  const other=db.records.find(row=>row.id===copy);
  if(!other)return;
  const main=db.records.find(row=>row!==other&&canonicalBookId(row.id)===id);
  if(!main)return;
  const edits=db.library?.records, a=edits?.[main.id], b=edits?.[copy];
  const {title,subtitle,date,author,city,publisher,pages,binding,language}=approved[id];
  const history=structuredClone({records:[main,other],edits:[a,b]});
  const labels=new Set(['出版社','出版地','出版年','出版日期','ISBN','页数','装帧','语言']);
  const extra=union(main.notes?.split('\n'),other.notes?.split('\n'))
    .filter(line=>line&&!labels.has(line.split(/[：:]/)[0])&&line!=='简介：3语 中英+？');
  main.notes=[`出版社：${publisher}`,`出版地：${city}`,`出版日期：${date}`,`ISBN：${ten} / ${thirteen}`,
    `页数：${pages}`,`装帧：${binding}`,`语言：${language}`,...extra].join('\n');
  main.names=[...(main.names||[]),...(other.names||[])];
  for(const text of new Set([main.title,other.title,a?.title,b?.title])){
    if(text&&text!==title&&!main.names.some(n=>n.text===text))main.names.push({lang:'zh',text});
  }
  Object.assign(main,{title,bookTitles:{chinese:title,language:'zh',...(subtitle&&{subtitle})},
    place:main.place||other.place,date_text:date,revision:Math.max(main.revision||1,other.revision||1)+1,
    source:{...other.source,...main.source,author,place:city,year:date.slice(0,4),url:main.source?.url||other.source?.url}});
  for(const key of ['ethnicities','tagIds','related_ids','observations','citations']){
    if(main[key]||other[key])main[key]=union(main[key],other[key]);
  }
  main.media??=[];
  for(const [i,image] of (other.media||[]).entries()){
    if(!main.media.some(m=>m.path===image.path))main.media.push(i?image:{...image,coverId:copy,label:'实物封面 · 飞书图书表'});
  }
  if(edits&&(a||b)){
    const notes=[a?.note,b?.note].filter(note=>note&&!history.records.some(r=>r.notes===note));
    edits[main.id]={...b,...a,title,note:[...new Set(notes)].join('\n'),
      source:{...b?.source,...a?.source,author,url:main.source.url||''},tagIds:union(a?.tagIds,b?.tagIds),
      mediaOrder:union(a?.mediaOrder,b?.mediaOrder),ethnicities:union(union(a?.ethnicities,b?.ethnicities),main.ethnicities)};
    delete edits[copy];
  }
  db.records.splice(db.records.indexOf(other),1);
  return history;
}

// Migrate the in-memory snapshot, including keys in library.records, before applying
// supplements. An ordinary user save persists the snapshot through the store's atomic write.
export function normalizeImportedBookIds(db) {
  const legacy=db.records.filter(row=>canonicalBookId(row.id)!==row.id);
  if(!legacy.length)return;
  const merged=MERGED_BOOKS.map(pair=>mergeCopies(db,pair)).filter(Boolean);
  const ids=new Set(db.records.map(row=>canonicalBookId(row.id)));
  if(ids.size!==db.records.length)throw new Error('图书编号重复，无法合并书目');

  function translate(value) {
    if(typeof value==='string'){
      if(value.startsWith('#/'))return canonicalBookRoute(value);
      return canonicalBookId(value);
    }
    if(value && typeof value==='object'){
      for(const [key,child] of Object.entries(value)){
        if((value===db&&key==='bookMergeHistory')||key==='coverId')continue;
        const id=canonicalBookId(key);
        if(id!==key){
          if(Object.hasOwn(value,id))throw new Error('图书关联键重复：'+id);
          delete value[key];
        }
        value[id]=translate(child);
      }
    }
    return value;
  }
  translate(db);
  if(merged.length)(db.bookMergeHistory??=[]).push(...merged);
}
