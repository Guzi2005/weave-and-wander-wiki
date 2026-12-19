// A collection object may illustrate one local variant of a shared node.
export function sourceStyles(nodes,recordId){
  if(!recordId)return [];
  return (nodes||[]).flatMap(node=>{
    const href='#/asset/node-'+encodeURIComponent(node.id);
    const variants=(node.culturalStyles||[]).filter(v=>v.record_id===recordId);
    if(variants.length)return variants.map(v=>({title:v.title,href:href+'?preset='+encodeURIComponent(v.id),cover:v.image||node.image}));
    if(node.reference_ids?.includes(recordId)||node.record_id===recordId||(node.id==='yuden'&&recordId==='WW-BUR-003'))
      return [{title:node.label.replace(/^\d+\s*/,''),href,cover:node.image}];
    return [];
  }).map(style=>({relation:'关联',objectType:'节点样式',...style}));
}
