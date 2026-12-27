import {mappedRows,applyRevisions,authorityTerms,alternateNames} from './authority.js';
import {systems,systemHref} from './authority-systems.js';
import {readPageJSON} from './read-page-json.js';

let reading;
export function loadMappings(){
  return reading??=readPageJSON('/api/section-edits',{cache:'no-store'},5000).then(rows=>{
    const errors=applyRevisions(rows);
    if(errors.length)throw Error(errors.join('，'));
    return true;
  }).catch(err=>{console.warn('未载入规范修订',err);reading=null;return false;});
}
export function register(key,includePending=false){
  const byCode=new Map();
  for(const row of mappedRows)for(const ref of row.refs){
    if(ref.system!==key||(!includePending&&ref.status!=='verified'))continue;
    const {value,original}=ref;
    if(!byCode.has(value))byCode.set(value,{value,original,href:systemHref(key,value),uses:[],names:[]});
    const item=byCode.get(value);
    if(!row.id){item.original=original;item.uses.unshift({row,ref});}
    else item.uses.push({row,ref});
    if(item.uses.length===1)item.names.push(...alternateNames(ref));
    item.names.push(original,row.subject?row.name:authorityTerms(row),ref.role);
    const evidence=row.subjectEvidence?.[ref.url];
    if(evidence?.includes('/'))item.names.push(evidence);
  }
  return [...byCode.values()].sort((a,b)=>a.value.localeCompare(b.value,'en',{numeric:true})).map(item=>({
    ...item,text:[systems[key].label,item.value,...item.names].filter(Boolean).join(' ')
  }));
}
