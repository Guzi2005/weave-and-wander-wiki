// Changes are sparse overlays. Source catalogues and their IDs stay intact.
export const ruleKey='tag-registry:v1';
const entryPrefix='tag-membership:';
export function tagRules(rows=[]){
  const rules=new Map(),members=new Map(),revisions=new Map();
  for(const row of rows){
    if(row.id!==ruleKey&&!row.id?.startsWith(entryPrefix))continue;
    revisions.set(row.id,row.revision);
    let data;
    try{data=JSON.parse(row.changes)}catch{continue}
    if(!Array.isArray(data)||!data.every(Array.isArray))continue;
    for(const [,field,value] of data){
      if(field!=='dictionary')continue;
      let pairs;
      try{pairs=JSON.parse(value)}catch{continue}
      if(!Array.isArray(pairs)||!pairs.every(p=>Array.isArray(p)&&typeof p[0]==='string'&&(row.id===ruleKey?p[1]&&typeof p[1]==='object':typeof p[1]==='string'||p[1]===false)))continue;
      if(row.id===ruleKey){
        for(const [id,rule] of pairs)rules.set(id,rule);
      }else members.set(row.id.slice(entryPrefix.length),new Map(pairs));
    }
  }
  function resolve(id){
    const seen=new Set();
    while(rules.has(id)){
      if(seen.has(id))return null;
      seen.add(id);
      const rule=rules.get(id);
      if(rule.deleted)return null;
      if(!rule.target)break;
      id=rule.target;
    }
    return id;
  }
  function assigned(key,ids){
    const values=new Set(ids.map(resolve).filter(Boolean));
    for(const [id,on] of members.get(key)||[]){
      const effective=resolve(id);
      if(effective&&on)values.add(effective);
    }
    for(const [id,on] of members.get(key)||[])if(!on)values.delete(id);
    return [...values];
  }
  function update(nodes,records){
    if(!rules.size&&!members.size)return;
    const existing=new Map(nodes.map(n=>[n.id,n]));
    for(const [id,r] of rules){
      if(!r.label||resolve(id)!==id)continue;
      const node=existing.get(id);
      if(node)Object.assign(node,{label:r.label,tagCategory:r.category});
      else nodes.push({id,label:r.label,dimension:'managed',tagCategory:r.category,recordIds:[]});
    }
    for(const n of nodes)if(n.parentId)n.parentId=resolve(n.parentId);
    for(let i=nodes.length-1;i>=0;i--)if(resolve(nodes[i].id)!==nodes[i].id)nodes.splice(i,1);
    for(const r of records)r._tagIds=assigned('#/asset/'+encodeURIComponent(r.id),r._tagIds||[]);
  }
  return {rules,members,revisions,resolve,assigned,update};
}
export function writeRule(state,action,tags,entries,api){
  const {type,id,entryId,target}=action;
  const byId=new Map(tags.map(t=>[t.id,t]));
  if(type!=='create'&&!byId.has(id))throw Error('标签不存在，请刷新');
  let key=ruleKey,changes=new Map(state.rules);
  if(type==='assign'||type==='remove'){
    if(!entries.some(e=>e.id===entryId))throw Error('条目不存在');
    key=entryPrefix+entryId;
    changes=new Map(state.members.get(entryId));
    for(const old of changes.keys())if(state.resolve(old)===id)changes.delete(old);
    changes.set(id,type==='assign'?byId.get(id).label:false);
  }else if(type==='create'||type==='edit'){
    const label=action.label.trim().normalize('NFC'),category=action.category.trim().normalize('NFC');
    if(!label||!category||label.length>100||category.length>64||/[<>\u0000-\u001f]/.test(label+category))throw Error('请填写有效的名称和类别');
    if(tags.some(t=>t.id!==id&&t.scope===byId.get(id)?.scope&&t.category===category&&t.label.normalize('NFC').toLowerCase()===label.toLowerCase()))throw Error('同类已有此标签，请选择合并');
    changes.set(type==='create'?'managed-'+crypto.randomUUID():id,{label,category,original:state.rules.get(id)?.original||byId.get(id)?.label});
  }else if(type==='merge'){
    if(id===target||!byId.has(target))throw Error('请选择另一个标签');
    changes.set(id,{target,original:state.rules.get(id)?.original||byId.get(id).label,targetLabel:byId.get(target).label});
  }else if(type==='delete')changes.set(id,{deleted:true,original:state.rules.get(id)?.original||byId.get(id).label});
  else throw Error('无效的标签操作');
  return api('/api/admin/section-edits','PUT',{id:key,revision:state.revisions.get(key)||0,changes:[[0,'dictionary',JSON.stringify([...changes])]]});
}

export function renderManagedTags(root,route,store){
  const state=store.registry;
  if(!state||(!state.members.size&&!state.rules.size))return;
  const key=route.startsWith('#/asset/')?route.split('?')[0]:route;
  const edits=state.members.get(key);
  const nodes=new Map(store.snapshot.nodes.map(n=>[n.id,n]));
  const byLabel=new Map();
  for(const [id,r] of state.rules)if(r.original&&!id.startsWith('doll-'))byLabel.set(r.original,id);
  for(const [id,value] of edits||[]){
    const label=nodes.get(id)?.label||(id.startsWith('label:')?id.slice(6):value);
    if(label)byLabel.set(label,id);
  }
  const title=root.querySelector('h1');
  const caption=route.includes('&plate=')&&root.querySelector('.deck-focus figcaption');
  let row=caption?caption.querySelector('.mp-asset-links'):root.querySelector('.ap-detail-heading .mp-asset-links,.kas-catalog>.mp-asset-links,.by-plate>.mp-asset-links,h1 + .mp-asset-links,.mp-asset-links[data-managed]');
  if(!row&&!caption&&title)row=title.parentElement.querySelector('.mp-asset-links');
  if(!row&&edits&&title){
    row=document.createElement('div');
    row.className='mp-asset-links';
    row.dataset.managed='';
    if(caption)caption.append(row);else title.after(row);
  }
  if(!row)return;
  const seen=new Set();
  for(const chip of row.querySelectorAll('.ap-bookmark-tag')){
    const text=chip.textContent.trim();
    const id=chip.dataset.tagId||byLabel.get(text);
    const target=state.resolve(id);
    if(id&&(!target||edits?.get(target)===false||seen.has(target))){chip.remove();continue;}
    if(id){
      const label=state.rules.get(target)?.label||nodes.get(target)?.label||state.rules.get(id)?.targetLabel;
      if(label&&text!==label)chip.textContent=label;
      if(target!==id){
        chip.dataset.tagId=target;
        chip.removeAttribute('href');
        const href=nodes.get(target)?.href;
        if(href?.startsWith('#/'))chip.setAttribute('href',href);
      }
      seen.add(target);
    }
    seen.add(chip.textContent.trim());
  }
  for(const [id,value] of edits||[]){
    const target=state.resolve(id);
    const name=state.rules.get(target)?.label||nodes.get(target)?.label||state.rules.get(id)?.targetLabel||value;
    if(!target||!value||edits.get(target)===false||seen.has(target)||seen.has(name))continue;
    const chip=document.createElement('span');
    chip.className='ap-bookmark-tag';
    chip.dataset.tagId=target;
    chip.textContent=name;
    row.append(chip);
    seen.add(target);
  }
}

export function watchTagEdits(view,rows){
  const store={registry:tagRules(rows),snapshot:{nodes:[]}};
  function refresh(){
    renderManagedTags(view,location.hash,store);
  }
  const targets='h1,.mp-asset-links,.deck-focus figcaption';
  new MutationObserver(records=>{
    if(records.some(r=>r.target.matches?.('.deck-focus figcaption')||
      [...r.addedNodes].some(n=>n.nodeType===1&&(n.matches(targets)||n.querySelector(targets)))))refresh();
  }).observe(view,{subtree:true,childList:true});
  refresh();
}
