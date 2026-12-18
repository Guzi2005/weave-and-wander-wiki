import {presets,parts,specs,draft,parseDraft} from './draft.js';
import {paper} from './paper.js';
import {preview} from './preview.js';

const storage='workshop.flat-cut.v1';
const button=(key,title)=>`<button type="button" data-fc="${key}">${title}</button>`;
export function mountCut({root,frame,download,shelf,drawing,signal,notice}){
  let p=draft(),part='body',timer,drag,before,view;
  const past=[],future=[];
  try{const saved=localStorage.getItem(storage);if(saved)p=parseDraft(JSON.parse(saved))}catch{}
  let entry;
  if(drawing){
    try{
      const item=shelf.list().find(row=>row.id===drawing);
      p=parseDraft(item.payload);entry=item;
    }catch{entry=null}
  }
  frame(`<link rel="stylesheet" href="/experience/flat-cut/editor.css">
  <div class="fc">
    <section class="fc-paper"><header><strong>平面纸样</strong><span>拖动圆点改尺寸</span>${button('expand','放大')}</header>
      <div class="fc-chart"></div>
      <footer><span>A　接袖</span><span>B　腋下</span><span>C　袖口</span></footer>
    </section>
    <section class="fc-stage"><header><strong>立体试穿</strong>${button('fit','回正')}</header>
      <div class="fc-canvas"></div>
      <label>抬臂<input type="range" min="0" max="58" value="0" aria-label="抬臂"><span>平举</span></label>
    </section>
    <aside><div class="fc-line"><strong>起版</strong><span class="fc-saved"></span></div>
      <select aria-label="起版">${Object.entries(presets).map(([k,[name]])=>`<option value="${k}">${name}</option>`).join('')}</select>
      <div class="fc-tabs">${Object.entries(parts).map(([id,name])=>button(id,name)).join('')}</div>
      <div class="fc-fields"></div>
      <div class="fc-line"><label>布色 <input type="color" aria-label="布色"></label>${button('reset','重置本款')}</div>
      <p>尺寸按小人比例格计。图中成对裁片各画一次，导出图不含缝份。</p>
      <input hidden type="file" accept=".json">
    </aside>
  </div>`);
  if(entry===null)notice('未找到这张纸样，当前显示本机草稿',true);
  const q=s=>root.querySelector(s),chart=q('.fc-chart'),fields=q('.fc-fields');
  q('.xp-hud-caption').outerHTML=`<div class="fc-actions">${button('undo','撤销')}${button('redo','重做')}${button('load','载入')}${button('save','导出配方')}${button('store','存入抽屉')}${button('svg','导出纸样')}</div>`;
  const check=(id,title,on)=>`<label class="fc-option"><input type="checkbox" data-opt="${id}" ${on?'checked':''}>${title}</label>`;
  function controls(){
    q('.fc select').value=p.key;
    q('.fc input[type=color]').value=p.color;
    for(const b of root.querySelectorAll('.fc-tabs button'))b.setAttribute('aria-pressed',b.dataset.fc===part);
    const option={body:check('open','前中全开襟',p.open),band:check('closed','收褶接袖口',p.closed),gusset:check('square','整块方片',p.square)}[part]||'';
    const rows=Object.entries(specs[part]).filter(([key])=>!(key==='slit'&&p.open||key==='cuff'&&!p.closed));
    fields.innerHTML=option+rows.map(([key,[label,min,max]])=>`<label class="fc-slider">${label}
      <input aria-label="${label}" type="range" min="${min}" max="${max}" data-size="${key}" value="${p[key]}">
      <input aria-label="${label}数值" type="number" min="${min}" max="${max}" data-size="${key}" value="${p[key]}"></label>`).join('')+
      (part==='band'&&!p.closed?'':check('cross','横裁 · 经向转 90°',p.cross.includes(part)))+
      `<p>${{body:'开衩从下摆向上量，按腋下至下摆的比例计算。',sleeve:'袖片宽减去接袖总长，差额在袖根收褶。',gusset:'每侧一块方片，取消勾选后沿斜线裁开，两片对缝。',band:p.closed?'袖口围决定手腕处的收褶量。':'直袖敞口，袖片保留全宽。'}[part]}</p>`;
  }
  function select(id){
    part=id;controls();plot();view?.highlight(id);
  }
  function plot(){
    chart.innerHTML=paper(p,part);
    q('[data-fc=undo]').disabled=!past.length;
    q('[data-fc=redo]').disabled=!future.length;
  }
  function refresh(now=false){
    plot();clearTimeout(timer);
    const render=()=>view?.update(p);
    if(now)render();else timer=setTimeout(render,90);
    try{localStorage.setItem(storage,JSON.stringify(p));q('.fc-saved').textContent='已存本机'}catch{q('.fc-saved').textContent='未保存'}
  }
  function remember(old){
    if(JSON.stringify(old)===JSON.stringify(p))return;
    past.push(old);if(past.length>60)past.shift();future.length=0;
  }
  function replace(next,newEntry=false){
    if(newEntry)entry=null;
    remember(p);p=next;controls();refresh(true);
  }
  function size(key,value,skip){
    const [,min,max]=specs[part][key];
    p={...p,[key]:Math.max(min,Math.min(max,Math.round(value)))};
    for(const input of fields.querySelectorAll('[data-size="'+key+'"]'))if(input!==skip)input.value=p[key];
    refresh();
  }
  const on=(node,name,fn)=>node.addEventListener(name,fn,{signal});
  on(root,'click',e=>{
    const k=e.target.closest('[data-fc]')?.dataset.fc;
    if(!k)return;
    if(Object.hasOwn(parts,k))return select(k);
    if(k==='undo'||k==='redo'){
      const [a,b]=k==='undo'?[past,future]:[future,past];
      if(a.length){b.push(p);p=a.pop();controls();refresh(true)}
    }
    if(k==='reset')replace(draft(p.key));
    if(k==='fit')view?.fit();
    if(k==='expand'){
      const big=q('.fc').classList.toggle('fc-wide');
      q('[data-fc=expand]').textContent=big?'并排':'放大';
    }
    if(k==='load')q('.fc input[type=file]').click();
    const name=presets[p.key][0];
    if(k==='store'){
      try{
        entry=shelf.put({kind:'drawing',id:entry?.id,name:'平裁 · '+name,payload:p});
        notice('纸样已存入抽屉');
      }catch(error){notice(error.message,true)}
    }
    if(k==='save')download(name+'.json',p);
    if(k==='svg')download(name+'.svg',paper(p,'',true),'image/svg+xml');
  });
  on(q('.fc select'),'change',e=>replace(draft(e.target.value),true));
  on(q('.fc input[type=file]'),'change',async e=>{
    const file=e.target.files[0];e.target.value='';
    if(!file)return;
    try{
      if(file.size>65536)throw Error('配方文件过大');
      const next=parseDraft(JSON.parse(await file.text()));
      if(!signal.aborted)replace(next,true);
    }catch{notice('无法载入，请选择有效的平裁配方 JSON',true)}
  });
  on(q('.fc-stage input'),'input',e=>view?.pose(+e.target.value));
  on(q('.fc aside'),'input',({target:t})=>{
    if(!['color','range'].includes(t.type))return;
    before??=p;
    if(t.type==='color'){p={...p,color:t.value};refresh()}
    else size(t.dataset.size,+t.value,t);
  });
  on(q('.fc aside'),'change',({target:t})=>{
    const key=t.dataset.opt;
    if(key){
      if(key==='cross')replace({...p,cross:t.checked?[...p.cross,part]:p.cross.filter(x=>x!==part)});
      else replace({...p,[key]:t.checked});
    }else if(t.type==='number'){
      before=p;size(t.dataset.size,t.value===''?p[t.dataset.size]:+t.value);
    }
    if(before){remember(before);before=null;plot()}
  });
  on(chart,'pointerdown',e=>{
    const grip=e.target.closest('[data-grip]'),piece=e.target.closest('[data-piece]');
    if(!piece)return;
    const key=grip?.dataset.grip,inv=chart.querySelector('svg').getScreenCTM().inverse();
    select(key==='join'?'sleeve':piece.dataset.piece);
    if(!key)return;
    chart.setPointerCapture(e.pointerId);
    drag={key,x:e.clientX,y:e.clientY,inv,initial:p};
  });
  on(chart,'pointermove',e=>{
    if(!drag)return;
    const {key,x,y,inv,initial}=drag,dx=(e.clientX-x)*inv.a,dy=(e.clientY-y)*inv.d;
    const movement={chest:dx*2,hem:dx*2,height:dy,join:dy*2,length:dy,slit:dy*20/p.join,vent:-dy*100/(p.height-p.join/2-p.insert)};
    size(key,initial[key]+(movement[key]??dx));
  });
  on(chart,'lostpointercapture',()=>{if(drag){remember(drag.initial);drag=null;plot()}});
  signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
  try{view=preview(q('.fc-canvas'),signal,select,notice)}catch{notice('当前设备无法启动三维预览，纸样仍可编辑',true)}
  controls();refresh(true);
}
