import {expandSelection} from './contribution-trees.js';

const prefix='entry-tags:';
export const tagKey=id=>prefix+id;

export function tagRows(rows){
  const map=new Map();
  for(const row of rows){
    if(!row.id?.startsWith(prefix))continue;
    try{
      const [[,field,value]]=JSON.parse(row.changes);
      const ids=JSON.parse(value);
      if(field==='tags'&&Array.isArray(ids)&&ids.every(id=>typeof id==='string')){
        map.set(row.id.slice(prefix.length),{ids:[...new Set(ids)],revision:row.revision});
      }
    }catch{ /* A malformed revision must not break the archive. */ }
  }
  return map;
}

export function applyEntryTags(records,nodes,rows){
  for(const record of records){
    const extra=rows.get(record.id);
    if(!extra?.ids.length)continue;
    record._baseTagIds=record._tagIds||[];
    record._tagIds=[...new Set([...record._baseTagIds,...expandSelection(nodes,extra.ids)])];
  }
}

export async function saveEntryTags(id,ids,revision){
  const response=await fetch('/api/admin/section-edits',{
    method:'PUT',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id:tagKey(id),revision,changes:[[0,'tags',JSON.stringify(ids)]]})
  });
  const result=await response.json();
  if(!response.ok)throw Error(result.error||'保存标签失败');
  return {ids,revision:result.revision};
}
