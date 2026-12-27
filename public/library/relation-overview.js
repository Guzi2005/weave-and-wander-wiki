import {simunaParts} from './estonian-locality.js';
import {attachPreview} from './relation-art.js';
import {atlasTree} from './relation-atlas.js';
import {techniques} from './technique-catalog.js';
import {directoryClothing} from './stamps/catalog.js';
import {tabSections} from './navigation-sections.js';
import {patternDirectories,groupPatterns} from './pattern-directories.js';
import {kamonCategories,kamonDirectoryHref} from './black-silk.js';

// Search inside nested style families without flattening the displayed directory.
export function styleSearchNodes(group,graph){
  const rows=new Map();
  function visit(node){
    if(rows.has(node.href))return;
    rows.set(node.href,node);
    node.members?.forEach(visit);
  }
  group.members.forEach(visit);
  if(group.href==='#/relations?group=style'){
    for(const node of graph.values())if(node.kind==='style')visit(node);
  }
  return [...rows.values()];
}

// The site directory and an entry's semantic graph have different edges.
// Keep the source records intact for search and the entry view.
export function overviewGraph(graph,items=[],previews){
  const index=new Map(graph),all=[...graph.values()];
  function directory(key,title,members=[],landing){
    const href='#/relations?group='+key;
    const node={href,title,label:title,kind:'directory',catalog:true,landing,members,edges:[]};
    index.set(href,node);
    return node;
  }
  function entry(href,label,cover,kind){
    if(!index.has(href)){
      const node={href,label,cover,kind,edges:[],landing:href};
      if(cover)attachPreview(node,previews);
      index.set(href,node);
    }
    return index.get(href);
  }
  function card(item){
    const href=item.href||'#/asset/'+encodeURIComponent(item.id);
    if(item.children?.length||item.families?.length){
      const members=[...(item.families||[]),...(item.children||[])].map(card);
      const node=directory(item.id,item.title,members,href);
      if(item.kind==='nodes'&&item.cover)Object.assign(node,{kind:'style',cover:item.cover,art:'style'});
      if(item.record?.record_type==='ensemble'||item.id==='node-simuna'){
        Object.assign(node,{kind:'ensemble',art:'model',cover:item.cover||graph.get(href)?.cover});
        node.members=members.map(part=>({...part,partOf:node.href}));
      }
      return node;
    }
    return entry(href,item.title,item.cover,item.kind==='nodes'?'style':item.kind==='models'?'ensemble':'image');
  }
  const kinds=(...keys)=>all.filter(n=>keys.includes(n.kind));
  const cards=key=>items.filter(i=>i.kind===key&&!i.group);
  const motifs=cards('motifs');
  const families=motifs.filter(i=>i.record?.blackSilk);
  const patterns=[];
  if(families.length){
    const groups=kamonCategories.map((tag,i)=>{
      const siblings=families.filter(item=>item.record.blackSilk.tags.includes(tag))
        .map(item=>graph.get('#/asset/'+item.record.id)).filter(Boolean);
      return directory('kamon-'+i,tag,siblings,kamonDirectoryHref+'?tag='+encodeURIComponent(tag));
    });
    patterns.push(directory('jp-kamon','日本家纹',groups,kamonDirectoryHref));
  }
  for(const dir of patternDirectories){
    const {groups,loose}=groupPatterns(dir,motifs,i=>i.record);
    const nodes=rows=>rows.map(i=>graph.get('#/asset/'+i.record.id)).filter(Boolean);
    const members=groups.map(({group,members})=>directory(group.id,group.title,nodes(members),'#/asset/'+group.id));
    members.push(...nodes(loose));
    if(members.length)patterns.push(directory(dir.id,dir.title,members,'#/asset/'+dir.id));
  }
  const models=cards('models');
  const byParent=new Map();
  for(const item of models){
    const parent=item.record?.parent_id;
    if(!parent||!models.some(m=>m.id===parent))continue;
    if(!byParent.has(parent))byParent.set(parent,[]);
    byParent.get(parent).push(item);
  }
  const modelCards=models.filter(i=>!byParent.has(i.record?.parent_id)).map(i=>card({...i,children:byParent.get(i.id)}));
  const simuna=items.find(i=>i.id==='node-simuna');
  if(simuna){
    const parts=simunaParts
      .map(key=>items.find(i=>i.id==='node-'+key)).filter(Boolean);
    modelCards.unshift(card({...simuna,title:'Simuna 套装 · 西穆纳女装',children:parts}));
  }
  const rain=graph.get('#/asset/node-chaobu?look=buryat');
  if(rain)modelCards.push(rain);
  const {regions,peoples}=atlasTree(graph,directory,entry);
  const collections={
    atlas:[directory('region','地域',regions),directory('ethnic','民族',peoples)],
    models:items.length?modelCards:kinds('ensemble','component'),
    images:items.length?cards('images').map(card):kinds('image','record'),
    motifs:patterns,
    colors:[entry('#/asset/color-spectrum','国色光谱','/library/color-spectrum/qunqing.png','image')],
    nodes:items.length?cards('nodes').map(card):kinds('style'),
    books:kinds('book','books'),institutions:kinds('institutions'),exhibitions:kinds('exhibitions'),websites:kinds('websites'),
    techniques:[
      directory('crafts','技艺',techniques.filter(t=>!t.parent).map(t=>directory('craft-'+t.id,t.title,
        techniques.filter(c=>c.parent===t.id).map(c=>entry(c.href,c.title,c.cover,'image')),t.href))),
      directory('clothing','服饰类别',directoryClothing.map(c=>entry(c.href,c.title,c.cover,'category'))),
      directory('catalogs','目录',[
        directory('china-ich','国家级非物质文化遗产代表性项目名录',kinds('chinaIch'),'#/research/techniques/catalog/china'),
        directory('ich','联合国教科文组织非物质文化遗产名录',kinds('ichElement'),'#/research/techniques/catalog/unesco')
      ])
    ],
    calendar:kinds('calendar')
  };
  const aliases={motifs:'pattern',models:'ensemble',nodes:'style',books:'book',techniques:'heritage'};
  const sections=[['guide','游戏指南','#/guide'],['atlas','服饰图鉴','#/assets'],['research','研究资料','#/research'],['experience','工坊体验','#/experience']];
  const members=sections.map(([key,title,landing])=>{
    const tabs=tabSections[key].map((tab,i)=>{
      const node=directory(aliases[tab.key]||tab.key||key+'-'+i,tab.label,collections[tab.key]||[],tab.href);
      node.tabIcon=tab.icon;
      return node;
    });
    return directory('nav-'+key,title,tabs,landing);
  });
  const root={href:'#/relations',kind:'overview',catalog:true,label:'W&W Wiki',cover:'/assets/ww-logo.jpg',art:'logo',members,edges:[]};
  index.set(root.href,root);
  for(const n of index.values())if(n.catalog){
    n.edges=n.members.map(m=>({href:m.href,label:'分类',direction:n.href,hierarchy:true}));
  }
  return index;
}
