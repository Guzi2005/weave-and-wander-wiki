import {regionByHref,regionByName,regionTrail} from './region-bookmarks.js';
import counties from './lt-register.json' with {type:'json'};
import {imageLibraryHref} from './image-navigation.js';
import {regionPath} from './museum-place-tags.js';

const lithuania=regionByHref('#/region/world-440');
const countyLookup=new Map(counties.map(c=>[c.registerName,regionByHref(lithuania.href+'/adm1/'+c.registerCode)]));
const filter=name=>[name,imageLibraryHref+'&topic=limis&tag='+encodeURIComponent(name)];
const segment=p=>[p.label,p.href];
// Preserve the catalogue's historical jurisdiction and spelling. Never
// infer a county from a collecting museum or from the title of a photograph.
export function photoLocation({record,place,tags}){
  const raw=record.creationLocation?.title||record.manufactureLocation?.title||'';
  const parts=raw.split(', ');
  const role=place?.role||(record.creationLocation?'创作地':record.manufactureLocation?'制作地':'关联地域');
  const region=regionByHref(place?.href);
  const county=parts.find(s=>s.endsWith(' apskr.'));
  const parish=parts.find(s=>s.endsWith(' vls.'));
  const municipality=parts.find(s=>/ [rm]\. sav\.$/.test(s));
  const settlement=parts.find(s=>s.endsWith(' k.'));
  const city=place?.city?.split(', ')[0];
  if(parts.includes('Rusijos imperija'))return {role,path:['俄罗斯帝国',parts.find(s=>s==='Uralskas')].filter(Boolean).map(filter)};
  if(parts.includes('SSRS')){
    const names=['苏联','立陶宛苏维埃社会主义共和国',county,parish,city||parts[0]];
    return {role,path:names.filter(Boolean).map(filter)};
  }
  if(!region&&!parts.includes('Lietuva')&&!tags.includes('立陶宛'))return {role,path:[]};
  const path=[segment(regionTrail(region)[0]||lithuania)];
  if(parish||role.includes('旧县')){
    if(county)path.push(filter('旧 '+county));
    if(parish)path.push(filter('旧 '+parish));
    if(!role.includes('旧')&&(city||settlement))path.push(filter(city||settlement));
  }else{
    const area=region||countyLookup.get(county);
    if(area&&area!==regionTrail(area)[0])path.push(segment(area));
    if(parts.includes('Dzūkija'))path.push(segment(regionByName('祖基亚')));
    if(municipality)path.push(filter(municipality));
    if(record.id===90000004428975)path.push(filter('伊格纳利纳区'));
    if(record.id===90000004118379)path.push(filter('Rokiškis 区'));
    // A street address is not a settlement. Keep it in the original fields.
    const leaf=record.id===284624331?'Rumšiškės':city||settlement||parts.find(s=>['Palanga','Alytus'].includes(s));
    if(leaf&&!path.some(([label])=>label===leaf))path.push(filter(leaf));
  }
  return {role,path:path.length===1?regionPath(region||lithuania):path};
}
