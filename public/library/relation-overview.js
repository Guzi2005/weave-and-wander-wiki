// The overview groups the complete index, including records without a known edge.
// The catalogue graph remains untouched so group links never become editorial data.
const groups=[
  ['ensemble','套装与部件','ensemble component'],
  ['style','节点样式','style'],
  ['pattern','纹样与影像','pattern image stamp stampSeries'],
  ['region','地域','region division ethnoRegion ichCountry worldMap'],
  ['ethnic','民族','ethnic'],
  ['book','图书','book books'],
  ['institutions','人文机构','institutions'],
  ['websites','站点','websites'],
  ['exhibitions','展览','exhibitions'],
  ['heritage','非遗与节日','ichElement ichConcept chinaIch chinaProject chinaGroup chinaYear chinaCategory calendar'],
  ['topic','专题与资料','']
];

export function overviewGraph(graph){
  const index=new Map(graph);
  const root={href:'#/relations',kind:'overview',label:'W&W Wiki',cover:'/assets/ww-logo.jpg',art:'logo',edges:[]};
  index.set(root.href,root);
  const lookup=new Map(),buckets=groups.map(([kind,title,kinds])=>{
    const bucket={kind,title,href:'#/relations?group='+kind,edges:[],members:[]};
    for(const key of kinds.split(' '))lookup.set(key,bucket);
    return bucket;
  });
  for(const item of graph.values()){
    const bucket=lookup.get(item.art==='style'?'style':item.kind)||buckets.at(-1);
    bucket.members.push(item);
  }
  for(const b of buckets){
    if(!b.members.length)continue;
    b.members.sort((a,c)=>Number(!!c.cover)-Number(!!a.cover)||c.edges.length-a.edges.length);
    b.label=b.title+' · '+b.members.length;
    b.edges=b.members.map(n=>({href:n.href,label:'分类',direction:b.href,hierarchy:true}));
    root.edges.push({href:b.href,label:b.title,direction:root.href,hierarchy:true});
    index.set(b.href,b);
  }
  return index;
}
