import {assetImagePath} from '../../library/asset-color-source.js';
import {parsePalette} from '../skirt-model.js';
import {parseColorSet} from '../swatches.js';

function preview(palette){
  const canvas=document.createElement('canvas');
  canvas.width=420;canvas.height=240;
  const ctx=canvas.getContext('2d'),vertical=palette.direction==='vertical';
  const total=palette.stripes.reduce((s,b)=>s+b.weight,0);
  const size=vertical?canvas.width:canvas.height;
  let start=0,pos=0;
  for(const {weight,color} of palette.stripes){
    pos+=weight;
    const end=Math.round(size*pos/total);
    ctx.fillStyle=color;
    if(vertical)ctx.fillRect(start,0,end-start,canvas.height);
    else ctx.fillRect(0,start,canvas.width,end-start);
    start=end;
  }
  return canvas;
}

export function openDrawer({shelf,signal,current,save,open,reference,images=false}){
  const dialog=document.createElement('dialog');
  dialog.className='il-drawer';
  dialog.setAttribute('aria-label','IrisLoom 抽屉');
  dialog.innerHTML=`<header><h2>抽屉</h2><button data-close aria-label="关闭抽屉">×</button></header>
    <form><div class="il-current"></div><label>当前条带<input required type="text" maxlength="100" aria-label="作品名称"></label>
      <button data-save type="submit">存入抽屉</button><button data-copy type="submit">另存一份</button></form>
    <div class="il-tabs"><button data-tab="ww-stripe-palette">条带</button><button data-tab="ww-color-set">色卡</button><button data-tab="ww-wiki-image">图片</button></div>
    <div class="il-library"></div><p role="status"></p>
    <div class="il-confirm" hidden><span>当前修改尚未保存。</span><button data-stay>取消</button><button data-replace>放弃修改并打开</button></div>`;
  const q=s=>dialog.querySelector(s),grid=q('.il-library'),status=q('[role=status]');
  const state=current();
  q('input').value=state.name;
  q('.il-current').append(preview(state.palette));
  q('[data-copy]').hidden=!state.id;
  if(state.id)q('[data-save]').textContent='保存修改';
  let tab=images?'ww-wiki-image':'ww-stripe-palette';
  const close=()=>dialog.close();
  const remove=()=>{signal.removeEventListener('abort',remove);window.removeEventListener('ww-shelf-refresh',render);dialog.remove()};
  signal.addEventListener('abort',remove,{once:true});
  dialog.onclose=remove;
  q('[data-close]').onclick=close;
  q('form').onsubmit=e=>{
    e.preventDefault();
    try{
      save(q('input').value.trim(),e.submitter===q('[data-copy]'));
      close();
    }catch(err){status.textContent=err.message}
  };
  function choose(id){
    try{
      const row=shelf.list().find(r=>r.id===id&&r.payload?.schema===tab);
      if(!row)throw Error('这份作品已移除，请重新选择。');
      if(tab==='ww-wiki-image')reference(row);
      else if(tab==='ww-color-set'){
        const {colors}=parseColorSet(row.payload);
        open(row,parsePalette(colors.map(color=>({color,weight:1}))),true);
      }else open(row,parsePalette(row.payload),!!row.material);
      close();
    }catch(err){status.textContent=err.message}
  }
  function render(){
    q('.il-confirm').hidden=true;
    status.textContent='';
    grid.replaceChildren();
    dialog.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab));
    try{
      const rows=shelf.list().filter(r=>r.payload?.schema===tab).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
      for(const row of rows){
        const item=document.createElement('button'),title=document.createElement('strong'),info=document.createElement('span');
        let art;
        try{
          if(tab==='ww-wiki-image'){
            const url=assetImagePath(row.payload.path);
            if(!url)continue;
            art=new Image();art.src=url;art.alt='';art.loading='lazy';
            info.textContent='用作参考图';
          }else if(tab==='ww-color-set'){
            const {colors}=parseColorSet(row.payload);
            art=preview({stripes:colors.map(color=>({color,weight:1})),direction:'vertical'});
            item.disabled=colors.length>64;
            info.textContent=colors.length+' 色 · '+(item.disabled?'超过 64 条上限':'转为等宽条带');
          }else{
            const palette=parsePalette(row.payload);
            art=preview(palette);
            info.textContent=palette.stripes.length+' 条 · '+(row.id===state.id?'当前作品':row.material?'作为副本打开':'打开');
          }
        }catch{continue}
        title.textContent=row.name;item.title=row.name;
        item.append(art,title,info);
        item.onclick=()=>{
          if(state.dirty&&tab!=='ww-wiki-image'){
            q('.il-confirm').hidden=false;
            q('[data-replace]').onclick=()=>choose(row.id);
            q('[data-stay]').onclick=()=>{q('.il-confirm').hidden=true;item.focus()};
            q('[data-stay]').focus();
          }else choose(row.id);
        };
        grid.append(item);
      }
      if(!grid.children.length){
        const p=document.createElement('p');
        p.textContent=tab==='ww-wiki-image'?'还没有收藏的图片':tab==='ww-color-set'?'还没有保存的色卡':'存入的条带会显示在这里';
        grid.append(p);
      }
    }catch(err){status.textContent=err.message}
  }
  dialog.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render()});
  window.addEventListener('ww-shelf-refresh',render);
  document.body.append(dialog);render();dialog.showModal();
}
