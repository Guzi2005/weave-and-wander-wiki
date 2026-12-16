import {recordHref} from './geography.js';
import {mediaKey} from './image-library.js';
import {braidCover} from './braid-catalog.js';

// Presentation metadata stays out of the editable catalogue.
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
  for(const r of data.records){
    const href=recordHref(r.id),n=graph.get(href);
    if(!n)continue;
    const asset=data.assets?.[r.id];
    n.cover=r._previewCover||asset?.cover||r.media?.[0]?.path;
    if(asset)n.art='model';
    if(r.record_type==='ensemble'&&r.media?.[0]?.path){
      const photo=add('#/asset/images-'+r.id,r.title+' · 参考影像','image',r.media[0].path);
      join(href,photo,'参考');
    }
  }
  for(const r of resources){
    const n=graph.get('#/research/item/'+encodeURIComponent(r.id));
    if(n){n.cover=r.logo||r.cover;if(r.logo)n.art='logo'}
  }
  const style=(id,label,cover)=>add('#/asset/node-'+id,label,'style',cover,'style');
  for(const n of data.nodes||[]){
    const href='#/asset/node-'+n.id;
    if(graph.has(href)||['kiutkuub','estonian-skirt','kirivoo'].includes(n.id))style(n.id,n.label,n.image);
    for(const v of n.culturalStyles||[]){
      const variant=graph.get(href+'?preset='+encodeURIComponent(v.id));
      if(variant)Object.assign(variant,{cover:v.image||n.image,art:'style'});
    }
  }
  const belt=style('waist-band','腰带','/assets/node-styles/waist-band.png');
  for(const id of ['kiutkuub','estonian-skirt'])join('#/asset/node-'+id,belt,'搭配');
  join('#/asset/node-kirivoo',belt,'预设');
  const main='#/asset/WW-MOS-001',hat=main+'-C01',top=main+'-C02',skirt=main+'-C03';
  if(graph.has(main)){
    const white=main+'-C04';
    if(graph.has(white))Object.assign(graph.get(white),{label:'白色腰带',cover:'/assets/node-styles/mosuo-white-belt.png'});
    join(white,belt,'采用');
    join(hat,style('braid-double','双辫',braidCover('double-classic')),'采用');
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
    for(const [part,verb] of [[white,'穿戴'],[main+'-P01','手持'],[skirt,'穿着'],[top,'穿着'],[hat,'佩戴']])join(part,main,verb);
  }
  return graph;
}

export function arrowFor(a,b){
  let edge=a.edges.find(e=>e.href===b.href);
  if(!edge)return {from:a,to:b,label:b.via||'相关'};
  if(edge.direction===b.href||edge.reverse||(!edge.direction&&a.kind==='ensemble'&&b.kind==='component'))[a,b]=[b,a];
  edge=a.edges.find(e=>e.href===b.href)||edge;
  let label=edge.label;
  if(!edge.direction&&a.kind==='component'&&b.kind==='ensemble'&&!edge.relation){
    label=/头饰|帽|饰品/.test(a.label)?'佩戴':/腰带/.test(a.label)?'穿戴':'穿着';
  }
  if(label==='关联条目'&&a.kind==='component'&&b.kind==='component')label='搭配';
  label=({'对照':'参考','包含':b.kind==='book'?'收录图书':b.kind==='image'?'收录影像':'下设','节点样式':'采用','参考影像':'参考'})[label]||label;
  return {from:a,to:b,label,contact:/^(同片|同源|同一来源|同一影像)$/.test(label)};
}
