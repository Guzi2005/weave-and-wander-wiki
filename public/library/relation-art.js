import {styleGroup} from './relation-groups.js';
import {patternGroup} from './pattern-directories.js';
import {variantHref,kamonImageHref} from './black-silk.js';
import {recordHref} from './geography.js';
import {mediaKey} from './image-library.js';
import {braidCover} from './braid-catalog.js';

// Presentation metadata stays out of the editable catalogue.
// Keep facet indexes available for search and cataloguing, outside the interactive graph.
const attributes=new Set(['chinaYear','chinaProject','chinaGroup','chinaCategory']);
export function illustrateEntries(graph,data,resources){
  const nodes=illustrate(graph,data,resources);
  for(const [href,n] of nodes){
    if(attributes.has(n.kind)||href.startsWith('#/atlas/category/')||href==='#/culture/topic-unassigned')nodes.delete(href);
  }
  for(const n of nodes.values())n.edges=n.edges.filter(e=>nodes.has(e.href));
  return nodes;
}

export function attachPreview(n,previews){
  const slot=previews?.index[n.cover];
  if(slot&&!n.plate)n.preview=[previews.packs[slot[0]],slot[1]];
}

export function illustrate(graph,data,resources){
  function add(href,label,kind,cover,art){
    if(!graph.has(href))graph.set(href,{href,label,kind,edges:[]});
    Object.assign(graph.get(href),{cover,art});
    return href;
  }
  function join(from,to,label){
    if(!graph.has(from)||!graph.has(to))return;
    for(const [a,b] of [[from,to],[to,from]]){
      const node=graph.get(a);
      node.edges.unshift({href:b,label,direction:from});
    }
  }
  const aliases=new Map(data.records.filter(r=>r.blackSilkNumber)
    .map(r=>[r.collection_id+'/'+r.blackSilkNumber,recordHref(r.id)]));
  for(const r of data.records){
    const href=recordHref(r.id),n=graph.get(href);
    if(!n)continue;
    if(n.kind==='region'&&Array.isArray(r.names)){
      const names=r.names.filter(row=>row?.text&&row.lang!=='zh');
      n.alternateNames=names.sort((a,b)=>Number(b.lang==='en')-Number(a.lang==='en')).map(row=>row.text);
    }
    const group=patternGroup(r);
    if(group){
      n.subgroup=group.title;
      const key=recordHref(group.id);
      if(!graph.has(key))graph.set(key,{href:key,label:group.title,kind:'directory',edges:[]});
      const parent=graph.get(key);
      if(!parent.cover||group.coverRecordId===r.id)parent.cover=r.media?.[0]?.path;
      parent.edges.push({href,label:'分类',hierarchy:true,direction:key});
      n.edges.unshift({href:key,label:'所属类别',hierarchy:true,direction:key});
    }
    if(r.record_type==='component'&&r.parent_id&&graph.get(recordHref(r.parent_id))?.kind==='ensemble')
      n.partOf=recordHref(r.parent_id);
    const asset=data.assets?.[r.id];
    n.cover=r._previewCover||asset?.cover||r.media?.[0]?.path;
    if(asset)n.art='model';
    if(n.kind==='record'&&r.category==='图像')n.groupTitle='影像';
    if(r.blackSilk||r.collection_id==='jp_sakura')n.inkPattern=true;
    if(r.blackSilk){
      const {variants,sheet,cols,rows}=r.blackSilk;
      n.motifFamily=true;
      // As in blackSilkPlate, retain independent illustrations without a catalogue match.
      variants.forEach(([number,name],i)=>{
        const alias=graph.get(aliases.get(r.collection_id+'/'+number));
        if(alias?.motifOf===href){
          alias.plateHref=variantHref(r,i);
          return;
        }
        const child=add(variantHref(r,i),name,'pattern',kamonImageHref(sheet));
        Object.assign(graph.get(child),{motifOf:href,plate:{cols,rows,i}});
        graph.get(child).edges.push({href,label:'题材'});
        n.edges.push({href:child,label:'题材'});
      });
    }
    if(r.record_type==='ensemble'&&r.media?.[0]?.path){
      const photo=add('#/asset/images-'+r.id,r.title+' · 参考影像','image',r.media[0].path);
      join(href,photo,'参考');
    }
  }
  for(const r of resources){
    const n=graph.get('#/research/item/'+encodeURIComponent(r.id));
    if(n){n.subgroup=r.institutionType;n.cover=r.logo||r.cover;if(r.logo)n.art='logo'}
  }
  const style=(id,label,cover)=>add('#/asset/node-'+id,label,'style',cover,'style');
  for(const n of data.nodes||[]){
    const href='#/asset/node-'+n.id;
    if(graph.has(href)||['kiutkuub','estonian-skirt','kirivoo'].includes(n.id))style(n.id,n.label,n.image);
    if(graph.has(href)&&n.group)graph.get(href).subgroup=styleGroup(n.group);
    for(const v of n.culturalStyles||[]){
      const variant=graph.get(href+'?preset='+encodeURIComponent(v.id));
      if(variant)Object.assign(variant,{subgroup:styleGroup(n.group),cover:v.image||n.image,art:'style'});
    }
  }
  const front=graph.get('#/asset/node-double-front');
  if(front)front.subgroup=styleGroup('braids');
  const rain=graph.get('#/asset/node-chaobu?look=buryat');
  if(rain)Object.assign(rain,{art:'model',cover:'/assets/node-styles/chaobu.webp'});
  const simuna=graph.get('#/asset/node-simuna');
  if(simuna)Object.assign(simuna,{kind:'ensemble',art:'model',cover:'/assets/node-styles/simuna.webp'});
  const belt=style('waist-band','腰带','/assets/node-styles/waist-band.png');
  for(const id of ['kiutkuub','estonian-skirt'])join('#/asset/node-'+id,belt,'搭配');
  join('#/asset/node-kirivoo',belt,'预设');
  const main='#/asset/WW-MOS-001',hat=main+'-C01',top=main+'-C02',skirt=main+'-C03';
  if(graph.has(main)){
    const white=main+'-C04';
    if(graph.has(white))Object.assign(graph.get(white),{label:'白色腰带',cover:'/assets/node-styles/mosuo-white-belt.png'});
    join(white,belt,'采用');
    join(hat,style('braid','盘辫',braidCover('double-yak')),'采用');
    const photos={'user-1':[hat,'头饰近景'],'user-4':[hat,'辫冠背面'],'130s':[hat,'头饰侧面'],
      '132s':[skirt,'裙摆'],'134s':[skirt,'裙装全景'],'291s':[top,'上衣背面'],
      'user-2':[top,'上衣正面'],'388s':[top,'穿着近景'],'126s':[main,'全身穿着']};
    for(const r of data.records.filter(r=>r.collection_id==='mosuo_video_002')){
      for(const m of r.media||[]){
        const photo=photos[m.path?.split('mosuo-video-')[1]?.split('.')[0]];
        if(!photo)continue;
        const href=add(recordHref(r.id)+'?'+new URLSearchParams({media:mediaKey(r,m)}),photo[1],'image',m.path);
        graph.get(href).source=r.id;
        join(photo[0],href,'参考');
      }
    }
    // Replace the generic parent link in both directions so browsing a
    // component and browsing the ensemble expose the same single fact.
    for(const [part,verb] of [[white,'穿戴'],[main+'-P01','手持'],[skirt,'穿着'],[top,'穿着'],[hat,'佩戴']]){
      if(!graph.has(part))continue;
      for(const [a,b] of [[main,part],[part,main]]){
        const node=graph.get(a);
        node.edges=node.edges.filter(e=>e.href!==b||e.relation);
      }
      graph.get(part).partOf=main;
      join(main,part,verb);
    }
  }
  // Keep bare cross-references in the editorial index only.
  for(const node of graph.values()){
    node.edges=node.edges.filter(e=>!/^(被关联 · )?(关联条目|提供资料|相关)$/.test(e.label));
    if(node.cover)attachPreview(node,data.graphPreviews);
  }
  return graph;
}

// Normalize category links independently of the current focus. Garment
// construction, provenance and curated links retain their own verbs.
const parentLabels=new Set(['所属类别','所属栏目','所属专题','所属系列','上级机构','上级服饰','所属民族','所属地区','所属地域标签','所属省份','所属国家','收录于世界地图']);
const childLabels=new Set(['下辖条目','下辖地区','下辖行政区','下辖省级地域','所辖行政单元','下属机构','下级服饰','地方支系','系列邮票','邮票系列','专题条目','收录国家与地区','本地区收录条目']);
export const subordinate=label=>!label||/^(所属|下辖|上级|下级|隶属|从属|下设|属于|下属|所辖)/.test(label);
export function arrowFor(a,b){
  let edge=a.edges.find(e=>e.href===b.href);
  const back=b.edges.find(e=>e.href===a.href);
  if(!edge?.relation&&!back?.relation){
    if(a.motifOf===b.href||b.motifOf===a.href){
      return a.motifOf===b.href?{from:a,to:b,label:'题材'}:{from:b,to:a,label:'题材'};
    }
    if(edge?.label==='题材'||back?.label==='题材'){
      const pattern=a.kind==='pattern'?a:b,category=pattern===a?b:a;
      return {from:pattern,to:category,label:'题材'};
    }
    const category=edge?.hierarchy?edge:back?.hierarchy?back:null;
    if(category)return category.direction===a.href?{from:a,to:b,label:''}:{from:b,to:a,label:''};
    if(parentLabels.has(edge?.label)||childLabels.has(back?.label))return {from:b,to:a,label:''};
    if(childLabels.has(edge?.label)||parentLabels.has(back?.label))return {from:a,to:b,label:''};
  }
  if(!edge)return {from:a,to:b,label:b.via||''};
  if(edge.label==='研究资料'&&back&&!edge.relation)return {from:b,to:a,label:back.label};
  if(edge.direction===b.href||edge.reverse||(!edge.direction&&a.kind==='ensemble'&&b.kind==='component'))[a,b]=[b,a];
  edge=a.edges.find(e=>e.href===b.href)||edge;
  let label=edge.label;
  if(!edge.direction&&a.kind==='component'&&b.kind==='ensemble'&&!edge.relation){
    label=/头饰|帽|饰品/.test(a.label)?'佩戴':/腰带/.test(a.label)?'穿戴':'穿着';
  }
  label=({'对照':'参考','包含':b.kind==='book'?'收录图书':b.kind==='image'?'收录影像':'下设','节点样式':'采用','参考影像':'参考'})[label]||label;
  return {from:a,to:b,label,contact:/^(同片|同源|同一来源|同一影像)$/.test(label)};
}
