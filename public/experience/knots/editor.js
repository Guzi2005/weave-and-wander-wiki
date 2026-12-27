import {knotTiles,materialPicker,cultureMenu} from './palette.js';
import {player} from './lesson.js';
import {params,graphPanel,familyPanel} from './panel.js';
import {compose,moduleFor,plug,addModule,removeModule,hang} from './assembly.js';
import {readKnot} from './file.js';
import {catalog,groups,recipe} from './routes.js';
import {distance,paint,weave} from './weave.js';

const options=Object.entries(groups).map(([id,name])=>`<optgroup label="${name}">${catalog.filter(p=>p.group===id).map(p=>`<option value="${p.id}">${p.title}</option>`).join('')}</optgroup>`).join('');
const key='ww-knot-draft-v1';
export function mountKnots({root,frame,preset,shelf,signal,notice}){
  frame(`<link rel="stylesheet" href="/experience/knots/style.css">
    <div class="kn-studio">
    <div class="kn-desk">
      <nav><button data-mode="plan">走线图</button><button data-mode="edit">改线</button><button data-mode="space">三维</button></nav>
      <div class="kn-stage"><canvas aria-label="点击交点交换上下，改线时拖动控制点"></canvas><canvas hidden aria-label="拖动绳头抽紧，拖动空白处旋转，滚轮缩放"></canvas></div>
      <div><div class="kn-lesson" data-lesson hidden><output></output>
        <button data-skip="-1">上一步</button><button data-play>播放</button><button data-skip="1">下一步</button>
        <input aria-label="打结进度" type="range" min="0" step=".001"></div><div class="kn-foot"><button data-undo>撤销</button><span></span><button data-clear>空白起稿</button></div></div>
    </div>
    <aside><div class="kn-tabs" role="group" aria-label="参数面板"><button data-panel="form" aria-pressed="true">结式</button><button data-panel="parts" aria-pressed="false">接饰</button><button data-panel="cord" aria-pressed="false">绳材</button></div>
    <div class="kn-form"><strong class="kn-current"></strong><div class="kn-ref"><a class="kn-source"></a><div class="kn-family"></div></div>
    <div class="kn-find"><div class="kn-inline">${cultureMenu()}<input type="search" aria-label="检索结式" placeholder="结式或别名"></div><div class="kn-grid"></div></div></div>
    <div class="kn-chain" aria-label="已连接的组件" hidden></div>
    <div class="kn-params"></div>
    <div class="kn-access" hidden>
      <div class="kn-hang"></div>
      <div class="kn-choices">
        <div class="kn-steps"><button data-type="knot">绳结</button><button data-type="bead">珠子</button><button data-type="tassel">流苏</button></div>
        <div class="kn-knot-picker"><div class="kn-inline">${cultureMenu()}<input type="search" aria-label="搜索接饰绳结" placeholder="结式或别名"></div><div class="kn-grid"></div></div>
        <div class="kn-lab" hidden></div>
        <div class="kn-fringes kn-grid" hidden></div>
      </div>
      <div class="kn-operations"></div>
      <details class="kn-advanced"><summary>手动接线与独立节点</summary><div class="kn-parts"></div></details>
    </div><p class="kn-guide"></p>
    <div class="kn-free"><label><input type="checkbox" checked> 吸附网格</label><button data-add>另起一绳</button><button data-loop>首尾相接</button></div>
    <div class="kn-colors"></div>
    <div class="kn-actions"><button data-store>保存草稿</button><button data-load>读取草稿</button><button data-export>导出图纸</button><button data-json>导出绳路</button><button data-open>导入绳路</button><input type="file" hidden accept=".json"></div>
    <details class="kn-crossings"><summary>沿绳查阅交点</summary><div class="kn-log"></div></details>
    </aside></div>`);
  const $=q=>root.querySelector('.kn-studio '+q),[canvas,space]=root.querySelectorAll('.kn-stage canvas');
  const setLesson=player(root,signal);
  const ctx=canvas.getContext('2d'),history=[];
  let panel='form',kind='knot';
  const lab=materialPicker($,shelf,signal);
  const search=$('.kn-find input'),findPart=$('.kn-knot-picker input');
  for(const [selector,field,append] of [['.kn-find',search,false],['.kn-knot-picker',findPart,true]]){
    const filter=$(selector+' select'),grid=$(selector+' .kn-grid');
    field.oninput=()=>{grid.innerHTML=knotTiles(field.value.trim(),append?'':s.id,append,filter.value);};
    filter.onchange=()=>{field.value='';field.oninput();grid.scrollTop=0;};
  }
  function showParts(){
    const available=!!$('[data-end]');
    $('.kn-choices').hidden=!available;
    const choosing=available&&panel==='parts';
    for(const b of root.querySelectorAll('.kn-choices [data-type]'))b.ariaPressed=String(kind===b.dataset.type);
    $('.kn-knot-picker').hidden=!choosing||kind!=='knot';
    $('.kn-lab').hidden=!choosing||kind!=='bead';
    $('.kn-fringes').hidden=!choosing||kind!=='tassel';
    if(!choosing)return;
    if(kind==='bead')lab.open();
    if(kind==='knot')findPart.oninput();
    if(kind==='tassel')$('.kn-fringes').innerHTML=[['短穗',38,24],['长穗',72,32],['密穗',100,48]].map(([name,len,count])=>
      `<button data-hang="tassel" data-length="${len}" data-strands="${count}"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="7" r="5" fill="#9c2434"/><path d="M25 12h10" stroke="#c79139" stroke-width="5"/>${Array.from({length:count},(_,i)=>{const x=i/(count-1)-.5;return `<path d="M${30+x*9} 14 Q${30+x*11} 24 ${30+x*count*.46} ${17+len*.4}" stroke="${i%2?'#c13c3a':'#8c2025'}" fill="none"/>`;}).join('')}</svg><span>${name}</span></button>`).join('');
  }
  let selected=0,pending=null,partDrag=null;
  let s=recipe(preset),g,mode='space',focus=-1,drag=null,matrix,view,loading,active=-1,seed=null,raf;
  function remember(){history.push(structuredClone(s));if(history.length>50)history.shift();}
  function freeze(){
    if(s.paths)return;
    s.paths=structuredClone(g.paths);
    const neutral=weave({...s,flip:{}});
    s.flip=Object.fromEntries(g.cuts.flatMap(({pair:[a]},i)=>a.up!==neutral.cuts[i].pair[0].up?[[i,true]]:[]));
  }
  function tint(el){
    const c=el.value;
    el.parentNode.style.backgroundColor=c;
    el.parentNode.style.color=parseInt(c.slice(1,3),16)*.3+parseInt(c.slice(3,5),16)*.6+parseInt(c.slice(5),16)*.1>154?'#171717':'white';
  }
  function controls(){
    selected=Math.max(0,Math.min(selected,(s.graph?.nodes.length||1)-1));
    const p=catalog.find(r=>r.id===(s.graph?.nodes[selected]?.state?.id||s.id));
    $('.kn-ref').hidden=!!s.graph&&!s.graph.nodes[selected].state||!!s.paths;
    $('.kn-find').hidden=!!s.graph;
    familyPanel($('.kn-family'),p.id,!!s.graph);
    $('.kn-current').textContent=s.graph?.nodes[selected]?.name||p.title;
    search.oninput();
    $('.kn-source').href='#/research/techniques/entries/'+p.group;
    $('.kn-source').textContent=groups[p.group]+'图集 ↗';
    $('.kn-chain').hidden=panel!=='parts'&&!(panel==='form'&&s.graph);
    $('.kn-access').hidden=panel!=='parts';
    if(panel==='parts'||s.graph)graphPanel($,s,selected,options);
    showParts();
    $('.kn-operations').innerHTML=s.graph?`<button data-copy>复制</button><button data-remove ${s.graph.nodes.length<2?'disabled':''}>移除</button>`:'';
    if(panel==='parts')$('.kn-params').after($('.kn-colors'));
    else $('.kn-free').after($('.kn-colors'));
    $('.kn-form').hidden=panel!=='form';
    $('.kn-guide').hidden=panel!=='form';
    for(const b of root.querySelectorAll('[data-panel]'))b.setAttribute('aria-pressed',b.dataset.panel===panel);
    params($,s,selected,mode,panel);

    $('[data-mode=edit]').hidden=!!s.graph;
    const count=s.graph?.nodes[selected]?.hanger?s.graph.nodes[selected].state.count:s.count;
    const partColor=s.graph&&(count===1||s.graph.nodes[selected].kind!=='knot');
    const n=partColor?1:Math.min(3,count>1?count:Math.min(g.lines.length,2)||1);
    $('.kn-colors').innerHTML=(partColor?[s.graph.nodes[selected].color]:s.colors).slice(0,n).map((c,i)=>`<label>${partColor?'节点色':n===1?'绳色':['主色','配色','间色'][i]}<input ${partColor?'data-node-color':''} aria-label="绳色 ${i+1}" type="color" data-color="${i}" value="${c}"></label>`).join('');
    $('.kn-colors').querySelectorAll('input').forEach(tint);
    $('[data-load]').disabled=!localStorage.getItem(key);
  }
  function log(){
    if(!$('.kn-crossings').open)return;
    const guide=!s.graph&&!s.paths&&{
      sampin:'E. Bolor 图 8 对应交点 8，红端在下。图 11–13 红端先、蓝端后，均从中央穿出。末步切换为立体收结推演，背面走线未核实。',
      gukhwa:'《매듭장》图 120–128 从右股下方穿回，图 129 隔股挑第一、第三股。翻面前后以当前视角标示上下，遮挡处为推演。',
      'double-button':'两端依次从同一孔回穿。此法用于清宫帽顶的对照演示，未核实原件内部走线。',
      snake:'图 3 · 从上往下读。每节八处交点，两绳各自回绕一次。连编时省去顶部对折环。',
      luck:'四耳吉祥结 · 从下端起读。起绳在底层，两轮翻折方向相反。双股交叠时，分别列出四个线间交点。',
      button:'单线法图 5 · 从左绳尾逆读。结心密集处已拉开，按交点编号查对。'
    }[s.id];
    $('.kn-log').innerHTML=(guide?'<p>'+guide+'</p>':'')+g.lines.map(l=>`<p>第 ${l.index+1} 绳 · ${l.closed?'闭环':'开口'}</p>`+l.hits.map(h=>`<button data-cut="${h.id}">${h.id+1}${h.up?'上':'下'}</button>`).join('')).join('');
  }
  function draw(){
    if(mode==='space'||!canvas.clientWidth)return;
    const w=canvas.clientWidth,h=canvas.clientHeight,pixel=Math.min(devicePixelRatio,2);
    canvas.width=w*pixel;canvas.height=h*pixel;
    const [x,y,X,Y]=g.box;
    if(!matrix||mode!=='edit'&&!partDrag){
      const z=Math.min(w/(X-x+42),h/(Y-y+42));
      matrix={z,l:(w-z*(x+X))/2,t:(h-z*(y+Y))/2};
    }
    const {z,l,t}=matrix;
    ctx.setTransform(pixel*z,0,0,pixel*z,pixel*l,pixel*t);
    function dot(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}
    if(mode==='edit'){
      for(let i=Math.floor(-l/z/10)*10;i<(w-l)/z;i+=10)
        for(let j=Math.floor(-t/z/10)*10;j<(h-t)/z;j+=10)dot(i,j,.9/z,'#c1bcb4');
    }
    paint(ctx,g,s,'#f8f6f1',focus);
    if(g.ports){
      for(const {key,p} of g.ports){
        const used=s.graph.edges.some(e=>e.includes(key));
        dot(...p,(used?4:7)/z,key===pending?'#d98423':used?'#858782':'#15786c');
        if(!used)dot(...p,3/z,'#fff');
      }
      const m=g.modules[selected];if(m)dot(m.x,m.y,5/z,'#f7a231');
    }
    if(mode==='edit'){
      g.paths.forEach(({points},i)=>{for(const [a,b] of points)dot(a,b,4/z,i===active?'#dc8f36':'#19695e');});
      if(seed)dot(...seed,5/z,'#dc8f36');
    }
  }
  async function refresh(reset=false){
    g=s.graph?compose(s):weave(s);
    setLesson(null,g,s);
    if(reset){pending=null;matrix=null;focus=-1;seed=null;active=-1;controls();}
    $('[data-undo]').disabled=!history.length;
    $('.kn-foot span').textContent=g.lines.length+' 绳 · '+g.cuts.length+' 交点';
    $('.kn-free').hidden=mode!=='edit';
    $('.kn-guide').textContent=mode==='edit'?'拖动圆点改变绳路，点击空处续线。改线后保留当前轮廓并重新计算交点。':mode==='space'?'拖住绳头逐步抽紧，松手定形。拖动空白处旋转，滚轮缩放。闭环可用抽紧轴。':s.graph?'拖动结体排布，依次点两个绿色线端接线。点下方的连接记录可拆开。':g.cells?'点击格心轮换交叉和两种折返，按住 Shift 点击交叉可交换上下。':'点击交叉处，交换两股绳的上下位置。';
    root.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
    canvas.hidden=mode==='space';space.hidden=!canvas.hidden;
    log();draw();
    if(mode!=='space'){cancelAnimationFrame(raf);view?.pause();}
    if(mode==='space'){
      try{
        const mod=await (loading??=import('./space.js'));
        if(signal.aborted||mode!=='space')return;
        view??=mod.viewer(space);
        cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(mode==='space'){view.update(g,s,reset);setLesson(view,g,s);}});
      }catch{mode='plan';refresh();notice('三维预览需要 WebGL',true);}
    }
  }
  const resize=new ResizeObserver(()=>{matrix=null;draw();});resize.observe($('.kn-stage'));
  signal.addEventListener('abort',()=>{resize.disconnect();cancelAnimationFrame(raf);view?.dispose();},{once:true});
  function choose(id){
    remember();search.value='';search.oninput();
    const next=recipe(id);
    if(!s.graph&&[s.id,id].every(k=>['coin','awaji','awaji5'].includes(k))){
      s={...s,id,count:next.count};
    }else s=next;
    mode='space';refresh(true);
  }

  $('.kn-crossings').ontoggle=log;
  const studio=root.querySelector('.kn-studio');
  studio.addEventListener('click',e=>{
    if(e.target.closest('[data-lesson],.kn-inspect'))return;
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if('inspect'in d){
      import('./inspection.js').then(({inspectCords})=>{
        if(!signal.aborted&&!root.querySelector('.kn-inspect'))inspectCords(studio,s,signal);
      }).catch(()=>notice('无法打开绳股预览，请检查 WebGL',true));
      return;
    }
    if(d.type){kind=d.type;showParts();return;}
    if(d.panel){
      $('aside').scrollTop=0;
      panel=d.panel;
      if(panel==='cord'&&mode!=='space'&&g.lines.some(l=>l.len)){
        mode='space';matrix=null;focus=-1;seed=null;controls();refresh();
      }else controls();
      return;
    }
    if(d.cord){
      if(s[d.cord]===d.value)return;
      remember();s[d.cord]=d.value;controls();
      $('[data-cord="'+d.cord+'"][aria-pressed=true]').focus({preventScroll:true});
      if(!view?.rethread(s))refresh();
      return;
    }
    if(d.related){
      if(!b.closest('.kn-find'))$('.kn-find select').value='';
      if(d.related!==s.id||s.paths)choose(d.related);
      return;
    }
    if('sample'in d||'pack'in d||d.hang){
      if(!g.lines.length)return notice('请先画出绳路');
      const graph=s.graph?structuredClone(s.graph):{nodes:[moduleFor(s.id,s)],edges:[]};
      const part=d.hang||('sample'in d?lab.get(+d.sample):null);
      const added=part?hang(graph,selected,part,$('[data-end]').value):[0];
      if(d.hang==='tassel')for(const id of added)Object.assign(graph.nodes[id].fringe,{length:+d.length,strands:+d.strands});
      if(!added.length)return notice('请选择空闲的下端');
      remember();
      selected=added[0];$('aside').scrollTop=0;
      if(s.graph)s.graph=graph;
      else s={...s,id:'coin',w:1,h:1,paths:null,tiles:{},flip:{},graph};
      mode=mode==='edit'?'plan':mode;return refresh(true);
    }
    if(s.graph){
      const graph=s.graph;
      if('part'in d){selected=+d.part;controls();draw();$('aside').scrollTop=0;return;}
      if('insert'in d||'copy'in d){
        if(graph.nodes.length>=16)return notice('每组最多 16 个节点');
        remember();addModule(graph,'copy'in d?structuredClone(graph.nodes[selected]):moduleFor($('[data-pick]').value));
        selected=graph.nodes.length-1;s.flip={};return refresh(true);
      }
      if('remove'in d){remember();removeModule(graph,selected);s.flip={};return refresh(true);}
      if('unlink'in d){remember();graph.edges.splice(+d.unlink,1);s.flip={};return refresh(true);}
      if('join'in d){remember();plug(graph,$('[data-port-a]').value,$('[data-port-b]').value);s.flip={};return refresh(true);}
      if('split'in d){
        remember();const st=graph.nodes[selected].state;
        st.paths=weave(st).paths.map(l=>({...l,closed:false}));
        st.flip={};s.flip={};return refresh(true);
      }
      if('flatten'in d){
        if(graph.nodes.some(n=>n.kind!=='knot'))return notice('请先移除珠子和流苏，保留绳路再展开');
        remember();delete s.graph;s.paths=null;freeze();mode='edit';return refresh(true);
      }
    }
    if(d.step){
      remember();const k=d.step,n=+d.value;
      if(k==='width'||k==='height'){
        const state=s.graph.nodes[selected].state;state[k==='width'?'w':'h']=n;state.flip={};
      }else if(k==='count'&&s.graph?.nodes[selected]?.hanger)s.graph.nodes[selected].state.count=n;
      else s[k]=n;
      if(k!=='count'){s.tiles={};s.flip={};}
      return refresh(true);
    }
    if(d.mode){if(d.mode!=='space'&&panel==='cord')panel='form';if(!g.lines.some(l=>l.len)&&d.mode!=='edit'){notice('请先画出至少一段绳路');return;}mode=d.mode;matrix=null;seed=null;focus=-1;controls();}
    if('clear'in d){panel='form';remember();s={...recipe('coin'),paths:[]};mode='edit';return refresh(true);}
    if('undo'in d){if(!history.length)return;s=history.pop();mode=s.paths?'edit':mode==='edit'?'space':mode;return refresh(true);}
    if('add'in d){active=-1;seed=null;}
    if('loop'in d){
      if(!g.paths.length)return;
      remember();freeze();const l=s.paths[active<0?s.paths.length-1:active];
      if(l.points.length>2)l.closed=!l.closed;
      s.flip={};controls();
    }
    if('cut'in d){mode='plan';focus=+d.cut;}
    if('store'in d){localStorage.setItem(key,JSON.stringify(s));$('[data-load]').disabled=false;notice('已保存到本机');}
    if('load'in d)return restore('{"schema":"ww-knot-1","recipe":'+localStorage.getItem(key)+'}');
    if('open'in d)return $('input[type=file]').click();
    if('json'in d){
      const payload={schema:'ww-knot-1',recipe:s,lines:g.paths,
        crossings:g.cuts.map(({x,y,pair})=>({x,y,visits:pair.map(({line,order,up})=>({line,order,up}))}))};
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:'application/json'}));
      a.download=s.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    }
    if('export'in d){
      if(!g.lines.some(l=>l.len))return;
      const out=document.createElement('canvas');out.width=out.height=2048;
      const c=out.getContext('2d'),[x,y,X,Y]=g.box,z=1920/Math.max(X-x+15,Y-y+15);
      c.fillStyle='#fff';c.fillRect(0,0,2048,2048);c.setTransform(z,0,0,z,1024-(x+X)*z/2,1024-(y+Y)*z/2);
      paint(c,g,s,'white');const a=document.createElement('a');a.href=out.toDataURL();a.download=s.id+'.png';a.click();
    }
    refresh();
  });

  // Keep focus on the active slider for successive arrow key adjustments.
  let editing=null;
  studio.addEventListener('input',e=>{
    const el=e.target,{key:k,color}=el.dataset;
    if(!k&&color==null)return;
    if(editing!==el){remember();editing=el;}
    if(k){
      if(k.startsWith('fringe-'))s.graph.nodes[selected].fringe[k.slice(7)]=+el.value;
      else if(k==='angle'||k==='size'){s.graph.nodes[selected][k]=+el.value;s.flip={};}
      else s[k]=+el.value;
      el.closest('label').querySelector('output').value=el.value;
      if(['density','relief','lustre'].includes(k)&&view?.rethread(s))return;
      if(k==='w'||k==='h'){s.flip={};s.tiles={};focus=-1;}
    }else{if(el.hasAttribute('data-node-color'))s.graph.nodes[selected].color=el.value;else s.colors[color]=el.value;tint(el);if(!s.graph&&view?.rethread(s))return;}
    refresh();
  });
  studio.addEventListener('change',e=>{
    editing=null;
    const name=e.target.dataset.key;
    if(name==='angle'||name==='size'){graphPanel($,s,selected,options);showParts();}
    if(name==='count'||name==='h'||name==='w'){
      controls();$('[data-key="'+name+'"]').focus({preventScroll:true});
    }
  });
  function restore(text){
    try{
      const next=readKnot(text);
      remember();s=next;mode=s.paths&&!s.paths.length?'edit':'space';refresh(true);
    }catch{notice('无法读取，请使用结艺编辑器导出的绳路文件',true);}
  }
  $('input[type=file]').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';
    if(!file)return;
    if(file.size>2*1024*1024)return notice('文件过大',true);
    restore(await file.text());
  };
  function xy(e){
    const {z,l,t}=matrix,snap=mode==='edit'&&$('.kn-free input').checked;
    return [(e.offsetX-l)/z,(e.offsetY-t)/z].map(v=>snap?Math.round(v/10)*10:v);
  }
  canvas.onpointerdown=e=>{
    if(!matrix)return;
    const p=xy(e),{z,l,t}=matrix,raw=[(e.offsetX-l)/z,(e.offsetY-t)/z];
    if(s.graph){
      const port=g.ports.find(o=>distance(raw,o.p)*z<11&&!s.graph.edges.some(edge=>edge.includes(o.key)));
      if(port){
        if(pending&&pending!==port.key){
          remember();plug(s.graph,pending,port.key);s.flip={};return refresh(true);
        }
        pending=pending===port.key?null:port.key;draw();return;
      }
      const hit=g.cuts.some(c=>distance(raw,[c.x,c.y])*z<7);
      if(!hit){
        selected=g.modules.map((m,i)=>({i,d:distance(raw,m.p)})).sort((a,b)=>a.d-b.d)[0].i;
        const m=s.graph.nodes[selected];
        partDrag={x:raw[0]-m.x,y:raw[1]-m.y};canvas.setPointerCapture(e.pointerId);
        controls();draw();return;
      }
    }
    if(mode==='edit'){
      const hits=g.paths.flatMap(({points},i)=>points.map((q,j)=>({i,j,d:distance(raw,q)*z}))).sort((a,b)=>a.d-b.d);
      if(hits[0]?.d<10){drag=hits[0];active=drag.i;canvas.setPointerCapture(e.pointerId);draw();return;}
      if(g.paths.reduce((n,l)=>n+l.points.length,0)>=510)return notice('本图控制点已达上限');
      if(active<0&&!seed){seed=p;draw();return;}
      if(seed&&distance(seed,p)<1)return;
      remember();freeze();
      if(seed){active=s.paths.push({points:[seed,p],closed:false})-1;seed=null;}
      else if(distance(s.paths[active].points.at(-1),p)>1)s.paths[active].points.push(p);
      s.flip={};refresh();controls();return;
    }
    const closest=list=>list.map(a=>({a,d:distance(p,[a.x,a.y])})).sort((a,b)=>a.d-b.d)[0];
    if(g.cells&&!e.shiftKey){
      const hit=closest(g.cells);if(hit.d>12)return;
      remember();s.tiles[hit.a.k]=(hit.a.mode+1)%3;s.flip={};focus=-1;
    }else{
      const hit=closest(g.cuts);if(!hit||hit.d>Math.max(7,10/z))return;
      remember();focus=hit.a.pair[0].id;s.flip[focus]=!s.flip[focus];
    }
    refresh();controls();
  };
  canvas.onpointermove=e=>{
    if(partDrag&&matrix){
      if(!partDrag.moved){remember();partDrag.moved=true;}
      const [x,y]=xy(e),m=s.graph.nodes[selected];
      m.x=x-partDrag.x;m.y=y-partDrag.y;s.flip={};refresh();return;
    }
    if(!drag||!matrix)return;
    if(!drag.moved){remember();freeze();drag.moved=true;}
    if(s.paths[drag.i].points.every((p,i)=>i===drag.j||distance(p,xy(e))<1))return;
    const before=g.cuts.length;
    s.paths[drag.i].points[drag.j]=xy(e);refresh();
    if(before!==g.cuts.length){s.flip={};refresh();}
  };
  canvas.onlostpointercapture=()=>{drag=null;partDrag=null;controls();draw();};
  refresh(true);
}
