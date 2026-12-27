import {stampInfo} from './catalog.js';
import {icon} from '../app-icons.js';
import {lineIcon} from '../../library/line-icons.js';
import {layerArt} from './unit.js';

const paths={
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  options:'M3 6h7m4 0h7M3 12h12m4 0h2M3 18h3m4 0h11M10 4h4v4h-4zM15 10h4v4h-4zM6 16h4v4H6z',
  library:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  save:'M4 3h12l5 5v13H3V3ZM8 3v6h8V3M8 21v-8h8v8',
  vertical:'M12 2v4m0 3v6m0 3v4M8 6 2 18h6ZM16 6l6 12h-6Z',
  horizontal:'M2 12h4m3 0h6m3 0h4M6 8l12-6v6ZM6 16l12 6v-6Z',
  off:'M12 2v4m0 3v3m0 6v4M3 3l18 18M7 11l-4 7h5v-5m8-2V6l6 12',
  even:'M3 3h18v18H3zM9 3v18m6-18v18M3 9h18M3 15h18',
  variant:'M3 3h18v18H3ZM7 3v18M17 3v18M3 7h18M3 17h18',
  chord:'M3 20Q3 3 20 3Z',
  symmetric:'M3 21Q2 5 21 3Q19 22 3 21ZM3 21 21 3',
  parallel:'M3 18 17 4M8 21 21 8M14 4h3v3',
  array:'M2 14 14 2M5 19 19 5M10 22 22 10',
  across:'M2 12h20M6 8l-4 4 4 4M18 8l4 4-4 4',
  verticalPitch:'M12 2v20M8 6l4-4 4 4M8 18l4 4 4-4',
  normal:'M3 18 21 9M12 13.5 7 3M16 11.5l-2-4-4 2',
  reverse:'M4 9h16l-5-5M20 15H4l5 5',
  unlock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0M12 14v3',
  multi:'M3 3h12v12H3zM18 9h3v12H9v-3M6 9l2 2 4-5',
  group:'M3 3h18v18H3ZM7 7h6v6H7ZM11 13v4h6v-6h-4',
  split:'M2 2h8v8H2ZM14 14h8v8h-8ZM15 9l6-6m-5 0h5v5M9 15l-6 6m5 0H3v-5',
  rotate:'M4 10a8 8 0 1 1 2 8M4 4v6h6M9 13l4-4 4 4-4 4Z',
  swap:'M3 8h17l-4-4M21 16H4l4 4',
  blank:'M5 3h10l4 4v14H5ZM12 10v7M8.5 13.5h7',
  flower:'M12 21V9M12 10Q4 9 5 3l4 2 3-4 3 4 4-2Q20 9 12 10ZM12 19Q5 19 3 13Q10 13 12 19Q14 13 21 13Q19 19 12 19Z',
  checker:'M3 3h18v18H3ZM9 3v18M15 3v18M3 9h18M3 15h18',
  segment:'M4 20 20 4M3 17l4 4M17 3l4 4',
  petal:'M3 21Q2 4 21 3Q20 20 3 21ZM3 21 15 9',
  undo:'M9 5 3 11l6 6M3 11h11q7 0 7 8',redo:'M15 5l6 6-6 6m6-6H10q-7 0-7 8',
  up:'M5 15l7-7 7 7',down:'M5 9l7 7 7-7',
  eye:'M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  hide:'M3 3l18 18M5 8l-3 4q7 10 15 6M9 5q7-2 13 7l-3 4'
};
const glyph=k=>paths[k]?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`:lineIcon(k);
export const toolButton=(k,title)=>action(k,title,glyph(({visible:'eye',remove:'trash'})[k]??k));
export function relabel(button,title,key){
  button.title=title;button.ariaLabel=title;
  if(key&&button.dataset.glyph!==key){button.dataset.glyph=key;button.innerHTML=glyph(key)}
}
const action=(k,title,art=glyph(k))=>`<button type="button" data-mu="${k}" title="${title}" aria-label="${title}">${art}</button>`;
export function toolbar(returning){
  const links=action('sansheng','送到三生万物',icon('sansheng'))+action('ribbon','送到织带编辑器',icon('ribbon'));
  return `<div class="mu-actions">
    ${action('undo','撤销 Ctrl Z')}${action('redo','重做 Ctrl Shift Z')}
    ${returning?action('cancel','取消','取消')+action('apply','应用并返回','应用并返回'):`
    <span class="mu-send">${links}</span>
    <details class="mu-download"><summary title="下载" aria-label="下载">${glyph('download')}</summary>
      <div>${action('export','下载矢量图','矢量图 SVG')}${action('json','下载可编辑配方','配方节点 JSON')}</div>
    </details>${action('save','存入抽屉',glyph('save')+'<span>存入抽屉</span>')}`}
  </div>`;
}
export const dock=action('library','从纹样库贴入',glyph('library')+'<span>纹样库</span>')+[['layers','图层'],['options','参数']].map(([key,label])=>
  `<button type="button" data-panel="${key}" title="${label}" aria-label="${label}" aria-expanded="false">${glyph(key)}<span>${label}</span></button>`).join('');
export const layerPanel=`<section class="mu-layers" aria-label="图层">
  <header><h2>图层</h2><output></output><details class="mu-add"><summary aria-label="添加图层" title="添加图层">${glyph('plus')}</summary>
    <div>${action('segment','添加直线',glyph('segment')+'直线')}${action('petal','添加柳叶',glyph('petal')+'柳叶')}${action('checker','添加棋盘格',glyph('checker')+'棋盘格')}</div></details></header>
  <div class="mu-stack"></div>
  <div class="mu-floor"><span></span><small></small></div>
  <footer>${action('up','上移一层')}${action('down','下移一层')}${action('duplicate','复制图层',glyph('copy'))}${action('delete','删除图层',glyph('trash'))}</footer>
</section>`;

export function syncLayers(panel,u,selection){
  const stack=panel.querySelector('.mu-stack');
  const rows=u.marks.map((m,i)=>{
    const name=m.type==='stamp'?stampInfo(m).name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'):m.type==='checker'?'棋盘格':m.type==='line'?'直线':'柳叶';
    const note=m.type==='checker'?m.nx+' × '+m.ny:m.repeat?'平行 × '+m.repeat.count:m.group?'组合 '+m.group:'';
    const selected=selection.includes(i);
    return `<div class="mu-layer" data-index="${i}" aria-current="${selected}" data-hidden="${!!m.hidden}">
      <button data-pick="${i}" aria-pressed="${selected}" title="${name} ${i+1}">
      <svg viewBox="0 0 ${u.w} ${u.h}" aria-hidden="true"><g clip-path="url(#mu-clip)">${layerArt(u,m)}</g></svg>
      <span>${name}${m.type==='stamp'?'':' '+(i+1)}<small>${note}</small></span></button>
      <button data-eye="${i}" title="${m.hidden?'显示':'隐藏'}图层" aria-label="${m.hidden?'显示':'隐藏'}${name} ${i+1}">${glyph(m.hidden?'hide':'eye')}</button>
    </div>`;
  }).reverse().join('')||`<div class="mu-empty">
    ${[['segment','直线'],['petal','柳叶'],['checker','棋盘格']].map(([key,name])=>
      `<button type="button" data-create="${key}" aria-label="新建${name}图层">${glyph(key)}${name}${glyph('plus')}</button>`).join('')}
  </div>`;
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
  panel.querySelector('.mu-floor span').style.background=u.transparent?'':u.colors[0];
  panel.querySelector('.mu-floor small').textContent=u.transparent?'透明底':'底色';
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
