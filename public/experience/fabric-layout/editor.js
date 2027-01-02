import {drawDesign} from './design.js';
import {newBackground} from '../sansheng/background.js';
import {newLayout,styles,stock,targets,groupOf,params,arrange,clothSource,readLayout} from './model.js';
import {clothDesk,fabric,swatch} from './print.js';
import {names,recipe} from '../atles/fabric.js';
import {PRESETS,fromPreset} from '../plaid/weave.js';
import {sliders,editValue,currentStudy} from '../atles/editor.js';
import {atayalBlock} from '../flat-cut/graph.js';
import {chapanRecipe} from '../flat-cut/chapan.js';

const el=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node};
const option=(select,name,key)=>select.add(new Option(name,key));
const resumeKey='ww-layout-context';
const saved='ww-layout-desk-v1';
export function mountLayout({root,frame,shelf,drawing,preset,download,signal,notice}){
  const list=shelf.list(),row=list.find(a=>a.id===drawing);
  let context,resume=(!preset||preset==='cloth')&&!row;
  let doc,id,mode='design',face='front',scope='pair',layer,focus=0,desk,live,controller;
  let clean=false,placements=[],drag,dirtyFrame,undo=[],redo=[],revision=0;
  const catalog=new Map(Object.entries(styles).map(([k,label])=>[k,{label,make:()=>newLayout(k)}]));
  for(const item of list){
    if(['ww-flat-cut-1','ww-flat-cut-2'].includes(item.payload?.schema))
      catalog.set('paper-'+item.id,{label:'抽屉 · '+item.name,make:()=>newLayout(item.payload)});
  }
  try{
    if(row){doc=readLayout(row.payload);id=row.id}
    else if(preset==='paper'){
      doc=newLayout(JSON.parse(sessionStorage.getItem('ww-layout-input')));
      if(sessionStorage.getItem('ww-layout-resize')){
        sessionStorage.removeItem('ww-layout-resize');
        resume=true;
        const previous=readLayout(JSON.parse(sessionStorage.getItem(saved)));
        // Only carry over parts that still have a unique matching name.
        doc.parts=doc.paper.pieces.map((p,i)=>{
          const matches=previous.paper.pieces.flatMap((a,j)=>a.name===p.name&&a.place===p.place?[j]:[]);
          return matches.length===1?previous.parts[matches[0]]:doc.parts[i];
        });
      }
    }
    else if(preset==='current')doc=newLayout(atayalBlock(chapanRecipe(currentStudy())));
    else if(Object.hasOwn(styles,preset))doc=newLayout(preset);
    else if(sessionStorage.getItem(saved))doc=readLayout(JSON.parse(sessionStorage.getItem(saved)));
  }catch(e){notice(e.message,true)}
  doc??=newLayout('chapan');
  if(resume){
    try{
      context=JSON.parse(sessionStorage.getItem(resumeKey));
      if(context?.id&&context.garment===doc.paper.name&&list.some(r=>r.id===context.id&&r.payload?.schema==='ww-fabric-layout'))id=context.id;
    }catch{}
  }
  frame(`<link rel="stylesheet" href="/library/node-range.css"><link rel="stylesheet" href="/experience/fabric-layout/editor.css">
  <section class="fl-desk">
    <header>
      <select aria-label="选择纸样" data-style></select>
      <nav class="fl-tabs" aria-label="工作视图"><button data-view="design">设计稿</button><button data-view="paper">纸样</button><button data-view="wear">试穿</button></nav>
      <div class="fl-actions">
        <button data-undo aria-label="撤销" title="撤销"><svg viewBox="0 0 24 24"><path d="M9 5 3 11l6 6M3 11h11q7 0 7 8"/></svg></button>
        <button data-redo aria-label="重做" title="重做"><svg viewBox="0 0 24 24"><path d="m15 5 6 6-6 6M21 11H10q-7 0-7 8"/></svg></button>
        <details><summary aria-label="下载" title="下载"><svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg></summary>
          <div class="fl-exports"><button data-art>正背设计稿 PNG</button><button data-png>纸样配布图 PNG</button><button data-json>配布方案 JSON</button></div></details>
        <button data-save>存入抽屉</button>
      </div>
    </header>
    <main>
      <div class="fl-table"><canvas aria-label="服装设计稿"></canvas><div class="fl-live at-live" hidden></div></div>
      <footer>
        <div class="fl-faces"><button data-face="front">正面</button><button data-face="back">背面</button><button data-face="both">正背对照</button><button data-clean aria-pressed="false" title="隐藏裁片选框，查看完整配色">净稿</button></div>
        <div class="fl-sheet-mode" hidden><button data-view="paper">全部裁片</button><button data-view="detail">单片</button></div>
        <div class="fl-pose" hidden><button data-fit>回正</button><label>抬臂 <input type="range" min="0" max="58" value="30" aria-label="抬臂"><output>30°</output></label><button data-pause>暂停</button></div>
        <a data-cut href="#/experience/flat-cut?preset=layout">编辑纸样 ↗</a>
      </footer>
    </main>
    <aside>
      <div class="fl-row"><select aria-label="当前裁片" data-piece></select><button data-clear>恢复原布</button></div>
      <div class="fl-layer"></div>
      <div class="fl-scope"><button data-scope="solo">单片编辑</button><button data-scope="pair">左右联动</button><button data-scope="layer">同层全部</button></div>
      <div class="fl-row"><h2>布架</h2><select data-supply aria-label="布样来源"><option value="atles">艾德莱斯</option><option value="plaid">色织格纹</option><option value="sansheng">三生万物</option><option value="drawer">我的抽屉</option></select></div>
      <div class="fl-fabrics"></div>
      <div class="fl-row fl-sample"><span data-used></span><label>素色<input aria-label="改用素色" type="color" value="#994d39"></label></div>
      <div class="fl-row fl-pattern"><button data-edit>编辑布样 ↗</button></div>
      <div class="fl-row"><h2>对花</h2><div><button data-quarter>转 90°</button><button data-flip>镜像</button><button data-reset>归位</button></div></div>
      <div class="at-fields"></div>
    </aside>
  </section>`);
  const app=root.querySelector('.fl-desk'),q=s=>root.querySelector(s),all=s=>root.querySelectorAll(s);
  const theme=getComputedStyle(app);
  const family=theme.getPropertyValue('--sans')||'sans-serif',indigo=theme.getPropertyValue('--indigo').trim()||'#3936a5';
  const toolbar=q('.fl-desk header');toolbar.className='fl-bar';
  q('.xp-hud-caption').replaceWith(toolbar);
  q('.xp-hud-icon').remove();
  const sheet=q('canvas'),stylesMenu=q('[data-style]'),partsMenu=q('[data-piece]'),host=q('.fl-live');
  const actives=(key,value)=>all('[data-'+key+']').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[key]===value)));
  const layerIds=()=>doc.paper.pieces.flatMap((p,i)=>groupOf(p)===layer?[i]:[]);
  const affected=()=>targets(doc.paper,focus,scope);
  const swatches=new Map();
  const palettes={
    atles:Object.entries(names).map(([k,name])=>({name,data:recipe(k)})),
    plaid:PRESETS.map(({name},i)=>({name,data:{schema:'ww-plaid',version:1,project:fromPreset(i)}})),
    sansheng:[['2087','矢絣'],['1076','麻之叶'],['927','市松'],['1465','纱绫形'],['1401','青海波'],['1095','七宝'],['1699','分铜繋']].map(([id,name])=>({name,data:newBackground(id)})),
    drawer:list.flatMap(r=>{
      if(!['ww-atles','ww-plaid','ww-tessellation'].includes(r.payload?.schema))return [];
      try{return [{name:r.name,data:clothSource(r.payload)}]}catch{return []}
    })
  };
  const editorKey={'ww-atles':'atles','ww-plaid':'plaid','ww-tessellation':'sansheng'};
  let incoming;
  if(preset==='cloth'){
    try{
      const packet=JSON.parse(sessionStorage.getItem('ww-layout-cloth'));
      const data=clothSource(packet.data),key=editorKey[data.schema];
      incoming={data,focus:packet.focus,scope:packet.scope,face:packet.face};
      palettes[key]=palettes[key].filter(item=>JSON.stringify(item.data)!==JSON.stringify(data));
      palettes[key].unshift({name:packet.name,data});q('[data-supply]').value=key;
    }catch{notice('未找到送入布样',true)}
  }
  if(preset==='current'&&doc.paper.atles){
    const data=doc.paper.atles.p;
    palettes.atles=palettes.atles.filter(item=>JSON.stringify(item.data)!==JSON.stringify(data));
    palettes.atles.unshift({name:'送入布样 · '+names[data.key],data});
    stylesMenu.title='送入的布样在布架首位，可换款使用';
  }
  for(const group of Object.values(palettes))for(const {name,data} of group)swatches.set(JSON.stringify(data),name);
  function rack(){
    const node=q('.fl-fabrics');node.replaceChildren();
    const items=palettes[q('[data-supply]').value];
    if(!items.length)node.append(el('small','在艾德莱斯、色织或三生万物中将布样存入抽屉，即可在这里选用。'));
    for(const {data,name} of items){
      const button=el('button',''),c=document.createElement('canvas');c.width=c.height=132;
      try{swatch(c,fabric(data))}catch{continue}
      button.append(c);button.title=name;button.setAttribute('aria-label',name);
      button.dataset.sample=JSON.stringify(data);
      button.onclick=()=>modify(v=>v.cloth=data);
      node.append(button);
    }
    markCloth();
  }
  function markCloth(){
    const cloth=doc.parts[focus].cloth,key=JSON.stringify(cloth);
    for(const button of all('[data-sample]'))button.setAttribute('aria-pressed',String(button.dataset.sample===key));
    q('[data-used]').textContent=!cloth?'纸样原布':cloth.color??swatches.get(key)??'已存布样';
    const source=cloth||(layer==='面布'?doc.paper.atles?.p:null);
    q('[data-edit]').hidden=!editorKey[source?.schema];
    q('[data-edit]').textContent=({atles:'在艾德莱斯中编辑',plaid:'在色织中编辑',sansheng:'在三生万物中编辑'}[editorKey[source?.schema]]||'编辑布样')+' ↗';
    if(cloth?.color)q('input[type=color]').value=cloth.color;
    q('[data-flip]').setAttribute('aria-pressed',String(doc.parts[focus].mirror));
  }
  function remember(){
    try{
      sessionStorage.setItem(saved,JSON.stringify(doc));
      sessionStorage.setItem(resumeKey,JSON.stringify({id,garment:doc.paper.name,face,scope,part:doc.paper.pieces[focus]?.name,supply:q('[data-supply]').value}));
    }catch{notice('本页暂存空间不足，请存入抽屉',true)}
  }
  function historyState(){
    q('[data-undo]').disabled=!undo.length;q('[data-redo]').disabled=!redo.length;
  }
  function checkpoint(){
    undo.push({parts:structuredClone(doc.parts),focus});if(undo.length>36)undo.shift();redo=[];historyState();
  }
  function restore(from,to){
    if(!from.length)return;
    to.push({parts:doc.parts,focus});const entry=from.pop();doc.parts=entry.parts;
    refresh(doc.parts.map((_,i)=>i));select(entry.focus);historyState();remember();
  }
  function modify(action){
    checkpoint();const indices=affected();
    for(const i of indices)action(doc.parts[i]);
    refresh(indices);fields();remember();
  }
  function fields(){
    q('.at-fields').innerHTML=sliders(params,doc.parts[focus]);markCloth();
  }
  function select(i,follow=true){
    if(follow&&face!=='both'){
      const p=doc.paper.pieces[i];
      if(p.place==='back'||p.name.includes('后腋'))face='back';
      else if(p.place==='front'&&!p.name.includes('通幅'))face='front';
    }
    actives('face',face);
    focus=i;layer=groupOf(doc.paper.pieces[i]);partsMenu.value=String(i);
    actives('zone',layer);actives('scope',scope);fields();redraw();
  }
  function refresh(ids){
    desk.prepare(ids,doc.parts);
    for(const i of ids){desk.print(i,doc.parts[i]);live?.refreshPrint(i)}
    redraw();
  }
  function reset(next){
    doc=next;delete doc.preview;undo=[];redo=[];historyState();
    controller?.abort();live=null;host.replaceChildren();revision++;
    const current=revision;
    desk=clothDesk(doc.paper,i=>{if(current===revision&&!signal.aborted)refresh([i])});
    const tabs=q('.fl-layer');tabs.replaceChildren();partsMenu.replaceChildren();
    desk.prepare(doc.parts.map((_,i)=>i),doc.parts);
    const zones=new Set();
    doc.paper.pieces.forEach((p,i)=>{
      zones.add(groupOf(p));option(partsMenu,p.name,i);desk.print(i,doc.parts[i]);
    });
    for(const key of zones){
      const b=el('button',key);b.dataset.zone=key;b.onclick=()=>{const pieces=doc.paper.pieces;
        const peer=pieces[focus].name.replace(/里布$/,'')+(key==='里布'?'里布':'');
        const ids=pieces.flatMap((p,i)=>groupOf(p)===key?[i]:[]);
        select(ids.find(i=>pieces[i].name===peer)??ids.find(i=>pieces[i].place===face)??ids[0])};tabs.append(b);
    }
    face='front';select(0);show('design');
  }
  function paint(c,w,h,ids,interactive){
    const p=doc.paper.pieces,context=affected();
    const boxes=ids.map(i=>({...desk.boxes[i],i,side:p[i].name[0],kind:p[i].name.slice(1)}));
    const layout=arrange(boxes,w,h);
    for(const b of layout){
      const i=b.i,a=p[i],mark=interactive&&context.includes(i),k=b.scale;
      const path=new Path2D();
      for(const [x,y] of a.points)path.lineTo(b.left+(x-b.x)*k,b.top+(y-b.y)*k);
      path.closePath();b.path=path;
      c.save();c.fillStyle='#e8d9bd';c.shadowColor='#472e1938';c.shadowBlur=4;c.shadowOffsetY=2;c.fill(path);c.restore();
      c.save();c.clip(path);c.drawImage(desk.prints[i],b.left,b.top,b.w*k,b.h*k);c.restore();
      c.lineWidth=mark?2:1;c.strokeStyle=mark?indigo:'#4e38275c';c.stroke(path);
      const cx=b.left+b.w*k/2,y=b.top+b.h*k+16;
      c.textAlign='center';c.font=(mark?'600 ':'')+'13px '+family;c.fillStyle=mark?indigo:'#625246';
      c.fillText(a.name,cx,y,Math.max(43,b.width-2));
      if(interactive&&i===focus){
        c.beginPath();c.arc(cx,b.top-2,4,0,Math.PI*2);c.fillStyle=indigo;c.fill();c.strokeStyle='#f6ead8';c.lineWidth=1;c.stroke();
      }
    }
    return layout;
  }
  function redraw(){
    if(q('.fl-bar details')?.open)q('.fl-bar details').open=false;
    if(dirtyFrame||signal.aborted)return;
    dirtyFrame=requestAnimationFrame(()=>{
      dirtyFrame=0;if(mode==='wear')return;
      const w=sheet.clientWidth,h=sheet.clientHeight;
      if(w<=0||h<=0)return;
      const d=Math.min(2,devicePixelRatio);
      sheet.width=w*d;sheet.height=h*d;
      const c=sheet.getContext('2d');c.scale(d,d);
      placements=mode==='design'?drawDesign(c,w,h,doc,desk,face,layer,clean?[]:affected(),focus):
        paint(c,w,h,mode==='detail'?[focus]:layerIds(),true);
    });
  }
  function designImage(w,h){
    const image=document.createElement('canvas');image.width=w;image.height=h;
    const c=image.getContext('2d');c.fillStyle='#faf8f2';c.fillRect(0,0,w,h);
    const z=w/1240;c.scale(z,z);c.fillStyle='#353535';c.font='600 20px '+family;
    c.fillText(doc.paper.name,34,42,850);
    c.font='14px '+family;c.textAlign='right';c.fillText(layer==='里布'?'里布设计稿':'服装设计稿',1205,42);
    // Use the same cropped fabric prints in the key and the fashion flats.
    const key=new Map();
    if(w>1000)doc.paper.pieces.forEach((p,i)=>{
      const group=groupOf(p),v=doc.parts[i],name=p.name;
      if((group==='里布')!==(layer==='里布'))return;
      const code=JSON.stringify([group,v.cloth||p.color]);
      if(!key.has(code))key.set(code,{i,group,names:[],cloth:v.cloth});
      key.get(code).names.push(name);
    });
    const samples=[...key.values()],columns=Math.min(5,samples.length),cell=1170/Math.max(1,columns);
    const rows=Math.ceil(samples.length/Math.max(1,columns));
    const bottom=rows?Math.min(180,rows*64+18):0;
    const height=(bottom-10)/Math.max(1,rows);
    samples.forEach(({i,group,names,cloth},j)=>{
      const u=35+cell*(j%columns),v=h/z-bottom+Math.floor(j/columns)*height;
      const print=desk.prints[i],side=Math.min(print.width,print.height),r=Math.min(height-8,48);
      c.drawImage(print,(print.width-side)/2,(print.height-side)/2,side,side,u,v,r,r);
      const label=cloth?(cloth.color||swatches.get(JSON.stringify(cloth))||'自定布样'):'纸样原布';
      const parts=names.length>2?names.slice(0,2).join('、')+'等 '+names.length+' 片':names.join('、');
      c.textAlign='left';c.font='600 14px '+family;c.fillStyle='#2c302e';
      c.fillText(group+' · '+label,u+r+10,v+r*.4,cell-r-18);
      c.font='12px '+family;c.fillStyle='#635e59';c.fillText(parts,u+r+10,v+r*.88,cell-r-18);
    });
    c.translate(0,55);drawDesign(c,1240,h/z-65-bottom,doc,desk,'both',layer);
    return image;
  }
  function snapshot(w,h,allPieces){
    const image=document.createElement('canvas');image.width=w;image.height=h;
    const c=image.getContext('2d');c.fillStyle='#f3ecdd';c.fillRect(0,0,w,h);
    const z=w/850;c.scale(z,z);
    paint(c,w/z,h/z,allPieces?doc.parts.map((_,i)=>i):layerIds(),false);
    return image;
  }
  const observer=new ResizeObserver(redraw);observer.observe(q('.fl-table'));
  function coords(e){const r=sheet.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
  sheet.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    const [x,y]=coords(e),c=sheet.getContext('2d');
    c.save();c.resetTransform();
    const b=placements.find(b=>c.isPointInPath(b.path,x,y)||(!b.toPaper&&Math.abs(x-b.left-b.w*b.scale/2)<b.width/2&&Math.abs(y-b.top-b.h*b.scale-12)<12));
    c.restore();if(!b)return;
    select(b.i,false);sheet.setPointerCapture(e.pointerId);
    drag={x,y,k:b.scale,toPaper:b.toPaper,items:affected().map(i=>({i,x:doc.parts[i].x,y:doc.parts[i].y}))};
  };
  sheet.onpointermove=e=>{
    if(!drag||!sheet.hasPointerCapture(e.pointerId))return;
    const [x,y]=coords(e);
    if(!drag.moved&&Math.hypot(x-drag.x,y-drag.y)<2)return;
    if(!drag.moved)checkpoint();drag.moved=true;
    const limit=n=>Math.max(-200,Math.min(200,Math.round(n)));
    const {toPaper,k}=drag;
    const [u,v]=toPaper?toPaper(x,y):[x/k,y/k];
    const [startU,startV]=toPaper?toPaper(drag.x,drag.y):[drag.x/k,drag.y/k];
    for(const p of drag.items){
      doc.parts[p.i].x=limit(p.x+u-startU);
      doc.parts[p.i].y=limit(p.y+v-startV);
    }
    for(const input of all('[data-key=x],[data-key=y]'))input.value=doc.parts[focus][input.dataset.key];
    refresh(drag.items.map(a=>a.i));
  };
  sheet.onlostpointercapture=()=>{if(drag?.moved)remember();drag=null};
  sheet.ondblclick=()=>show(mode==='detail'?'design':'detail');
  const arms=q('.fl-pose input');
  function pose(){arms.nextElementSibling.value=arms.value+'°';live?.pose([+arms.value,+arms.value])}
  arms.oninput=pose;
  let paused=false;
  q('[data-pause]').onclick=e=>{
    paused=!paused;live?.physics('pause',paused);e.target.textContent=paused?'继续':'暂停';
  };
  q('[data-fit]').onclick=()=>live?.fit();
  function fail(){
    controller?.abort();live=null;host.replaceChildren();show('design');
    notice('试穿暂不可用，配布方案已保留。',true);
  }
  host.addEventListener('webglcontextlost',fail,{capture:true,signal});
  async function show(next){
    mode=next;actives('view',mode);
    q('.fl-tabs [data-view=paper]').setAttribute('aria-pressed',String(['paper','detail'].includes(mode)));
    q('.fl-sheet-mode').hidden=!['paper','detail'].includes(mode);
    q('.fl-faces').hidden=mode!=='design';
    sheet.setAttribute('aria-label',mode==='design'?'服装设计稿':'纸样配布工作台');
    const wear=mode==='wear';
    sheet.hidden=wear;host.hidden=!wear;q('.fl-pose').hidden=!wear;
    if(!wear){live?.physics('pause',true);redraw();return}
    if(live){live.physics('pause',paused);return;}
    const rev=revision;
    try{
      const {preview}=await import('../flat-cut/preview.js');
      if(rev!==revision||signal.aborted||mode!=='wear'||live)return;
      controller=new AbortController();
      host.classList.toggle('fl-short',doc.paper.pieces.filter(p=>p.place==='front').every(p=>{
        const y=p.points.map(a=>a[1]);
        const drop=(Math.max(...y)-Math.min(...y))/(p.name.endsWith('通幅')?2:1);
        return drop<72;
      }));
      live=preview(host,controller.signal,i=>{if(Number.isInteger(i))select(i)},notice,pose);
      live.update(doc.paper,desk.prints);live.setLayers(new Map(),'doll',false,['current'],new Set());
      live.physics('pause',paused);pose();
    }catch(e){console.error(e);fail()}
  }
  // Preserve each garment while comparing the same cloth across patterns.
  const drafts=new Map();
  let active=row||preset==='paper'||preset==='current'?'input':
    Object.keys(styles).find(key=>JSON.stringify(newLayout(key).paper)===JSON.stringify(doc.paper))||'input';
  if(active==='input')option(stylesMenu,row?.name||doc.paper.name,active);
  for(const [k,entry] of catalog)option(stylesMenu,entry.label,k);
  stylesMenu.value=active;
  stylesMenu.onchange=()=>{
    const key=stylesMenu.value;
    if(key===active)return;
    try{
      const next=drafts.get(key)??{doc:catalog.get(key).make(),focus:0,undo:[],redo:[]};
      drafts.set(active,{doc,id,focus,undo,redo,face,scope});
      reset(next.doc);active=key;id=next.id;undo=next.undo;redo=next.redo;
      face=next.face||'front';scope=next.scope||'pair';select(next.focus,false);historyState();remember();
    }catch(e){stylesMenu.value=active;notice(e.message,true)}
  };
  partsMenu.onchange=()=>select(+partsMenu.value);
  q('[data-clean]').onclick=e=>{
    clean=!clean;e.currentTarget.setAttribute('aria-pressed',String(clean));
    redraw();
  };
  q('[data-supply]').onchange=rack;
  for(const b of all('[data-view]'))b.onclick=()=>show(b.dataset.view);
  for(const b of all('[data-scope]'))b.onclick=()=>{scope=b.dataset.scope;actives('scope',scope);redraw()};
  q('[data-undo]').onclick=()=>restore(undo,redo);q('[data-redo]').onclick=()=>restore(redo,undo);
  q('[data-clear]').onclick=()=>modify(v=>Object.assign(v,stock()));
  q('[data-reset]').onclick=()=>modify(v=>Object.assign(v,stock(),{cloth:v.cloth}));
  q('[data-quarter]').onclick=()=>modify(v=>v.angle+=v.angle>90?-270:90);
  q('[data-flip]').onclick=()=>modify(v=>v.mirror=!v.mirror);
  let adjusting;
  app.addEventListener('input',e=>{
    const t=e.target,key=t.dataset.key;
    if(!key&&t.type!=='color')return;
    if(t!==adjusting){checkpoint();adjusting=t}
    const ids=affected();
    if(t.type==='color'){
      for(const i of ids)doc.parts[i].cloth={schema:'plain',color:t.value};
      markCloth();
    }else{
      if(!editValue(app,e,doc.parts[focus]))return;
      for(const i of ids)doc.parts[i][key]=doc.parts[focus][key];
    }
    refresh(ids);remember();
  },{signal});
  app.addEventListener('change',()=>{adjusting=null},{signal});
  const title=()=>'配布 · '+doc.paper.name;
  q('[data-save]').onclick=()=>{
    try{
      const payload=readLayout(doc);
      payload.preview=designImage(640,360).toDataURL('image/webp',.85);
      id=shelf.put({id,kind:'drawing',name:title(),payload}).id;remember();notice('配布方案已存入抽屉');
    }catch(e){notice(e.message,true)}
  };
  q('[data-json]').onclick=()=>{download(title()+'.json',readLayout(doc));q('details').open=false};
  const menu=q('.fl-bar details');
  menu.ontoggle=()=>{
    const exports=q('.fl-exports');
    exports.querySelector('canvas')?.remove();
    if(menu.open){
      const preview=designImage(1240,700);
      preview.setAttribute('aria-label','正背设计稿预览');
      exports.prepend(preview);
    }
  };
  const exportPNG=(canvas,name)=>{
    menu.open=false;
    canvas.toBlob(blob=>{
      if(!blob)return notice('图像生成失败，请重试',true);
      const a=document.createElement('a'),url=URL.createObjectURL(blob);
      a.download=name+'.png';a.href=url;document.body.append(a);
      a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    },'image/png');
  };
  q('[data-png]').onclick=()=>exportPNG(snapshot(2550,2100,true),title());
  signal.addEventListener('abort',()=>{controller?.abort();observer.disconnect();cancelAnimationFrame(dirtyFrame)},{once:true});
  for(const b of all('[data-face]'))b.onclick=()=>{
    face=b.dataset.face;
    const p=doc.paper.pieces[focus];
    if(face!=='both'&&['front','back'].includes(p.place)&&!p.name.includes('通幅')){
      const peer=p.name.replace(face==='back'?'前':'后',face==='back'?'后':'前');
      const j=doc.paper.pieces.findIndex(x=>x.name===peer);
      if(j>=0)focus=j;
    }
    select(focus,false);
  };
  q('[data-cut]').onclick=()=>{
    remember();sessionStorage.setItem('ww-cut-layout',JSON.stringify(doc.paper));
  };
  q('[data-edit]').onclick=()=>{
    const data=doc.parts[focus].cloth||(layer==='面布'?doc.paper.atles?.p:null);
    if(!data)return;
    remember();
    sessionStorage.setItem('ww-layout-edit',JSON.stringify({data,focus,scope,face,name:q('[data-used]').textContent}));
    location.hash='#/experience/'+editorKey[data.schema]+'?preset=layout';
  };
  q('[data-art]').onclick=()=>exportPNG(designImage(3100,1750),doc.paper.name+' · 设计稿');
  root.addEventListener('keydown',e=>{
    if(e.target.matches('input,select,textarea')||!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='z')return;
    e.preventDefault();e.shiftKey?restore(redo,undo):restore(undo,redo);
  },{signal});
  reset(doc);
  if(context){
    if(!incoming&&Object.hasOwn(palettes,context.supply))q('[data-supply]').value=context.supply;
    if(['front','back','both'].includes(context.face))face=context.face;
    if(['solo','pair','layer'].includes(context.scope))scope=context.scope;
    select(Math.max(0,doc.paper.pieces.findIndex(p=>p.name===context.part)),false);
  }
  rack();
  if(incoming){
    const i=Number.isInteger(incoming.focus)&&doc.parts[incoming.focus]?incoming.focus:0;
    if(['front','back','both'].includes(incoming.face))face=incoming.face;
    scope=['solo','pair','layer'].includes(incoming.scope)?incoming.scope:'layer';
    select(i,false);
    const current=doc.parts[i].cloth||(layer==='面布'?doc.paper.atles?.p:null);
    if(!current||JSON.stringify(clothSource(current))!==JSON.stringify(incoming.data))modify(v=>v.cloth=incoming.data);
  }
  if(incoming||preset==='paper'){
    remember();
    history.replaceState(history.state,'','#/experience/fabric-layout');
  }
}
