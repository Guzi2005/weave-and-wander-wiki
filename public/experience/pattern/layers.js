import {icon} from '../app-icons.js';
import {lineIcon} from '../../library/line-icons.js';
import {layerArt} from './unit.js';

const paths={
  checker:'M3 3h18v18H3ZM9 3v18M15 3v18M3 9h18M3 15h18',
  segment:'M4 20 20 4M3 17l4 4M17 3l4 4',
  petal:'M3 21Q2 4 21 3Q20 20 3 21ZM3 21 15 9',
  undo:'M9 5 3 11l6 6M3 11h11q7 0 7 8',redo:'M15 5l6 6-6 6m6-6H10q-7 0-7 8',
  up:'M5 15l7-7 7 7',down:'M5 9l7 7 7-7',
  eye:'M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  hide:'M3 3l18 18M5 8l-3 4q7 10 15 6M9 5q7-2 13 7l-3 4'
};
const glyph=k=>paths[k]?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`:lineIcon(k);
const action=(k,title,art=glyph(k))=>`<button type="button" data-mu="${k}" title="${title}" aria-label="${title}">${art}</button>`;
export function toolbar(returning){
  const links=action('sansheng','送到三生万物',icon('sansheng'))+action('ribbon','送到织带编辑器',icon('ribbon'));
  return `<div class="mu-actions">
    ${action('undo','撤销 Ctrl Z')}${action('redo','重做 Ctrl Shift Z')}
    ${returning?action('cancel','取消','取消')+action('apply','应用并返回','应用并返回'):`
    <span class="mu-send">${links}</span>
    <details class="mu-download"><summary title="下载" aria-label="下载">${glyph('download')}</summary>
      <div>${action('export','下载矢量图','矢量图 SVG')}${action('json','下载可编辑配方','配方节点 JSON')}</div>
    </details>${action('save','存入抽屉','存入抽屉')}`}
  </div>`;
}
export const layerPanel=`<section class="mu-layers" aria-label="图层">
  <header><h2>图层</h2><output></output><details class="mu-add"><summary aria-label="添加图层">${glyph('plus')} 添加</summary>
    <div>${action('segment','添加直线',glyph('segment')+'直线')}${action('petal','添加柳叶',glyph('petal')+'柳叶')}${action('checker','添加棋盘格',glyph('checker')+'棋盘格')}</div></details></header>
  <div class="mu-stack"></div>
  <div class="mu-floor"><span></span>底色</div>
  <footer>${action('up','上移一层')}${action('down','下移一层')}${action('duplicate','复制图层',glyph('copy'))}${action('delete','删除图层',glyph('trash'))}</footer>
</section>`;

export function syncLayers(panel,u,selection){
  const stack=panel.querySelector('.mu-stack');
  const rows=u.marks.map((m,i)=>{
    const name=m.type==='checker'?'棋盘格':m.type==='line'?'直线':'柳叶';
    const note=m.type==='checker'?m.nx+' × '+m.ny:m.repeat?'平行 × '+m.repeat.count:m.group?'组合 '+m.group:'';
    const selected=selection.includes(i);
    return `<div class="mu-layer" data-index="${i}" aria-current="${selected}" data-hidden="${!!m.hidden}">
      <button data-pick="${i}" aria-pressed="${selected}" title="${name} ${i+1}">
      <svg viewBox="0 0 ${u.w} ${u.h}" aria-hidden="true"><g clip-path="url(#mu-clip)">${layerArt(u,m)}</g></svg>
      <span>${name} ${i+1}<small>${note}</small></span></button>
      <button data-eye="${i}" title="${m.hidden?'显示':'隐藏'}图层" aria-label="${m.hidden?'显示':'隐藏'}${name} ${i+1}">${glyph(m.hidden?'hide':'eye')}</button>
    </div>`;
  }).reverse().join('')||'<p>添加棋盘格，或用直线尺、柳叶笔在画布上绘制。</p>';
  if(stack.lastRows!==rows){
    const focused=document.activeElement;
    const tag=focused?.dataset.pick!=null?'data-pick':'data-eye';
    const index=stack.contains(focused)?focused.getAttribute(tag):null;
    stack.lastRows=rows;stack.innerHTML=rows;
    if(index!==null)stack.querySelector('['+tag+'="'+index+'"]')?.focus({preventScroll:true});
    if(selection.length===1){
      const row=stack.querySelector('[data-index="'+selection[0]+'"]');
      if(row){
        const box=row.getBoundingClientRect(),port=stack.getBoundingClientRect();
        if(box.top<port.top||box.bottom>port.bottom||box.left<port.left||box.right>port.right)
          row.scrollIntoView({block:'nearest',inline:'nearest'});
      }
    }
  }
  panel.querySelector('output').value=u.marks.length;
  panel.querySelector('.mu-floor span').style.background=u.colors[0];
  for(const b of panel.querySelectorAll('footer button')){
    const k=b.dataset.mu;
    b.disabled=!selection.length||k==='up'&&Math.max(...selection)===u.marks.length-1||k==='down'&&Math.min(...selection)===0;
  }
}

export function shiftLayers(marks,selection,step){
  const ordered=selection.slice().sort((a,b)=>step*(b-a));
  for(const i of ordered)[marks[i],marks[i+step]]=[marks[i+step],marks[i]];
  return selection.map(i=>i+step);
}
