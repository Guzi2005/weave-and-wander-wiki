import {recipeEditor} from './recipe-node.js';
import {workThumbnail} from './work-thumbnails.js';
import {PRESETS,makePreset} from './beads/model.js';
import {makeAigalaPreset,AIGALA_PRESETS} from './aigala/model.js';
import {referenceSkirt} from './skirt-model.js';

const slots={skirt:'裙装',pendant:'挂件',necklace:'项链',bracelet:'手串',hand:'手持'};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
export function wearSlot(p){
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
    <div class="sr-top">
      <nav aria-label="作品分类"></nav>
      <div class="sr-files"><label>＋ 导入<input data-import type="file" accept=".json,.svg,.png,.jpg,.jpeg,.webp"></label>
      <button data-action="backup" title="导出全部本机作品">备份</button></div>
    </div>
    <div class="sr-space">
      <div class="sr-wall"></div>
      <section class="sr-center">
        <div class="sr-view" aria-label="旋转人物"></div>
        <div class="sr-drop"><span>试穿</span><span data-hand>拿在手上</span></div>
        <div class="sr-worn"></div>
      </section>
      <div class="sr-wall"></div>
    </div>
    <footer><div class="sr-actions"></div>
      <div class="sr-save"><button data-reset>还原</button><button data-save disabled>保存形象</button></div>
      <div class="sr-pages"><button data-step="-1" aria-label="上一批">←</button><output aria-live="polite"></output><button data-step="1" aria-label="下一批">→</button></div>
    </footer>
  </section>`);
  const room=root.querySelector('.sr-room'),q=s=>room.querySelector(s),stage=q('.sr-view'),walls=room.querySelectorAll('.sr-wall');
  const on=(el,name,fn,opts)=>el.addEventListener(name,fn,{...opts,signal});
  let look=structuredClone(user?.workshopLook||{}),saved=structuredClone(look),rig,viewer,selected,page=0,filter='all',lastWheel=0,drag,serial=0,feedback,perPage,shown=[],saving=false;
  const examples=samples(),thumbs=new WeakMap();
  const stickers=new WeakMap();
  let renderPiece,job;
  function renderVisible(){
    clearTimeout(job);
    if(!renderPiece||signal.aborted)return;
    const pending=Array.from(room.querySelectorAll('[data-piece] img'),img=>({
      img,row:shown[img.closest('[data-piece]').dataset.piece]
    })).filter(({row})=>['pendant','bracelet','necklace'].includes(type(row)));
    function next(){
      if(signal.aborted||!pending.length)return;
      if(!drag){
        const {img,row}=pending.shift();
        try{
          if(!stickers.has(row))stickers.set(row,renderPiece(row.payload));
          img.src=stickers.get(row);
        }catch{/* Keep the original transparent drawing on unsupported GPUs. */}
      }
      if(pending.length)job=setTimeout(next,48);
    }
    job=setTimeout(next,80);
  }
  function preview(row){
    if(!thumbs.has(row))thumbs.set(row,workThumbnail(row,true));
    return thumbs.get(row);
  }
  const say=(msg,error=false)=>{clearTimeout(feedback);notice(msg,error);feedback=setTimeout(()=>notice(''),3000);};
  const type=row=>recipeEditor(row.payload)?'recipe':wearSlot(row.payload);
  const groups={all:'全部',recipe:'配方',skirt:'裙装',beads:'串珠',pendant:'挂件',hand:'图样'};
  const matches=(r,k)=>k==='all'||(k==='beads'?['necklace','bracelet'].includes(type(r)):type(r)===k);
  const list=()=>!rows.length||filter==='examples'?examples:rows.filter(r=>matches(r,filter));
  function actions(){
    const r=selected;
    q('.sr-actions').innerHTML=!r?`<span title="作品保存在当前浏览器，请定期备份">${filter==='recipe'?'选择配方进行编辑或打包':(rows.length?rows.length+' 件本机作品':'示例作品')+' · 点击或拖到人物'}</span>`:
      `<strong>${esc(r.name)}</strong>
      ${(recipeEditor(r.payload)||wearSlot(r.payload)!=='hand')?'<button data-hold>手持</button>':''}
      ${r.example?'':`${editable(r)?`<button data-open="${esc(r.id)}">编辑</button>`:''}
      ${r.payload.schema==='ww-color-set'&&r.payload.colors?.length<=64?`<button data-stripes-from="${esc(r.id)}">制条带</button>`:''}
      ${recipeEditor(r.payload)?`<button data-pack="${esc(r.id)}">打包为节点</button>`:''}
      <button data-export="${esc(r.id)}">导出</button><button data-delete="${esc(r.id)}">移除</button>`}`;
  }
  const isSelected=row=>recipeEditor(row.payload)?selected?.id===row.id:Object.values(look).some(item=>item.id===row.id);
  function paint(){
    const all=list(),count=Math.max(1,Math.ceil(all.length/perPage));
    page=Math.min(Math.max(0,page),count-1);
    shown=all.slice(page*perPage,(page+1)*perPage);
    q('nav').innerHTML=rows.length?Object.entries(groups).filter(([k])=>rows.some(r=>matches(r,k))).map(([k,label])=>
      `<button data-group="${k}" aria-pressed="${filter===k}">${label}</button>`).join('')+
      `<button data-group="examples" aria-pressed="${filter==='examples'}">示例</button>`:'<span>试搭示例</span>';
    q('output').textContent=(page+1)+' / '+count;
    room.querySelectorAll('[data-step]').forEach(b=>b.disabled=count===1);
    const n=wideLayout?2:1;
    const columns=Array.from({length:n*2},()=>({height:0,items:[]}));
    shown.forEach((row,i)=>{
      const side=i%2,group=columns.slice(side*n,side*n+n);
      const col=group.reduce((a,b)=>a.height<=b.height?a:b);
      const weight=({pendant:1.55,skirt:.84,necklace:1.2,bracelet:1,recipe:.85})[type(row)]||1;
      col.height+=weight;
      col.items.push(`<button class="sr-piece" data-piece="${i}" data-weight="${weight}" aria-label="${esc(row.name)}" aria-pressed="${isSelected(row)}">
        ${preview(row)}<span class="sr-name">${esc(row.name)}</span></button>`);
    });
    walls.forEach((w,i)=>w.innerHTML=columns.slice(i*n,i*n+n).filter(c=>c.items.length).map(c=>'<div class="sr-col">'+c.items.join('')+'</div>').join(''));
    for(const piece of room.querySelectorAll('[data-weight]'))piece.style.flex=piece.dataset.weight;
    renderVisible();
    actions();
  }
  function update(){
    rig?.apply(user?.wardrobe||{},{isAdmin:user?.role==='admin',user:{...user,workshopLook:look}});
    viewer?.invalidate();
    q('.sr-worn').innerHTML=Object.entries(slots).filter(([k])=>look[k]).map(([k,label])=>
      `<button data-off="${k}" title="取下${esc(look[k].name)}">${label} ×</button>`).join('')||'<span>拖动旋转</span>';
    for(const b of room.querySelectorAll('[data-piece]'))b.setAttribute('aria-pressed',String(isSelected(shown[b.dataset.piece])));
    const clean=JSON.stringify(look)===JSON.stringify(saved);
    q('[data-save]').disabled=saving||clean||!rig;
    q('[data-save]').textContent=saving?'保存中…':user?'保存形象':'登录保存';
    q('[data-reset]').disabled=clean;
    actions();
  }
  async function wear(r,slot=wearSlot(r.payload)){
    const request=++serial;
    selected=r;actions();
    try{
      const payload=slot==='hand'&&!['pendant','bracelet','necklace'].includes(wearSlot(r.payload))?await printOf(r):r.payload;
      if(request!==serial||signal.aborted)return;
      const next={...look};
      for(const k of Object.keys(next))if(next[k].id===r.id)delete next[k];
      next[slot]={id:r.id,name:r.name,payload};
      look=next;update();
    }catch{say('暂时无法试搭这件作品',true);}
  }
  async function save(){
    if(saving)return;
    if(!user){
      const session=await fetch('/api/auth/session',{cache:'no-store',signal}).then(r=>r.json()).catch(()=>null);
      if(session?.user){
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
      if(recipeEditor(row.payload)){
        selected=selected?.id===row.id?null:row;
        serial++;
        update();return;
      }
      const slot=Object.keys(look).find(k=>look[k].id===row.id);
      if(slot)takeOff(slot);
      else wear(row);
    }
    if(d.off)takeOff(d.off);
    if(d.hold!==undefined&&selected)wear(selected,'hand');
    if(d.reset!==undefined){serial++;look=structuredClone(saved);selected=null;update();}
    if(d.save!==undefined)save();
  });
  // Some touch browsers suppress the first synthetic click after a drag.
  // The removal button is replaced by update(), so it can only fire once.
  on(q('.sr-worn'),'pointerup',e=>{
    if(e.pointerType==='touch'&&e.isPrimary)e.target.closest('[data-off]')?.click();
  });
  on(room,'pointerdown',e=>{
    const b=e.target.closest('[data-piece]');
    if(!b||!e.isPrimary||e.button!==0)return;
    b.setPointerCapture(e.pointerId);
    drag={b,x:e.clientX,y:e.clientY,id:e.pointerId,row:shown[b.dataset.piece]};
  });
  on(room,'pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    if(!drag.ghost){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
      drag.ghost=drag.b.firstElementChild.cloneNode(true);
      drag.ghost.classList.add('sr-ghost');room.append(drag.ghost);
      room.classList.add('is-dragging');
      q('.sr-drop span').textContent=wearSlot(drag.row.payload)==='hand'?'手持':'试穿';
    }
    drag.ghost.style.transform='translate('+e.clientX+'px,'+e.clientY+'px) translate(-50%,-50%)';
    room.classList.toggle('is-hand',overHand(e));
  });
  function overHand(e){
    if(document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-hand]'))return true;
    const wrist=viewer?.projectBone?.('HandR');
    return wrist&&Math.hypot(wrist.x-e.clientX,wrist.y-e.clientY)<28;
  }
  function finish(e){
    if(!drag||e.pointerId!==drag.id)return;
    const {ghost,row,b}=drag;drag=null;
    if(!ghost)return;
    const target=document.elementFromPoint(e.clientX,e.clientY);
    const hand=overHand(e);
    ghost.remove();room.classList.remove('is-dragging','is-hand');
    // Suppress only the compatibility click generated by this pointer release.
    const block=ev=>ev.stopImmediatePropagation();
    b.addEventListener('click',block,{once:true});
    const release=()=>b.removeEventListener('click',block);
    b.addEventListener('pointerdown',release,{once:true});
    setTimeout(()=>{release();b.removeEventListener('pointerdown',release);},450);
    if(e.type==='pointerup'&&target?.closest('.sr-center'))wear(row,hand?'hand':wearSlot(row.payload));
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(room,event,finish);
  let wideLayout;
  function resize(){
    const size=room.clientWidth<760?(room.clientHeight<480?4:room.clientHeight<610?6:room.clientHeight<740?8:10):room.clientHeight<540?8:room.clientHeight<650?12:14;
    const wide=room.clientWidth>=760;
    if(size===perPage&&wide===wideLayout)return;
    wideLayout=wide;
    page=Math.floor((page*(perPage||0))/size);perPage=size;paint();
  }
  const observer=new ResizeObserver(resize);observer.observe(room);resize();update();
  Promise.all([import('../viewer.js'),import('../library/profile-wardrobe.js'),import('./shelf-sticker.js')]).then(([{mountViewer},{createProfileModelRig},{renderSticker}])=>{
    if(signal.aborted)return;
    viewer=mountViewer(stage,{modelUrl:'/experience/shelf-avatar.glb',initialYaw:-10,portraitHeight:2.93,portraitMinWidth:1.44,
      prepareModel(model,renderer){
        renderPiece=design=>renderSticker(renderer,design);
        renderVisible();
        rig=createProfileModelRig(model,{invalidate:()=>viewer?.invalidate(),onError:()=>say('部分服饰未能加载',true)});
        update();
      },onFrame:(dt,yaw,turn,meta)=>rig?.tickIdle(dt,meta?.paused,turn,meta?.reset),
      onError:()=>say('人物加载失败，请检查模型资源',true)});
  }).catch(()=>say('无法显示人物，请检查浏览器图形加速',true));
  signal.addEventListener('abort',()=>{clearTimeout(job);clearTimeout(feedback);observer.disconnect();rig?.dispose();viewer?.cleanup();},{once:true});
  return {refresh(next){rows=next;filter='all';selected=null;page=0;paint();update();}};
}
