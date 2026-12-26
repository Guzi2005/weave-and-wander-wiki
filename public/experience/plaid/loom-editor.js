import {WEAVE_PERIOD,pickPeriod,shaftAt,pedalAt,liftAt,threadSequence,makeTile} from './weave.js';
import {draftFace,toggleCrossing,floatLengths,validateDraft} from './loom.js';
import {plaids} from './hickman.js';

const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
export function startingDraft(s){
  if(s.draft)return validateDraft(s.draft);
  const w=s.weave,shafts=w==='dundee'?2:WEAVE_PERIOD[w];
  const epi=plaids.find(p=>s.origin==='folio:'+p.preset)?.epi;
  return {shafts,threading:seq(WEAVE_PERIOD[w],i=>shaftAt(w,i)),
    tieup:seq(shafts,p=>seq(shafts,j=>liftAt(w,j,p)?1<<j:0).reduce((a,b)=>a|b,0)),
    treadling:seq(pickPeriod(w),i=>1<<pedalAt(w,i)),unit:epi?'in':'cm',ends:epi||24,picks:epi||24};
}

const dimensions=[['shafts','综片',16],['pedals','踏板',16],['width','经线',384],['height','纬线',384],['ends','经密',600],['picks','纬密',600]];
export function editLoom(s,save){
  const dlg=document.createElement('dialog');
  dlg.className='loom'; dlg.setAttribute('aria-label','上机图');
  dlg.innerHTML=`<header><strong>上机图</strong><button data-undo>撤销</button><button data-redo>重做</button><button data-cancel>取消</button><button class="primary" data-save>应用</button></header>
    <div class="loom-body"><aside>
    <div class="loom-fields">${dimensions.map(([id,name,max])=>`<label>${name}<input type="number" min="1" max="${max}" step="${max===600 ? 0.01 : 1}" data-key="${id}"></label>`).join('')}</div>
    <label>密度单位<select><option value="cm">根 / 厘米</option><option value="in">根 / 英寸</option></select></label>
    <p class="loom-assumed"></p><div class="loom-cloth"></div>
    <output></output>
    <p>穿综图每列选一片综。绑综图每列对应一块踏板，踏序图每行可同时踩多块。</p>
    <p>点组织图可修改交织点，并按相同经线合综，重新生成直控踏板。</p>
    </aside><main><div class="loom-grids"></div></main></div>
    <footer><span role="status"></span><button data-zoom>缩小网格</button></footer>`;
  document.body.append(dlg);
  const get=q=>dlg.querySelector(q),undo=[],redo=[];
  let d=startingDraft(s);
  const warp=threadSequence(s.warp,s.mirror,1),weft=threadSequence(s.linked?s.warp:s.weft,s.mirror,1);
  function grid(id,name,xs,ys,at){
    if(id==='face'&&xs*ys>4096)return `<section><h3>组织与配色</h3><canvas width="${xs*8}" height="${ys*8}" aria-label="点格编辑组织图"></canvas></section>`;
    return `<section><h3>${name}</h3><div class="loom-grid" style="--cols:${xs}">${seq(ys,y=>seq(xs,x=>{
      const v=at(x,y);
      return `<button type="button" data-grid="${id}" data-x="${x}" data-y="${y}" aria-label="${name} 第 ${y+1} 行 第 ${x+1} 列" aria-pressed="${!!v}" style="${id==='face'?'background:'+(v?warp[x%warp.length]:weft[y%weft.length]):''}"></button>`;
    }).join('')).join('')}</div></section>`;
  }
  function draw(){
    const w=d.threading.length,h=d.treadling.length,t=d.tieup.length,face=draftFace(d);
    const focused=dlg.querySelector('button[data-grid]:focus');
    get('.loom-grids').innerHTML=grid('thread','穿综',w,d.shafts,(x,y)=>d.threading[x]===y)+
      grid('tie','绑综',t,d.shafts,(x,y)=>d.tieup[x]&(1<<y))+
      grid('face','组织与配色',w,h,face)+grid('pick','踏序',t,h,(x,y)=>d.treadling[y]&(1<<x));
    const canvas=get('canvas');
    if(canvas){
      const ctx=canvas.getContext('2d');
      canvas.style.cssText='width:calc(var(--cell)*'+w+');height:calc(var(--cell)*'+h+');max-width:none;display:block';
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const up=face(x,y);
        ctx.fillStyle=up?warp[x%warp.length]:weft[y%weft.length];
        ctx.fillRect(x*8,y*8,7.8,7.8);
        if(up){ctx.fillStyle='#ffffff77';ctx.fillRect(x*8+3,y*8+2,1,4)}
      }
      canvas.onclick=e=>{
        const rect=canvas.getBoundingClientRect();
        try{apply(toggleCrossing(d,Math.floor((e.clientX-rect.left)*w/rect.width),Math.floor((e.clientY-rect.top)*h/rect.height)))}catch(err){get('[role=status]').textContent=err.message}
      };
    }
    if(focused){
      const {grid,x,y}=focused.dataset;
      get(`button[data-grid="${grid}"][data-x="${x}"][data-y="${y}"]`)?.focus({preventScroll:true});
    }
    for(const input of dlg.querySelectorAll('input')){
      const k=input.dataset.key;
      input.value=({width:w,height:h,pedals:t})[k]??d[k];
    }
    get('select').value=d.unit;
    get('[data-undo]').disabled=!undo.length;
    get('[data-redo]').disabled=!redo.length;
    const lengths=floatLengths(d),fmt=n=>Number.isFinite(n)?n:'整段悬浮';
    const tile=makeTile({...s,draft:d},false,384);
    get('.loom-cloth').style.backgroundImage='url('+tile.toDataURL()+')';
    get('.loom-cloth').style.backgroundSize=Math.max(20,Math.min(220,tile.width*3))+'px auto';
    get('output').textContent=`最长浮线　经 ${fmt(lengths.warp)}　纬 ${fmt(lengths.weft)}`;
    get('.loom-assumed').textContent=!s.draft?'初始密度供试排，纬密按经密估算。':'';
    get('[role=status]').textContent=`完整循环　${tile.dataset.warpThreads} 根 × ${tile.dataset.weftThreads} 梭`;
  }
  function apply(next){
    try{
      const checked=validateDraft(next);
      undo.push(d);if(undo.length>100)undo.shift();redo.length=0;
      d=checked;draw();
    }catch(e){get('[role=status]').textContent=e.message}
  }
  get('.loom-grids').onclick=e=>{
    if(!e.target.dataset.grid)return;
    const {grid}=e.target.dataset,x=+e.target.dataset.x,y=+e.target.dataset.y;
    if(grid==='face'){
      try{apply(toggleCrossing(d,x,y))}catch(err){get('[role=status]').textContent=err.message}
      return;
    }
    const next=structuredClone(d);
    if(grid==='thread')next.threading[x]=y;
    if(grid==='pick')next.treadling[y]^=1<<x;
    if(grid==='tie')next.tieup[x]^=1<<y;
    apply(next);
  };
  dlg.onchange=e=>{
    const input=e.target,k=input.dataset.key,n=input.valueAsNumber,next=structuredClone(d);
    if(input===get('select')){
      const factor=input.value==='in'?2.54:1/2.54;
      next.unit=input.value;
      for(const key of ['ends','picks'])next[key]=Number((d[key]*factor).toFixed(2));
      if([next.ends,next.picks].some(v=>v<1||v>600)){draw();get('[role=status]').textContent='换算后密度超出 1–600 范围';return}
    }else if(!k)return;
    else if(!input.validity.valid||!Number.isFinite(n)){draw();return}
    else if(k==='shafts'){
      next.shafts=n;next.threading=d.threading.map(i=>i%n);next.tieup=d.tieup.map(m=>m&(2**n-1));
    }else if(k==='pedals'){
      next.tieup=seq(n,i=>d.tieup[i]??(1<<(i%d.shafts)));next.treadling=d.treadling.map(m=>m&(2**n-1));
    }else if(k==='width')next.threading=seq(n,i=>d.threading[i%d.threading.length]);
    else if(k==='height')next.treadling=seq(n,i=>d.treadling[i%d.treadling.length]);
    else next[k]=n;
    apply(next);
  };
  function history(from,to){if(from.length){to.push(d);d=from.pop();draw()}}
  get('[data-undo]').onclick=()=>history(undo,redo);
  get('[data-redo]').onclick=()=>history(redo,undo);
  dlg.onkeydown=e=>{
    e.stopPropagation();
    if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())&&!e.target.matches('input')){
      e.preventDefault();if(e.shiftKey||e.key.toLowerCase()==='y')history(redo,undo);else history(undo,redo);
    }
  };
  get('[data-zoom]').onclick=e=>e.target.textContent=dlg.classList.toggle('compact')?'放大网格':'缩小网格';
  get('[data-cancel]').onclick=()=>dlg.close();
  get('[data-save]').onclick=()=>{save(d);dlg.close()};
  dlg.onclose=()=>dlg.remove();
  draw();dlg.showModal();
}
