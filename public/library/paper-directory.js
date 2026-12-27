import {paperDollsHref,paperIpHref} from './image-navigation.js';
import {recordHref} from './geography.js';
import {esc} from './region-entry-cards.js';
import {paperDollBooks,paperDollStudies,isPaperAlbum} from './paper-doll-books.js';
import {stickerBooks} from './stickers/books.js';

export const looseSheets={name:'零散纸偶',paper:true,href:paperDollsHref+'&shelf=sheets'};
export const dollReading={name:'图书与研究',paper:true,href:paperDollsHref+'&shelf=reading'};
export const paperShelves=[looseSheets,dollReading];
const guides=[
  ['北得克萨斯大学','Patricia Fertel 纸偶收藏','数字图像选集','https://digital.library.unt.edu/explore/collections/PFPD/'],
  ['亨利·福特博物馆','纸偶收藏','馆藏目录 · 第 4 页收《欧洲乡村服饰》','https://findingaids.thehenryford.org/xtf/data/pdf/RC-19_ResearchCenter_PaperDollCollection.pdf#page=4'],
  ['史密森尼美国国家历史博物馆','Carolyn 与 Donald Grepke 纸偶收藏','档案目录 · NMAH.AC.0752','https://sirismm.si.edu/EADpdfs/NMAH.AC.0752.pdf'],
  ['纽约历史学会','约 1850 至 1953 年的纸偶收藏','档案目录 · PR 161','https://findingaids.library.nyu.edu/nyhs/pr161_paper_dolls/'],
  ['芝加哥大学图书馆','十九世纪中叶手制纸偶','馆藏目录','https://www.lib.uchicago.edu/e/scrc/findingaids/view.php?eadid=ICU.SPCL.PAPERDOLLS']
];

const photo=r=>r.media?.find(m=>m.role==='source')?.path;
const section=(title,html,count)=>'<section class="doll-sources"><div class="doll-heading"><h2>'+title+
  '</h2><small>'+count+' 条</small></div>'+html+'</section>';
const card=(href,cover,title,meta)=>'<a href="'+esc(href)+'">'+(cover?
  '<img loading="lazy" decoding="async" src="'+esc(cover)+'" alt="">':
  '<span class="paper-title-page">'+esc(title)+'</span>')+
  (cover?'<span>'+esc(title)+'</span>':'')+(meta?'<small>'+esc(meta)+'</small>':'')+'</a>';
const grid=(cards,wide=false)=>'<div class="doll-photos'+(wide?' paper-landscape':'')+'">'+cards.join('')+'</div>';

export function paperNavigation(current){
  return '<nav class="paper-shelves" aria-label="纸偶资料">'+paperShelves.map(s=>
    '<a href="'+esc(s.href)+'"'+(current===s?' aria-current="page"':'')+'>'+s.name+'</a>').join('')+'</nav>';
}

export function sheetDirectory(params,records){
  const groups=new Map();
  for(const r of records){
    if(r.collection_id!=='paper-sheets')continue;
    const key=r.museumObject.department;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(r);
  }
  const selected=groups.has(params.get('set'))?params.get('set'):'';
  const href=name=>looseSheets.href+'&set='+encodeURIComponent(name);
  const filter='<label>分组<select data-doll-filter><option value="'+esc(looseSheets.href)+'">全部</option>'+
    [...groups].map(([name,rows])=>'<option value="'+esc(href(name))+'"'+(name===selected?' selected':'')+'>'+
    esc(name)+'（'+rows.length+'）</option>').join('')+'</select></label>';
  const content=[...groups].filter(([name])=>!selected||selected===name).map(([name,rows])=>{
    const book=rows[0].source?.record_id;
    const link=book?recordHref(book):name==='莱蒂·莱恩的环球派对'?paperIpHref('lettie'):href(name);
    const title='<a href="'+esc(link)+'">'+esc(name)+'</a>';
    const cards=rows.map(r=>card(recordHref(r.id),photo(r),r.title,
      [r.source?.figure,r.media.length>1?r.media.length+' 种图像':''].filter(Boolean).join(' · ')));
    return section(title,grid(cards,rows.every(r=>r.media[0]?.width>r.media[0]?.height)),rows.length);
  }).join('');
  return {filters:filter,content};
}

export function readingDirectory(items){
  const index=new Map(items.filter(item=>item.record).map(item=>[item.id,item]));
  const row=(title,ids)=>{
    const books=ids.map(id=>index.get(id)).filter(Boolean);
    const cards=books.map(({id,record:r,cover})=>{
      const label=r.paper?r.paper.resources[0][0]:r.source.author;
      const date=r.bookTitles?.subtitle?.match(/^\d{4}-\d{2}(?:-\d{2})?$/)?.[0];
      const title=(r.bookTitles?.chinese||r.title)+(date?' · '+date:'');
      return card(recordHref(id),cover||photo(r)||r.paper?.firstPage,title,[date?null:r.source.year,label].filter(Boolean).join(' · '));
    });
    return cards.length?section(title,grid(cards),cards.length):'';
  };
  const volumes=album=>paperDollBooks.filter(b=>isPaperAlbum(b.id)===album).map(b=>b.id);
  const archives='<ul class="paper-guides">'+guides.map(([site,title,kind,url])=>
    '<li><a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(title)+' ↗</a><small>'+
      esc(site)+' · '+esc(kind)+'</small></li>').join('')+'</ul>';
  return row('专著与收藏指南',volumes(false))+row('论文',paperDollStudies.map(s=>'WW-BIB-'+s.key))+
    section('馆藏与数字合集',archives,guides.length)+row('换装图册',volumes(true))+
    row('多莉与莱蒂的原刊和选本',stickerBooks.map(b=>b.id));
}
