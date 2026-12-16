import {bands,planes,domain} from './symmetry.js';
import {chain,parsePattern,patternPreset,syntax,compile,operators,colors,fabrics,motifs,titles,shapeOp} from './recipe.js';
import {layout,tileCanvas,motifIcon,patternSvg,drawRepeat} from './render.js';
import {graph,swatches,insert,removeNode,setWire,ruleName} from './graph.js';
import {mountStage} from './stage.js';
import {nameDrawing} from '../drawing-name.js';
import {packRecipe,unpackRecipe} from '../recipe-node.js';

const glyphs={
  rules:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  outline:'M4 18 9 5l11 5-4 10zM2 16h4v4H2zM7 3h4v4H7zM18 8h4v4h-4zM14 18h4v4h-4z',
  motif:'M12 21C0 21 0 5 12 3Q10 12 21 11Q20 20 12 21ZM7 11Q10 16 15 17',
  color:'M12 3C0 3 0 21 11 21C17 21 11 15 16 15C24 15 22 3 12 3ZM7 11v.4M11 7v.4M16 9v.4',
  nodes:'M8 2h8v5H8zM2 17h7v5H2zM15 17h7v5h-7zM12 7v5M5 17v-5h14v5',
  library:'M3 6h18v15H3zM3 6l3-3h12l3 3M9 10h6',
  undo:'M9 5 3 11l6 6M3 11h11q7 0 7 8',redo:'M15 5l6 6-6 6m6-6H10q-7 0-7 8',
  download:'M12 3v12M7 10l5 5 5-5M4 15v5h16v-5',share:'M8 11l8-5M8 13l8 5M2 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M16 5a3 3 0 1 0 6 0a3 3 0 1 0-6 0M16 19a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  close:'M5 5l14 14M5 19 19 5',fit:'M3 9V3h6M15 3h6v6M3 15v6h6M21 15v6h-6',
  edit:'M4 16 16 4l4 4L8 20H4zM13 7l4 4'
};
const tabs={rules:'连续方式',outline:'轮廓',motif:'原型',color:'色材',nodes:'节点',library:'图谱'};
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[k]}"/></svg>`;
const act=(k,label)=>`<button data-cmd="${k}" aria-label="${label}" title="${label}">${icon(k)}</button>`;
const grid=(items,cls='')=>`<div class="ss-grid ${cls}">${items.join('')}</div>`;
const btn=(key,value,child,active,label='')=>`<button data-${key}="${esc(value)}" aria-pressed="${!!active}" title="${esc(label)}">${child}</button>`;
const range=(n,key,label,min,max,step=1)=>`<label class="ss-range"><span>${label}</span><input type="range" data-tune="${n.id}" data-key="${key}" min="${min}" max="${max}" step="${step}" value="${n[key]}"><input type="number" aria-label="${label}" min="${min}" max="${max}" step="${step}" value="${n[key]}" data-tune="${n.id}" data-key="${key}"></label>`;
function inkButtons(color,node){
  return grid(color.palette.slice(1).map((c,i)=>btn('ink',i+1,`<svg viewBox="0 0 50 25"><rect width="50" height="25" rx="3" fill="${c}"/></svg>`,node.ink===i+1,'色位 '+(i+1))));
}
function rulesMenu(n){
  const section=(list,label)=>`<h3>${label}</h3>${grid(list.map(([id,name,code])=>btn('rule',id,`<canvas data-rule-art="${id}" width="144" height="100"></canvas>${name}`,id===n.rule,code||id)),'ss-rules')}`;
  return section(bands,'二方连续')+section(planes,'四方连续');
}
function tileControls(n){
  return range(n,'period','周期',48,512)+range(n,'aspect','纵横比',35,200)+range(n,'line','边线',0,12,.5);
}
function pointTools(n){
  return `<div class="ss-row"><button data-cmd="add-point">＋ 顶点</button><button data-cmd="less-point">－ 顶点</button><span>${n.points.length} 点</span></div>`;
}
function inspector(n,recipe,rows){
  const {color}=chain(recipe);
  switch(n.op){
    case 'motif':return grid(Object.entries(motifs).map(([k,v])=>btn('motif',k,motifIcon(k,color.palette,n.ink)+v,k===n.kind)),'ss-motifs')+
      (n.kind==='custom'?pointTools(n):'')+inkButtons(color,n);
    case 'pose':return range(n,'size','大小',5,200)+range(n,'angle','转角',-180,180)+range(n,'x','横移',-100,100)+range(n,'y','纵移',-100,100)+btn('flip','1','水平翻转',n.flip);
    case 'radial':return range(n,'copies','份数',2,12)+range(n,'distance','半径',0,100)+range(n,'size','大小',5,120)+range(n,'angle','起角',-180,180);
    case 'merge':return '<button data-cmd="swap">对调前后</button>';
    case 'tile':return tileControls(n)+'<div class="ss-row"><button data-tab="rules">连续方式</button><button data-tab="outline">编辑轮廓</button></div>';
    case 'color':return `<div class="ss-palette">${n.palette.map((c,i)=>`<label><input type="color" data-tune="${n.id}" data-inkslot="${i}" value="${c}">${i?'色 '+i:'底色'}</label>`).join('')}</div>`+
      grid(colors.map(([title,...p])=>btn('palette',p.join(','),swatches(p)+title,p.join()===n.palette.join())),'ss-palettes')+
      range(n,'cycle','循环色数',1,4)+range(n,'step','逐列移色',0,3)+btn('alternate','1','交替底色',n.alternate)+
      (rows.length?'<h3>抽屉色卡</h3>'+grid(rows.map(([name,p])=>btn('palette',p.join(','),swatches(p)+esc(name),false)),'ss-palettes'):'');
    case 'fabric':return grid(Object.entries(fabrics).map(([k,v])=>btn('fabric',k,`<canvas width="112" height="70" data-fabric-art="${k}"></canvas>${v}`,k===n.kind)))+
      (n.kind==='paper'?'':range(n,'amount','纹理强度',0,100)+range(n,'grain','纱径',1,8));
    case 'out':return '<button data-cmd="save">存入抽屉</button>';
  }
}
function ruleArtwork(canvas){
  const recipe=patternPreset(),{tile,color,fabric}=chain(recipe);
  const n=recipe.nodes[0];n.kind='flag';color.palette=colors[3].slice(1);
  tile.rule=canvas.dataset.ruleArt;tile.line=0;fabric.kind='paper';
  const spec=layout(recipe),d=spec.d,ctx=canvas.getContext('2d');
  const w=d.band?70:d.group.length>=6?112:75,h=w*d.h;
  const tileImage=tileCanvas(spec,1);
  const pattern=ctx.createPattern(tileImage,'repeat');
  pattern.setTransform(new DOMMatrix().translate(72-w/2,50-h/2).scale(w/tileImage.width,h/tileImage.height));
  ctx.fillStyle=pattern;ctx.fillRect(0,d.band?15:0,144,d.band?70:100);
}
function sharedRecipe(pkg){
  const bytes=new TextEncoder().encode(JSON.stringify(pkg));
  return btoa(Array.from(bytes,b=>String.fromCharCode(b)).join('')).replaceAll('+','-').replaceAll('/','_');
}
function decodeShared(data){
  if(data.length>48000)throw Error('分享链接过长');
  const bytes=Uint8Array.from(atob(data.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  return unpackRecipe(JSON.parse(new TextDecoder().decode(bytes)));
}
export function mountSansheng({root,frame,shelf,signal,drawing,notice,download,preset}){
  frame(`<div class="ss-editor">
    <main class="ss-stage"><canvas class="ss-work" aria-label="连续纹样画布" tabindex="0"></canvas>
      <div class="ss-zoom"><button data-cmd="minus" aria-label="缩小">−</button><button data-cmd="reset" title="还原比例">100%</button><button data-cmd="plus" aria-label="放大">＋</button>${act('fit','适应单元')}</div>
      <div class="ss-help"></div>
    </main>
    <nav class="ss-nav" aria-label="配方编辑">${Object.entries(tabs).map(([k,t])=>btn('tab',k,icon(k)+t,false,t)).join('')}</nav>
    <aside class="ss-side"><header><h2></h2>${act('close','收起工具')}</header><div class="ss-body"></div></aside>
    <div class="ss-actions">${act('undo','撤销 Ctrl Z')}${act('redo','重做 Ctrl Shift Z')}<button data-cmd="save">存入抽屉</button>${act('share','复制分享链接')}${act('download','导入与导出')}</div>
    <div class="ss-exports" hidden><button data-cmd="png">无缝单元 PNG</button><button data-cmd="svg">矢量图 SVG</button><button data-cmd="json">配方节点 JSON</button><button data-cmd="load">载入配方</button><input type="file" hidden accept=".json" data-file></div>
  </div>`);
  const q=s=>root.querySelector(s),body=q('.ss-body'),host=q('.ss-editor'),actions=q('.ss-actions');
  q('.xp-hud-caption').replaceWith(actions);
  let recipe=patternPreset(),name=titles[0],id=null,tab='rules',selected='n2',wire=null,curve=true,source=false,last='',pending=null,timer;
  const past=[],future=[];
  let page=0,community=[],more=false,status='',requestNumber=0;
  async function request(method='GET',value){
    const response=await fetch('/api/auth/patterns?page='+page,{signal,method,headers:{'Content-Type':'application/json'},body:value?JSON.stringify(value):undefined});
    const result=await response.json();
    if(!response.ok)throw Error(result.error||'暂时无法连接公共图谱');
    return result;
  }
  async function browse(next){
    const token=++requestNumber;
    page=next;status='读取中…';community=[];more=false;
    try{
      const result=await request();
      if(token!==requestNumber||signal.aborted)return;
      community=result.rows;more=result.more;
      status=community.length?'':'暂无公开配方';
    }catch{if(token!==requestNumber||signal.aborted)return;status='公共图谱暂不可用'}
    if(tab==='library'&&!signal.aborted)render();
  }
  function publish(){
    const dialog=document.createElement('dialog');
    dialog.className='xp-drawing-name';
    dialog.innerHTML=`<form><label>公开配方名称<input required maxlength="60"></label><p>图谱中将公开你的昵称与可编辑配方，其他人可以派生。</p><p role="alert" hidden></p><div><button type="button">取消</button><button type="submit">发布到公共图谱</button></div></form>`;
    dialog.querySelector('input').value=name.slice(0,60);
    dialog.querySelector('button').onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    dialog.onsubmit=async e=>{
      e.preventDefault();
      const submit=dialog.querySelector('[type=submit]');
      submit.disabled=true;
      try{
        await request('POST',{name:dialog.querySelector('input').value,payload:parsePattern(recipe),parent:recipe.basedOn});
        dialog.close();flash('已发布到公共图谱');browse(0);
      }catch(err){
        const msg=dialog.querySelector('[role=alert]');
        msg.hidden=false;msg.textContent=err.message;submit.disabled=false;
      }
    };
    host.append(dialog);dialog.showModal();
  }
  const focus=()=>recipe.nodes.find(n=>n.id===selected)||chain(recipe).tile;
  const flash=(text,error=false)=>{notice(text,error);clearTimeout(timer);timer=setTimeout(()=>notice(''),2900)};
  signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
  const current=()=>({name,payload:recipe});
  function load(row,local){
    const next=parsePattern(row.payload);
    recipe=next;name=row.name;id=local?row.id:null;selected=chain(recipe).tile.id;
    wire=null;source=false;pending=null;past.length=future.length=0;
  }
  try{
    const shared=new URLSearchParams(location.hash.split('?')[1]).get('recipe');
    if(shared)load(decodeShared(shared),false);
    else if(drawing){
      const row=shelf.list().find(r=>r.id===drawing);
      if(!row)throw Error('找不到该配方');
      load(row,true);
    }else if(preset&&Number.isInteger(+preset)&&titles[+preset])load({name:titles[+preset],payload:patternPreset(+preset)},false);
  }catch(e){flash(e.message,true)}
  function history(before){
    if(JSON.stringify(before)===JSON.stringify(recipe))return;
    past.push(before);if(past.length>70)past.shift();
    future.length=0;updateActions();
  }
  function updateActions(){
    q('[data-cmd=undo]').disabled=!past.length;q('[data-cmd=redo]').disabled=!future.length;
  }
  const stage=mountStage(q('.ss-work'),{read:()=>recipe,focus,signal,commit(before){history(before);render(false)},notify:flash,scaleLabel:q('[data-cmd=reset]')});
  function saved(){
    try{return shelf.list()}catch{return []}
  }
  function palettes(){
    return saved().flatMap(r=>{
      const p=r.payload;
      const values=p.schema==='ww-color-set'?p.colors:p.schema==='ww-stripe-palette'?p.stripes?.map(v=>v?.color):null;
      if(!Array.isArray(values)||!values.length||values.some(v=>typeof v!=='string'||!/^#[a-f0-9]{6}$/i.test(v)))return [];
      return [[r.name,Array.from({length:5},(_,i)=>values[i%values.length])]];
    });
  }
  function nodeView(n){
    if(source)return `<div class="ss-row"><button data-cmd="code">返回连线</button><button data-cmd="apply">应用语法</button></div><textarea spellcheck="false" aria-label="配方语法">${esc(syntax(recipe))}</textarea><output role="alert"></output>`;
    const ops=[['motif','＋ 原型'],['pose','＋ 变换'],['radial','＋ 环列']];
    return `<div class="ss-row">${ops.map(([op,label])=>btn('insert',op,label)).join('')}<button data-cmd="code">语法</button></div>
      ${graph(recipe,selected,wire)}
      <div class="ss-hint">${wire?wire+' → 点选输入口':'点选或拖动输出口，连接上方输入口'}</div>
      <div class="ss-row"><h3>${operators[n.op]} · ${n.id}</h3>${shapeOp(n.op)?'<button data-insert="duplicate">复制</button><button data-cmd="remove">移除</button>':''}</div>
      ${inspector(n,recipe,palettes())}`;
  }
  function shelfView(rows){
    const local=rows.filter(r=>r.payload?.schema===recipe.schema).flatMap(row=>{
      try{parsePattern(row.payload);return [row]}catch{return []}
    });
    const sample=(i,title,attr)=>btn(attr,i,`<canvas width="280" height="192" data-sample="${attr}"></canvas>${esc(title)}`);
    const published=community.map((r,i)=>`<div>${sample(i,r.name,'derive')}<small>${esc(r.author||'贡献者')}${r.original?' · 源自 '+esc(r.original):''}</small>${r.canRemove?`<button data-recall="${i}">撤回</button>`:''}</div>`);
    return `<div class="ss-row"><button data-cmd="load">载入配方</button><button data-cmd="publish">公开发布</button></div>`+
      grid(titles.map((t,i)=>sample(i,t,'preset')),'ss-presets')+
      (local.length?'<h3>我的配方</h3>'+grid(local.map(r=>sample(r.id,r.name,'local')),'ss-presets'):'')+
      `<div class="ss-row"><h3>公共图谱</h3>${page?'<button data-cmd="prev">上一页</button>':''}${more?'<button data-cmd="next">下一页</button>':''}</div>
      ${status?esc(status):grid(published,'ss-presets ss-public')}`;
  }
  function render(reset=false){
    const {tile,color,fabric,byId}=chain(recipe),d=domain(tile.rule);
    if(!byId.has(selected))selected=tile.id;
    const n=focus(),nodeTab=tab==='nodes'&&!source;
    const mode=tab==='outline'?'edge':(nodeTab||tab==='motif')&&n.kind==='custom'?'draw':(nodeTab||tab==='motif')&&n.op==='pose'?'pose':'pan';
    stage.setMode(mode,reset);
    host.classList.toggle('collapsed',!tab);
    for(const button of q('.ss-nav').children)button.setAttribute('aria-pressed',String(button.dataset.tab===tab));
    q('.ss-side h2').textContent=tab==='rules'?ruleName(tile.rule)+' · '+(bands.find(([k])=>k===tile.rule)?.[2]||tile.rule):tabs[tab]||'';
    q('.ss-help').textContent=mode==='edge'?(d.edges.every(e=>e.locked)?'镜轴固定，可编辑内部原型':'点边加点 · 拖动改形 · 右键移除'):mode==='draw'?'拖动顶点 · 右键移除':mode==='pose'?'拖动中心调整位置':'';
    const scroll=body.scrollTop,g=q('.ss-graph'),graphScroll=g?[g.scrollLeft,g.scrollTop]:null;
    if(tab==='rules')body.innerHTML=tileControls(tile)+rulesMenu(tile);
    if(tab==='outline')body.innerHTML=`<div class="ss-row">${btn('curve','smooth','曲线',curve)}${btn('curve','sharp','折线',!curve)}<button data-cmd="pop">退一点</button><button data-cmd="clear">清空</button></div>
      ${range(tile,'line','边线',0,12,.5)}
      ${tile.edges.map((k,i)=>`<div class="ss-row"><strong>${i+1}</strong>${btn('smooth',i,k.smooth?'曲线':'折线',k.smooth)}<button data-drop="${i}">删除</button></div>`).join('')}`;
    if(tab==='motif'){
      const shapes=recipe.nodes.filter(a=>shapeOp(a.op));
      body.innerHTML=`<div class="ss-row">${shapes.map(a=>btn('focus',a.id,operators[a.op]+' '+a.id,n===a)).join('')}</div>
      ${inspector(n,recipe,[])}<div class="ss-row"><button data-insert="motif">＋ 原型</button><button data-insert="pose">＋ 变换</button><button data-insert="radial">＋ 环列</button></div>`;
    }
    if(tab==='color')body.innerHTML=inspector(color,recipe,palettes())+'<h3>材质</h3>'+inspector(fabric,recipe,[]);
    if(tab==='nodes')body.innerHTML=nodeView(n);
    const local=tab==='library'?saved():[];
    if(tab==='library')body.innerHTML=shelfView(local);
    if(!tab)body.innerHTML='';
    for(const el of body.querySelectorAll('[data-rule-art]'))ruleArtwork(el);
    for(const el of body.querySelectorAll('[data-fabric-art]')){
      const demo=patternPreset();Object.assign(chain(demo).fabric,{kind:el.dataset.fabricArt,amount:85,grain:6});
      Object.assign(chain(demo).tile,{rule:'p1',period:68,line:0});
      chain(demo).color.palette=color.palette;
      drawRepeat(el.getContext('2d'),layout(demo),el.width,el.height);
    }
    for(const el of body.querySelectorAll('[data-sample]')){
      const b=el.parentElement.dataset;
      const demo=b.preset!==undefined?patternPreset(+b.preset):b.derive!==undefined?parsePattern(community[+b.derive].payload):parsePattern(local.find(r=>r.id===b.local).payload);
      const spec=layout(demo),ctx=el.getContext('2d'),canvas=tileCanvas(spec,Math.min(1,360/spec.width));
      const pat=ctx.createPattern(canvas,'repeat'),size=spec.d.band?150:108;
      pat.setTransform(new DOMMatrix().scale(size*spec.stride/canvas.width,size*spec.height/spec.tile.period/canvas.height));
      ctx.fillStyle=pat;ctx.fillRect(0,0,el.width,el.height);
    }
    for(const elem of body.querySelectorAll('[data-pos]')){
      const [x,y]=elem.dataset.pos.split(',');elem.style.left=x+'px';elem.style.top=y+'px';
    }
    if(q('.ss-graph')){
      const box=q('.ss-graph');box.scrollLeft=graphScroll?.[0]??(box.scrollWidth-box.clientWidth)/2;box.scrollTop=graphScroll?.[1]??0;
    }
    body.scrollTop=last===tab?scroll:0;last=tab;
    updateActions();
  }
  function tune(input,finish){
    const n=input.dataset.tune?recipe.nodes.find(n=>n.id===input.dataset.tune):chain(recipe).color;
    const {key,inkslot}=input.dataset;
    if(inkslot===undefined&&(!input.checkValidity()||!Number.isFinite(input.valueAsNumber))){
      if(finish){
        input.value=n[key];
        if(pending){history(pending);pending=null}
      }
      return;
    }
    pending??=structuredClone(recipe);
    if(inkslot!==undefined)n.palette[inkslot]=input.value;
    else{
      n[key]=input.valueAsNumber;
      if(key==='cycle'&&n.cycle>1&&!n.step&&domain(chain(recipe).tile.rule).group.length===1){
        n.step=1;
        for(const el of body.querySelectorAll('[data-key=step]'))el.value=1;
      }
      for(const el of input.parentElement.querySelectorAll('input'))if(el!==input)el.value=input.value;
    }
    stage.refresh();
    if(finish){
      history(pending);pending=null;
      if(inkslot!==undefined)render();
    }
  }
  function edit(next,id){
    const before=recipe;recipe=next;selected=id??selected;wire=null;history(before);render(true);
  }
  function undo(redo=false){
    const stack=redo?future:past;
    if(!stack.length)return;
    (redo?past:future).push(recipe);recipe=stack.pop();
    if(tab==='motif'&&!shapeOp(focus().op))selected=recipe.nodes.find(n=>n.op==='motif').id;
    source=false;wire=null;render(true);
  }
  function save(){
    nameDrawing(root,signal,name,title=>{
      const old=saved().find(r=>r.id===id&&r.name===title);
      const row=shelf.put({id:old?.id,name:title,kind:'drawing',payload:parsePattern(recipe)});
      name=title;id=row.id;
      historyRoute();flash('已存入抽屉');if(tab==='library')render();
    });
  }
  function historyRoute(){
    const hash='#/experience/sansheng'+(id?'?drawing='+encodeURIComponent(id):'');
    window.history.replaceState(window.history.state,'',hash);
  }
  async function command(cmd){
    const {tile}=chain(recipe),n=focus();
    if(cmd==='plus'||cmd==='minus'||cmd==='reset')return stage.zoom(cmd==='plus'?1.25:cmd==='minus'?.8:0);
    if(cmd==='fit'){tab='outline';selected=tile.id;return render(true)}
    if(cmd==='undo'||cmd==='redo')return undo(cmd==='redo');
    if(cmd==='code'){source=!source;wire=null;return render()}
    if(cmd==='apply'){
      try{
        const next=compile(q('.ss-body textarea').value);
        if(recipe.basedOn)next.basedOn=recipe.basedOn;
        source=false;edit(next);
      }catch(e){q('.ss-body output').textContent=e.message}
      return;
    }
    if(cmd==='remove')return edit(...removeNode(recipe,selected));
    if(cmd==='close'){tab='';return render()}
    if(cmd==='save')return save();
    if(cmd==='publish')return publish();
    if(cmd==='prev'||cmd==='next')return browse(page+(cmd==='prev'?-1:1));
    if(cmd==='download'){q('.ss-exports').hidden=!q('.ss-exports').hidden;return}
    if(cmd==='load')return q('[data-file]').click();
    if(cmd==='json')return download(name+'.node.json',packRecipe(current()));
    if(cmd==='svg')return download(name+'.svg',patternSvg(recipe),'image/svg+xml');
    if(cmd==='png'){
      const canvas=tileCanvas(layout(recipe),3);
      canvas.toBlob(blob=>{
        if(!blob)return flash('无法生成图像',true);
        const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
      });return;
    }
    if(cmd==='share'){
      const encoded=sharedRecipe(packRecipe(current()));
      if(encoded.length>48000)return flash('配方较大，请导出 JSON 分享',true);
      const url=location.href.split('#')[0]+'#/experience/sansheng?recipe='+encoded;
      try{await navigator.clipboard.writeText(url);flash('配方链接已复制，可独立另存')}
      catch{prompt('复制配方链接',url)}
      return;
    }
    const before=structuredClone(recipe);
    if(cmd==='clear')tile.edges=[];
    if(cmd==='pop')tile.edges.pop();
    if(cmd==='swap')n.inputs.reverse();
    if(cmd==='add-point'&&n.points.length<32){
      const distances=n.points.map(([x,y],i)=>Math.hypot(x-n.points[(i+1)%n.points.length][0],y-n.points[(i+1)%n.points.length][1]));
      const i=distances.indexOf(Math.max(...distances)),j=(i+1)%n.points.length;
      n.points.splice(i+1,0,n.points[i].map((v,k)=>(v+n.points[j][k])/2));
    }
    if(cmd==='less-point'&&n.points.length>3)n.points.pop();
    history(before);render();
  }
  function change(b){
    const action=b.dataset,n=focus(),{tile,color,fabric}=chain(recipe);
    if(action.cmd!=='download')q('.ss-exports').hidden=true;
    if(action.cmd)return command(action.cmd);
    if(action.tab){
      tab=tab===action.tab?'':action.tab;source=false;wire=null;
      if(tab==='motif'&&!shapeOp(n.op))selected=recipe.nodes.find(a=>a.op==='motif').id;
      if(tab==='rules'||tab==='outline')selected=tile.id;
      if(tab==='library')browse(0);
      return render(true);
    }
    if(action.focus){selected=action.focus;wire=null;return render(true)}
    if(action.out){wire=wire===action.out?null:action.out;return render()}
    if(action.in){
      if(wire)return edit(setWire(recipe,wire,action.in,+action.slot),action.in);
      selected=recipe.nodes.find(a=>a.id===action.in).inputs[+action.slot];return render();
    }
    if(action.insert)return edit(...insert(recipe,n.id,action.insert));
    if(action.recall!==undefined){
      const row=community[+action.recall];
      if(confirm('撤回公开配方「'+row.name+'」？'))return request('DELETE',{id:row.id}).then(()=>browse(0));
      return;
    }
    if(action.derive!==undefined){
      const row=community[+action.derive];
      load({name:(row.name+' · 派生').slice(0,100),payload:{...row.payload,basedOn:row.id}},false);
      historyRoute();tab='nodes';flash('已打开独立副本');return render(true);
    }
    if(action.local){load(saved().find(r=>r.id===action.local),true);historyRoute();tab='rules';return render(true)}
    if(action.preset!==undefined){
      load({payload:patternPreset(+action.preset),name:titles[+action.preset]},false);
      historyRoute();tab='rules';return render(true);
    }
    const before=structuredClone(recipe);
    if(action.rule&&action.rule!==tile.rule){
      tile.rule=action.rule;tile.edges=[];
      if(domain(tile.rule).band)tile.aspect=65;else tile.aspect=100;
    }
    if(action.motif)n.kind=action.motif;
    if(action.ink)n.ink=+action.ink;
    if(action.flip)n.flip=!n.flip;
    const paint=n.op==='color'&&tab==='nodes'?n:color;
    if(action.alternate){
      paint.alternate=!paint.alternate;
      if(paint.alternate&&paint.cycle===1)paint.cycle=2;
      if(paint.alternate&&domain(tile.rule).group.length===1&&!paint.step)paint.step=1;
    }
    if(action.fabric)(n.op==='fabric'&&tab==='nodes'?n:fabric).kind=action.fabric;
    if(action.palette)paint.palette=action.palette.split(',');
    if(action.curve){curve=action.curve==='smooth';stage.smooth(curve)}
    if(action.drop!==undefined)tile.edges.splice(+action.drop,1);
    if(action.smooth!==undefined){const knot=tile.edges[+action.smooth];knot.smooth=!knot.smooth}
    history(before);render(!!(action.rule||action.motif));
  }
  const fail=e=>flash(e.message,true);
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||(!host.contains(b)&&!actions.contains(b))){q('.ss-exports').hidden=true;return}
    try{change(b)?.catch?.(fail)}catch(error){fail(error)}
  },{signal});
  let portDrag=null;
  host.addEventListener('pointerdown',e=>{
    if(!e.target.dataset.out)return;
    portDrag={id:e.target.dataset.out,x:e.clientX,y:e.clientY};
    e.target.setPointerCapture(e.pointerId);
  },{signal});
  host.addEventListener('pointermove',e=>{
    if(!portDrag)return;
    const box=q('.ss-graph svg'),r=box.getBoundingClientRect();
    let line=box.querySelector('.ss-draft');
    if(!line){line=document.createElementNS('http://www.w3.org/2000/svg','path');line.setAttribute('class','ss-draft');box.append(line)}
    line.setAttribute('d',`M${portDrag.x-r.left} ${portDrag.y-r.top} L${e.clientX-r.left} ${e.clientY-r.top}`);
  },{signal});
  const release=e=>{
    if(!portDrag)return;
    const start=portDrag;portDrag=null;q('.ss-draft')?.remove();
    const dest=document.elementFromPoint(e.clientX,e.clientY)?.dataset;
    if(e.type==='pointerup'&&dest?.in){
      try{edit(setWire(recipe,start.id,dest.in,+dest.slot),dest.in)}catch(error){fail(error)}
    }
  };
  host.addEventListener('pointerup',release,{signal});
  host.addEventListener('pointercancel',release,{signal});
  for(const type of ['input','change'])host.addEventListener(type,async e=>{
    const input=e.target;
    if(input.matches('[data-tune],[data-inkslot]'))return tune(input,type==='change');
    if(type!=='change'||!input.matches('[data-file]'))return;
    const file=input.files[0];input.value='';
    if(!file)return;
    try{
      if(file.size>65536)throw Error('配方文件过大');
      const obj=JSON.parse(await file.text());
      if(signal.aborted)return;
      load(obj.model==='workshop'?unpackRecipe(obj):{payload:obj,name:file.name.slice(0,90)},false);
      historyRoute();tab='rules';render(true);
    }catch(error){fail(error)}
  },{signal});
  window.addEventListener('keydown',e=>{
    if(e.target.matches('textarea,input')||root.querySelector('dialog[open]'))return;
    if(e.key==='Escape'){wire=null;source=false;q('.ss-exports').hidden=true;render();return}
    const k=e.key.toLowerCase();
    if(!(e.metaKey||e.ctrlKey)||!['z','y','s'].includes(k))return;
    e.preventDefault();if(k==='s')save();else undo(k==='y'||e.shiftKey);
  },{signal});
  render();
}
