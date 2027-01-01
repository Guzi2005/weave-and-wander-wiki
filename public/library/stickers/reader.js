import {compactTags} from '../title-tags.js';
import {albumBook,albumPage,albumKey,world,lane,early,stickerBooks,plateLabel} from './books.js';
import {paperDollsHref,imageLibraryHref,paperIpHref} from '../image-navigation.js';
import {series,albumPlates,byId,pageHref,people,players,wearable,movable,pieceKind,fitting,wearers} from './plates.js';
import {currentPage,scene,photoScene,placed,worn,related,playPiece,enterPlay,readShelf} from './model.js';
import {tile,sheet} from './paint.js';
import {coveredScan} from './covers.js';
import {plateBubble} from './plate-bubble.js';
import {pieceNoteStrips,pageInstructionStrip,renderCaptions,drawCaption,noteSize} from './caption.js';
import {gameMarkup,dressingRoom} from './game.js';
import {projectRoom} from './fold-room.js';
import {backdrop,photograph,roomLibrary} from './scenery.js';
import {loadFurniture} from './furniture.js';
import {sets,sceneGroups,libraryPlate,pressPlate,kitchenPlate,cambridgePlate} from './backdrops.js';
import {breadcrumbHTML} from '../breadcrumb.js';
import {lineIcon} from '../line-icons.js';
import {silhouette,clearance,outlinePoint} from '../relation-outline.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isJournal=album=>album.unit==='页';
export function albumCitation(album,page){
  if(album.sheets)return esc(album.artist)+', <cite>'+esc(album.ip)+'</cite> · Whitman Publishing Company, 1934 · '+
    '<a href="'+albumBook(album)+'">第 900 号 · '+albumPage(album,page)+'</a>';
  if(page.sources)return '<cite>'+esc(page.original)+'</cite> · '+(album.artist?esc(album.artist)+' · ':'')+
    page.sources.map(s=>'<a href="#/asset/'+s.id+'">'+esc(s.title)+'</a>').join(' · ');
  if(page.sourceId)return '<cite>'+esc(page.original)+'</cite> · '+esc(album.artist?album.artist+' · '+album.stamp:album.ip)+
    ' · <a href="#/asset/'+page.sourceId+'">'+esc(albumPage(album,page))+'</a>';
  if(album.museum)return '<cite>'+esc(page.title)+'</cite>，'+esc(page.date)+'，柏林欧洲文化博物馆藏，<span class="sb-locator">'+esc(page.accession)+'</span>。';
  const book=stickerBooks.find(b=>b.id===album.bookId);
  const title='<cite>'+esc(book.bookTitles.foreign)+'</cite>';
  const publication=isJournal(album)
    ? '“'+esc(page.original)+',” '+title+', '+album.stamp
    : title+' ('+esc(book.source.place)+': '+esc(series.publisher)+', '+book.source.year+')';
  return esc(album.artist)+', '+publication+', <span class="sb-locator">'+esc(albumPage(album,page))+'.</span>';
}

let visiting=false;
function startVisit(root,album,canEdit){
  const banner=root.querySelector('.sb-warning');
  const label=banner.querySelector('span'),generic=label.textContent;
  let timer;
  const dismiss=()=>{banner.hidden=true};
  banner.querySelector('button').onclick=dismiss;
  function leave(){
    if(location.hash.split('?')[0]===album.href)return;
    visiting=false;clearTimeout(timer);window.removeEventListener('hashchange',leave);
  }
  window.addEventListener('hashchange',leave);
  return page=>{
    clearTimeout(timer);dismiss();
    if(!page.contentWarning&&(visiting||!album.historical))return;
    visiting=!!album.historical;
    label.textContent=page.contentWarning?page.contentWarning+(canEdit?' 切换整理工具可能显示原图。':''):generic;
    banner.hidden=false;
    timer=setTimeout(dismiss,8000);
  };
}
export async function openAlbum({view,api,params,album=world,canEdit,isStale,token}){
  if(!document.getElementById('sticker-book-style')){
    const css=document.createElement('link');
    css.rel='stylesheet';css.href=new URL('./reader.css',import.meta.url).href;css.id='sticker-book-style';document.head.append(css);
  }
  const plates=albumPlates(album),bookHref=albumBook(album),storeKey=albumKey(album);
  const shelf=readShelf(storeKey);
  const base=plates.find(p=>p.id===(params.get('plate')||shelf.last))||plates[0];
  const room=roomLibrary();
  let rows=await api('/api/section-edits',{cache:'no-store'}).catch(()=>null);
  if(isStale(token))return;
  const volume=plates.map(p=>{
    try{return currentPage(p,rows)}catch{rows=null;return p}
  });
  let page=volume[plates.indexOf(base)];
  const root=document.createElement('article');root.className='sb-reader';
  const q=selector=>root.querySelector(selector);
  const btn=(key,label,icon='')=>'<button type="button" data-cmd="'+key+'">'+(icon?lineIcon(icon):'')+label+'</button>';
  const trail=page.sourceId?
    breadcrumbHTML(['服饰图鉴','#/assets'],['影像',imageLibraryHref],['纸偶',paperDollsHref],[album.ip,bookHref],'换装'):
    album.museum?
    breadcrumbHTML(['服饰图鉴','#/assets'],['影像',imageLibraryHref],['纸偶',paperDollsHref],[page.title,paperIpHref(page.id)],'换装'):
    breadcrumbHTML(['研究资料','#/research'],['图书与文献','#/research/books'],[album.book,bookHref,true],album.title);
  root.innerHTML=trail+
    '<div class="sb-warning" role="status" hidden><span>历史图版　画面和原文保留了当时的表达，部分称谓或描绘今天可能令人不适。</span><button aria-label="关闭提示">×</button></div>'+
    '<div class="sb-heading"><div><h1>'+album.ip+' <em>'+album.title+'</em></h1><small>'+page.original+'</small></div>'+
    '<div class="sb-actions">'+btn('play','继续换装','hanger')+btn('read','看图版','book-2')+btn('graph','知识图谱','nodes')+
    btn('album','我的贴纸册','images')+(canEdit&&rows?btn('edit','整理台','pencil'):'')+'</div></div>'+
    gameMarkup(page,btn)+
    '<nav class="sb-nav" aria-label="翻阅图版">'+plates.map(p=>'<a href="'+pageHref(p)+'&view=read" '+(page.id===p.id?'aria-current="page"':'')+'>'+plateLabel(p)+'</a>').join('')+'</nav>'+
    '<div class="sb-main" hidden><div class="sb-book">'+
    '<div class="sb-scan"><canvas aria-label="点击贴纸或图注，查看释读"></canvas><div class="sb-targets"></div></div>'+
    '<figure class="sb-page-note" hidden><figcaption></figcaption><button type="button"><canvas></canvas></button></figure>'+
    (page.notice?'<figure class="sb-page-note sb-notice" hidden><figcaption></figcaption><button type="button"><canvas></canvas></button></figure>':'')+'</div>'+
    '<div class="sb-bubble" role="dialog" popover="manual"><div class="sb-information"></div></div></div>'+
    '<div class="sb-graph" hidden></div><div class="sb-bottom"><span></span><output role="status"></output></div><dialog class="sb-dialog"></dialog>';
  root.dataset.mode='loading';view.replaceChildren(root);
  const warn=startVisit(root,album,canEdit&&rows);
  const scan=q('.sb-scan canvas'),dialog=q('dialog');
  const pageNote=q('.sb-page-note'),notice=q('.sb-notice');
  let state,mode,img,original,selected;
  const tell=text=>{q('output').textContent=text};
  if(!rows)tell('未能读取最新校订，显示随站图版。');
  function save(albumChanged=false){
    try{
      const data=readShelf(storeKey);data.last=page.id;data.pages[page.id]=state;
      if(albumChanged===true)data.album=shelf.album;else shelf.album=data.album;
      data.fold=shelf.fold;localStorage.setItem(storeKey,JSON.stringify(data));return true;
    }catch{tell('浏览器无法保存，请检查本机存储空间。');return false}
  }
  function openDialog(title,markup){
    dialog.innerHTML='<header><h2>'+esc(title)+'</h2><button type="button" aria-label="关闭">×</button></header>'+markup;
    dialog.querySelector('button').onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.replaceChildren();dialog.showModal();
  }
  const action=(name,fn)=>{q('[data-cmd="'+name+'"]').onclick=fn};
  function drawPageNote(){
    drawStrip(pageNote,pageInstructionStrip(page));
    if(notice)drawStrip(notice,{label:page.noticeLabel,boxes:[page.notice]});
  }
  function drawStrip(figure,strip){
    const canvas=figure.querySelector('canvas'),button=figure.querySelector('button');
    if(mode!=='read'||!strip){
      figure.hidden=true;delete figure.dataset.page;
      canvas.width=canvas.height=0;
      button.onclick=null;
      return;
    }
    const {boxes,label}=strip;
    figure.hidden=false;figure.dataset.page=page.id;
    figure.querySelector('figcaption').textContent=label;
    button.title='放大'+label;button.setAttribute('aria-label',button.title);
    drawCaption(canvas,img,boxes,{minHeight:40,minWidth:420,max:3});
    button.onclick=()=>{
      openDialog(label,'<div class="sb-zoom sb-page-note-zoom"><canvas aria-label="'+esc(label)+'"></canvas></div>');
      const {height}=noteSize(boxes);
      drawCaption(q('.sb-page-note-zoom canvas'),img,boxes,{scale:Math.max(2,Math.min(4,140/Math.max(height,1)))});
    };
  }
  action('index',()=>{
    const grid='<div class="sb-grid">'+volume.map(p=>'<a href="'+pageHref(p)+'">'+
      (p.covers?.length?'<canvas></canvas>':'<img src="'+p.src+'" alt="">')+
      plateLabel(p)+compactTags([album.title,albumPage(album,p)])+'</a>').join('')+'</div>';
    const source=album.sheets?
      '<a href="'+bookHref+'">'+esc(album.book)+'</a> · '+esc(album.artist)+' · '+album.stamp+
      '<div class="sb-grid">'+album.sheets.map(s=>'<a href="#/asset/'+s.id+'"><img src="'+s.src+'" alt="">'+esc(s.title)+'</a>').join('')+
      '</div><dl><dt>合版说明</dt><dd>按站内顺序合排，六位女孩共用衣橱。衣帽按原印国名、编号和版型配对，人物没有指定衣装。</dd>':
      page.sources?grid+'<dl>'+page.sources.map(s=>'<dt>图版资料</dt><dd><a href="#/asset/'+s.id+'">'+esc(s.title)+
        '</a> · <a href="'+s.url+'" target="_blank" rel="noreferrer">Pinterest</a></dd>').join(''):
      page.sourceId?
      grid+'<dl><dt>图版资料</dt><dd><a href="#/asset/'+page.sourceId+'">'+esc(page.original)+'</a></dd>'+
      '<dt>来源</dt><dd><a href="'+page.source+'" target="_blank" rel="noreferrer">'+esc(page.credit)+' · '+esc(albumPage(album,page))+'</a></dd>'+
      (page.pencil?'<dt>手写改题</dt><dd>'+esc(page.pencil)+'</dd>':''):
      album.museum?
      grid+'<dl><dt>馆藏图像</dt><dd><a href="#/asset/'+page.recordId+'">'+page.title+' · '+page.accession+'</a></dd>'+
      '<dt>图像署名</dt><dd>Staatliche Museen zu Berlin, Museum Europäischer Kulturen</dd>'+
      (page.id==='hans-lutz'?'<dt>纸偶</dt><dd><a href="https://search.smb.museum/object/obj-549324" target="_blank" rel="noreferrer">馆方记录</a>称头背面用铅笔写着 Hans-Lutz，底偶穿白色内衣、白袜和白鞋。照片中绿衣遮住了底偶，换装沿用照片中可见的腿脚。</dd>':''):
      '<a href="'+bookHref+'">'+album.book+'</a><p lang="en">'+album.original+'</p>'+grid+
      '<dl><dt>绘者</dt><dd>'+album.artist+'</dd>'+
      '<dt>原刊</dt><dd><cite>'+(isJournal(album)?album.book.split(' · ')[0]:series.magazine)+'</cite>　'+album.stamp+'</dd>'+
      (album.model?'<dt>纸偶</dt><dd>'+album.model+'　<a href="#/asset/'+album.imageId+'">图版资料</a></dd>':'')+
      (isJournal(album)?'<dt>图版来源</dt><dd><a href="'+album.source+'" target="_blank" rel="noreferrer">原刊'+albumPage(album,page)+'</a>'+
        (album.scanUrl?'　<a href="'+album.scanUrl+'" target="_blank" rel="noreferrer">'+album.scanCredit+'</a>':'')+
        (album.key===lane.key?'，衣帽归属按姿势与版型推定。':album.key==='daisy'?'，黛西原为实体娃娃，试穿按原页服装插图配制。':'')+'</dd>':
      '<dt>收录本</dt><dd><cite>'+series.book+'</cite>　'+series.publisher+'，'+series.edition+' 年　ISBN '+series.isbn+'</dd>'+
      (album.key===early.key?'<dt>图版来源</dt><dd><a href="'+series.preview+'" target="_blank" rel="noreferrer">选本第 1–3 号图版</a>，按三张原题中的 Dingle Dell 合列。</dd>':
      '<dt>图版来源</dt><dd>日本、西班牙篇见 <a href="'+series.vdc+'" target="_blank" rel="noreferrer">Virtual Doll Convention</a>，'+
      '苏格兰篇见 <a href="'+series.scotland+'" target="_blank" rel="noreferrer">书页照片</a>，蒂罗尔、法国、荷兰、爱尔兰和圣诞篇据<a href="'+series.preview+'" target="_blank" rel="noreferrer">选本扫描页</a>整理，其余四篇由读者提供。</dd>')+
      '<dt>查阅</dt><dd><a href="'+series.record+'" target="_blank" rel="noopener">Open Library 书目</a>　'+
      '<a href="'+series.museum+'" target="_blank" rel="noopener">柏林欧洲文化博物馆藏本</a>　'+
      '<a href="'+series.archive+'" target="_blank" rel="noopener">Internet Archive 扫描本（访问受限）</a></dd>');
    openDialog(album.title,source+
      sceneGroups.map(group=>'<dt>'+group.title+'布景</dt><dd>'+group.credit+
        (group.source?'　<a href="'+group.source+'" target="_blank" rel="noreferrer">馆方图解</a>':'')+'<br>'+
        group.prints.map(set=>'<a href="'+set.url+'" target="_blank" rel="noreferrer">'+(set.label.includes(set.title)?set.label:set.title.includes(set.label)?set.title:set.title+' · '+set.label)+'</a>').join('<br>')+
        '</dd>').join('')+'</dl>');
    dialog.querySelectorAll('.sb-grid a').forEach((a,i)=>{
      a.onclick=()=>dialog.close();
      const canvas=a.querySelector('canvas');
      if(!canvas)return;
      const plate=volume[i],raw=new Image();
      canvas.width=320;canvas.height=Math.round(320*plate.height/plate.width);
      raw.onload=()=>canvas.getContext('2d').drawImage(coveredScan(plate,raw),0,0,canvas.width,canvas.height);
      raw.src=plate.src;
    });
  });
  action('guide',()=>{
    const group=q('.sb-furniture-guide select').value;
    if(group==='kitchen'){
      openDialog('The House That Glue Built · The kitchen',
        '<a href="'+kitchenPlate+'" target="_blank" rel="noreferrer">Winterthur Library · 1905 · 已粘贴本 · Ashley Vernon（2026）第 13 页图 2 ↗</a>'+
        '<img class="sb-guide" src="/library/stickers/glue-kitchen.webp" alt="The kitchen · 已粘贴本原页">');
      return;
    }
    if(group==='cambridge'){
      openDialog('The Doll’s House That Glue Built · The Nursery',
        '<a href="'+cambridgePlate+'" target="_blank" rel="noreferrer">Cambridge University Library · 1912.14.12 · Wei-Ning Chen（2014）第 156 页图 4.7、4.8 ↗</a>'+
        '<img class="sb-guide" src="/library/stickers/scene-glue-cambridge.webp" alt="The Nursery">'+
        '<img class="sb-guide" src="/library/stickers/glue-cambridge.webp" alt="儿童房家具原页，右下角为陈设示意">');
      return;
    }
    if(group==='nursery'){
      openDialog('The House That Glue Built · Page of nursery furnishings',
        '<a href="https://www.ephemerasociety.org/wp-content/uploads/2022/05/Ephemera-Journal-Vol-22-Issue-3.pdf#page=4" target="_blank" rel="noreferrer">Winterthur Library · The Ephemera Journal 第 22 卷第 3 期，第 4 页图 2 ↗</a>'+
        '<img class="sb-guide" src="/library/stickers/glue-nursery.webp" alt="儿童房家具图版，右下角为陈设示意">'+
        '<a href="'+pressPlate+'" target="_blank" rel="noreferrer">1905-04-02 · Ohio State University · SFACA · SFS44-6-1 · 剪报局部 ↗</a>'+
        '<img class="sb-guide" src="/library/stickers/glue-press.webp" alt="The House That Glue Built · 1905-04-02 · 原报局部，含秋千旁的玩偶">');
      return;
    }
    openDialog('The Library and Furniture from “The House That Glue Built”',
      '<a href="'+libraryPlate+'" target="_blank" rel="noreferrer">What Shall We Do Now? · 1907 · 第 244 页对页 ↗</a>'+
      '<img class="sb-guide" src="/library/stickers/glue-plate.webp" alt="书房与家具原页，右下角为陈设示意">');
  });
  const game=dressingRoom({root,action,use,focus,render,
    get:()=>({img,page,state,room,volume,readPages:()=>readShelf(storeKey).pages,fold:shelf.fold!==false}),
    restore:next=>{
      state=scene(page,next);
      focus(byId(page,state.looks[state.actor].outfit)||byId(page,state.actor));
    }
  });
  const bubble=plateBubble({scan,info:q('.sb-bubble'),information,
    mark:p=>sheet(scan,img,page,state,p,true),select:p=>{select(p);save()}});
  function select(p){
    selected=p;
    if(p.kind==='person')state.actor=p.id;
    else if(wearable(p)&&!fitting(p,state.actor))state.actor=wearers(page,p)[0].id;
  }
  function focus(p){select(p);render()}
  function use(p,position,target){
    mode='play';
    playPiece(page,state,p,position,target);
    if(!p.furniture)selected=p;
    render();
  }
  function information(p){
    const used=wearable(p)?worn(state,p):placed(state,p.id),info=q('.sb-information');
    const label=movable(p)?(used?'收回'+(p.toy||p.pet?pieceKind(p):'道具'):'加入布景'):used?'放回图版':p.kind==='faceplate'?'换头像':p.kind==='head'?'戴上':'穿上';
    const usable=movable(p)||wearable(p);
    const raw=[...new Set([p.caption,p.instruction].filter(Boolean))].join(' · ');
    const box=p.instructionNote||p.note,strips=pieceNoteStrips(p);
    info.innerHTML='<button type="button" data-close aria-label="关闭图注">'+lineIcon('x')+'</button>'+
      '<div class="sb-kicker">'+pieceKind(p)+(p.sheetId?'　·　<a href="#/asset/'+p.sheetId+'">原图版</a>':p.owner?'　·　'+esc(byId(page,p.owner).name):'')+(p.inferred?'　·　按版型推定':'')+'</div>'+
      (wearable(p)&&(p.fits||p.skipOwner)?'<small>可穿戴　'+wearers(page,p).map(d=>esc(d.name)).join('、')+'</small>':'')+
      '<h2>'+esc(p.name)+'</h2>'+(strips.length?'<div class="sb-captions"></div>':'')+(raw?'<p lang="en">'+esc(raw)+'</p>':'')+
      (p.translation?'<p>'+esc(p.translation)+'</p>':'')+
      '<div class="sb-commands">'+(usable?btn('use',label):'')+btn('zoom','放大图版')+
      (p.tabs.length?'<label class="sb-fold"><input data-fold type="checkbox" '+(shelf.fold===false?'':'checked')+'> 折耳动画</label>':'')+'</div>';
    if(strips.length)renderCaptions(info.querySelector('.sb-captions'),img,strips);
    if(usable)action('use',()=>game.wear(p));
    if(q('[data-fold]'))q('[data-fold]').onchange=e=>{shelf.fold=e.target.checked;save()};
    action('zoom',()=>{
      openDialog(plateLabel(page),'<div class="sb-zoom"><canvas aria-label="'+esc(plateLabel(page))+'"></canvas></div>');
      const zoom=q('.sb-zoom'),[x,y,w,h]=box||p.box;
      const canvas=zoom.firstChild;
      const scan=page.covers?.length?img:original;
      canvas.width=scan.width;canvas.height=scan.height;
      canvas.getContext('2d').drawImage(scan,0,0);
      zoom.scrollTo((x+w/2)*scan.width/page.width-zoom.clientWidth/2,(y+h/2)*scan.height/page.height-zoom.clientHeight/2);
    });
  }
  function thumb(p,parent,activate){
    const b=document.createElement('button');b.type='button';b.dataset.item=p.id;b.title=p.name;b.setAttribute('aria-label',p.name);
    b.setAttribute('aria-pressed',selected?.id===p.id);
    b.innerHTML='<canvas></canvas><span>'+esc(p.name)+'</span>';
    tile(b.firstChild,img,p);
    b.onclick=activate;
    parent.append(b);return b;
  }
  let lines,graphSheet;
  function graph(){
    const host=q('.sb-graph'),doll=byId(page,state.actor);
    host.innerHTML='<div class="sb-graph-tools">'+people(page).map(a=>'<button data-doll="'+a.id+'" aria-pressed="'+(a===doll)+'">'+esc(a.name)+'</button>').join('')+
      '<a href="#/relations?focus='+encodeURIComponent(pageHref(page,doll))+'">全站图谱 ↗</a></div><div class="sb-orbit"><svg width="100%" height="100%" aria-hidden="true"></svg></div><div class="sb-key">实线　穿戴贴片　 ·　 虚线　布景道具</div><div class="sb-evidence"></div>';
    for(const b of host.querySelectorAll('[data-doll]'))b.onclick=()=>focus(byId(page,b.dataset.doll));
    const orbit=q('.sb-orbit');
    let parts=related(page,doll);
    if(album.sheets){
      const partsFor=id=>related(page,doll).filter(p=>p.sheetId===id);
      const available=album.sheets.filter(s=>partsFor(s.id).length);
      const filter=document.createElement('select');
      filter.setAttribute('aria-label','按原图版查看贴片');
      for(const s of available)filter.add(new Option(s.title,s.id));
      const active=available.find(s=>s.id===selected.sheetId)||available.find(s=>s.id===graphSheet)||available[0];
      if(active){
        graphSheet=filter.value=active.id;
        filter.onchange=()=>focus(partsFor(filter.value)[0]);
        q('.sb-graph-tools').prepend(filter);
        parts=partsFor(graphSheet);
      }
    }
    orbit.style.setProperty('--count',parts.length);orbit.toggleAttribute('data-many',parts.length>=8);
    orbit.toggleAttribute('data-dense',parts.length>=11);
    const points=[];
    const node=(p,x,y)=>{
      const b=thumb(p,orbit,()=>focus(p));
      Object.assign(b.style,{left:x+'%',top:y+'%'});
      const canvas=b.firstChild;
      const n={canvas,mag:1,mask:silhouette(canvas)};
      points.push(n);
      if(p===doll)b.className='sb-centre';
      else{
        const line=document.createElementNS('http://www.w3.org/2000/svg','line');
        n.line=line;
        if(p===selected)line.classList.add('sb-chosen');
        if(p.kind==='prop')line.setAttribute('stroke-dasharray','4 5');
        orbit.firstChild.append(line);
      }
    };
    node(doll,50,50);
    parts.forEach((p,i)=>{
      const a=(i+(parts.length>=8?0:.5))*2*Math.PI/parts.length;
      const radius=parts.length>=11?40:37;
      node(p,50-radius*Math.sin(a),50-radius*Math.cos(a));
    });
    // Match the site graph's alpha-based line endpoints, including when a
    // tall paper doll is shown inside a wider, transparent button.
    lines=new ResizeObserver(()=>{
      const rect=orbit.getBoundingClientRect();
      if(!rect.width)return;
      for(const n of points){
        const c=n.canvas,r=c.getBoundingClientRect();
        n.px=r.left+r.width/2-rect.left;n.py=r.top+r.height/2-rect.top;
        n.r=Math.max(c.width,c.height)*Math.min(r.width/c.width,r.height/c.height)/2;
      }
      const centre=points[0],a=outlinePoint(centre);
      for(const n of points.slice(1)){
        const b=outlinePoint(n),dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
        const u=dx/len,v=dy/len,start=clearance(centre,u,v)+5,end=clearance(n,-u,-v)+5;
        for(const [k,val] of Object.entries({x1:a.x+u*start,y1:a.y+v*start,x2:b.x-u*end,y2:b.y-v*end}))n.line.setAttribute(k,val);
      }
    });
    lines.observe(orbit);
    const p=selected,strips=pieceNoteStrips(p),info=q('.sb-evidence');
    info.innerHTML=(strips.length?'<div class="sb-captions"></div>':'')+'<div><strong>'+esc(p.name)+'</strong>'+compactTags([pieceKind(p)+(p.inferred?'（推定）':'')])+'<p lang="en">'+esc(p.instruction||p.caption)+'</p></div>'+btn('locate','定位图版');
    if(strips.length)renderCaptions(info.querySelector('.sb-captions'),img,strips);
    action('locate',()=>{mode='read';render();bubble.reveal(selected)});
  }

  function render(){
    lines?.disconnect();
    bubble.close();
    if(mode==='play'&&root.dataset.mode!=='play'){
      if(params.has('piece')||params.has('view'))history.replaceState(history.state,'',pageHref(page));
      if(matchMedia('(orientation:landscape) and (max-height:545px)').matches)
        requestAnimationFrame(()=>q('.sb-game').scrollIntoView({block:'center'}));
    }
    const oldFocus=root.contains(document.activeElement)&&document.activeElement.dataset.item;
    root.dataset.mode=mode;
    for(const key of ['play','read','graph'])q('[data-cmd="'+key+'"]').setAttribute('aria-pressed',mode===key);
    q('.sb-game').hidden=mode!=='play';
    q('.sb-main').hidden=mode!=='read';q('.sb-nav').hidden=mode!=='read';
    q('.sb-graph').hidden=mode!=='graph';
    drawPageNote();
    if(mode!=='play')game.dismiss();
    if(mode==='play'){enterPlay(page,state);game.draw()}
    if(mode==='graph')graph();
    if(mode==='read')bubble.reset(page);
    if(oldFocus)root.querySelector('[data-item="'+oldFocus+'"]:not([hidden] *)')?.focus({preventScroll:true});
    save();
  }
  for(const key of ['play','read','graph'])action(key,()=>{
    mode=key;
    render();
  });
  action('save',()=>{
    const now=new Date();
    const entry={page:page.id,state:structuredClone(state),view:game.photoView(),title:page.recordId?page.title:plateLabel(page)+' · '+state.cast.map(id=>byId(page,id).name).join('、'),
      date:new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)};
    shelf.album.unshift(entry);
    const saved=save(true);
    if(!saved)shelf.album.shift();
    openDialog(saved?'已收进本机贴纸册':'本机未能保存，请下载照片',
      '<div class="sb-photo"><canvas aria-label="换装纪念照"></canvas>'+
      '<div><input aria-label="照片题签" maxlength="50" value="'+esc(entry.title)+'"><time>'+entry.date+'</time></div></div>'+
      '<div class="sb-actions"><a download>'+lineIcon('download')+'下载照片</a>'+btn('again','继续换装')+'</div>');
    const photo=q('.sb-photo canvas'),download=q('.sb-dialog a'),name=q('.sb-photo input');
    photograph(photo,q('.sb-land'),img,page,state,entry.view);
    download.href=photo.toDataURL('image/png');
    download.download=entry.title+'.png';
    name.onchange=()=>{
      entry.title=name.value.trim()||entry.title;name.value=entry.title;
      download.download=entry.title+'.png';
      if(saved&&!save(true))q('.sb-dialog h2').textContent='题签未保存，请检查本机存储空间。';
    };
    action('again',()=>dialog.close());
  });
  action('album',()=>{
    openDialog('我的贴纸册',shelf.album.length?'<div class="sb-grid"></div>':'<p>换好衣服、摆好道具后，点「拍照」就能把纪念照留在这里。</p>');
    const backgrounds=new Map();
    for(const entry of shelf.album){
      const source=volume.find(p=>p.id===entry.page);
      if(!source)continue;
      const saved=photoScene(source,entry.state);
      const card=document.createElement('div');
      card.innerHTML='<button><canvas></canvas><strong>'+esc(entry.title)+'</strong><small>'+esc(entry.date)+'</small></button><button>移除</button>';
      const photo=new Image();
      const scenery=Promise.all([room.load(saved.background),loadFurniture(saved)]).catch(()=>false);
      card.firstChild.disabled=true;
      photo.onload=async()=>{
        if(!await scenery){card.querySelector('small').textContent='布景或家具未能加载，请重新打开贴纸册。';return}
        if(!card.isConnected)return;
        card.firstChild.disabled=false;
        const key=source.id+'-'+saved.background;
        let bg=backgrounds.get(key);
        if(saved.folded&&entry.view&&room.images.has(saved.background)){
          bg=document.createElement('canvas');
          projectRoom(bg,room.images.get(saved.background),saved.background,saved.yaw,entry.view);
        }else if(!bg){
          bg=document.createElement('canvas');backdrop(bg,source.id,saved.background,room);backgrounds.set(key,bg);
        }
        const large=document.createElement('canvas'),thumb=card.querySelector('canvas');
        photograph(large,bg,coveredScan(source,photo),source,saved,entry.view);
        thumb.width=400;thumb.height=Math.round(400*large.height/large.width);
        thumb.getContext('2d').drawImage(large,0,0,thumb.width,thumb.height);
      };
      photo.src=source.src;
      card.firstChild.onclick=()=>{
        dialog.close();
        if(page.id===source.id){game.remember();game.dismiss();state=saved;mode='play';focus(byId(page,saved.actor))}
        else{
          const data=readShelf(storeKey);data.pages[source.id]=saved;
          try{localStorage.setItem(storeKey,JSON.stringify(data));location.hash=pageHref(source)}catch{tell('无法切换图版，请检查本机存储空间。')}
        }
      };
      card.lastChild.onclick=()=>{
        if(!confirm('从本机贴纸册移除这页搭配？'))return;
        shelf.album.splice(shelf.album.indexOf(entry),1);card.remove();save(true);
      };
      q('.sb-grid').append(card);
    }
  });
  if(canEdit&&rows)action('edit',async()=>{
    const {editPlate}=await import('./editor.js');
    const index=volume.indexOf(page);
    editPlate(page,original,selected,api,async next=>{
      const fresh=new Image();fresh.src=next.src;await fresh.decode();
      const previous=volume[index];volume[index]=next;
      if(page!==previous)return;
      original=fresh;img=coveredScan(next,fresh);page=next;state=scene(page,state);game.turnPage(page);focus(byId(page,selected.id));
    },state);
  });
  let turning=0;
  async function showPlate(next,query){
    const turn=++turning;
    const nextState=scene(next,readShelf(storeKey).pages[next.id]);
    const fresh=new Image();fresh.src=next.src;
    const outdated=()=>turn!==turning||isStale(token)||!root.isConnected;
    try{
      await Promise.all([fresh.decode(),room.load(nextState.background),loadFurniture(nextState)]);
    }catch{
      if(!outdated()){
        if(img)history.replaceState(history.state,'',pageHref(page)+(mode==='read'?'&view=read':''));
        tell('图版未能加载，请重试。');
      }
      return false;
    }
    if(outdated())return false;
    if(dialog.open)dialog.close();
    bubble.close();
    page=next;params=query;original=fresh;img=coveredScan(page,fresh);warn(page);
    if(rows)tell('');
    const read=document.fullscreenElement!==root&&(params.get('view')==='read'||(params.has('piece')&&params.get('view')!=='play'));
    mode=read?'read':'play';
    state=nextState;
    if(sets.some(set=>set.id===state.background)&&!room.images.has(state.background)){state.background='paper';delete state.folded;delete state.yaw}
    const requested=byId(page,params.get('piece'));
    selected=requested||byId(page,state.looks[state.actor].outfit)||byId(page,state.actor);
    const companion=!read&&(requested?.toy||requested?.pet);
    if(companion){
      const actors=players(page);
      state.actor=(actors.find(p=>p.id===selected.owner)||actors[0]).id;
    }else select(selected);
    if(!read&&requested&&album.sheets&&wearable(requested))playPiece(page,state,requested,[0,0],state.actor);
    if(!requested&&read)selected=byId(page,state.looks[state.actor].outfit)||page.pieces.find(p=>fitting(p,state.actor))||selected;
    root.dataset.page=page.id;
    root.toggleAttribute('data-spread',!!page.end);
    document.title=plateLabel(page)+' · W&W Wiki';
    if(album.museum){
      const ip=q('.rm-breadcrumb a:last-of-type');
      ip.href=paperIpHref(page.id);
      ip.textContent=page.title;
    }
    q('.sb-heading small').textContent=page.recordId?page.title+' · '+page.date:page.original;
    q('.sb-bottom > span').innerHTML=albumCitation(album,page);
    q('.sb-nav').querySelectorAll('a').forEach((a,i)=>{
      if(plates[i].id===page.id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    });
    q('.sb-book').scrollLeft=0;
    game.turnPage(page);
    if(companion)game.showCompanion(selected);
    else render();
    if(read&&requested)bubble.reveal(selected);
    return true;
  }
  root.turnTo=hash=>{
    const [path,search]=hash.split('?');
    if(path!==album.href||isStale(token))return;
    const query=new URLSearchParams(search);
    const id=query.get('plate')||readShelf(storeKey).last;
    return showPlate(volume.find(p=>p.id===id)||volume[0],query);
  };
  await showPlate(page,params);
}
