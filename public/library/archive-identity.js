import {postalCode,series} from './stamps/catalog.js';
import {bookIdentity} from './book-archive.js';
import assigned from './archive-assignments.json' with {type:'json'};

// 已分配的书目、馆藏、来源及卷次固定下来，改标题或修订著录不会重新占号。
const countries={LT:'440',BG:'100',GR:'300',PT:'620',DE:'276'};
export function primaryCode(old){
  if(!old)return '';
  if(old.startsWith('WW-POST-'))return postalCode(old);
  if(old.startsWith('WW-BIB-'))return bookIdentity(old).code;
  if(Object.hasOwn(assigned,old))return assigned[old].replace('-LOCAL-','-');
  if(/^WW-(ORG|EXH|RES|GEO)-LOCAL-/.test(old))return old.replace('-LOCAL-','-');
  const key=old.slice(3);
  if(/^WW-GEO-\d{3}(?:-|$)/.test(old))return old.replace('GEO-','GEO-M49-');
  if(/^WW-PAT-JP-/.test(old))return old.replace('PAT-JP-','PAT-M49-392-');
  if(/^WW-PAT-CN-/.test(old))return old.replace('PAT-CN-','PAT-M49-156-');
  if(/^WW-(PAT-)?4DC-/.test(old)){
    const [,pat,country,slug]=/^WW-(PAT-)?4DC-([A-Z]+)-(.+)$/.exec(old)||[];
    if(countries[country])return 'WW-'+(pat||'IMG-')+'M49-'+countries[country]+'-4DC-'+slug;
  }
  if(/^WW-R-/.test(old))return 'WW-RES-'+key.slice(2);
  if(/^WW-BUR-/.test(old))return 'WW-IMG-WD-Q207050-'+key;
  if(/^WW-LSYI-/.test(old))return 'WW-IMG-GBT3304-07-YI-'+key;
  if(/^WW-(MOS|UKR|GEN|BASIC|L|ADU|HERO|EST|REF)-/.test(old))return 'WW-IMG-'+key;
  return old;
}

const clean=s=>s.toUpperCase().replace(/[^A-Z0-9]+/g,'-').replace(/^-|-$/g,'');
export function routeCode(href){
  const [path,q]=href.split('?'),params=new URLSearchParams(q);
  const id=path.split('/').at(-1);
  const national=/^#\/research\/techniques\/(japan|belarus)\/([0-9A-Z-]+)$/.exec(path);
  if(national)return 'WW-ICH-'+(national[1]==='japan'?'JP':'BY')+'-'+national[2];
  const ich=/^#\/research\/techniques\/(country|concept|element|china)\/([\w-]+)$/.exec(path);
  if(ich)return 'WW-ICH-'+(ich[1]==='china'?'CN':('UNESCO-'+clean(ich[1])))+'-'+clean(id).replace(/^(COUNTRY|VOCABULARY-THESAURUS)-/,'');
  if(path.startsWith('#/region/')){
    if(/^\d{6}$/.test(id))return 'WW-GEO-GBT2260-'+id;
    if(/^tw-\d+$/.test(id))return 'WW-GEO-'+clean(id);
    const m=/^#\/region\/world-(\d{3})(.*)$/.exec(path);
    if(m){
      const suffix=m[2].replace(/^-(\d+)$/,(_,v)=>'-ADM'+(v.length>2?2:1)+'-'+v);
      return 'WW-GEO-'+m[1]+(suffix?'-'+clean(suffix):'');
    }
  }
  if(path==='#/assets'&&params.get('topic')==='first-day-covers'&&params.get('cover')){
    const cover=params.get('cover');
    return cover==='lt-2015'?'WW-POST-SERIES-SET-LT020-2015':'WW-POST-FDC-'+clean(cover);
  }
  if(path==='#/assets'&&params.get('topic')==='stamps'){
    if(!params.has('stamp')&&params.has('series')&&!series.some(g=>g.id===params.get('series')))return '';
    for(const k of ['stamp','series','dress'])if(params.get(k))return 'WW-POST-'+clean(k)+'-'+clean(params.get(k));
  }
  if(path.startsWith('#/research/calendar/entries/'))return 'WW-CAL-'+clean(id);
  if(path.startsWith('#/asset/node-'))return 'WW-'+clean(id)+(params.has('preset')?'-PRESET-'+clean(params.get('preset')):'');
  if(path.startsWith('#/asset/by-ornament'))return 'WW-PAT-M49-112-'+clean(id);
  if(path.startsWith('#/asset/WW-PAT-CN-')||path.startsWith('#/asset/WW-PAT-PL-KASZUBY'))return id;
  if(path==='#/asset/jp-kamon')return 'WW-PAT-JP-KAMON';
  if(path.startsWith('#/ethnic/ethnic-07-liangshan-')&&!id.includes('-branch-'))return 'WW-GEO-GBT3304-07-YI-'+clean(id.slice(10));
  if(path.startsWith('#/culture/topic-'))return 'WW-'+clean(id);
  return '';
}

export function codeIndex(items){
  for(const item of items){
    const old=item.code||routeCode(item.href);
    if(!old)continue;
    item.code=primaryCode(old);
    const book=old.startsWith('WW-BIB-')&&bookIdentity(old);
    const previous=book?book.previous:assigned[old]||item.code.replace(/^WW-(GEO-(?=TW-)|RES-)/,'WW-$1LOCAL-');
    item.aliases=[...new Set([old,book?.id,previous,...(book?.aliases||[]),...(item.aliases||[]),item.sourceId,item.legacy].filter(x=>x&&x!==item.code))];
    item.search+=' '+[item.code,...item.aliases].join(' ').toLowerCase();
    if(item.sub?.endsWith(old))item.sub=item.sub.slice(0,-old.length).replace(/ · $/,'');
  }
  return items;
}
