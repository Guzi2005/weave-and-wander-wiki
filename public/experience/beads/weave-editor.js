import {guardPreview} from '../../library/preview-input.js';
import {displayNecklace,fitsCollar} from './bust-fit.js';
import {mountWeaveModel} from './weave-fit.js';
import {rocailles} from './rocailles.js';
import {canShiftRow} from './weave-model.js';
import {weaveTitleHTML} from '../../library/word-gloss.js';
import {readingPasses,colorRuns,readMarkers,passTitle,rulers} from './weave-read.js';
import {camera,weaveScene,drawSwatch} from './weave-scene.js';
import {iconButton,icon} from './weave-icons.js';
import {parseColorSet} from '../swatches.js';
import {applyPalette,museumIndex,syliankaIndex,patterns,makeWeave,parseWeave,trimFringe,paintSites,resizeWeave,pieces,grids,forms,finishes,slots} from './weave-model.js';
import {beadLayout} from './weave-layout.js';
import {weaveArt,weaveSvg} from './weave-art.js';
import {nameDrawing} from '../drawing-name.js';
import {packRecipe,unpackRecipe} from '../recipe-node.js';

const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const tools={brush:'涂珠',erase:'取下',fill:'填充',replace:'换同色',pick:'吸色',select:'框选',trim:'剪流苏',pan:'移动',orbit:'旋转视角'};
const options=o=>Object.entries(o).map(([key,v])=>`<option value="${key}">${v}</option>`).join('');
const button=(id,text)=>`<button type="button" data-bw="${id}">${text}</button>`;
const select=(key,label,o)=>`<label>${label}<select data-field="${key}">${options(o)}</select>${icon('down')}</label>`;
const number=(key,label,min,max,step=1)=>`<label>${label}<input type="number" data-field="${key}" min="${min}" max="${max}" step="${step}"></label>`;
const svg=(g,art)=>`<svg viewBox="${g.x0} ${g.y0} ${g.w} ${g.h}" aria-hidden="true">${art}</svg>`;
function thumbs(){
  return patterns.map((_,i)=>i).sort((a,b)=>Number(b>=syliankaIndex)-Number(a>=syliankaIndex)).map(i=>{

    const d=makeWeave(i),g=beadLayout(d);
    // Show a legible section of long bands at swatch scale.
    if(d.kind==='band'){
      g.w=21;g.x0=-10.5;
      g.sites=g.sites.filter(p=>p&&Math.abs(p.x)<12);
      g.links=g.links.filter(l=>Math.abs(l.a.x)<12||Math.abs(l.b.x)<12);
    }
    return `<button title="${pieces[d.kind]} · ${grids[d.grid]}" data-bw="style-${i}" aria-label="${pieces[d.kind]} · ${grids[d.grid]} ${i+1}">${svg(g,weaveArt(d,g,{prefix:'ex'+i+'c'}))}</button>`;
  }).join('');
}
function download(data,name,type){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}));
  link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}
async function png(d,name,pitch,yaw,light){
  const g=beadLayout(d),cam=camera(pitch,yaw);
  const scale=2200/Math.max(g.w,g.h);
  const w=Math.ceil(g.w*scale),h=Math.ceil(Math.max(g.h,Math.abs(cam.b)*g.w+cam.d*g.h)*scale);
  const transform=`translate(${w/2} ${h/2}) scale(${scale}) matrix(${cam.a} ${cam.b} 0 ${cam.d} 0 0) translate(${-g.x0-g.w/2} ${-g.y0-g.h/2})`;
  const img=new Image();
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><g transform="${transform}">${weaveArt(d,g,{underlay:true})}</g></svg>`);
  await img.decode();
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const layer=document.createElement('canvas');
  weaveScene(layer)(d,g,{w,h,x:w/2,y:h/2,scale,pitch,yaw,light,ratio:1});
  const ctx=c.getContext('2d');ctx.drawImage(img,0,0);ctx.drawImage(layer,0,0);
  c.toBlob(b=>{if(b)download(b,name+'.png')});
}
export function mountWeave({root,frame,shelf,entry,signal,notice,museum=false}){
  const initial=museum?museumIndex:syliankaIndex;
  let d=entry?parseWeave(entry.payload):makeWeave(initial),name=entry?.name||'西良卡',id=entry?.id;
  let g,ink=1,tool='brush',volume=true,flat=false,guide=false,mirrorX=false,mirrorY=false,repeat=0;
  let groups=[],runs=[],reverse=false,skipPick=false;
  let reading=false,axis="row",pass=0,step=0;
  let pitch=.16,yaw=0,dark=museum;
  let zoom=1,tx=0,ty=0,drag,region,stamp,raf,style=entry?-1:initial;
  const past=[],future=[];
  frame(`<div class="bw">
    <div class="bw-top">
      <button data-bw="styles" title="切换款式"><span data-name></span>${icon('down')}</button>
      ${iconButton('undo','撤销')}${iconButton('redo','重做')}
      ${button('wear','模特')}${iconButton('files','导出与导入')}${button('save','存入抽屉')}${iconButton('panel','收起或展开侧栏')}
    </div>
    <div class="bw-files" hidden><a href="#/experience/beads">切换到珠串 ${icon('link')}</a>${button('copy','另存为')}${button('png','透明 PNG')}${button('svg','纯色 SVG')}${button('chart','配色图纸')}${button('export','导出配方')}${button('import','导入配方')}<input type="file" hidden accept=".json"></div>
    <main class="bw-main">
      <div class="bw-toolbar">${Object.entries(tools).map(([k,v])=>iconButton(k,v)).join('')}</div>
      <div class="bw-stage" tabindex="0" aria-label="珠织画布，点按或拖动珠子编辑，滚轮缩放">
        <svg xmlns="http://www.w3.org/2000/svg"><g data-world></g></svg><canvas></canvas><svg><g data-marks></g><g class="bw-rulers"></g></svg>
      </div>
      <section class="bw-fit" aria-label="模特试戴" hidden><div class="bw-person"></div><p role="status"></p></section>
      <div class="bw-status"><div role="group" aria-label="显示方式">${button('paper','2D 图纸')}${button('volume','3D 预览')}</div><div role="group" aria-label="排布">${button('laid','平铺')}${button('flat','展开')}</div>${button('read','读图')}${iconButton('wire','查看线迹')}${iconButton('light','切换环境')}${iconButton('minus','缩小')}${button('fit','适应')}${iconButton('plus','放大')}</div>
      <div class="bw-hint" data-help></div>
    </main>
    <aside class="bw-side">
      <div class="bw-reader" hidden>
      <div class="bw-line">${button('row','逐行')}${button('col','逐列')}${button('reverse','反向')}</div>
      <div class="bw-line">${button('prev','上一段')}<output data-pass></output>${button('next','下一段')}</div>
      <div class="bw-read-head"><strong data-unit></strong><span data-direction></span></div>
      <div class="bw-current" aria-live="polite"></div>
      <div class="bw-closeup" aria-label="局部珠序"></div>
      <div class="bw-line bw-advance">${button('back-run','上一组')}${button('back-one','上一珠')}${button('forward-one','下一珠')}${button('forward-run','下一组')}</div>
      <div class="bw-sequence" aria-label="连续同色组"></div>
      <div class="bw-line" data-shifts hidden>${button('shift-left','左移半珠')}${button('shift-none','原位')}${button('shift-right','右移半珠')}</div>
      <label>本段进度 <output data-step></output><input type="range" min="1" data-cursor></label>
      <div class="bw-counts" aria-label="本段各色用量"></div>
    </div><div class="bw-tabs">${button('edit','珠色')}${button('shape','结构')}${button('styles','选款')}${button('dress','换装')}</div>
      <div class="bw-scroll">
        <section data-page="styles" hidden><div class="bw-thumbs"></div></section>
        <section data-page="dress" hidden>
          <div class="bw-line">${button('detail','近景')}${button('whole','全身')}${button('camera','AR 试戴')}${button('bust','白色胸台')}</div>
          <label class="bw-scale">佩戴比例 <output></output><input type="range" min="50" max="180"></label>
          <div class="bw-fields bw-outfit">
            ${Object.entries({top:'上衣',bottom:'下装',shoes:'鞋履'}).map(([slot,label])=>`<label>${label}<select data-outfit="${slot}"></select>${icon('down')}</label>`).join('')}
          </div>
        </section>
        <details class="bw-reference"><summary>馆藏对照 [1] ${icon('down')}</summary>
          <a href="/assets/research/sylianka/137538.jpg" target="_blank" rel="noopener"><img src="/assets/research/sylianka/137538.jpg" alt="西良卡 1970 年馆藏实物，点击放大"></a>
          <a href="https://museum.mincult.gov.ua/collections/sylyanka-137538" target="_blank" rel="noopener">乌克兰博物馆基金 · 137538 ${icon('link')}</a>
          <p>按正面照片与四珠边菱网推定。两端有遮挡，环数、每环珠数与总珠数尚未核实。</p>
        </details>
        <section data-page="edit">
          <div class="bw-line"><b>当前珠色</b><span data-hex></span><input type="color" aria-label="修改当前珠色"></div>
          <div class="bw-colors"></div>
          <div class="bw-line"><label>珠径 % <input type="number" min="50" max="145" data-diameter></label>${button('metallic','金属光泽')}</div>
          <div class="bw-line"><button data-bw="add">${icon('plus')} 新色</button><button data-bw="palette">${icon('palette')} 导入色卡</button></div>
          <div class="bw-fields" data-surface>${select('form','珠形',forms)}${number('aspect','米珠厚径比 %',50,100)}${select('finish','材质',finishes)}</div>
          <div class="bw-line">${button('mx','左右镜像')}${button('my','上下镜像')}<label>每 <input data-repeat type="number" min="0" max="160" value="0"> 列</label></div>

          <div data-selection hidden><div class="bw-line">${button('cut','清空选区')}${button('flip','翻转')}${button('stamp','复制粘贴')}${button('repeat','铺满一行')}</div></div>
        </section>
        <section data-page="shape" hidden>
          <div class="bw-fields">${select('kind','成品',pieces)}${number('size','珠径 mm',1,6,.1)}</div>
          <div class="bw-grid">${Object.entries(grids).map(([key,label])=>{
            const demo=makeWeave(0);
            Object.assign(demo,{cols:7,rows:7,fringe:7,grid:key,cells:'0'.repeat(49),palette:['currentColor','currentColor'],form:'round'});
            const chart=beadLayout(demo,true);
            return `<button data-bw="grid-${key}">${svg(chart,weaveArt(demo,chart,{prefix:'demo'+key}))}${label}</button>`;
          }).join('')}</div>
          <div class="bw-fields">
            ${select('offsetAxis','错位方向',{row:'横行',column:'纵列'})}${select('parity','错位起点',{1:'偶数',0:'奇数'})}
            ${number('cols','列数',3,160)}${number('rows','行数',2,60)}${number('fringe','主体行数',1,60)}

            ${number('pitch','珠距 %',70,130)}${number('arc','领弧 °',170,315)}${select('drops','垂饰',{on:'直垂',loops:'回环',off:'取下'})}
            ${select('diamond','菱格',{plain:'普通',four:'每边四珠'})}
            ${select('edge','内缘',{plain:'普通',triangle:'五珠三角'})}
            ${select('loopShape','回环轮廓',{round:'等半圆',free:'自由垂弧'})}
            ${number('loopSpan','回穿跨度',2,10)}${number('loopStep','起点间距',1,10)}${number('loopCount','每环珠数',5,25)}${number('loopSize','环珠径 %',45,125)}${number('loopSwing','环偏摆 %',0,80)}
            ${select('closure','后颈',{chain:'链扣',cord:'绞绳'})}
            <label>绳扣色<input type="color" data-field="metal"></label>${button('tube','管珠用当前色')}
          </div>
          <span data-tie-home hidden></span><label class="bw-tie" hidden>单侧系绳 <output></output>
            <input type="range" min="5" max="40" step="1" aria-label="单侧系绳长度（厘米）">
          </label>
          <div class="bw-line">${button('diamonds','套用四珠边菱格与斜十字')}</div>
          <p data-loop-help>起点间距小于回穿跨度时，珠环错位交叠。选珠色后点珠环可整环换色。</p>
          <div class="bw-line">${button('clear','清空珠子')}${button('solid','整片铺色')}${button('blank','新建空白')}</div>
        </section>

      </div>
      <dialog class="bw-import" aria-label="导入色卡"><header>导入色卡${iconButton('close','关闭')}</header><div data-cards></div><a href="#/experience/swatches" target="_blank" rel="noopener">用色彩分析制作色卡 ${icon('link')}</a></dialog>
    </aside></div>`);
  const host=root.querySelector('.bw'),q=s=>host.querySelector(s),stage=q('.bw-stage'),world=q('[data-world]');
  const hud=root.querySelector('.xp-hud');
  hud.querySelector('.xp-hud-caption').replaceWith(q('.bw-top'));
  hud.querySelector('[data-name]').innerHTML=weaveTitleHTML();
  const render=weaveScene(q('canvas'));
  const btn=k=>root.querySelector('[data-bw="'+k+'"]');
  const pressed=(k,b)=>btn(k).setAttribute('aria-pressed',String(!!b));
  const snapshot=()=>({d:structuredClone(d),name,id,style});
  function commit(old){
    if(JSON.stringify(old)===JSON.stringify(snapshot()))return;
    past.push(old);if(past.length>80)past.shift();future.length=0;
  }
  const outfit={top:'ukrainian',bottom:'ukrainian',shoes:'ukrainian'};
  const panel=q('.bw-fit'),scale=q('.bw-scale input');
  let model,full=false,beforeScale,previousPage='edit';
  function showModel(show){
    if(show&&!model){
      previousPage=q('[data-page]:not([hidden])')?.dataset.page??'edit';
      if(reading){reading=false;refresh()}
    }
    btn('wear').textContent=show?'返回首饰':'模特';
    if(!show){
      model?.dispose();model=null;
      if(!q('[data-page=dress]').hidden)page(previousPage);
    }
    panel.hidden=!show;host.classList.toggle('fitting',show);pressed('wear',show);
    if(show){
      model??=mountWeaveModel(panel,outfit,()=>({d,full,empty:!g.beads.length}),value=>{
        const old=snapshot();d.wearScale=clamp(value,50,180);commit(old);refresh();
      });
      if(!reading){host.classList.remove('collapsed');page('dress')}
    }
  }
  signal.addEventListener('abort',()=>model?.dispose(),{once:true});
  // Use assembled pitch even when the canvas shows the expanded chart.
  const fitsStand=()=>['collar','choker'].includes(d.kind)&&fitsCollar(d,beadLayout(d,true));
  scale.oninput=()=>{
    beforeScale??=snapshot();d.wearScale=+scale.value;
    btn('bust').hidden=!fitsStand();
    q('.bw-scale output').value=scale.value+'%';model?.update();
  };
  scale.onchange=()=>{
    if(beforeScale)commit(beforeScale);
    beforeScale=null;controls();
  };
  function page(key){
    q(key==='dress'?'.bw-scale':'[data-tie-home]').after(q('.bw-tie'));
    if(key==='styles'||key==='shape')host.classList.remove('collapsed');
    for(const s of host.querySelectorAll('[data-page]')){s.hidden=s.dataset.page!==key;q('.bw-tabs [data-bw='+s.dataset.page+']').setAttribute('aria-pressed',String(!s.hidden))}
    if(key==='styles'&&!q('.bw-thumbs').children.length)q('.bw-thumbs').innerHTML=thumbs();
    q('.bw-scroll').scrollTop=0;
  }
  function fit(){zoom=1;tx=ty=pitch=yaw=0}
  const viewCamera=()=>volume?camera(pitch,yaw):camera(0,0);
  function focusScale(){
    const node=q('[data-focus]'),m=world.getCTM();
    if(node&&m?.a&&m.d)node.setAttribute('transform','translate('+groups[pass][step].x+' '+groups[pass][step].y+') matrix('+[1/m.a,-m.b/(m.a*m.d),0,1/m.d,0,0].join(' ')+')');
  }
  function position(){
    const w=stage.clientWidth,h=stage.clientHeight;
    const cam=viewCamera();
    const scale=Math.min((w-(flat?68:32))/g.w,(h-(flat?54:26))/Math.max(g.h,Math.abs(cam.b)*g.w+cam.d*g.h))*zoom;
    const x=w/2+tx,y=h/2+ty;
    const m=`translate(${x} ${y}) scale(${Math.max(.05,scale)}) matrix(${cam.a} ${cam.b} 0 ${cam.d} 0 0) translate(${-g.x0-g.w/2} ${-g.y0-g.h/2})`;
    q('.bw-stage canvas').hidden=!volume;
    if(volume&&!model&&scale>0)render(d,g,{w,h,x,y,scale,pitch,yaw,light:dark?'strong':'studio'});
    world.setAttribute('transform',m);q('[data-marks]').setAttribute('transform',m);
    q('.bw-rulers').innerHTML=flat&&!volume?rulers(d,g,x-(g.x0+g.w/2)*scale,y-(g.y0+g.h/2)*scale,scale,w,h):'';
    if(reading)focusScale();
    btn('fit').textContent=Math.round(100*zoom)+'%';
  }
  function mark(){
    const box=q('[data-marks]');
    const thread=guide&&volume?world.lastElementChild.cloneNode(true):null;
    box.innerHTML=region?g.sites.filter(p=>p&&p.col>=region.x&&p.col<=region.r&&p.row>=region.y&&p.row<=region.b)
      .map(p=>`<circle cx="${p.x}" cy="${p.y}" r=".56" fill="#ffffff44" stroke="#c44726" stroke-width=".09"/>`).join(''):'';
    if(thread)box.prepend(thread);
  }
  stage.addEventListener('click',event=>{
    if(!reading||event.shiftKey||skipPick)return;
    const point=nearest(event);
    if(!point||point.slot<0)return;
    const group=groups.findIndex(list=>list.includes(point));
    if(group<0)return;
    pass=group;step=groups[group].indexOf(point);read();
  },{signal});
  function read(){
    const panel=q('.bw-reader');
    panel.hidden=!reading;host.classList.toggle('reading',reading);pressed('read',reading);
    if(!reading)return;
    pass=clamp(pass,0,Math.max(0,groups.length-1));
    const beads=groups[pass]||[];
    const loop=beads[0]?.loop;
    const row=(beads[0]?.parent??beads[0])?.row;
    const offsets=q('[data-shifts]');
    offsets.hidden=axis!=='row'||loop!==undefined||!canShiftRow(d,row);
    if(!offsets.hidden){
      offsets.dataset.row=row;
      ['left','none','right'].forEach((key,i)=>pressed('shift-'+key,(d.rowShifts?.[row]??0)===i-1));
    }
    step=clamp(step,0,Math.max(0,beads.length-1));
    const focus=beads[step];
    if(focus){
      const matrix=world.getCTM();
      if(matrix){
        const x=matrix.a*focus.x+matrix.e,y=matrix.b*focus.x+matrix.d*focus.y+matrix.f;
        const w=stage.clientWidth,h=stage.clientHeight;
        if(w>80&&h>80&&(x<26||x>w-20||y<32||y>h-18)){
          tx+=w/2-x;ty+=h/2-y;position();
        }
      }
    }
    q('[data-unit]').textContent=passTitle(focus,axis);
    q('[data-direction]').textContent=loop!==undefined?(reverse?'反序':'正序'):
      axis==='row'?(reverse?'从右到左 ←':'从左到右 →'):(reverse?'从下到上 ↑':'从上到下 ↓');
    for(const k of ['row','col'])pressed(k,k===axis);
    pressed('reverse',reverse);
    btn('prev').disabled=!pass;btn('next').disabled=pass>=groups.length-1;
    q('[data-pass]').textContent=(groups.length?pass+1:0)+' / '+groups.length;
    q('[data-step]').textContent=(beads.length?step+1:0)+' / '+beads.length;
    q('[data-cursor]').max=beads.length||1;q('[data-cursor]').value=step+1;
    q('[data-cursor]').disabled=!beads.length;
    runs=colorRuns(beads);
    const index=runs.findIndex(r=>step<r.start+r.count),run=runs[index];
    const letter=slot=>String.fromCharCode(65+slot);
    const chip=(slot,tube=false)=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="${d.palette[slot]}" stroke="#888" stroke-width=".7">${tube||d.form==='tube'?'<rect x="1" y="9" width="22" height="6"/>':'<circle cx="12" cy="12" r="11"/>'}</svg>`;
    const describe=r=>chip(r.slot,r.tube)+letter(r.slot)+(r.tube?' 管珠':'')+' × '+r.count;
    const start=clamp(step-3,0,Math.max(0,beads.length-7));
    q('.bw-closeup').innerHTML=beads.slice(start,start+7).map((p,i)=>{
      const j=start+i;
      return `<button data-index="${j}" aria-label="第 ${j+1} 颗，${letter(p.slot)}" aria-pressed="${step===j}">${chip(p.slot,p.tube)}<span>${j+1}</span></button>`;
    }).join('');
    const next=runs[index+1]??colorRuns(groups[pass+1]??[])[0];
    q('.bw-current').innerHTML=run?`<strong>${describe(run)}</strong><span>第 ${step-run.start+1} / ${run.count} 颗</span>
      <small>${next?(runs[index+1]?'下一组':'下一段')+'　'+describe(next):'最后一组'}</small>`:'';
    btn('back-one').disabled=!pass&&!step;
    btn('back-run').disabled=!pass&&index<=0;
    btn('forward-one').disabled=pass>=groups.length-1&&step>=beads.length-1;
    btn('forward-run').disabled=pass>=groups.length-1&&index>=runs.length-1;
    q('.bw-sequence').innerHTML=runs.map((r,i)=>
      `<button data-index="${r.start}" aria-pressed="${i===index}" title="第 ${r.start+1}–${r.start+r.count} 颗">${describe(r)}</button>`).join('');
    const totals=new Map();
    for(const r of runs){
      const key=r.slot+':'+r.tube;
      if(!totals.has(key))totals.set(key,{...r,count:0});
      totals.get(key).count+=r.count;
    }
    q('.bw-counts').innerHTML=beads.length?'<b>本段用量</b>'+[...totals.values()].map(r=>`<span>${describe(r)}</span>`).join(''):'';
    const current=q('.bw-sequence [aria-pressed=true]');
    if(current){
      const list=current.parentNode,box=list.getBoundingClientRect(),active=current.getBoundingClientRect();
      if(active.top<box.top||active.bottom>box.bottom)list.scrollTop+=active.top-box.top;
      if(active.left<box.left||active.right>box.right)list.scrollLeft+=active.left-box.left;
    }
    q('[data-marks]').innerHTML=readMarkers(beads,step,run);
    focusScale();
  }
  function advance(delta,byRun){
    const index=runs.findIndex(r=>step<r.start+r.count);
    const target=byRun?runs[index+delta]?.start:step+delta;
    if(target>=0&&target<groups[pass]?.length)step=target;
    else if(groups[pass+delta]){
      pass+=delta;
      step=delta>0?0:byRun?colorRuns(groups[pass]).at(-1).start:groups[pass].length-1;
    }
    read();
  }
  q('[data-cursor]').oninput=e=>{step=+e.target.value-1;read()};
  q('.bw-closeup').onclick=q('.bw-sequence').onclick=e=>{
    const button=e.target.closest('[data-index]');
    if(button){step=+button.dataset.index;read()}
  };
  function draw(){
    g=beadLayout(d,flat);
    groups=reading?readingPasses(d,g,axis,reverse):[];
    q('[data-marks]').replaceChildren();
    world.innerHTML=weaveArt(d,g,{guide,empty:!['pan','orbit'].includes(tool),underlay:volume});
    position();mark();read();model?.update();
  }
  const tie=q('.bw-tie input');
  let beforeTie;
  tie.oninput=()=>{
    beforeTie??=snapshot();
    d.cordLength=+tie.value;
    btn('bust').hidden=!fitsStand();
    q('.bw-tie output').value=tie.value+' cm';
    draw();
  };
  tie.onchange=e=>{
    e.stopPropagation();
    if(beforeTie)commit(beforeTie);
    beforeTie=null;controls();
  };
  function controls(){
    q('.bw-tie').hidden=d.kind!=='collar'||d.closure!=='cord';
    tie.value=d.cordLength??15;
    q('.bw-tie output').value=tie.value+' cm';
    btn('undo').disabled=!past.length;btn('redo').disabled=!future.length;
    for(const key of Object.keys(grids))pressed('grid-'+key,key===d.grid);
    for(const k of Object.keys(tools))pressed(k,k===tool);
    for(const [k,v] of Object.entries({mx:mirrorX,my:mirrorY,wire:guide,flat}))pressed(k,v);
    pressed('volume',volume);pressed('paper',!volume);pressed('laid',!flat);
    pressed('light',dark);btn('orbit').disabled=!volume;
    btn('read').textContent=reading?'退出读图':'读图';
    if(d.kind==='pin'&&model){showModel(false);position()}
    btn('wear').hidden=btn('dress').hidden=d.kind==='pin';
    btn('camera').disabled=!g.beads.length;
    btn('bust').hidden=!fitsStand();
    pressed('wear',model);pressed('whole',full);pressed('detail',!full);
    scale.value=d.wearScale??100;q('.bw-scale output').value=scale.value+'%';
    stage.dataset.tool=reading?'pan':tool;
    ink=clamp(ink,0,d.palette.length-1);
    const color=d.palette[ink];
    q('.bw-reference').hidden=style!==museumIndex;
    pressed('metallic',d.metallic?.includes(ink)??false);
    q('[data-diameter]').value=d.diameters?.[ink]??100;
    q('.bw-line input[type=color]').value=color;q('[data-hex]').textContent=color.toUpperCase();
    const palette=q('.bw-colors'),key=JSON.stringify([d.form,d.aspect,d.finish,dark,d.metallic,d.palette]);
    if(palette.dataset.key!==key){
      palette.dataset.key=key;
      palette.innerHTML=d.palette.map((_,i)=>button('ink-'+i,'<canvas></canvas>')).join('');
      d.palette.forEach((c,i)=>{
        const swatch=btn('ink-'+i);
        swatch.setAttribute('aria-label','珠色 '+String.fromCharCode(65+i)+' '+c);
        drawSwatch(swatch.firstChild,d,c,i,dark?'strong':'studio',76);
      });
    }
    d.palette.forEach((_,i)=>pressed('ink-'+i,ink===i));
    btn('add').disabled=d.palette.length===16;
    q('[data-selection]').hidden=!region;
    if(region)q('[data-selection]').scrollIntoView({block:'nearest'});
    for(const field of host.querySelectorAll('[data-field]')){
      const key=field.dataset.field;
      field.value=d[key]??({loopShape:d.grid==='net4'?'round':'free',offsetAxis:'row',parity:1,aspect:78,diamond:'plain',edge:'plain',loopStep:d.loopSpan??4,pitch:100,arc:d.grid==='lace'?226:278,drops:'on',closure:'chain',loopSpan:4,loopCount:11,loopSize:76,loopSwing:0})[key];
      if(['arc','closure','edge'].includes(key))field.closest('label').hidden=d.kind!=='collar';
      if(['offsetAxis','parity'].includes(key))field.closest('label').hidden=d.grid!=='brick';
      if(key==='aspect')field.closest('label').hidden=d.form!=='seed';
      if(key==='edge'&&d.grid==='net4')field.closest('label').hidden=true;
      if(key==='diamond')field.closest('label').hidden=d.grid!=='cross'||d.fringe<12;
      if(key.startsWith('loop'))field.closest('label').hidden=d.drops!=='loops'||key==='loopSwing'&&(d.grid==='net4'||d.loopShape==='round')||key==='loopShape'&&d.grid==='net4';
    }
    q('[data-field=fringe]').max=d.rows;
    q('[data-field=drops] option[value=on]').textContent=d.fringe===d.rows?'无附加':'直垂';
    q('[data-repeat]').value=repeat;
    q('[data-loop-help]').hidden=d.drops!=='loops';
    btn('trim').hidden=d.fringe===d.rows||['off','loops'].includes(d.drops);
    btn('tube').hidden=d.grid!=='net';
    q('[data-help]').textContent=reading?'点珠定位 · ↑↓ 换段 · ←→ 逐珠 · Shift + ←→ 换组':({brush:'拖动上色，点空位补珠。右键取下，重复间隔为 0 时只画一次。',erase:'拖过要取下的珠子。选涂珠可在空位补回。',fill:'点一颗珠，沿相连的同色区域填充。',replace:'点一颗珠，替换整件作品的同色珠。',pick:'点成品上的珠子吸取颜色。',trim:'沿流苏末端拖出轮廓，空位用当前珠色补齐。可配合左右镜像。',select:'拖出一块图案，可翻转、平铺或复制。',stamp:'点选粘贴位置，以左上角为起点。',orbit:'拖动旋转珠织，点击百分数复位。',pan:'拖动画布，滚轮缩放。点百分数复位。'})[tool];
  }
  function refresh(){
    cancelAnimationFrame(raf);raf=0;
    draw();controls();
  }
  function reset(){pass=step=0;region=stamp=null;tool='brush';mirrorX=mirrorY=false;repeat=0;fit()}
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
    if(k==='wear'||k==='dress'){
      showModel(k==='dress'||!model);
      if(!model)refresh();
      return;
    }
    if(k==='bust'&&fitsStand())return displayNecklace({weave:structuredClone(d)},signal);
    if(k==='camera')return model?.camera();
    if(k==='whole'||k==='detail'){
      full=k==='whole';pressed('whole',full);pressed('detail',!full);model?.update();return;
    }
    if(k.startsWith('shift-')){
      const row=Number(q('[data-shifts]').dataset.row);
      if(!reading||axis!=='row'||!canShiftRow(d,row))return;
      const old=snapshot();
      d.rowShifts=Array.from({length:d.rows},(_,i)=>d.rowShifts?.[i]??0);
      d.rowShifts[row]={'shift-left':-1,'shift-none':0,'shift-right':1}[k];
      if(!d.rowShifts.some(Boolean))delete d.rowShifts;
      commit(old);refresh();return;
    }
    if(k==='reverse'||k==='row'||k==='col'){
      const current=groups[pass]?.[step];
      if(k==='reverse')reverse=!reverse;else axis=k;
      groups=readingPasses(d,g,axis,reverse);
      const same=p=>p===current||p.tube&&p.x===current?.x&&p.y===current?.y;
      pass=groups.findIndex(list=>list.some(same));
      step=groups[pass]?.findIndex(same)??0;
      read();return;
    }
    if(k==='prev'||k==='next'){
      pass+=k==='next'?1:-1;step=0;read();return;
    }
    if(['back-one','forward-one','back-run','forward-run'].includes(k)){
      advance(k.startsWith('back')?-1:1,k.endsWith('run'));return;
    }
    if(k==='read'){
      reading=!reading;
      if(reading){host.classList.remove('collapsed');q('.bw-reader').scrollTop=0}
      refresh();return;
    }
    if(['styles','undo','redo'].includes(k)&&reading){reading=false;refresh()}
    if(k==='palette')return importPalette();
    if(k==='close')return dialog.close();
    if(['edit','styles','shape'].includes(k)){
      if(model&&k==='edit'){showModel(false);refresh()}
      return page(k);
    }
    if(k==='undo'||k==='redo')return undo(k==='undo');
    if(k==='save'||k==='copy')return save(k==='copy');
    if(k==='png')return png(structuredClone(d),name,pitch,yaw,dark?'strong':'studio');
    if(k==='svg'||k==='chart')return download(weaveSvg(d,k==='chart'),name+(k==='chart'?'-配色图':'')+'.svg','image/svg+xml');
    if(k==='export')return download(JSON.stringify(packRecipe({name,payload:d})),name+'.node.json','application/json');
    if(k==='import')return q('.bw-files input').click();
    if(k==='minus'||k==='plus')return zoomAt(zoom*(k==='minus'?.8:1.25));
    const old=snapshot();
    if(k.startsWith('grid-')){
      if(d.grid!==k.slice(5))pass=step=0;
      d.grid=k.slice(5);region=null;fit();
      if(d.grid==='net4')delete d.edge;
    }
    if(k==='fit')fit();
    if(k==='flat'||k==='laid'){
      if(flat!==(k==='flat')){flat=k==='flat';zoom=1;tx=ty=0}
    }
    if(k==='volume'||k==='paper'){
      volume=k==='volume';
      if(!volume&&tool==='orbit')tool='pan';
    }
    if(k==='panel'){host.classList.toggle('collapsed');return}
    if(k==='light'){dark=!dark;host.closest('.xp-app-shell').classList.toggle('bw-dark',dark)}
    if(k==='wire')guide=!guide;
    if(k==='mx')mirrorX=!mirrorX;
    if(k==='my')mirrorY=!mirrorY;
    if(Object.hasOwn(tools,k)){tool=k;region=null;if(k==='select'){host.classList.remove('collapsed');page('edit')}}
    if(k==='diamonds'){
      style=museumIndex;d=makeWeave(style);name='西良卡';id=undefined;
      ink=1;reset();page('edit');q('.bw-reference').open=true;
    }
    if(k.startsWith('style-')){
      style=+k.slice(6);d=makeWeave(style);id=undefined;name='西良卡';ink=1;reset();page('edit');
    }
    if(k.startsWith('ink-')){ink=+k.slice(4);if(!['replace','fill'].includes(tool))tool='brush';page('edit')}
    if(k==='add'&&d.palette.length<16){ink=d.palette.push('#946fa9')-1;tool='brush'}
    if(k==='metallic'){
      const ids=new Set(d.metallic);
      if(ids.has(ink))ids.delete(ink);else ids.add(ink);
      d.metallic=[...ids];
    }
    if(k==='tube')d.link=ink;
    if(k==='solid'||k==='clear'||k==='blank'){
      if(k==='blank'){id=undefined;name='我的珠织';reset()}
      if(k==='blank')style=-1;
      delete d.loopColors;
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
  root.addEventListener('click',e=>{
    const k=e.target.closest('[data-bw]')?.dataset.bw;
    if(k&&Object.hasOwn(tools,k)&&matchMedia('(max-width:820px)').matches)notice(tools[k]);
    if(!k)q('.bw-files').hidden=true;
    if(k)action(k).catch(e=>notice(e.message,true));
  },{signal});
  host.addEventListener('change',async e=>{
    if(e.target.hasAttribute('data-cursor'))return;
    if(e.target.closest('[data-page=dress]')){
      const slot=e.target.dataset.outfit;
      if(slot){outfit[slot]=e.target.value;model?.update()}
      return;
    }
    const el=e.target,key=el.dataset.field,old=snapshot();
    try{
      if(el.type==='file'){
        const file=el.files[0];el.value='';if(!file)return;
        if(file.size>150000)throw Error('图纸过大');
        const row=unpackRecipe(JSON.parse(await file.text()));d=parseWeave(row.payload);id=undefined;name=row.name;style=-1;reset();
      }else if(el.hasAttribute('data-repeat'))repeat=clamp(Math.round(+el.value),0,160);
      else if(!el.checkValidity()||!el.value)throw Error('请输入范围内的数值');
      else if(el.hasAttribute('data-diameter')){
        d.diameters=Array.from({length:d.palette.length},(_,i)=>i===ink?+el.value:d.diameters?.[i]??100);
      }else if(key==='cols'||key==='rows'){
        pass=step=0;
        d=resizeWeave(d,key==='cols'?+el.value:d.cols,key==='rows'?+el.value:d.rows);region=null;fit();
      }else if(key){
        if(['fringe','drops','diamond','edge','loopSpan','loopCount','loopStep'].includes(key))pass=step=0;
        const sample=key==='form'&&rocailles[el.value];
        d=parseWeave({...d,...(sample?{size:sample.size}:{}),[key]:el.type==='number'||key==='parity'?+el.value:el.value});
        if(d.rows===d.fringe&&tool==='trim')tool='brush';
        if(key==='grid'||key==='kind'||key==='arc'||key==='drops'||key.startsWith('loop'))fit();
      }else if(el.type==='color')d.palette[ink]=el.value;
      commit(old);
    }catch(error){notice(error.message,true)}
    refresh();
  },{signal});
  function nearest(e){
    const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(world.getScreenCTM().inverse());
    const cam=viewCamera();
    let best=.76,pick,depth=-Infinity;
    const consider=(p,owner)=>{
      const dist=Math.hypot(cam.a*(p.x-x),cam.b*(p.x-x)+cam.d*(p.y-y));
      const z=p.x*cam.zx+p.y*cam.zy;
      if(best<=.48&&dist<=.48?z>depth:dist<best){best=dist;depth=z;pick=owner}
    };
    if(reading){for(const group of groups)for(const p of group)consider(p,p);return pick}
    for(const p of g.sites)if(p)consider(p,p);
    for(const p of g.insets)consider(p,p.parent);
    return pick;
  }
  function apply(p){
    const k=drag.tool;
    if(k==='pick'&&p.slot>=0){ink=p.slot;tool='brush';controls();return}
    if(p.loop!==undefined){
      if(['brush','erase','fill','replace'].includes(k)){
        const colors=[...g.sites.filter(s=>s?.loop!==undefined).reduce((map,s)=>map.set(s.loop,s.slot<0?'.':slots[s.slot]),new Map()).values()];
        const color=k==='erase'?'.':slots[ink];
        for(let i=0;i<colors.length;i++){
          if(i===p.loop||mirrorX&&i===colors.length-1-p.loop||k==='replace'&&colors[i]===slots[p.slot])colors[i]=color;
        }
        d.loopColors=colors.join('');
        if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw()});
      }
      drag.last=null;return;
    }
    if(k==='select'){
      const a=drag.first;
      if(a.loop!==undefined)return;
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
  const fingers=new Map();
  let pinch;
  function gesture(){
    const [a,b]=fingers.values(),r=stage.getBoundingClientRect();
    return {x:(a.clientX+b.clientX)/2-r.left-r.width/2,y:(a.clientY+b.clientY)/2-r.top-r.height/2,
      distance:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
  }
  guardPreview(stage,{signal,enabled:()=>volume});
  stage.addEventListener('pointerdown',e=>{
    skipPick=false;
    if(e.pointerType==='touch'){
      fingers.set(e.pointerId,e);stage.setPointerCapture(e.pointerId);
      if(fingers.size>=2){
        if(drag){d=drag.old.d;drag=null;region=null;refresh()}
        skipPick=true;pinch={...gesture(),zoom,tx,ty};return;
      }
    }
    if(drag)return;
    e.preventDefault();stage.setPointerCapture(e.pointerId);
    const p=nearest(e);
    drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,tx,ty,old:snapshot(),first:p,pitch,yaw,
      tool:volume&&(e.ctrlKey||!reading&&tool==='orbit')?'orbit':reading?'pan':!p||e.button===1||e.shiftKey?'pan':e.button===2?'erase':e.altKey?'pick':tool};
    if(!['pan','orbit'].includes(drag.tool))apply(p);
  },{signal});
  stage.addEventListener('pointermove',e=>{
    if(fingers.has(e.pointerId))fingers.set(e.pointerId,e);
    if(pinch&&fingers.size>=2){
      const pos=gesture();
      zoom=clamp(pinch.zoom*pos.distance/pinch.distance,.5,18);
      tx=pos.x+(pinch.tx-pinch.x)*zoom/pinch.zoom;
      ty=pos.y+(pinch.ty-pinch.y)*zoom/pinch.zoom;
      position();return;
    }
    if(drag?.pointer!==e.pointerId)return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)skipPick=true;
    if(drag.tool==='orbit'){
      pitch=clamp(drag.pitch+(e.clientY-drag.y)*.008,-1.32,1.32);
      yaw=clamp(drag.yaw+(e.clientX-drag.x)*.008,-1.32,1.32);
      position();return;
    }
    if(drag.tool==='pan'){tx=drag.tx+e.clientX-drag.x;ty=drag.ty+e.clientY-drag.y;position();return}
    if(!['select','brush','erase','trim'].includes(drag.tool))return;
    const p=nearest(e);if(p&&p.i!==drag.last?.i)apply(p);
  },{signal});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,e=>{
    fingers.delete(e.pointerId);if(fingers.size<2)pinch=null;
    if(drag?.pointer!==e.pointerId)return;
    if(reading){drag=null;return}
    commit(drag.old);drag=null;refresh();
  },{signal});
  stage.addEventListener('contextmenu',e=>e.preventDefault(),{signal});
  stage.addEventListener('wheel',e=>{
    e.preventDefault();const r=stage.getBoundingClientRect();
    zoomAt(zoom*Math.exp(-.0015*e.deltaY),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
  },{passive:false,signal});
  window.addEventListener('keydown',e=>{
    if(drag||e.target.closest('input:not([data-cursor]),select,dialog'))return;
    if(reading&&e.key.startsWith('Arrow')){
      e.preventDefault();
      if(['ArrowUp','ArrowDown'].includes(e.key))action(e.key==='ArrowUp'?'prev':'next');
      else advance(e.key==='ArrowRight'?1:-1,e.shiftKey)
      return;
    }
    if(e.key==='Escape'&&model){showModel(false);refresh();return}
    if(e.key==='Escape'&&reading){reading=false;refresh();return}
    if(e.key==='Escape'){q('.bw-files').hidden=true;region=null;tool='brush';refresh()}
    if(!e.ctrlKey&&!e.metaKey)return;
    const k=e.key.toLowerCase();
    if(['z','y','s'].includes(k)){e.preventDefault();if(k==='s')save(false);else undo(k==='z'&&!e.shiftKey)}
  },{signal});
  const observer=new ResizeObserver(position);observer.observe(stage);
  signal.addEventListener('abort',()=>{observer.disconnect();cancelAnimationFrame(raf)},{once:true});
  const dialog=q('.bw-import');
  function importPalette(){
    const cards=q('[data-cards]');
    cards.replaceChildren();
    for(const row of shelf.list()){
      if(row.payload?.schema!=='ww-color-set')continue;
      let colors;
      try{colors=parseColorSet(row.payload).colors}catch{continue}
      const card=document.createElement('button');
      card.className='bw-card';
      card.textContent=row.name;
      const strip=document.createElement('span');
      for(const [i,color] of colors.slice(0,16).entries()){
        const bead=document.createElement('canvas');
        drawSwatch(bead,d,color,i,dark?'strong':'studio',64);
        strip.append(bead);
      }
      card.append(strip);
      if(colors.length>16)card.append('使用前 16 色');
      card.onclick=()=>{
        const old=snapshot();
        d=applyPalette(d,colors);shelf.use(row);
        ink=0;tool='brush';dialog.close();commit(old);refresh();
      };
      cards.append(card);
    }
    if(!cards.children.length)cards.textContent='抽屉里还没有色卡。请在色彩分析中制作并存入抽屉。';
    dialog.showModal();
  }
  const shell=host.closest('.xp-app-shell');
  shell.classList.toggle('bw-dark',dark);
  signal.addEventListener('abort',()=>shell.classList.remove('bw-dark'),{once:true});
  page('edit');refresh();
}
