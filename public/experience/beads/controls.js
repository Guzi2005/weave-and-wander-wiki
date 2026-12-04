import {toolIcon} from '../skirt-controls.js';
import {SHAPES,MATERIALS,PRESETS,MAX_LENGTH} from './model.js';
import {beadStamp} from './facets.js';
import {isSpecialSlot} from './tray.js';

const colors=['#6eaaa1','#42776d','#e5e1cd','#d8ab60','#c65d46','#9f7054','#4d6480','#ad859a'];
const escape=text=>text.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const pages={tray:['珠盘','SwatchBook'],detail:['珠样','Palette'],design:['整串图纸','FileText']};
export function stamp(bead,id,scale=1){
  return `<svg viewBox="-16 -14 32 28" aria-hidden="true"><g transform="scale(${scale})">${beadStamp(bead,.48,id)}</g></svg>`;
}
function choices(field,labels){
  return Object.entries(labels).map(([key,label])=>{
    const icon=field==='shape'?stamp({shape:key,material:'ceramic',color:'#76a18e'},'bead-choice-'+key):'';
    return `<button data-choice="${field}" value="${key}" title="${label}" aria-label="${label}" aria-pressed="false">${icon}<span>${label}</span></button>`;
  }).join('');
}
function historyButton(redo){
  const key=redo?'redo':'undo', label=redo?'重做':'撤销', shortcut=redo?'Ctrl/⌘ + Shift + Z':'Ctrl/⌘ + Z';
  return `<button data-bead-action="${key}" aria-label="${label}" title="${label}（${shortcut}）"><svg viewBox="0 0 24 24" aria-hidden="true" class="xp-tool-icon"><g ${redo?'transform="translate(24 0) scale(-1 1)"':''}><path d="m9 5-5 5 5 5M5 10h8a6 6 0 0 1 6 6v2"/></g></svg></button>`;
}
export function trayGroups(tray){
  const group=(label,rows)=>!rows.length?'':`<section class="bead-bin"><h3>${label}</h3><div class="bead-samples">${rows.map(item=>
    `<button data-slot="${item.key}" aria-label="${escape(item.name)}" title="${escape(item.name)}">${stamp(item.bead,'tray-'+item.key)}<span>${escape(item.name)}</span></button>`).join('')}</div></section>`;
  return group('特殊',tray.filter(s=>isSpecialSlot(s.key)))+group('常规',tray.filter(s=>s.key.startsWith('regular-')&&!isSpecialSlot(s.key)))+group('我的样珠',tray.filter(s=>s.key.startsWith('custom-')));
}

export function studioMarkup(){
  return `<div class="bead-studio">
    <section class="bead-board" aria-label="排珠台">
      <header class="bead-titlebar"><div class="bead-title">
        <input data-bead-name maxlength="100" type="text" aria-label="作品名称" title="编辑作品名称">
        <div class="bead-reading"><span data-reading></span><span data-count></span></div>
      </div><div class="bead-history">${historyButton(false)}${historyButton(true)}<button data-bead-action="reset-view" title="复位视角" aria-label="复位视角">${toolIcon('Orbit')}</button><button data-bead-action="save" title="保存到素材柜" aria-label="保存到素材柜">${toolIcon('Save')}</button></div></header>
      <div class="bead-board-center"><svg data-ring viewBox="-196 -180 392 360" tabindex="0" role="group" aria-label="手串预览，拖动空白旋转，拖动珠子换位。左右键选珠，Shift 加左右键换位。"></svg></div>
      <div class="bead-board-foot"><button data-bead-action="free" aria-label="添加自由珠"></button><button data-bead-action="try-on" class="bead-try-button" aria-label="相机试戴" title="相机试戴"><svg class="xp-tool-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/></svg></button></div>
    </section>
    <nav class="bead-rail" aria-label="串珠工具">${Object.entries(pages).map(([key,[label,icon]])=>
      `<button data-page="${key}" aria-controls="bead-inspector" aria-label="${label}" title="${label}">${toolIcon(icon)}</button>`).join('')}</nav>
    <aside class="bead-panel" id="bead-inspector"><header class="bead-panel-head"><h2 data-panel-title></h2><div class="bead-current"><div><h3 data-detail-title></h3></div><div class="bead-specimen" data-specimen></div></div><button aria-label="收起工具" data-bead-action="collapse">${toolIcon('ChevronRight')}</button></header>
    <div class="bead-panel-scroll">
      <div data-panel="tray">
        <div data-tray-groups></div><button class="bead-text-action" data-bead-action="collect">＋ 收入当前样珠</button></div>
      <div data-panel="detail" hidden>
        <label class="bead-slot-name" hidden>样珠名称<input data-slot-name maxlength="40"></label>
        <fieldset class="bead-choices"><legend>珠型 <span data-shape-name></span></legend><div class="bead-shapes">${choices('shape',Object.fromEntries(Object.entries(SHAPES).filter(([key])=>key!=='facet')))}</div></fieldset>
        <label class="bead-finish"><span>光滑</span><input type="checkbox" role="switch" data-faceted aria-label="切面"><span>切面</span></label>
        <fieldset class="bead-choices"><legend>材质</legend><div class="bead-materials">${choices('material',MATERIALS)}</div><div class="bead-classics" data-classics></div></fieldset>
        <div class="bead-size-row"><label for="bead-size-mm">珠径</label><div class="bead-stepper"><button data-step="-0.1" aria-label="减小珠径">−</button><input id="bead-size-mm" data-bead-field="size" type="number" min="2" max="24" step="0.1" aria-label="珠径（毫米）"><span>mm</span><button data-step="0.1" aria-label="增大珠径">＋</button></div><input type="range" data-size-range aria-label="珠径" min="2" max="24" step="0.1"></div>
        <div class="bead-color-row"><label class="bead-tint">颜色<input data-bead-field="color" type="text" maxlength="7" spellcheck="false" aria-label="自定义十六进制颜色"></label>
        <label class="bead-color-plus" title="打开调色板"><span aria-hidden="true">+</span><input type="color" data-color-picker aria-label="打开调色板"></label><div class="bead-colors">${colors.map(c=>`<button data-bead-color="${c}" aria-label="设为 ${c}"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="${c}"/></svg></button>`).join('')}</div></div>
        <div class="bead-edit-actions"><button data-bead-action="collect">收入珠盘</button><button data-bead-action="remove">移除</button></div>
      </div>
      <div data-panel="design" hidden><fieldset class="bead-choices"><legend>款式</legend><div class="bead-presets">${PRESETS.map((p,i)=>`<button data-bead-preset="${i}">${p.name}</button>`).join('')}<button data-bead-preset="empty">空白串线</button></div></fieldset>
        <label class="bead-length">线长<input data-bead-length type="number" min="3" max="${MAX_LENGTH}" step="0.1" aria-label="线长（厘米）"> cm</label>
        <small data-length-note></small></div>
    </div></aside></div>`;
}
