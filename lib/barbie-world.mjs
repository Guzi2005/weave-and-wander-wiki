import entries from './barbie-world.json' with {type:'json'};
import {dollTags} from '../public/library/doll-tags.js';

const list='https://service.mattel.com/us/include/pdf/Barbseri1%202%20column%20new%20margins.pdf#page=3';
const series='Dolls of the World®';
const accessed='2026-12-27';
// Keep the source's wording and spelling. The line and edition have their own fields.
function shortTitle(title){
  return title.replace(/^(?:Barbie®? )?Dolls of tht?e world®?(?: limited edition set| \/ Princess Collection)?(?: -)? /i,'')
    .replace(/ (?:Princess )?Dolls of the world®?(?: - The Princess Collection| Princess Collection\.)?$/i,'')
    .replace(/ (?:\d+(?:st|nd|rd|th) edition|\((?:blue|purple) dress\))$/i,'')
    .replace(/^(PRr?incess .+?) Barbie®?(?:\sDoll)?$/i,'$1')
    .replace(/^Kelly® Doll and Friends Friends of the World™ +/,'');
}
function record(row){
  const {year,model,title,line,regions,culture,tags,variant,service,listTitle,otherYear,serviceYear,otherNumber,collectorTitle}=row;
  const key=model.toLowerCase()+(variant==='blue'?'-blue':'');
  const id='WW-CAT-US-'+key.toUpperCase();
  const references=[];
  const cite=(title,url)=>references.push({title,url,accessed});
  if(listTitle)cite('Mattel · '+series+' · 第 3 页',list);
  if(service)cite('BarbiePedia · 图录与配图',row.page);
  if(row.boxPage)cite('BarbiePedia · 另版包装',row.boxPage);
  if(row.supplement)cite('We-R-Toys · 服饰说明与包装',row.supplement);
  if(variant)cite('Toy Sisters · 14450 两种裙色','https://www.toysisters.com/1996-norwegian-barbie/');
  if(model==='X8423')cite('Love the Philippines · Pahiyas Festival, Lucban','https://philippines.travel/destinations/quezon/index');
  if(['T2151','T3771','T3772'].includes(model))cite('Mattel · Landmark 系列合号 T3770','https://service.mattel.com/us/productPopup.aspx?prodno=T3770&siteid=27');
  const catalog={id:'mattel',publisher:'Mattel',country:'美国',series,line,year,regions,
    tags:tags?.length?tags:[/^PRr?incess of ancient /i.test(title)?'历史服饰':'地方服饰'],ip:'barbie',ipName:'Barbie 芭比'};
  const result={
    id,title:shortTitle(title),record_type:'object',category:'图像',collection_id:'doll-catalogs',revision:1,status:'已整理',
    observations:[],date_text:year,culture:{text:culture||regions.join('、')},
    museumObject:{topic:'dolls',dollKind:'costume',type:'地方服饰人偶',brand:'Barbie',model,catalog,
      listTitle,otherNumber,otherYear,serviceYear,collectorTitle,wide:row.wide,
      edition:title.match(/\b\d+(?:st|nd|rd|th) edition$|limited edition set/i)?.[0],
      variant:variant&&({blue:'蓝裙',purple:'紫裙'})[variant]},
    source:{site:service?'Mattel':'BarbiePedia',title,url:service||row.page,language:'en',year,accessed},
    citations:references,
    media:row.images.map((originalUrl,i)=>({role:'source',title,width:800,height:800,originalUrl,
      path:'/assets/research/travel-dolls/catalog-us-'+key+(i?'-'+(i+1):'')+'.webp'}))
  };
  result.tagIds=['representation-2','ip-barbie',...dollTags(result).map(t=>t.id)];
  return result;
}

// Compare solo releases without counting a gift set as a reissue of its members.
export function barbieWorld(){
  const records=entries.map(record);
  const singles=records.filter(r=>r.museumObject.catalog.regions.length===1);
  for(const r of singles){
    const [region]=r.museumObject.catalog.regions;
    r.related_ids=singles.filter(s=>s!==r&&s.museumObject.catalog.regions[0]===region).map(s=>s.id);
  }
  return records;
}
