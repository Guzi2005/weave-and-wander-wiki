import {supplyTitleSlip} from './book-title-slips.js';
import works from './cited-works.json' with {type:'json'};
import {talveMap} from './cultural-areas.js';

// Keep the URL of the cited edition separate from its location in a particular entry.
const second='https://www.cnacs.net.cn/14/202401/5641.html';
const base=url=>url.split('#')[0];
const references=new Map();
// 核对到原书或原件首页的资料，图像出处与文中引用页分开。
const facsimiles={
  'BROMLEY-1974':'原刊论文首页','HLUSHKO-2009':'原刊论文首页',
  'EWINS-2009':'作者网站 · 封面',MAEDEUPJANG:'原书封面','MAEDEUP-INTRO':'讲义首页',
  'PRC-STAMPS-1963':'原刊增刊封面','HK-WEDDING-2013':'香港邮政邮折 · 扫描件首页','DHU-2025':'原版手册封面'
};
export const citedWorks=works.map(([key,title,foreign,author,year,language,url,location,venue,pages,type,cover])=>{
  const id='WW-BIB-'+key;
  const original=foreign||title;
  const notes=[pages&&!venue?'出版社：'+pages:'',year?'出版年：'+year.slice(0,4):'',
    key==='MAE-58'?'ISBN：978-5-88431-228-9':''].filter(Boolean).join('\n');
  const record={id,title,record_type:'object',collection_id:'costume_books',category:'其他',status:'已整理',revision:1,
    bookTitles:{chinese:title,foreign,language},notes,source:{author,year:year.slice(0,4),language,url,title:original},
    media:cover&&!venue?[{path:cover,role:'source',label:'封面'}]:[]};
  if(key==='MONGOL-IX-2019'||key==='EVM-GUIDE'){
    const guide=key==='EVM-GUIDE';
    record.coverSource=guide?'https://pood.evm.ee/wp-content/uploads/2022/11/emv-raamat-11.10.2022-399-1168x1168.jpg':
      'https://econtent.edu.mn/content/9rangi/dtech/pages/dtech-319-0.jpg';
    record.media=[{path:'/library/book-covers/'+key.toLowerCase()+'.jpg',role:'source',label:'封面'}];
    if(guide){
      record.names=[{text:'Guide to the Estonian Open-Air Museum',lang:'en'}];
      record.notes+='\n出版社：SA Eesti Vabaõhumuuseum\nISBN：978-9949-9825-4-7';
      record.readingLinks=[['馆方书介','https://pood.evm.ee/toode/eesti-vabaohumuuseumi-teejuht/'],['英文书介',url],['爱沙尼亚国家图书馆','https://www.digar.ee/arhiiv/en/books/247948']];
    }else{
      record.notes+='\n版次：第3版';
      record.readingLinks=[['原文',url],['教育平台 · 扉页','https://econtent.edu.mn/content/9rangi/dtech/pages/dtech-319-1.jpg']];
    }
  }
  if(facsimiles[key]){
    const label=facsimiles[key],source=key==='EWINS-2009'?url:url+'#page=1';
    cover='/library/book-covers/'+key.toLowerCase()+'.webp';
    Object.assign(record,{coverNote:label,coverSource:source,readingLinks:[[label,source]],media:[{path:cover,label,role:'source'}]});
  }
  if(venue){
    const creators=author.split('；');
    const full=url.includes('/article/download/')||url.endsWith('.pdf')||url.includes('cnacs.net.cn');
    record.source.documentType=(type||'J')+'/OL';
    record.tagIds=['book-format-paper'];
    record.paper={resources:[[full?'全文':url.includes('doi.org')?'摘要':'出版页',url]],firstPage:cover,readable:full,pages};
    if(key==='BG-VAKARELSKI-X'||key==='BG-NCRD-2014-7'){
      record.paper.resources=[['题录',url]];
      record.paper.map={href:'#/region/world-100',label:'保加利亚 · 民族志分组',locator:location};
      if(key==='BG-NCRD-2014-7'){
        record.paper.report=true;
        record.paper.related=[
          ['附件七 · 原链接（可能失效）','https://www.tourism.government.bg/sites/tourism.government.bg/files/uploads/raionirane/p7.pdf#page=2'],
          ['旧版链接（可能失效）','https://www.tourism.government.bg/sites/trsm.gateway.bg/archive/files/useruploads/files/turisticheska_politika/pril_7-koncepcia.pdf#page=2']
        ];
      }
    }
    if(id===talveMap.work){
      const {href,label,locator}=talveMap;
      record.paper.map={href,label,locator};
    }
    if(key==='BG-VAKARELSKI-X')record.paper.resources.push(['期刊附件 · PDF','https://geography.bg/images/JBGS/vol10_1942/JBGS_vol10_1942_Vakarelski_Hr.pdf']);
    if(key==='HULKENBERG-MASI')record.paper.resources.push(['南太平洋大学机构库','https://repository.usp.ac.fj/id/eprint/8721/']);
    if(key==='TAN-XU-2024')record.paper.resources=[['上篇',url],['下篇',second]];
    record.dc={title:original,alternative:title,creator:creators,language,issued:year,identifier:url,isPartOf:venue,
      subject:[],type:['http://purl.org/dc/dcmitype/Text','http://purl.org/coar/resource_type/'+({C:'c_5794',D:'c_46ec'}[type]||'c_6501')],
      bibliographicCitation:[author,original,venue,year,pages].join('. ')+'.'};
  }
  supplyTitleSlip(record);
  references.set(base(url),{record,location,cover:cover||record.media[0]?.path});
  return record;
});

export function citedWork(url){return references.get(base(url||''))}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
export function workReference(url){
  const ref=citedWork(url);
  if(!ref)return '';
  const {record:r,cover,location}=ref;
  const page=url.match(/#page=(\d+)/)?.[1];
  const href='#/asset/'+r.id+(page?'?pdfPage='+page:'');
  const title=esc(r.title);
  const locator=location||(page?'PDF 第 '+page+' 页':'');
  const label=r.paper?.resources[0][0]==='题录'?'查看题录':/EWINS-2009|EVM-GUIDE/.test(r.id)?'查看书介':r.id.endsWith('ADV-DE')?'查看项目':url.includes('doi.org')?'查看摘要':'查看原文';
  const face=r.paper?`<a class="ap-book ap-paper" href="${href}" aria-label="${title}"><span class="ap-book-cover">${cover?`<img class="ap-paper-scan" src="${cover}" alt="">`:''}<span class="ap-paper-sheet"><span class="ap-paper-meta">论文 <time>${r.source.year}</time></span><strong>${title}</strong><span class="ap-paper-byline">${esc(r.dc.creator[0])}${r.dc.creator.length>1?' 等':''}</span></span></span></a>`
    :`<a href="${href}">${cover?`<img src="${cover}" alt="${title}">`:title}</a>`;
  return `<template data-source-site><div class="rm-toc-site node-object" data-work="${r.id}"><small>${r.paper?'参考论文':'参考图书'}</small>${face}${locator?`<span class="ref-location">${esc(locator)}</span>`:''}<a class="rm-site-original" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>${r.id==='WW-BIB-TAN-XU-2024'?`<span class="ref-location">下篇图 10、15–16</span><a href="${second}" target="_blank" rel="noopener noreferrer">查看下篇</a>`:''}</div></template>`;
}
