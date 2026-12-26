import {breadcrumbHTML} from './breadcrumb.js';
import {imageLibraryHref,dollsHref,imageNavigation,isDoll} from './image-navigation.js';
import {recordHref} from './geography.js';
import {world,early,lane,dollyBooks,albumBook} from './stickers/books.js';
import {esc} from './region-entry-cards.js';

// An IP can have several books, and a person drawn in two plates is still one character.
export const dollGroups=[
  {id:'dolly',name:world.ip,books:dollyBooks.map(book=>book.id),albums:[world,early]},
  {id:'lettie',name:lane.ip,books:[lane.bookId],albums:[lane]},
  {id:'jenny',name:'Jenny',books:['WW-BIB-JENNY-03-1997','WW-BIB-JENNY-13-2002'],alias:'ジェニー'}
];
export const dollKinds=[
  {id:'souvenir',name:'旅行纪念品'},
  {id:'costume',name:'地方服饰人偶'},
  {id:'gifts',name:'礼赠与日用'},
  {id:'paper',name:'换装纸偶'}
];
export const dollHref=group=>group?dollsHref+(group.books?'&ip=':'&kind=')+group.id:dollsHref;

// Previously saved paper and Sámi records may predate the directory field.
export function dollKind(record){
  if(!isDoll(record))return;
  const {dollKind:id,type}=record.museumObject;
  return dollKinds.find(kind=>kind.id===id||kind.name===type)||
    dollKinds.find(kind=>kind.id===(type==='萨米服饰人偶'?'souvenir':'costume'));
}

function photoSection(group,dolls){
  const cards=dolls.filter(record=>dollKind(record)===group).map(record=>{
    const photo=record.media?.find(m=>m.role==='source'&&m.path);
    if(!photo)return '';
    return '<a href="'+recordHref(record.id)+'"><img loading="lazy" decoding="async" src="'+
      esc(photo.path)+'" alt=""><span>'+esc(record.title)+'</span></a>';
  }).filter(Boolean);
  if(!cards.length)return '';
  return '<section class="doll-sources"><div class="doll-heading"><h2><a href="'+dollHref(group)+'">'+
    group.name+'</a></h2><small>'+cards.length+' 条</small></div><div class="doll-photos">'+cards.join('')+'</div></section>';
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

export function dollDirectory(params,items,records){
  const dolls=records.filter(isDoll);
  const kinds=dollKinds.filter(kind=>dolls.some(record=>dollKind(record)===kind));
  const current=dollGroups.find(group=>group.id===params.get('ip'))||kinds.find(kind=>kind.id===params.get('kind'));
  const path=[['服饰图鉴','#/assets'],['影像',imageLibraryHref]];
  const crumb=current?breadcrumbHTML(...path,['人偶',dollsHref],current.name):breadcrumbHTML(...path,'人偶');
  const options=groups=>groups.map(group=>'<option value="'+dollHref(group)+'"'+(group===current?' selected':'')+'>'+group.name+'</option>').join('');
  const sections=current?[current]:[...kinds,...dollGroups];
  return {
    html:'<link rel="stylesheet" href="/library/stamps/pages.css"><link rel="stylesheet" href="/library/doll-directory.css">'+
      '<section class="ap-image-library doll-directory">'+crumb+'<h1 class="image-heading">'+(current?current.name+' · ':'')+'人偶</h1>'+
      '<div class="image-toolbar">'+imageNavigation(dollsHref)+'<div class="image-filters"><label>分类'+
      '<select data-doll-filter><option value="'+dollsHref+'">全部</option>'+options(kinds)+
      '<optgroup label="IP">'+options(dollGroups)+'</optgroup></select></label></div></div>'+
      sections.map(group=>group.books?groupSection(group,items):photoSection(group,dolls)).join('')+'</section>',
    async mount(root,signal){
      const picker=root.querySelector('[data-doll-filter]');
      picker.addEventListener('change',()=>{location.hash=picker.value},{signal});
      const shelves=root.querySelectorAll('[data-doll-album]');
      if(!shelves.length)return;
      try{
        const [{showPortraits},edits]=await Promise.all([
          import('./stickers/portraits.js'),
          fetch('/api/section-edits',{cache:'no-store',signal}).then(r=>r.ok?r.json():[]).catch(()=>[])
        ]);
        if(!signal.aborted)for(const shelf of shelves)showPortraits(shelf,edits,signal);
      }catch{
        if(!signal.aborted)for(const shelf of shelves)shelf.textContent='图版未能加载，请刷新重试。';
      }
    }
  };
}
