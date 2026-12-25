import {collection,plates,rootHref,byId,pageHref,people,wearable,kindNames} from './plates.js';
import {currentPage,scene,placed,related,applyPiece,readShelf,storeKey} from './model.js';
import {tile,pick,propAt,stage,sheet} from './paint.js';
import {breadcrumbHTML} from '../breadcrumb.js';
import {lineIcon} from '../line-icons.js';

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
  root.innerHTML=breadcrumbHTML(['研究资料','#/research'],['图书与文献','#/research/books'],'贴纸书')+
    '<div class="sb-warning" role="status" hidden><span>历史图版　画面和原文保留了当时的表达，部分称谓或描绘今天可能令人不适。</span><button aria-label="关闭提示">×</button></div>'+
    '<div class="sb-heading"><div><h1>Dolly Dingle <em>环球旅行</em></h1><small lang="en">'+page.original+'</small></div>'+
    '<div class="sb-actions">'+btn('index','图集目录','recipes')+btn('album','我的贴纸册','images')+(canEdit&&rows?btn('edit','整理台','pencil'):'')+'</div></div>'+
    '<div class="sb-nav"><nav aria-label="翻阅图版">'+plates.map(p=>'<a href="'+pageHref(p)+'" '+(page.id===p.id?'aria-current="page"':'')+'>'+p.title+'篇</a>').join('')+'</nav>'+
    '<div role="group" aria-label="查看方式">'+btn('play','换装')+btn('read','图版释读')+btn('graph','知识图谱')+'</div></div>'+
    '<div class="sb-main"><div class="sb-book">'+
    '<div class="sb-scan"><canvas aria-label="点击衣帽换装，点击道具布景"></canvas></div>'+
    '<div class="sb-stage"><div class="sb-stamp">Dolly Dingle</div><canvas aria-label="试穿与自由布景"></canvas>'+
    '<div class="sb-people">'+people(page).map(p=>'<button data-person="'+p.id+'">'+esc(p.name)+'</button>').join('')+'</div></div></div>'+
    '<aside class="sb-notes"><div class="sb-information" aria-live="polite"></div><div class="sb-prop"></div>'+
    '<div class="sb-tray"></div><div class="sb-actions sb-save">'+btn('save','收进贴纸册')+btn('clear','放回本页')+'</div></aside></div>'+
    '<div class="sb-graph" hidden></div><div class="sb-bottom"><span>Grace G. Drayton　·　'+(base.number?'Plate '+base.number:'Dolly Dingle’s Trip Around the World')+'</span><output role="status"></output></div><dialog class="sb-dialog"></dialog>';
  view.replaceChildren(root);
  startVisit(root);
  document.title='贴纸书 · '+page.title+'篇 · W&W Wiki';
  const scan=q('.sb-scan canvas'),board=q('.sb-stage canvas'),dialog=q('dialog');
  let state=scene(page,shelf.pages[page.id]),mode='play',img=new Image(),frame,hover=null;
  let selected=byId(page,params.get('piece'))||byId(page,state.looks[state.actor].outfit)||page.pieces.find(p=>p.owner===state.actor&&wearable(p));
  if(selected?.kind==='person')state.actor=selected.id;
  else if(selected?.owner)state.actor=selected.owner;
  selected??=byId(page,state.actor);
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
    dialog.querySelector('button').onclick=()=>dialog.close();dialog.showModal();
  }
  const action=(name,fn)=>{q('[data-cmd="'+name+'"]').onclick=fn};
  action('index',()=>{
    openDialog('贴纸书 · '+collection.ip,'<h3>'+collection.title+'</h3><p lang="en">'+collection.original+'</p>'+
      '<div class="sb-grid">'+volume.map(p=>'<a href="'+pageHref(p)+'"><img src="'+p.src+'" alt="">'+p.title+'篇'+(p.number?' · Plate '+p.number:'')+'</a>').join('')+'</div>'+
      '<dl><dt>绘者</dt><dd>'+collection.artist+'</dd><dt>出版物与年代</dt><dd>待考</dd><dt>图版来源</dt><dd>读者提供的扫描件</dd></dl>');
    dialog.querySelectorAll('a').forEach(a=>a.onclick=()=>dialog.close());
  });
  const prop=()=>state.props.find(a=>a.id===selected?.id);
  const preview=(fold)=>stage(board,img,page,state,{fold,active:prop()?.id});
  const mark=()=>sheet(scan,img,page,state,hover||selected,mode==='read');
  function focus(p){
    selected=p;hover=null;
    if(p.kind==='person')state.actor=p.id;
    else if(p.owner&&wearable(p))state.actor=p.owner;
    render();
  }
  function use(p,position){
    const returning=placed(state,p.id)&&!position;
    applyPiece(page,state,p,position);selected=p;hover=null;
    render();
    if(!p.tabs.length||mode!=='play'||matchMedia('(prefers-reduced-motion: reduce)').matches||!q('[data-fold]')?.checked)return;
    // A paper tab goes edge-on around its own crease before the doll hides it.
    const start=performance.now();
    function step(t){
      if(!board.isConnected)return;
      const u=Math.min(1,(t-start)/330),open=Math.cos(u*Math.PI/2);
      if(returning){
        mark();
        const ctx=scan.getContext('2d');
        for(const [x,y,x2,y2,x3,y3,x4,y4] of p.tabs){
          const angle=Math.atan2(y2-y,x2-x);
          const path=new Path2D('M'+[x,y,x2,y2,x3,y3,x4,y4].join(' ')+'Z');
          ctx.fillStyle='#f8eddb';ctx.fill(path);ctx.save();ctx.translate(x,y);ctx.rotate(angle);
          ctx.scale(1,Math.max(.001,1-open));ctx.rotate(-angle);ctx.translate(-x,-y);ctx.clip(path);ctx.drawImage(img,0,0);ctx.restore();
        }
      }else preview({id:p.id,open});
      if(u<1)frame=requestAnimationFrame(step);else{mark();preview()}
    }
    frame=requestAnimationFrame(step);
  }
  function information(){
    const p=selected,used=placed(state,p.id),info=q('.sb-information');
    const label=p.kind==='person'?'纸偶':used?(p.kind==='prop'?'收回道具':'放回图版'):(p.kind==='prop'?'加入布景':p.kind==='head'?'戴上':'穿上');
    const raw=p.instruction&&p.caption&&!p.instructionNote?p.instruction:[p.caption,p.instruction].filter(Boolean).join(' · ');
    info.innerHTML='<div class="sb-kicker">'+kindNames[p.kind]+(p.owner?'　·　'+esc(byId(page,p.owner).name):'')+(p.inferred?'　·　按版型推定':'')+'</div>'+
      '<h2>'+esc(p.name)+'</h2>'+(raw?'<p lang="en">'+esc(raw)+'</p>':'')+
      (p.translation?'<p>'+esc(p.translation)+'</p>':'')+
      (p.tabs.length?'<label class="sb-fold"><input data-fold type="checkbox" '+(shelf.fold===false?'':'checked')+'> 折耳动画</label>':'')+
      (p.kind==='person'?'':btn('use',label))+(mode==='read'?btn('zoom','放大图版'):'');
    if(p.kind!=='person')action('use',()=>{mode='play';use(p)});
    if(q('[data-fold]'))q('[data-fold]').onchange=e=>{shelf.fold=e.target.checked;save()};
    if(mode==='read')action('zoom',()=>{
      openDialog(page.title+'篇','<div class="sb-zoom"><img src="'+esc(page.src)+'" alt="'+page.title+'篇"></div>');
      const zoom=q('.sb-zoom'),[x,y,w,h]=p.note||p.box;
      zoom.scrollTo(x+w/2-zoom.clientWidth/2,y+h/2-zoom.clientHeight/2);
    });
    const panel=q('.sb-prop'),item=prop();panel.replaceChildren();
    if(item)for(const [key,text,min,max,step] of [['x','横向',50,710,1],['y','纵向',60,880,1],['scale','大小',.5,2,.05],['angle','旋转',-180,180,1]]){
      const row=document.createElement('label');
      row.innerHTML=text+'<input type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+item[key]+'">';
      row.lastChild.oninput=e=>{item[key]=Number(e.target.value);preview()};row.lastChild.onchange=save;panel.append(row);
    }
  }
  function thumb(p,parent,activate){
    const b=document.createElement('button');b.type='button';b.dataset.item=p.id;
    b.setAttribute('aria-pressed',selected?.id===p.id);
    b.innerHTML='<canvas></canvas><span>'+esc(p.name)+'</span>';
    tile(b.firstChild,img,p);
    b.onclick=activate;
    b.onpointerenter=()=>{hover=p;mark()};
    b.onpointerleave=()=>{hover=null;mark()};
    parent.append(b);return b;
  }
  function graph(){
    const host=q('.sb-graph'),doll=byId(page,state.actor);
    host.innerHTML='<div class="sb-graph-tools">'+people(page).map(a=>'<button data-doll="'+a.id+'" aria-pressed="'+(a===doll)+'">'+esc(a.name)+'</button>').join('')+
      '<a href="#/relations?focus='+encodeURIComponent(pageHref(page,doll))+'">全站图谱 ↗</a></div><div class="sb-orbit"><svg width="100%" height="100%" aria-hidden="true"></svg></div><div class="sb-key">实线　穿戴贴片　 ·　 虚线　布景道具</div><div class="sb-evidence"></div>';
    for(const b of host.querySelectorAll('[data-doll]'))b.onclick=()=>focus(byId(page,b.dataset.doll));
    const orbit=q('.sb-orbit'),parts=related(page,doll);
    orbit.style.setProperty('--count',parts.length);orbit.toggleAttribute('data-many',parts.length>=8);
    const node=(p,x,y)=>{
      const b=thumb(p,orbit,()=>focus(p));
      Object.assign(b.style,{left:x+'%',top:y+'%'});
      if(p===doll)b.className='sb-centre';
      else{
        const line=document.createElementNS('http://www.w3.org/2000/svg','line');
        for(const [k,v] of Object.entries({x1:'50%',y1:'50%',x2:x+'%',y2:y+'%'}))line.setAttribute(k,v);
        if(p.kind==='prop')line.setAttribute('stroke-dasharray','4 5');
        orbit.firstChild.append(line);
      }
    };
    node(doll,50,50);
    parts.forEach((p,i)=>{
      const a=(i+(parts.length>=8?0:.5))*2*Math.PI/parts.length;
      node(p,50-37*Math.sin(a),50-36*Math.cos(a));
    });
    const p=selected,box=p.instructionNote||p.note,info=q('.sb-evidence');
    info.innerHTML=(box?'<canvas aria-label="原图注"></canvas>':'')+'<div><strong>'+esc(p.name)+' · '+kindNames[p.kind]+(p.inferred?'（推定）':'')+'</strong><p lang="en">'+esc(p.instruction||p.caption)+'</p></div>'+btn('locate','定位图版');
    if(box){const c=info.firstChild;c.width=box[2];c.height=box[3];c.getContext('2d').drawImage(img,...box,0,0,c.width,c.height)}
    action('locate',()=>{mode='read';render()});
  }

function render(){
    cancelAnimationFrame(frame);
    const oldFocus=root.contains(document.activeElement)&&document.activeElement.dataset.item;
    root.dataset.mode=mode;
    for(const key of ['play','read','graph'])q('[data-cmd="'+key+'"]').setAttribute('aria-pressed',mode===key);
    q('.sb-main').hidden=mode==='graph';q('.sb-graph').hidden=mode!=='graph';
    if(mode==='graph')graph();
    else{
      mark();preview();information();
      const actor=byId(page,state.actor);
      q('.sb-stamp').textContent=actor.caption.split(/[·–]/)[0].trim().replace(/^Dolly$/,'Dolly Dingle');
      for(const b of root.querySelectorAll('[data-person]'))b.setAttribute('aria-pressed',b.dataset.person===state.actor);
      const tray=q('.sb-tray');tray.replaceChildren();
      for(const [label,pieces] of [['纸偶与衣装',page.pieces.filter(p=>p.kind!=='prop'&&(mode==='read'||p.owner===state.actor))],['布景道具',page.pieces.filter(p=>p.kind==='prop')]]){
        const heading=document.createElement('h3');heading.textContent=label==='纸偶与衣装'&&mode==='play'?'衣装与头饰':label;tray.append(heading);
        const grid=document.createElement('div');tray.append(grid);
        for(const p of pieces){
          const b=thumb(p,grid,()=>mode==='read'?focus(p):use(p));
          if(placed(state,p.id))b.classList.add('sb-used');
        }
      }
    }
    if(oldFocus)root.querySelector((mode==='graph'?'.sb-graph ':'.sb-main ')+'[data-item="'+oldFocus+'"]')?.focus({preventScroll:true});
    save();
  }
  for(const key of ['play','read','graph'])action(key,()=>{mode=key;hover=null;render()});
  for(const b of root.querySelectorAll('[data-person]'))b.onclick=()=>focus(byId(page,b.dataset.person));
  action('clear',()=>{state=scene(page,{actor:state.actor});focus(byId(page,state.actor))});
  let drag;
  function down(e){
    if(!e.isPrimary||e.button!==0)return;
    const c=e.currentTarget,xy=point(c,e),ctx=c.getContext('2d');
    const p=c===scan?pick(ctx,page,...xy):propAt(ctx,page,state,...xy);
    if(!p)return;
    drag={id:e.pointerId,c,p,x:e.clientX,y:e.clientY};
    c.setPointerCapture(e.pointerId);
  }
  function move(e){
    const c=e.currentTarget;
    if(!drag){
      if(c===scan&&e.pointerType==='mouse'){
        const p=pick(c.getContext('2d'),page,...point(c,e));
        if(p!==hover){hover=p;mark()}
      }
      return;
    }
    if(drag.id!==e.pointerId||mode!=='play'||drag.p.kind==='person')return;
    if(!drag.copy){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
      const copy=drag.copy=document.createElement('canvas');tile(copy,img,drag.p);
      copy.className='sb-drag';root.append(copy);
      copy.style.width=Math.max(60,copy.width*(c===scan?scan.clientWidth/1080:board.clientWidth/760))+'px';
    }
    drag.copy.style.left=e.clientX+'px';drag.copy.style.top=e.clientY+'px';
  }
  function up(e){
    if(!drag||drag.id!==e.pointerId)return;
    const {copy,c,p}=drag;drag=null;copy?.remove();hover=null;
    if(e.type!=='pointerup')return;
    if(copy){
      const [x,y]=point(board,e);
      if(x>=0&&x<=760&&y>=0&&y<=940)use(p,[x,y]);
      else if(c===board&&point(scan,e).every((v,i)=>v>=0&&v<=[scan.width,scan.height][i]))use(p);
      else mark();
    }else if(c===board||mode==='read')focus(p);
    else use(p);
  }
  for(const c of [scan,board]){
    c.onpointerdown=down;c.onpointermove=move;
    c.onpointerup=c.onpointercancel=c.onlostpointercapture=up;
    c.onpointerleave=()=>{if(!drag){hover=null;mark()}};
  }
  action('save',()=>{
    openDialog('收藏这一页','<form><label>题签<input name="title" required maxlength="50"></label><label>日期<input type="date" name="date" required></label><button>保存到本机</button></form>');
    const form=q('form'),now=new Date();
    form.elements.title.value=page.title+'篇 · '+byId(page,state.actor).name;
    form.elements.date.value=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
    form.onsubmit=e=>{
      e.preventDefault();
      shelf.album.unshift({title:form.elements.title.value,date:form.elements.date.value,page:page.id,state:structuredClone(state)});
      if(save(true)){dialog.close();tell('已收进本机贴纸册。')}
      else{shelf.album.shift();dialog.close()}
    };
  });
  action('album',()=>{
    openDialog('我的贴纸册',shelf.album.length?'<div class="sb-grid"></div>':'<p>换好衣服、摆好道具后，点「收进贴纸册」保存到本机。</p>');
    for(const entry of shelf.album){
      const source=volume.find(p=>p.id===entry.page);
      if(!source)continue;
      const saved=scene(source,entry.state);
      const card=document.createElement('div');
      card.innerHTML='<button><canvas></canvas><strong>'+esc(entry.title)+'</strong><small>'+esc(entry.date)+'</small></button><button>移除</button>';
      const photo=new Image();photo.onload=()=>stage(card.querySelector('canvas'),photo,source,saved);photo.src=source.src;
      card.firstChild.onclick=()=>{
        dialog.close();
        if(page.id===source.id){state=saved;mode='play';focus(byId(page,saved.actor))}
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
    });
  });
  img.src=page.src;
  try{await img.decode()}catch{tell('图版未能加载，请刷新重试。');return}
  if(!isStale(token))render();
}
