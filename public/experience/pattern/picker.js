import {placed,stampSvg} from './catalog.js';
import {capture} from './pixels.js';

const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/\s/g,'').replace(/图版0/,'图版');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const local=src=>typeof src==='string'&&(/^\/(?![\/\\])/.test(src)||src.startsWith('data:image/'));
function picture(row){
  if(row.cell){
    const {index,cols,rows}=row.cell;
    return `<svg viewBox="${index%cols} ${Math.floor(index/cols)} 1 1" aria-hidden="true"><image href="${esc(row.cover)}" width="${cols}" height="${rows}"/></svg>`;
  }
  if(row.key&&!row.cover)return '<svg viewBox="0 0 100 100">'+stampSvg(placed({w:100,h:100},row.key,92))+'</svg>';
  return local(row.cover)?`<img loading="lazy" alt="" src="${esc(row.cover)}">`:'';
}
function loadImage(src){
  if(!local(src))throw Error('未找到站内图像');
  const img=new Image();
  img.src=src;
  return img.decode().then(()=>img);
}
function cropPanel(panel,img,done,back){
  panel.innerHTML='<div class="mu-source"></div><footer><button type="button">返回</button><label><input type="checkbox"> 白底转透明</label><button type="button">贴入整图</button></footer>';
  const stage=panel.querySelector('.mu-source'),canvas=document.createElement('canvas');
  const [cancel,apply]=panel.querySelectorAll('button');
  const w=img.naturalWidth,h=img.naturalHeight;
  const ratio=Math.min(1,600/w,355/h);
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  stage.append(canvas);
  const ctx=canvas.getContext('2d');
  let start,box;
  function draw(){
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    if(box){
      ctx.save();ctx.scale(canvas.width/w,canvas.height/h);
      ctx.beginPath();ctx.rect(0,0,w,h);ctx.rect(...box);ctx.fillStyle='#182b4e99';ctx.fill('evenodd');
      ctx.strokeStyle='#1581bd';ctx.lineWidth=2/ratio;ctx.strokeRect(...box);ctx.restore();
    }
    apply.textContent=box?'贴入选区':'贴入整图';
  }
  draw();
  const point=e=>{
    const r=canvas.getBoundingClientRect();
    return [Math.max(0,Math.min(w,Math.round((e.clientX-r.left)*w/r.width))),Math.max(0,Math.min(h,Math.round((e.clientY-r.top)*h/r.height)))];
  };
  canvas.onpointerdown=e=>{start=point(e);box=null;canvas.setPointerCapture(e.pointerId);draw()};
  canvas.onpointermove=e=>{
    if(!start)return;
    const [x,y]=point(e),[a,b]=start;
    box=Math.abs(x-a)>2&&Math.abs(y-b)>2?[Math.min(x,a),Math.min(y,b),Math.abs(x-a),Math.abs(y-b)]:null;draw();
  };
  canvas.onlostpointercapture=()=>{start=null};
  cancel.onclick=back;
  apply.onclick=()=>done(box??[0,0,w,h],panel.querySelector('input').checked);
}

export function setupPicker(root,insert){
  const dialog=document.createElement('dialog');
  dialog.className='mu-picker';
  dialog.ariaLabel='从纹样库贴入';
  dialog.innerHTML=`<header>
      <button type="button" class="mu-up" aria-label="上一级" hidden>‹</button>
      <strong>纹样库</strong>
      <input type="search" aria-label="搜索纹样" placeholder="搜索纹样">
      <button type="button" aria-label="关闭纹样库" autofocus>×</button>
    </header>
    <nav aria-label="纹样分类"></nav><div class="mu-results"></div><div class="mu-pages"></div>`;
  root.append(dialog);
  const search=dialog.querySelector('input'),results=dialog.querySelector('.mu-results'),nav=dialog.querySelector('nav');
  const up=dialog.querySelector('.mu-up'),controls=dialog.querySelector('.mu-pages');
  up.onclick=()=>{trail.pop();reset()};
  let trail=[],tag='',page=0,version=0,tags=[];
  const reset=()=>{tag='';page=0;search.value='';show()};
  function show(){
    const current=trail.at(-1);
    if(!current)return;
    version++;
    results.classList.remove('mu-crop');
    results.classList.toggle('mu-directories',trail.length===1&&!search.value.trim());
    nav.replaceChildren();
    controls.replaceChildren();
    up.hidden=trail.length===1;
    const title=dialog.querySelector('strong');
    title.textContent=title.title=up.hidden?'纹样库':current.title;
    if(!up.hidden)trail.forEach((folder,i)=>{
      const b=document.createElement('button');
      b.type='button';b.textContent=folder.title;b.ariaCurrent=i===trail.length-1?'page':'false';
      b.onclick=()=>{trail.length=i+1;reset()};nav.append(b);
    });
    let list=current.children.filter(row=>!tag||row.tags?.includes(tag));
    if(current.id==='jp-kamon'){
      const filter=document.createElement('select');filter.ariaLabel='家纹分类';
      filter.add(new Option('全部家纹',''));
      for(const t of tags)filter.add(new Option(t,t));
      filter.value=tag;filter.onchange=()=>{tag=filter.value;page=0;show()};controls.append(filter);
    }
    const q=normalize(search.value);
    if(q){
      const hits=[];
      function find(row,ancestor=''){
        const text=ancestor+' '+[row.title,row.detail,row.aliases,row.id,row.key,row.tags?.join(' ')].join(' ');
        if(row.children)row.children.forEach(child=>find(child,text));
        else if(normalize(text).includes(q))hits.push(row);
      }
      list.forEach(row=>find(row));list=hits;
    }
    const batch=30,start=page*batch;
    const rows=list.slice(start,start+batch);
    results.innerHTML=rows.map((row,i)=>{
      const note=row.children?[row.section,row.count+' 项'].filter(Boolean).join(' · '):row.detail;
      return `<button type="button" data-row="${i}" ${row.key?'data-stamp="'+esc(row.key)+'"':''} title="${esc(row.title)}">
        <div>${picture(row)}</div><span>${row.children&&trail.length>1?'› ':''}${esc(row.title)}</span><small>${esc(note||'')}</small></button>`;
    }).join('')||'<p>没有匹配的纹样</p>';
    if(list.length>batch){
      const pages=document.createElement('span');
      pages.innerHTML='<button type="button" aria-label="上一页">‹</button> '+(page+1)+' / '+Math.ceil(list.length/batch)+' <button type="button" aria-label="下一页">›</button>';
      const [prev,next]=pages.querySelectorAll('button');
      prev.disabled=!page;next.disabled=start+batch>=list.length;
      prev.onclick=()=>{page--;show()};next.onclick=()=>{page++;show()};controls.append(pages);
    }
    results.scrollTop=0;
    results.onclick=async e=>{
      const button=e.target.closest('[data-row]');
      if(!button)return;
      const row=rows[+button.dataset.row];
      if(row.children){trail.push(row);reset();return}
      if(row.key){dialog.close();insert(row.key);return}
      const open=async (src,index=0)=>{
        const id=++version;
        try{
          const img=await loadImage(src);
          if(id!==version||!dialog.open)return;
          const done=(box,mask)=>{
            const pixels=capture(img,row.title,box,mask);
            dialog.close();insert('image:'+row.id,pixels);
          };
          if(row.cell){
            const {index,cols,rows}=row.cell,w=img.naturalWidth/cols,h=img.naturalHeight/rows;
            done([index%cols*w,Math.floor(index/cols)*h,w,h],true);
          }else{
            results.classList.remove('mu-directories');
            results.classList.add('mu-crop');
            controls.textContent=row.title+' · 拖动框选，单击恢复整图';
            cropPanel(results,img,done,show);
            if(row.media.length>1){
              const media=document.createElement('select');
              media.ariaLabel='选择图例';
              row.media.forEach((m,i)=>media.add(new Option(m.label||'图例 '+(i+1),i)));
              media.value=index;
              media.onchange=()=>open(row.media[media.selectedIndex].path,media.selectedIndex);
              controls.prepend(media);
            }
          }
        }catch(error){
          if(id!==version)return;
          if(button.isConnected)button.querySelector('small').textContent='图像加载失败，点击重试';
          else show();
        }
      };
      await open(row.cover,Math.max(0,row.media?.findIndex(m=>m.path===row.cover)??0));
    };
  }
  search.oninput=()=>{page=0;show()};
  dialog.querySelector('header button:last-child').onclick=()=>dialog.close();
  dialog.onclose=()=>{version++;results.replaceChildren();results.onclick=null};
  return async()=>{
    dialog.showModal();
    if(matchMedia('(pointer:fine)').matches){search.focus();search.select()}
    if(trail.length){show();return}
    const id=++version;
    results.textContent='载入分类…';
    try{
      const {loadTree,kamonCategories}=await import('./library-tree.js');
      const tree=await loadTree();
      if(!dialog.open||id!==version)return;
      tags=kamonCategories;trail=[tree];show();
    }catch(error){results.textContent='无法读取纹样库，请关闭后重试。'}
  };
}
