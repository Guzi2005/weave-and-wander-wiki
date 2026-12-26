import {bookHref} from './books.js';
import {collection,series,bookPlates as plates,rootHref,byId,pageHref,people,wearable,movable,kindNames} from './plates.js';
import {currentPage,scene,photoScene,placed,related,playPiece,enterPlay,readShelf,storeKey} from './model.js';
import {tile,pick,sheet} from './paint.js';
import {gameMarkup,dressingRoom} from './game.js';
import {backdrop,photograph,loadRoom} from './scenery.js';
import {breadcrumbHTML} from '../breadcrumb.js';
import {lineIcon} from '../line-icons.js';
import {silhouette,clearance,outlinePoint} from '../relation-outline.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const point=(c,e)=>{
  const r=c.getBoundingClientRect();
  return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height];
};
let visiting=false;
function startVisit(root){
  if(visiting||!collection.historical)return;
  visiting=true;
  const banner=root.querySelector('.sb-warning');
  banner.hidden=false;
  const dismiss=()=>{banner.hidden=true};
  banner.querySelector('button').onclick=dismiss;
  const timer=setTimeout(dismiss,8000);
  function leave(){
    if(location.hash.split('?')[0]===rootHref)return;
    visiting=false;clearTimeout(timer);window.removeEventListener('hashchange',leave);
  }
  window.addEventListener('hashchange',leave);
}
export async function openAlbum({view,api,params,canEdit,isStale,token}){
  if(!document.getElementById('sticker-book-style')){
    const css=document.createElement('link');
    css.rel='stylesheet';css.href=new URL('./reader.css',import.meta.url).href;css.id='sticker-book-style';document.head.append(css);
  }
  const shelf=readShelf();
  const base=plates.find(p=>p.id===(params.get('plate')||shelf.last))||plates[0];
  const roomReady=loadRoom();
  let rows=await api('/api/section-edits',{cache:'no-store'}).catch(()=>null);
  if(isStale(token))return;
  const volume=plates.map(p=>{
    try{return currentPage(p,rows)}catch{rows=null;return p}
  });
  const idx=plates.indexOf(base);
  let page=volume[idx];
  const root=document.createElement('article');root.className='sb-reader';
  const q=selector=>root.querySelector(selector);
  const btn=(key,label,icon='')=>'<button type="button" data-cmd="'+key+'">'+(icon?lineIcon(icon):'')+label+'</button>';
  root.innerHTML=breadcrumbHTML(['研究资料','#/research'],['图书与文献','#/research/books'],[series.book,bookHref,true],'环球旅行')+
    '<div class="sb-warning" role="status" hidden><span>历史图版　画面和原文保留了当时的表达，部分称谓或描绘今天可能令人不适。</span><button aria-label="关闭提示">×</button></div>'+
    '<div class="sb-heading"><div><h1>Dolly Dingle <em>环球旅行</em></h1><small lang="en">'+page.original+'</small></div>'+
    '<div class="sb-actions">'+btn('play','继续换装','hanger')+btn('read','看图版','book-2')+btn('graph','知识图谱','nodes')+
    btn('album','我的贴纸册','images')+(canEdit&&rows?btn('edit','整理台','pencil'):'')+'</div></div>'+
    gameMarkup(page,btn)+
    '<nav class="sb-nav" aria-label="翻阅图版">'+plates.map(p=>'<a href="'+pageHref(p)+'&view=read" '+(page.id===p.id?'aria-current="page"':'')+'>'+p.title+'篇</a>').join('')+'</nav>'+
    '<div class="sb-main" hidden><div class="sb-book">'+
    '<div class="sb-scan"><canvas aria-label="点击贴纸或图注，查看释读"></canvas></div></div>'+
    '<aside class="sb-notes"><div class="sb-information" aria-live="polite"></div><div class="sb-tray"></div></aside></div>'+
    '<div class="sb-graph" hidden></div><div class="sb-bottom"><span>Grace G. Drayton　·　图版 '+base.number+
    (base.source?'　·　<a href="'+base.source+'" target="_blank" rel="noreferrer">'+base.credit+'</a>':'')+
    '</span><output role="status"></output></div><dialog class="sb-dialog"></dialog>';
  root.dataset.mode='loading';view.replaceChildren(root);
  startVisit(root);
  document.title='贴纸书 · '+page.title+'篇 · W&W Wiki';
  const scan=q('.sb-scan canvas'),dialog=q('dialog');
  const read=params.get('view')==='read'||(params.has('piece')&&params.get('view')!=='play');
  let state=scene(page,shelf.pages[page.id]),mode=read?'read':'play',img=new Image(),hover=null;
  let selected=byId(page,params.get('piece'))||byId(page,state.looks[state.actor].outfit)||byId(page,state.actor);
  if(selected?.kind==='person')state.actor=selected.id;
  else if(selected?.owner)state.actor=selected.owner;
  if(!params.get('piece')&&mode==='read')selected=byId(page,state.looks[state.actor].outfit)||page.pieces.find(p=>p.owner===state.actor&&wearable(p))||selected;
  const tell=text=>{q('output').textContent=text};
  if(!rows)tell('未能读取最新校订，显示随站图版。');
  function save(albumChanged=false){
    try{
      const data=readShelf();data.last=page.id;data.pages[page.id]=state;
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
  action('index',()=>{
    openDialog(collection.title,'<a href="'+bookHref+'">'+series.book+' · 全书目录</a><p lang="en">'+collection.original+'</p>'+
      '<div class="sb-grid">'+volume.map(p=>'<a href="'+pageHref(p)+'"><img src="'+p.src+'" alt="">'+p.title+'篇'+' · 图版 '+p.number+'</a>').join('')+'</div>'+
      '<dl><dt>绘者</dt><dd>'+collection.artist+'</dd>'+
      '<dt>原刊</dt><dd><cite>'+series.magazine+'</cite>　'+series.year+' 年连载</dd>'+
      '<dt>收录本</dt><dd><cite>'+series.book+'</cite>　'+series.publisher+'，'+series.edition+' 年　ISBN '+series.isbn+'</dd>'+
      '<dt>图版来源</dt><dd>日本、西班牙篇见 <a href="'+series.vdc+'" target="_blank" rel="noreferrer">Virtual Doll Convention</a>，'+
      '苏格兰篇据<a href="'+series.scotland+'" target="_blank" rel="noreferrer">书页照片</a>校正，其余四篇由读者提供。</dd>'+
      '<dt>查阅</dt><dd><a href="'+series.record+'" target="_blank" rel="noopener">Open Library 书目</a>　'+
      '<a href="'+series.museum+'" target="_blank" rel="noopener">柏林欧洲文化博物馆藏本</a>　'+
      '<a href="'+series.archive+'" target="_blank" rel="noopener">Internet Archive 扫描本（访问受限）</a></dd></dl>');
    dialog.querySelectorAll('.sb-grid a').forEach(a=>a.onclick=()=>dialog.close());
  });
  let room;
  const game=dressingRoom({root,action,use,focus,render,
    get:()=>({img,page,state,room,fold:shelf.fold!==false}),
    restore:next=>{
      state=next;
      focus(byId(page,state.looks[state.actor].outfit)||byId(page,state.actor));
    }
  });
  const mark=()=>sheet(scan,img,page,state,hover||selected,true);
  function focus(p){
    selected=p;hover=null;
    if(p.kind==='person')state.actor=p.id;
    else if(p.owner&&wearable(p))state.actor=p.owner;
    render();
  }
  function use(p,position){
    mode='play';
    playPiece(page,state,p,position);selected=p;hover=null;
    render();
  }
  function information(){
    const p=selected,used=placed(state,p.id),info=q('.sb-information');
    const label=movable(p)?(used?'收回道具':'加入布景'):used?'放回图版':p.kind==='head'?'戴上':'穿上';
    const usable=movable(p)||wearable(p);
    const raw=p.instruction&&p.caption&&!p.instructionNote?p.instruction:[p.caption,p.instruction].filter(Boolean).join(' · ');
    info.innerHTML='<div class="sb-kicker">'+(p.toy?'玩偶':kindNames[p.kind])+(p.owner?'　·　'+esc(byId(page,p.owner).name):'')+(p.inferred?'　·　按版型推定':'')+'</div>'+
      '<h2>'+esc(p.name)+'</h2>'+(raw?'<p lang="en">'+esc(raw)+'</p>':'')+
      (p.translation?'<p>'+esc(p.translation)+'</p>':'')+
      (p.tabs.length?'<label class="sb-fold"><input data-fold type="checkbox" '+(shelf.fold===false?'':'checked')+'> 折耳动画</label>':'')+
      (usable?btn('use',label):'')+(mode==='read'?btn('zoom','放大图版'):'');
    if(usable)action('use',()=>game.wear(p));
    if(q('[data-fold]'))q('[data-fold]').onchange=e=>{shelf.fold=e.target.checked;save()};
    if(mode==='read')action('zoom',()=>{
      openDialog(page.title+'篇','<div class="sb-zoom"><img src="'+esc(page.src)+'" alt="'+page.title+'篇"></div>');
      const zoom=q('.sb-zoom'),[x,y,w,h]=p.note||p.box;
      zoom.scrollTo(x+w/2-zoom.clientWidth/2,y+h/2-zoom.clientHeight/2);
    });
  }
  function thumb(p,parent,activate){
    const b=document.createElement('button');b.type='button';b.dataset.item=p.id;
    b.setAttribute('aria-pressed',selected?.id===p.id);
    b.innerHTML='<canvas></canvas><span>'+esc(p.name)+'</span>';
    tile(b.firstChild,img,p,10,mode==='read');
    b.onclick=activate;
    b.onpointerenter=()=>{if(mode==='read'){hover=p;mark()}};
    b.onpointerleave=()=>{if(mode==='read'){hover=null;mark()}};
    parent.append(b);return b;
  }
  let lines;
  function graph(){
    const host=q('.sb-graph'),doll=byId(page,state.actor);
    host.innerHTML='<div class="sb-graph-tools">'+people(page).map(a=>'<button data-doll="'+a.id+'" aria-pressed="'+(a===doll)+'">'+esc(a.name)+'</button>').join('')+
      '<a href="#/relations?focus='+encodeURIComponent(pageHref(page,doll))+'">全站图谱 ↗</a></div><div class="sb-orbit"><svg width="100%" height="100%" aria-hidden="true"></svg></div><div class="sb-key">实线　穿戴贴片　 ·　 虚线　布景道具</div><div class="sb-evidence"></div>';
    for(const b of host.querySelectorAll('[data-doll]'))b.onclick=()=>focus(byId(page,b.dataset.doll));
    const orbit=q('.sb-orbit'),parts=related(page,doll);
    orbit.style.setProperty('--count',parts.length);orbit.toggleAttribute('data-many',parts.length>=8);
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
      node(p,50-37*Math.sin(a),50-36*Math.cos(a));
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
    const p=selected,box=p.instructionNote||p.note,info=q('.sb-evidence');
    info.innerHTML=(box?'<canvas aria-label="原图注"></canvas>':'')+'<div><strong>'+esc(p.name)+' · '+kindNames[p.kind]+(p.inferred?'（推定）':'')+'</strong><p lang="en">'+esc(p.instruction||p.caption)+'</p></div>'+btn('locate','定位图版');
    if(box){const c=info.firstChild;c.width=box[2];c.height=box[3];c.getContext('2d').drawImage(img,...box,0,0,c.width,c.height)}
    action('locate',()=>{mode='read';render()});
  }

  function render(){
    lines?.disconnect();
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
    if(mode!=='play')game.dismiss();
    if(mode==='play'){enterPlay(page,state);game.draw()}
    if(mode==='graph')graph();
    if(mode==='read'){
      mark();information();
      const tray=q('.sb-tray');tray.replaceChildren();
      for(const [label,pieces] of [['纸偶与衣装',page.pieces.filter(p=>p.kind!=='prop')],['布景道具',page.pieces.filter(p=>p.kind==='prop')]]){
        const heading=document.createElement('h3');heading.textContent=label;tray.append(heading);
        const grid=document.createElement('div');tray.append(grid);
        for(const p of pieces){
          const b=thumb(p,grid,()=>focus(p));
          if(placed(state,p.id))b.classList.add('sb-used');
        }
      }
    }
    if(oldFocus)root.querySelector('[data-item="'+oldFocus+'"]:not([hidden] *)')?.focus({preventScroll:true});
    save();
  }
  for(const key of ['play','read','graph'])action(key,()=>{
    mode=key;hover=null;
    render();
  });
  const pieceAt=e=>pick(scan.getContext('2d'),page,...point(scan,e));
  scan.onclick=e=>{const p=pieceAt(e);if(p)focus(p)};
  scan.onpointermove=e=>{
    if(e.pointerType!=='mouse')return;
    const p=pieceAt(e);if(p!==hover){hover=p;mark()}
  };
  scan.onpointerleave=()=>{hover=null;mark()};
  action('save',()=>{
    const now=new Date();
    const entry={page:page.id,state:structuredClone(state),view:game.photoView(),title:page.title+'篇 · '+byId(page,state.actor).name,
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
      photo.onload=()=>{
        if(!card.isConnected)return;
        const key=source.id+'-'+saved.background;
        if(!backgrounds.has(key)){
          const bg=document.createElement('canvas');backdrop(bg,source.id,saved.background,room);backgrounds.set(key,bg);
        }
        const large=document.createElement('canvas'),thumb=card.querySelector('canvas');
        photograph(large,backgrounds.get(key),photo,source,saved,entry.view);
        thumb.width=400;thumb.height=Math.round(400*large.height/large.width);
        thumb.getContext('2d').drawImage(large,0,0,thumb.width,thumb.height);
      };
      photo.src=source.src;
      card.firstChild.onclick=()=>{
        dialog.close();
        if(page.id===source.id){game.remember();game.dismiss();state=saved;mode='play';focus(byId(page,saved.actor))}
        else{
          const data=readShelf();data.pages[source.id]=saved;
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
    editPlate(page,img,selected,api,async next=>{
      const fresh=new Image();fresh.src=next.src;await fresh.decode();
      img=fresh;page=next;volume[idx]=next;state=scene(page,state);focus(byId(page,selected.id));
    },state);
  });
  img.src=page.src;
  try{await img.decode()}catch{tell('图版未能加载，请刷新重试。');return}
  room=await roomReady;
  if(!room&&state.background==='room')state.background='travel';
  if(!isStale(token))render();
}
