import {regionByName,regionByHref,regionParent,regionTrail} from './region-bookmarks.js';
import {titleTags} from './title-tags.js';
import {isSampler,isDoll,textileSamplesHref,dollsHref} from './image-navigation.js';
import {isFu,fuDirectory} from './fu-index.js';
import {isLatgale,garmentTags} from './latgale-tags.js';

// Macroregions provide context only when the record stops at country level.
export function regionPath(region){
  const path=regionTrail(region);
  const parent=regionParent(region);
  if(region?.dimension==='country'&&parent?.id.startsWith('area-'))path.unshift(parent);
  return path.map(p=>[p.label,p.href]);
}

export function geoTags(path,role){
  if(!path.length)return '';
  const title=role.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
  return '<span data-geo-path role="group" aria-label="'+title+'" title="'+title+'">'+titleTags(path)+'</span>';
}

// A catalogue may identify a settlement more precisely than our map. Such
// levels lead to an exact catalogue filter, not a made-up region route.
function samplerPath(record){
  const {acquisitionPlace,usePlace}=record.museumObject;
  const name=acquisitionPlace||usePlace||record.place;
  const mapped=regionByHref(record.source?.regionHref);
  const named=regionByName(name);
  const region=mapped&&!regionTrail(named).includes(mapped)?mapped:named;
  if(!name||name===region?.label)return regionPath(region);
  const filter=label=>[label,textileSamplesHref+'&locality='+encodeURIComponent(label)];
  if(!region)return [filter(name)];
  const path=regionTrail(region).map(p=>[p.label,p.href]);
  if(name.includes('存疑')||name.includes('推测')){
    if(name.startsWith(region.label+'（'))return [filter(name)];
    return [...path,filter(name.split(' · ').at(-1))];
  }
  if(name==='贵州省台江县施洞镇'||name==='贵州省台江县施洞'){
    return regionPath(regionByHref('#/region/522630101'));
  }
  const values=name.split(' · ');
  // A catalogue may omit the prefecture between province and county.
  const prefix=path.map(([label])=>label).reduce((s,label)=>name.startsWith(s+label)?s+label:s,'');
  if(prefix.endsWith(region.label))values[0]=values[0].slice(prefix.length);
  else if(values.length===1)return regionPath(region);
  for(const label of values.filter(Boolean)){
    const match=regionByName(label.replace(/（[^）]+）$/,''));
    if(match&&regionTrail(match).some(p=>p.href===path.at(-1)[1])){
      if(match.href!==path.at(-1)[1])path.push([match.label,match.href]);
    }
    else path.push(filter(label));
  }
  return path.length>1?path:regionPath(region);
}

// Older plate and dress collections store their geography directly on the
// source. A locality entry can point to an illustrated article instead of a map.
function imagePaths(record){
  const {places=[],regionHref}=record.source||{};
  const mapped=regionByHref(regionHref);
  const articles=places.filter(p=>p.label&&p.href?.startsWith('#/asset/WW-4DC-'));
  if(articles.length){
    const base=regionTrail(mapped).map(p=>[p.label,p.href]);
    if(articles[0].href==='#/asset/WW-4DC-BG-YAMBOL'&&articles.length>1){
      base.push(['扬博尔地区',articles.shift().href]);
    }
    return articles.map(({label,href},i)=>[...(i?[]:base),[label.replace(/^扬博尔地区的 /,''),href]]);
  }
  const divisions=places.map(p=>p.regionId&&regionByHref('#/region/'+p.regionId)).filter(Boolean);
  if(divisions.length)return [...new Set(divisions)].map(regionPath);
  return mapped?[regionPath(mapped)]:[];
}

// Use the catalogue's explicit map references, never the collecting museum's address.
export function museumPaths(record){
  const object=record?.museumObject;
  if(!object)return record?.media?.length?imagePaths(record):[];
  const source=record.source||{},places=source.places||[];
  if(isSampler(record)){
    const path=samplerPath(record);
    return path.length?[path]:[];
  }
  if(isFu(record)){
    return (object.places||[]).filter(Boolean).map(label=>{
      const map=places.find(p=>p.label===label);
      const code={latvia:'428',estonia:'233'}[new URLSearchParams(map?.href?.split('?')[1]).get('country')];
      const country=code&&regionByHref('#/region/world-'+code);
      const leaf=[label,fuDirectory('place',label)];
      if(label==='利沃尼亚海岸')return [['拉脱维亚','#/region/world-428'],leaf];
      return country?[[country.label,country.href],leaf]:[leaf];
    });
  }
  if(isLatgale(record)){
    const leaves=garmentTags(record).filter(t=>t.key==='place').map(t=>[t.label,t.href]);
    const base=regionPath(regionByName('拉特加莱'));
    // Two historic parishes are recorded under Abrene. Other localities are siblings.
    if(leaves[0]?.[0]==='Abrene')return [[...base,...leaves]];
    return leaves.map((leaf,i)=>i?[leaf]:[...base,leaf]);
  }
  const locations=[source.regionHref,...places.map(p=>p.href)].map(regionByHref).filter(Boolean);
  if(!locations.length&&object.placeRole&&record.place&&regionByName(record.place))locations.push(regionByName(record.place));
  if(!locations.length&&isDoll(record)&&record.place){
    const name=record.place;
    if(name==='德国柏林')return [regionPath(regionByName('柏林'))];
    const filter=label=>[label,dollsHref+'&'+new URLSearchParams({locality:name})];
    if(name==='慕尼黑')return [[...regionPath(regionByName('巴伐利亚')),filter(name)]];
    if(name==='菲律宾锡基霍尔（Siquijor）')return [[['菲律宾','#/region/world-608'],filter('锡基霍尔')]];
    if(name==='哈萨克苏维埃社会主义共和国')return [[['苏联',dollsHref+'&'+new URLSearchParams({locality:'苏联'})],filter(name)]];
    if(object.dollKind!=='paper')return [[filter(name)]];
  }
  const parents=new Set(locations.flatMap(p=>regionTrail(p).slice(0,-1)));
  return [...new Set(locations)].filter(p=>!parents.has(p)).map(regionPath);
}

export function mountMuseumPlaces(root,row,record){
  if(!record||(!record.museumObject&&(!row||root.querySelector('.ap-book-overview'))))return;
  const sampler=isSampler(record);
  const filters=isFu(record)||isLatgale(record);
  if(!filters&&row?.querySelector('a[href^="#/region/"],[data-geo-path]'))return;
  const used=new Set();
  const paths=museumPaths(record).map(path=>path.filter(([,href])=>{
    if(used.has(href))return false;
    used.add(href);
    return true;
  })).filter(path=>path.length);
  if(!paths.length)return;
  const object=record.museumObject||{};
  const role=sampler&&object.acquisitionPlace?'采集地':sampler&&object.usePlace?'使用地':object.placeRole||'关联地域';
  if(sampler&&!row){
    const facts=root.querySelector('.ap-sampler-facts');
    if(!facts)return;
    row=root.querySelector('[data-sampler-places]')||document.createElement('div');
    row.className='mp-asset-links';
    row.dataset.samplerPlaces='';
    facts.before(row);
    row.replaceChildren();
  }
  if(!row)return;
  const labels=new Set(paths.flat().map(([name])=>name));
  for(const tag of row.querySelectorAll(':scope > .ap-bookmark-tag')){
    if(labels.has(tag.textContent.trim())&&!tag.matches('.ap-community-tag'))tag.remove();
  }
  row.insertAdjacentHTML('beforeend',paths.map(path=>geoTags(path,role)).join(''));
}
