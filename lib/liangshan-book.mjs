import plates from '../public/library/research/liangshan-plates.json' with {type:'json'};
import {bookTitle,liangshanBookId,liangshanId,localityEntries} from '../public/library/liangshan-regions.js';

import {localityMapHref} from '../public/library/sichuan-divisions.js';

const author = '凉山彝族自治州博物馆';
const contents = ['前言 · 1','大裤脚地区服装简介 · 9','中裤脚地区服装简介 · 32','小裤脚地区服装简介 · 40','统一服装 · 56','其它类 · 75','纹义 · 79'];
const chapters = [[1,'前言'],[9,'大裤脚地区服装简介'],[32,'中裤脚地区服装简介'],[40,'小裤脚地区服装简介'],[56,'统一服装'],[75,'其它类'],[79,'纹义']];
const notes = ['出版社：四川民族出版社','出版年：1985','版次：1985年4月第一版','语言：中文',
  '简介：本图谱按大裤脚、中裤脚、小裤脚地区介绍凉山彝族服饰，并收录跨地区使用的服装、配饰和纹样。图版中的地区与称谓依原书著录。',
  ...contents.map(line=>'目录：'+line)].join('\n');

const assetDir = '/assets/books/liangshan-yi';
const branch = {branchHref:'#/ethnic/'+liangshanId,branchLabel:'凉山彝族'};

export function addLiangshanRecords(db) {
  const known = new Map(db.records.map(r=>[r.id,r]));
  function include(record) {
    const existing = known.get(record.id);
    if (!existing) { db.records.push(record); return; }
    // 迁移旧版随书媒体和关系，保留管理员另行上传的文件及条目正文。
    const extra = (existing.media || []).filter(m=>!m.path.startsWith('/media/liangshan-yi/')
      && !record.media.some(item=>item.path===m.path));
    existing.media = [...record.media,...extra];
    existing.source = {...existing.source,...record.source};
    delete existing.source.regionLabel;
    delete existing.source.regionHref;
  }
  const common = {record_type:'object', status:'已整理', revision:1};
  include({...common,id:liangshanBookId,title:bookTitle,collection_id:'costume_books',category:'其他',
    source:{author,year:'1985',...branch,readerPath:assetDir+'/book.pdf'},notes,contents,tagIds:['book-format-illustrated'],
    media:[{path:assetDir+'/cover.webp',label:bookTitle+'封面',role:'source'}]});
  for (const plate of plates) {
    const area = localityEntries.filter(p=>plate.regions.includes(p.id));
    const media = plate.images.map((img,i)=>({path:assetDir+'/'+plate.id.toLowerCase()+'-'+(i+1)+'.webp',
      label:img.label,role:'source',width:img.width,height:img.height}));
    if (plate.page >= 79) {
      const id = plate.id.toLowerCase().replace('ww-lsyi-', 'lsyi-');
      media.unshift({path:'/assets/patterns/'+id+'.png',label:'纹样概览',role:'source'});
    }
    include({...common,id:plate.id,title:plate.title,collection_id:'liangshan_yi_1985',category:plate.category,
      culture:{text:'凉山彝族',attribution:'source'},place:plate.region||null,tagIds:plate.tagIds,
      source:{record_id:liangshanBookId,title:bookTitle,author,year:'1985',pages:String(plate.page),...branch,
        chapter:chapters.findLast(([first])=>first<=plate.page)[1],pdfPage:plate.pdfPage,
        places:area.map(p=>({label:p.name+'地区',href:'#/ethnic/'+p.id,regionId:localityMapHref(p.name)?.split('/').pop()}))},
      observations:plate.caption && plate.caption!==plate.title ? [plate.caption] : [],media});
  }
}
