import {simunaParts} from './estonian-locality.js';
import {attachPreview} from './relation-art.js';
import {atlasTree} from './relation-atlas.js';
import {techniques} from './technique-catalog.js';
import {nationalHref,nationalEntryPrefix,nations} from './ich/national.js';
import {directoryClothing} from './stamps/catalog.js';
import {props} from './prop-catalog.js';
import {tabSections} from './navigation-sections.js';
import {patternTree,readFolders,treeKey} from './pattern-tree.js';
import {bookKeywords,isPaper} from './book-subjects.js';
import {findPaintCharts} from './paint-charts/browser.js';
import {samplerTopic,samplerTopics,stampsHref,dollTopics} from './image-navigation.js';
import {dollKind,dollTopic} from './doll-directory.js';
import {recordHref} from './geography.js';
import {kamonCategories,kamonDirectoryHref} from './black-silk.js';

// Keep directory layout intact while looking through nested cards and their presets.
export function catalogSearchNodes(group,graph,index=graph){
  const rows=new Map();
  function visit(node){
    if(rows.has(node.href))return;
    rows.set(node.href,node);
    node.members?.forEach(visit);
    if(node.motifFamily)for(const edge of node.edges){
      const child=graph.get(edge.href);
      if(child?.motifOf===node.href)visit(child);
    }
  }
  if(group.kind==='overview'){
    for(const node of graph.values())rows.set(node.href,node);
    for(const node of index.values())if(!node.catalog&&node.landing)rows.set(node.href,node);
  }else group.members.forEach(visit);
  if(group.href==='#/relations?group=style'){
    for(const node of graph.values())if(node.kind==='style')visit(node);
  }
  return [...rows.values()];
}

export {catalogSearchNodes as styleSearchNodes};

// The site directory and an entry's semantic graph have different edges.
// Keep the source records intact for search and the entry view.
export function overviewGraph(graph,items=[],previews,{images,sections=[],records=[]}={}){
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
  const motifs=cards('motifs').map(item=>({
    ...item,id:item.id||'images-'+item.record.id,title:item.title||item.record?.title,
    cover:item.cover||item.record?.media?.[0]?.path
  }));
  let tree;
  try{tree=patternTree(motifs,readFolders(sections.find(row=>row.id===treeKey)))}
  catch{tree=patternTree(motifs)}
  function pattern(item){
    const landing=item.record?recordHref(item.record.id):recordHref(item.id);
    if(!item.folder)return entry(landing,item.title,item.cover,'pattern');
    let members;
    if(item.id==='jp-kamon'){
      members=kamonCategories.map((tag,i)=>directory('kamon-'+i,tag,
        item.children.filter(c=>c.record?.blackSilk?.tags.includes(tag)).map(pattern),
        kamonDirectoryHref+'?tag='+encodeURIComponent(tag)));
      members.push(...item.children.filter(c=>!c.record?.blackSilk?.tags.some(tag=>kamonCategories.includes(tag))).map(pattern));
    }else members=item.children.map(pattern);
    const folder=directory(item.id,item.title,members,landing);
    if(item.cover)Object.assign(folder,{cover:item.cover,kind:'pattern'});
    return folder;
  }
  const patterns=tree.roots.map(pattern);
  // A photo may share its route with a record. Keep the gallery caption and
  // original media selection local to this branch, without replacing the record.
  function photo(row){
    const n=entry(row.href,row.title,row.cover,'image');
    if(n.kind==='image'&&n.label===row.title&&n.cover===row.cover)return n;
    const image={...n,kind:'image',label:row.title,cover:row.cover,landing:row.href};
    delete image.preview;
    attachPreview(image,previews);
    return image;
  }
  function imageGroups(){
    if(!images)return items.length?cards('images').map(card):kinds('image','record');
    const groups=[];
    function group(id,name,members,landing){
      if(members.length)groups.push(directory('images-'+id,name,members,landing));
    }
    group('stamps','邮票',kinds('stampSeries','stamp'),stampsHref);
    const dolls=records.filter(dollKind);
    for(const topic of dollTopics){
      const members=dolls.filter(r=>dollTopic(dollKind(r))===topic).map(r=>graph.get(recordHref(r.id))).filter(Boolean);
      if(topic.id==='paper-dolls')members.push(...kinds('paperDoll','paperToy','paperPet','paperProp','paperClothes'));
      group(topic.id,topic.name,members,topic.href);
    }
    for(const topic of samplerTopics){
      group(topic.id,topic.name,records.filter(r=>samplerTopic(r)===topic).map(r=>graph.get(recordHref(r.id))).filter(Boolean),topic.href);
    }
    for(const [source,title] of [['exhibitions','馆方展图'],['unesco','UNESCO']]){
      group(source,title,images.filter(r=>r.source===source).map(photo),'#/assets?type=images&source='+source);
    }
    return groups.concat(images.filter(r=>!['exhibitions','unesco'].includes(r.source)).map(photo));
  }
  const colors=[entry('#/asset/color-spectrum','国色光谱','/library/color-spectrum/qunqing.png','image')];
  const charts=findPaintCharts('').map(({card:c})=>entry('#/assets?type=colors&paint='+encodeURIComponent(c.id),
    [c.brand,c.model,c.title].filter(Boolean).join(' · '),c.chart||c.product,'image'));
  if(charts.length)colors.push(directory('paint','色卡',charts,'#/assets?type=colors'));
  const colorBooks=cards('books').filter(i=>bookKeywords(i.record).includes('民族色'));
  for(const [paper,title] of [[false,'图书'],[true,'论文']]){
    const members=colorBooks.filter(i=>isPaper(i.record)===paper).map(i=>graph.get(recordHref(i.id))).filter(Boolean);
    if(members.length)colors.push(directory(paper?'color-papers':'color-books',title,members,'#/assets?type=colors'));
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
  const national=kinds('nationalIch');
  const nationalDirectories=Object.keys(nations).flatMap(key=>{
    const landing=nationalHref(key),root=graph.get(landing);
    if(!root)return [];
    const prefix=nationalEntryPrefix(key);
    return [directory('ich-'+key,root.label,national.filter(n=>n.href.startsWith(prefix)),landing)];
  });
  const collections={
    props:props.map(p=>graph.get(p.href)).filter(Boolean),
    atlas:[directory('region','地域',regions),directory('ethnic','民族',peoples)],
    models:items.length?modelCards:kinds('ensemble','component'),
    images:imageGroups(),
    motifs:patterns,
    colors,
    nodes:items.length?cards('nodes').map(card):kinds('style'),
    books:kinds('book','books'),institutions:kinds('institutions'),exhibitions:kinds('exhibitions'),websites:kinds('websites'),
    techniques:[
      directory('crafts','技艺',techniques.filter(t=>!t.parent).map(t=>directory('craft-'+t.id,t.title,
        techniques.filter(c=>c.parent===t.id).map(c=>entry(c.href,c.title,c.cover,'image')),t.href))),
      directory('clothing','服饰类别',directoryClothing.map(c=>entry(c.href,c.title,c.cover,'category'))),
      directory('catalogs','目录',[
        directory('china-ich','国家级非物质文化遗产代表性项目名录',kinds('chinaIch'),'#/research/techniques/catalog/china'),
        ...nationalDirectories,
        directory('ich','联合国教科文组织非物质文化遗产名录',kinds('ichElement'),'#/research/techniques/catalog/unesco')
      ])
    ],
    calendar:kinds('calendar')
  };
  const aliases={motifs:'pattern',models:'ensemble',nodes:'style',books:'book',techniques:'heritage'};
  const navigation=[['guide','游戏指南','#/guide'],['atlas','服饰图鉴','#/assets'],['research','研究资料','#/research'],['experience','工坊体验','#/experience']];
  const members=navigation.map(([key,title,landing])=>{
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
