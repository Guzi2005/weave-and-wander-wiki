import {breadcrumbHTML} from './breadcrumb.js';
import {imageLibraryHref,dollTopics,imageNavigation,isDoll} from './image-navigation.js';
import {recordHref} from './geography.js';
import {world,early,lane,dollyBooks,albumBook} from './stickers/books.js';
import {berlin,museumDoll,dressHref} from './stickers/berlin.js';
import {esc} from './region-entry-cards.js';

// An IP can have several books, and a person drawn in two plates is still one character.
export const dollGroups=[
  {id:'dolly',paper:true,name:world.ip,books:dollyBooks.map(book=>book.id),albums:[world,early]},
  {id:'lettie',paper:true,name:lane.ip,books:[lane.bookId],albums:[lane]},
  {id:'jenny',name:'Jenny',books:['WW-BIB-JENNY-03-1997','WW-BIB-JENNY-13-2002'],alias:'ジェニー'}
];
export const dollKinds=[
  {id:'souvenir',name:'旅行纪念品'},
  {id:'costume',name:'地方服饰人偶'},
  {id:'gifts',name:'礼赠与日用'},
  {id:'paper',paper:true,name:'换装纸偶'}
];
export const dollTopic=group=>dollTopics.find(t=>t.id===(group?.paper?'paper-dolls':'dolls'));
export const dollHref=group=>dollTopic(group).href+(group?(group.books?'&ip=':'&kind=')+group.id:'');

// Previously saved paper and Sámi records may predate the directory field.
export function dollKind(record){
  if(!isDoll(record))return;
  const {dollKind:id,type}=record.museumObject;
  return dollKinds.find(kind=>kind.id===id||kind.name===type)||
    dollKinds.find(kind=>kind.id===(type==='萨米服饰人偶'?'souvenir':'costume'));
}

function photoSection(group,dolls,selected){
  let playable=false;
  const cards=dolls.filter(record=>dollKind(record)===group&&(!selected||selected.recordId===record.id)).map(record=>{
    const photo=record.media?.find(m=>m.role==='source'&&m.path);
    if(!photo)return '';
    const sheet=museumDoll(record.id);
    if(sheet){
      playable=true;
      return '<figure class="doll-play"><a href="'+dressHref(sheet)+'" aria-label="'+sheet.title+' · 换装" title="换装">'+
        '<img src="'+esc(photo.path)+'" alt="'+sheet.title+'"><canvas hidden data-dress="'+sheet.plate+'"></canvas></a>'+
        '<a href="'+recordHref(record.id)+'" title="查看馆藏图像">'+sheet.title+'</a></figure>';
    }
    return '<a href="'+recordHref(record.id)+'"><img loading="lazy" decoding="async" src="'+
      esc(photo.path)+'" alt=""><span>'+esc(record.title)+'</span></a>';
  }).filter(Boolean);
  if(!cards.length)return '';
  return '<section class="doll-sources"><div class="doll-heading"><h2><a href="'+dollHref(group)+'">'+
    group.name+'</a></h2><small>'+(playable?'点纸偶换装，点名字看馆藏图像':cards.length+' 条')+'</small></div><div class="doll-photos">'+cards.join('')+'</div></section>';
}

function groupSection(group,items){
  const books=group.books.map(id=>items.find(item=>item.id===id)).filter(Boolean);
  const heading='<h2><a href="'+dollHref(group)+'">'+group.name+'</a></h2>';
  if(group.albums){
    const editions=books.map(book=>'<a href="#/asset/'+book.id+'" title="'+esc(book.title)+'">'+esc(book.record.source?.year||book.title)+'</a>').join('');
    const shelves=group.albums.map(album=>'<h3><a href="'+album.href+'">'+album.title+'</a>　<small><a href="'+albumBook(album)+'">'+album.stamp+'</a></small></h3>'+
      '<div data-doll-album="'+album.key+'"><p role="status">正在翻开图版…</p></div>').join('');
    return '<section class="doll-journey"><div class="doll-heading">'+heading+'<small>点图进入换装，点名字看图版</small></div>'+
      shelves+(books.length>1?'<nav class="doll-editions" aria-label="'+group.name+' 选本">贴纸书选本'+editions+'</nav>':'')+'</section>';
  }
  return '<section class="doll-volumes"><div class="doll-heading">'+heading+'<span lang="ja">'+group.alias+'</span></div>'+
    '<div class="doll-books">'+books.map(book=>'<a href="#/asset/'+book.id+'" lang="ja">'+
      (book.cover?'<img src="'+esc(book.cover)+'" loading="lazy" alt="">':'')+
      esc(book.title.replace(/^ジェニー\s+/,''))+'</a>').join('')+'</div></section>';
}

export function dollDirectory(params,items,records,requested){
  const dolls=records.filter(isDoll);
  const sheets=berlin.entries.filter(sheet=>dolls.some(d=>d.id===sheet.recordId));
  const sheet=sheets.find(s=>s.plate===params.get('ip'));
  const selected=sheet?dollKinds.find(k=>k.id==='paper'):dollGroups.find(group=>group.id===params.get('ip'))||dollKinds.find(kind=>kind.id===params.get('kind'));
  // Bookmarks made before the split used topic=dolls for both paper series and objects.
  const topic=selected?.paper?dollTopic(selected):requested;
  const belongs=group=>dollTopic(group)===topic;
  const kinds=dollKinds.filter(kind=>belongs(kind)&&dolls.some(record=>dollKind(record)===kind));
  const series=dollGroups.filter(belongs);
  const available=[...kinds,...series];
  const current=available.includes(selected)?selected:null;
  const path=[['服饰图鉴','#/assets'],['影像',imageLibraryHref]];
  const crumb=current?breadcrumbHTML(...path,[topic.name,topic.href],sheet?.title||current.name):breadcrumbHTML(...path,topic.name);
  const options=groups=>groups.map(group=>'<option value="'+dollHref(group)+'"'+(group===current&&!sheet?' selected':'')+'>'+group.name+'</option>').join('');
  const sections=current?[current]:available;
  return {
    html:'<link rel="stylesheet" href="/library/stamps/pages.css"><link rel="stylesheet" href="/library/doll-directory.css">'+
      '<section class="ap-image-library doll-directory">'+crumb+'<h1 class="image-heading">'+(current?(sheet?.title||current.name)+' · ':'')+topic.name+'</h1>'+
      '<div class="image-toolbar">'+imageNavigation(topic.href)+'<div class="image-filters"><label>分类'+
      '<select data-doll-filter><option value="'+topic.href+'">全部</option>'+options(kinds)+
      '<optgroup label="IP">'+options(series)+
      (topic.id==='paper-dolls'?sheets.map(s=>'<option value="'+topic.href+'&ip='+s.plate+'"'+(s===sheet?' selected':'')+'>'+s.title+'</option>').join(''):'')+'</optgroup></select></label></div></div>'+
      sections.map(group=>group.books?groupSection(group,items):photoSection(group,dolls,sheet)).join('')+'</section>',
    async mount(root,signal){
      const picker=root.querySelector('[data-doll-filter]');
      picker.addEventListener('change',()=>{location.hash=picker.value},{signal});
      const shelves=root.querySelectorAll('[data-doll-album]');
      const figures=root.querySelectorAll('canvas[data-dress]');
      if(!shelves.length&&!figures.length)return;
      try{
        const [{showPortraits,showMuseumPortraits},edits]=await Promise.all([
          import('./stickers/portraits.js'),
          fetch('/api/section-edits',{cache:'no-store',signal}).then(r=>r.ok?r.json():[]).catch(()=>[])
        ]);
        if(signal.aborted)return;
        if(figures.length)showMuseumPortraits(figures,berlin,edits,signal);
        for(const shelf of shelves)showPortraits(shelf,edits,signal);
      }catch{
        if(!signal.aborted)for(const shelf of shelves)shelf.textContent='图版未能加载，请刷新重试。';
      }
    }
  };
}
