import {dollTags} from '../public/library/doll-tags.js';
import inventory from './neprajz-dolls.json' with {type:'json'};
import selection from './neprajz-selection.json' with {type:'json'};

// Curate the public directory without deleting source records or reassigning accessions.
const byId=new Map(inventory.map(row=>[row.id,row]));
const grouped=new Set(Object.values(selection.variants).flat());
const rows=inventory.filter(r=>!selection.excluded[r.id]&&!grouped.has(r.id));
const variants=r=>(selection.variants[r.id]||[]).map(id=>byId.get(id));
import {prepareDoll} from './doll-geography.mjs';

const site='布达佩斯民族志博物馆';
const accessed='2027-01-02';
const href=id=>'https://gyujtemeny.neprajz.hu/hu/collection/item/'+id+'/';
const licenseUrl='https://neprajz.hu/gyujtemenyek/reprodukcios-szolgaltatasok.html';
const license='© Néprajzi Múzeum · 原馆外链，复制使用需向馆方申请';
const key=id=>'WW-NM-'+id;
// 馆方题名只表示纪念人偶。身份来自馆录 Leírás，博览会吉祥物另核 Felirat 与主办方介绍。
const identities=new Map([
  ['101085675',['ludas-matyi','牧鹅少年马季','hu','Lúdas Matyi']],
  ['101085676',['ludas-matyi','牧鹅少年马季','hu','Lúdas Matyi']],
  ['101085927',['svejk','好兵帅克','cs','Švejk']],
  ['101085979',['messemaennchen','莱比锡博览会吉祥物','de','Messemännchen']]
]);
function photo({number,id,dimensions,image:[filename,width,height]},title){
  if(!/^multimedia\/\d\/multimedia-\d+\.large\.jpg$/.test(filename))throw new Error(number);
  const path='https://gyujtemeny.neprajz.hu/'+filename;
  return {path,thumb:path.replace('.large.','.small.'),width,height,title,role:'source',
    objectId:id,accession:number,dimensions,label:title+' · '+number,originalUrl:path,credit:'© Néprajzi Múzeum · '+number,license,licenseUrl};
}
const pictures=new Map(rows.map(r=>[key(r.id),[photo(r,r.title),...variants(r).map(o=>photo(o,o.title)),...(r.companion?[photo(r.companion,'配件 · 黑牛')]:[])]]));
export function isNeprajzDollImage(id,m){
  return pictures.get(id)?.some(p=>m.path===p.path&&m.thumb===p.thumb&&m.originalUrl===p.path)??false;
}
export function neprajzDolls(){
  return rows.map(r=>{
    const id=key(r.id);
    const [ip,ipName,lang,text]=identities.get(r.id)||[];
    const catalog={id:'neprajz',country:'匈牙利',ip,ipName,regions:r.region?[r.region]:[],
      ethnicities:r.community?[r.community]:[],tags:['旅行纪念品',...(r.tags||[])]};
    const citations=variants(r).map(o=>({title:o.number+' · '+o.title+' · '+o.dimensions,url:href(o.id),accessed}));
    if(r.id==='101086681')citations.push({site:'韩国国立民俗博物馆',title:'Hollyebok · 新娘妆饰段',url:'https://folkency.nfm.go.kr/en/topic/detail/7265',language:'en',accessed});
    if(r.companion)citations.push({title:r.companion.number+' · 黑牛 · '+r.companion.dimensions,url:href(r.companion.id),accessed});
    if(ip==='messemaennchen')citations.push({title:'Messemännchen · 地球仪头部与公文包',author:'Leipziger Messe',
      url:'https://www.leipziger-messe.de/en/company/portrait/messemaennchen/',accessed});
    const related=ip||r.brand?rows.filter(o=>o!==r&&(ip&&identities.get(o.id)?.[0]===ip||r.brand&&o.brand===r.brand)):[];
    const record={id,title:r.title,record_type:'object',category:'图像',collection_id:'neprajz-dolls',
      revision:1,status:'已整理',tagIds:['representation-2',...(ip?['ip-'+ip]:[])],observations:[],
      names:[{lang:'hu',text:r.original},...(text?[{lang,text}]:[])],date_text:r.date,place:r.made,
      culture:{text:r.culture||r.region||''},related_ids:related.map(o=>key(o.id)),citations,
      museumObject:{topic:'dolls',dollKind:'souvenir',objectId:r.id,type:'纪念人偶',catalog,accession:r.number,
        original:r.original,nativeType:'Szokás- és játékgyűjtemény',placeRole:'制作地',material:r.material,
        craft:r.technique,dimensions:r.dimensions,maker:r.maker,brand:r.brand,acquisitionPlace:r.collected,
        usePlace:r.used,accessories:r.companion?'黑牛 · '+r.companion.number:undefined},
      source:{site,site_id:'neprajz',website_id:'neprajz-collection',author:'Néprajzi Múzeum',title:r.number+' · '+r.original,language:'hu',country:r.region,
        url:href(r.id),section:'Leírás'+(r.brand||ip==='messemaennchen'?'、Felirat':''),accessed,license},
      media:pictures.get(id).map(m=>({...m}))};
    if(r.note)record.museumObject.catalogNote=r.note;
    if(variants(r).length)record.museumObject.variants=[r,...variants(r)].map(o=>({
      id:key(o.id),number:o.number,dimensions:o.dimensions,material:o.material,date:o.date,made:o.made,used:o.used,collected:o.collected
    }));
    if(!record.culture.text)record.tagIds.push(...dollTags(record).map(t=>t.id));
    return prepareDoll(record);
  });
}
