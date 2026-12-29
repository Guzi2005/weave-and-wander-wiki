const root='https://emuzejs.lnvm.lv/admin/media/pages/resursi/petijumi-un-izdevumi/izdevumi/latviesu-tautasterpi/';
const catalogue='https://emuzejs.lnvm.lv/resursi/petijumi-un-izdevumi/izdevumi/latviesu-tautasterpi';
const publisher='Latvijas Vēstures muzejs';
const author='Zīle Bremze；Velta Rozenberga；Ilze Ziņģīte';
const accessed='2026-12-29';
const common={record_type:'object',collection_id:'costume_books',category:'其他',status:'已整理',revision:1,place:'拉脱维亚'};
const cover=(key,url)=>({media:[{path:'/assets/research/latgale/'+key+'.jpg',role:'source',label:'封面',originalUrl:url+'#page=1'}],
  coverSource:url+'#page=1',coverNote:'原版 PDF 第 1 页'});
const volumes=[
  ['I','Vidzeme','维泽梅','vidzeme','1995','9984-508-07-2','latviesu-tautasterpi-i-vidzeme/68b3aeb00b-1615418865','latviesu-tautas-terpi-i-vidzeme-pielikums/f175b6ec56-1615423775',10],
  ['II','Kurzeme. Latviešu un lībiešu tērpi','库尔泽梅的拉脱维亚人与利沃尼亚人服饰','kurzeme','1997','9984-07-054-9','latviesu-tautasterpi-ii-kurzeme/e4e2c44cfa-1615418889','latviesu-tautas-terpi-ii-kurzeme-pielikums/3c061a09e5-1615423794',8],
  ['III','Zemgale. Augšzeme. Latgale','泽姆加莱、奥格什泽梅与拉特加莱','zemgale','2003','9984-9485-3-6','latviesu-tautasterpi-iii-zemgale/9f43356563-1615419836','latviesu-tautas-terpi-iii-zemgale-augszeme-latgale-pielikums/ce0870e02b-1615423811',8]
];
export const costumeVolumes=volumes.map(([volume,subtitle,zh,key,year,isbn,main,appendix,imprint])=>{
  const foreign='Latviešu tautas tērpi '+volume+'. '+subtitle;
  const title='拉脱维亚民族服饰 '+volume+' · '+zh;
  const url=root+main+'/'+key+'-tautasterpi.pdf';
  const extra=root+appendix+'/'+key+'_pielikums.pdf';
  return {...common,id:'WW-BIB-LTT-'+volume,title,bookTitles:{chinese:title,foreign,language:'lv'},
    source:{title:foreign,author,year,publisher,place:'Rīga',country:'拉脱维亚',language:'lv',documentType:'M',regionHref:'#/region/world-428',regionLabel:'拉脱维亚',url,accessed},
    notes:['丛书：Latviešu tautas tērpi','卷次：'+volume,'编者：'+author,'摄影：Leons Balodis','出版地：Rīga','出版社：'+publisher,'出版年：'+year,'ISBN：'+isbn,'语言：拉脱维亚语'].join('\n'),
    catalogUrl:catalogue,...cover(key,url),
    citations:[{title:foreign,author:publisher,section:'版权页 · PDF 第 '+imprint+' 页',url:url+'#page='+imprint,language:'lv',accessed},
      {title:'Pielikums · '+subtitle,author:publisher,url:extra,language:'lv',accessed}],
    readingLinks:[['馆方原书',url],['纸样附录',extra]]
  };
});
const paperTitle='Linking Garments to Knowledge: TextileBase as an Interdisciplinary Graph for Dress and Textile Research';
const preprint='https://zenodo.org/records/16914850/files/txb-preprint.pdf';
const authors='Dániel Antal；Ieva Pīgozne';
const study={...common,id:'WW-BIB-TXB-2025',documentType:'journalArticle',title:'从服装到知识',bookTitles:{chinese:'从服装到知识',foreign:paperTitle,language:'en'},
  source:{author:authors,title:paperTitle,year:'2025',documentType:'J',url:'https://doi.org/10.55877/cc.vol31.571',language:'en',accessed},
  notes:'刊名：Culture Crossroads\n出版年：2025\n卷号：31\nDOI：10.55877/cc.vol31.571\n语言：英语',
  citations:[{author:authors,title:paperTitle,language:'en',url:preprint+'#page=13',section:'预印本第 12 页图 1 · 正式刊本第 131 页图 1',accessed}],
  ...cover('study',preprint),coverNote:'预印本首页 · CC BY 4.0'};
export const latgaleBooks=[...costumeVolumes,study];
