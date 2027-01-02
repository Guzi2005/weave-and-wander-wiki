import poland from './polish-divisions/directory.json' with {type:'json'};
import counties from './lt-register.json' with {type:'json'};
import provinces from './research/provinces.json' with {type:'json'};
import {placeTags} from './place-tags.js';
import {chinaDivisions} from './china-prefectures.js';
import {localities} from './localities.js';
import sichuan from './sichuan/directory.json' with {type:'json'};
import {adminCountries,divisionHref} from './adm1.js';
import world from './world-m49.json' with {type:'json'};

// Resolve only unambiguous names. Existing locality routes take precedence.
const names=new Map(),byId=new Map(),routes=new Map();
const slug=id=>id.toLowerCase().replace(/[^a-z0-9-]/g,c=>'-'+c.codePointAt(0).toString(36)+'-');
function register(p){
  byId.set(p.id,p);
  routes.set(p.href,p);
  for(const name of [p.label,...(p.aliases||[])]){
    if(!name)continue;
    if(names.has(name)&&names.get(name)?.href!==p.href)names.set(name,null);
    else names.set(name,p);
  }
}
for(const node of placeTags){
  if(node.id.startsWith('area-')){
    const code=node.id.slice(5);
    register({...node,href:'#/region/world-'+(node.parentId==='places'?'continent-':'subregion-')+code});
  }else if(['country','region','city','locality','town','village'].includes(node.dimension)){
    register({...node,href:node.href?.startsWith('#/region/')?node.href:'#/region/world-tag-'+slug(node.id)});
  }
}
// County routes exist independently of which garment origins use them.
for(const county of counties){
  const href='#/region/world-440/adm1/'+county.registerCode;
  if(!routes.has(href))register({id:county.id.slice(3).toLowerCase(),href,label:county.name,
    aliases:[county.nativeName,county.registerName],parentId:'world-440',dimension:'region'});
}
for(const [code,country] of Object.entries(adminCountries)){
  for(const row of country.rows){
    const id=row.id.toLowerCase();
    if(!byId.has(id))register({id,label:row.name,parentId:'world-'+code,href:divisionHref(code,row)});
  }
}
const sichuanPlaces=Object.entries(sichuan).flatMap(([parent,children])=>children.map(([id,name])=>({id,name,parent})));
for(const f of [...chinaDivisions,...sichuanPlaces,...localities,...provinces.map(({id,name})=>({id,name,parent:'world-156'}))]){
  register({id:f.id,label:f.name,aliases:[f.name.replace(/(?:特别行政区|壮族自治区|回族自治区|维吾尔自治区|自治区|省|市)$/,'')],parentId:f.parent,href:'#/region/'+f.id});
}
// The final TERYT digit distinguishes a town, a rural commune and a mixed commune.
// Municipal cities with county rights appear once and keep their original town URI.
export function polishArea(code){
  const row=poland.areas[code];
  if(!row)return;
  const county=code.length===4;
  const type=county?(Number(code.slice(2))>=60?'县级市':'县'):code.endsWith('3')?'城乡市镇':code.endsWith('2')?'乡村市镇':'城市市镇';
  return {id:'pl-'+code,code,href:'#/region/world-616-teryt-'+code,native:row[0],label:row[1],type,
    parentId:'pl-'+code.slice(0,county?2:4)};
}
for(const code of Object.keys(poland.areas))register(polishArea(code));
export const polishChildren=id=>Object.keys(poland.areas).map(polishArea).filter(p=>p.parentId===id);
export const polishCode=native=>poland.towns[native];
export const regionById=id=>byId.get(id);
export const regionByName=name=>names.get(name);
export const regionByHref=href=>routes.get(href);
export const regionParent=p=>byId.get(p?.parentId);
export function regionTrail(p){
  const chain=[],seen=new Set();
  while(p&&!seen.has(p.href)){
    seen.add(p.href);chain.unshift(p);
    const parent=regionParent(p);
    if(parent?.id.startsWith('area-')&&!p.id.startsWith('area-'))break;
    p=parent;
  }
  return chain;
}
export const subregions=world.subRegions.filter(s=>s.code);
export function regionLocator(href){
  const p=routes.get(href);
  if(p?.code&&p.id.startsWith('pl-'))return {id:'PL-'+p.code,country:'616'};
  const m=href?.match(/^#\/region\/world-(\d{3})\/adm1\/([a-z\d-]+)$/);
  if(m)return {id:m[1]==='440'?'LT-'+m[2]:m[2].toUpperCase(),country:m[1]};
  if(/^#\/region\/\d{6,9}$/.test(href))return {id:href.slice(9),country:'156'};
  const jp=href?.match(/^#\/region\/world-392-(\d\d)$/);
  if(jp)return {id:'JP-'+jp[1]};
  if(/^#\/region\/world-\d{3}$/.test(href))return {id:href.slice(9)};
  if(p?.id.startsWith('area-'))return {id:p.id};
  const parent=regionTrail(p).reverse().find(n=>n!==p&&(/\/adm1\//.test(n.href)||/^world-\d{3}$/.test(n.id)));
  if(parent)return {...regionLocator(parent.href),parent};
}
