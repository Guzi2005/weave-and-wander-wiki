import {paperBooksHref,paperPlates} from './paper-directory.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {imageLibraryHref,dollTopics,imageNavigation,isDoll,paperDollsHref,paperIpHref} from './image-navigation.js';
import {recordHref} from './geography.js';
import {world,early,lane,daisy,dollyEditions,lettieBooks,bettyBooks,perkinsBooks,flightIssue,albumBook} from './stickers/books.js';
import {berlin,dressHref} from './stickers/berlin.js';
import {esc} from './region-entry-cards.js';
import {filterDolls,filterHref} from './doll-filters.js';

// The paper directory has one entry per IP, regardless of how many editions it has.
export const dollGroups=[
  {id:'dolly',paper:true,name:world.ip,books:dollyEditions.map(book=>book.id),albums:[world,early]},
  {id:'lettie',paper:true,name:lane.ip,books:lettieBooks.map(book=>book.id),albums:[lane,daisy]},
  {id:'betty',paper:true,name:'Betty Bonnet',alias:'贝蒂·邦内特',books:bettyBooks.map(b=>b.id),portrait:{file:'lhj-191503',height:718,box:'248 234 75 255'}},
  {id:'perkins',paper:true,name:'Polly and Peter Perkins',alias:'波莉与彼得·珀金斯',books:perkinsBooks.map(b=>b.id),portrait:{file:'pr-193306',height:668,box:'377 88 97 375'}},
  ...berlin.entries.map(sheet=>({id:sheet.plate,paper:true,name:sheet.title,sheet,books:[]})),
  {id:'jenny',name:'Jenny',books:['WW-BIB-JENNY-03-1997','WW-BIB-JENNY-13-2002'],alias:'ジェニー'}
];
export const dollKinds=[
  {id:'souvenir',name:'旅行纪念品'},
  {id:'costume',name:'地方服饰人偶'},
  {id:'creative',name:'创作人偶'},
  {id:'gifts',name:'礼赠与日用'}
];
const oldPaperKind={id:'paper',paper:true,name:'纸偶'};
export const dollTopic=group=>dollTopics.find(t=>t.id===(group?.paper?'paper-dolls':'dolls'));
export function dollHref(group){
  if(group?.paper)return group.books?paperIpHref(group.id):paperDollsHref;
  return dollTopic(group).href+(group?(group.books?'&ip=':'&kind=')+group.id:'');
}

// Previously saved paper and Sámi records may predate the directory field.
export function dollKind(record){
  if(!isDoll(record))return;
  if(record.collection_id==='paper-sheets')return dollGroups.find(g=>g.paper&&g.id===record.museumObject.paperIp)||oldPaperKind;
  const {dollKind:id,type}=record.museumObject;
  if(id==='paper'||type==='换装纸偶')return dollGroups.find(g=>g.sheet&&g.sheet.recordId===record.id)||oldPaperKind;
  return dollKinds.find(kind=>kind.id===id||kind.name===type)||
    dollKinds.find(kind=>kind.id===(type==='萨米服饰人偶'?'souvenir':'costume'));
}

function photoSection(name,href,dolls,series){
  const cards=dolls.map(record=>{
    const photo=record.media?.find(m=>m.role==='source'&&m.path);
    if(!photo)return '';
    const {model,catalog,dimensions}=record.museumObject;
    const caption=catalog&&[model&&!record.title.includes(model)&&model,
      catalog.id==='arctic-doll'?null:record.culture?.text||dimensions].filter(Boolean).join(' · ');
    return '<a href="'+recordHref(record.id)+'"><img loading="lazy" decoding="async" src="'+
      esc(photo.path)+'" alt=""><span>'+esc(record.title)+'</span>'+(caption?'<small>'+esc(caption)+'</small>':'')+'</a>';
  }).filter(Boolean);
  if(!cards.length)return '';
  return '<section class="doll-sources"><div class="doll-heading"><h2><a href="'+esc(href)+'">'+
    esc(name)+'</a></h2>'+(series?'<span>'+esc(series)+'</span>':'')+'<small>'+cards.length+' 条</small></div><div class="doll-photos">'+cards.join('')+'</div></section>';
}

function physicalDirectory(params,dolls,series,items){
  const {filters,visible,volumes,empty}=filterDolls(params,dolls.filter(d=>!dollKind(d).paper),series,dollKind);
  const collections=new Map(),others=[];
  for(const record of visible){
    const catalog=record.museumObject.catalog;
    if(!catalog){others.push(record);continue}
    const key=catalog.id+'/'+catalog.series;
    if(!collections.has(key))collections.set(key,[]);
    collections.get(key).push(record);
  }
  const catalogs=[...collections.values()].map(rows=>{
    const {source,museumObject:{catalog:c}}=rows[0];
    if(c.ip)return photoSection(c.ipName,filterHref({ip:c.ip}),rows,c.country+' · '+source.site+' · '+c.series);
    if(c.id==='usaburo')return photoSection(c.series,filterHref({catalog:c.id}),rows,c.country+' · '+source.site);
    return photoSection(source.site,filterHref({catalog:c.id}),rows,c.country+' · '+c.series);
  });
  const photos=dollKinds.map(kind=>photoSection(kind.name,dollHref(kind),others.filter(d=>dollKind(d)===kind)));
  const content=[...catalogs,...photos,...volumes.map(g=>groupSection(g,items))].join('');
  return {filters,content:content||empty};
}

// The new periodical entries use the figure on the scan. The existing interactive
// albums and museum dolls continue to use their original painted canvases.
function platePortrait({file,height,box}){
  return '<svg viewBox="'+box+'" focusable="false"><image width="510" height="'+height+
    '" href="/assets/research/paper-dolls/'+file+'.webp"/></svg>';
}
function paperIndex(groups){
  return '<div class="doll-covers">'+groups.map(group=>
    '<h2 class="doll-cover" data-ip="'+group.id+'"><a href="'+dollHref(group)+'">'+
    '<span class="doll-cast" aria-hidden="true">'+(group.portrait?platePortrait(group.portrait):'')+'</span>'+esc(group.name)+'</a></h2>'
  ).join('')+'</div>';
}

function museumSection(sheet){
  return '<section class="doll-single"><figure class="doll-play"><a href="'+dressHref(sheet)+'" title="为 '+sheet.title+' 换装">'+
    '<img src="'+sheet.src+'" alt=""><canvas hidden data-dress="'+sheet.plate+'"></canvas><span>换装</span></a></figure>'+
    '<a href="'+recordHref(sheet.recordId)+'"><img src="'+sheet.src+'" alt="'+sheet.title+'"><span>馆藏图像</span></a></section>';
}

function groupSection(group,items){
  const books=group.books.map(id=>items.find(item=>item.id===id)).filter(Boolean);
  const heading='<h2><a href="'+dollHref(group)+'">'+group.name+'</a></h2>';
  if(group.albums||group.portrait){
    const editions=books.map(book=>{
      const title=book.record.bookTitles||{},date=title.subtitle?.match(/^\d{4}-\d{2}(?:-\d{2})?$/)?.[0];
      const label=date?(book.id===flightIssue?'原刊目录':'原刊'):
        title.chinese?.replace(/^(?:多莉·丁格尔|莱蒂·莱恩)/,'').replace('小多莉·丁格尔','小多莉')||book.title;
      const cover=book.cover||book.record.media?.[0]?.path;
      return '<a href="#/asset/'+book.id+'" title="'+esc(book.title)+'">'+
        (cover?'<img loading="lazy" decoding="async" src="'+esc(cover)+'" alt="">':'')+
        '<small>'+esc(date||book.record.source?.year||'')+'</small>'+esc(label)+'</a>';
    }).join('');
    const shelves=(group.albums||[]).map(album=>'<h3><a href="'+album.href+'">'+album.title+'</a>　<small><a href="'+albumBook(album)+'">'+album.stamp+'</a></small></h3>'+
      '<div data-doll-album="'+album.key+'"><p role="status">正在翻开图版…</p></div>').join('');
    return '<section class="doll-journey"><div class="doll-heading">'+heading+(group.albums?'<small>点人物换装，点名字看图版</small>':'')+'</div>'+
      (books.length?'<h3>'+(group.albums?'原刊与选本':'原刊')+'</h3><nav class="doll-editions" aria-label="'+group.name+' 版本">'+editions+'</nav>':'')+shelves+'</section>';
  }
  return '<section class="doll-volumes"><div class="doll-heading">'+heading+'<span lang="ja">'+group.alias+'</span></div>'+
    '<div class="doll-books">'+books.map(book=>'<a href="#/asset/'+book.id+'" lang="ja">'+
      (book.cover?'<img src="'+esc(book.cover)+'" loading="lazy" alt="">':'')+
      esc(book.title.replace(/^ジェニー\s+/,''))+'</a>').join('')+'</div></section>';
}

export function dollDirectory(params,items,records,requested){
  const dolls=records.filter(isDoll);
  const ip=dollGroups.find(group=>group.id===params.get('ip'));
  const kind=params.get('kind');
  // Old paper bookmarks used both topic=dolls and kind=paper.
  const paper=ip?.paper||kind==='paper'||requested.href===paperDollsHref;
  const topic=paper?dollTopic(oldPaperKind):requested;
  const kinds=paper?[]:dollKinds.filter(group=>dolls.some(record=>dollKind(record)===group));
  const series=dollGroups.filter(group=>dollTopic(group)===topic&&
    (!group.sheet||dolls.some(record=>record.id===group.sheet.recordId)));
  const current=series.find(group=>group===ip)||kinds.find(group=>group.id===kind);
  const path=[['服饰图鉴','#/assets'],['影像',imageLibraryHref]];
  const crumb=current?breadcrumbHTML(...path,[topic.name,topic.href],current.name):breadcrumbHTML(...path,topic.name);
  const options=groups=>groups.map(group=>'<option value="'+dollHref(group)+'"'+(group===current?' selected':'')+'>'+group.name+'</option>').join('');
  const {filters,content}=paper?{
    filters:'<a href="'+paperBooksHref+'">图书与文献</a>'+
      '<label>IP<select data-doll-filter><option value="'+topic.href+'">全部</option>'+options(series)+'</select></label>',
    content:(!current?paperIndex(series):current.sheet?museumSection(current.sheet):groupSection(current,items))+
      paperPlates(dolls,current?.id)
  }:physicalDirectory(params,dolls,series,items);
  return {
    html:'<link rel="stylesheet" href="/library/stamps/pages.css"><link rel="stylesheet" href="/library/doll-directory.css">'+
      '<section class="ap-image-library doll-directory">'+crumb+'<h1 class="image-heading">'+(current?current.name+' · ':'')+topic.name+'</h1>'+
      '<div class="image-toolbar">'+imageNavigation(topic.href)+'<div class="image-filters">'+filters+'</div></div>'+
      content+'</section>',
    async mount(root,signal){
      if(paper&&!current&&params.get('shelf')==='reading'){
        location.replace(paperBooksHref);
        return;
      }
      for(const picker of root.querySelectorAll('[data-doll-filter]'))
        picker.addEventListener('change',()=>{location.hash=picker.value},{signal});
      const shelves=root.querySelectorAll('[data-doll-album]');
      const figures=root.querySelectorAll('canvas[data-dress]');
      const covers=root.querySelectorAll('.doll-cover:not(:has(.doll-cast svg))');
      if(!shelves.length&&!figures.length&&!covers.length)return;
      try{
        const [{showPortraits,showMuseumPortraits,showCovers},edits]=await Promise.all([
          import('./stickers/portraits.js'),
          fetch('/api/section-edits',{cache:'no-store',signal}).then(r=>r.ok?r.json():[]).catch(()=>[])
        ]);
        if(signal.aborted)return;
        if(covers.length)showCovers(covers,edits,signal);
        if(figures.length)showMuseumPortraits(figures,berlin,edits,signal);
        for(const shelf of shelves)showPortraits(shelf,edits,signal);
      }catch{
        if(!signal.aborted)for(const shelf of shelves)shelf.textContent='图版未能加载，请刷新重试。';
      }
    }
  };
}
