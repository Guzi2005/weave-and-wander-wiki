import assigned from './archive-assignments.json' with {type:'json'};
import sources from './book-isbn-sources.json' with {type:'json'};

import {validISBN} from './isbn-normalize.js';
import {BOOK_ALIASES} from './book-identifiers.js';
export {validISBN};

// 书目键在首次著录时确定。保留分卷及同名书的区别，不随展示标题重算。
// 旧键有使用作者、旧题名、国家或省略词的情况。这里按正题名订正，原键仍供检索。
const titleKeys={
  'ZGFSYJ-2011':'ZGGDFSYJ','ZGXFSQ-2005':'ZGZXFSQJ-V5','ZGXFSQ-V2':'ZGZXFSQJ-V2',
  'ZGXFSQ-V6-2005':'ZGZXFSQJ-V6','ZHMSFSGK-2013':'ZHMZFSJGTK','ZGFS-HM-2010':'ZGFS',
  'ZGDFS-2011':'ZGGDFSS','ZGFS-JXZ-2021':'ZGFZS','WGFS-2009':'WGFZS','HFZZTJ-2022':'HFZZZYTJJC',
  'HQS-2021':'ZGJDWYTJ','SJMZFS-OZ-2006':'SJMZFSTD','PSZD-TS':'HJ-TS',
  'QDNSSMZ-JQFS':'ZGGZQDNSSMZJQYFS','ZGXBSSMZ-1993':'ZGXBSSMZFS','ZSDFL-ZG':'ZSDFZ-02',
  'HOC-KEMPER':'HOC','DC-FORD-2021':'DC','FCC-AGES':'FCC','MCFS-JZMZ':'MKNFSS-JMI',
  'MZFSPSZZ':'MZFSDPSZZ','YNMZTK-HN':'YNSSMZTK-HNZ','CXYZFSTA':'CXYZFSTAYSWH',
  YNMZTSBM:'YNSSMZTSFS-BM','YNSSMZFS-YNB':'YNSSMZFS','YNSSMZ-FSJQ-2004':'YNSSMZFSYJQ',
  'NWYY-MZFS':'NWYY','XNYZFS-DL':'XNYZFSWHLSDL','YZYX-GZMZ-2011':'YZYX','ZJSJY-XNFS':'ZJSDJY',
  'GZMJMS-CX1-2008':'ZGGZMZMJMSQJ-CX1','GZMJMS-CX2-2008':'ZGGZMZMJMSQJ-CX2',
  'GZMJMS-LR-2008':'ZGGZMZMJMSQJ-LR','ZGSSMZFS-1994':'ZGSSMZFSSX','ZGSSMZ-TAPS':'ZGSSMZTAYPS',
  'HGDJJ-YNFS-2013':'HGDJJ','ZGYGWSCD-2015':'CDZGYGWS','ZGSGWSCD-2016':'CDZGSGWS',
  'CMGDMSMZFS-2018':'CMGDSDMZFS','108ZS-2025':'108ZSY','ZGTAM-2009':'ZGTA',
  'MGMZWTD-2008':'MGMZWWTD','FHYYS-GZSDWMTT-2006':'FHYYS','CWSK-2002':'CWSFS',
  'TJZJCCRKZS-2019':'TJZJCCRKZSYJ','LDS-2022':'YGLZDXCZGFZFSYJ',
  'YZCXJFXJ-2016':'YZCXJFJC','JP-TSURUSHI-2011':'IYWCSTKNK',
  'JP-CHIRIMEN-2002':'YTDNCS','JP-SHIBORI-2013':'SZT','JP-OBAYASHI-1990':'HTNUTY',
  'HJK-SHU-2002':'SX','ZGLYHB-2005-WY':'ZGLYHBWYDQ-WY','RBCTSMX-2025':'RBCTSMXPSSD',
  'FSZH-2011-1':'FSZH-V1','FSZH-2011-2':'FSZH-V2','FSZH-2011-3':'FSZH-V3','FSZH-2011-4':'FSZH-V4',
  'ZGWYTD-2014-1':'ZGWYTD-V1','ZGWYTD-2014-3':'ZGWYTD-V3','ZGLDFZCD-2011':'ZGLDFZRZCXCD',
  'LBQD-ZGCTS-2025':'LBQDZGCTS','CTWYSZH-2018':'CTWYSZHSJ','ZZCTBK-2009':'WZCTBK',
  'ZGMDW':'ZGMDWTP','ZZBO-2009':'ZZBOASTY','GB-ABOK-1993':'ABOK','SCMZ-2000':'SCSZ-MZZ',
  'PL-DPG-2016':'DPG','BY-SUTD-2026':'TTVVB','LSYZFS-2008':'LSYZFSWHYGY'
};
const byCode=new Map();
function register(id,isbn,previous){
  if(!validISBN(isbn))throw Error('书号校验失败 '+id+' '+isbn);
  const key='WW-BIB-'+(titleKeys[id.slice(7)]??id.slice(7).replace(/-\d{4}$/,''));
  const code=key+'-ISBN'+isbn.length+'-'+isbn;
  const entry={id,code,isbn,previous};
  for(const alias of [id,code,previous]){
    if(byCode.has(alias))throw Error('书目编号重复 '+alias);
    byCode.set(alias,entry);
  }
}
for(const [id,previous] of Object.entries(assigned)){
  if(!id.startsWith('WW-BIB-'))continue;
  const [,isbn]=/^WW-BIB-ISBN(?:10|13)-([\dX]+)(?:-|$)/.exec(previous)||[];
  register(id,isbn,previous);
}
for(const [id,{isbn}] of Object.entries(sources))register(id,isbn,id.replace('BIB-','BIB-LOCAL-'));
for(const [alias,id] of Object.entries(BOOK_ALIASES)){
  const entry=byCode.get(id);
  if(!entry||byCode.has(alias)&&byCode.get(alias)!==entry)throw Error('书目旧编号冲突 '+alias);
  byCode.set(alias,entry);
  if(alias!==entry.previous&&alias!==entry.code)(entry.aliases??=[]).push(alias);
}

export function bookIdentity(input){
  const id=input.replace(/^WW-BIB-LOCAL-/,'WW-BIB-');
  return byCode.get(id)??{id,code:id,previous:id.replace('BIB-','BIB-LOCAL-')};
}
