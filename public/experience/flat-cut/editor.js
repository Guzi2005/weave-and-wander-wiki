import {limits} from './dimensions.js';
import {russianBlock} from './russian-block.js';
import {togaSpecs} from '../../library/toga-model.js';
import {draft,specs,presets,sizedBlock} from './draft.js';
import {adultShirt,clothRigidity,linenRigidity,frontSlit,referenceSleeves,wearDefaults,fitGraph,start,readGraph,bounds,piece,placements,findSeam,sew,split,removePiece,same} from './graph.js';
import {sheet,esc,extent} from './sheet.js';
import {createCutLayers} from './layers.js';
import {preview} from './preview.js';
import {installLooks} from './looks.js';
import {bodyFields} from './mannequin.js';
import {atayalBlock} from './graph.js';
import {chapanRecipe} from './chapan.js';
import {currentStudy} from '../atles/editor.js';
import {atayalInfo} from './atayal.js';
import {uaCutColors,uaCutInfo,uaPreset,uaPresetVariant,uaCutVariants,uaTuckedSkirtRecipe,cutParams,tuckPlan} from './ua-cut.js';

const storage='workshop.flat-cut.v1';
const button=(key,title,icon)=>`<button type="button" data-fc="${key}" title="${title}" aria-label="${title}">${icon?`<img width="18" src="/library/icons/tabler/${icon}.svg" alt="">`:title}</button>`;
const modes={move:'选择',draw:'画片',sew:'缝合',pan:'平移'};
const round=n=>Math.round(n*10)/10;
const pair=(v,k)=>[v[k],v[(k+1)%v.length]];
export function mountCut({root,frame,download,shelf,drawing,preset,signal,notice}){
  const incoming=!drawing&&(['layout','sarafan','rubakha','seediq','atayal','chapan'].includes(preset)||!!uaPresetVariant(preset));
  let g=adultShirt(),entry,view,drag,space=false,layout=preset==='body'?'body':'both';
  const past=[],future=[],angles=layout==='body'?[58,58]:[0,0];
  const s={x:0,y:0,zoom:3,index:-1,mode:'move',pending:[],edge:null};
  try{
    if(drawing)entry=shelf.list().find(row=>row.id===drawing);
    let saved=entry?.payload;
    if(incoming){
      const key='ww-cut-'+preset,source=sessionStorage.getItem(key),fixed=preset==='chapan'||preset==='atayal'||preset==='seediq'||!!uaPresetVariant(preset);
      if(preset==='layout'&&source)saved=readGraph(JSON.parse(source));
      if(!source&&!fixed)saved=JSON.parse(localStorage.getItem(storage+'.'+preset));
      if(!saved)saved=preset==='chapan'?atayalBlock(chapanRecipe(currentStudy())):preset==='seediq'?start('seediq'):preset==='atayal'?start('atayal'):uaPresetVariant(preset)?(source?{schema:'ww-node-recipe-v1',id:uaPreset,parameters:{...JSON.parse(source),uaBlack:uaPresetVariant(preset)}}:start(preset)):russianBlock(preset,source?JSON.parse(source):{museum:true});
      if(!fixed)localStorage.setItem(storage+'.'+preset,JSON.stringify(saved));
      sessionStorage.removeItem(key);
    }else if(!saved)saved=preset==='toga'?start('toga'):JSON.parse(localStorage.getItem(storage));
    if(saved)g=readGraph(saved);
  }catch{entry=null;notice('无法读取这份纸样',true)}
  frame(`<link rel="stylesheet" href="/experience/flat-cut/editor.css">
    <div class="fc" data-layout="${layout}">
      <div class="fc-tools">
      <select aria-label="起版" id="fc-block"><option value="">新建起版…</option><option value="blank">空白</option><option value="long">乌克兰长衬衫 · Сорочка</option><option value="reference">女子衬衫 · Рубаха женская（60 × 50 直袖）</option><option value="short">短罩衫</option><option value="coat">对襟外衣</option><option value="toga">托加 · 一块布</option><option value="seediq">赛德克族女子短上衣</option><option value="chapan">喀什 · 艾德莱斯袷袢</option><option value="atayal">${atayalInfo.label}</option><option value="ua-tucked-skirt">${uaCutInfo.label}</option></select>${button('custom','定尺寸')}
      <select aria-label="裙款与配色" id="fc-ua-variant" hidden>${Object.values(uaCutVariants).map(v=>`<option value="${v.key}">${v.label}</option>`).join('')}</select>
      ${button('undo','撤销','arrow-left')}${button('redo','重做','arrow-right')}
      <span class="fc-gap"></span>
      ${button('paper','纸样')}${button('both','对照')}${button('model','试穿')}${button('body','检查素体')}
      <span class="fc-gap"></span>
      ${button('import','导入')}<input type="file" hidden accept=".json" id="fc-json">
      ${button('layout','纸样配布')}${button('json','配方')}${button('svg','导出纸样')}${button('save','存入抽屉')}</div>
      <section class="fc-paper">
        <div class="fc-board"></div>
        <section class="fc-closet" hidden aria-label="衣橱">
          <header><strong>衣橱</strong><button data-close-closet>返回纸样</button></header>
          <div class="fc-stock"></div>
        </section>
        <nav class="fc-rail">${Object.entries(modes).map(([k,t])=>button(k,t)).join('')}${button('rect','矩形')}</nav>
        <div class="fc-scale">${button('less','缩小','zoom-out')}${button('fit','居中','zoom-reset')}${button('more','放大','zoom-in')}</div>
        <div class="fc-tip"></div>
      </section>
      <div class="fc-divider" role="separator" aria-label="拖动调整画布宽度"></div>
      <section class="fc-model"><div class="fc-stage"></div>
      <div class="fc-form">
        <nav aria-label="人台">${Object.entries({doll:'本站小人',child:'儿童 · 10 岁',female:'成人女',male:'成人男'}).map(([k,t])=>`<button data-form="${k}" aria-pressed="${k==='doll'}">${t}</button>`).join('')}
        <button data-adapt hidden aria-pressed="true">适配试穿</button><button data-measure hidden aria-expanded="false">量体</button>
        </nav>
        <div class="fc-measures" hidden>
          <nav>量体 · cm<button data-default-size>还原尺寸</button></nav>
          ${Object.entries(bodyFields).map(([k,label])=>`<div data-size="${k}"><button data-tape="${k}">${label}</button><input type="range" aria-label="${label}"><input type="number" aria-label="${label}厘米"></div>`).join('')}
          <button data-fc="custom">按人台起版</button>
        </div>
      </div>
      <button type="button" data-layers aria-expanded="false" title="穿搭层次" aria-label="穿搭层次"><img src="/library/icons/tabler/hanger.svg" width="21" alt=""></button>
        <div class="fc-stack" hidden>
          <header><span></span><button type="button" data-dismiss title="收起" aria-label="收起"><img src="/library/icons/tabler/arrow-left.svg" width="15" alt=""></button></header>
          <div class="fc-layer-options"></div>
          <footer><button data-visible>隐藏</button><button data-remove>移除</button></footer>
          <div class="fc-apron" hidden>
            <select aria-label="面料" name="apronFabric"><option value="cotton">棉布</option><option value="linen">亚麻</option><option value="silk">丝绸</option></select>
            <input type="color" name="apronColor" aria-label="围裙颜色">
            <label>长<input type="range" name="apronLength" min=".45" max="1.17" step=".01"><output></output></label>
            <label>宽<input type="range" name="apronWidth" min=".55" max="1.45" step=".01"><output></output></label>
          </div>
        </div>
      <div class="fc-outfit" hidden></div><div class="fc-cloth">
        <button data-fc="fasten" aria-pressed="false" hidden>领扣</button>
        <select id="fc-rigidity" aria-label="布料弯曲刚度"><option value="0">柔软</option><option value="${linenRigidity}">亚麻</option><option value="0.5">适中</option><option value="1">硬挺</option></select>
        <button data-fc="pause" aria-pressed="false">暂停解算</button>
        ${button('reset','重新垂挂')}<label><input type="checkbox" id="fc-wire">网格</label>
      </div>
      <div class="fc-wear" hidden>
        <div id="fc-wear-options" hidden>
          ${Object.entries({L:'撸左袖',R:'撸右袖',spread:'拉开前襟',drop:'下拉领口'}).map(([key,label])=>`<label>${label}<input type="range" min="0" max="100" step="1" data-wear="${key}"><output></output></label>`).join('')}
          <button data-fc="wear-reset">还原穿法</button>
        </div>
      </div>
      <div class="fc-pose"><button data-fc="wear" aria-controls="fc-wear-options" aria-expanded="false">穿法</button><button data-fc="rest" hidden>原姿</button>${button('down','垂手')}${button('raise','平举')}<span class="fc-limb">${[['UpperArm','肩'],['Forearm','肘'],['Hand','腕']].map(([k,t],i)=>`<button type="button" data-limb="${k}" aria-pressed="${!i}">${t}</button>`).join('')}</span>
      <span class="fc-arm-pair">${['左','右'].map((t,i)=>`<label>${t}<input type="range" aria-label="${t}肩" data-arm="${i}" min="0" max="58" value="${angles[i]}"></label>`).join('')}
      ${['左','右'].map((t,i)=>`<label class="fc-bend" hidden>${t}<input type="range" step="1" data-bend="${i?'R':'L'}"><output></output></label>`).join('')}</span>
      <label class="fc-relief"><input type="checkbox" id="fc-relief">白模</label>
      <label><input type="checkbox" id="fc-bones">骨架</label>${button('camera','复位','zoom-reset')}</div></section>
      <aside class="fc-info"></aside>
      <dialog class="fc-custom"><form><strong>按尺寸新建</strong>
        <select aria-label="版型">${Object.keys(presets).map(k=>`<option value="${k}">${presets[k][0]}</option>`).join('')}</select>
        ${Object.entries(Object.assign({},...Object.values(specs))).map(([k,[label,min,max]])=>`<label>${label}<input name="${k}" type="number" min="${min}" max="${max}" required></label>`).join('')}
        <label>方形腋片<input name="square" type="checkbox"></label>
        <label>对襟<input name="open" type="checkbox"></label>
        <label>收袖口<input name="closed" type="checkbox"></label>
        <label>布色<input name="color" type="color"></label>
        ${button('cancel','取消')}<button type="submit" class="chosen">生成裁片</button>
      </form></dialog>
    </div>`);
  const q=t=>root.querySelector(t),app=q('.fc'),board=q('.fc-board'),info=q('.fc-info');
  const listen=(el,type,fn)=>el.addEventListener(type,fn,{signal});
  const tools=q('.fc-tools');
  const poses={doll:[...angles]};
  const looks=installLooks(q,listen,()=>view,()=>{if(layout==='both')show('model')});
  let kind='doll';
  let dimensions,adapt=true;
  const adaptButton=q('[data-adapt]');
  const refreshLayers=createCutLayers({q,listen,signal,shelf,notice,getView:()=>view,current:()=>g,show,recolor:(from,to)=>change(()=>{for(const piece of g.pieces)if(piece.color===from)piece.color=to})});
  function refreshGarment(){
    adaptButton.hidden=!!g.toga||(g.form||'doll')===kind;
    view?.update(adapt?fitGraph(g,kind):g);
    refreshLayers(kind,adapt);
    if(g.toga)paint();
    view?.highlight(s.index);
  }
  function onForm(graph){
    if(dimensions)graph.form=kind;
    return graph;
  }
  const box=q('.fc-form'),toggle=q('[data-measure]'),panel=q('.fc-measures');
  function setPanel(open){
    toggle.setAttribute('aria-expanded',open);panel.hidden=!open;
    if(!open)view?.measure();
  }
  const sizingKey=k=>'workshop.flat-cut.sizing.'+k;
  let resizeTimer;
  const fitting=new Map();
  async function switchForm(next,resize=false){
    clearTimeout(resizeTimer);
    if(!fitting.has(next)){
      try{fitting.set(next,JSON.parse(localStorage.getItem(sizingKey(next))))}catch{}
    }
    const settings=fitting.get(next);
    const result=await view?.setBody(next,settings);

    if(!result||signal.aborted)return;
    poses[kind]=[...angles];
    kind=next;dimensions=result.dims;
    looks(kind);
    const values=poses[kind]||(layout==='body'?result.rest:[0,0]);
    q('[data-fc=rest]').hidden=!result.rest;
    if(result.rest)poses.rest=result.rest;
    for(const input of app.querySelectorAll('[data-arm]'))input.max=result.rest?90:58;
    angles.splice(0,2,...values);
    pose();
    box.querySelectorAll('[data-form]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.form===kind));
    refreshGarment();
    toggle.hidden=!dimensions;
    if(!resize)setPanel(false);
    if(dimensions)for(const row of panel.querySelectorAll('[data-size]')){
      const k=row.dataset.size;
      const [min,max]=limits(k,result.defaults[k]);
      for(const el of row.querySelectorAll('input'))Object.assign(el,{min,max,value:dimensions[k]});
    }
  }
  function resizeForm(event){
    const el=event.target;
    if(!el.matches('input')||el.type==='number'&&event.type==='input')return;
    const row=el.closest('[data-size]');
    const value=Number.isFinite(el.valueAsNumber)?Math.min(+el.max,Math.max(+el.min,Math.round(el.valueAsNumber))):dimensions[row.dataset.size];
    for(const input of row.querySelectorAll('input'))input.value=value;
    view?.measure(row.dataset.size);
    const settings=Object.fromEntries([...panel.querySelectorAll('[data-size]')].map(r=>[r.dataset.size,r.querySelector('input').valueAsNumber]));
    fitting.set(kind,settings);
    try{localStorage.setItem(sizingKey(kind),JSON.stringify(settings))}catch{}
    clearTimeout(resizeTimer);
    resizeTimer=setTimeout(()=>switchForm(kind,true),event.type==='change'?0:180);
  }
  listen(panel,'input',resizeForm);
  listen(panel,'change',resizeForm);
  listen(q('[data-default-size]'),'click',()=>{
    fitting.set(kind,null);
    try{localStorage.removeItem(sizingKey(kind))}catch{}
    switchForm(kind,true);
  });
  signal.addEventListener('abort',()=>clearTimeout(resizeTimer),{once:true});
  listen(box,'click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.form)switchForm(b.dataset.form);
    if(b===adaptButton){adapt=!adapt;b.setAttribute('aria-pressed',adapt);refreshGarment()}
    if(b===toggle)setPanel(panel.hidden);
    if(b.dataset.tape)view?.measure(b.dataset.tape);
    if(b.dataset.fc==='custom')setPanel(false);
  });
  q('.xp-hud').insertBefore(tools,q('.xp-hud-shelf'));
  function paint(){
    board.innerHTML=sheet(g,s,view?.togaFit);
    const size=s.zoom*(s.zoom<2?10:5);
    board.style.backgroundSize=`${size}px ${size}px`;
    board.style.backgroundPosition=`${s.x-size/2}px ${s.y-size/2}px`;
  }
  function fit(){
    const {x,y,w,h}=extent(g);
    if(!board.clientWidth)return;
    s.zoom=Math.max(.01,Math.min((board.clientWidth-96)/w,(board.clientHeight-110)/h,6));
    s.x=(board.clientWidth+(board.clientWidth<500?-28:42)-w*s.zoom)/2-x*s.zoom;
    s.y=(board.clientHeight-h*s.zoom)/2-y*s.zoom;
    paint();
  }
  function zoom(f,x=board.clientWidth/2,y=board.clientHeight/2){
    const z=Math.min(70,Math.max(.005,s.zoom*f));
    s.x=x+(s.x-x)*z/s.zoom;s.y=y+(s.y-y)*z/s.zoom;s.zoom=z;paint();
  }
  function coord(e){
    const b=board.getBoundingClientRect();
    return [e.clientX-b.left,e.clientY-b.top];
  }
  const length=([i,k])=>{
    const [a,b]=pair(g.pieces[i].points,k);
    return round(Math.hypot(a[0]-b[0],a[1]-b[1]));
  };
  function render(rebuild=false){
    const p=g.pieces[s.index],j=s.edge?findSeam(g,s.edge):-1,seam=g.seams[j];
    app.dataset.mode=s.mode;app.dataset.layout=layout;
    root.querySelectorAll('[data-fc]').forEach(b=>{
      const k=b.dataset.fc;
      b.classList.toggle('chosen',k===s.mode||k===layout);
      b.disabled=k==='redo'?!future.length:k==='undo'?!past.length:false;
    });
    q('.fc-tip').innerHTML=({
      move:g.pieces.length?'拖动裁片或方形顶点 · 滚轮缩放 · 拖空白平移':'点「画片」逐点勾勒轮廓，或添加矩形',
      pan:'拖动画布 · 滚轮缩放',
      sew:seam?'同号为一对缝边 · 圆点对应':s.edge?'再点一条空闲边 · Esc 取消':'依次点击两条边 · 点已有缝线可拆线',
      draw:'逐点绘制，点起点闭合 '+(s.pending.length?button('pop','退一点')+button('close','完成')+button('move','取消'):'')
    })[s.mode];
    let html=`<input aria-label="作品名称" data-prop="title" value="${esc(g.name)}" maxlength="40"><span>${g.pieces.length} 片 · ${g.seams.length} 缝</span>`;
    if(g.source&&!g.toga){
      const s=g.source;
      html+=`<span class="fc-source">${esc([s.collection&&'馆藏 '+s.collection,s.maker,s.group,s.fabric,s.trim,s.tucks,s.seamAllowance,s.note].filter(Boolean).join(' · '))}</span>`;
    }
    const num=(k,label,n)=>`<label>${label}<input type="number" step="any" data-prop="${k}" value="${round(n)}"></label>`;
    app.toggleAttribute('data-toga',!!g.toga);
    if(g.toga){
      q('.fc-tip').textContent='整幅披挂 · 1 片 · 0 缝';
      html=togaSpecs.map(([k,label,min,max,step,u])=>`<label>${label}<input type="number" data-prop="${k}" value="${g.toga[k]}" min="${min}" max="${max}" step="${step}" title="${min}–${max} ${u}"></label>`).join('')+
        `<label>布色<input type="color" data-prop="color" value="${g.toga.color}"></label><label>缘色<input type="color" data-prop="border" value="${g.toga.border}"></label>`+button('release','转为自由裁片');
    }else if(p){
      const {w,h}=bounds(p.points);
      html=`<input aria-label="裁片名" data-prop="name" value="${esc(p.name)}" maxlength="36">`;
      if(s.edge){
        html+=seam?`<span>缝 ${j+1}　${esc(g.pieces[seam.a[0]].name)} ${length(seam.a)} ↔ ${esc(g.pieces[seam.b[0]].name)} ${length(seam.b)}</span>`+button('flip',seam.flip?'反向 · 换向':'同向 · 换向')+button('detach','拆线'):
          `<span>边长 ${length(s.edge)}</span>`+button('split','中点分段')+button('join','接另一边');
        html+=button('clear','返回裁片');
      }else{
        html+=num('w','宽',w)+num('h','长',h)+`<select aria-label="放置位置" data-prop="place">${Object.entries(placements).map(([k,t])=>`<option value="${k}" ${p.place===k?'selected':''}>${t}</option>`).join('')}</select>`+
        num('x','横移',p.x)+num('y','下移',p.y)+`<input type="color" aria-label="片色" data-prop="color" value="${p.color}">`+button('grain',p.cross?'横丝':'直丝')+button('rotate','旋转 90°')+button('mirror','镜像')+button('copy','复制')+button('delete','删除');
      }
    }
    info.innerHTML=html;
    const variant=q('#fc-ua-variant'),uaVariant=g.source?.preset===uaPreset?g.source.variant:null;
    variant.hidden=!uaVariant;
    if(uaVariant)variant.value=uaVariant;
    paint();
    q('#fc-rigidity').value=String(clothRigidity(g));
    const fasten=q('[data-fc=fasten]');
    fasten.hidden=!frontSlit(g);
    fasten.setAttribute('aria-pressed',String(!!g.fastened));
    fasten.textContent=g.fastened?'解开领扣':'扣上领扣';
    const fronts=g.pieces.flatMap((p,i)=>p.place==='front'&&p.points.length>=8?[i]:[]);
    const open=fronts.length===2&&fronts.every(i=>findSeam(g,[i,g.pieces[i].points.length-1])<0);
    let any=false;
    for(const input of app.querySelectorAll('input[data-wear]')){
      const key=input.dataset.wear;
      const visible=!g.toga&&(key==='L'||key==='R'?g.pieces.some(p=>p.place===key&&bounds(p.points).h>9):open);
      input.parentElement.hidden=!visible;
      any||=visible;
      input.disabled=key==='spread'&&frontSlit(g)&&g.fastened;
      input.value=input.disabled?0:g.wear?.[key]??0;
      showValue(input);
    }
    q('.fc-wear').hidden=q('[data-fc=wear]').hidden=!any;
    if(rebuild)refreshGarment();
    view?.highlight(s.index);
  }
  function persist(){
    try{localStorage.setItem(incoming?storage+'.'+preset:storage,JSON.stringify(g))}catch{notice('本地存储失败，请导出配方',true)}
  }
  function select(i=-1,edge=null){
    s.index=i;s.edge=edge;s.pending=[];render();
  }
  function change(fn,rebuild=true){
    const before=structuredClone(g);
    try{fn();g=readGraph(g)}
    catch(err){g=before;select();notice(err.message,true);return}
    past.push(before);if(past.length>70)past.shift();future.length=0;
    persist();render(rebuild);
  }
  function replace(next){
    change(()=>{g=next;entry=null;s.index=-1;s.edge=null;s.pending=[];s.mode='move'});
    show('both');fit();
  }
  function add(p){
    change(()=>{s.index=g.pieces.push(p)-1;s.pending=[];s.edge=null;s.mode='move'});
  }
  function close(){
    if(s.pending.length<3)return notice('至少需要三个顶点',true);
    const p=piece(s.pending,'裁片 '+(g.pieces.length+1));
    try{readGraph({...g,pieces:[...g.pieces,p]})}
    catch{return notice('请检查交叉边、重合点或裁片数量',true)}
    add(p);
  }
  function show(k){
    const wasHidden=!board.clientWidth;
    if(k!=='both')q('.fc-closet').hidden=true;
    layout=k;render();view?.check(k==='body',q('#fc-bones').checked);
    if(wasHidden||k==='both')fit();
  }
  function pose(v){
    if(v!==undefined)angles.fill(v);
    app.querySelectorAll('[data-arm]').forEach(el=>{
      el.value=angles[el.dataset.arm];
      el.style.setProperty('--fill',100*el.valueAsNumber/Number(el.max)+'%');
    });
    view?.pose([...angles]);
    if(g.toga)paint();
  }
  function act(k){
    if(k==='release')return change(()=>{delete g.toga;s.index=0});
    if(g.toga&&['rect','draw','sew'].includes(k))return;
    const p=g.pieces[s.index],j=s.edge?findSeam(g,s.edge):-1;
    if(Object.hasOwn(modes,k)){s.mode=k;select();return}
    if(['body','paper','model','both'].includes(k))return show(k);
    if(k==='undo'||k==='redo'){
      const [a,b]=k==='undo'?[past,future]:[future,past];
      if(!a.length)return;
      s.mode="move";
      b.push(g);g=a.pop();s.index=-1;s.edge=null;s.pending=[];persist();render(true);return;
    }
    if(k==='custom'){fillBlock();modal.showModal()}
    if(k==='cancel')modal.close();
    if(k==='rect'){
      const x=Math.round((board.clientWidth/2-s.x)/s.zoom)-18,y=Math.round((board.clientHeight/2-s.y)/s.zoom)-25;
      add(piece([[x,y],[x+36,y],[x+36,y+50],[x,y+50]],'矩形 '+(g.pieces.length+1)));
    }
    if(k==='close')close();
    if(k==='pop'){s.pending.pop();render()}
    if(k==='less'||k==='more')zoom(k==='less'?.8:1.25);
    if(k==='fit')fit();
    if(k==='camera')view?.fit();
    if(k==='wear'){
      const panel=q('#fc-wear-options');
      panel.hidden=!panel.hidden;
      q('[data-fc=wear]').setAttribute('aria-expanded',String(!panel.hidden));
      return;
    }
    if(k==='wear-reset'){
      change(()=>{delete g.wear;delete g.fastened},false);
      view?.physics('wear',wearDefaults);
      view?.physics('fasten',false);
      return;
    }
    if(k==='fasten'){
      change(()=>g.fastened=!g.fastened,false);
      view?.physics('fasten',g.fastened);
      return;
    }
    if(k==='reset')view?.physics('reset');
    if(k==='pause'){
      const el=q('[data-fc=pause]'),paused=el.getAttribute('aria-pressed')!=='true';
      el.setAttribute('aria-pressed',String(paused));el.textContent=paused?'继续解算':'暂停解算';
      view?.physics('pause',paused);
    }
    if(['rest','raise','down'].includes(k))view?.resetJoints();
    if(k==='rest'){angles.splice(0,2,...poses.rest);pose()}
    if(k==='raise'||k==='down')pose(k==='raise'?(dimensions?90:58):0);
    if(k==='delete'&&p)change(()=>{delete g.toga;removePiece(g,s.index);s.index=-1;s.edge=null});
    if(k==='grain')change(()=>p.cross=!p.cross);
    if(k==='rotate'||k==='mirror')change(()=>{
      const b=bounds(p.points),u=b.x+b.w/2,v=b.y+b.h/2;
      p.points=p.points.map(([x,y])=>k==='rotate'?[u+v-y,v+x-u]:[2*u-x,y]);
      if(k==='rotate')p.cross=!p.cross;
    });
    if(k==='copy'){const c=structuredClone(p);c.points.forEach(a=>{a[0]+=8;a[1]+=8});add(c)}
    if(k==='clear'){s.mode='move';select(s.index)}
    if(k==='join'){s.mode='sew';render()}
    if(k==='detach')change(()=>g.seams.splice(j,1));
    if(k==='flip')change(()=>g.seams[j].flip=!g.seams[j].flip);
    if(k==='split')change(()=>{split(g,s.edge);s.edge=null;s.mode='move'});
    if(k==='json')download(g.name+'.json',g);
    if(k==='svg')download(g.name+'.svg',sheet(g,null,view?.togaFit),'image/svg+xml');
    if(k==='import')q('#fc-json').click();
    if(k==='layout'){
      if(!g.pieces.length||g.toga||g.source?.preset==='ua-tucked-skirt')return notice('请选择可分片配布的纸样',true);
      try{if(preset==='layout')sessionStorage.setItem('ww-layout-resize','1');else sessionStorage.removeItem('ww-layout-resize');sessionStorage.setItem('ww-layout-input',JSON.stringify(g));location.hash='#/experience/fabric-layout?preset=paper'}
      catch{notice('纸样传递失败，请先存入抽屉',true)}
      return;
    }
    if(k==='save'){
      try{entry=shelf.put({kind:'drawing',id:entry?.id,name:'平裁 · '+g.name,payload:structuredClone(g)});notice('已存入抽屉')}
      catch(e){notice(e.message,true)}
    }
  }
  listen(root,'click',e=>{const b=e.target.closest('[data-fc]');if(b)act(b.dataset.fc)});
  const modal=q('.fc-custom'),form=modal.querySelector('form'),block=form.querySelector('select');
  function fillBlock(){
    const values=dimensions?sizedBlock(block.value,dimensions):draft(block.value);
    for(const el of form.querySelectorAll('input')){
      if(el.type==='checkbox')el.checked=values[el.name];
      else el.value=values[el.name];
    }
  }
  listen(block,'change',fillBlock);
  listen(form,'submit',e=>{
    e.preventDefault();
    const data=draft(block.value);
    for(const el of form.querySelectorAll('input'))data[el.name]=el.type==='checkbox'?el.checked:el.type==='number'?el.valueAsNumber:el.value;
    try{const next=onForm(readGraph(data));modal.close();replace(next)}
    catch{notice('请检查衣长是否足够容纳插片与开衩',true)}
  });
  listen(q('#fc-block'),'change',e=>{const key=e.target.value||'blank';replace(key==='long'?adultShirt():key==='reference'?referenceSleeves():key==='seediq'?start('seediq'):key==='atayal'||key==='chapan'?start(key):key==='ua-tucked-skirt'||uaPresetVariant(key)?start(key):key==='toga'?start(key):onForm(dimensions&&key!=='blank'?readGraph(sizedBlock(key,dimensions)):start(key)));e.target.value=''});
  listen(q('#fc-ua-variant'),'change',e=>{
    const key=e.target.value;
    const next=structuredClone(g);
    const before=g.source.variant,params=cutParams(g.source);
    if(before==='stripe'||key==='stripe'){
      // Four straight widths require different waistband seams.
      replace(start(uaPreset+'-'+key));return;
    }
    const recipe=uaTuckedSkirtRecipe({...params,variant:key});
    if(next.name===uaTuckedSkirtRecipe(before).name)next.name=recipe.name;
    Object.assign(next.source,recipe.source);
    // Keep the finished length and any edits while changing tuck take-up.
    const delta=(tuckPlan(key,params).height-tuckPlan(before,params).height)*(g.cutScale?.[1]??1);
    for(const p of next.pieces)if(p.name.endsWith('裙片')){
      const b=bounds(p.points);
      if(b.h+delta>2)for(const pt of p.points)pt[1]+=delta*(pt[1]-b.y)/b.h;
    }
    for(const p of next.pieces)p.color=uaCutColors[key].cloth;
    replace(next);
  });
  listen(q('#fc-json'),'change',async e=>{
    try{const next=readGraph(JSON.parse(await e.target.files[0].text()));if(!signal.aborted)replace(next)}
    catch{notice('无法读取这份平裁配方',true)}
    e.target.value='';
  });
  listen(info,'change',e=>{
    const k=e.target.dataset.prop,p=g.pieces[s.index],v=e.target.value;
    if(!v)return render();
    change(()=>{
      if(g.toga)g.toga[k]=['color','border'].includes(k)?v:Number(v);
      else if(k==='title'){g.rigidity=clothRigidity(g);g.name=v;}
      else if(k==='w'||k==='h'){
        const b=bounds(p.points),i=k==='w'?0:1,o=i?b.y:b.x;
        for(const a of p.points)a[i]=o+(a[i]-o)*Number(v)/b[k];
      }else p[k]=['x','y'].includes(k)?Number(v):v;
    });
  });
  listen(q('#fc-wire'),'change',e=>view?.physics('wire',e.target.checked));
  listen(q('#fc-rigidity'),'change',e=>{
    const rigidity=Number(e.target.value);
    change(()=>g.rigidity=rigidity,false);
    view?.physics('stiffness',rigidity);
  });
  listen(q('#fc-relief'),'change',e=>view?.shade(e.target.checked));
  listen(q('#fc-bones'),'change',e=>view?.check(layout==='body',e.target.checked));
  function showValue(input){
    input.nextElementSibling.value=input.value+'%';
    input.style.setProperty('--fill',input.value+'%');
  }
  function setArm(i,value){
    if(angles[i]===value)return;
    angles[i]=value;pose();
  }
  const wear=q('#fc-wear-options');
  listen(wear,'input',({target})=>{
    showValue(target);
    view?.physics('wear',{...g.wear,[target.dataset.wear]:target.valueAsNumber});
  });
  listen(wear,'change',({target})=>{
    change(()=>g.wear={...wearDefaults,...g.wear,[target.dataset.wear]:target.valueAsNumber},false);
  });
  listen(app,'input',e=>{if(e.target.hasAttribute('data-arm'))setArm(e.target.dataset.arm,Number(e.target.value))});
  listen(board,'wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),...coord(e))});
  listen(board,'pointerdown',e=>{
    if(drag||e.button===2)return;
    const [x,y]=coord(e),i=Number(e.target.closest('[data-id]')?.dataset.id);
    const {point,edge}=e.target.dataset,ref=edge===undefined?null:[i,+edge];
    const pan=space||e.button===1||s.mode==='pan';
    if(!pan&&s.mode==='draw'){
      const a=[Math.round((x-s.x)/s.zoom),Math.round((y-s.y)/s.zoom)];
      if(s.pending.length>=3&&Math.hypot(a[0]-s.pending[0][0],a[1]-s.pending[0][1])*s.zoom<10)return close();
      if(!s.pending.length||!same(a,s.pending.at(-1)))s.pending.push(a);
      render();return;
    }
    if(!pan&&s.mode==='sew'&&ref&&s.edge&&findSeam(g,s.edge)<0&&findSeam(g,ref)<0&&!same(s.edge,ref)){
      change(()=>{
        // Adjacent front panels otherwise start exactly on top of one another.
        const a=g.pieces[s.edge[0]],b=g.pieces[i];
        if(a!==b&&a.place===b.place&&a.x===b.x&&a.y===b.y&&!g.seams.some(t=>t.a[0]===i||t.b[0]===i)){
          const mid=([id,k])=>{
            const pts=g.pieces[id].points,box=bounds(pts),[u,v]=pair(pts,k);
            return [(u[0]+v[0]-box.w)/2-box.x,(u[1]+v[1])/2-box.y];
          };
          const [ax,ay]=mid(s.edge),[bx,by]=mid(ref);
          b.x+=ax-bx;b.y+=ay-by;
          if(!g.seams.some(t=>t.a[0]===s.edge[0]||t.b[0]===s.edge[0])){
            const offset=(b.x-a.x)/2;
            a.x-=offset;b.x-=offset;
          }
        }
        sew(g,s.edge,ref);s.edge=ref;s.index=i;
      });return;
    }
    board.setPointerCapture(e.pointerId);
    if(pan||Number.isNaN(i)){
      if(!pan)select();
      drag={x,y,ox:s.x,oy:s.y};return;
    }
    select(i,ref);
    if(!ref&&s.mode==='move')drag={x,y,point,points:g.pieces[i].points,i};
  });
  listen(board,'pointermove',e=>{
    if(!drag){
      if(s.mode==='draw'&&s.pending.length){
        const [x,y]=coord(e);
        const el=board.querySelector('polyline');
        el.setAttribute('points',[...s.pending,[Math.round((x-s.x)/s.zoom),Math.round((y-s.y)/s.zoom)]].join(' '));
      }
      return;
    }
    const [x,y]=coord(e),dx=x-drag.x,dy=y-drag.y;
    if(!drag.points){s.x=drag.ox+dx;s.y=drag.oy+dy}
    else g.pieces[drag.i].points=drag.points.map(([a,b],k)=>drag.point===undefined||k===+drag.point?[a+Math.round(dx/s.zoom),b+Math.round(dy/s.zoom)]:[a,b]);
    paint();
  });
  function end(e){
    const d=drag;drag=null;
    if(!d?.points)return;
    const p=g.pieces[d.i],points=p.points;p.points=d.points;
    if(e.type!=='pointercancel'&&JSON.stringify(d.points)!==JSON.stringify(points))change(()=>p.points=points);
    else paint();
  }
  for(const t of ['pointerup','pointercancel'])listen(board,t,end);
  const divider=q('.fc-divider');
  listen(divider,'pointerdown',e=>divider.setPointerCapture(e.pointerId));
  listen(divider,'pointermove',e=>{
    if(divider.hasPointerCapture(e.pointerId))app.style.setProperty('--split',Math.max(20,Math.min(80,100*(e.clientX-app.getBoundingClientRect().left)/app.clientWidth))+'%');
  });
  listen(window,'blur',()=>space=false);
  listen(window,'keydown',e=>{
    if(modal.open||drag)return;
    if(e.key==='Escape'&&!q('#fc-wear-options').hidden){act('wear');return}
    if(e.target.closest('input,textarea,select,[contenteditable]'))return;
    if(e.key==='Escape')act('move');
    if(e.key==='Enter'&&s.mode==='draw')close();
    if(e.code==='Space'){space=true;e.preventDefault()}
    if(e.key==='Delete'&&s.index>=0)act(s.edge&&findSeam(g,s.edge)>=0?'detach':'delete');
    if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();act(e.shiftKey?'redo':'undo')}
  });
  listen(window,'keyup',e=>{if(e.code==='Space')space=false});
  render();
  try{view=preview(q('.fc-stage'),signal,i=>{s.mode='move';select(i)},notice,paint);refreshGarment();pose();view.check(layout==='body',false)}
  catch(e){console.error(e);notice('3D 预览不可用',true)}
  if(view&&(g.form||layout==='body'))switchForm(g.form||'female');
  const css=q('link[href$="flat-cut/editor.css"]');
  listen(css,'load',fit);requestAnimationFrame(fit);
  listen(window,'resize',fit);
}
