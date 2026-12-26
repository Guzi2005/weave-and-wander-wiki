import {axisPosition} from '../plaid/grid.js';
import {weavePaths} from '../ribbon/weave.js';
import {cuts,regionAt,transposed,opening,setOpening,measuredGrid} from './measurements.js';

const empty=()=>({columns:{},rows:{},holes:{}});
const groups={corners:'四角',edges:'四边中段',center:'中心'};
const keys=['width','height','left','top'];
const labels=['孔宽','孔高','左右位置','上下位置'];
const sideLabels=['长边占比','短边占比','沿长边位置','沿短边位置'];
const areas=Array.from({length:9},(_,i)=>{
  const x=i%3,y=Math.floor(i/3);
  return {x,y,key:regionAt(cuts[0][x],cuts[1][y])};
});
function icon(key){
  return '<svg viewBox="0 0 30 30" aria-hidden="true">'+areas.map(a=>
    `<rect x="${a.x*10}" y="${a.y*10}" width="9" height="9" fill="currentColor" opacity="${a.key===key?1:.16}"/>`).join('')+'</svg>';
}

// The caller owns the document and commits one change only on Apply.
export function openPatternEditor(host,base,initial,[ink,ground],gap,apply){
  let draft=structuredClone(initial??empty()),x=0,y=0,grid,detail=false;
  const dialog=document.createElement('dialog');
  dialog.className='pg-adjust';
  dialog.setAttribute('aria-label','纹样编辑器');
  dialog.innerHTML=`<header><strong>纹样编辑器</strong>图版 16 · ${base.name}
      <button data-guide aria-pressed="true">分区线</button></header>
    <div class="pg-body">
      <div class="pg-preview"><svg tabindex="0" role="application" aria-label="点击选择区域或用方向键选格"></svg></div>
      <div class="pg-controls">
        <div class="pg-tabs">${Object.entries(groups).map(([k,label])=>`<button data-group="${k}">${icon(k)}${label}</button>`).join('')}</div>
        <div class="pg-summary"><strong aria-live="polite"></strong><button data-detail></button></div>
        <p class="pg-note"></p>
        ${[...labels,'列宽','行高'].map((_,i)=>`
          <div class="pg-field"><span></span>${['range','number'].map(type=>
            `<input type="${type}" min="${i<2?5:i<4?0:25}" max="${i<4?100:300}" step="0.1">`).join('')}%</div>`).join('')}
        <p class="pg-info"></p>
        <button data-reset="cell"></button>
      </div>
    </div>
    <footer><button data-reset="all">恢复图库原样</button><button data-cancel>取消</button><button data-apply>应用并返回</button></footer>`;
  host.append(dialog);
  const q=s=>dialog.querySelector(s),svg=q('.pg-preview svg');
  const fields=Array.from(dialog.querySelectorAll('.pg-field'));
  const index=()=>y*22+x;
  function render(active){
    grid=measuredGrid(base,draft);
    const key=regionAt(x,y),params=draft.regions?.[key]??{};
    const {columnEdges:X,rowEdges:Y,pitchX}=grid;
    const {width,height,paths}=weavePaths({...grid,gap,palette:[ground,ink]});
    svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
    svg.style.aspectRatio=width+'/'+height;
    svg.style.background=ground;
    const rect=(col,row,endX,endY)=>`<rect x="${X[col]*pitchX}" y="${Y[row]}" width="${(X[endX]-X[col])*pitchX}" height="${Y[endY]-Y[row]}"/>`;
    const guides=q('[data-guide]').ariaPressed==='true';
    const selected=detail?rect(x,y,x+1,y+1):areas.filter(a=>a.key===key).map(a=>
      rect(cuts[0][a.x],cuts[1][a.y],cuts[0][a.x+1],cuts[1][a.y+1])).join('');
    const lines=(detail?[X,Y]:[cuts[0].map(j=>X[j]),cuts[1].map(j=>Y[j])]);
    svg.innerHTML=`<path fill="${ink}" d="${paths[1]}"/>
      <g visibility="${guides?'visible':'hidden'}">
        <path stroke="#161616" opacity=".4" stroke-width=".04" d="${lines[0].map(v=>'M'+v*pitchX+' 0V'+height).join('')+lines[1].map(v=>'M0 '+v+'H'+width).join('')}"/>
        <g fill="none" stroke="white" stroke-width=".18">${selected}</g>
        <g fill="none" stroke="#052c4d" stroke-width=".095">${selected}</g>
      </g>`;
    const values=[[],[],[],[]];
    let count=0,pinned=0;
    grid.boxes.forEach((box,i)=>{
      const col=i%22,row=Math.floor(i/22);
      if(!box||regionAt(col,row)!==key||(detail&&index()!==i))return;
      count++;
      if(!detail&&draft.holes[i]){pinned++;return}
      for(const a of [0,1]){
        const u=!detail&&transposed(col,row)?1-a:a;
        const [size,position]=opening(box,a);
        values[u].push(size);values[u+2].push(position);
      }
    });
    for(const b of dialog.querySelectorAll('[data-group]'))b.ariaPressed=String(b.dataset.group===key);
    q('.pg-summary strong').textContent=detail?'第 '+(x+1)+' 列 · 第 '+(y+1)+' 行':groups[key]+' · '+(count-pinned)+' 孔联动';
    q('[data-detail]').textContent=detail?'返回分区':'单格微调';
    q('.pg-note').textContent=detail?(count?'孔眼只改当前格。列宽、行高作用于整列、整行。':'此格是底色，可调整整列、整行。'):
      key==='edges'?'上下边横排，左右边竖排。长边、短边参数随方向互换。':
      key==='corners'?'四角的小格共用孔眼参数。点击任一角可同时调整四角。':'中间 7 列 × 9 行大格共用孔眼参数。';
    q('.pg-info').textContent=detail?'微调过的孔眼独立保留，还原后重新参与联动。':
      '「各异」保留实测值。格距按原比例联动相邻区域，单元外框固定。'+(pinned?'已单独微调 '+pinned+' 孔。':'');
    const reset=q('[data-reset=cell]');
    reset.textContent=detail?'还原此孔':'还原本类孔眼';
    reset.disabled=detail?!draft.holes[index()]:!Object.keys(params).length;
    if(detail)values.push([draft.columns[x]??100],[draft.rows[y]??100]);
    else values.push([draft.spacing?.small??100],[draft.spacing?.large??100]);
    const names=[...(!detail&&key==='edges'?sideLabels:labels),'列宽','行高'];
    fields.forEach((el,i)=>{
      el.hidden=!detail&&(i===4&&key==='center'||i===5&&key==='corners');
      if(!detail&&i>=4)names[i]=i===4?'小格间距':'大格间距';
      el.firstElementChild.textContent=names[i];
      const list=values[i],mixed=list.some(n=>Math.abs(n-list[0])>.00001);
      const mean=list.reduce((s,n)=>s+n,0)/(list.length||1);
      for(const input of el.querySelectorAll('input')){
        const numeric=input.type==='number';
        input.setAttribute('aria-label',names[i]+(numeric?'百分比':''));
        input.disabled=!list.length||(i>=2&&i<4&&values[i-2].every(v=>v>=100));
        input.placeholder=mixed?'各异':'';
        if(input!==active)input.value=!list.length||numeric&&mixed?'':+mean.toFixed(1);
      }
    });
  }
  fields.forEach((field,i)=>field.querySelectorAll('input').forEach(input=>{
    input.oninput=()=>{
      if(!input.validity.valid||!Number.isFinite(input.valueAsNumber))return;
      const n=input.valueAsNumber;
      if(!detail&&i>=4){
        const k=i===4?'small':'large';
        const spacing=draft.spacing??={};
        if(n===100)delete spacing[k];else spacing[k]=n;
        if(!Object.keys(spacing).length)delete draft.spacing;
      }else if(!detail){
        const params=((draft.regions??={})[regionAt(x,y)]??={});
        params[keys[i]]=n;
      }else if(i>=4){
        const axis=i===4?draft.columns:draft.rows,k=i===4?x:y;
        if(n===100)delete axis[k];else axis[k]=n;
      }else{
        const k=index(),box=grid.boxes[k].slice();
        setOpening(box,i%2,i<2?n:undefined,i>=2?n:undefined);
        draft.holes[k]=box;
      }
      render(input);
    };
    input.onblur=()=>render();
  }));
  for(const b of dialog.querySelectorAll('[data-group]'))b.onclick=()=>{
    detail=false;
    const k=base.boxes.findIndex((box,i)=>box&&regionAt(i%22,Math.floor(i/22))===b.dataset.group);
    x=k%22;y=Math.floor(k/22);render();
  };
  q('[data-detail]').onclick=()=>{detail=!detail;render()};
  q('[data-guide]').onclick=e=>{e.currentTarget.ariaPressed=String(e.currentTarget.ariaPressed!=='true');render()};
  svg.onclick=e=>{
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    x=Math.floor(axisPosition(grid.columnEdges,p.x/grid.pitchX));
    y=Math.floor(axisPosition(grid.rowEdges,p.y));
    render();
  };
  svg.onkeydown=e=>{
    const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowRight:[1,0],ArrowLeft:[-1,0]}[e.key];
    if(!delta)return;
    e.preventDefault();
    x=Math.max(0,Math.min(21,x+delta[0]));y=Math.max(0,Math.min(22,y+delta[1]));
    render();
  };
  q('[data-reset=cell]').onclick=()=>{
    if(detail)delete draft.holes[index()];
    else if(draft.regions){
      delete draft.regions[regionAt(x,y)];
      if(!Object.keys(draft.regions).length)delete draft.regions;
    }
    render();
  };
  q('[data-reset=all]').onclick=()=>{draft=empty();render()};
  q('[data-cancel]').onclick=()=>dialog.close();
  q('[data-apply]').onclick=()=>{
    dialog.close();
    apply(Object.values(draft).some(v=>Object.keys(v).length)?draft:undefined);
  };
  dialog.onclose=()=>dialog.remove();
  render();
  dialog.showModal();
}
