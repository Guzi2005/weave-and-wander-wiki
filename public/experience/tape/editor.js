import {preset,layer,item,title,arrange,resize,wrap,clamp,parseTape,original,resolvePart,finishes,color} from './model.js';
import {characters,rawSvg,raster,unit} from './art.js';
import {sources,library,snapshot,ethnic} from './sources.js';
import {colors} from '../sansheng/recipe.js';
import {nameDrawing} from '../drawing-name.js';

const css=document.createElement('link');
css.rel='stylesheet';css.href='/experience/tape/editor.css';document.head.append(css);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const options=(obj,value)=>Object.entries(obj).map(([id,name])=>`<option value="${esc(id)}" ${String(value)===id?'selected':''}>${esc(name)}</option>`).join('');
const button=(op,text,hint='')=>`<button data-tape="${op}" title="${esc(hint||text)}">${text}</button>`;
const num=(key,v,min,max,label)=>`<input type="number" step=".1" min="${min}" max="${max}" aria-label="${label}" data-field="${key}" value="${+v.toFixed(2)}">`;
const axis=(key,label,v,min,max)=>`<label class="wt-axis">${label}<input type="range" min="${min}" max="${max}" step=".1" value="${v}" data-axis="${key}">${num(key,v,min,max,label)}</label>`;
const pick=(field,obj,v)=>`<select data-field="${field}" aria-label="${field}">${options(obj,v)}</select>`;
const chips=(list)=>list.map(c=>`<i data-color="${c}"></i>`).join('');
const custom=(key,c)=>`<input type="color" value="${c}" data-field="${key}" aria-label="选色">`;
const inherit={inherit:'跟随上级',...finishes};
const templateNames=['绕线小队','抢线团','空白'];
export async function mountTape({root,frame,shelf,drawing,signal,notice}){
  frame(`<div class="wt">
    <aside class="wt-left"><header>纹样库</header>
      <nav>${Object.entries(sources).map(([k,v])=>button('lib:'+k,v)).join('')}</nav>
      <input data-query type="search" placeholder="检索纹样" aria-label="检索纹样">
      <div class="wt-tiles"></div><footer></footer>
    </aside>
    <section class="wt-desk">
      <div class="wt-size"></div>
      <div class="wt-tools">${button('undo','撤销')+button('redo','重做')}<span></span>
        <label><input data-snap type="checkbox" checked>吸附</label>
        <label>视图<input data-zoom type="range" min="35" max="120" value="64" aria-label="视图缩放"></label>
        ${button('fit','适应')}</div>
      <div class="wt-board"><div class="wt-strip"></div></div>
      <div class="wt-arrange">${button('row','水平对齐')+button('even','等距排布')+button('gap','等间隙')+button('clone','复制')+button('remove','删除')}</div>
      <details open class="wt-output"><summary>连续预览</summary><div></div></details>
      <div class="wt-templates"></div>
    </section>
    <aside class="wt-right"><section class="wt-stack"></section>
      <nav>${button('tab:motif','纹样')+button('tab:material','材质')+button('tab:palette','色卡')}</nav>
      <section class="wt-props"></section>
    </aside>
  </div>`);
  const q=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
  const on=(el,event,fn)=>el.addEventListener(event,fn,{signal});
  const view={};
  const caption=q('.xp-hud-caption');
  caption.innerHTML=`<input aria-label="作品名" maxlength="100" value="绕线小队"><button data-tape="roll">3D 预览</button><button data-tape="output">导出</button><button data-tape="save">存入抽屉</button>`;
  const name=caption.querySelector('input');
  let doc=preset(),li=1,mi=-1,tab='motif',type='sewing',catalog=[],page=0,palPage=0,drag,images={},version=0,activeSource='common';
  let inkIndex=0,ethnicColors=[],saved,cardList=[],layerColors=false;
  const past=[],future=[];
  const L=()=>doc.layers[li],M=()=>L().items[mi];
  const state=()=>({doc:structuredClone(doc),li,mi,name:name.value});
  function remember(s=state()){past.push(s);if(past.length>40)past.shift();future.length=0}
  function back(from,to){
    if(!from.length)return;
    to.push(state());const s=from.pop();
    doc=s.doc;li=s.li;mi=s.mi;name.value=s.name;inkIndex=0;refresh();
  }
  function prune(){
    const used=new Set(doc.layers.flatMap(l=>l.items.map(m=>m.key)));
    for(const key of Object.keys(doc.assets))if(!used.has(key))delete doc.assets[key];
  }
  try{
    if(drawing){
      saved=shelf.list().find(r=>r.id===drawing);
      if(!saved)throw Error('请等待抽屉同步后再打开作品');
      doc=parseTape(saved.payload);delete doc.preview;
      li=doc.layers.length-1;name.value=saved.name;
    }
    images=await characters();
  }catch(e){notice(e.message,true);if(drawing)return}
  if(signal.aborted)return;
  const strip=q('.wt-strip'),board=q('.wt-board'),preview=q('.wt-output div'),props=q('.wt-props');
  q('.wt-templates').innerHTML=templateNames.map((t,i)=>`<button data-tape="preset:${i}"><img src="${rawSvg(unit(preset(i),images))}" alt="">${t}</button>`).join('');
  function paint(){
    const width=Math.min(board.clientWidth,(board.clientHeight-54)*doc.length/doc.width/.64)*(+q('[data-zoom]').value/100);
    const w=Math.max(4,width),h=w*doc.width/doc.length;
    const src=rawSvg(unit(doc,images));
    strip.style.cssText=`width:${w}px;height:${h}px;--wt-w:${w}px`;
    strip.classList.toggle('wt-clear',doc.transmission>0);
    strip.innerHTML=`<div class="wt-ghost"></div><div class="wt-main">${unit(doc,images,[li,mi],'active')}</div><div class="wt-ghost"></div><span>${doc.length} mm</span><small>${doc.width} mm</small>`;
    for(const el of [...strip.querySelectorAll('.wt-ghost'),preview])el.style.backgroundImage='url("'+src+'")';
    preview.style.backgroundSize=Math.min(w*.43,96*doc.length/doc.width)+'px 100%';
    preview.style.height=Math.min(96,Math.max(1,w*.43*doc.width/doc.length))+'px';
    q('[data-tape=undo]').disabled=!past.length;
    q('[data-tape=redo]').disabled=!future.length;
  }
  function dimensions(){
    q('.wt-size').innerHTML=`<label>带宽 ${num('width',doc.width,5,100,'带宽')} mm</label>
      ${pick('spec',{'':'常用规格',10:'10 mm',15:'15 mm',20:'20 mm',25:'25 mm',30:'30 mm',40:'40 mm',50:'50 mm'},'')}
      <label>循环 ${num('length',doc.length,10,500,'循环长度')} mm</label>`;
  }
  function stack(){
    q('.wt-stack').innerHTML=`<header>图层 <span></span>${button('up','↑','上移图层')+button('down','↓','下移图层')+button('more','＋','新建图层')+button('less','−','删除图层')}</header>
    <div class="wt-layers">${doc.layers.map((l,i)=>`<div class="${li===i?'current':''}">${button('eye:'+i,l.visible?'◉':'○',l.visible?'隐藏':'显示')}<button data-tape="layer:${i}">${esc(l.name)}<small>${l.items.length}</small></button></div>`).reverse().join('')}</div>
    <div class="wt-mode"><input aria-label="图层名称" maxlength="60" data-field="name" value="${esc(L().name)}">${pick('mode',{wrap:'自动跨界',cut:'自由裁切'},L().mode)}</div>`;
  }
  function parts(){
    const m=M();if(!m)return '';
    const list=original(doc,m.key);
    if(!list.length)return '<p>合并图仅支持整图工艺。</p>';
    const palette=L().palette||doc.palette;
    const selected=m.parts[inkIndex];
    const fill=resolvePart(doc,L(),m,inkIndex).fill;
    const selectedColor=selected?.color;
    return `<h4>局部色块</h4><div class="wt-chips">${list.map((c,i)=>`<button data-tape="ink:${i}" title="色块 ${i+1}" aria-pressed="${i===inkIndex}" data-color="${resolvePart(doc,L(),m,i).fill}"></button>`).join('')}</div>
      ${tab==='material'?`<label>色块工艺${pick('partFinish',inherit,selected?.finish||'inherit')}</label>`:
        `<label>颜色${pick('binding',{original:'保留原色',manual:'手动指定',...Object.fromEntries(palette.map((c,i)=>[i,'色卡 '+(i+1)+' · '+c]))},color(selectedColor)?'manual':selectedColor??'original')}${custom('manual',fill)}</label>`}`;
  }
  function paletteTools(){
    const local=layerColors&&L().palette;
    const p=local||doc.palette;
    cardList=activeSource==='common'?colors.map(([name,...p])=>({name,p})):activeSource==='drawer'?shelf.list().filter(r=>r.kind==='palette').map(row=>({name:row.name,p:(row.payload.colors||row.payload.stripes?.map(s=>s.color)||[]).filter(color).slice(0,32),row})).filter(c=>c.p.length):[];
    return `<label>当前图层${pick('local',{no:'跟随全局',yes:'独立色卡'},L().palette?'yes':'no')}</label>
      <h4>${local?'图层':'全局'}色卡</h4>
      <div class="wt-chips">${p.map((c,i)=>custom('swatch:'+i,c)).join('')}${button('addColor','＋','添加颜色')+button('dropColor','−','移除末色')}</div>
      <div class="wt-order">${button('bind','本层套色','将可识别色块依次绑定到色卡，保留手动颜色')+button('original','恢复原色','恢复本层原始配色')}</div>
      <nav>${['common:通用','drawer:抽屉','ethnic:民族色'].map(x=>button('pal:'+x.split(':')[0],x.split(':')[1])).join('')}</nav>
      ${activeSource==='ethnic'?`<input type="search" data-ethnic placeholder="检索国色名称或色值"><div class="wt-ethnic"></div>`:
      cardList.map((c,i)=>`<button class="wt-card" data-tape="card:${i}">${esc(c.name)}<span>${chips(c.p)}</span></button>`).join('')||'<p>抽屉中还没有色卡</p>'}`;
  }
  function styleColors(){
    for(const el of all('[data-color]'))el.style.backgroundColor=el.dataset.color;
  }
  function showColors(){
    styleColors();
    if(!q('[data-ethnic]'))return;
    const query=q('[data-ethnic]').value.toLowerCase();
    const filtered=ethnicColors.map((c,i)=>({...c,i})).filter(c=>(c.hex+c.name).toLowerCase().includes(query));
    q('.wt-ethnic').innerHTML=filtered.slice(palPage*24,palPage*24+24).map(c=>`<button data-tape="eth:${c.i}" title="添加 ${c.hex}">${chips([c.hex])}${esc(c.name)}</button>`).join('')+
      `<footer>${palPage?button('prevColor','上一页'):''}${filtered.length>(palPage+1)*24?button('nextColor','下一页'):''}</footer>`;
    styleColors();
  }
  function panel(){
    const m=M();
    for(const b of all('[data-tape^="tab:"]'))b.setAttribute('aria-pressed',b.dataset.tape==='tab:'+tab);
    props.innerHTML=tab==='palette'?paletteTools():tab==='material'?
      `<label>纸色${custom('bg',doc.bg)}</label>${axis('transmission','透光度 %',doc.transmission,0,100)}
      <p>调节纸底透光度，保留印花和箔面。邮票练习另有遮挡衬底。</p><label>底纹${pick('texture',{none:'素纸',stripe:'斜纹',dot:'波点',check:'格纹'},doc.texture)}</label><label>图层工艺${pick('finish',finishes,L().finish)}</label>
      ${m?`<label>纹样工艺${pick('motifFinish',inherit,m.finish)}</label>${parts()}`:'<p>选中纹样可设置局部工艺</p>'}`:
      `<label>当前纹样${pick('select',{'-1':'选择纹样',...Object.fromEntries(L().items.map((v,i)=>[i,(i+1)+' · '+title(doc,v.key)]))},mi)}</label>
      ${m?`${axis('x','横向',m.x,L().mode==='wrap'?0:-m.size/2,L().mode==='wrap'?doc.length:doc.length+m.size/2)}
      ${axis('y','纵向',m.y,-m.size/2,doc.width+m.size/2)}
      ${axis('size','尺寸',m.size,.5,Math.min(200,doc.length*3))}
      ${axis('angle','旋转',m.angle,-180,180)}
      <div class="wt-order">${button('raise','上移')+button('lower','下移')+button('center','居中')}</div>${parts()}`:'<p>点选或拖入纹样，拖动调整位置。方向键微调，按住 Shift 加大步长。</p>'}`;
    for(const b of all('[data-tape^="pal:"]'))b.setAttribute('aria-pressed',b.dataset.tape==='pal:'+activeSource);
    showColors();
  }
  function refresh(){dimensions();stack();panel();paint()}
  function select(i,j){li=i;mi=j;inkIndex=0;layerColors=!!L().palette;if(tab==='palette')tab='motif';stack();panel();paint()}
  function tiles(){
    const query=q('[data-query]').value.toLowerCase();
    const entries=catalog.map((entry,i)=>({...entry,i})).filter(e=>e.name.toLowerCase().includes(query));
    q('.wt-tiles').innerHTML=entries.slice(page*30,page*30+30).map(({name,src,i,plate,slot})=>`<button data-tape="add:${i}" title="${esc(name)}" draggable="true">${plate?`<svg viewBox="${slot%plate.cols} ${Math.floor(slot/plate.cols)} 1 1"><image href="${esc(src)}" width="${plate.cols}" height="${plate.rows}"/></svg>`:`<img src="${esc(src)}" alt="" loading="lazy" draggable="false">`}<span>${esc(name)}</span></button>`).join('')||'<p>未找到可用纹样</p>';
    q('.wt-left footer').innerHTML=`${page?button('prev','←','上一页'):''}${entries.length} 项${entries.length>30*(page+1)?button('next','→','下一页'):''}`;
  }
  async function load(key){
    type=key;page=0;const ticket=++version;
    for(const b of all('[data-tape^="lib:"]'))b.setAttribute('aria-pressed',b.dataset.tape==='lib:'+key);
    q('[data-query]').value='';q('.wt-tiles').innerHTML='<p>读取中…</p>';
    const rows=await library(type,images,shelf);
    if(ticket!==version||signal.aborted)return;
    catalog=rows;tiles();
  }
  async function add(i,x=doc.length/2,y=doc.width/2){
    const entry=catalog[i],ticket=version,current=doc,l=L();
    if(l.items.length>=80)throw Error('每层最多 80 个纹样');
    let key=entry.key,asset;
    if(!key){
      asset=await snapshot(entry,type);
      if(signal.aborted||doc!==current||L()!==l||version!==ticket)return;
      key=Object.keys(doc.assets).find(k=>doc.assets[k].src===asset.src&&doc.assets[k].id===asset.id)||'m'+crypto.randomUUID();
    }
    remember();if(asset)doc.assets[key]=asset;
    l.visible=true;
    l.items.push(item(key,x,y,Math.min(doc.width*.77,doc.length)));
    tab='motif';select(li,l.items.length-1);
  }
  function save(){
    nameDrawing(root,signal,name.value||'我的纸胶带',async title=>{
      try{
        prune();const payload=parseTape(doc);
        const credits=Object.values(payload.assets).flatMap(a=>a.sources||[]);
        const svg=rawSvg(unit(payload,images));
        payload.preview=await raster(svg,1120);
        if(signal.aborted)return;
        const row=shelf.put({id:saved?.name===title?saved.id:undefined,name:title,kind:'drawing',payload,
          sources:[...new Map([...(saved?.sources||[]),...credits,...(payload.paletteSources||[])].map(s=>[[s.id,s.version,s.relation].join('/'),s])).values()]});
        saved=row;name.value=title;
        history.replaceState(null,'','#/experience/tape?drawing='+encodeURIComponent(row.id));
        notice('已存入抽屉');
      }catch(e){notice(e.message,true)}
    });
  }
  const palette=()=>layerColors&&L().palette||doc.palette;
  const change=(key,value)=>{
    const l=L(),m=M();
    if(['width','length','spec'].includes(key)){
      if(value!=='')resize(doc,key==='length'?doc.width:+value,key==='length'?+value:doc.length);
    }else if(key==='local'){layerColors=value==='yes';l.palette=layerColors?[...doc.palette]:null}
    else if(key==='transmission')doc.transmission=clamp(+value,0,100);
    else if(key==='bg'||key==='texture')doc[key]=value;
    else if(key.startsWith('swatch:'))palette()[+key.split(':')[1]]=value;
    else if(key==='mode'){
      l.mode=value;if(value==='wrap')for(const v of l.items)v.x=wrap(v.x,doc.length);
    }else if(key==='name'||key==='finish')l[key]=value;
    else if(m){
      if(['x','y','size','angle'].includes(key))m[key]=+value;
      else if(key==='motifFinish')m.finish=value;
      else{
        const part=m.parts[inkIndex]??={color:null,finish:'inherit'};
        if(key==='partFinish')part.finish=value;
        if(key==='manual')part.color=value;
        if(key==='binding')part.color=value==='original'?null:value==='manual'?resolvePart(doc,l,m,inkIndex).fill:+value;
      }
    }
  };
  let pending=null;
  on(root,'input',e=>{
    const el=e.target;
    if(el.matches('[data-query]')){page=0;tiles();return}
    if(el.matches('[data-ethnic]')){palPage=0;showColors();return}
    if(el.matches('[data-zoom]'))return paint();
    if(!el.matches('[data-axis],[data-field][type=color]'))return;
    if(!pending){remember();pending=el}
    const key=el.dataset.axis||el.dataset.field;
    change(key,el.value);
    if(el.dataset.axis)q('[data-field="'+key+'"]').value=el.value;
    paint();
  });
  on(root,'change',e=>{
    const el=e.target,key=el.dataset.field||el.dataset.axis;
    if(!key)return;
    if(key==='select')return select(li,+el.value);
    if(!pending)remember();pending=null;
    const value=el.type==='number'?clamp(+el.value,+el.min,+el.max):el.value;
    change(key,value);refresh();
  });
  const move=(list,i,k)=>{list.splice(k,0,list.splice(i,1)[0]);return k};
  async function command(s){
    const [op,value]=s.split(':'),i=+value,l=L(),m=M();
    if(op==='lib')return load(value);
    if(op==='save')return save();
    if(op==='roll'||op==='output'){
      const {studio}=await import('./studio.js');
      if(!signal.aborted&&!document.querySelector('dialog.wr[open]'))studio(parseTape(doc),images,name.value||'纸胶带',op==='roll'?'roll':'single',signal,view);
      return;
    }
    if(op==='add')return add(i);
    if(op==='undo')return back(past,future);
    if(op==='redo')return back(future,past);
    if(op==='fit'){q('[data-zoom]').value=64;return paint()}
    if(op==='prev'||op==='next'){page+=op==='prev'?-1:1;q('.wt-tiles').scrollTop=0;return tiles()}
    if(op==='layer')return select(i,-1);
    if(op==='tab'){tab=value;return panel()}
    if(op==='ink'){inkIndex=i;return panel()}
    if(op==='pal'){
      activeSource=value;palPage=0;
      if(value==='ethnic'&&!ethnicColors.length)ethnicColors=await ethnic();
      if(!signal.aborted)panel();return;
    }
    if(op==='prevColor'||op==='nextColor'){palPage+=op==='prevColor'?-1:1;return showColors()}
    if(['clone','remove','raise','lower','center'].includes(op)&&!m)return;
    remember();
    if(op==='preset'){
      doc=preset(i);li=doc.layers.length-1;mi=-1;name.value=templateNames[i];inkIndex=0;layerColors=false;
    }
    if(op==='eye')doc.layers[i].visible=!doc.layers[i].visible;
    if(op==='more'&&doc.layers.length<20){doc.layers.push(layer('图层 '+(doc.layers.length+1)));li=doc.layers.length-1;mi=-1;layerColors=false}
    if(op==='less'&&doc.layers.length>1){doc.layers.splice(li,1);li=Math.max(0,li-1);mi=-1;layerColors=!!L().palette}
    if(op==='up'||op==='down')li=move(doc.layers,li,clamp(li+(op==='up'?1:-1),0,doc.layers.length-1));
    if(op==='row'||op==='even'||op==='gap')arrange(doc,l,op);
    if(op==='center'){m.x=doc.length/2;m.y=doc.width/2}
    if(op==='clone'&&l.items.length<80){
      const copy=structuredClone(m);copy.x=wrap(m.x+m.size,doc.length);
      l.items.push(copy);mi=l.items.length-1;
    }
    if(op==='raise'||op==='lower')mi=move(l.items,mi,clamp(mi+(op==='raise'?1:-1),0,l.items.length-1));
    if(op==='remove'){l.items.splice(mi,1);mi=-1;prune()}
    if(op==='card'){
      const card=cardList[i];palette().splice(0,32,...card.p);
      if(card.row)doc.paletteSources=[...(doc.paletteSources||[]),...(card.row.material?[card.row.material]:card.row.sources||[])];
    }
    if(op==='eth'||op==='addColor'){
      const p=palette();
      if(p.length>=32)throw Error('色卡最多 32 色');
      p.push(op==='eth'?ethnicColors[i].hex:'#ffffff');
    }
    if(op==='dropColor'&&palette().length>1)palette().pop();
    if(op==='bind'){
      const p=palette();
      let changed=0;
      for(const v of l.items)original(doc,v.key).forEach((_,index)=>{
        const part=v.parts[index]??={color:null,finish:'inherit'};
        if(!color(part.color)){part.color=index%p.length;changed++}
      });
      if(!changed)notice('本层没有可绑定的独立色块');
    }
    if(op==='original')for(const v of l.items)for(const part of v.parts)if(part)part.color=null;
    refresh();
  }
  const error=e=>notice(e.message,true);
  on(root,'click',e=>{
    const b=e.target.closest('[data-tape]');if(b)command(b.dataset.tape).catch(error);
  });
  on(root,'dragstart',e=>{
    const b=e.target.closest('[data-tape^="add:"]');
    if(b)e.dataTransfer.setData('application/x-ww-tape',b.dataset.tape.split(':')[1]);
  });
  on(board,'dragover',e=>e.preventDefault());
  on(board,'drop',e=>{
    e.preventDefault();const n=e.dataTransfer.getData('application/x-ww-tape');
    if(!n||!catalog[+n])return;
    const r=strip.getBoundingClientRect();
    add(+n,wrap((e.clientX-r.x)*doc.length/r.width,doc.length),clamp((e.clientY-r.y)*doc.width/r.height,0,doc.width)).catch(error);
  });
  on(board,'pointerdown',e=>{
    const hit=e.target.closest('[data-item]');
    if(!hit||e.button!==0)return;
    e.preventDefault();board.setPointerCapture(e.pointerId);
    const [i,j]=hit.dataset.item.split(':').map(Number);
    select(i,j);
    drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,ox:M().x,oy:M().y,ratio:doc.length/strip.getBoundingClientRect().width,start:state()};
  });
  on(board,'pointermove',e=>{
    if(!drag||drag.pointer!==e.pointerId)return;
    const m=M(),l=L();
    let x=drag.ox+(e.clientX-drag.x)*drag.ratio,y=drag.oy+(e.clientY-drag.y)*drag.ratio;
    if(l.mode==='wrap')x=wrap(x,doc.length);
    if(q('[data-snap]').checked&&!e.altKey){
      const peers=l.items.filter(v=>v!==m);
      const snap=(v,points)=>points.find(p=>Math.abs(p-v)<drag.ratio*5)??Math.round(v*2)/2;
      x=snap(x,[0,doc.length/2,doc.length,...peers.flatMap(p=>[p.x,p.x+(p.size+m.size)/2,p.x-(p.size+m.size)/2])]);
      y=snap(y,[doc.width/2,...peers.map(p=>p.y)]);
    }
    m.x=clamp(x,-m.size*.48,doc.length+m.size*.48);m.y=clamp(y,-m.size*.48,doc.width+m.size*.48);
    paint();
    for(const k of ['x','y'])for(const el of all('[data-field="'+k+'"],[data-axis="'+k+'"]'))el.value=+m[k].toFixed(2);
  });
  on(board,'lostpointercapture',()=>{if(!drag)return;remember(drag.start);drag=null;panel();paint()});
  on(window,'keydown',e=>{
    if(document.querySelector('dialog.wr[open]')||drag||e.target.closest('input,select,textarea,dialog')||signal.aborted)return;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();return command(e.shiftKey?'redo':'undo')}
    if(!M())return;
    if(e.key==='Delete')return command('remove');
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();remember();
    const m=M(),step=e.shiftKey?1:.1;
    m.x+=step*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));
    m.y+=step*((e.key==='ArrowDown')-(e.key==='ArrowUp'));
    m.x=L().mode==='wrap'?wrap(m.x,doc.length):clamp(m.x,-m.size/2,doc.length+m.size/2);
    m.y=clamp(m.y,-m.size/2,doc.width+m.size/2);panel();paint();
  });
  const observer=new ResizeObserver(paint);observer.observe(board);
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
  on(window,'ww-shelf-refresh',()=>{if(type==='drawer')load(type).catch(error);if(tab==='palette')panel()});
  refresh();load('sewing').catch(error);
}
