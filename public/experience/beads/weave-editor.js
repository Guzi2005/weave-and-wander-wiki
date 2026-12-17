import {syliankaIndex,patterns,makeWeave,parseWeave,trimFringe,paintSites,resizeWeave,pieces,grids,forms,finishes,slots} from './weave-model.js';
import {beadLayout} from './weave-layout.js';
import {weaveArt,weaveSvg,beadSymbol} from './weave-art.js';
import {nameDrawing} from '../drawing-name.js';
import {packRecipe,unpackRecipe} from '../recipe-node.js';

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const tools={brush:'涂珠',erase:'取下',fill:'填充',replace:'换同色',pick:'吸色',select:'框选',trim:'剪流苏',pan:'移动'};
const options=o=>Object.entries(o).map(([key,v])=>`<option value="${key}">${v}</option>`).join('');
const button=(id,text)=>`<button type="button" data-bw="${id}">${text}</button>`;
const select=(key,label,o)=>`<label>${label}<select data-field="${key}">${options(o)}</select></label>`;
const number=(key,label,min,max,step=1)=>`<label>${label}<input type="number" data-field="${key}" min="${min}" max="${max}" step="${step}"></label>`;
const svg=(g,art)=>`<svg viewBox="${g.x0} ${g.y0} ${g.w} ${g.h}" aria-hidden="true">${art}</svg>`;
function thumbs(){
  return patterns.map((_,i)=>i).sort((a,b)=>Number(b>=syliankaIndex)-Number(a>=syliankaIndex)).map(i=>{
    const {name}=patterns[i];
    const d=makeWeave(i),g=beadLayout(d);
    // Show a legible section of long bands at swatch scale.
    if(d.kind==='band'){
      g.w=21;g.x0=-10.5;
      g.sites=g.sites.filter(p=>p&&Math.abs(p.x)<12);
      g.links=g.links.filter(l=>Math.abs(l.a.x)<12||Math.abs(l.b.x)<12);
    }
    return button('style-'+i,svg(g,weaveArt(d,g,{prefix:'ex'+i+'c'}))+'<span>'+name+'</span>');
  }).join('');
}
function download(data,name,type){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}));
  link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}
async function png(d,name){
  const img=new Image();
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(weaveSvg(d));
  await img.decode();
  const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
  c.getContext('2d').drawImage(img,0,0);
  c.toBlob(b=>{if(b)download(b,name+'.png')});
}
export function mountWeave({root,frame,shelf,entry,signal,notice}){
  let d=entry?parseWeave(entry.payload):makeWeave(syliankaIndex),name=entry?.name||patterns[syliankaIndex].name,id=entry?.id;
  let g,ink=1,tool='brush',flat=false,guide=false,mirrorX=false,mirrorY=false,repeat=0;
  let zoom=1,tx=0,ty=0,drag,region,stamp,raf,style=entry?-1:syliankaIndex;
  const past=[],future=[];
  frame(`<div class="bw">
    <div class="bw-top"><a href="#/experience/beads">珠串</a><strong title="Силянка · 珠织编辑器">西良卡</strong><span data-name></span>
      ${button('undo','撤销')}${button('redo','重做')}${button('files','文件')}${button('save','存入抽屉')}</div>
    <div class="bw-files" hidden>${button('copy','另存为')}${button('png','透明 PNG')}${button('svg','成品 SVG')}${button('chart','配色图纸')}${button('export','导出配方')}${button('import','导入配方')}<input type="file" hidden accept=".json"></div>
    <main class="bw-main">
      <div class="bw-toolbar">${Object.entries(tools).map(([k,v])=>button(k,v)).join('')}</div>
      <div class="bw-stage" tabindex="0" aria-label="珠织画布，点按或拖动珠子编辑，滚轮缩放">
        <svg xmlns="http://www.w3.org/2000/svg"><g data-world></g><g data-marks></g></svg>
      </div>
      <div class="bw-status"><span data-readout></span>${button('flat','展开')}${button('wire','看线迹')}${button('minus','−')}${button('fit','适应')}${button('plus','＋')}</div>
    </main>
    <aside class="bw-side">
      <div class="bw-tabs">${button('edit','编辑')}${button('styles','选款')}${button('list','用料')}</div>
      <div class="bw-scroll">
        <section data-page="styles" hidden><div class="bw-thumbs"></div></section>
        <section data-page="edit">
          <button class="bw-current" data-bw="styles"><span data-thumbnail></span><span data-title></span><span>换款 ›</span></button>
          <div class="bw-line"><b>珠色</b><input type="color" aria-label="修改当前珠色"><span data-hex></span>${button('add','＋ 新色')}</div>
          <div class="bw-colors"></div>
          <div class="bw-line">${button('mx','左右镜像')}${button('my','上下镜像')}<label>每 <input data-repeat type="number" min="0" max="160" value="0"> 列</label></div>
          <p data-help></p>
          <div data-selection hidden><div class="bw-line">${button('cut','清空选区')}${button('flip','翻转')}${button('stamp','复制粘贴')}${button('repeat','铺满一行')}</div></div>
          <div class="bw-fields">${select('kind','成品',pieces)}${select('grid','排布',grids)}
            ${number('cols','列数',3,160)}${number('rows','行数',2,60)}${number('fringe','主体行数',1,60)}${number('size','珠径 mm',1,6,.1)}
            ${select('form','珠形',forms)}${select('finish','光泽',finishes)}
            <label>五金<input type="color" data-field="metal"></label>${button('tube','管珠用当前色')}
          </div>
          <p>主体下方各列自然垂成流苏。调小主体行数可加长流苏。</p>
          <div class="bw-line">${button('clear','清空珠子')}${button('solid','整片铺色')}${button('blank','新建空白')}</div>
        </section>
        <section data-page="list" hidden></section>
      </div>
    </aside></div>`);
  const host=root.querySelector('.bw'),q=s=>host.querySelector(s),stage=q('.bw-stage'),world=q('[data-world]');
  const btn=k=>q('[data-bw="'+k+'"]');
  const pressed=(k,b)=>btn(k).setAttribute('aria-pressed',String(!!b));
  const snapshot=()=>({d:structuredClone(d),name,id,style});
  function commit(old){
    if(JSON.stringify(old)===JSON.stringify(snapshot()))return;
    past.push(old);if(past.length>80)past.shift();future.length=0;
  }
  function page(key){
    for(const s of host.querySelectorAll('[data-page]')){s.hidden=s.dataset.page!==key;pressed(s.dataset.page,!s.hidden)}
    if(key==='styles'&&!q('.bw-thumbs').children.length)q('.bw-thumbs').innerHTML=thumbs();
    q('.bw-scroll').scrollTop=0;
  }
  function fit(){zoom=1;tx=ty=0}
  function position(){
    const w=stage.clientWidth,h=stage.clientHeight;
    const scale=Math.min((w-32)/g.w,(h-26)/g.h)*zoom;
    const m=`translate(${w/2+tx} ${h/2+ty}) scale(${Math.max(.05,scale)}) translate(${-g.x0-g.w/2} ${-g.y0-g.h/2})`;
    world.setAttribute('transform',m);q('[data-marks]').setAttribute('transform',m);
    btn('fit').textContent=Math.round(100*zoom)+'%';
  }
  function mark(){
    const box=q('[data-marks]');
    box.innerHTML=region?g.sites.filter(p=>p&&p.col>=region.x&&p.col<=region.r&&p.row>=region.y&&p.row<=region.b)
      .map(p=>`<circle cx="${p.x}" cy="${p.y}" r=".56" fill="#ffffff44" stroke="#c44726" stroke-width=".09"/>`).join(''):'';
  }
  function draw(){
    g=beadLayout(d,flat);
    world.innerHTML=weaveArt(d,g,{guide,empty:tool!=='pan'});
    position();mark();
    const total=g.counts.reduce((a,b)=>a+b,0);
    q('[data-readout]').textContent=d.cols+' × '+d.rows+' · '+total+' 颗';
    return total;
  }
  function controls(){
    btn('undo').disabled=!past.length;btn('redo').disabled=!future.length;
    for(const k of Object.keys(tools))pressed(k,k===tool);
    for(const [k,v] of Object.entries({mx:mirrorX,my:mirrorY,wire:guide,flat}))pressed(k,v);
    btn('flat').textContent=flat?'看成品':'展开';
    q('[data-name]').textContent=name;q('[data-title]').textContent=pieces[d.kind]+' · '+grids[d.grid];
    stage.dataset.tool=tool;
    ink=clamp(ink,0,d.palette.length-1);
    const color=d.palette[ink];
    q('.bw-line input[type=color]').value=color;q('[data-hex]').textContent=color.toUpperCase();
    q('.bw-colors').innerHTML=d.palette.map((c,i)=>button('ink-'+i,`<svg viewBox="-.65 -.65 1.3 1.3"><defs>${beadSymbol(c,'sw'+i,d.form,d.finish)}</defs><use href="#sw${i}"/></svg>`)).join('');
    d.palette.forEach((c,i)=>{btn('ink-'+i).setAttribute('aria-label','珠色 '+String.fromCharCode(65+i)+' '+c);pressed('ink-'+i,ink===i)});
    btn('add').disabled=d.palette.length===16;
    q('[data-selection]').hidden=!region;
    for(const field of host.querySelectorAll('[data-field]'))field.value=d[field.dataset.field];
    q('[data-field=fringe]').max=d.rows;
    q('[data-repeat]').value=repeat;
    btn('trim').hidden=d.fringe===d.rows;
    btn('tube').hidden=d.grid!=='net';
    q('[data-help]').textContent=({brush:'拖动上色，点空位补珠。右键取下，重复间隔为 0 时只画一次。',erase:'拖过要取下的珠子。选涂珠可在空位补回。',fill:'点一颗珠，沿相连的同色区域填充。',replace:'点一颗珠，替换整件作品的同色珠。',pick:'点成品上的珠子吸取颜色。',trim:'沿流苏末端拖出轮廓，空位用当前珠色补齐。可配合左右镜像。',select:'拖出一块图案，可翻转、平铺或复制。',stamp:'点选粘贴位置，以左上角为起点。',pan:'拖动画布，滚轮缩放。点百分数复位。'})[tool];
  }
  function refresh(){
    cancelAnimationFrame(raf);raf=0;
    const total=draw();controls();
    const thumb=beadLayout(d);
    q('[data-thumbnail]').innerHTML=svg(thumb,weaveArt(d,thumb,{prefix:'mini'}));
    const geometry=flat&&d.grid==='lace'?thumb:g;
    const tubes=g.links.filter(l=>l.tube).length;
    q('[data-page=list]').innerHTML=`<h3>${pieces[d.kind]} · ${total} 颗</h3>
      <p>按单件计数，耳饰成对制作时用量加倍。尺寸按珠径和珠位估算，不含五金。</p>
      <p>展开约 ${(d.cols*geometry.dx*d.size/10).toFixed(1)} × ${((d.fringe*geometry.dy+d.rows-d.fringe)*d.size/10).toFixed(1)} cm</p>`+
      g.counts.map((count,i)=>count?`<button class="bw-count" data-bw="ink-${i}"><i></i>${String.fromCharCode(65+i)} · ${d.palette[i]}<b>${count} 颗</b></button>`:'').join('')+
      (tubes?`<p>其中管珠 ${tubes} 颗，色号 ${String.fromCharCode(65+d.link)}。</p>`:'')+'<p>线迹显示珠子之间的连接关系。可导出带字母色号的配色图纸。</p>';
    for(const b of host.querySelectorAll('.bw-count'))b.firstChild.style.backgroundColor=d.palette[+b.dataset.bw.slice(4)];
  }
  function reset(){region=stamp=null;tool='brush';mirrorX=mirrorY=false;repeat=0;fit()}
  function undo(back){
    const stack=back?past:future;
    if(!stack.length)return;
    (back?future:past).push(snapshot());({d,name,id,style}=stack.pop());reset();refresh();
  }
  function zoomAt(z,x=0,y=0){
    z=clamp(z,.5,18);
    tx=x+(tx-x)*z/zoom;ty=y+(ty-y)*z/zoom;zoom=z;position();
  }
  function save(copy){
    nameDrawing(root,signal,name,clean=>{
      const row=shelf.put({id:copy?undefined:id,kind:'drawing',name:clean,payload:parseWeave(d)});
      id=row.id;name=clean;controls();notice('已存入抽屉');
    });
  }
  function selectedArea(){
    const rows=[];
    for(let y=region.y;y<=region.b;y++)rows.push(d.cells.slice(y*d.cols+region.x,y*d.cols+region.r+1));
    return rows;
  }
  function paste(block,x,y,tile=false){
    const cells=[...d.cells];
    for(let j=0;j<block.length&&y+j<d.rows;j++)for(let i=x;i<(tile?d.cols:Math.min(d.cols,x+block[j].length));i++)
      cells[(y+j)*d.cols+i]=block[j][(i-x)%block[j].length];
    d.cells=cells.join('');
  }
  async function action(k){
    const files=q('.bw-files');files.hidden=k==='files'?!files.hidden:true;
    if(k==='files')return;
    if(['edit','styles','list'].includes(k))return page(k);
    if(k==='undo'||k==='redo')return undo(k==='undo');
    if(k==='save'||k==='copy')return save(k==='copy');
    if(k==='png')return png(d,name);
    if(k==='svg'||k==='chart')return download(weaveSvg(d,k==='chart'),name+(k==='chart'?'-配色图':'')+'.svg','image/svg+xml');
    if(k==='export')return download(JSON.stringify(packRecipe({name,payload:d})),name+'.node.json','application/json');
    if(k==='import')return q('input[type=file]').click();
    if(k==='minus'||k==='plus')return zoomAt(zoom*(k==='minus'?.8:1.25));
    const old=snapshot();
    if(k==='fit')fit();
    if(k==='flat'){flat=!flat;fit()}
    if(k==='wire')guide=!guide;
    if(k==='mx')mirrorX=!mirrorX;
    if(k==='my')mirrorY=!mirrorY;
    if(Object.hasOwn(tools,k)){tool=k;region=null}
    if(k.startsWith('style-')){
      style=+k.slice(6);d=makeWeave(style);id=undefined;name=patterns[style].name;ink=1;reset();page('edit');
    }
    if(k.startsWith('ink-')){ink=+k.slice(4);if(!['replace','fill'].includes(tool))tool='brush';page('edit')}
    if(k==='add'&&d.palette.length<16){ink=d.palette.push('#946fa9')-1;tool='brush'}
    if(k==='tube')d.link=ink;
    if(k==='solid'||k==='clear'||k==='blank'){
      if(k==='blank'){id=undefined;name='我的珠织';reset()}
      d.cells=(k==='solid'?slots[ink]:'.').repeat(d.cols*d.rows);
    }
    if(region){
      if(k==='stamp'){stamp=selectedArea();region=null;tool='stamp'}
      if(k==='flip')paste(selectedArea().map(row=>[...row].reverse().join('')),region.x,region.y);
      if(k==='cut')paste(selectedArea().map(row=>'.'.repeat(row.length)),region.x,region.y);
      if(k==='repeat')paste(selectedArea(),region.x,region.y,true);
    }
    commit(old);refresh();
  }
  host.addEventListener('click',e=>{
    const k=e.target.closest('[data-bw]')?.dataset.bw;
    if(k)action(k).catch(e=>notice(e.message,true));
  },{signal});
  host.addEventListener('change',async e=>{
    const el=e.target,key=el.dataset.field,old=snapshot();
    try{
      if(el.type==='file'){
        const file=el.files[0];el.value='';if(!file)return;
        if(file.size>150000)throw Error('图纸过大');
        const row=unpackRecipe(JSON.parse(await file.text()));d=parseWeave(row.payload);id=undefined;name=row.name;reset();
      }else if(el.hasAttribute('data-repeat'))repeat=clamp(Math.round(+el.value),0,160);
      else if(!el.checkValidity()||!el.value)throw Error('请输入范围内的数值');
      else if(key==='cols'||key==='rows'){
        d=resizeWeave(d,key==='cols'?+el.value:d.cols,key==='rows'?+el.value:d.rows);region=null;fit();
      }else if(key){
        d=parseWeave({...d,[key]:el.type==='number'?+el.value:el.value});
        if(d.rows===d.fringe&&tool==='trim')tool='brush';
        if(key==='grid'||key==='kind')fit();
      }else if(el.type==='color')d.palette[ink]=el.value;
      commit(old);
    }catch(error){notice(error.message,true)}
    refresh();
  },{signal});
  function nearest(e){
    const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(world.getScreenCTM().inverse());
    let best=.83,pick;
    for(const p of g.sites)if(p){
      const r=Math.hypot(p.x-x,p.y-y);
      if(r<best){best=r;pick=p}
    }
    for(const p of g.insets){
      const r=Math.hypot(p.x-x,p.y-y);
      if(r<best){best=r;pick=p.parent}
    }
    return pick;
  }
  function apply(p){
    const k=drag.tool;
    if(k==='pick'&&p.slot>=0){ink=p.slot;tool='brush';controls();return}
    if(k==='select'){
      const a=drag.first;
      region={x:Math.min(a.col,p.col),r:Math.max(a.col,p.col),y:Math.min(a.row,p.row),b:Math.max(a.row,p.row)};
      mark();return;
    }
    if(k==='stamp'){paste(stamp,p.col,p.row)}
    else if(k!=='pick'){
      const from=drag.last||p,steps=Math.max(1,Math.abs(from.col-p.col),Math.abs(from.row-p.row));
      for(let i=1;i<=steps;i++){
        const x=Math.round(from.col+(p.col-from.col)*i/steps),y=Math.round(from.row+(p.row-from.row)*i/steps);
        d.cells=k==='trim'?trimFringe(d,x,y,slots[ink],mirrorX):paintSites(d,y*d.cols+x,k,{ink:slots[ink],mirrorX,mirrorY,repeat});
      }
    }
    drag.last=p;
    if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw()});
  }
  stage.addEventListener('pointerdown',e=>{
    if(drag)return;
    e.preventDefault();stage.setPointerCapture(e.pointerId);
    const p=nearest(e);
    drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,tx,ty,old:snapshot(),first:p,
      tool:!p||e.button===1||e.shiftKey?'pan':e.button===2?'erase':e.altKey?'pick':tool};
    if(drag.tool!=='pan')apply(p);
  },{signal});
  stage.addEventListener('pointermove',e=>{
    if(drag?.pointer!==e.pointerId)return;
    if(drag.tool==='pan'){tx=drag.tx+e.clientX-drag.x;ty=drag.ty+e.clientY-drag.y;position();return}
    if(!['select','brush','erase','trim'].includes(drag.tool))return;
    const p=nearest(e);if(p&&p.i!==drag.last?.i)apply(p);
  },{signal});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,e=>{
    if(drag?.pointer!==e.pointerId)return;
    commit(drag.old);drag=null;refresh();
  },{signal});
  stage.addEventListener('contextmenu',e=>e.preventDefault(),{signal});
  stage.addEventListener('wheel',e=>{
    e.preventDefault();const r=stage.getBoundingClientRect();
    zoomAt(zoom*Math.exp(-.0015*e.deltaY),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
  },{passive:false,signal});
  window.addEventListener('keydown',e=>{
    if(drag||e.target.closest('input,select,dialog'))return;
    if(e.key==='Escape'){q('.bw-files').hidden=true;region=null;tool='brush';refresh()}
    if(!e.ctrlKey&&!e.metaKey)return;
    const k=e.key.toLowerCase();
    if(['z','y','s'].includes(k)){e.preventDefault();if(k==='s')save(false);else undo(k==='z'&&!e.shiftKey)}
  },{signal});
  const observer=new ResizeObserver(position);observer.observe(stage);
  signal.addEventListener('abort',()=>{observer.disconnect();cancelAnimationFrame(raf)},{once:true});
  page('edit');refresh();
}
