import {tableXIX,mountXIX,ltThumb} from './lt-xix.js';
import {proofPage,mountProof,albums,accepted,plateReferences,proofId} from './lt-op-proof.js';
import {kashubianNodes} from './kashubian.js';
import {kashubianPage,mountKashubian} from './kashubian-pages.js';
import {workReference} from './cited-works.js';
import {clothHeading,mountGradeKey,clothStudies,jiangnanId,yuyaoPage,clothFilters,mountClothFilters,addJiangnan,ballPage,chongmingPage,wovenId} from './jiangnan.js';
import {motifSubject,subjectLinks,mountSubjects} from './motif-subjects.js';
import {plaids,plaidsAlbum} from '../experience/plaid/hickman.js';
import {plaidGallery,plaidPlate} from './hickman-plates.js';
import {bookLinkTitle} from './book-link-title.js';
import {belarusRoot,symbolAlbum,symbolGroups,symbols,sheetReference,symbolPage,symbolProvenance,treeProofId,treeProof} from './by-symbols.js';
import {bookId as folkBookId,scanPath} from './by1953-sources.js';
import {patternHeading} from './pattern-heading.js';
import {folkAlbum,folkPlates,weavingPage} from './by-weaving.js';
import {tartanAlbum,tartanPlate,mountTartan} from './tartan-album.js';
import {addTartanTree,nestedSetts,groupInfo,regionTags} from './tartan-groups.js';
import {tartanId as tartan} from './tartan-sources.js';
import {belarusAlbum,belarusPlates,plateSources} from './belarus-plates.js';
import {patternDirectories,patternDirectory,groupPatterns,directoryCover} from './pattern-directories.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {blackSilkDirectory,mountBlackSilkDirectory} from './black-silk.js';

export const treeKey='pattern-catalog:folders';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
import {scottishTags} from './scottish-places.js';
const href=id=>id?'#/asset/'+encodeURIComponent(id):'#/assets?type=motifs';
const custom=id=>typeof id==='string'&&/^motif-dir-[a-f0-9-]{36}$/.test(id);
const plus='/library/icons/tabler/plus.svg';

export function readFolders(row){
  if(!row)return [];
  const [[,key,data]]=JSON.parse(row.changes),rows=JSON.parse(data);
  if(key!=='folders'||!Array.isArray(rows))throw Error('分类版本无效');
  const ids=new Set();
  for(const r of rows){
    if(!custom(r.id)||ids.has(r.id)||typeof r.title!=='string'||!r.title.trim()||r.title.length>60||
       typeof r.parent!=='string'||!Array.isArray(r.members)||!r.members.every(id=>typeof id==='string'))throw Error('分类数据无效');
    ids.add(r.id);
  }
  return rows;
}

// Original catalogue entries stay intact. Only the placement of entries
// and the added folders are stored in the versioned administrative record.
export function patternTree(items,folders=[]){
  const nodes=new Map();
  function add(item,parent='',folder=false){
    if(nodes.get(item.id)?.settGroup||nodes.get(item.id)?.plaid||item.id===plaidsAlbum||nodes.get(item.id)?.cloth||nodes.get(item.id)?.tartan||item.id===tartan&&nodes.has(tartan))return;
    nodes.set(item.id,{...item,parent,folder,kind:'motifs',children:[]});
  }
  // A generic record with the same slug must not shadow a recipe.
  add({id:wovenId,title:'格纹与色织',cover:'/assets/patterns/hickman/07.webp'},'',true);
  addTartanTree(add,wovenId);
  addJiangnan(add);
  for(const p of plaids)add({id:p.id,title:p.key+' '+p.name,cover:p.cover,plaid:p},wovenId);
  for(const row of kashubianNodes)add(row,row.parent||'',row.kindPL!=='variant');
  for(const album of albums)add(album,'',true);
  for(const item of accepted)add(item,item.parent);
  add(belarusRoot,'',true);
  add(belarusAlbum,belarusRoot.id,true);
  add(folkAlbum,belarusRoot.id,true);
  add(symbolAlbum,belarusRoot.id,true);
  symbols.forEach(p=>add(p,symbolAlbum.id));
  folkPlates.forEach(plate=>add(plate,folkAlbum.id));
  belarusPlates.forEach(p=>add(p,belarusAlbum.id));
  const jp=items.filter(i=>i.record?.blackSilk);
  if(jp.length){
    add({id:'jp-kamon',title:'日本家纹',cover:'/assets/patterns/sakura/14.png'},'',true);
    jp.forEach(i=>add(i,'jp-kamon'));
  }
  for(const dir of patternDirectories){
    const cover=directoryCover(dir,items,i=>i.record,i=>i.cover);
    if(!cover)continue;
    add({...dir,cover},'',true);
    const {groups,loose}=groupPatterns(dir,items,i=>i.record);
    for(const {group,cover,members} of groups){
      add({id:group.id,title:group.title,section:group.section,cover:cover.cover,bookId:dir.bookId,bookTitle:dir.bookTitle},dir.id,true);
      members.forEach(i=>add(i,group.id));
    }
    loose.forEach(i=>add(i,dir.id));
  }
  for(const i of items)if(!patternDirectory(i.record)&&!i.record?.blackSilk&&i.record?.source?.site_id!=='black-silk')add(i);
  for(const f of folders)add({id:f.id,title:f.title,editable:true},f.parent,true);
  for(const f of folders)for(const id of f.members){
    const n=nodes.get(id);
    if(n&&!n.editable)n.parent=f.id;
  }
  const roots=[];
  for(const n of nodes.values()){
    if(n.parent&&!nodes.get(n.parent)?.folder)n.parent='';
    const seen=new Set([n.id]);
    for(let p=nodes.get(n.parent);p;p=nodes.get(p.parent)){
      if(seen.has(p.id))throw Error('分类不能包含自身');
      seen.add(p.id);
    }
    (nodes.get(n.parent)?.children||roots).push(n);
  }
  function cover(n){
    if(!n.folder)return 1;
    n.count=n.children.reduce((sum,item)=>sum+cover(item),0);
    n.cover||=n.children.find(i=>i.cover)?.cover||'/library/icons/tabler/category.svg';
    return n.count;
  }
  roots.forEach(cover);
  return {nodes,roots};
}

function source(){
  return `<section class="by-source" data-ai-section="by-ornaments:provenance"><h2>图版出处</h2>
    <p>SYMBAL.BY 在《<span lang="be">${belarusAlbum.native}</span>》中列出这十六个题名，注明取自 Shuma 纹样库。Shuma 于 2014 年与民族志研究者合作发布该库。这些名字对应这套当代图版，同一图形在其他织物上可能另有解释。</p>
    <p>图形沿用剪贴编辑器的数字图章，细线与原印图略有差异。题名依图版顺序译为中文。</p>
    ${workReference(plateSources[2][1])}<ol>${plateSources.slice(0,2).map(([name,url])=>`<li><a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a></li>`).join('')}</ol></section>`;
}

export function patternBrowser({sections=[],canEditTags=false,bookCover,settReference},card){
  const row=sections.find(r=>r.id===treeKey);
  let folders=[],error='',tree,here;
  try{folders=readFolders(row)}catch(e){error=e.message}
  const children=id=>id?tree.nodes.get(id).children:tree.roots;
  function path(node){
    const list=[['服饰图鉴','#/assets'],['纹样',href('')]];
    for(let p=tree.nodes.get(node.parent);p;p=tree.nodes.get(p.parent))list.splice(2,0,[p.title,href(p.id)]);
    return list;
  }
  function crumbs(node){
    return breadcrumbHTML(...path(node),node.title);
  }
  function render(slug,items){
    if(slug===treeProofId)return treeProof();
    if(slug.startsWith('WW-PAT-PROOF-'))return proofPage(slug,settReference);
    try{tree=patternTree(items,folders)}catch(e){tree=patternTree(items);error=e.message}
    if(slug===plaidsAlbum)slug=wovenId;
    slug=patternDirectories.find(d=>d.legacyId===slug)?.id||slug;
    if(slug==='by-ornament-symbol-fertility-05')slug='by-ornament-symbol-fertility-04';
    const subject=motifSubject(slug,settReference);
    if(subject){here=slug;return subject}
    const current=tree.nodes.get(slug);
    if(current?.plateKey){here=slug;return crumbs(current)+proofPage(proofId(current.plateKey),settReference,current)}
    if(current?.kindPL){here=slug;return crumbs(current)+kashubianPage(current,tree)}
    if(current?.ball){here=slug;return crumbs(current)+ballPage(current,settReference)}
    if(current?.cloth){here=slug;return crumbs(current)+chongmingPage(current,settReference,card)}
    if(current?.yuyao){here=slug;return crumbs(current)+yuyaoPage(current,settReference)}
    if(current?.plaid){here=slug;return crumbs(current)+plaidPlate(current.plaid,settReference)}
    if(current?.chart){here=slug;return crumbs(current)+weavingPage(current,settReference)}
    if(slug&&!current?.folder&&!current?.stamp&&!current?.tartan)return null;
    here=slug;
    if(current?.tartan)return crumbs(current)+tartanPlate(current,current.tartan.region?regionTags(current.tartan):scottishTags(current.tartan.place),esc,settReference);
    if(current?.path&&current.stamp)return crumbs(current)+symbolPage(current);
    if(current?.stamp){
      const p=current;
      return `${crumbs(p)}<article class="by-plate"><h1>${p.title} <span lang="be">${p.native}</span></h1>
        <img width="720" height="720" src="${p.cover}" alt="${p.title}">
        <p><a href="${href(belarusAlbum.id)}">${belarusAlbum.title}</a> · 图 ${p.number} / 16 · 剪贴旧名「${p.alias}」</p>
        <p><a href="#/experience/sansheng?stamp=${p.stamp}">在三生万物中使用</a> · <a href="${plateSources[0][1]}" target="_blank" rel="noopener noreferrer">核对原题</a></p>
        <nav>${[p.number-2,p.number].map((i,k)=>belarusPlates[i]?`<a href="${href(belarusPlates[i].id)}">${k?'下一图':'上一图'} · ${belarusPlates[i].title}</a>`:'').join('')}</nav></article>`;
    }
    const groups=children(slug).filter(n=>n.folder),loose=children(slug).filter(n=>!n.folder);
    const by=slug===belarusAlbum.id;
    const admin=canEditTags&&!error;
    const add=admin?`<button type="button" class="ap-card ap-kind-motifs pt-add" data-create-folder><span class="ap-card-image"><img src="${plus}" alt=""></span><span class="ap-card-caption">新建分类</span></button>`:'';
    let nav='';
    const sections=[...new Set(groups.map(g=>g.section||''))];
    const inlineAdd=!sections.length&&loose.length&&loose.every(n=>n.stamp)&&slug!==symbolAlbum.id;
    if(!sections.length&&add&&!inlineAdd&&!loose.length)sections.push('');
    sections.forEach((section,i)=>{
      const links=groups.filter(g=>(g.section||'')===section).map(g=>card(g)).join('');
      const list=`<nav class="ap-pattern-directories" aria-label="${section||'纹样分类'}">${links}${i===sections.length-1?add:''}</nav>`;
      nav+=section?`<section class="ap-pattern-section" data-ai-section="${slug}:${section==='服饰部位'?'parts':'motifs'}"><h2>${section}</h2>${list}</section>`:list;
    });
    let heading=current?`<h1>${esc(current.title)}${current.sheet?` <small lang="${current.lang}">${esc(current.foreign)}</small>`:''}</h1>`:'';
    if(slug===folkAlbum.id){
      const cover=bookCover?.(folkBookId)||scanPath(1);
      const label=esc('来源图书 · '+folkAlbum.native);
      heading=patternHeading(heading,`<a class="by-album-book" href="${href(folkBookId)}" title="${label}" aria-label="${label}"><img src="${esc(cover)}" alt=""></a>`);
    }
    if(slug===jiangnanId||slug===jiangnanId+'-NANTONG')heading=clothHeading(heading);
    if(slug===symbolAlbum.id)heading+=symbolProvenance();
    if(current?.sheet)heading+=plateReferences(current.sheet,settReference);

    const head=current?crumbs(current)+heading:'';
    const note=current?.region==='GB-SCT'?scottishTags():by?`<p class="ap-directory-source"><span lang="be">${current.native}</span> · 16 图 · <a href="#/region/world-112">白俄罗斯</a></p>`:
      current?.bookId?`<p class="ap-directory-source">${current.count} 条纹样 · 来源 <a href="${href(current.bookId)}">${esc(bookLinkTitle(current.bookTitle))}</a></p>`:'';
    const edit=admin&&current?.editable?'<button type="button" class="btn btn-quiet" data-edit-folder>编辑分类</button>':'';
    const search=by?'<input class="pt-find" type="search" aria-label="检索纹样" placeholder="中文名、白俄罗斯语或剪贴旧名">':'';
    const grid=loose.length&&loose.every(n=>n.plateKey)
      ?`<div class="by-grid lt-plate-grid ap-filter-results">${loose.slice().sort((a,b)=>a.plateKey.localeCompare(b.plateKey)).map(n=>
        `<a class="ap-card ap-kind-motifs" href="${href(n.id)}"><div class="ap-card-image">${n.variants?ltThumb(n.plateKey,esc(n.title)):`<img src="${n.cover}" alt="${esc(n.title)}" loading="lazy">`}</div>
          <div class="ap-card-caption"><span>${esc(n.shortTitle)}</span><small lang="${current.lang}">${esc(n.native)}</small></div></a>`).join('')}${inlineAdd?add:''}</div>`
      :slug===symbolAlbum.id?symbolGroups.map(g=>{
      const entries=loose.filter(n=>n.group===g.title);
      if(!entries.length)return '';
      return `<section data-ai-section="${slug}:${g.id}"><h2>${g.title} <small lang="ru">${g.native}</small></h2>
        <div class="by-grid ap-filter-results">${entries.map(n=>card(n)).join('')}</div></section>`;
    }).join('')+sheetReference():current?.settGroup?groupInfo(current.settGroup,settReference)+tartanAlbum(nestedSetts(current)):loose.length&&loose.every(n=>n.plaid)?plaidGallery(loose):loose.length&&loose.every(n=>n.tartan)?tartanAlbum(loose):loose.length&&slug!=='jp-kamon'?`<div class="${loose.every(n=>n.stamp)?'by-grid':'lr-masonry'} ap-filter-results">${loose.map(n=>n.stamp&&!n.plateKey?`<a class="ap-card ap-kind-motifs" href="${href(n.id)}"><div class="ap-card-image"><img src="${n.cover}" alt=""></div><div class="ap-card-caption"><span>${n.title}</span><span lang="be">${n.native}</span></div></a>`:card(n)).join('')}${inlineAdd?add:''}</div>`:'';
    return (slug?'':subjectLinks())+head+note+clothStudies(slug,settReference)+`<div data-pattern-browser>${error&&canEditTags?'<p role="alert">分类读取失败，已暂停编辑</p>':''}${edit}${slug===jiangnanId?clothFilters(groups):''}${nav}${search}${grid}${!sections.length&&!inlineAdd&&add?`<div class="pt-end-add">${add}</div>`:''}${slug==='WW-PAT-LT-10'?tableXIX(settReference):''}
      ${by?source():slug==='jp-kamon'?blackSilkDirectory():''}</div>`;
  }
  function mount(root,signal){
    const ui=root.querySelector('[data-pattern-browser]');
    if(!ui)return;
    if(ui.classList.contains('lop'))return mountProof(ui,signal);
    if(ui.classList.contains('kas-catalog'))return mountKashubian(ui);
    if(here===jiangnanId||here===jiangnanId+'-NANTONG')mountGradeKey(root,signal);
    if(ui.querySelector('[data-cloth-trait]'))mountClothFilters(ui,children(here));
    if(here==='WW-PAT-LT-10')mountXIX(root,signal);
    mountSubjects(ui,signal);
    mountTartan(ui);
    if(here==='jp-kamon')mountBlackSilkDirectory(ui,children(here).filter(n=>!n.folder).map(n=>n.record));
    const search=ui.querySelector('.pt-find');
    if(search){
      const list=ui.querySelector('.by-grid')||document.createElement('div');
      if(!list.isConnected){list.className='by-grid';search.after(list)}
      const original=list.innerHTML;
      search.oninput=()=>{
        const query=search.value.trim().toLowerCase().replaceAll("'","’");
        const hits=belarusPlates.filter(p=>[p.title,p.native,p.alias,p.stamp].some(s=>s.toLowerCase().includes(query)));
        list.innerHTML=query?hits.map(p=>card({...p,title:p.title+' · '+p.native})).join('')||'<p role="status">未找到相符的纹样</p>':original;
      };
    }
    for(const button of ui.querySelectorAll('[data-create-folder],[data-edit-folder]')){
      button.onclick=async()=>{const {editFolder}=await import('./pattern-folder-editor.js');if(!signal.aborted)editFolder(ui,tree,folders,here,button.hasAttribute('data-edit-folder'),row?.revision||0,signal)};
    }
  }
  function placement(id,items){
    if(!folders.length||error)return null;
    try{tree=patternTree(items,folders)}catch{return null}
    const node=tree.nodes.get(id);
    return node?.parent?path(node):null;
  }
  return {render,mount,placement};
}
