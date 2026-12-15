import {ethnicBranches} from './ethnic-branches.js';
import world from './world-m49.json' with {type:'json'};
import {japanDivisionHeading} from './japan-divisions.js';
import {divisionById} from './technique-catalog.js';
import {localityMapHref,sichuanDivision} from './sichuan-divisions.js';
import {localBranches,localityEntries} from './liangshan-regions.js';
import {ETHNIC_TAGS} from '../tag-presets.js';

const countries=new Map(world.countries.map(row=>['world-'+row.m49Code,row]));
export function regionHeading(id,label){
  if(id?.startsWith('world-392-'))return japanDivisionHeading(id)||label||id;
  const local=localityEntries.find(place=>place.id===id);
  if(local)id=localityMapHref(local.name)?.split('/').pop() || id;
  if(countries.has(id))return id==='world-156'?'中国':countries.get(id).name;
  const names=[];
  while(id){
    if(id==='world-156'||id==='china')return ['中国',...names].join('-');
    const row=sichuanDivision(id)||divisionById.get(id);
    if(!row){
      if(/^\d{2}0000$/.test(id)&&label)return ['中国',label,...names].join('-');
      return label||id;
    }
    names.unshift(row.name);
    id=row.parent || (row.id==='510000'?'world-156':null);
  }
  return names.join('-');
}
export function ethnicHeading(id,label){
  const local=ethnicBranches.find(row=>row.id===id);
  if(local)return local.parentName+'-'+local.name;
  const branch=localBranches.find(row=>row.id===id);
  if(branch)return ['彝族','凉山彝族',branch.name].join('-');
  return label || (/^ethnic-\d{2}$/.test(id) && ETHNIC_TAGS[Number(id.slice(-2))-1]) || id;
}
