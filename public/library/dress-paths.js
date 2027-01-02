import {regionByName,regionTrail,polishArea,polishCode} from './region-bookmarks.js';
import world from './world-m49.json' with {type:'json'};
import {costumeLocalities} from './costume-localities.js';
import {dollValues,dollRegionPath,dollLabel} from './doll-tags.js';
import {imageLibraryHref,dollsHref,isDoll} from './image-navigation.js';

const countries=new Map(world.countries.map(r=>[r.name,'#/region/world-'+r.m49Code]));
countries.set('中国','#/region/world-156');
const towns=new Map(costumeLocalities.poland.filter(p=>p.name.endsWith('地方服饰')).map(p=>[p.name.replace(/地方服饰$/,''),p]));
for(const [alias,name] of [['克什乔努夫','克日乔努夫'],['彼得库夫特雷布纳尔斯基','彼得库夫']])towns.set(alias,towns.get(name));
const slug=name=>Array.from(name,c=>c.codePointAt(0).toString(36)).join('-');
export const physicalDoll=r=>isDoll(r)&&r.collection_id!=='paper-sheets'&&r.museumObject.dollKind!=='paper'&&r.museumObject.type!=='换装纸偶';

// Keep dress geography separate from modern reference maps and manufacturing sites.
export function dressPaths(record){
  if(!physicalDoll(record)&&!record?.journal?.geography)return [];
  const obj=record.museumObject||{},geo=record.journal?.geography;
  const {region,culture,ethnicity}=geo?{region:geo.regions,culture:geo.culturePath,ethnicity:geo.ethnicities}:dollValues(record);
  const source=record.source||{};
  const refs=(source.places||[]).filter(p=>p.caption!=='制作地参照');
  const make=(name,parent)=>{
    const label=dollLabel('culture',name);
    const town=parent?.label==='波兰'?towns.get(label):undefined;
    const native=town?.nativeName.split(' · ')[0];
    const code=parent?.href.match(/world-\d{3}/)?.[0]||'world';
    const match=refs.filter(p=>p.href?.startsWith('#/region/')).find(p=>p.label===label||p.label===label+'县'||p.label===label+'府'||p.label===label+'省'&&region.includes(label));
    const group=regionByName(label);
    const href=(group?.id.startsWith('area-')&&group.href)||countries.get(label)||match?.href||
      (label==='拉普兰'&&source.regionHref?.endsWith('/fi-10')&&source.regionHref)||
      '#/region/'+code+'-place-'+(native==='Wilamowice'?'wilamowice':slug(label));
    return {label,href,town,native};
  };
  const nested=dollRegionPath(region);
  const paths=(nested?region.slice(0,1):region).filter(name=>!ethnicity.includes(name)).map(name=>[make(name)]);
  if(nested&&paths.length)paths[0].push(make(region[1],paths[0][0]));
  const siblings=obj.cultures?.length&&!obj.catalog?.culturePath;
  for(const name of culture){
    const label=dollLabel('culture',name);
    if(/(宫廷|清宫|原住民|哥萨克|苗|瑶|革家|印加|凯尔特|维京|阿兹特克|马焦|帕洛茨|塞凯伊|戈拉尔)$/.test(label))continue;
    if(!label||ethnicity.includes(label)||/(人|族|多民族|服饰|服装|婚礼|舞蹈)$/.test(label)||paths.some(path=>path.some(p=>p.label===label)))continue;
    if(!paths.length||siblings)paths.push([make(name,paths[0]?.[0])]);
    else if(paths.length===1)paths[0].push(make(name,paths[0].at(-1)));
  }
  return paths.filter(p=>p.length).map(path=>{
    const leaf=path.at(-1),code=leaf.town&&polishCode(leaf.native);
    if(code){
      const countyCity=Number(code.slice(2,4))>=60;
      const parent=polishArea(countyCity?code.slice(0,4):code);
      const trail=regionTrail(parent);
      if(parent.label===leaf.label)trail.pop();
      return [...trail,{...leaf,code:parent.code,type:countyCity?'县级市':code.endsWith('2')?'村落':'城镇'}];
    }
    const first=regionByName(path[0].label);
    return first?.id.startsWith('area-')?[...regionTrail(first).slice(0,-1),...path]:path;
  });
}

export function dressMaps(record){
  const places=record.source?.places||[];
  const path=dressPaths(record)[0],leaf=path?.at(-1);
  if(!leaf?.town)return places;
  return places.map(p=>p.locator==='world-616'&&p.caption!=='制作地参照'?
    {...p,...(leaf.code?{locator:'PL-'+leaf.code,adminCountry:'616'}:{}),label:leaf.label,href:leaf.href,point:[leaf.town.lon,leaf.town.lat],caption:'服饰地名定位'}:p);
}

export function dollBookmarks(record,kind,esc,links=true){
  const obj=record.museumObject,c=obj.catalog;
  const {tag,ethnicity}=dollValues(record);
  const seen=new Set();
  const badge=(label,href)=>{
    if(!label||seen.has(label))return '';
    seen.add(label);
    const a=links&&href;
    return '<'+(a?'a':'span')+' class="ap-bookmark-tag"'+(a?' href="'+esc(href)+'"':'')+'>'+esc(label)+'</'+(a?'a':'span')+'>';
  };
  const chain=items=>{
    const tags=items.filter(Boolean);
    return tags.length>1?'<span class="ap-bookmark-chain" data-title-path>'+tags.join('')+'</span>':tags.join('');
  };
  const filter=(k,v)=>dollsHref+'&'+new URLSearchParams({[k]:v});
  const issue=obj.type==='随刊人偶'||tag.includes('随刊人偶');
  const gift=obj.type==='订户赠品';
  const child=issue?'随刊赠品':gift?'订户赠品':kind?.name;
  const childHref=issue||gift?filter('tag',child):kind&&filter('kind',kind.id);
  const paths=dressPaths(record);
  return badge('图像',imageLibraryHref)+paths.map(path=>chain(path.map(p=>badge(p.label,p.href)))).join('')+
    ethnicity.map(v=>badge(v,filter('ethnicity',v))).join('')+
    tag.filter(v=>['民族服饰','历史服饰','男装','女装','童装','婚服'].includes(v)).map(v=>badge(v,filter('tag',v))).join('')+
    chain([badge('人偶',dollsHref),badge(child,childHref)])+
    (c?.ip&&c.ipName?badge(dollLabel('ip',c.ipName),filter('ip',c.ip)):'');
}
