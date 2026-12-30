import {catalogMuseums} from './catalog-museums.js';

// Only reviewed, complete name forms. A publisher with a similar name is not a match.
const names=new Map([
  ...catalogMuseums.flatMap(org=>[org.title,...(org.names||[]).map(n=>n.text)].map(name=>[name,org.id])),
  ['俄罗斯博物馆','state-russian-museum'],
  ['新西兰国家博物馆 Te Papa Tongarewa','te-papa'],
  ['维多利亚与阿尔伯特博物馆（伦敦）','victoria-albert-museum'],
  ['© Victoria and Albert Museum, London','victoria-albert-museum'],
  ['Brooklyn Museum','brooklyn-museum'],
  ['© Australian Museum','australian-museum'],
  ['The Metropolitan Museum of Art','met-museum'],
  ['國立臺灣史前文化博物館','nmp-taiwan'],
  ['上海市历史博物馆','shanghai-history-museum'],
  ['上海革命历史博物馆','shanghai-history-museum'],
  ['贵州省博物馆','guizhou-provincial-museum'],
  ['人間文化研究機構国立歴史民俗博物館','rekihaku']
]);
export const museumCredit=name=>names.get(name?.trim?.());
export const repositoryId=record=>museumCredit(record?.museumObject?.repository);

// Keep the transcribed form and role in each book. Deduplicate only the reverse listing.
export function museumBooks(record){
  const links=new Map();
  function collect(role,value){
    for(const name of String(value||'').split(/[;；、]/)){
      const id=museumCredit(name);
      if(!id)continue;
      if(!links.has(id))links.set(id,new Set());
      links.get(id).add(role);
    }
  }
  if(!record.id?.startsWith('WW-BIB-'))return links;
  collect('出版者',record.dc?.publisher);
  for(const [,role,value] of (record.notes||'').matchAll(/^(出版社|出版者|编者|著者|编著)[：:]([^\n]+)/gmu)){
    collect(role==='出版社'?'出版者':role,value);
  }
  for(const name of (record.source?.author||'').split(/[;；、]/)){
    const id=museumCredit(name);
    if(!id||links.has(id))continue;
    collect(id==='shanghai-history-museum'?'编者':'著者',name);
  }
  return links;
}
