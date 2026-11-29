import {effectiveDrape} from './skirt-model.js';
const roleOf=(index,count)=>index===0?'裙腰':index===count-1?'裙摆':'裙身';
const labelFor=(key,label)=>key==='pleats'?label+'（0 或 8–160）':label;
function numberControl(label,key,value,min,max,step=1){
  const attributes=`min="${min}" max="${max}" step="${step}" value="${value}"`;
  return `<div class="xp-control-row"><span>${label}</span><div class="skirt-range"><input type="range" data-range="${key}" ${attributes} aria-label="${labelFor(key,label)}"><input type="number" data-param="${key}" ${attributes} aria-label="${label} 数值"></div></div>`;
}
function choice(label,key,options,value){
  return `<label class="xp-choice">${label}<select data-skirt-option="${key}">${options.map(([v,text])=>`<option value="${v}" ${v===value?'selected':''}>${text}</option>`).join('')}</select></label>`;
}
function stripeRows(palette,key){
  return `<div class="xp-stripe-rows" data-stripes="${key}">${palette.stripes.map((row,i)=>`<div class="xp-stripe-row" data-stripe="${i}"><input type="color" data-stripe-field="color" aria-label="第 ${i+1} 条颜色" value="${row.color}"><label>占比权重<input type="number" data-stripe-field="weight" aria-label="第 ${i+1} 条占比权重" value="${row.weight}" min=".000001" max="10000" step="any"></label><button type="button" data-delete-stripe aria-label="删除第 ${i+1} 条"${palette.stripes.length===1?' disabled':''}>−</button></div>`).join('')}<button type="button" data-add-stripe${palette.stripes.length>=64?' disabled':''}>添加条带</button></div>`;
}
export const drawerPages={layer:'裙片',shape:'廓形',fabric:'面料',pattern:'纹样',project:'图纸'};
export function skirtDrawer({skirt,name,open,selected,paletteOptions,page='layer'}){
  const drape=effectiveDrape(skirt);
  const rows=skirt.layers.map((l,i)=>`<fieldset data-layer="${i}"${i===selected?'':' hidden'}><legend>第 ${i+1} 层 · ${roleOf(i,skirt.layers.length)}</legend>
    <section class="xp-control-group" data-drawer-page="layer" data-tone="pleat"><h3 class="xp-group-title">褶量与层高</h3>
    ${numberControl('层高权重','height',l.height,1,100,.1)}${numberControl('褶数','pleats',l.pleats,0,160)}${numberControl('褶深 / cm','depth',l.depth,.2,4,.01)}</section>
    <section class="xp-control-group" data-drawer-page="pattern" data-tone="pattern"><h3 class="xp-group-title">纹样与色带</h3>
    <label>条带方向<select data-layer-field="direction">${[['vertical','竖向条带'],['horizontal','横向条带'],['both','竖向主体 + 横向饰边']].map(([v,label])=>`<option value="${v}" ${v===l.direction?'selected':''}>${label}</option>`).join('')}</select></label>
    ${numberControl('条带重复','repeat',l.repeat,1,32)}
    <div class="xp-layer-color"><label>单色<input type="color" title="使用单色替换主体色卡" data-solid-color value="${l.palette.stripes[0].color}"></label><label>主体色卡<select data-layer-palette="palette">${paletteOptions()}</select></label></div>
    ${stripeRows(l.palette,'palette')}
    <div data-trim-controls${l.direction==='both'?'':' hidden'}><label>饰边色卡<select data-layer-palette="trim">${paletteOptions()}</select></label>${stripeRows(l.trim,'trim')}</div>
    <canvas class="xp-layer-strip" data-strip="${i}" width="420" height="60" aria-label="第 ${i+1} 层条带预览"></canvas></section>
    <div class="xp-layer-actions" data-drawer-page="layer"><button data-move="${i}" data-delta="-1" ${i===0?'disabled':''}>上移</button><button data-move="${i}" data-delta="1" ${i===skirt.layers.length-1?'disabled':''}>下移</button><button data-remove-layer="${i}" ${skirt.layers.length===1?'disabled':''}>移除</button></div></fieldset>`).join('');
  return `<nav class="xp-drawer-bookmarks" aria-label="裙装参数分组">${Object.entries(drawerPages).map(([key,label])=>`<button type="button" data-bookmark="${key}" aria-controls="skirt-inspector" aria-expanded="${open&&page===key}">${label}</button>`).join('')}</nav>
    <aside id="skirt-inspector" class="xp-inspector" aria-labelledby="xp-inspector-title" ${open?'':'inert'}><div class="xp-inspector-head"><h2 id="xp-inspector-title">${drawerPages[page]}</h2><button data-action="toggle-tools" aria-label="收起工具">&gt;</button></div>
    <div class="xp-inspector-scroll"><div data-drawer-page="project"><label class="xp-design-name">图纸名称<input data-name="skirt" value="${name}" maxlength="100"></label>
    <div class="xp-presets" aria-label="参考款式"><button data-preset="blue">黑蓝</button><button data-preset="plum">绛紫</button><button data-preset="green">青绿</button></div></div>
    <section data-drawer-page="shape" class="xp-control-group" data-tone="shape"><h3 class="xp-group-title">尺寸与廓形</h3>${numberControl('裙长 / cm','length',skirt.length,40,120,.1)}${numberControl('腰围 / cm','waist',skirt.waist,50,110,.1)}${numberControl('裙摆围 / cm','hem',skirt.hem,100,360,.1)}
    ${choice('裙型','silhouette',[['relaxed','自然垂落'],['a_line','A 字'],['bell','钟形'],['trumpet','鱼尾']],skirt.silhouette||'relaxed')}
    ${choice('下摆轮廓','hemShape',[['legacy','原图纸轮廓'],['circle','圆形'],['ellipse','椭圆']],skirt.hemShape||'legacy')}
    <div data-hem-editor></div><div data-ellipse-only ${skirt.hemShape==='ellipse'?'':'hidden'}>${numberControl('短长轴比','hemRatio',skirt.hemRatio??.75,.35,1,.01)}${numberControl('长轴朝向 / °','hemAngle',skirt.hemAngle??0,0,180)}</div></section>
    <section data-drawer-page="fabric" class="xp-control-group" data-tone="fabric"><h3 class="xp-group-title">面料与垂感</h3>
    ${choice('面料','fabric',[['cotton','棉'],['linen','麻'],['silk','丝绸'],['wool','羊毛']],skirt.fabric||'cotton')}${numberControl('布厚 / mm','thickness_mm',skirt.thickness_mm??.7,.2,3,.01)}${numberControl('褶线锐度','sharpness',skirt.sharpness??.82,0,1,.01)}
    ${numberControl('布料重量','drape.weight',drape.weight,0,1,.01)}${numberControl('弯曲刚度','drape.bending',drape.bending,0,1,.01)}${numberControl('褶面张开','drape.opening',drape.opening,0,1,.01)}<button type="button" data-auto-drape ${skirt.drape?.mode==='manual'?'':'disabled'}>随面料计算</button></section>
    <div data-layer-scope><div class="xp-section-heading"><h2>裙片</h2><button data-action="add-layer"${skirt.layers.length>=8?' disabled':''} aria-label="添加一层">＋</button></div><div class="xp-layer-tabs" aria-label="选择裙片">${skirt.layers.map((l,i)=>`<button data-select-layer="${i}" aria-label="编辑第 ${i+1} 层" aria-pressed="${i===selected}"><svg viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" rx="2" fill="${l.palette.stripes[0].color}"/></svg>${i+1}</button>`).join('')}</div><div class="xp-layers">${rows}</div></div></div>
    <div class="xp-save-tools"><button class="xp-primary" data-action="save-skirt">存入图纸柜</button><details class="xp-export-menu"><summary>导出</summary><div><button data-action="export-skirt">图纸 JSON</button><button data-action="export-svg">展开图 SVG</button></div></details></div></aside>`;
}
export function refreshStripes(fieldset,layer,key){
  fieldset.querySelector(`[data-stripes="${key}"]`).outerHTML=stripeRows(layer[key],key);
}
