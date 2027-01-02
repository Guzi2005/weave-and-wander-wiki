import {cordMaterials} from './cord.js';
import {boards} from './board.js';
import {hasDie} from './czech.js';
import {isCut} from './cuts.js';
import {toolIcon} from '../skirt-controls.js';
import {galleryMarkup} from './gallery.js';
import {MATERIALS,MAX_LENGTH,MAX_SIZE,MIN_SIZE,GEM_KEYS} from './model.js';
import {isRocaille} from './rocailles.js';
import {beadWidth} from './mesh.js';
import {beadStamp} from './facets.js';
import {isSpecialSlot} from './tray.js';
import {weaveTitle} from '../../library/word-gloss.js';

const GEM_LABELS={clarity:'透亮',marrow:'珠髓',sparkle:'闪点',frost:'毛玻璃程度',gloss:'光泽',transmit:'透光强度',speckle:'斑点'};

const colors=['#6eaaa1','#42776d','#e5e1cd','#d8ab60','#c65d46','#9f7054','#4d6480','#ad859a'];
const escape=text=>text.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const pages={tray:['珠盘','SwatchBook'],detail:['珠样','Palette'],design:['款式与穿绳','FileText'],environment:['环境与渲染','Sun']};
export const environments={studio:'柔光',strong:'强光',flat:'扁平化图纸'};
const paths={
  account:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
  weave:'<path d="M4 8h16M4 16h16M8 4v16M16 4v16"/><circle cx="8" cy="8" r="3"/><circle cx="16" cy="16" r="3"/>',
  Sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  necklace:'<path d="M4 4c0 9 3 14 8 14s8-5 8-14"/><path d="m12 16 2.4 3-2.4 3-2.4-3z"/>',
  bracelet:'<ellipse cx="12" cy="12" rx="9" ry="6"/><circle cx="12" cy="18" r="2"/>',
  pin:'<path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16h14v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
  bucket:'<path d="m4 11 8-8 8 8-8 8-8-8Zm0 0h16M7 2l6 6"/><path d="M20 15s-2 2.5-2 4a2 2 0 0 0 4 0c0-1.5-2-4-2-4Z"/>'
};
export const beadIcon=key=>paths[key]?`<svg viewBox="0 0 24 24" class="xp-tool-icon" aria-hidden="true">${paths[key]}</svg>`:toolIcon(key);
export function stamp(bead,id,scale=1,environment='studio'){
  const face=isCut(bead.shape)||hasDie(bead.shape);
  const grain=isRocaille(bead.shape);
  if(bead.form)scale=Math.min(scale,1.48/beadWidth(bead),1.38/bead.form.depth);
  return `<svg viewBox="-16 -14 32 28" aria-hidden="true"><g transform="scale(${scale})">${beadStamp(bead,grain?1.5:face?0:.48,id,grain?1.27:face?.1:undefined,environment)}</g></svg>`;
}
function choices(field,labels){
  return Object.entries(labels).map(([key,label])=>{
    return `<button data-choice="${field}" value="${key}" title="${label}" aria-label="${label}" aria-pressed="false"><span>${label}</span></button>`;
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
    <div data-discard aria-hidden="true"></div>
    <div class="bead-context" role="menu" hidden><button role="menuitem" data-context-reset>${toolIcon('Orbit')}重设视角</button></div>
    <section class="bead-board" aria-label="排珠台">
      <header class="bead-titlebar"><div class="bead-title">
        <div class="bead-reading"><span data-reading></span><span data-count></span></div>
      </div><div class="bead-history"><a class="bw-entry" href="#/experience/beads?preset=weave" title="${escape(weaveTitle)}" aria-label="珠织">${beadIcon('weave')}</a>${historyButton(false)}${historyButton(true)}<button data-bead-action="reset-view" title="复位视角" aria-label="复位视角">${toolIcon('Orbit')}</button><button data-bead-action="save" title="保存到抽屉" aria-label="保存到抽屉">${toolIcon('Save')}</button></div></header>
      <div class="bead-mat"><div class="bead-layout-tools">
        <button data-bead-action="modes" aria-label="首饰模式" title="首饰模式" aria-expanded="false">${beadIcon('bracelet')}</button>
        <div data-mode-options hidden><button data-mode="bracelet">手串</button><button data-mode="necklace">项链</button></div>
        <div data-layer-choice role="group" aria-label="当前编辑的串"></div>
        <button data-bead-action="add-layer" aria-label="叠加当前串的副本" title="叠加当前串的副本">${toolIcon('Plus')}</button>
        <button data-bead-action="remove-layer" aria-label="移除当前串" title="移除当前串">${toolIcon('Trash2')}</button>
        <button data-bead-action="pin-apex" aria-label="固定项链顶点" title="固定项链首尾顶点（不随拖动偏移）" aria-pressed="false" hidden>${beadIcon('pin')}</button>
        <button data-bead-action="unfocus" aria-label="退出聚焦" title="退出聚焦" hidden>${toolIcon('ScanLine')}</button>
        <span class="bead-zoom-group" role="group" aria-label="画布缩放"><button data-bead-action="zoom-out" aria-label="缩小视角" title="缩小">−</button><span class="bead-zoom-readout" data-zoom-readout>100%</span><button data-bead-action="zoom-in" aria-label="放大视角" title="放大">＋</button></span>
      </div>
      <div class="bead-board-center"><div class="bead-viewport" aria-hidden="true"></div><svg data-board-base aria-hidden="true"><foreignObject><canvas xmlns="http://www.w3.org/1999/xhtml"></canvas></foreignObject><g data-board-samples=""></g></svg><div data-other-layers aria-hidden="true"></div><svg data-ring viewBox="-196 -180 392 360" tabindex="0" role="group" aria-label="首饰预览，双击聚焦珠子，左键拖动空白旋转，中键缩放，右键平移，拖动珠子换位，拖到左侧丢弃。左右键选珠，Shift 加左右键换位。"></svg></div>
      <div class="bead-board-foot"><button data-bead-action="free" aria-label="添加自由珠"></button><button data-bead-action="bust" type="button" aria-haspopup="dialog" hidden>白色胸台</button><button data-bead-action="try-on" class="bead-try-button" aria-label="相机试戴" title="相机试戴"><svg class="xp-tool-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/></svg></button></div>
      </div>
    </section>
    <nav class="bead-rail" aria-label="串珠工具">${Object.entries(pages).map(([key,[label,icon]])=>
      `<button data-page="${key}" aria-controls="bead-inspector" aria-label="${label}" title="${label}">${beadIcon(icon)}<span>${({tray:'珠盘',detail:'样珠',design:'款式',environment:'环境'})[key]}</span></button>`).join('')}</nav>
    <aside class="bead-panel" id="bead-inspector"><header class="bead-panel-head"><h2 data-panel-name></h2><button class="bead-lab-link" data-bead-action="lab" title="在新标签页编辑当前珠子">材质实验室 ↗</button><button aria-label="收起工具" data-bead-action="collapse">${toolIcon('ChevronRight')}</button></header>
    <div class="bead-panel-scroll">
      <div data-panel="tray">
        <section class="bead-bin" data-current-bin hidden><h3>本串</h3><div class="bead-samples" data-current-list></div></section>
        <div data-tray-groups></div><button class="bead-text-action" data-bead-action="collect">＋ 收入当前样珠</button></div>
      <div data-panel="detail" hidden>
        <label class="bead-slot-name" hidden>样珠名称<input data-slot-name maxlength="40"></label>
        <div class="bead-primary">
        <div class="bead-size-row"><label for="bead-size-mm">珠径</label><div class="bead-stepper"><button data-step="-0.1" aria-label="减小珠径">−</button><input id="bead-size-mm" data-bead-field="size" type="number" min="${MIN_SIZE}" max="${MAX_SIZE}" step="0.1" aria-label="珠径（毫米）"><span>mm</span><button data-step="0.1" aria-label="增大珠径">＋</button></div><input type="range" data-size-range aria-label="珠径" min="${MIN_SIZE}" max="${MAX_SIZE}" step="0.1"></div>
        <div class="bead-color-row"><label class="bead-tint">颜色<input data-bead-field="color" type="text" maxlength="7" spellcheck="false" aria-label="自定义十六进制颜色"></label>
        <label class="bead-color-plus" title="打开调色板"><span aria-hidden="true">+</span><input type="color" data-color-picker aria-label="打开调色板"></label><div class="bead-colors">${colors.map(c=>`<button data-bead-color="${c}" aria-label="设为 ${c}"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="${c}"/></svg></button>`).join('')}</div><button class="bead-dye" data-bead-action="dye" aria-label="给珠子染色" title="给珠子染色" aria-pressed="false">${beadIcon('bucket')}</button></div>
        </div>
        <div data-knot-tools hidden>
          <div class="bead-pearl-tools"><button data-tail="in">双尾向内</button><button data-tail="out">双尾向外</button><button data-tail="erase">去字</button><button data-tail="none">去尾</button></div>
          ${[['length','尾绳长',6,22,1,'mm'],['spread','分叉角',20,65,1,'°'],['diameter','尾珠径',3,8,.1,'mm']].map(([key,label,min,max,step,unit])=>
            `<label class="bead-gem-row"><span>${label}</span><input type="range" data-tail-field="${key}" min="${min}" max="${max}" step="${step}" aria-label="${label}"><output data-unit="${unit}"></output></label>`).join('')}
        </div>
        <fieldset class="bead-choices"><legend>材质</legend><div class="bead-materials">${choices('material',MATERIALS)}</div><div class="bead-classics" data-classics></div>
          <div data-personal hidden><small>我的预设</small><div class="bead-classics" data-personal-list></div></div></fieldset>
        <fieldset class="bead-choices"><legend>珠型 <span data-shape-name></span></legend><div class="bead-shapes" id="bead-shape-grid"></div><button class="bead-expand" data-bead-action="more-shapes" aria-controls="bead-shape-grid" aria-expanded="false">全部珠型</button></fieldset>
        <button class="bead-text-action" data-tail="add" hidden>＋ 佛塔与双尾</button>
        <div class="bead-pearl-tools" data-form-mode hidden role="group" aria-label="珠型变化"><button data-bead-action="standard">标准型</button><button data-bead-action="random">随机珠型</button></div>
        <label class="bead-gem-row" data-variation hidden><span>异形度</span><input type="range" data-gem-field="variation" min="0" max="100" step="1" aria-label="异形度"><output data-gem-val="variation"></output></label>
        <div class="bead-pearl-tools" data-pearl-tools hidden><button data-bead-action="shuffle">换一颗</button><button data-bead-action="lock">锁定珠形</button></div><label class="bead-gem-row bead-finish"><span>圆润度</span><input type="range" data-gem-field="roundness" min="0" max="100" step="1" aria-label="圆润度"><output data-gem-val="roundness"></output></label>
        <div data-seed-panel hidden></div>
        <details class="bead-frost"><summary>磨砂与珠中珠</summary><div data-frost-panel></div></details>
        <div data-craft></div>
        <fieldset class="bead-choices bead-gem-finish" data-gem-panel hidden><legend>玻璃与宝石质感</legend>
          ${GEM_KEYS.map(key=>`<label class="bead-gem-row" data-gem-row="${key}"><span>${GEM_LABELS[key]}</span><input type="range" data-gem-field="${key}" min="0" max="${key==='transmit'?150:100}" step="1" aria-label="${GEM_LABELS[key]}"><output data-gem-val="${key}"></output></label>`).join('')}
        </fieldset>
        <div class="bead-edit-actions"><button data-bead-action="collect">收入珠盘</button><button data-bead-action="remove">移除</button></div>
      </div>
      <div data-panel="design" hidden>
        <fieldset class="bead-choices bead-cord" aria-label="穿绳">
          <div class="bead-cord-materials">${Object.entries(cordMaterials).map(([material,{name}])=>
            `<button data-cord-material="${material}" aria-label="${name}" aria-pressed="false"><canvas width="168" height="128" aria-hidden="true"></canvas><span>${name}</span></button>`).join('')}</div>
          <label class="bead-gem-row">线径<input data-cord-field="diameter" type="range" min="0.1" max="3" step="0.1" aria-label="线径（毫米）"><output data-cord-val="diameter"></output></label>
          <label class="bead-gem-row">透明度<input data-cord-field="transparency" type="range" min="0" max="100" step="1" aria-label="穿绳透明度"><output data-cord-val="transparency"></output></label>
        <label class="bead-length">线长<input data-bead-length type="number" min="3" max="${MAX_LENGTH}" step="0.1" aria-label="线长（厘米）"> cm</label>
        <label class="bead-pin-row" data-pin-row hidden><input type="checkbox" role="switch" data-pin-apex aria-label="固定项链顶点"> 固定项链顶点（首尾居中对称）</label>
        </fieldset>
        <fieldset class="bead-choices"><legend>款式</legend>${galleryMarkup()}</fieldset>
        </div>
      <div data-panel="environment" hidden><fieldset class="bead-choices"><legend>光照</legend><div class="bead-lights">${Object.entries(environments).map(([key,label])=>`<button data-light="${key}">${label}</button>`).join('')}</div></fieldset>
        <fieldset class="bead-choices"><legend>3D 排珠底座</legend><div class="bead-bases">${Object.entries(boards).map(([key,label])=>`<button data-board="${key}" aria-pressed="false"><i aria-hidden="true"></i>${label}</button>`).join('')}</div></fieldset>
        <label class="bead-mat-color">桌垫颜色<input type="color" data-mat-color></label></div>
    </div></aside></div>`;
}
