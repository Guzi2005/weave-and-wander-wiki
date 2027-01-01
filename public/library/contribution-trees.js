import {seedFuTags} from './fu-index.js';
import {seedIpTags} from './ip-tags.js';
import {seedGarmentTags} from './latgale-tags.js';
import {seedDollTags} from './doll-tags.js';
import {imageTag,hasSourceImages} from './image-library.js';
import {bookSubjectIds,isBookRecord} from './book-subjects.js';
const recordTags={'WW-MOS-001-C01':['头饰','珠串'],'WW-MOS-001-C02':['上衣','花纹'],'WW-MOS-001-C03':['裙装','褶裥'],'WW-MOS-001-P01':['鞋垫']};
export function seedUploadTrees(tags,data){
  function matches(record,tag){
    const assigned=record.tagIds?.includes(tag.id);
    if(tag.dimension==='book-format')return assigned||record._bookFormatIds?.includes(tag.id);
    if(tag.dimension==='object-kind')return record.category===tag.label&&!(tag.label==='其他'&&isBookRecord(record));
    if((recordTags[record.id]||[]).includes(tag.label))return true;
    if(!assigned)return false;
    if(record.collection_id==='ellis-island-vintage'||record.collection_id==='australian-museum')return true;
    if(tag.dimension==='feature')return Boolean(record.museumObject?.limis||record.museumObject?.dimu);
    return tag.dimension==='object-type'&&['liangshan_yi_1985','latgale','limis','digitaltmuseum'].includes(record.collection_id);
  }
  const nodes=tags.filter(t=>t.id==='culture-gugu-yalanji'||['object-kind','object-type','feature','book-format'].includes(t.dimension)||t.id==='tree-book-format')
    .map(t=>({...t,parentId:t.parentId||(t.dimension==='feature'?'tree-details':null),
      recordIds:data.records.filter(r=>matches(r,t)).map(r=>r.id)}));
  for(const tag of tags.filter(t=>t.dimension==='book-subject'||t.id==='tree-book-subject')){
    nodes.push({...tag,recordIds:data.records.filter(r=>bookSubjectIds(r).includes(tag.id)).map(r=>r.id)});
  }
  nodes.push(...seedIpTags(tags,data.records));
  nodes.push(...seedDollTags(data.records));
  nodes.push(...seedGarmentTags(data.records),...seedFuTags(data.records));
  nodes.push({id:imageTag,label:'图像',dimension:'representation',parentId:'tree-structure',
    recordIds:data.records.filter(r=>r.category==='图像' || r.tagIds?.includes(imageTag) || hasSourceImages(r)).map(r=>r.id)});
  nodes.push({id:'structure-ensemble',label:'套装',dimension:'structure',parentId:'tree-structure',recordIds:data.records.filter(r=>r.record_type==='ensemble').map(r=>r.id)});
  nodes.push({id:'type-supplementary-media',label:'补充影像',dimension:'record-type',parentId:'tree-structure',recordIds:data.records.filter(r=>r.collection_id==='mosuo_video_002'||r.record_type==='supplementary').map(r=>r.id)});
  nodes.push({id:'tree-structure',label:'资料类型',dimension:'group',parentId:null,recordIds:[]});
  nodes.push({id:'tree-details',label:'外观与结构',dimension:'group',parentId:null,recordIds:[]});return nodes;
}
// Preserve custom and local tags, including old trees saved before 民族色
// became a child of 色彩. Never write the migration into the user's data.
export function mergeUploadTrees(seeds,stored){
  const byId=new Map(seeds.map(n=>[n.id,n]));
  const nodes=(stored||seeds).filter(n=>!n.recordId&&n.id!=='tree-entries').map(n=>{
    const seed=byId.get(n.id);
    const row={...n,recordIds:seed?.recordIds||[]};
    if(seed&&n.id.startsWith('doll-')&&n.parentId==='doll-'+seed.filter)return {...row,...seed};
    if(seed?.parentId==='doll-root'&&!n.parentId)row.parentId=seed.parentId;
    if(n.id==='tree-structure'&&n.label==='组合形式')row.label='资料类型';
    if(n.id==='book-subject-ethnic-color'&&seed)row.parentId=seed.parentId;
    return row;
  });
  const present=new Set(nodes.map(n=>n.id));
  for(const seed of seeds){
    if(present.has(seed.id))continue;
    if(seed.recordIds.length||seed.id.startsWith('garment-')||seed.id.startsWith('doll-')||seed.id==='tree-ip'||seed.dimension==='ip'||['tree-book-subject','book-subject-color','book-subject-ethnic-color','tree-structure','structure-ensemble'].includes(seed.id)){
      nodes.push({...seed});
    }
  }
  return nodes;
}

export function descendants(nodes,id){const result=[],seen=new Set();const visit=nodeId=>{if(seen.has(nodeId))return;seen.add(nodeId);result.push(nodeId);nodes.filter(n=>n.parentId===nodeId).forEach(n=>visit(n.id));};visit(id);return result;}
export function expandSelection(nodes,selected){const result=new Set(selected);for(const id of selected){let node=nodes.find(n=>n.id===id);const seen=new Set();while(node?.parentId&&!seen.has(node.id)){seen.add(node.id);result.add(node.parentId);node=nodes.find(n=>n.id===node.parentId);}}return [...result];}
export function nodeUsage(nodes,id,drafts=[]){const ids=new Set(descendants(nodes,id)),used=new Set();for(const node of nodes)if(ids.has(node.id))for(const record of node.recordIds||[])used.add('record:'+record);for(const draft of drafts)if((draft.assignments?.tagIds||[]).some(tag=>ids.has(tag)))used.add(draft.status==='autosaved'&&draft.recordId?'record:'+draft.recordId:'draft:'+draft.id);return used.size;}
export function removeEmptyNode(nodes,id,drafts=[]){if(!nodes.some(n=>n.id===id))return nodes;if(nodeUsage(nodes,id,drafts))throw new Error('节点已有资料关联');const ids=new Set(descendants(nodes,id));return nodes.filter(n=>!ids.has(n.id));}
