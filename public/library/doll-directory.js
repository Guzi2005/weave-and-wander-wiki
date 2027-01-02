import {series as journalTitle} from './knk.js';
import {paperBooksHref,paperPlates} from './paper-directory.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {paperGroupId,imageLibraryHref,dollTopics,imageNavigation,isDoll,paperDollsHref,paperIpHref} from './image-navigation.js';
import {recordHref} from './geography.js';
import {flightIssue,albumBook} from './stickers/books.js';
import {berlin,dressHref} from './stickers/berlin.js';
import {esc} from './region-entry-cards.js';
import {dollStyle,dollLabel} from './doll-tags.js';
import {filterDolls,filterHref} from './doll-filters.js';
import {watchDollThumbnails,dollPhoto} from './doll-thumbnail.js';
import {languageText} from './web-reference.js';

import {dollGroups,recordIps} from './ip-tags.js';
export {dollGroups};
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
  if(id==='paper'||type==='换装纸偶')return dollGroups.find(g=>g.sheets?.some(s=>s.recordId===record.id))||oldPaperKind;
  return dollKinds.find(kind=>kind.id===id||kind.name===type)||
    dollKinds.find(kind=>kind.id===(type==='萨米服饰人偶'?'souvenir':'costume'));
}

function photoSection(name,href,dolls,series){
  const styles=new Map();
  for(const record of dolls){
    const style=dollStyle(record)||record.title;
    if(!styles.has(style))styles.set(style,[]);
    styles.get(style).push(record);
  }
  function card(record,style,grouped){
    const photo=dollPhoto(record);
    if(!photo)return '';
    const {catalog}=record.museumObject;
    if(catalog?.id==='neprajz'){
      const number=record.museumObject.accession;
      return '<a class="doll-edition" href="'+recordHref(record.id)+'"><img loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+
        esc(photo.thumb||photo.path)+'" alt="'+esc(record.title)+'"><span>'+esc(record.title)+'</span><small class="ap-accession">'+esc(number)+'</small></a>';
    }
    if(catalog?.sourceLabel){
      const subject=dollLabel('culture',record.culture.text);
      const details=[dollLabel('variant',record.museumObject.variant),catalog.id!=='asahi'&&record.date_text].filter(Boolean).join(' · ');
      const label=record.title;
      const caption=[...new Set([subject,details])].filter(value=>value&&value!==label).map(esc).join(' · ');
      return '<a class="doll-edition" href="'+recordHref(record.id)+'" title="'+esc(record.title)+'">'+
        '<img loading="lazy" decoding="async" src="'+esc(photo.path)+'" alt="'+esc(record.title)+'">'+
        '<span lang="'+esc(record.source.language||'ja')+'">'+esc(label)+'</span>'+(caption?'<small>'+caption+'</small>':'')+'</a>';
    }
    if(catalog?.id==='polskie-stroje'){
      return '<a class="doll-edition" href="'+recordHref(record.id)+'"><img loading="lazy" decoding="async" src="'+
        esc(photo.path)+'" alt=""><span>'+esc(record.title)+'</span><small>'+esc(record.museumObject.model)+'</small></a>';
    }
    if(catalog?.year){
      const subject=catalog.id==='knk'?record.title:dollLabel('culture',record.culture.text);
      const label=[...new Set([grouped&&style!==subject&&style,subject,dollLabel('variant',record.museumObject.variant)])].filter(Boolean).join(' · ');
      const meta=catalog.id==='knk'?record.museumObject.model+' · '+catalog.year:catalog.year;
      const title=record.title+' · '+meta;
      return '<a class="doll-edition" href="'+recordHref(record.id)+'" title="'+esc(title)+'">'+
        '<img loading="lazy" decoding="async" src="'+esc(photo.path)+'" alt="'+esc(record.title)+'"><span>'+esc(label)+'</span>'+
        '<small>'+esc(meta)+'</small></a>';
    }
    const label=grouped&&record.title===style?dollLabel('variant',record.museumObject.variant)||record.title:record.title;
    const culture=catalog&&dollLabel('culture',record.culture?.text);
    const showStyle=grouped&&!label.includes(style);
    const caption=[showStyle&&label,culture].filter(Boolean).join(' · ');
    return '<a href="'+recordHref(record.id)+'"><img loading="lazy" decoding="async" src="'+
      esc(photo.path)+'" alt=""><span>'+esc(showStyle?style:label)+'</span>'+(caption?'<small>'+esc(caption)+'</small>':'')+'</a>';
  }
  const cards=[...styles].flatMap(([style,rows])=>rows.map(r=>card(r,style,rows.length>1))).filter(Boolean);
  if(!cards.length)return '';
  return '<section class="doll-sources"><div class="doll-heading"><h2><a href="'+esc(href)+'">'+
    esc(name)+'</a></h2>'+(series?'<span>'+esc(series)+'</span>':'')+'<small>'+(dolls[0].collection_id==='neprajz-dolls'?'':styles.size+' 款 · ')+dolls.length+' 条</small></div><div class="doll-photos">'+cards.join('')+'</div></section>';
}

function physicalDirectory(params,dolls,series,items){
  const {filters,visible,volumes,empty}=filterDolls(params,dolls.filter(d=>!dollKind(d).paper),series,dollKind);
  const collections=new Map(),others=[];
  for(const record of visible){
    const catalog=record.museumObject.catalog;
    if(!catalog){others.push(record);continue}
    const key=catalog.id==='neprajz'?catalog.id:catalog.ip?'ip/'+catalog.ip:catalog.family?'family/'+catalog.family:catalog.id+'/'+catalog.series;
    if(!collections.has(key))collections.set(key,[]);
    collections.get(key).push(record);
  }
  const catalogs=[...collections.values()].map(rows=>{
    const {source,museumObject:{catalog:c}}=rows[0];
    if(c.id==='neprajz'){
      rows.sort((a,b)=>a.museumObject.accession.localeCompare(b.museumObject.accession,'en',{numeric:true}));
      return photoSection(source.site,filterHref({catalog:c.id}),rows,'纪念人偶');
    }
    if(c.id==='polskie-stroje'){
      rows.sort((a,b)=>a.id.localeCompare(b.id));
      return photoSection(dollLabel('line',c.series),filterHref({catalog:c.id}),rows,'De Agostini');
    }
    if(c.id==='knk'){
      const order=r=>Number(r.id.split('-').at(-1).replace('S','10'));
      rows.sort((a,b)=>order(a)-order(b));
      return photoSection(journalTitle,'#/research/books?magazine=KNK',rows,c.publisher);
    }
    if(c.ip)return photoSection(dollLabel('ip',c.ipName),filterHref({ip:c.ip}),rows);
    if(c.family)return photoSection(c.family,filterHref({line:c.family}),rows);
    if(c.id==='usaburo')return photoSection(dollLabel('line',c.series),filterHref({catalog:c.id}),rows,c.country+' · '+source.site);
    return photoSection(c.publisher||source.site,filterHref({catalog:c.id}),rows,c.country+' · '+dollLabel('line',c.series));
  });
  const photos=dollKinds.map(kind=>photoSection(kind.name,dollHref(kind),others.filter(d=>dollKind(d)===kind)));
  const content=[...catalogs,...photos,...volumes.map(g=>groupSection(g,items))].join('');
  const swedishCatalog=params.get('region')==='瑞典'&&!params.has('culture')
    ?'<p class="rm-note"><a href="#/research/institutions/entries/sormlands-museum">南曼兰省手工艺协会 · 服饰人偶馆藏目录</a></p>':'';
  return {filters,content:(content||empty)+swedishCatalog};
}

// The new periodical entries use the figure on the scan. The existing interactive
// albums and museum dolls continue to use their original painted canvases.
function platePortrait({file,height,box}){
  return '<svg viewBox="'+box+'" focusable="false"><image width="510" height="'+height+
    '" href="/assets/research/paper-dolls/'+file+'.webp"/></svg>';
}
// Directory translations stay separate from the original IP tags and book search keys.
const paperNames={
  dolly:'多莉·丁格尔',lettie:'莱蒂·莱恩',popon:'换装娃娃波蓬',
  'inge-maria':'英格·玛丽亚',elfchen:'小精灵','hans-lutz':'汉斯·卢茨',hildegard:'希尔德加德'
};
const paperLanguages={popon:'ja',kisekae:'ja','norske-bunader':'no',bunad:'no',mariette:'no'};
function groupLabel(group){
  if(!group.paper)return group.name;
  if(group.sheets)return group.sheets.map(s=>paperNames[s.plate]||s.title).join('与');
  return paperNames[group.id]||group.alias||group.albums?.[0]?.title||group.name;
}
function originalLabel(group){
  if(group.sheets)return group.sheets.map(s=>languageText(s.title,'de')).join(' 与 ');
  return languageText(group.name,paperLanguages[group.id]||'en');
}
function singleTitle(group){
  if(group.albums?.length!==1)return;
  const [album]=group.albums;
  if(album.collectionHref||album.title===groupLabel(group))return album;
}
function paperHeading(group){
  const album=singleTitle(group);
  const label=esc(groupLabel(group));
  const title=album?'<a href="'+album.href+'">'+label+'</a>':label;
  return '<div class="doll-heading"><h1 class="doll-ip-title" data-paper-href="'+dollHref(group)+'">'+title+'</h1>'+
    '<span class="doll-original">'+originalLabel(group)+'</span></div>';
}
function paperIndex(groups){
  return '<div class="doll-covers">'+groups.map(group=>
    '<h2 class="doll-cover" data-ip="'+group.id+'"><a href="'+dollHref(group)+'">'+
    '<span class="doll-cast" aria-hidden="true">'+(group.portrait?platePortrait(group.portrait):'')+'</span>'+esc(groupLabel(group))+
    '<small>'+originalLabel(group)+'</small></a></h2>'
  ).join('')+'</div>';
}

function museumSection(sheet,paired){
  const title=esc(paperNames[sheet.plate]||sheet.title);
  return (paired?'<h2>'+title+'</h2>':'')+'<section class="doll-single"><figure class="doll-play"><a href="'+dressHref(sheet)+'" title="为 '+title+' 换装">'+
    '<img src="'+sheet.src+'" alt=""><canvas hidden data-dress="'+sheet.plate+'"></canvas><span>换装</span></a></figure>'+
    '<a href="'+recordHref(sheet.recordId)+'"><img src="'+sheet.src+'" alt="'+sheet.title+'"><span>馆藏图像</span></a></section>';
}

const issueDate=book=>book.record.bookTitles?.subtitle?.match(/^\d{4}-\d{2}(?:-\d{2})?$/)?.[0];
const editionDate=book=>issueDate(book)||String(book.record.source?.year||'');

function editionCard(book,full=false){
  const title=book.record.bookTitles||{},date=issueDate(book);
  const label=full?(title.chinese||book.title):date?(book.id===flightIssue?'原刊目录':'原刊'):
    title.chinese?.replace(/^(?:多莉·丁格尔|莱蒂·莱恩)/,'').replace('小多莉·丁格尔','小多莉')||book.title;
  const cover=book.cover||book.record.media?.[0]?.path;
  const caption=full?esc(label).replace(/^(小?多莉·丁格尔|莱蒂·莱恩)(.+)$/u,'<span>$1</span><span>$2</span>'):esc(label);
  const stamp='<small>'+esc(editionDate(book))+'</small>';
  return '<a href="#/asset/'+encodeURIComponent(book.id)+'" title="'+esc(book.title)+'"'+(full?' aria-label="'+esc(book.title)+'"':'')+'>'+
    (cover?'<img loading="lazy" decoding="async" src="'+esc(cover)+'" alt="">':full?'<span class="ip-no-cover">'+esc(book.title)+'</span>':'')+
    (full?'<span class="ip-book-title">'+caption+'</span>'+stamp:stamp+caption)+'</a>';
}

export function ipPublications(current,items){
  const ids=new Set(recordIps(current.record).map(tag=>tag.id));
  if(!ids.size)return '';
  const books=items.filter(book=>book.kind==='books'&&book.id!==current.id&&
    recordIps(book.record).some(tag=>ids.has(tag.id)));
  if(!books.length)return '';
  books.sort((a,b)=>editionDate(a).localeCompare(editionDate(b)));
  return '<link rel="stylesheet" href="/library/doll-directory.css"><section class="ap-detail-section ip-publications"><h2>同角色出版物</h2>'+
    '<nav class="ip-editions" aria-label="同角色出版物">'+books.map(book=>editionCard(book,true)).join('')+'</nav></section>';
}

function groupSection(group,items){
  const books=group.books.map(id=>items.find(item=>item.id===id)).filter(Boolean);
  const heading=group.paper?paperHeading(group):'<div class="doll-heading"><h2><a href="'+dollHref(group)+'">'+esc(group.name)+'</a></h2><span lang="ja">'+esc(group.alias)+'</span></div>';
  if(group.albums||group.portrait){
    const editions=books.map(book=>editionCard(book)).join('');
    const shelves=(group.albums||[]).map(album=>{
      const stamp=album.collectionHref?(album.year||''):'<a href="'+albumBook(album)+'">'+esc(album.stamp)+'</a>';
      const subtitle=singleTitle(group)===album?(stamp?'<small class="doll-year">'+stamp+'</small>':''):
        '<h3><a href="'+album.href+'">'+esc(album.title)+'</a>　<small>'+stamp+'</small></h3>';
      return subtitle+'<div data-doll-album="'+album.key+'"><p role="status">正在翻开图版…</p></div>';
    }).join('');
    return '<section class="doll-journey">'+heading+
      (books.length?'<h3>'+(group.albums?'原刊与选本':'原刊')+'</h3><nav class="doll-editions" aria-label="'+group.name+' 版本">'+editions+'</nav>':'')+shelves+'</section>';
  }
  return '<section class="doll-volumes">'+heading+
    '<div class="doll-books">'+books.map(book=>'<a href="#/asset/'+book.id+'" lang="ja">'+
      (book.cover?'<img src="'+esc(book.cover)+'" loading="lazy" alt="">':'')+
      esc(book.title.replace(/^ジェニー\s+/,''))+'</a>').join('')+'</div></section>';
}

export function dollDirectory(params,items,records,requested,canEditPictures){
  const dolls=records.filter(isDoll);
  const ip=dollGroups.find(group=>group.id===paperGroupId(params.get('ip')));
  const kind=params.get('kind');
  // Old paper bookmarks used both topic=dolls and kind=paper.
  const paper=ip?.paper||kind==='paper'||requested.href===paperDollsHref;
  const topic=paper?dollTopic(oldPaperKind):requested;
  const kinds=paper?[]:dollKinds.filter(group=>dolls.some(record=>dollKind(record)===group));
  const series=dollGroups.filter(group=>dollTopic(group)===topic&&
    (!group.sheets||group.sheets.some(s=>dolls.some(r=>r.id===s.recordId))));
  const current=series.find(group=>group===ip)||kinds.find(group=>group.id===kind);
  const path=[['服饰图鉴','#/assets'],['影像',imageLibraryHref]];
  if(!paper&&params.get('catalog')==='mudragel'){
    const href='#/research/books?magazine=KNK&view=dolls';
    return {html:'<a href="'+href+'">随刊人偶画廊</a>',mount(){location.replace(href)}};
  }
  const crumb=current?breadcrumbHTML(...path,[topic.name,topic.href],groupLabel(current)):breadcrumbHTML(...path,topic.name);
  const options=groups=>groups.map(group=>'<option value="'+dollHref(group)+'"'+(group===current?' selected':'')+'>'+esc(groupLabel(group))+'</option>').join('');
  const {filters,content}=paper?{
    filters:'<a href="'+paperBooksHref+'">图书与文献</a>'+
      '<label>IP<select data-doll-filter><option value="'+topic.href+'">全部</option>'+options(series)+'</select></label>',
    content:(!current?paperIndex(series):current.sheets?paperHeading(current)+current.sheets.filter(s=>dolls.some(r=>r.id===s.recordId)).map(s=>museumSection(s,current.sheets.length>1)).join(''):groupSection(current,items))+
      paperPlates(dolls,current?.id)
  }:physicalDirectory(params,dolls,series,items);
  return {
    html:'<link rel="stylesheet" href="/library/stamps/pages.css"><link rel="stylesheet" href="/library/doll-directory.css">'+
      '<section class="ap-image-library doll-directory">'+crumb+(current?.paper?'':'<h1 class="image-heading">'+esc(current?current.name:topic.name)+'</h1>')+
      '<div class="image-toolbar">'+imageNavigation(topic.href)+'<div class="image-filters">'+filters+'</div></div>'+
      content+'</section>',
    async mount(root,signal){
      if(paper&&!current&&params.get('shelf')==='reading'){
        location.replace(paperBooksHref);
        return;
      }
      for(const picker of root.querySelectorAll('[data-doll-filter]'))
        picker.addEventListener('change',()=>{location.hash=picker.value},{signal});
      if(!paper)return watchDollThumbnails(root,dolls,signal,canEditPictures);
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
