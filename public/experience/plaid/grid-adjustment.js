import {blockTemplate} from './block-editor.js';
import {axisPosition,blockPaths} from './grid.js';
import {measuredGrid} from './measurements.js';

const empty=()=>({columns:{},rows:{},holes:{}});
const parameters=[
  ['列宽',25,300],['行高',25,300],['孔宽',5,100],['孔高',5,100],['左右位置',0,100],['上下位置',0,100]
];

// Mount the measured block editor inside the caller so its canvas and history stay alive.
export function openGridAdjustment(root,id,initial,[ink,ground],gap,apply){
  const {geometry:base,name}=blockTemplate(id);
  let draft=structuredClone(initial??empty()),x=0,y=0,grid;
  const dialog=document.createElement('dialog');
  dialog.className='pg-adjust';
  dialog.setAttribute('aria-label','格纹编辑器');
  dialog.innerHTML=`<header><strong>格纹编辑器</strong>图版 16 · ${name}</header>
    <div class="pg-body">
      <div class="pg-preview"><svg tabindex="0" role="application" aria-label="点击或用方向键选择格子"></svg></div>
      <section>
        <strong aria-live="polite"></strong>
        <p>点击格子或用方向键选择。行列按原尺寸的百分比分配，循环总尺寸固定。</p>
        ${parameters.map(([label,min,max],i)=>`${i===2?'<p class="pg-hole"></p>':''}
          <div class="pg-field"><span>${label}</span>${['range','number'].map(type=>
            `<input type="${type}" aria-label="${label}${type==='number'?'百分比':''}" min="${min}" max="${max}" step="0.1">`).join('')}%</div>`).join('')}
        <button data-reset="cell">还原此孔</button>
      </section>
    </div>
    <footer><button data-reset="all">恢复图库原样</button><button data-cancel>取消</button><button data-apply>应用并返回</button></footer>`;
  root.querySelector('.rb-work').parentElement.append(dialog);
  const q=s=>dialog.querySelector(s),svg=q('svg');
  const fields=Array.from(dialog.querySelectorAll('.pg-field'),el=>[...el.querySelectorAll('input')]);
  const index=()=>y*base.columns+x;
  function render(active){
    grid=measuredGrid(base,draft);
    const {columnEdges:X,rowEdges:Y,pitchX}=grid;
    const {width,height,paths}=blockPaths({...grid,gap},[ground,ink]);
    svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
    svg.style.aspectRatio=width+'/'+height;
    svg.style.background=ground;
    const left=X[x]*pitchX,top=Y[y],w=(X[x+1]-X[x])*pitchX,h=Y[y+1]-Y[y];
    svg.innerHTML=`<path fill="${ink}" d="${paths[1]}"/>
      <path stroke="#161616" opacity=".16" stroke-width=".025" d="${X.map(v=>'M'+v*pitchX+' 0V'+height).join('')+Y.map(v=>'M0 '+v+'H'+width).join('')}"/>
      <g fill="#092a45" opacity=".2"><rect x="${left}" width="${w}" height="${height}"/><rect y="${top}" width="${width}" height="${h}"/></g>
      <rect x="${left}" y="${top}" width="${w}" height="${h}" fill="none" stroke="white" stroke-width=".17"/>
      <rect x="${left}" y="${top}" width="${w}" height="${h}" fill="none" stroke="#052c4d" stroke-width=".09"/>`;
    const box=grid.boxes[index()];
    q('.pg-body strong').textContent='第 '+(x+1)+' 列 · 第 '+(y+1)+' 行';
    q('.pg-hole').textContent=box?'仅调整此孔。宽高相对格子，位置 50% 居中。':'这里是底色，选择孔眼可调整形状。';
    q('[data-reset=cell]').disabled=!draft.holes[index()];
    const values=[draft.columns[x]??100,draft.rows[y]??100];
    if(box){
      const [l,t,r,b]=box;
      values.push((r-l)*100,(b-t)*100,r-l===1?50:l/(1-r+l)*100,b-t===1?50:t/(1-b+t)*100);
    }
    fields.forEach((pair,i)=>pair.forEach(input=>{
      input.disabled=values[i]==null||(i>=4&&values[i-2]===100);
      if(input!==active)input.value=values[i]==null?'':+values[i].toFixed(1);
    }));
  }
  fields.forEach((pair,i)=>pair.forEach(input=>{
    input.oninput=()=>{
      if(!input.validity.valid||!Number.isFinite(input.valueAsNumber))return;
      const n=input.valueAsNumber;
      if(i<2){
        const axis=i?draft.rows:draft.columns,k=i?y:x;
        if(n===100)delete axis[k];else axis[k]=n;
      }else{
        const k=index(),box=grid.boxes[k].slice(),a=i%2;
        const old=box[a+2]-box[a],size=i<4?n/100:old;
        const position=i>=4?n/100:old===1 ? 0.5 : box[a]/(1-old);
        box[a]=Math.max(0,Math.min(1-size,position*(1-size)));
        box[a+2]=Math.min(1,box[a]+size);
        draft.holes[k]=box;
      }
      render(input);
    };
    input.onblur=()=>render();
  }));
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
    x=Math.max(0,Math.min(base.columns-1,x+delta[0]));
    y=Math.max(0,Math.min(base.rows-1,y+delta[1]));
    render();
  };
  q('[data-reset=cell]').onclick=()=>{delete draft.holes[index()];render()};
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
