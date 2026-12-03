import {SHAPES,MATERIALS,BEAD_SAMPLES,PRESETS,MAX_LENGTH,MAX_BEADS,minimumLength,makePreset,
  parseStrand,strandDrawing,strandLayout} from './model.js';

import {beadStamp, FORESHORTENING} from './facets.js';

const colors = ['#6eaaa1','#42776d','#e5e1cd','#d8ab60','#c65d46','#9f7054','#4d6480','#ad859a'];
const format = value => Number(value.toFixed(1)).toString();
const options = values => Object.entries(values).map(([id,label])=>`<option value="${id}">${label}</option>`).join('');
const stamp = (bead,id) => `<svg viewBox="-16 -14 32 28" aria-hidden="true">${beadStamp(bead,.48,id)}</svg>`;
const tag = bead => MATERIALS[bead.material]+SHAPES[bead.shape];

export function mountBeads({root,frame,shelf,drawing,signal,notice}) {
  let strand = makePreset(0), name = PRESETS[0].name, id, selected = 0;
  if (drawing) {
    try {
      const entry = shelf.list().find(row=>row.id===drawing);
      if (!entry) throw Error('素材柜中找不到这份串珠图纸。');
      strand = parseStrand(entry.payload);
      name = entry.name;
      id = entry.id;
      selected = strand.beads.length ? 0 : -1;
    } catch (error) {
      frame('<a href="#/experience/beads">新建串珠图纸</a>');
      notice(error.message,true);
      return;
    }
  }
  let brush = {...(strand.beads[selected] || BEAD_SAMPLES[0].bead)};
  const past = [], future = [];
  frame(`<div class="bead-studio">
    <div class="bead-workbench">
      <section class="bead-board" aria-label="排珠台">
        <header class="bead-titlebar"><div class="bead-title">
          <input data-bead-name maxlength="100" type="text" aria-label="作品名称" title="编辑作品名称">
          <div class="bead-reading"><span data-reading></span><span data-count></span></div>
        </div><div class="bead-history"><button data-bead-action="undo" title="撤销" aria-label="撤销">↶</button><button data-bead-action="redo" title="重做" aria-label="重做">↷</button></div></header>
        <div class="bead-board-center"><svg data-ring viewBox="-198 -168 396 336" aria-label="串珠预览"></svg></div>
        <p class="bead-board-foot">轻点选珠 · 沿线拖动换位</p>
      </section>
      <section class="bead-tray"><header><h2>珠盘</h2><small>点选串入</small></header>
        <div class="bead-samples">${BEAD_SAMPLES.map(({name,bead},i)=>`<button data-sample="${i}" aria-label="加入${name}">${stamp(bead,'bead-sample-'+i)}<span>${name}</span></button>`).join('')}</div>
      </section>
    </div>
    <aside class="bead-panel" aria-label="串珠设置">
      <section class="bead-detail">
        <div class="bead-heading"><h2 data-detail-title>当前珠子</h2><span data-detail-index></span></div>
        <div class="bead-specimen" data-specimen></div>
        <div class="bead-fields">
          <label>形状<select data-bead-field="shape">${options(SHAPES)}</select></label>
          <label>材质<select data-bead-field="material">${options(MATERIALS)}</select></label>
          <label>珠径 <span class="bead-number"><input data-bead-field="size" type="number" min="2" max="24" step="0.1" aria-label="珠径（毫米）"> mm</span></label>
        </div>
        <div class="bead-paint"><label>颜色 <input data-bead-field="color" type="color" aria-label="自定义颜色"></label><span data-hex></span></div>
        <div class="bead-colors">${colors.map(c=>`<button data-bead-color="${c}" aria-label="设为 ${c}"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="${c}"/></svg></button>`).join('')}</div>
        <button class="bead-duplicate" data-bead-action="duplicate"></button>
      </section>
      <section class="bead-design"><div class="bead-heading"><h2>整串设置</h2></div>
        <div class="bead-line-fields">
          <label>款式<select data-bead-preset aria-label="套用整串预设"><option value="">套用预设</option>${PRESETS.map((p,i)=>`<option value="${i}">${p.name}</option>`).join('')}<option value="empty">空白串线</option></select></label>
          <label>线长 <span class="bead-number"><input data-bead-length type="number" min="3" max="${MAX_LENGTH}" step="0.1" aria-label="线长（厘米）"> cm</span></label>
        </div><small data-length-note></small>
      </section>
      <section class="bead-order"><div class="bead-heading"><h2>串珠顺序</h2><span>从顶端顺时针</span></div>
        <div class="bead-sequence" data-sequence aria-label="串珠顺序"></div>
        <div class="bead-order-actions"><button data-bead-action="previous">← 前移</button><button data-bead-action="next">后移 →</button><button data-bead-action="remove">移除</button></div>
      </section>
      <button class="bead-save" data-bead-action="save">保存到素材柜</button>
    </aside></div>`);
  const ui = root.querySelector('.bead-studio');
  const get = selector=>ui.querySelector(selector);
  const ring = get('[data-ring]'), sequence = get('[data-sequence]');
  const action = key=>get(`[data-bead-action="${key}"]`);
  const snapshot = ()=>structuredClone({strand,name,selected,brush});
  function remember() {
    past.push(snapshot());
    if (past.length>60) past.shift();
    future.length=0;
    notice('');
  }
  function select(index) {
    selected=index;
    if (strand.beads[index]) brush={...strand.beads[index]};
  }
  let renderedBeads,renderedLength;
  function draw() {
    const {beads,length} = strand;
    if(beads!==renderedBeads || length!==renderedLength){
      ring.innerHTML = strandDrawing(strand,{selected,interactive:true,prefix:'bead-ring'});
    }else{
      ring.querySelector('.bead-pointer:not([visibility=hidden])')?.setAttribute('visibility','hidden');
      ring.querySelector(`[data-ring-bead="${selected}"] .bead-pointer`)?.removeAttribute('visibility');
    }
    get('[data-reading]').innerHTML = `${format(length)} <em>cm</em>`;
    get('[data-count]').textContent = beads.length+' 颗珠子';
    get('[data-bead-name]').value = name;
    get('[data-bead-length]').value = length;
    get('[data-length-note]').textContent = beads.length ? `当前排珠至少需要 ${format(minimumLength(beads))} cm 线长` : '输入线长后，可从珠盘选珠或自由配珠';
    get('[data-detail-title]').textContent = selected<0?'自定义珠子':'当前珠子';
    get('[data-detail-index]').textContent = selected<0?'待串入':`第 ${selected+1} / ${beads.length} 颗`;
    get('[data-specimen]').innerHTML = stamp(brush,'bead-specimen');
    ui.querySelectorAll('[data-bead-field]').forEach(input=>{input.value=brush[input.dataset.beadField];});
    get('[data-hex]').textContent=brush.color.toUpperCase();
    ui.querySelectorAll('[data-bead-color]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.beadColor===brush.color)));
    action('duplicate').textContent = selected<0?'＋ 串入这颗珠子':'＋ 串入一颗同款';
    if(beads!==renderedBeads){
      sequence.innerHTML = beads.map((bead,i)=>`<button data-seq="${i}" aria-pressed="${i===selected}" aria-label="第 ${i+1} 颗，${tag(bead)}">${stamp(bead,'bead-seq-'+i)}</button>`).join('');
    }else{
      sequence.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
      sequence.children[selected]?.setAttribute('aria-pressed','true');
    }
    renderedBeads=beads;renderedLength=length;
    const active=sequence.children[selected];
    if(active){
      const offset=active.offsetLeft-sequence.scrollLeft;
      if(offset<0) sequence.scrollLeft+=offset;
      if(offset+active.offsetWidth>sequence.clientWidth) sequence.scrollLeft+=offset+active.offsetWidth-sequence.clientWidth;
    }
    action('previous').disabled=selected<=0;
    action('next').disabled=selected<0||selected>=beads.length-1;
    action('remove').disabled=selected<0;
    action('undo').disabled=!past.length;
    action('redo').disabled=!future.length;
  }
  function setBeads(beads,index) {
    const fit=minimumLength(beads);
    if(beads.length>MAX_BEADS || fit>MAX_LENGTH){
      notice(`每串最多 ${MAX_BEADS} 颗，线长上限 ${MAX_LENGTH} cm。`,true);
      draw();return;
    }
    remember();strand.beads=beads;
    if(fit>strand.length){strand.length=fit;notice(`线长已随珠子延至 ${fit} cm。`);}
    select(index);draw();
  }
  function insert(bead) {
    const beads=strand.beads.slice();
    beads.splice(selected+1,0,{...bead});
    setBeads(beads,selected+1);
  }
  function move(from,to) {
    if(from===to || to<0 || to>=strand.beads.length)return;
    const beads=strand.beads.slice();
    beads.splice(to,0,...beads.splice(from,1));
    setBeads(beads,to);
  }
  function edit(field,value) {
    if(brush[field]===value)return;
    const updated={...brush,[field]:value};
    if(selected<0){remember();brush=updated;draw();return;}
    const beads=strand.beads.slice();
    beads[selected]=updated;
    setBeads(beads,selected);
  }
  ui.addEventListener('change',({target})=>{
    if(target.matches('[data-bead-preset]') && target.value!==''){
      remember();
      if(target.value==='empty'){
        strand={...strand,beads:[]};if(!id)name='我的串珠';select(-1);
      }else{
        const index=Number(target.value);
        strand=makePreset(index);if(!id)name=PRESETS[index].name;select(0);
      }
      target.value='';draw();
    }else if(target.matches('[data-bead-length]')){
      const value=target.valueAsNumber, min=minimumLength(strand.beads);
      if(!target.validity.valid || !Number.isFinite(value) || value<min){
        notice(`请输入 ${min} 至 ${MAX_LENGTH} cm 的线长，精确到 0.1 cm。`,true);draw();return;
      }
      if(value!==strand.length){remember();strand.length=value;draw();}
    }else if(target.matches('[data-bead-name]')){
      const next=target.value.trim();
      if(next!==name){remember();name=next;}draw();
    }else if(target.dataset.beadField){
      const field=target.dataset.beadField;
      if(field==='size' && (!target.validity.valid || !Number.isFinite(target.valueAsNumber))){
        notice('珠径可设为 2 至 24 mm，精确到 0.1 mm。',true);draw();return;
      }
      edit(field,field==='size'?target.valueAsNumber:target.value);
    }
  },{signal});
  ui.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if(button.hasAttribute('data-sample'))return insert(BEAD_SAMPLES[Number(button.dataset.sample)].bead);
    if(button.hasAttribute('data-seq')){
      select(Number(button.dataset.seq));draw();sequence.children[selected].focus({preventScroll:true});return;
    }
    if(button.dataset.beadColor)return edit('color',button.dataset.beadColor);
    switch(button.dataset.beadAction){
      case 'undo':case 'redo':{
        const undo=button.dataset.beadAction==='undo';
        const stack=undo?past:future;
        if(!stack.length)return;
        (undo?future:past).push(snapshot());
        ({strand,name,selected,brush}=stack.pop());notice('');draw();break;
      }
      case 'previous':move(selected,selected-1);break;
      case 'next':move(selected,selected+1);break;
      case 'duplicate':insert(brush);break;
      case 'remove':setBeads(strand.beads.filter((_,i)=>i!==selected),Math.min(selected,strand.beads.length-2));break;
      case 'save':
        try{
          id=shelf.put({id,kind:'drawing',name,payload:parseStrand(strand)}).id;
          notice('串珠图纸已保存到本机素材柜。');
        }catch(error){notice(error.message,true);}
        break;
    }
  },{signal});
  let drag;
  ring.addEventListener('pointerdown',event=>{
    const hit=event.target.closest('[data-ring-bead]');
    if(!hit || drag || event.button!==0)return;
    select(Number(hit.dataset.ringBead));draw();
    drag={id:event.pointerId,index:selected,x:event.clientX,y:event.clientY};
    ring.setPointerCapture(event.pointerId);
  },{signal});
  function dropTarget(event) {
    const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(ring.getScreenCTM().inverse());
    const {radius,positions}=strandLayout(strand);
    if(Math.abs(Math.hypot(point.x,point.y/FORESHORTENING)-radius)>50)return -1;
    let nearest=-1,best=Infinity;
    positions.forEach(({x,y},i)=>{
      const distance=Math.hypot(point.x-x,point.y-y);
      if(distance<best){nearest=i;best=distance;}
    });
    return nearest;
  }
  ring.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    const target=dropTarget(event);
    ring.querySelector('.bead-target')?.classList.remove('bead-target');
    if(target>=0 && target!==drag.index)ring.querySelector(`[data-ring-bead="${target}"]`)?.classList.add('bead-target');
  },{signal});
  ring.addEventListener('pointerup',event=>{
    if(drag?.id!==event.pointerId)return;
    if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>5)move(drag.index,dropTarget(event));
    ring.releasePointerCapture(event.pointerId);
  },{signal});
  ring.addEventListener('lostpointercapture',()=>{drag=null;ring.querySelector('.bead-target')?.classList.remove('bead-target');},{signal});
  draw();
}
