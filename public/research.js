import {textileGallery} from './library/textile-gallery.js';
import {skirtStudy} from './library/lem-study.js';
import {paperCollections} from './library/paper-collections.js';
import {paperDollsHref} from './library/image-navigation.js';
import {mappedEntry} from './library/authority.js';
import {codeColor} from './library/archive-badge.js';
import {tagRows} from './library/entry-tags.js';
import {albums as stickerAlbums,stickerBooks} from './library/stickers/books.js';
import {editions,keywords} from './library/stickers/catalog.js';
import {ethnicOptions} from './library/ethnic-research.js';
import {applyBookCovers} from './library/book-cover-edits.js';
import {sectionTimeline} from './library/section-timeline.js';
import {institutionMark,institutionReference} from './library/institution-reference.js';
import {openImageReader} from './library/image-reader.js';
import {institutionCategories} from './library/institution-categories.js';
import {lineIcon} from './library/line-icons.js';
import {websiteCollage,websiteCollageKey,websiteThumbnail} from './library/website-collage.js';
import {editWebsiteCard} from './library/website-card-editor.js';
import {websiteCard,websiteCardKey,websiteCardConfig} from './library/website-card.js';
import {compositionKey,compositionValues,institutionScene,maskStyle,compositionViewer,paintLogo} from './library/institution-composition.js';
import {mountInstitutionHorizon} from './library/institution-horizon.js';
import {catalogText,indexNativeNames} from './library/catalog-type.js';
import {additionalNames,namedTitle,webReference,paragraphNote,nameLines,readNameLines,nameFieldLabel,nameFieldExample} from './library/web-reference.js';
import {externalLinkMark} from './library/external-link.js';
import {enableWheelPan} from './library/wheel-pan.js';
import {mountBookIndex,createBookIndex,groupIssues,magazineMetadata} from './library/book-index.js';
import {isBookRecord} from './library/book-subjects.js';
import {researchCode,researchEntryHref} from './library/research-routes.js';
import {exhibitionCaption,researchWall} from './library/research-wall.js';
import {applyLimisPictures,toolByHref} from './library/limis-pictures.js';
import {relatedProps,modelsForImage} from './library/prop-catalog.js';
import {breadcrumb} from './library/breadcrumb.js';
import {createAssetItems,renderBookshelf,renderShelfBook} from './library/asset-preview.js';
import {mountRelationEntry} from './library/relation-entry.js';
import {atlasNodes,atlasRecords} from './atlas.js';
import {activeTopics,INITIAL_TOPICS} from './library/library-management.js';
import {loadKnowledgeBase} from './library/knowledge-base.js';
import {museumBooks,repositoryId} from './library/museum-credits.js';
import {withResearchPresets} from './library/research-presets.js';
import {recordCard,regionCardGrid} from './library/region-entry-cards.js';
import {mountCurationCover} from './library/curation-cover.js';
import {createArticleToc} from './library/article-toc.js';
import {entryLocationMapHTML,institutionLocator} from './library/entry-location-map.js';
const curations=[
  {id:'eight-pointed-star',name:'八角星与人们',cover:'/assets/research/eight-pointed-star-cover.png'},
  {id:'game-basics',name:'游戏基础资产',topic:'topic-game-basics',cover:'/assets/research/game-basics-cover.png'}
];
const curationHref=id=>'#/research/curation/'+id;

const directories={books:'图书与文献',institutions:'人文机构',exhibitions:'展览',websites:'站点'};
const editableKinds=['institutions','exhibitions','websites'];
const home='#/research';
const assetHref=id=>'#/asset/'+encodeURIComponent(id);
const categoryOf=r=>r.institutionType||'博物馆';
const inCategory=(r,label)=>r.kind==='institutions'?categoryOf(r)===label:r.kind==='websites'&&r.studioCategory===label;
const categoryHref=category=>home+'/institutions/'+category.slug;
const institutionPolicy='以博物馆为主，图书馆限服饰、纺织或相关研究领域的专题图书馆。';

const shelfUrl='';
async function fillStack(stack){
  const layers=[...stack.querySelectorAll('.issue-layer')];
  const ready=layers.map(async layer=>{
    const img=layer.querySelector('img');
    if(!img)return;
    img.src=img.dataset.cover;
    delete img.dataset.cover;
    try{await img.decode();}
    catch{
      if(img.dataset.original&&img.getAttribute('src')!==img.dataset.original){
        img.src=img.dataset.original;
        try{await img.decode();return;}catch{}
      }
      img.remove();
    }
  });
  // 下载可以乱序完成，落在书架上的次序始终按刊期。
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  for(const [i,layer] of layers.entries()){
    await ready[i];
    if(!stack.isConnected)return;
    layer.classList.add('arrived');
    if(!reduce&&!layer.hidden)await new Promise(resolve=>setTimeout(resolve,layers.length>10?60:145));
  }
}

function revealShelfCovers(page){
  function load(link,priority){
    const img=link.querySelector('img[data-cover]');
    if(!img)return;
    img.onerror=()=>{
      if(img.dataset.original && img.getAttribute('src')!==img.dataset.original){
        img.src=img.dataset.original;
        link.style.setProperty('--spine-cover','url('+JSON.stringify(img.src)+')');
        return;
      }
      const title=document.createElement('span');
      title.className='ap-book-placeholder';
      title.textContent=img.alt;
      img.replaceWith(title);
      delete link.dataset.binding;
    };
    img.fetchPriority=priority;
    img.src=img.dataset.cover;
    delete img.dataset.cover;

    link.dataset.binding='closed';
    link.style.setProperty('--spine-cover','url('+JSON.stringify(img.src)+')');
    const show=async()=>{
      try{await img.decode();}catch{if(!img.naturalWidth)return;}
      const cover=img.parentElement;
      const crop=parseFloat(getComputedStyle(cover).getPropertyValue('--crop-ratio'));
      link.style.setProperty('--face-ratio',crop||img.naturalWidth/img.naturalHeight);
      requestAnimationFrame(()=>requestAnimationFrame(()=>{link.dataset.binding='open';}));
    };
    if(img.complete)show();else img.addEventListener('load',show,{once:true});
  }
  const margin=innerWidth<=760?'60px':'160px';
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      observer.unobserve(entry.target);
      const box=entry.target.getBoundingClientRect();
      const row=entry.target.parentElement.getBoundingClientRect();
      const visible=box.right>Math.max(0,row.left)&&box.left<Math.min(innerWidth,row.right)&&box.bottom>0&&box.top<innerHeight;
      load(entry.target,visible?'high':'low');
    }
  },{rootMargin:margin,scrollMargin:margin});
  // 书架预取边距会让第三排在屏幕外播完动画，刊叠单独监听。
  const stacks=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.intersectionRatio<.3)continue;
      stacks.unobserve(entry.target);
      fillStack(entry.target);
    }
  },{threshold:.3});
  for(const stack of page.querySelectorAll('.issue-stack'))stacks.observe(stack);
  for(const link of page.querySelectorAll('.ap-book:not(.issue-stack):has(img[data-cover])')){
    link.dataset.binding='closed';
    observer.observe(link);
  }
  window.addEventListener('hashchange',()=>{observer.disconnect();stacks.disconnect();},{once:true});
}

function fitMuseumRows(list){
  list.classList.add('research-museum-rows');
  function measure(picture){
    const box=picture.viewBox?.baseVal;
    const ratio=box?box.width/box.height:picture.naturalWidth/picture.naturalHeight;
    if(Number.isFinite(ratio)&&ratio>0)picture.parentElement.style.setProperty('--museum-ratio',ratio);
  }
  // fitScene trims the SVG after the facade and the mark have both loaded.
  const observer=new MutationObserver(changes=>changes.forEach(change=>measure(change.target)));
  for(const picture of list.querySelectorAll('.research-museum-card > :is(img,svg)')){
    measure(picture);
    if(picture.viewBox)observer.observe(picture,{attributes:true,attributeFilter:['viewBox']});
    else picture.addEventListener('load',()=>measure(picture),{once:true});
  }
}

export async function renderResearch({view,el,api,setNavCurrent,pathPart,params,isStale,token,readOnly,bookShelves,canEditComposition=false}){
  setNavCurrent('research');
  const album=stickerAlbums.find(a=>a.href==='#'+pathPart);
  if(album){
    const {openAlbum}=await import('./library/stickers/reader.js');
    if(!isStale(token))return openAlbum({view,api,params,album,canEdit:canEditComposition,isStale,token});
    return;
  }
  const browse=pathPart==='/research/books'||pathPart==='/research';
  const library=browse&&shelfUrl?api(shelfUrl).catch(()=>api('/api/library/bootstrap')):api('/api/library/bootstrap');
  const [catalog,bootstrap,knowledge,edits]=await Promise.all([api('/api/research'),library,browse?null:loadKnowledgeBase(),api('/api/section-edits',{cache:'no-store'}).catch(()=>[])]);
  if(isStale(token))return;
  const ethnic=new Map(knowledge?ethnicOptions(knowledge):[]);
  applyLimisPictures(edits);
  const resources=withResearchPresets(catalog.resources),records=atlasRecords(bootstrap,tagRows(edits));
  if(!readOnly&&canEditComposition&&!browse)Promise.all([import('./library/catalog-options.js'),import('./library/catalog-targets.js')])
    .then(([{catalogData},{catalogTargets}])=>{if(!isStale(token))catalogData(records,resources,catalogTargets(records,resources,knowledge))});
  for(const entry of [...resources,...records])indexNativeNames(entry.names);
  const topics=[...new Map([...INITIAL_TOPICS,...activeTopics(bootstrap.state?.topics||[])].map(t=>[t.id,t])).values()];
  const nodes=browse?[]:atlasNodes(records,topics,knowledge,resources),ensembles=records.filter(r=>r.record_type==='ensemble');
  // 书架收全部书目：未标图书形式的录入新书也在内，检索卡的「检得 N 条」即书目当前总数。
  const books=records.filter(isBookRecord).map(r=>({id:r.id,title:r.title,kind:'books',record:r,summary:[r.source?.author,r.source?.year,r.bookFormat].filter(Boolean).join(' · '),cover:r.thumbnail||r.media?.[0]?.path,url:r.source?.url}));
  const [, ,section,segment,entryId,...rest]=pathPart.split('/');
  const entryRoute=editableKinds.includes(section)&&segment==='entries';
  const rawId=entryRoute?entryId:segment;
  const id=rawId&&decodeURIComponent(rawId),entry=resources.find(r=>r.id===id);
  const detail=entry&&(section==='item'||entryRoute&&entry.kind===section)&&!rest.length;
  const compositions=new Map(edits.map(row=>[row.id,row]));
  const websiteDetail=detail && entry.kind==='websites';
  const detailKey=websiteDetail?websiteCollageKey(entry.id):detail&&entry.kind==='institutions'?compositionKey(entry.id):null;
  if(detailKey){
    const rows=await api('/api/section-edits?id='+encodeURIComponent(detailKey),{cache:'no-store'}).catch(()=>[]);
    if(isStale(token))return;
    for(const row of rows)if((compositions.get(row.id)?.revision??-1)<=row.revision)compositions.set(row.id,row);
  }
  if(browse){
    applyBookCovers(records,[...compositions.values()]);
    for(const book of books)if(book.record.editedCover)book.cover=book.record.thumbnail;
  }
  if(section==='item'&&detail){
    const query=location.hash.match(/\?.*$/)?.[0]||'';
    history.replaceState(history.state,'',researchEntryHref(entry)+query);
    window.dispatchEvent(new CustomEvent('wiki-library-navigation'));
  }
  const category=institutionCategories.find(row=>row.slug===id);
  const page=el('article',{class:'research-page'});
  let inlineRegionRefs=[];
  const link=(href,text,cls='')=>el('a',{href,text,class:cls});
  const nav=(links,label)=>el('nav',{class:'research-links','aria-label':label},links);
  const setTitle=title=>{document.title=title+' · W&W Wiki';page.setAttribute('aria-label',title);};
  const heading=title=>{setTitle(title);page.append(el('h1',{text:title}));};
  const crumb=(...segments)=>page.append(breadcrumb(el,['研究资料',home],...segments));
  const composable=entry=>entry.kind==='institutions'&&institutionMark(entry)&&!entry.logoOnly&&entry.cover!==institutionMark(entry);
  function institutionImage(entry, attrs) {
    if (!composable(entry)) return el('img',{src:entry.cover,...attrs});
    return institutionScene(entry,compositions.get(compositionKey(entry.id)),attrs);
  }
  function iconLink(href,label,symbol){
    const a=el('a',{href,class:'research-action',title:label,'aria-label':label});
    a.innerHTML=lineIcon(symbol);
    return a;
  }
  function horizonItem(r){
    const caption=el('span',{class:'horizon-caption',text:r.title});
    const picture=institutionImage(r,{alt:'',draggable:'false'});
    const item=el('div',{class:'horizon-item'},[
      el('a',{class:'horizon-entry',href:researchEntryHref(r),'aria-label':r.title},[picture,caption])
    ]);
    return item;
  }
  function card(r){
    if(r.kind==='websites')return websiteCard(el,r,researchEntryHref(r),compositions.get(websiteCardKey(r.id)),!readOnly&&canEditComposition?editWebsiteCard:null,api);
    if(r.kind==='exhibitions'&&(r.cover||r.previewCover))return el('a',{class:'research-poster-card',href:researchEntryHref(r)},[
      el('img',{src:r.cover||r.previewCover,alt:'',loading:'lazy',referrerpolicy:'no-referrer'}),
      el('span',{class:'exhibition-curtain',text:exhibitionCaption(r)})
    ]);
    if(r.kind==='institutions'&&r.cover){
      if(r.buildingSticker||institutionMark(r)&&!r.logoOnly&&institutionMark(r)!==r.cover)return el('a',{class:'research-museum-card',href:researchEntryHref(r)},[
        institutionImage(r,{alt:'',loading:'lazy'}),el('h3',{text:r.title})
      ]);
      return el('a',{class:'institution-mark',href:researchEntryHref(r)},[
        el('img',{src:r.cover,alt:r.title,loading:'lazy'})
      ]);
    }
    const cover=el('div',{class:'research-cover'});
    cover.dataset.fallback=directories[r.kind];
    if(r.cover){
      const img=el('img',{src:r.cover,alt:'',loading:'lazy'});
      img.onerror=()=>img.remove();cover.append(img);
    }

    return el('a',{class:'research-card',href:r.kind==='books'?assetHref(r.id):researchEntryHref(r)},[cover,el('div',{class:'research-caption'},[
      el('h3',{text:r.title}),r.kind==='books' && r.summary?el('p',{text:r.summary}):null])]);
  }
  function grid(rows){return el('div',{class:section==='exhibitions'?'research-grid research-grid-exhibitions':'research-grid'},rows.map(card));}
  if(section==='curation'){
    const exhibition=curations.find(row=>row.id===id);
    const title=exhibition?.name||'专题不存在';
    crumb(['数字策展专题',home+'?page=curations'],title);heading(title);
    if(exhibition){
      page.classList.add('curation-gallery');
      const caption=el('div',{class:'curation-cover-caption'},[...page.children,el('p',{class:'curation-enter',text:'向下浏览展览 ↓'})]);
      const intro=el('section',{class:'curation-intro','aria-label':'展览封面'},[
        el('div',{class:'curation-cover'},[el('img',{src:exhibition.cover,alt:exhibition.name+'封面',fetchpriority:'high'}),caption])
      ]);
      const topic=topics.find(t=>t.id===exhibition.topic);
      const assets=createAssetItems(bootstrap.data);
      const itemsByRecord=new Map();
      for(const item of assets){
        if(item.record && (!itemsByRecord.has(item.record.id)||item.id===item.record.id))itemsByRecord.set(item.record.id,item);
      }
      const exhibits=exhibition.topic?records.filter(r=>r.topicId?r.topicId===exhibition.topic:topic?.collections?.includes(r.collection_id)):[];
      const cards=exhibits.map(record=>{
        const item=itemsByRecord.get(record.id);
        const src=item?.cover||record.media?.[0]?.path;
        return el('a',{class:'curation-exhibit',href:item?assetHref(item.id):'#/record/'+encodeURIComponent(record.id)},[
          src?el('img',{src,alt:'',decoding:'async'}):null,el('span',{text:record.title})
        ]);
      });
      const gallery=el('nav',{class:'curation-masonry','aria-label':'专题词条，横向浏览',tabindex:'0'},cards.length?cards:[el('p',{class:'curation-empty',text:'专题展品整理中。'})]);
      page.append(el('div',{class:'curation-viewport'},[gallery,intro]));
    }
  }else if(section==='edit'&&!readOnly&&(!id||entry)){
    setTitle(entry?'编辑 · '+entry.title:'添加研究资料');
    const focus=params.get('focus');
    const suite=ensembles.find(row=>assetHref(row.id)===focus);
    editor(entry||{institutionType:institutionCategories.find(row=>row.slug===params.get('category'))?.label,ensembleIds:suite?[suite.id]:[],nodeRefs:nodes.some(n=>n.href===focus)?[focus]:[],kind:editableKinds.includes(params.get('kind'))?params.get('kind'):'institutions'});
  }else if(detail){
    await renderDetail(entry,page,crumb,heading,setTitle,canEditComposition);
    if(canEditComposition&&!readOnly&&!websiteDetail){
      const info=page.querySelector('.research-info');
      const url=home+'/edit/'+encodeURIComponent(entry.id);
      if(info)info.dataset.recordEditor=url;
      else page.querySelector('h1')?.after(link(url,'管理资料','record-editor'));
    }
  }else if(entryRoute){
    crumb('条目不存在');heading('条目不存在');
  }else if(section==='institutions'){
    const parentHref=home+'/institutions';
    crumb(...(id?[[directories.institutions,parentHref],category?.label||'分类不存在']:[directories.institutions]));
    if(!id){
      setTitle(directories.institutions);
      const institutions=resources.filter(row=>row.kind==='institutions');
      const hasFacade=r=>!r.nonArchitectural&&r.cover&&!(r.logoOnly&&r.cover===r.logo);
      const horizon=el('div',{class:'institution-horizon-viewport',tabindex:'0',role:'region','aria-label':'人文机构天际线，支持自动轮播、滚轮横移与拖拽浏览'},[
        el('div',{class:'institution-horizon-track','data-horizon-track':''},[
          el('div',{class:'institution-horizon-group','data-horizon-primary':''},institutions.filter(hasFacade).map(horizonItem)),
        ]),
        el('div',{class:'institution-horizon-line','aria-hidden':'true'}),
      ]);
      page.classList.add('institution-index');
      page.append(horizon);
      mountInstitutionHorizon(horizon);
      page.append(el('div',{class:'institution-categories'},institutionCategories.filter(row=>!row.hideWhenEmpty||resources.some(r=>inCategory(r,row.label))).map(row=>
        el('a',{href:categoryHref(row)},[el('h2',{text:row.label}),el('span',{text:resources.filter(r=>inCategory(r,row.label)).length+' 条'})]))));
      const unpictured=institutions.filter(r=>!hasFacade(r));
      if(unpictured.length)page.append(el('div',{class:'institution-text-index'},unpictured.map(r=>
        el('div',{},[link(researchEntryHref(r),r.title)]))));
    }else if(category){
      heading(category.label);
      const rows=resources.filter(row=>inCategory(row,category.label));
      if(!rows.length)page.append(el('p',{text:'暂未收录条目。'}));
      else{
        const list=grid(rows);
        if(category.slug==='museums')fitMuseumRows(list);
        page.append(list);
      }
    }else heading('分类不存在');
  }else if(section==='books'&&params.has('magazine')){
    const magazine=groupIssues(books).find(slot=>slot.key===params.get('magazine'));
    crumb(['图书与文献','#/research/books'],magazine?.name||'期刊');
    if(!magazine)heading('未找到该期刊');
    else{
      page.classList.add('magazine-directory');
      heading(magazine.name);
      const issues=magazine.issues;
      const facts=el('dl',{class:'research-info','aria-label':'元数据','data-toc-title':'著录项','data-magazine':magazine.key},
        magazineMetadata(magazine).flatMap(([label,value])=>[el('dt',{text:label}),el('dd',{text:value})]));
      const knk=magazine.key==='KNK';
      const grid=el('div',{class:knk?'issue-years':'issue-grid'});
      const years=new Map();
      for(const year of knk?[...new Set(issues.map(row=>row.date))].sort():[]){
        const list=el('div',{class:'issue-grid'});
        years.set(year,list);
        grid.append(el('section',{class:'issue-year'},[el('h2',{text:year}),list]));
      }
      for(const {item,date} of issues){
        const anchor=link(assetHref(item.id),'');
        const face=el('span',{class:'issue-face'});
        if(item.cover){
          const img=el('img',{src:item.cover,alt:'',loading:'lazy'});
          img.onerror=()=>{
            const original=item.record.media?.[0]?.path;
            if(original&&img.getAttribute('src')!==original)img.src=original;
            else img.remove();
          };
          face.append(img);
        }
        const journal=item.record.journal;
        if(journal&&!item.cover){
          face.append(el('img',{src:journal.thumbnail,alt:'随刊人偶实拍',loading:'lazy'}));
        }
        if(knk){
          const label=[date,journal.label,journal.dollName].join(' · ');
          anchor.setAttribute('aria-label',label);
          anchor.title=label;
          anchor.append(face,el('span',{text:journal.dollName}));
          years.get(date).append(anchor);
        }else{
          const issue=item.record.periodical;
          anchor.append(face,issue?el('span',{text:[issue.label,date].filter(Boolean).join(' · ')}):
            el('time',{datetime:date,text:date}));
          grid.append(anchor);
        }
      }
      const overview=el('div',{class:'magazine-overview'});
      const sidebar=el('aside',{'aria-label':'期刊基本信息'},[facts]);
      if(knk){
        const first=issues[0].item;
        const cover=el('a',{class:'journal-cover',href:assetHref(first.id)},[
          el('img',{src:first.cover||first.record.media[0].path,alt:magazine.name+' · '+first.record.journal.label+'封面'})
        ]);
        sidebar.prepend(cover);
        overview.classList.add('journal-overview');
        const dolls=params.get('view')==='dolls';
        const gallery=el('div',{class:'journal-dolls','aria-label':'随刊人偶画廊'});
        for(const {item,date} of issues){
          const {dollId,dollName,thumbnail,label}=item.record.journal;
          gallery.append(el('a',{href:assetHref(dollId)},[
            el('img',{src:thumbnail,alt:'',loading:'lazy',decoding:'async'}),
            el('span',{text:dollName}),el('small',{text:label+' · '+date})
          ]));
        }
        const covers=link(magazine.href,'原刊封面');
        const photos=link(magazine.href+'&view=dolls','随刊人偶');
        (dolls?photos:covers).setAttribute('aria-current','page');
        const nav=el('nav',{class:'journal-views','aria-label':'浏览刊物'},[covers,photos]);
        overview.append(sidebar,el('div',{class:'journal-body'},[nav,dolls?gallery:grid]));
      }else overview.append(sidebar,grid);
      page.append(overview);
    }
  }else if(!section||Object.hasOwn(directories,section)){
    if(section)crumb(directories[section]);
    setTitle(directories[section]||'研究资料');
    if(!section){
      page.classList.add('research-overview');
      page.tabIndex=0;page.setAttribute('aria-label','研究资料，栏目与专题');
      const wallResources=resources.map(r=>{
        if(r.kind!=='websites')return r;
        const card=websiteCardConfig(r,compositions.get(websiteCardKey(r.id)));
        return {...r,wallCover:card.src,coverFit:card.fit,coverBackground:card.background,coverView:card};
      });
      page.append(researchWall(el,{books,resources:wallResources,institutionImage}));
    }

    const rows=section?resources.filter(r=>r.kind===section):resources;
    if(section==='books'&&books.length){
      page.classList.add('research-books');
      const index=createBookIndex(books);
      for(const {id} of stickerBooks){
        const album=index.get(id);
        if(!album)continue;
        const terms=' 贴纸书 '+stickerAlbums.filter(a=>a.bookId===id).flatMap(a=>editions(edits,a).map(keywords)).join(' ').toLowerCase();
        album.text+=terms;album.subject+=terms;
      }
      const subject=params.get('subject')||'';
      if(/^IP(?: > .+)?$/.test(subject)){
        setTitle(subject+' · 图书与文献');
        page.append(el('nav',{class:'paper-book-nav','aria-label':'IP 书目'},[
          subject==='IP'?el('span',{text:'IP'}):link('#/research/books?subject=IP','IP'),
          ...(subject==='IP'?[]:[el('span',{text:'› '+subject.slice(5)})]),
          link('#/research/books','全部图书与文献')
        ]));
      }
      if(subject==='纸偶'){
        setTitle('纸偶 · 图书与文献');
        page.append(el('nav',{class:'paper-book-nav','aria-label':'纸偶书目'},[
          link(paperDollsHref,'纸偶图版'),
          el('details',{class:'paper-collections'},[
            el('summary',{text:'馆藏与数字合集'}),
            el('ul',{},paperCollections.map(([site,title,kind,url])=>el('li',{},[
              el('a',{href:url,text:title+' ↗',target:'_blank',rel:'noopener noreferrer'}),
              el('small',{text:site+' · '+kind})
            ])))
          ]),link('#/research/books','全部图书与文献')
        ]));
      }
      page.insertAdjacentHTML('beforeend',renderBookshelf(books,bookShelves,index));
      for(const row of page.querySelectorAll('.ap-bookshelf-row'))enableWheelPan(row);
      revealShelfCovers(page);
      mountBookIndex(page,books,index,subject);
      if(params.get('type')==='paper')requestAnimationFrame(()=>{
        page.querySelector('[data-shelf-id="papers"]')?.scrollIntoView({block:'end'});
      });
    }
    if(section&&rows.length)page.append(section==='websites'?el('div',{class:'research-grid research-grid-websites'},rows.map(card)):grid(rows));
    else if(section && (section!=='books' || !books.length))page.append(el('p',{text:'暂未收录条目。'}));
    if(!section){
      const cards=curations.map(t=>{
        return el('a',{href:curationHref(t.id),class:'research-topic-card curation-'+t.id},[
          el('img',{src:t.cover,alt:'',loading:'lazy'}),el('span',{text:t.name})
        ]);
      });
      page.append(el('section',{class:'research-topic-sheet'},[
        el('h2',{text:'数字策展专题'}),
        el('div',{class:'research-topic-tools'},[link(home+'/calendar','世界日历'),link(home+'/metadata','元数据著录规范')]),
        el('nav',{class:'research-topic-cards','aria-label':'数字策展专题'},cards)
      ]));
    }
  }else{const title=section==='edit'&&readOnly?'请使用有内容编辑权限的管理员账号登录':'条目不存在';crumb(title);heading(title);}
  if(!readOnly&&!detail&&['institutions','exhibitions'].includes(section)&&(!id||category)){
    const query=new URLSearchParams({kind:section});
    if(category)query.set('category',category.slug);
    const add=iconLink(home+'/edit?'+query,section==='institutions'?'新增机构':'新增展览','plus');
    add.classList.add('research-create');
    page.firstElementChild.after(add);
  }
  const layout=detail||section==='edit'&&!readOnly?el('div',{class:'research-article-layout'},[page]):page;
  const collage=websiteDetail && websiteCollage(el,entry,compositions.get(websiteCollageKey(entry.id)),canEditComposition,api);
  view.replaceChildren(...(collage?[collage,layout]:[layout]));
  // 新条目从标题开始。图片深链和浏览历史会在布局完成后定位到目标。
  if(detail)window.scrollTo({top:0,left:0,behavior:'instant'});
  if(page.classList.contains('curation-gallery')){
    window.scrollTo(0,0);
    mountCurationCover(page);
  }
  if(!section&&params.get('page')==='curations')requestAnimationFrame(()=>{
    if(page.isConnected)page.querySelector('.research-topic-sheet')?.scrollIntoView();
  });
  if(detail && params.has('photo')){
    const photos=[...page.querySelectorAll('.research-exhibition-gallery img,.research-exhibition-text img')];
    const selected=photos.find(img=>img.getAttribute('src')===params.get('photo'));
    if(selected){
      const start=window.scrollY;
      // 正文插图没有预留高度。等目标和它上方的插图排好再定位。
      const pending=photos.slice(0,photos.indexOf(selected)+1).filter(img=>
        img===selected||img.closest('.research-exhibition-text'));
      const images=pending.map(img=>{
        img.loading='eager';
        return img.decode();
      });
      Promise.allSettled([...images,document.fonts.ready]).then(()=>requestAnimationFrame(()=>{
        if(selected.isConnected&&Math.abs(window.scrollY-start)<2)
          selected.scrollIntoView({block:'center',behavior:'instant'});
      }));
    }
  }
  if(detail){
    const shownResources=(entry.relatedResources||[]).map(id=>home+'/item/'+encodeURIComponent(id));
    for(const org of resources.filter(row=>row.kind==='institutions')){
      if(org.id===entry.parentInstitutionId||org.parentInstitutionId===entry.id||
         org.institutionLinks?.some(ref=>ref.id===entry.id)||entry.institutionLinks?.some(ref=>ref.id===org.id)){
        shownResources.push(home+'/item/'+encodeURIComponent(org.id));
      }
    }
    mountRelationEntry(page,home+'/item/'+encodeURIComponent(entry.id),{exclude:[...inlineRegionRefs,...shownResources]});
    const toc=createArticleToc(resources,compositions);
    toc.mount('research:'+entry.id,page);
    window.addEventListener('hashchange',()=>toc.cleanup(),{once:true});
  }

  async function renderDetail(entry,page,crumb,heading,setTitle,canEditComposition){
    const parent=entry.kind==='institutions'&&institutionCategories.find(row=>row.label===categoryOf(entry));
    page.classList.add('research-detail');
    crumb([directories[entry.kind],home+'/'+entry.kind],...(parent?[[parent.label,categoryHref(parent)]]:[]),entry.title);
    const preview=entry.cover||entry.previewCover;
    const image=!websiteDetail&&preview&&entry.kind!=='institutions'&&el('img',{src:preview,referrerpolicy:'no-referrer',class:'research-detail-cover',alt:entry.title});
    if(entry.kind==='institutions'){
      setTitle(entry.title);
      if(entry.cover&&entry.cover!==institutionMark(entry)){
        const facade=el('img',{alt:entry.title+' · '+(entry.buildingName||'建筑'),class:'research-detail-cover'});
        const viewer=compositionViewer(el,facade,entry,compositions.get(compositionKey(entry.id)),canEditComposition&&composable(entry),api,updated=>compositions.set(updated.id,updated));
        page.append(el('header',{class:'research-museum-hero institution-facade'},[viewer]));
      }
      const title=el('h1',{text:entry.title});
      const row=el('div',{class:'institution-title-row'},[title]);
      const composition=compositionValues(compositions.get(compositionKey(entry.id)),entry);
      const src=composition.processed[0]||institutionMark(entry);
      if(src){
        const mark=el('img',{src,alt:entry.title+' · '+(entry.logoLabel||'机构标志'),class:'research-institution-logo'});
        mark.style.clipPath=maskStyle(composition.masks[0]);
        const button=el('button',{type:'button','aria-label':'放大查看'+(entry.logoLabel||'机构标志')},[mark]);
        paintLogo(mark,composition.logoColor);
        if(entry.logoLabel)button.title=entry.logoLabel;
        button.onclick=()=>openImageReader({thumbs:[mark],trigger:button});
        row.append(button);
      }
      page.append(row);
      if(entry.facadeSource)page.append(el('small',{},[
        entry.buildingName+' · ',
        ...(entry.facadeCredit?[entry.facadePhoto?'':'AI 参照实景补绘 · ',entry.facadeLicense?el('a',{href:entry.facadeLicense,text:entry.facadeCredit,target:'_blank',rel:'noopener'}):entry.facadeCredit,' · ']:[]),
        el('a',{href:entry.facadeSource,text:entry.facadeLabel||'查看馆方原照',target:'_blank',rel:'noopener'})
      ]));
    }else if(entry.brandHeading&&image){
      setTitle(entry.title);
      page.append(el('h1',{class:'research-brand-heading'},[image]));
    }else if(entry.online&&entry.posterCover&&image){
      image.alt='';
      if(entry.previewCover)image.onerror=()=>image.replaceWith(document.createTextNode('查看馆方展览 ↗'));
      page.append(el('a',{href:entry.url,class:'online-exhibition-banner',target:'_blank',rel:'noopener noreferrer','aria-label':'进入线上展览 · '+entry.title},[image]));
      heading(entry.title);
    }else if(entry.posterCover&&image){
      setTitle(entry.title);
      page.prepend(el('h1',{class:'research-poster-heading'},[image]));
    }else{
      if(image)image.onerror=()=>image.remove();
      heading(entry.title);
      if(image)page.append(image);
    }
    if(entry.kind==='exhibitions'){
      page.classList.add('exhibition-entry');
      const title=page.querySelector('h1');
      if(!title.classList.contains('research-poster-heading')){
        const row=el('div',{class:'exhibition-title-row'});
        title.before(row);row.append(title);
        if(entry.online&&entry.url)row.append(el('a',{class:'exhibition-jump',href:entry.url,target:'_blank',rel:'noopener noreferrer',title:'进入线上展览','aria-label':'进入线上展览',text:'↗'}));
      }
    }
    if(entry.titleLang)page.querySelector('h1')?.setAttribute('lang',entry.titleLang);
    if(entry.names?.length){
      const title=page.querySelector('h1');
      if(title && !entry.posterCover && !title.querySelector('img'))title.innerHTML=namedTitle(entry.title,entry.names);
      const translations=el('div');
      translations.innerHTML=additionalNames(entry.title,entry.names);
      page.append(...translations.children);
    }
    if(entry.gallery?.length)page.append(el('div',{class:'research-exhibition-gallery',role:'region','aria-label':'馆方展览图集',tabindex:'0'},
      entry.gallery.map((src,i)=>el('a',{href:src,target:'_blank',rel:'noopener'},[el('img',{src,alt:'展览图集 '+(i+1),loading:'lazy'})]))));
    const dates=[entry.startDate&&('开始 '+entry.startDate),entry.endDate&&('结束 '+entry.endDate)].filter(Boolean).join(' · ');
    const region=knowledge.provinceMap.get(entry.regionId);
    let place=entry.place;
    if(entry.placeParts?.length){
      inlineRegionRefs=entry.placeParts.filter(part=>part.id).map(part=>'#/region/'+part.id);
      place=el('span',{class:'research-place'},entry.placeParts.flatMap((part,i)=>[
        ...(i?[' · ']:[]),part.id?link('#/region/'+part.id,part.name):part.name
      ]));
    }else if(entry.regionId?.startsWith('world-') && entry.country && place?.startsWith(entry.country)){
      inlineRegionRefs=['#/region/'+entry.regionId];
      place=el('span',{class:'research-place'},[link(inlineRegionRefs[0],entry.country),place.slice(entry.country.length)]);
    }else if(region&&place?.includes(region.name)){
      const index=place.indexOf(region.name);
      inlineRegionRefs=['#/region/'+region.id,'#/atlas/region/'+region.id];
      place=el('span',{class:'research-place'},[
        place.slice(0,index),link(inlineRegionRefs[0],region.name),place.slice(index+region.name.length)
      ]);
    }
    const website=entry.url&&el('a',{href:entry.url,target:'_blank',rel:'noopener noreferrer',text:(entry.online?'进入展览':entry.url)+externalLinkMark(entry.url)});
    const related=(entry.relatedResources||[]).map(id=>resources.find(row=>row.id===id)).filter(Boolean);
    const institutions=related.filter(row=>row.kind==='institutions');
    const host=institutions.find(row=>row.title===entry.host)
      || (entry.host&&institutions.length===1?institutions[0]:resources.find(row=>row.kind==='institutions'&&row.title===entry.host));
    if(host&&place===host.title)place=link(researchEntryHref(host),place);
    if(host&&!institutions.includes(host))institutions.push(host);
    const shows=related.filter(row=>row.kind==='exhibitions'&&row.online);
    const platforms=related.filter(row=>row.kind==='websites');
    const hostLabel=entry.kind==='websites'?'运营机构':'主办机构';
    for(const ref of [...institutions,...platforms]){
      const label=ref===host?hostLabel:ref.kind==='institutions'?'关联机构':entry.online?'展览平台':'关联站点';
      if(ref.kind==='institutions'){
        page.insertAdjacentHTML('beforeend',institutionReference(ref,label));
        continue;
      }
      const cardRow=compositions.get(websiteCardKey(ref.id));
      const cardInfo=ref.logoOnly||cardRow?websiteCardConfig(ref,cardRow):null;
      const cover=websiteThumbnail(el,ref,compositions.get(websiteCollageKey(ref.id)),cardInfo);
      const template=el('template',{'data-source-site':''});
      template.content.append(el('div',{class:'rm-toc-site'},[
        el('small',{text:label}),
        el('a',{class:'rm-site-brand',href:researchEntryHref(ref)},[
          ...(cover?[cover]:[]),el('span',{text:ref.title})
        ])
      ]));
      page.append(template);
    }
    const urlLabel=entry.online?'线上展览':['institutions','websites'].includes(entry.kind)?'官网':'网址';
    const hierarchy=[];
    if(entry.kind==='institutions'){
      for(const org of resources){
        if(org.kind!=='institutions')continue;
        const outgoing=entry.institutionLinks?.find(ref=>ref.id===org.id);
        const ref=outgoing||org.institutionLinks?.find(ref=>ref.id===entry.id);
        if(!ref)continue;
        page.insertAdjacentHTML('beforeend',institutionReference(org,(outgoing?ref.label:ref.inverse)+(ref.period?'（'+ref.period+'）':'')));
      }
      const parentInstitution=resources.find(r=>r.kind==='institutions'&&r.id===entry.parentInstitutionId);
      if(parentInstitution&&!institutions.includes(parentInstitution))page.insertAdjacentHTML('beforeend',institutionReference(parentInstitution,'所属机构'));
      if(parentInstitution)hierarchy.push(['所属机构',el('span',{class:'research-place'},[link(researchEntryHref(parentInstitution),parentInstitution.title),entry.parentDepartment?' · '+entry.parentDepartment:null])]);
      for(const child of resources.filter(r=>r.kind==='institutions'&&r.parentInstitutionId===entry.id)){
        if(!institutions.includes(child))page.insertAdjacentHTML('beforeend',institutionReference(child,'附属机构'));
      }
    }
    const profile=entry.museumProfile;
    const museumRows=profile?[
      ['场馆属性',el('span',{class:'museum-attributes'},profile.tags.map(text=>el('span',{text})))],
      [profile.dateLabel,profile.date],['举办部门',profile.organizer]
    ]:[];
    const studio=institutionCategories.find(row=>row.label===entry.studioCategory);
    const info=[['站点分类',studio&&link(categoryHref(studio),studio.label)],['机构类型',entry.institutionType],...museumRows,...hierarchy,['法人代码',entry.legalEntityCode],['所在地',(!websiteDetail||entry.showHostLocation)&&place],[urlLabel,!(entry.kind==='exhibitions'&&entry.online)&&website],
      [hostLabel,!host&&entry.host],[websiteDetail?'馆址':'地址',(!websiteDetail||entry.showHostLocation)&&entry.address],['展期',dates]].filter(([,v])=>v);
    if(entry.kind==='exhibitions'){
      for(const [key,value] of [['策展人',entry.curator],['藏品年代',entry.period],['主题',entry.subject]]){
        if(value)info.push([key,value]);
      }
    }
    const code=researchCode(entry);
    if(code)info.push(['档案编号',code]);
    const external=mappedEntry(researchEntryHref(entry));
    for(const ref of external?.refs||[])if(ref.status==='verified'){
      info.push([ref.label,el('a',{href:ref.url,class:'archive-badge '+codeColor(ref.value,'WD'),text:ref.value})]);
    }
    if(info.length)page.append(el('dl',{class:'research-info','data-toc-title':'著录项'},info.flatMap(([k,v])=>[el('dt',{text:k}),typeof v==='string'?el('dd',{text:v}):el('dd',{},[v])])));
    const curated=entry.curated;
    const sourceOf=part=>part?.sourceUrl||entry.url||entry.sources?.find(s=>s.url)?.url||'';
    page.dataset.originUrl=sourceOf();
    const original=entry.summaryTranslation && entry.summary && entry.sections?.find(part=>part.key===entry.summaryTranslation);
    if(curated && entry.summary)page.append(el('section',{'data-ai-section':entry.id+':summary',
      ...(entry.summarySourceUrl?{'data-origin-url':entry.summarySourceUrl}:{}),
      ...(entry.summaryOrigin?{'data-content-origin':original||entry.summaryQuote?'translation':entry.summaryOrigin}:{})},[
      el('h2',{text:entry.summaryHeading||'简介'}),
      ...(original?[el('blockquote',{class:'entry-original',lang:original.lang||'en',text:original.text})]:[]),
      ...(entry.summaryQuote?[el('blockquote',{class:'entry-original',lang:entry.summaryLanguage,text:entry.summaryQuote})]:[]),
      ...entry.summary.split(/\n\n+/).map((text,index)=>{
        const paragraph=el('p',{class:'research-summary',text});
        if(entry.summaryReference)paragraph.insertAdjacentHTML('beforeend',paragraphNote(entry.id+'-summary-'+index,entry.summaryReference,text));
        return paragraph;
      })
    ]));
    else if(entry.summary)page.append(el('p',{class:'research-summary','data-toc-title':'简介',text:entry.summary}));
    if(entry.virtualTour){
      const tour=entry.virtualTour;
      page.append(el('section',{'data-ai-section':entry.id+':virtual-tour','data-origin-url':tour.source},[
        el('h2',{text:tour.title}),
        el('a',{class:'research-tour',href:tour.url,target:'_blank',rel:'noopener noreferrer',text:'进入虚拟展厅 ↗'}),
        el('p',{class:'research-summary',text:tour.text})
      ]));
    }
    if(entry.articleBlocks?.length)page.append(el('section',{class:'research-exhibition-text','aria-label':'展览概述'},
      entry.articleBlocks.map((block,i)=>block.image
        ?el('img',{src:block.image,alt:'馆方正文插图 '+Math.ceil(i/2),loading:'lazy'})
        :el('p',{class:'research-summary',text:block.text}))));
    const units=entry.kind==='exhibitions'&&entry.sections?.some(s=>/^第.+单元/.test(s.title))
      ?el('div',{class:'exhibition-units','data-toc-title':'展览单元'},[el('h2',{text:'展览单元'})]):null;
    for(const section of entry.sections||[]){
      if(section===original)continue;
      const paragraph=el('p',{class:'research-summary'});
      const content=[el('h2',{text:section.title})];
      if(section.quote)content.push(el('blockquote',{class:'entry-original',lang:section.lang,text:section.quote}));
      for(const [i,{text,ref}] of (section.citedParagraphs||[{text:section.text,ref:section.reference}]).entries()){
        const part=i?el('p',{class:'research-summary'}):paragraph;
        part.innerHTML=catalogText(text);
        if(ref)part.insertAdjacentHTML('beforeend',paragraphNote(entry.id+'-'+section.key+(i?'-'+i:''),ref,text));
        content.push(part);
      }
      if(section.media){
        const {photo,credit,photoUrl,video,page}=section.media;
        content.push(el('figure',{class:'show-spinning-photo'},[
          el('a',{href:photoUrl,target:'_blank',rel:'noopener'},[el('img',{src:photo,alt:credit,loading:'lazy'})]),
          el('figcaption',{text:credit})
        ]),el('p',{},[el('a',{href:video,target:'_blank',rel:'noopener',text:'第 '+page+' 页 · 下载馆方操作示范（MP4）↗'}),
          el('span',{text:'　Daiva Ona Šopienė 演示 · Silvestras Samsonas 摄制 · CC BY-NC-ND 4.0'})]));
      }
      if(section.tools){
        content.push(el('ol',{class:'show-object-index'},section.tools.map(t=>el('li',{value:t.slide},[
          el('a',{href:t.href},[...(t.accession?[el('bdi',{class:'ap-accession',text:t.accession+' '})]:[]),el('span',{text:t.label})]),
          ...modelsForImage(t.href).map(({model,role})=>el('a',{href:model.href,text:'　'+(t.href===model.imageEntry?'查看三维复刻':role+'模型')}))
        ]))));
      }
      if(section.plates?.length){
        const gallery=el('ol',{class:'limis-show-plates','aria-label':'展览图版'},section.plates.map(p=>{
          const img=el('img',{src:toolByHref(p.href)?.cover||p.cover,alt:p.title,loading:'lazy',referrerpolicy:'no-referrer'});
          img.onerror=()=>img.replaceWith(el('span',{text:'请从馆方图版查看'}));
          return el('li',{},[el('a',{href:p.href},[
            el('span',{class:'limis-show-frame'},[img]),
            el('small',{text:'第 '+p.page+' 图　'}),...(p.accession?[el('bdi',{class:'ap-accession',text:p.accession})]:[]),
            el('span',{class:'limis-show-title',text:p.title})]),
            el('a',{class:'limis-show-source',href:p.source,target:'_blank',rel:'noopener',text:'馆方图版 ↗'})]);
        }));
        content.push(gallery);
      }
      if(section.objects?.length){
        const items=section.objects.map(([id,label,original])=>el('li',{},[
          el('a',{href:'https://www.limis.lt/valuables/e/'+section.museum+'/'+id,target:'_blank',rel:'noopener',text:label+' ↗'}),
          el('span',{lang:'lt',text:' · '+original}),
          ...(id===542492690?[el('a',{href:'#/assets?type=images&topic=loose&item='+id,text:'　查看站内照片'})]:[])
        ]));
        content.push(el('details',{class:'show-object-index'},[
          el('summary',{text:'展品目录（'+items.length+' 件）'}),el('ol',{},items)
        ]));
      }
      if(section.directory)content.push(el('a',{href:section.directory,text:section.tools?'查看全部纺织工具':'查看本厅展品'}));
      if(section.original)content.splice(1,0,el('blockquote',{class:'entry-original',lang:section.originalLang||'lv',text:section.original}));
      if(section.lang)paragraph.lang=section.lang;
      if(section.timeline)content.splice(1,0,sectionTimeline(el,paragraph,section.timeline));
      const unit=units&&/^第.+单元/.test(section.title);
      if(unit&&!units.parentElement)page.append(units);
      if(curated && section.key)(unit?units:page).append(el('section',{'data-ai-section':entry.id+':'+section.key,'data-origin-url':sourceOf(section),
        ...(section.origin?{'data-content-origin':section.translation?'translation':section.origin}:{})},content));
      else (unit?units:page).append(...content);
    }
    if(entry.kind==='institutions'&&entry.regionId)page.append(institutionLocator(el,entry));
    const locationMap=entryLocationMapHTML(entry);
    if(locationMap){
      const holder=el('div');
      holder.innerHTML=locationMap;
      if(entry.sidebarMap&&entry.kind!=='institutions'){
        const template=el('template',{'data-source-site':''});
        template.content.append(el('div',{class:'rm-toc-site research-map'},[
          el('small',{text:entry.sidebarMap}),holder.querySelector('figure')
        ]));
        page.prepend(template);
      }else if(holder.firstElementChild)page.append(holder.firstElementChild);
    }
    if(entry.exhibits?.length){
      const byId=new Map(records.map(r=>[r.id,r]));
      const cards=entry.exhibits.flatMap(({recordId,cover},i)=>{
        const record=byId.get(recordId);
        if(!record)return [];
        const item=recordCard(record);
        const study=skirtStudy(recordId);
        const status=study?(study.modeled?'3D 复原':'待补资料')+' · 难度'+study.level:'';
        return [{...item,cover:cover||item.cover,title:String(i+1).padStart(2,'0')+' · '+item.title,
          category:[record.date_text,record.museumObject?.accession].filter(Boolean).join(' · ')+(status?'\n'+status:'')}];
      });
      const list=el('section',{class:'exhibition-objects','data-ai-section':entry.id+':objects'},[
        el('h2',{text:entry.exhibits[0].room?'图廊（'+cards.length+' 幅）':'展出藏品（'+cards.length+' 件）'})
      ]);
      list.insertAdjacentHTML('beforeend',regionCardGrid(cards));
      page.append(list);
      const plate=entry.closingPlate;
      if(plate){
        const title=plate.title+' · '+plate.original;
        page.append(el('section',{class:'exhibition-plate','data-ai-section':entry.id+':closing-plate','data-content-origin':'original','data-origin-url':entry.url},[
          el('h2',{text:title}),
          el('a',{href:plate.image,target:'_blank',rel:'noopener'},[el('img',{src:plate.image,alt:title,loading:'lazy'})]),
          el('p',{},['展览末页图版与封面 · '+plate.credit+' · 封面作者 '+plate.bannerAuthor+' · ',
            el('a',{href:plate.licenseUrl,target:'_blank',rel:'noopener',text:plate.rights})])
        ]));
      }
      if(entry.catalogUrl)page.append(el('a',{href:entry.catalogUrl,download:'',text:'下载展览原文与图版目录（JSON）'}));
    }
    if(entry.id==='black-silk'){
      const {blackSilkDirectory,mountBlackSilkDirectory}=await import('./library/black-silk.js');
      if(isStale(token))return;
      const directory=el('section',{'data-ai-section':'black-silk:directory'},[
        el('h2',{lang:'ja',text:'家紋一覧'}),
        el('a',{href:entry.directoryUrl,target:'_blank',rel:'noopener noreferrer',text:'查看原站目录'+externalLinkMark(entry.directoryUrl)})
      ]);
      directory.insertAdjacentHTML('beforeend',blackSilkDirectory());
      page.append(directory);
      mountBlackSilkDirectory(directory,bootstrap.data.records);
    }else{
      const groups=new Map();
      const siteRecords=records.filter(record=>record.category!=='地区' && (repositoryId(record)===entry.id || record.source?.site_id===entry.id || record.source?.website_id===entry.id || record.source?.institution_id===entry.id ||
        (entry.id==='nmkk' && record.museumObject?.nmkk)));
      for(const record of siteRecords){
        const country=record.source.country||'其他资料';
        if(!groups.has(country))groups.set(country,[]);
        groups.get(country).push(record);
      }
      if(entry.id==='textilebase'&&siteRecords.length){
        page.append(textileGallery(el,siteRecords));
      }else if(groups.size){
        page.append(el('h2',{text:'本站收录条目'}));
        const multiCountry=groups.size>1;
        for(const [country,rows] of groups){
          if(multiCountry)page.append(el('h3',{text:country}));
          const cards=rows.map(record=>{
            const item=recordCard(record);
            if(!multiCountry && country!=='其他资料')item.category=[item.category,country].filter(Boolean).join(' · ');
            return item;
          });
          const slot=el('div');
          slot.innerHTML=regionCardGrid(cards);
          if(slot.firstElementChild)page.append(slot.firstElementChild);
        }
      }
    }
    if(shows.length)page.append(el('h2',{text:'线上展览'}),el('div',{class:'research-grid research-grid-exhibitions'},shows.map(card)));
    const linkedBooks=new Map();
    if(entry.kind==='institutions'){
      const refs=new Set((entry.relatedLinks||[]).map(link=>link.href));
      for(const source of entry.sources||[])if(source.bookId)refs.add(assetHref(source.bookId));
      for(const record of records)if(museumBooks(record).has(entry.id))refs.add(assetHref(record.id));
      for(const book of books){
        const href=assetHref(book.id);
        if(book.cover&&refs.has(href))linkedBooks.set(href,book);
      }
      if(linkedBooks.size){
        const shelf=el('div',{class:'ap-bookshelf-row institution-books'});
        shelf.innerHTML=[...linkedBooks.values()].map(renderShelfBook).join('');
        page.append(el('h2',{text:'相关图书'}),shelf);
        revealShelfCovers(shelf);
        enableWheelPan(shelf);
      }
    }
    if(entry.sources?.length){
      const citations=el('ol');
      for(const source of entry.sources){
        const row=el('li');
        if(source.bookId)row.append(source.author+(source.authorRole==='author'?' 著，':' 编，'),link(assetHref(source.bookId),'《'+source.title+'》'));
        else row.innerHTML=webReference(source);
        citations.append(row);
      }
      page.append(el('footer',{class:'research-sources',...(curated?{'data-ai-section':entry.id+':references'}:{})},[el('h2',{text:'资料来源'}),citations]));
    }
    const siteRecordIds=new Set(records.filter(record=>repositoryId(record)===entry.id || record.source?.site_id===entry.id || record.source?.website_id===entry.id || record.source?.institution_id===entry.id).map(record=>record.id));
    const relatedCards=[
      ...relatedProps(entry.id),
      ...(entry.ensembleIds||[]).map(i=>{const rec=ensembles.find(r=>r.id===i);return rec?recordCard(rec):{title:i,href:assetHref(i),category:'套装'};}),
      ...(entry.nodeRefs||[]).filter(h=>!inlineRegionRefs.includes(h)).map(h=>{
        if(ethnic.has(h))return {title:ethnic.get(h),href:h.replace('#/atlas/','#/'),category:'民族'};
        const n=nodes.find(x=>x.href===h);
        return {title:n?.label||h,href:h,category:'服饰图鉴'};
      }),
      ...(bootstrap.data.nodes||[]).flatMap(n=>(n.culturalStyles||[]).filter(style=>style.record_id&&siteRecordIds.has(style.record_id))
        .map(style=>({title:style.title,href:assetHref('node-'+n.id)+'?preset='+encodeURIComponent(style.id),category:'节点样式',cover:style.image||n.image}))),
      ...(bootstrap.data.nodes||[]).filter(n=>n.record_id && siteRecordIds.has(n.record_id)).map(n=>({title:n.group==='ethnic-accessories'?'民族配饰 · '+n.label:n.label,href:assetHref('node-'+n.id),category:'节点样式',cover:n.image})),
      ...books.filter(book=>!book.cover&&museumBooks(book.record).has(entry.id)).map(book=>({title:book.title,href:assetHref(book.id),category:'相关文献'})),
      ...(entry.relatedLinks||[]).filter(l=>!linkedBooks.has(l.href)).map(l=>{
        const row=toolByHref(l.href);
        if(!row)return {title:l.label,href:l.href,category:l.category,cover:l.cover};
        const primary=modelsForImage(l.href).find(({model})=>model.imageEntry===l.href);
        return {title:row.title,titlePrefix:row.accession,href:l.href,category:row.type,cover:row.cover,modelHref:primary?.model.href};
      }),
    ];
    for(const resource of related){
      if(shows.includes(resource)||institutions.includes(resource)||platforms.includes(resource))continue;
      relatedCards.push({title:resource.title,href:researchEntryHref(resource),category:directories[resource.kind]||resource.institutionType,cover:resource.cover||resource.logo,names:resource.names});
    }
    const hasCustomRelated=(entry.relatedResources?.length || entry.relatedLinks?.length || relatedCards.some(c=>c.category==='节点样式'));
    if(relatedCards.length){
      const label=hasCustomRelated?'关联条目':'关联服饰图鉴';
      const slot=el('div');
      slot.innerHTML=regionCardGrid(relatedCards);
      if(slot.firstElementChild)page.append(el('h2',{text:label}),slot.firstElementChild);
    }
  }

  function editor(r){
    const form=el('form',{class:'research-page research-detail research-draft'}),inputs={};
    function control(name,label,type='text',options=[]){
      const input=type==='select'?el('select',{},options.map(([v,l])=>el('option',{value:v,text:l}))):type==='textarea'?el('textarea',{rows:4}):el('input',{type});
      input.name=name;input.value=r[name]||(type==='select'?options[0][0]:'');
      inputs[name]=input;
      const field=el('label',{},[el('span',{text:label}),input]);form.append(field);return field;
    }
    control('kind','资料类别','select',editableKinds.map(k=>[k,directories[k]]));
    control('title','名称','textarea');inputs.title.rows=1;inputs.title.required=true;
    control('names',nameFieldLabel,'textarea');
    inputs.names.value=nameLines(r.names);inputs.names.placeholder=nameFieldExample;
    control('summary','简介','textarea');control('url','外部网址','url');control('cover','封面图片路径');
    const upload=el('input',{type:'file',accept:'image/jpeg,image/png,image/webp'});
    form.append(el('label',{},['上传封面',upload]));
    const types=institutionCategories.map(row=>row.label);
    if(r.institutionType&&!types.includes(r.institutionType))types.push(r.institutionType);
    const institution=control('institutionType','机构类型','select',types.map(label=>[label,label]));
    const policy=el('small',{text:institutionPolicy});institution.title=policy.textContent;
    const place=control('place','所在地'),host=control('host','主办机构'),start=control('startDate','开始日期','date'),end=control('endDate','结束日期','date');
    page.classList.add('research-detail');
    const field=k=>inputs[k].closest('label');
    const status=el('span',{role:'status'}),save=el('button',{type:'submit',class:'btn',text:'保存'});
    const preview=el('article',{class:'research-page research-detail'}),toggle=el('button',{type:'button',text:'预览'});
    preview.hidden=true;
    const cancel=link(r.id?researchEntryHref(r):home+'/'+r.kind,'取消');
    const bar=el('div',{class:'draft-bar'},[field('kind'),status,cancel,toggle,save]);
    const title=el('h1',{},[field('title')]),aliases=el('details',{},[el('summary',{text:nameFieldLabel}),field('names')]);
    aliases.open=!!inputs.names.value;
    const image=el('img',{class:'research-detail-cover',alt:'封面预览'});
    const pick=el('button',{type:'button'}),remove=el('button',{type:'button',text:'移除'});
    const tools=el('button',{type:'button',text:'编辑图片'});
    tools.onclick=async()=>{const {editImage}=await import('./library/image-tools.js');editImage(image.src,choose,status);};
    upload.hidden=true;
    const media=el('div',{class:'draft-media',tabindex:0},[image,upload,pick,tools,remove,el('details',{},[el('summary',{text:'图片路径'}),field('cover')])]);
    let file=null,localUrl='';
    function showCover(next){
      if(localUrl)URL.revokeObjectURL(localUrl);
      file=next;localUrl=file?URL.createObjectURL(file):'';
      const src=localUrl||inputs.cover.value.trim();
      image.hidden=tools.hidden=remove.hidden=!src;
      if(src)image.src=src;else image.removeAttribute('src');
      pick.textContent=src?'更换封面':'点击、拖入或粘贴封面';
    }
    window.addEventListener('hashchange',()=>{if(localUrl)URL.revokeObjectURL(localUrl)},{once:true});
    function choose(next){
      if(!next)return;
      if(!['image/jpeg','image/png','image/webp'].includes(next.type)||next.size>8*1024*1024){
        status.textContent='请选择不超过 8 MB 的 JPG、PNG 或 WebP 图片';return;
      }
      status.textContent='';inputs.cover.value='';showCover(next);
    }
    pick.onclick=()=>upload.click();
    upload.onchange=()=>{choose(upload.files[0]);upload.value=''};
    remove.onclick=()=>{inputs.cover.value='';showCover(null)};
    inputs.cover.onchange=()=>showCover(null);
    media.ondragover=e=>e.preventDefault();
    media.ondrop=e=>{e.preventDefault();choose(e.dataTransfer.files[0])};
    form.onpaste=e=>{if(e.clipboardData.files.length){e.preventDefault();choose(e.clipboardData.files[0])}};
    showCover(null);
    const info=el('dl',{class:'research-info'});
    function row(text,...fields){
      const dt=el('dt',{text}),dd=el('dd',{},fields);
      info.append(dt,dd);
      return visible=>{dt.hidden=dd.hidden=!visible;for(const f of fields)f.hidden=!visible};
    }
    const typeRow=row('机构类型',institution),placeRow=row('所在地',place);
    row('网址',field('url'));
    const hostRow=row('主办机构',host),dates=row('展期',start,end);
    inputs.startDate.onchange=()=>inputs.endDate.min=inputs.startDate.value;
    inputs.startDate.onchange();
    for(const [key,input] of Object.entries(inputs)){
      const label=field(key).querySelector('span').textContent;
      input.setAttribute('aria-label',label);
      if(!input.placeholder)input.placeholder=label;
    }
    const summary=el('p',{class:'research-summary'},[field('summary')]);
    form.replaceChildren(bar,title,aliases,info,summary);
    function update(){
      const kind=inputs.kind.value,museum=kind==='institutions',show=kind==='exhibitions';
      typeRow(museum);placeRow(museum||show);hostRow(show);dates(show);
      if(museum||r.posterCover)title.before(media);else aliases.after(media);
      if(!r.id)cancel.href=home+'/'+kind;
    }
    inputs.kind.onchange=update;update();
    function choices(title,name,options,selected=r[name]||[]){
      const field=el('fieldset',{},[el('legend',{text:title})]);
      for(const [value,label] of options){const input=el('input',{type:'checkbox',name,value,checked:(r[name]||[]).includes(value)});field.append(el('label',{},[input,label]));}
      for(const value of selected)if(!options.some(([v])=>v===value))field.append(el('label',{},[el('input',{type:'checkbox',name,value,checked:true}),value]));
      const search=el('input',{type:'search',placeholder:'查找'+title,'aria-label':'查找'+title});
      search.oninput=()=>{for(const label of field.querySelectorAll('label'))label.hidden=!label.textContent.toLowerCase().includes(search.value.trim().toLowerCase())};
      field.querySelector('legend').remove();
      const caption=el('summary');
      field.onchange=()=>caption.textContent=title+' · '+field.querySelectorAll(':checked').length;
      field.onchange();
      form.append(el('details',{},[caption,search,field]));
    }
    choices('关联套装','ensembleIds',ensembles.map(s=>[s.id,s.title]));
    const refs=r.nodeRefs||[];
    choices('民族标签','nodeRefs',[...ethnic],[]);
    choices('关联图鉴条目','nodeRefs',nodes.filter(n=>!ethnic.has(n.href)).map(n=>[n.href,n.label]),refs.filter(h=>!ethnic.has(h)));
    page.append(form,preview);
    function collect(){
      const values=Object.fromEntries(Object.entries(inputs).map(([k,input])=>[k,input.closest('label').hidden?'':input.value.trim()]));
      const data=new FormData(form);for(const field of ['ensembleIds','nodeRefs'])values[field]=data.getAll(field);
      if(r.id)values.revision=r.revision;
      values.names=readNameLines(inputs.names.value);
      values.title=values.title.replace(/[\r\n]+/g,' ');
      return values;
    }
    toggle.onclick=async()=>{
      if(!preview.hidden){
        inputs.kind.disabled=false;form.prepend(bar);preview.hidden=true;form.hidden=false;toggle.textContent='预览';return;
      }
      if(!form.reportValidity())return;
      try{
        const draft={...r,...collect(),id:r.id||'draft',cover:localUrl||inputs.cover.value.trim()};
        if(draft.url&&!/^https?:\/\//i.test(draft.url))throw new Error('网址请使用 http 或 https');
        preview.replaceChildren();
        await renderDetail(draft,preview,(...parts)=>preview.append(breadcrumb(el,['研究资料',home],...parts)),
          text=>preview.append(el('h1',{text})),()=>{},false);
        form.hidden=true;preview.hidden=false;preview.prepend(bar);toggle.textContent='继续编辑';
        inputs.kind.disabled=true;
      }catch(error){status.textContent=error.message}
    };
    save.onclick=e=>{if(!preview.hidden){e.preventDefault();form.requestSubmit()}};
    form.onsubmit=async event=>{
      event.preventDefault();if(save.disabled)return;
      save.disabled=toggle.disabled=true;status.textContent='保存中…';
      try{
        const values=collect();
        form.inert=true;
        if(file){
          if(file.size>8*1024*1024)throw new Error('封面图片超过 8 MB');
          const url=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file);});
          const media=await api('/api/media',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data_base64:url.split(',')[1],mime:file.type})});
          values.cover=inputs.cover.value=media.path;showCover(null);
        }
        const result=await api('/api/research'+(r.id?'/'+encodeURIComponent(r.id):''),{method:r.id?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(values)});
        if(!isStale(token))location.hash=researchEntryHref(result.resource);
      }catch(error){status.textContent=error.message;form.inert=false;save.disabled=toggle.disabled=false;}
    };
  }
}
