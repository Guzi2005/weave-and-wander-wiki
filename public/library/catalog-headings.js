import world from './world-m49.json' with {type:'json'};
import {divisionById} from './technique-catalog.js';
import {localityMapHref,sichuanDivision} from './sichuan-divisions.js';
import {liangshanId,localBranches,localityEntries} from './liangshan-regions.js';
import {ETHNIC_TAGS} from '../tag-presets.js';

const countries=new Map(world.countries.map(row=>['world-'+row.m49Code,row]));
function countryPath(row){
  return [row.regionName,row.subRegionName,row.intermediateRegionName,row.m49Code==='156'?'中国':row.name].filter(Boolean);
}
export function regionHeading(id,label){
  const local=localityEntries.find(place=>place.id===id);
  if(local)id=localityMapHref(local.name)?.split('/').pop() || id;
  if(countries.has(id))return countryPath(countries.get(id)).join('-');
  const names=[];
  while(id){
    if(id==='world-156'||id==='china')return [...countryPath(countries.get('world-156')),...names].join('-');
    const row=sichuanDivision(id)||divisionById.get(id);
    if(!row){
      if(/^\d{2}0000$/.test(id)&&label)return [...countryPath(countries.get('world-156')),label,...names].join('-');
      return label||id;
    }
    names.unshift(row.name);
    id=row.parent || (row.id==='510000'?'world-156':null);
  }
  return names.join('-');
}
export function ethnicHeading(id,label){
  if(id===liangshanId)return '彝族-凉山彝族';
  const branch=localBranches.find(row=>row.id===id);
  if(branch)return ['彝族','凉山彝族',branch.name].join('-');
  return label || (/^ethnic-\d{2}$/.test(id) && ETHNIC_TAGS[Number(id.slice(-2))-1]) || id;
}
