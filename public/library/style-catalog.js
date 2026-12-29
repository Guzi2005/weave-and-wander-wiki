import {textileFamily} from './textile-nodes.js';
import {braidFamilies,braidCover,bunAccessory} from './braid-catalog.js';
import {braidHairStyles,looseHairStyles} from './hair-styles.js';
import {tasselSpecs} from './tassel-specs.js';

const tasselsById=new Set(tasselSpecs.map(spec=>spec.id));

export function createStyleItems(nodes){
  const items=[];
  const variants=nodes.filter(entry=>entry.parameters?.['辫半宽 / m']!=null);
  if(variants.length){
    // 「发型」是父卡片；符合发辫定义的收进其下的「发辫」子卡片，其余发型平铺在「发型」里。
    const hairCard=style=>({id:'node-'+style.id,kind:'nodes',title:style.title,cover:'/assets/node-styles/hair/'+style.id+'.webp',hairStyle:style});
    items.push({id:'node-hair',kind:'nodes',title:'发型',cover:'/assets/node-styles/simuna-braids-family.webp',children:[
      {id:'node-braids',kind:'nodes',title:'发辫',cover:braidCover('family'),families:[...braidFamilies(variants),bunAccessory],children:braidHairStyles.map(hairCard)},
      ...looseHairStyles.map(hairCard),
    ]});
  }
  const nodeItem=entry=>{
    const item={id:'node-'+entry.id,kind:'nodes',title:(entry.label||entry.id).replace(/^\d+\s*/,''),cover:entry.image,entry};
    if(entry.tags)item.tags=entry.tags;
    if(entry.group)item.group=entry.id==='kirivoo'?'waist-presets':entry.group;
    if(entry.model)item.asset={model:entry.model,cover:entry.image,modelAvailable:true,staticPreview:true};
    return item;
  };
  const hatItems=nodes.filter(entry=>entry.group==='hats'&&!variants.includes(entry)).map(nodeItem);
  if(hatItems.length){
    items.push({id:'node-hats',kind:'nodes',title:'帽子',cover:'/assets/node-styles/hats-family.webp',children:hatItems});
    items.push(...hatItems);
  }
  for(const entry of nodes.filter(entry=>!variants.includes(entry)&&entry.group!=='hats'))items.push(nodeItem(entry));
  const braidGroup=items.find(item=>item.id==='node-hair')?.children.find(item=>item.id==='node-braids');
  if(braidGroup){
    braidGroup.children.push(...items.filter(item=>item.group==='braids'&&item.id!=='node-simuna-braid'));
    braidGroup.cover='/assets/node-styles/simuna-braids-family.webp';
  }
  // A running local server may still have the previous manifest in memory.
  if(items.some(item=>item.group==='headbands')&&!items.some(item=>item.id==='node-waist-band')){
    items.push(nodeItem({id:'waist-band',label:'腰带',group:'headbands',image:'/assets/node-styles/waist-band.png'}));
  }
  const headbands=items.filter(item=>item.group==='headbands');
  if(headbands.length)items.push({id:'node-headbands',kind:'nodes',title:'绑带：头带，发带，腰带等',cover:'/assets/node-styles/headbands-family.webp',children:headbands});
  const glasses=items.filter(item=>item.group==='eyewear');
  if(glasses.length)items.push({id:'node-eyewear',kind:'nodes',title:'眼镜',cover:'/assets/node-styles/eyewear-family.webp',children:glasses});
  const modernAccessories=items.filter(item=>item.group==='modern-accessories');
  if(modernAccessories.length)items.push({id:'node-modern-accessories',kind:'nodes',title:'现代配饰',cover:'/assets/node-styles/modern-accessories-family.webp',children:modernAccessories});
  const flowers=items.filter(item=>item.group==='flowers');
  if(flowers.length)items.push({id:'node-flowers',kind:'nodes',title:'装饰花',cover:'/assets/node-styles/flowers-family.webp',children:flowers});
  const knots=items.filter(item=>item.group==='knots');
  if(knots.length)items.push({id:'node-knots',kind:'nodes',title:'绳结',cover:'/assets/node-styles/knots-family.webp',children:knots});
  const ethnicPendants=items.filter(item=>item.group==='ethnic-pendants');
  if(ethnicPendants.length)items.push({id:'node-ethnic-pendants',kind:'nodes',title:'民族挂件',cover:'/assets/node-styles/ethnic-pendants-family.webp',children:ethnicPendants});
  const ethnicAccessories=items.filter(item=>item.group==='ethnic-accessories');
  const tassels=ethnicAccessories.filter(item=>item.id==='node-atayal-fringe'||tasselsById.has(item.entry?.id));
  if(tassels.length){
    const family={id:'node-tassels',group:'ethnic-accessories',kind:'nodes',title:'流苏',cover:'/assets/node-styles/tassels-family.webp',children:tassels};
    items.push(family);
    for(const item of tassels)ethnicAccessories.splice(ethnicAccessories.indexOf(item),1);
    ethnicAccessories.unshift(family);
  }
  const necklaces=ethnicAccessories.filter(item=>['node-ainu-necklace','node-sylianka','node-nmp-seeds'].includes(item.id));
  if(necklaces.length>1){
    const family={id:'node-necklaces',group:'ethnic-accessories',kind:'nodes',title:'项链',cover:'/assets/node-styles/necklaces-family.webp',children:necklaces.map(item=>item.id==='node-sylianka'?{...item,title:'西良卡 Силянка'}:item)};
    items.push(family);
    for(const item of necklaces)ethnicAccessories.splice(ethnicAccessories.indexOf(item),1);
    ethnicAccessories.unshift(family);
  }
  if(ethnicAccessories.length)items.push({id:'node-ethnic-accessories',kind:'nodes',title:'民族配饰',cover:'/assets/node-styles/ethnic-accessories-family.webp',children:ethnicAccessories});
  const garmentPatterns=items.filter(item=>item.group==='garment-patterns');
  if(garmentPatterns.length)items.push({id:'node-garment-patterns',kind:'nodes',title:'服装版型',cover:'/assets/node-styles/garment-patterns-family.webp',children:garmentPatterns});
  const aprons=items.some(item=>item.group==='aprons'||item.group==='rear-aprons');
  if(aprons){
    const rear=items.filter(item=>item.group==='rear-aprons');
    if(rear.length)items.push({id:'node-rear-aprons',kind:'nodes',group:'aprons',title:'屁股帘',cover:rear[0].cover,children:rear});
    const bangdian=textileFamily.children.find(item=>item.id==='node-bangdian');
    items.push({id:'node-bangdian-aprons',kind:'nodes',group:'aprons',title:'邦典',cover:bangdian.cover,
      children:[{...bangdian,title:'五幅拼接邦典'}]});
  }
  for(const [group,title] of [['tops','上衣'],['aprons','围裙']]){
    const children=items.filter(item=>item.group===group);
    if(children.length)items.push({id:'node-'+group,kind:'nodes',title,cover:'/assets/node-styles/'+group+'-family.webp',children});
  }
  const footwear=items.filter(item=>item.group==='footwear');
  if(footwear.length)items.push({id:'node-footwear',kind:'nodes',title:'鞋履',cover:'/assets/node-styles/footwear-family.webp',children:footwear});
  items.push(aprons?{...textileFamily,title:'织锦',children:textileFamily.children.filter(c=>c.id!=='node-bangdian')}:textileFamily);
  const skirtCover='/experience/icons/skirt-dance-poster.webp';
  items.push({id:'node-skirts',kind:'nodes',title:'半身裙',cover:'/assets/node-styles/skirts-family.webp',children:[
    ...items.some(item=>item.id==='node-pleated-skirt')?[]:[{id:'pleated-skirt',kind:'nodes',title:'百褶裙',cover:skirtCover,href:'#/experience/skirt'}],
    ...items.filter(item=>item.group==='skirts')
  ]});
  return items;
}

export function registerStyles(graph,nodes){
  if(!nodes?.length)return;
  const visited=new Set();
  // Use the same card tree as the gallery, including families outside the manifest.
  // Keep curated links and the separate ensemble view of a wearable intact.
  function style(href,label,cover,subgroup,aliases){
    const node=graph.get(href)||{href,edges:[]};
    Object.assign(node,{label,subgroup,cover,kind:'style',art:'style'});
    graph.set(href,node);
    if(aliases?.length)node.alternateNames=aliases;
    visited.add(href);
  }
  function visit(item,parent){
    const href='#/asset/'+encodeURIComponent(item.id);
    if(item.href)return;
    const children=[...(item.families||[]),...(item.children||[])];
    if(children.length){
      for(const child of children)visit(child,item.title);
      return;
    }
    style(href,item.title,item.cover,parent,item.entry?.aliases);
    for(const v of item.entry?.culturalStyles||[]){
      style(href+'?preset='+encodeURIComponent(v.id),v.title,v.image||item.cover,parent);
    }
    for(const v of item.variants||[]){
      style('#/asset/node-'+encodeURIComponent(v.id),v.label.replace(/^\d+\s*/,''),braidCover(v.id),item.title);
    }
  }
  const items=createStyleItems(nodes);
  for(const item of items)if(!item.group)visit(item);
  // Some independent source pages are presets in the gallery.
  const groups=new Map(items.filter(i=>i.children).map(i=>[i.id,i.title]));
  for(const item of items){
    if(!item.entry||visited.has('#/asset/'+encodeURIComponent(item.id)))continue;
    visit(item,item.group==='waist-presets'?'腰带':groups.get('node-'+item.group));
  }
}
