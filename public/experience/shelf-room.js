import {cachedPreview,storePreview} from './shelf-cache.js';
import {readerUser} from '../library/account-permissions.js';
import {weaveSlot} from './beads/weave-model.js';
import {recipeEditor} from './recipe-node.js';
import {workThumbnail} from './work-thumbnails.js';
import {PRESETS,makePreset} from './beads/model.js';
import {makeAigalaPreset,AIGALA_PRESETS} from './aigala/model.js';
import {referenceSkirt} from './skirt-model.js';

const slots={earrings:'耳饰',skirt:'裙装',pendant:'挂件',necklace:'项链',bracelet:'手串',hand:'手持'};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
export function wearSlot(p){
  if(p.schema==='ww-bead-weave')return weaveSlot(p)||'hand';
  if(p.schema==='ww-layered-skirt')return 'skirt';
  if(p.schema==='ww-ethnic-pendant')return 'pendant';
  if(p.schema==='ww-bead-strand')return p.mode==='necklace'?'necklace':'bracelet';
  return 'hand';
}
function samples(){
  const result=[];
  for(let i=0;i<6;i++){
    result.push([PRESETS[i].name,makePreset(i)],[AIGALA_PRESETS[i].name,makeAigalaPreset(i)]);
    if(i%2===0)result.push([['靛蓝百褶','草绿百褶','梅紫百褶'][i/2],referenceSkirt(['blue','green','plum'][i/2])]);
  }
  return result.map(([name,payload],i)=>({id:'example-'+i,name,payload,kind:'drawing',example:true}));
}
async function printOf(row){
  const box=document.createElement('div');
  box.innerHTML=workThumbnail(row,true);
  const img=box.querySelector('img');
  if(!img)throw Error('这件作品暂时无法手持');
  await img.decode();
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=320;
  const k=320/Math.max(img.naturalWidth,img.naturalHeight),w=img.naturalWidth*k,h=img.naturalHeight*k;
  canvas.getContext('2d').drawImage(img,(320-w)/2,0,w,h);
  return {schema:'hand-print',image:canvas.toDataURL('image/webp',.9)};
}

export function mountShelf({root,frame,rows,editable,notice,signal,user,onUserChange}){
  frame(`<section class="sr-room">
    <div class="sr-view" aria-label="旋转人物"></div>
    <div class="sr-top">
      <nav aria-label="作品分类"></nav>
      <div class="sr-files"><button data-gallery>作品库</button><button type="button" data-shelf-sync hidden>同步</button><label>＋ 导入<input data-import type="file" accept=".json,.svg,.png,.jpg,.jpeg,.webp"></label>
      <button data-action="backup" title="导出全部本机作品">备份</button></div>
    </div>
    <div class="sr-space">
      <div class="sr-wall"></div>
      <section class="sr-center">
        <div class="sr-frame" aria-hidden="true"></div>
        <i data-hand="left"></i><i data-hand="right"></i>
        <div class="sr-camera"><button data-pan aria-pressed="false" title="切换拖动平移与旋转，滚轮或双指缩放">平移</button><button data-home title="复位视角">复位</button></div>
        <div class="sr-worn" role="group" aria-label="已穿戴，拖动换序，拖到底部取下"></div>
      </section>
      <div class="sr-wall"></div>
    </div>
    <div class="sr-trash" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg></div>
    <footer><div class="sr-actions"></div>
      <div class="sr-save"><button data-reset>还原</button><button data-save disabled>保存形象</button></div>
      <div class="sr-pages"><button data-step="-1" aria-label="上一批">←</button><output aria-live="polite"></output><button data-step="1" aria-label="下一批">→</button></div>
    </footer>
  </section>`);
  const room=root.querySelector('.sr-room'),q=s=>room.querySelector(s),stage=q('.sr-view'),framingArea=q('.sr-frame'),walls=room.querySelectorAll('.sr-wall');
  const on=(el,name,fn,opts)=>el.addEventListener(name,fn,{...opts,signal});
  let look=structuredClone(user?.workshopLook||{}),saved=structuredClone(look),rig,viewer,selected,page=0,filter='all',lastWheel=0,drag,serial=0,feedback,perPage,shown=[],saving=false;
  const examples=samples(),thumbs=new WeakMap();
  let renderPiece,job,queue=0;
  const requests=new WeakMap();
  function renderVisible(){
    const pass=++queue;
    clearTimeout(job);
    const pending=[...room.querySelectorAll('[data-piece] > .xp-work-thumb:not([data-done])')];
    async function next(){
      if(pass!==queue||signal.aborted||!pending.length)return;
      if(!drag){
        const box=pending.shift();
        if(!box.isConnected)return;
        const row=shown[box.closest('[data-piece]').dataset.piece];
        if(!requests.has(row))requests.set(row,cachedPreview(row));
        const cached=await requests.get(row);
        if(pass!==queue||signal.aborted||!box.isConnected)return;
        const sticker=row.payload.schema!=='ww-bead-weave'&&['pendant','bracelet','necklace'].includes(type(row));
        if(!cached.image&&(!sticker||renderPiece)){
          try{
            if(sticker)cached.image=renderPiece(row.payload);
            else{
              const temp=document.createElement('div');
              temp.innerHTML=preview(row);
              cached.image=temp.querySelector('img')?.src;
            }
            if(cached.image)storePreview(cached.key,cached.image);
          }catch{/* Keep the flat drawing on unsupported GPUs. */}
        }
        if(cached.image){
          const img=new Image();img.alt='';img.src=cached.image;
          box.replaceChildren(img);box.dataset.done='';
        }else if(!box.childNodes.length){
          const temp=document.createElement('div');temp.innerHTML=preview(row);
          box.replaceChildren(...temp.firstElementChild.childNodes);
        }
      }
      if(pending.length)job=setTimeout(next,drag?60:0);
    }
    next();
  }
  function preview(row){
    if(!thumbs.has(row)){
      const image=row.payload.schema==='hand-print'?row.payload.image:null;
      thumbs.set(row,image?`<span class="xp-work-thumb"><img alt="" src="${esc(image)}"></span>`:workThumbnail(row,true));
    }
    return thumbs.get(row);
  }
  const say=(msg,error=false)=>{clearTimeout(feedback);notice(msg,error);feedback=setTimeout(()=>notice(''),3000);};
  const type=row=>recipeEditor(row.payload)&&row.payload.schema!=='ww-bead-weave'?'recipe':wearSlot(row.payload);
  const groups={all:'全部',recipe:'配方',skirt:'裙装',beads:'串珠',pendant:'挂件',hand:'图样'};
  const matches=(r,k)=>k==='all'||(k==='beads'?['necklace','bracelet','earrings'].includes(type(r)):type(r)===k);
  const list=()=>!rows.length||filter==='examples'?examples:rows.filter(r=>matches(r,filter));
  function actions(){
    const r=selected;
    const held=r&&look.hand?.id===r.id;
    q('.sr-actions').innerHTML=!r?'':
      `<strong>${esc(r.name)}</strong>
      ${held&&wearSlot(r.payload)!=='hand'?'<button data-wear>穿戴</button>':''}
      ${['right','left'].map((side,i)=>`<button data-hold="${side}" aria-pressed="${!!held&&(look.hand.side||'left')===side}">${i?'左':'右'}手</button>`).join('')}
      ${!rows.includes(r)?'':`${r.material?`<button data-source>原作 · v${Number(r.material.version)}</button>`:`<button data-publish>发布</button>${editable(r)?`<button data-open="${esc(r.id)}">编辑</button>`:''}
      ${r.payload.schema==='ww-color-set'?`<button data-stripes-from="${esc(r.id)}">制条带</button>`:''}
      ${recipeEditor(r.payload)?`<button data-pack="${esc(r.id)}">打包为节点</button>`:''}
      <button data-export="${esc(r.id)}">导出</button>`}<button data-delete="${esc(r.id)}">移除</button>`}`;
  }
  const isSelected=row=>type(row)==='recipe'?selected?.id===row.id:Object.values(look).some(item=>item.id===row.id);
  function paint(){
    const all=list(),count=Math.max(1,Math.ceil(all.length/perPage));
    page=Math.min(Math.max(0,page),count-1);
    shown=all.slice(page*perPage,(page+1)*perPage);
    q('nav').innerHTML=rows.length?Object.entries(groups).filter(([k])=>rows.some(r=>matches(r,k))).map(([k,label])=>
      `<button data-group="${k}" aria-pressed="${filter===k}">${label}</button>`).join('')+
      `<button data-group="examples" aria-pressed="${filter==='examples'}">示例</button>`:'<span>试搭示例</span>';
    q('.sr-pages').hidden=count===1;
    q('output').textContent=(page+1)+' / '+count;
    room.querySelectorAll('[data-step]').forEach(b=>b.disabled=count===1);
    const n=wideLayout&&shown.length>6?2:1;
    const columns=Array.from({length:n*2},()=>({height:0,items:[]}));
    shown.forEach((row,i)=>{
      const side=i%2,group=columns.slice(side*n,side*n+n);
      const col=group.reduce((a,b)=>a.height<=b.height?a:b);
      const weight=({pendant:1.55,skirt:.84,necklace:1.2,bracelet:1,recipe:.85})[type(row)]||1;
      col.height+=weight;
      col.items.push(`<button class="sr-piece" data-piece="${i}" data-weight="${weight}" aria-label="${esc(row.name)}" aria-pressed="${isSelected(row)}">
        <span class="xp-work-thumb"></span><span class="sr-name">${esc(row.name)}</span></button>`);
    });
    walls.forEach((w,i)=>w.innerHTML=columns.slice(i*n,i*n+n).filter(c=>c.items.length).map(c=>'<div class="sr-col">'+c.items.join('')+'</div>').join(''));
    for(const piece of room.querySelectorAll('[data-weight]'))piece.style.flex=piece.dataset.weight;
    renderVisible();
    actions();
  }
  function update(){
    rig?.apply(user?.wardrobe||{},{isAdmin:user?.role==='admin',user:{...user,workshopLook:look}});
    viewer?.invalidate();
    q('.sr-worn').innerHTML=Object.entries(look).map(([k,item])=>{
      const label=k==='hand'?(item.side==='right'?'右手':'左手'):slots[k];
      const ready=room.querySelector('[data-piece="'+shown.findIndex(row=>row.id===item.id)+'"] [data-done] img');
      return `<button data-off="${k}" aria-label="取下${label} · ${esc(item.name)}">${ready?`<span class="xp-work-thumb"><img alt="" src="${esc(ready.src)}"></span>`:preview(item)}</button>`;
    }).join('');
    for(const b of room.querySelectorAll('[data-piece]'))b.setAttribute('aria-pressed',String(isSelected(shown[b.dataset.piece])));
    const clean=JSON.stringify(look)===JSON.stringify(saved);
    q('[data-save]').disabled=saving||clean||!rig;
    q('[data-save]').textContent=saving?'保存中…':user?'保存形象':'登录保存';
    q('[data-reset]').disabled=clean;
    actions();
  }
  async function wear(r,slot=wearSlot(r.payload),side='left'){
    const request=++serial;
    selected=rows.find(row=>row.id===r.id)||r;actions();
    try{
      const payload=slot==='hand'&&(wearSlot(r.payload)==='hand'||r.payload.schema==='ww-bead-weave')&&r.payload.schema!=='hand-print'?await printOf(r):r.payload;
      if(request!==serial||signal.aborted)return;
      const next={...look};
      for(const k of Object.keys(next))if(k!==slot&&next[k].id===r.id)delete next[k];
      next[slot]={id:r.id,name:r.name,payload,...(slot==='hand'?{side}:{})};
      look=next;update();
    }catch{say('暂时无法试搭这件作品',true);}
  }
  async function save(){
    if(saving)return;
    if(!user){
      const session=await fetch('/api/auth/session',{cache:'no-store',signal}).then(r=>r.json()).catch(()=>null);
      if(readerUser(session?.user)){
        user=session.user;onUserChange(user);
        saved=structuredClone(user.workshopLook||{});
        look={...saved,...look};update();say('已载入个人形象，请确认后保存');return;
      }
      q('.sr-actions').innerHTML='<a href="/account.html#login" target="_blank" rel="noopener">登录后保存形象 ↗</a>';
      return;
    }
    const snapshot=structuredClone(look);
    saving=true;update();
    try{
      const response=await fetch('/api/auth/profile',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({workshopLook:snapshot}),signal});
      const data=await response.json();
      if(!response.ok||!data.user||data.user.id!==user.id||!data.user.workshopLook)throw Error(data.error||'形象保存失败，请重新登录');
      user=data.user;onUserChange(user);saved=snapshot;say('已保存到个人形象');
    }catch(e){if(!signal.aborted)say(e.message,true);}
    finally{saving=false;if(!signal.aborted)update();}
  }
  function turn(step){
    if(drag)return;
    const pages=Math.ceil(list().length/perPage);
    if(pages<2)return;
    page=(page+step+pages)%pages;selected=null;paint();
  }
  on(room,'wheel',e=>{
    if(e.ctrlKey||e.target.closest('.sr-view,nav')||Math.abs(e.deltaY)<2)return;
    e.preventDefault();
    if(performance.now()-lastWheel>420){turn(Math.sign(e.deltaY));lastWheel=performance.now();}
  },{passive:false});
  function takeOff(slot){
    serial++;
    if(selected?.id===look[slot]?.id)selected=null;
    delete look[slot];
    update();
  }
  on(room,'click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if(d.group){filter=d.group;page=0;selected=null;paint();}
    if(d.step)turn(Number(d.step));
    if(d.piece!==undefined){
      const row=shown[d.piece];
      if(type(row)==='recipe'){
        selected=selected?.id===row.id?null:row;
        serial++;
        update();return;
      }
      const slot=Object.keys(look).find(k=>look[k].id===row.id);
      if(slot)takeOff(slot);
      else wear(row);
    }
    if(d.off)takeOff(d.off);
    if(d.hold&&selected)wear(selected,'hand',d.hold);
    if(d.wear!==undefined&&selected)wear(selected);
    if(d.pan!==undefined){
      const active=b.getAttribute('aria-pressed')!=='true';
      b.setAttribute('aria-pressed',String(active));
      viewer?.setPanMode(active);stage.style.cursor=active?'move':'grab';
    }
    if(d.home!==undefined){viewer?.resetView();room.classList.remove('sr-moved')}
    if(d.reset!==undefined){serial++;look=structuredClone(saved);selected=null;update();}
    if(d.save!==undefined)save();
  });
  function reorder(slot,index){
    const keys=Object.keys(look),from=keys.indexOf(slot);
    if(from<0||index<0||index>=keys.length||index===from)return;
    keys.splice(from,1);keys.splice(index,0,slot);
    look=Object.fromEntries(keys.map(k=>[k,look[k]]));
    update();
  }
  on(q('.sr-worn'),'keydown',e=>{
    const slot=e.target.closest('[data-off]')?.dataset.off;
    if(!slot)return;
    if(e.key==='Delete')return takeOff(slot);
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    reorder(slot,Object.keys(look).indexOf(slot)+(e.key==='ArrowRight'?1:-1));
    q(`[data-off="${slot}"]`)?.focus();
  });
  function nearestHand(e){
    let distance=Math.min(46,Math.max(24,framingArea.clientWidth*.12)),side;
    for(const [key,bone] of [['left','HandR'],['right','HandL']]){
      const p=viewer?.projectBone(bone);
      if(!p)continue;
      const d=Math.hypot(p.x-e.clientX,p.y-e.clientY);
      if(d<distance){distance=d;side=key;}
      if(drag?.ghost){
        const mark=q(`[data-hand="${key}"]`);
        mark.style.left=p.x+'px';mark.style.top=p.y+'px';
      }
    }
    return side;
  }
  on(stage,'dblclick',()=>q('[data-home]').click());
  on(stage,'wheel',()=>room.classList.add('sr-moved'),{passive:true});
  on(stage,'pointermove',e=>{if(e.buttons)room.classList.add('sr-moved')});
  let tap;
  on(stage,'pointerdown',e=>{tap=e.isPrimary&&e.button===0?{x:e.clientX,y:e.clientY}:null;});
  on(stage,'pointerup',e=>{
    if(!tap||!selected||Math.hypot(tap.x-e.clientX,tap.y-e.clientY)>5)return;
    const hand=nearestHand(e);
    if(hand)wear(selected,'hand',hand);
  });
  on(room,'dragstart',e=>e.preventDefault());
  on(room,'pointerdown',e=>{
    const b=e.target.closest('[data-piece],[data-off]');
    if(!b||!e.isPrimary||e.button!==0)return;
    b.setPointerCapture(e.pointerId);
    const slot=b.dataset.off;
    const row=slot?look[slot]:shown[b.dataset.piece];
    drag={b,x:e.clientX,y:e.clientY,id:e.pointerId,row,slot};
  });
  function destination(e){
    const target=document.elementFromPoint(e.clientX,e.clientY);
    const hand=nearestHand(e);
    const trash=drag.slot&&e.clientY>=innerHeight-Math.min(60,innerHeight*.11)&&!target?.closest('.sr-worn');
    if(trash)return {trash};
    if(drag.slot){
      const thumb=target?.closest('[data-off]');
      if(thumb)return {thumb};
      if(target?.closest('.sr-worn')){
        const buttons=Array.from(room.querySelectorAll('[data-off]'));
        const distance=b=>{const r=b.getBoundingClientRect();return Math.abs(e.clientX-r.left-r.width/2);};
        return {thumb:buttons.sort((a,b)=>distance(a)-distance(b))[0]};
      }
    }
    return {hand,body:!!target?.closest('.sr-view')};
  }
  on(room,'pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    if(!drag.ghost){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
      drag.ghost=drag.b.firstElementChild.cloneNode(true);
      drag.ghost.classList.add('sr-ghost');room.append(drag.ghost);
      drag.b.classList.add('sr-origin');
      room.classList.add('is-dragging');
      room.classList.toggle('can-discard',!!drag.slot);
    }
    const {trash,thumb,hand}=destination(e);
    drag.ghost.style.transform=`translate(${e.clientX}px,${e.clientY}px) translate(-50%,-50%)`;
    room.classList.toggle('is-discard',!!trash);
    room.classList.toggle('over-strip',!!thumb);
    room.dataset.handTarget=hand||'';
    q('.sr-insert')?.classList.remove('sr-insert');
    if(thumb&&thumb!==drag.b)thumb.classList.add('sr-insert');
  });
  function finish(e){
    if(!drag||e.pointerId!==drag.id)return;
    const {ghost,row,b,slot}=drag;
    const drop=ghost&&e.type==='pointerup'?destination(e):null;
    drag=null;
    if(!ghost){
      if(slot&&e.type==='pointerup'&&e.pointerType==='touch')b.click();
      return;
    }
    ghost.remove();b.classList.remove('sr-origin');
    q('.sr-insert')?.classList.remove('sr-insert');
    room.classList.remove('is-dragging','can-discard','is-discard','over-strip');
    delete room.dataset.handTarget;
    const block=ev=>ev.stopImmediatePropagation();
    b.addEventListener('click',block,{once:true});
    const release=()=>b.removeEventListener('click',block);
    b.addEventListener('pointerdown',release,{once:true});
    setTimeout(()=>{release();b.removeEventListener('pointerdown',release);},450);
    if(!drop)return;
    if(drop.trash)takeOff(slot);
    else if(drop.thumb)reorder(slot,Object.keys(look).indexOf(drop.thumb.dataset.off));
    else if(drop.hand)wear(row,'hand',drop.hand);
    else if(drop.body)wear(row,wearSlot(row.payload),e.clientX<innerWidth/2?'right':'left');
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(room,event,finish);
  let wideLayout;
  function resize(){
    if(drag)finish({type:'pointercancel',pointerId:drag.id});
    const size=room.clientWidth<760?(room.clientHeight<480?4:room.clientHeight<610?6:room.clientHeight<740?8:10):room.clientHeight<540?8:room.clientHeight<650?12:14;
    const wide=room.clientWidth>=760;
    if(size===perPage&&wide===wideLayout)return;
    wideLayout=wide;
    page=Math.floor((page*(perPage||0))/size);perPage=size;paint();
  }
  on(room,'click',async e=>{
    const button=e.target.closest('[data-gallery],[data-publish],[data-source]');
    if(!button)return;
    if(button.hasAttribute('data-gallery')){location.hash='#/experience/gallery';return;}
    if(selected?.material){
      const {id,version}=selected.material;
      location.hash='#/experience/gallery?id='+encodeURIComponent(id)+'&version='+Number(version);return;
    }
    if(!user){say('请先登录，再从账号抽屉中发布',true);return;}
    const row=selected;
    try{await (await import('./gallery.js')).publish(row,user,signal)}
    catch(err){say(err.message,true)}
  });
  const syncButton=q('[data-shelf-sync]');
  function status(){
    syncButton.hidden=!window.wwShelfKey;
    syncButton.textContent=window.wwShelfStatus||'同步';
    syncButton.title=window.wwShelfDetail||'同步抽屉，检查未合并的本机作品';
  }
  syncButton.onclick=()=>window.dispatchEvent(new Event('ww-shelf-options'));
  window.addEventListener('ww-shelf-status',status,{signal});
  status();
  const observer=new ResizeObserver(resize);observer.observe(room);resize();update();
  Promise.all([import('../viewer.js'),import('../library/profile-wardrobe.js'),import('./shelf-sticker.js')]).then(([{mountViewer},{createProfileModelRig},{renderSticker}])=>{
    if(signal.aborted)return;
    viewer=mountViewer(stage,{modelUrl:'/experience/profile-granddaughter.glb',initialYaw:-10,portraitHeight:2.84,portraitMinWidth:1.37,
      framingArea,frameWatch:[q('.sr-center')],
      prepareModel(model,renderer){
        renderPiece=design=>renderSticker(renderer,design);
        renderVisible();
        rig=createProfileModelRig(model,{invalidate:()=>viewer?.invalidate(),onError:()=>say('部分服饰未能加载',true)});
        update();
      },onFrame:(dt,yaw,turn,meta)=>rig?.tickIdle(dt,meta?.paused,turn,meta?.reset),
      onError:()=>say('人物加载失败，请检查模型资源',true)});
    viewer.setPanMode(q('[data-pan]').getAttribute('aria-pressed')==='true');
  }).catch(()=>say('无法显示人物，请检查浏览器图形加速',true));
  signal.addEventListener('abort',()=>{clearTimeout(job);clearTimeout(feedback);observer.disconnect();rig?.dispose();viewer?.cleanup();},{once:true});
  return {refresh(next){rows=next;filter='all';selected=null;page=0;paint();update();}};
}
