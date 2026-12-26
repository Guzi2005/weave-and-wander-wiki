import {skirtPresets,skirtSources} from './skirt-presets.js';
import {effectiveDrape} from './skirt-model.js';
const bookmarkIcons={layer:'Layers',shape:'Ruler',fabric:'SwatchBook',pattern:'Palette',project:'FileText',environment:'Sun'};
export const toolIcon=name=>`<svg class="xp-tool-icon" aria-hidden="true" viewBox="0 0 24 24"><use href="/experience/icons/skirt-tools.svg#${name}"/></svg>`;
const roleOf=(index,count)=>index===0?'裙腰':index===count-1?'裙摆':'裙身';
const labelFor=(key,label)=>key==='pleats'?label+'（0 或 8–160）':label;
function numberControl(label,key,value,min,max,step=1){
  const attributes=`min="${min}" max="${max}" step="${step}" value="${value}"`;
  return `<div class="xp-control-row"><span>${label}</span><div class="skirt-range"><input type="range" data-range="${key}" ${attributes} aria-label="${labelFor(key,label)}"><input type="number" data-param="${key}" ${attributes} aria-label="${label} 数值"></div></div>`;
}
const optionIcons={relaxed:'Waves',a_line:'Triangle',bell:'Bell',trumpet:'Hourglass',legacy:'ScanLine',
  circle:'Circle',ellipse:'Circle',cotton:'Flower2',linen:'Sprout',silk:'Wind',wool:'Cloud',
  vertical:'Columns3',horizontal:'Rows3',both:'Grid2X2'};
function choice(label,key,options,value,layer=null){
  const field=layer===null?'data-skirt-option':'data-layer-field';
  const name=`skirt-${key}-${layer??'design'}`;
  return `<div class="xp-choice-grid" role="radiogroup" aria-label="${label}"><span>${label}</span><div>${options.map(([v,text])=>
    `<label title="${text}"><input type="radio" name="${name}" ${field}="${key}" value="${v}" ${v===value?'checked':''}>${toolIcon(optionIcons[v])}<span>${text}</span></label>`).join('')}</div></div>`;
}
function stripeRows(palette,key){
  return `<div class="xp-stripe-rows" data-stripes="${key}"><div class="xp-stripe-heading" aria-hidden="true"><span>颜色</span><span>占比</span></div>${palette.stripes.map((row,i)=>`<div class="xp-stripe-row" data-stripe="${i}"><input type="color" data-stripe-field="color" aria-label="第 ${i+1} 条颜色" value="${row.color}"><input type="number" data-stripe-field="weight" aria-label="第 ${i+1} 条占比权重" value="${row.weight}" min=".000001" max="10000" step="any"><button type="button" data-delete-stripe aria-label="删除第 ${i+1} 条"${palette.stripes.length===1?' disabled':''}>−</button></div>`).join('')}<button type="button" data-add-stripe${palette.stripes.length>=64?' disabled':''}>${toolIcon('Plus')}新增条带</button></div>`;
}
// A front elevation in layer-weight coordinates; the seams share the same
// normalized heights as the 3D mesh. The right-hand grips stay outside the cloth.
export function layerDrawing(layers,selected){
  const total=layers.reduce((sum,l)=>sum+l.height,0);
  const edge=y=>32+40*y/120;
  let y=0;
  const seams=[];
  const pieces=layers.map((layer,i)=>{
    const top=y;
    y+=120*layer.height/total;
    if(i<layers.length-1)seams.push(`<g data-seam="${i}"><path d="M${82+edge(y)} ${y} H184"/><circle cx="184" cy="${y}" r="3"/><rect x="${82-edge(y)}" y="${y-4}" width="${112+edge(y)}" height="8" fill="transparent" stroke="none"><title>拖动调整相邻裙片层高</title></rect></g>`);
    const folds=Array.from({length:Math.floor(layer.pleats/2)},(_,k)=>{
      const u=2*(k+.5)/Math.floor(layer.pleats/2)-1;
      return `M${82+u*edge(top)} ${top}L${82+u*edge(y)} ${y}`;
    }).join('');
    return `<g data-piece="${i}"><path  fill="${layer.palette.stripes[0].color}" stroke="${i===selected?'var(--sage)':'var(--paper)'}" stroke-width="${i===selected?2.5:1}" d="M${82-edge(top)} ${top} H${82+edge(top)} L${82+edge(y)} ${y} H${82-edge(y)} Z"><title>第 ${i+1} 层</title></path><path d="${folds}" fill="none" stroke="white" opacity=".23" stroke-width=".6" pointer-events="none"/></g>`;
  });
  return pieces.join('')+seams.join('');
}
export const drawerPages={layer:'裙片',shape:'廓形',fabric:'面料',pattern:'纹样',project:'图纸',person:'捏人',environment:'环境'};
const backgrounds=[['white','白色'],['classic','墨绿'],['black','黑色']];
export function skirtDrawer({skirt,open,selected,paletteOptions,page='layer',background='white'}){
  const drape=effectiveDrape(skirt),source=skirtSources[skirt.sourcePreset];
  const rows=skirt.layers.map((l,i)=>`<fieldset data-layer="${i}"${i===selected?'':' hidden'}><legend>编辑第 ${i+1} 层 · ${roleOf(i,skirt.layers.length)}</legend>
    <section class="xp-control-group" data-drawer-page="layer" data-tone="pleat">
    ${numberControl('层高权重','height',l.height,1,100,.1)}${numberControl('褶数','pleats',l.pleats,0,160)}${numberControl('褶深 / cm','depth',l.depth,.2,4,.01)}${numberControl('褶尾放松 / %','release',l.release??0,0,100)}</section>
    <section class="xp-control-group" data-drawer-page="pattern" data-tone="pattern">
    ${paletteOptions('print',i)}
    ${l.pattern?`<button type="button" data-sync-print aria-pressed="${!!l.syncPleats}">按褶数排布</button>
      ${numberControl(l.syncPleats?'每组褶数':'水平重复','repeat',l.repeat,1,32)}`:`
    ${choice('条带方向','direction',[['vertical','竖向'],['horizontal','横向'],['both','混合']],l.direction,i)}
    ${numberControl('条带重复','repeat',l.repeat,1,32)}
    <div class="xp-layer-color"><label>单色<input type="color" title="使用单色替换主体色卡" data-solid-color value="${l.palette.stripes[0].color}"></label>${paletteOptions('palette',i)}
      <a href="#/assets?type=colors&amp;paint=mouline-special" target="_blank" rel="noopener" title="DMC 刺绣线色卡" aria-label="DMC 刺绣线色卡">${toolIcon('SwatchBook')}</a>
    </div>
    ${stripeRows(l.palette,'palette')}
    <div data-trim-controls${l.direction==='both'?'':' hidden'}><span>饰边</span>${paletteOptions('trim',i)}${stripeRows(l.trim,'trim')}</div>`}
    <canvas class="xp-layer-strip" data-strip="${i}" width="420" height="60" aria-label="第 ${i+1} 层条带预览"></canvas></section>
    <div class="xp-layer-actions" data-drawer-page="layer"><button data-move="${i}" data-delta="-1" ${i===0?'disabled':''} aria-label="上移" title="上移">${toolIcon('ArrowUp')}</button><button data-move="${i}" data-delta="1" ${i===skirt.layers.length-1?'disabled':''} aria-label="下移" title="下移">${toolIcon('ArrowDown')}</button><button data-remove-layer="${i}" ${skirt.layers.length===1?'disabled':''} aria-label="移除" title="移除">${toolIcon('Trash2')}</button></div></fieldset>`).join('');
  return `<nav class="xp-drawer-bookmarks" aria-label="裙装参数分组">${Object.entries(drawerPages).map(([key,label])=>`<button type="button" data-bookmark="${key}" aria-label="${label}" title="${label}" aria-controls="skirt-inspector" aria-expanded="${open&&page===key}">${key==='person'?'<span class="xp-person-icon" aria-hidden="true"></span>':toolIcon(bookmarkIcons[key])}</button>`).join('')}</nav>
    <aside id="skirt-inspector" class="xp-inspector" aria-labelledby="xp-inspector-title" ${open?'':'inert'}><div class="xp-inspector-head"><h2 id="xp-inspector-title">${drawerPages[page]}</h2><button data-action="toggle-tools" aria-label="收起工具" title="收起工具">${toolIcon('ChevronRight')}</button></div>
    <div class="xp-inspector-scroll">${source?`<a class="xp-skirt-source" href="#/asset/${source.id}" title="图版未标尺寸，裙围、裙长和褶数为试穿估算">${skirtPresets[skirt.sourcePreset]} · 原图第 ${source.page} 页 ↗</a><a class="xp-skirt-source" href="#/asset/node-pleated-skirt">彝族百褶裙 · 节点样式 ↗</a>`:''}<div data-drawer-page="project">
    <details class="xp-create-project" open><summary>${toolIcon('Plus')}套用预设配方</summary><div class="xp-presets" aria-label="新图纸的起始款式">${Object.entries(skirtPresets).map(([id,label])=>`<button data-preset="${id}">${label}</button>`).join('')}</div></details></div>
    <section data-drawer-page="person" class="xp-person"></section>
    <section data-drawer-page="environment" class="xp-control-group">
    <div class="xp-choice-grid" role="radiogroup" aria-label="预览环境"><span>背景</span><div>${backgrounds.map(([value,label])=>`<label title="${label}"><input type="radio" name="skirt-background" value="${value}"${value===background?' checked':''}><span class="xp-background-swatch" data-background="${value}" aria-hidden="true"></span><span>${label}</span></label>`).join('')}</div></div></section>
    <section data-drawer-page="shape" class="xp-control-group" data-tone="shape">${numberControl('裙长 / cm','length',skirt.length,40,120,.1)}${numberControl('腰线升降 / cm','rise',skirt.rise??0,-12,15,.5)}${numberControl('腰围 / cm','waist',skirt.waist,50,110,.1)}${numberControl('裙摆围 / cm','hem',skirt.hem,100,360,.1)}
    ${choice('裙型','silhouette',[['relaxed','自然垂落'],['a_line','A 字'],['bell','钟形'],['trumpet','鱼尾']],skirt.silhouette||'relaxed')}
    <div class="xp-profile-plan"><svg data-profile-plan viewBox="0 0 200 152" aria-label="裙型正视图，左右拖动节点调整宽度" role="group">
      <path d="M100 6v140" stroke="var(--line-dark)" stroke-dasharray="2 3"/><path data-profile-outline fill="var(--paper-deep)" stroke="var(--sage)"/>
      ${['上段','中段','下段'].map((name,i)=>`<g data-profile-node="${i}" tabindex="0" role="slider" aria-label="${name}宽度调整" aria-valuemin="-20" aria-valuemax="20"><title>${name}宽度</title><rect x="-10" y="-10" width="20" height="20" fill="transparent"/><rect x="-2.5" y="-5.5" width="5" height="11" rx=".7" fill="var(--sage)" stroke="var(--paper)"/></g>`).join('')}
    </svg><button type="button" data-profile-reset title="恢复预设裙型" aria-label="恢复预设裙型">${toolIcon('RotateCcw')}</button></div>
    ${choice('下摆轮廓','hemShape',[['legacy','原图纸轮廓'],['circle','圆形'],['ellipse','椭圆']],skirt.hemShape||'legacy')}
    <div data-hem-editor></div><div data-ellipse-only ${skirt.hemShape==='ellipse'?'':'hidden'}>${numberControl('短长轴比','hemRatio',skirt.hemRatio??.75,.35,1,.01)}${numberControl('长轴朝向 / °','hemAngle',skirt.hemAngle??0,0,180)}</div></section>
    <section data-drawer-page="fabric" class="xp-control-group" data-tone="fabric">
    ${choice('面料','fabric',[['cotton','棉'],['linen','麻'],['silk','丝绸'],['wool','羊毛']],skirt.fabric||'cotton')}${numberControl('布厚 / mm','thickness_mm',skirt.thickness_mm??.7,.2,3,.01)}${numberControl('褶线锐度','sharpness',skirt.sharpness??.82,0,1,.01)}
    ${numberControl('布料重量','drape.weight',drape.weight,0,1,.01)}${numberControl('弯曲刚度','drape.bending',drape.bending,0,1,.01)}${numberControl('褶面张开','drape.opening',drape.opening,0,1,.01)}<button type="button" data-auto-drape ${skirt.drape?.mode==='manual'?'':'disabled'}>随面料计算</button></section>
    <div data-layer-scope><div class="xp-section-heading"><h2>裙片</h2><button data-action="add-layer"${skirt.layers.length>=8?' disabled':''} aria-label="在当前裙片后新增一层" title="在当前裙片后新增一层">${toolIcon('Plus')}</button></div><div class="xp-layer-tabs" aria-label="选择裙片">${skirt.layers.map((l,i)=>`<button data-select-layer="${i}" aria-label="编辑第 ${i+1} 层" aria-pressed="${i===selected}"><svg viewBox="0 0 24 16" preserveAspectRatio="none" aria-hidden="true"><rect width="24" height="16" fill="${l.palette.stripes[0].color}"/></svg>${i+1}</button>`).join('')}</div><div class="xp-layer-plan" data-drawer-page="layer"><svg class="xp-layer-drawing" viewBox="0 -6 200 132" role="group" aria-label="裙片正视图，拖动接缝调整层高">${layerDrawing(skirt.layers,selected)}</svg><small>拖接缝调层高 · 横拖裙片调褶数</small></div><div class="xp-layers">${rows}</div></div></div>
    <div class="xp-save-tools"><button class="xp-primary" data-action="save-skirt">${toolIcon('Save')}<span data-save-label></span></button><details class="xp-export-menu"><summary title="导出图纸" aria-label="导出">${toolIcon('Download')}</summary><div><button data-action="export-skirt">图纸 JSON</button><button data-action="export-svg">展开图 SVG</button></div></details></div></aside>`;
}
export function refreshStripes(fieldset,layer,key){
  fieldset.querySelector(`[data-stripes="${key}"]`).outerHTML=stripeRows(layer[key],key);
}
