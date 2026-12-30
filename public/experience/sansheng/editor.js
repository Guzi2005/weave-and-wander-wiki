import {templateUnit} from '../pattern/templates.js';
import {reviseUnit} from '../pattern/bridge.js';
import {receivedUnit} from '../pattern/transfer.js';
import {patternFromUnit} from './recipe.js';
import {bgPatterns} from './bg-patterns.js';
import {bgCard,studyColors,inkIndex,paletteInk,mappedSlot,colorLimit,karaori} from './palettes.js';
import {canonicalSymbolStamp} from './by-symbols.js';
const stampInk=kind=>stamps[kind]?.ink??stamps[kind]?.chart?.palette[1]??'#d90b20';
import {motifStudies,deriveKaraori,removePoint} from './recipe.js';
import {arrowDefaults,sleeve,school} from './arrow.js';
import {parameters,byStudy,defaults,warpFields} from './japanese.js';
import {bandDefaults,petalDefaults,crossingNames} from './interlace.js';
import {adjustable} from './corners.js';
import {types} from './isohedral-data.js';
import {motifStamps as stamps,chartStamps} from './stamps.js';
import {collection,specimen,sourceUrl,cats,catOutline,catCopies} from './collection.js';
import {mountPlayback} from './playback.js';
import {ruleArtwork,ruleSteps,playRule} from './rule-motion.js';
import {bands,planes,domain,bricks} from './symmetry.js';
import {fourColors,copyLimit,packedPreset,scopeAt,ruleSettings,ruleDefaults,chain,parsePattern,patternPreset,syntax,compile,operators,colors,fabrics,motifs,titles,shapeOp,splitMotif,partNames,silkTitle} from './recipe.js';
import {shapes,instances,layout,tileCanvas,motifIcon,patternSvg,previewNodes} from './render.js';
import {projection,graph,swatches,arrange,composePlane,replacePlane,insert,removeNode,setWire,ruleName} from './graph.js';
import {mountSpacing} from './spacing.js';
import {newBackground,backgroundPanel,backgroundImage,backgroundDefaults,randomPalette} from './background.js';
import {mountStage} from './stage.js';
import {nameDrawing} from '../drawing-name.js';
import {packRecipe,unpackRecipe} from '../recipe-node.js';

const glyphs={
  quick:'M3 6h4m5 0h9M7 4h5v4H7zM3 12h11m5 0h2m-7-2h5v4h-5zM3 18h3m5 0h10M6 16h5v4H6z',
  shuffle:'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3.5-1.5 5-3.5M14 9.5C15.5 7.5 16.5 6 18 6h3m-3-3 3 3-3 3',
  rules:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  outline:'M4 18 9 5l11 5-4 10zM2 16h4v4H2zM7 3h4v4H7zM18 8h4v4h-4zM14 18h4v4h-4z',
  motif:catOutline+' M-80,-59 L-61,-59 -61,-39 -80,-39Z M-46,-59 L-27,-59 -27,-39 -46,-39Z',
  color:'M12 3C0 3 0 21 11 21C17 21 11 15 16 15C24 15 22 3 12 3ZM7 11v.4M11 7v.4M16 9v.4',
  nodes:'M8 2h8v5H8zM2 17h7v5H2zM15 17h7v5h-7zM12 7v5M5 17v-5h14v5',
  undo:'M9 5 3 11l6 6M3 11h11q7 0 7 8',redo:'M15 5l6 6-6 6m6-6H10q-7 0-7 8',
  download:'M12 3v12M7 10l5 5 5-5M4 15v5h16v-5',share:'M8 11l8-5M8 13l8 5M2 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M16 5a3 3 0 1 0 6 0a3 3 0 1 0-6 0M16 19a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  expandBoard:'M3 9V3h6M15 3h6v6M3 15v6h6M21 15v6h-6',
  shrinkBoard:'M9 3v6H3M15 3v6h6M3 15h6v6M21 15h-6v6',
  fit:'M3 9V3h6M15 3h6v6M3 15v6h6M21 15v6h-6M9 9h6v6H9z',
  shelf:'M4 4h16l2 10v6H2v-6zM2 14h6l1 3h6l1-3h6',
  library:'M4 4h5v16H4zM9 4h4v16H9zM14 5l4-1 4 15-4 1z',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',external:'M7 17 18 6M8 6h10v10',
  save:'M4 4h13l3 3v13H4zM8 4v6h8V4M8 20v-6h8v6'
};
const tabs={library:'图谱',quick:'快速编辑',rules:'连续方式',outline:'轮廓',motif:'原型',color:'颜色与材质',nodes:'节点'};
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const icon=k=>k==='motif'?`<svg viewBox="-106 -106 212 212" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${glyphs.motif}"/></svg>`:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[k]}"/></svg>`;
const act=(k,label)=>`<button data-cmd="${k}" aria-label="${label}" title="${label}">${icon(k)}</button>`;
const grid=(items,cls='')=>`<div class="ss-grid ${cls}">${items.join('')}</div>`;
const btn=(key,value,child,active,label='')=>`<button data-${key}="${esc(value)}" aria-pressed="${!!active}" ${label?`aria-label="${esc(label)}" ${key==='rule'?'':`title="${esc(label)}"`}`:''}>${child}</button>`;
const range=(n,key,label,min,max,step=1)=>`<div class="ss-range"><span>${label}</span>${['range','number'].map(type=>`<input type="${type}" aria-label="${label}" data-tune="${n.id}" data-key="${key}" min="${min}" max="${max}" step="${step}" value="${n[key]}">`).join('')}</div>`;
const heading=(text,value='')=>`<h3>${text}<span>${esc(value)}</span></h3>`;
function originalColors(color,item,node){
  if(!item)return '';
  const active=color.palette.join()===item.palette.join()&&color.cycle===1&&!color.alternate&&(!node||node.ink===1);
  return btn('restore',item.kind,swatches(item.palette)+'<span>原图配色</span>',active,item.title+' · 原图配色');
}
function inkButtons(color,node){
  return heading('用色')+originalColors(color,specimen(node.kind),node)+grid(color.palette.slice(1).map((c,i)=>btn('ink',i+1,`<i data-ink-color="${c}"></i>`,inkIndex(color.palette,node.ink)===i+1,'色位 '+(i+1))),'ss-inks');
}
function layoutIcon(key){
  const cat=(x,y,a=0,k=1)=>`<path transform="translate(${x} ${y}) rotate(${a}) scale(.056)" opacity="${k}" fill="currentColor" fill-rule="evenodd" d="${glyphs.motif}"/>`;
  let art='';
  if(key==='ring'){
    for(let i=0;i<6;i++)art+=cat(30+13*Math.sin(i*Math.PI/3),20-13*Math.cos(i*Math.PI/3),60*i);
  }else if(key==='plain'||key==='offset'){
    for(let row=0;row<2;row++)for(let col=0;col<3;col++)
      art+=cat(14+16*col+(key==='offset'?row*8-4:0),12+16*row,0,row?.55:1);
  }else if(key==='z'){
    art='<path d="M7 24 30 13 53 24 30 36Z" fill="currentColor" opacity=".32"/><path d="M7 15 30 4 53 15 30 26Z" fill="var(--paper)" stroke="currentColor"/>'+cat(30,15);
  }else{
    art=`<g transform="rotate(${key==='y'?90:0} 30 20)"><rect x="12" y="6" width="36" height="28" rx="2" fill="none" stroke="currentColor"/><path d="M30 6h18v28H30Z" fill="currentColor" opacity=".22"/>${cat(21,20,key==='y'?-90:0)}${cat(39,20,key==='y'?-90:0,.56)}</g>`;
  }
  return `<svg viewBox="0 0 60 40" aria-hidden="true">${art}</svg>`;
}
function arrangement(recipe,n,advanced,saved){
  const {tile,byId,plane}=chain(recipe,n.id),source=byId.get(tile.inputs[0]);
  const join=n.op==='stitch',plain=tile.rule==='p1'&&!tile.edges.length&&!ruleSettings(tile).brick&&!ruleSettings(tile).corners;
  const active=join?n.axis:tile.single?'single':plain?(tile.stagger?'offset':source.op==='radial'?'ring':'plain'):'';
  const choices=items=>grid(items.map(([k,label])=>btn('layout',k,layoutIcon(k)+label,k===active)),'ss-arrange');
  function tree(item,position=''){
    const layer=item.op==='stitch',over=item.axis==='z';
    const title=layer?(item.folded?'已合并':over?'叠加':item.axis==='x'?'左右拼接':'上下拼接'):
      (motifs[byId.get(item.inputs[0]).kind]||ruleName(item.rule));
    const row=btn('focus',item.id,`<canvas width="92" height="60" data-preview="${item.id}"></canvas><span>${position}${esc(item.label||title)}</span>`,join?n===item:tile===item);
    return '<div class="ss-plane">'+row+(layer&&!item.folded?
      (over?[...item.inputs].reverse():item.inputs).map((id,i)=>tree(byId.get(id),(over?[item.muted?'已隐藏':'上层','底层']:item.axis==='x'?['左','右']:['上','下'])[i]+' · ')).join(''):'')+'</div>';
  }
  let html=heading('组合','添加独立纹样')+choices([['x','左右拼'],['y','上下拼'],['z','叠加']]);
  if(plane.op==='stitch')html+='<div class="ss-stack">'+tree(plane)+'</div>';
  if(join)return html+inspector(n,recipe,[])+
    '<div class="ss-row">'+btn('cmd','fold',n.folded?'展开合并':'合并为一组',n.folded)+btn('cmd','remove',n.axis==='z'?'移除上层':'仅保留首块')+'</div>';
  const combinations=html;
  const choicesForLayer=()=>`<div class="ss-replace"><select aria-label="选择本层纹样">
    <option disabled selected value="">从图谱或抽屉选择…</option><optgroup label="图谱">${titles.map((title,i)=>`<option value="${i}">${esc(title)}</option>`).join('')}</optgroup>
    <optgroup label="抽屉">${saved().filter(r=>r.payload?.schema===recipe.schema).map(r=>`<option value="local-${esc(r.id)}">${esc(r.name)}</option>`).join('')}</optgroup>
  </select><button data-replace-plane="${tile.id}">替换本层</button></div>`;
  html=heading('排布','当前纹样')+choices([['plain','平铺'],['offset','错位'],['ring','环排']])+combinations;
  if(plane.op==='stitch')html+=choicesForLayer()+'<div class="ss-row">'+btn('edit-source',tile.id,'更换原型')+btn('layer-color',tile.id,'本层配色')+'</div>';
  if(plain||tile.single)html+='<div class="ss-row">'+btn('single',tile.id,'单枚展示',tile.single)+btn('continuous',tile.id,'连续排布',!tile.single)+'</div>';
  const branches=new Set();
  function collect(node){
    if(branches.has(node))return;
    branches.add(node);
    if(!node.folded)node.inputs.forEach(id=>collect(byId.get(id)));
  }
  collect(tile);
  const named=[...branches].filter(a=>a.label&&shapeOp(a.op));
  if(named.length)html+=heading('构成节点','点击编辑')+'<div class="ss-row">'+named.map(a=>btn('component',a.id,a.label)).join('')+'</div>';
  if(plain&&tile.stagger!==undefined)html+=heading('隔行或隔列错位')+
    '<div class="ss-row">'+btn('shift','row','隔行左右移',!tile.columns)+btn('shift','column','隔列上下移',tile.columns)+'</div>'+
    range(tile,'stagger','错开 %',-100,100)+'<div class="ss-row">'+[25,50,75].map(k=>btn('amount',k,k+'%',tile.stagger===k)).join('')+'</div>';
  if(tile.edges.length||ruleSettings(tile).corners)html+='<div class="ss-hint">切换常用排布会重置自定义轮廓，可撤销。</div>';
  if(source.op==='radial')html+=heading('环形排列')+inspector(source,recipe,[])+
    '<div class="ss-row">'+btn('unring',source.id,'取消环排')+'</div>';
  return html+`<details class="ss-advanced" ${advanced?'open':''}><summary>对称方式与基砖 · ${ruleName(tile.rule)}</summary>${rulesMenu(tile)+brickMenu(tile)}</details>`+
    '<div class="ss-settings">'+tileControls(tile,false,plane!==tile)+'</div>';
}
function rulesMenu(n){
  const section=(list,label)=>heading(label)+grid(list.map(([id,name,code])=>
    btn('rule',id,ruleArtwork(id,glyphs.motif),id===n.rule,name+' · '+(code||id))),'ss-rules');
  return section(bands,'二方连续')+section(planes,'四方连续');
}
function brickMenu(n){
  const ih=Object.keys(types).filter(k=>types[k].rule===n.rule).map(k=>100+Number(k));
  if(!bricks[n.rule]&&!ih.length)return '';
  const options=Array.from({length:(bricks[n.rule]?.length||0)+1},(_,i)=>i);
  const choices=[...options,...ih].map(i=>{
    const type=types[i-100];
    const v=ruleSettings(n),{edges,s,radius,axis}=domain(n.rule,i,i===(v.brick||0)?v.corners:undefined);
    const poly=edges.map(({p})=>p.join(',')).join(' ');
    const extent=Math.max(...edges.map(({p})=>Math.hypot(p[0]-s[0],p[1]-s[1])))*1.1;
    const marks=type?edges.map(({p,q,family,sym,mates})=>{
      const color=['#a64638','#3150a4','#407562','#935490','#aa7423'][family];
      const k=mates[0].reverse?.32:.5;
      return `<path d="M${p}L${q}" stroke="${color}" stroke-width="${extent*.085}"/><circle cx="${p[0]+k*(q[0]-p[0])}" cy="${p[1]+k*(q[1]-p[1])}" r="${extent*.105}" fill="${sym?'currentColor':'var(--paper)'}" stroke="${color}" stroke-width="${extent*.045}"/>`;
    }).join(''):'';
    const line=axis?`<path d="M${axis.join('L')}" stroke="currentColor" stroke-dasharray="${extent*.16}" stroke-width="${extent*.055}"/>`:'';
    const icon=`<svg viewBox="${s[0]-extent} ${s[1]-extent} ${extent*2} ${extent*2}"><polygon points="${poly}" fill="currentColor" opacity=".18" stroke="currentColor" stroke-width="${extent*.07}"/><circle cx="${s[0]}" cy="${s[1]}" r="${radius*.2}" fill="currentColor"/>${marks}${line}</svg>`;
    const title=type?type.name+' · IH '+(i-100):edges.length+' 边基砖';
    return btn('brick',i,icon+(type?'IH '+(i-100):edges.length+' 边'),i===(ruleSettings(n).brick||0),n.rule+' · '+title);
  });
  const type=types[ruleSettings(n).brick-100];
  return heading('基砖',type?.name||n.rule)+grid(choices,'ss-bricks')+
    (type?'<div class="ss-hint">同色边联动'+(type.mirror?' · 虚线为砖内镜轴':domain(n.rule,ruleSettings(n).brick).glides.length?' · 箭头标出滑移轴':'')+'</div>':'')+
    '<div class="ss-row"><button data-tab="outline">编辑顶点与接边 ↗</button></div>'+
    (n.edges.length?'<div class="ss-hint">切换将重置轮廓，可撤销</div>':'');
}
function tileControls(n,showBrick=true,nested=false){
  const v={id:n.id,...ruleSettings(n)},d=domain(n.rule,v.brick,v.corners);
  const mirror=d.group.some(([a,b,c,e])=>a*e-b*c<0);
  const turn=d.group.some(([a,b,c,e])=>a*e-b*c>0&&a<.999);
  const glide=['fg','f2g','pg','pmg','pgg','p4g'].includes(n.rule);
  return (showBrick?brickMenu(n):'')+(nested?'':range(n,'period','周期',48,512)+range(n,'aspect','纵横比',35,200,Number.isInteger(n.aspect)?1:.0625))+range(n,'line','边线',0,12,.5)+
    '<div class="ss-rule-options">'+(n.single?'':'<div class="ss-row"><h3>间距 <span>拖动箭头调整</span></h3><button data-cmd="reset-spacing">归零</button></div>'+
    `<canvas class="ss-spacing${d.band?' band':''}" data-spacing="${n.id}" aria-label="连续间距预览"></canvas>`+
    range(v,'gapX','横距 %',-40,150)+(d.band?'':range(v,'gapY','纵距 %',-90,150)))+
    '<div class="ss-more-transforms">'+range(v,'scale','单元填充',10,160)+
    range(v,'x',glide?'沿轴偏移':turn?'横向偏心':'横向偏移',-100,100)+
    range(v,'y',glide?'离轴偏移':turn?'纵向偏心':'纵向偏移',-100,100)+
    range(v,'angle',turn?'起始转角':'原型转角',-180,180)+
    (mirror?range(v,'mirrorInk',glide?'滑映移色':'镜像移色',0,3):'')+
    (turn?range(v,'turnInk','旋转移色',0,3):'')+
    '<button data-cmd="reset-rule">重置单元变换</button></div></div>';
}
function elementLibrary(n){
  const items=Object.entries(stamps).map(([id,s])=>btn(n?'motif':'start-stamp',id,motifIcon(id)+`<span>${s.name}</span>`,n?.kind===id,s.name));
  return heading('纹样元素库','几何纹样 · '+items.length)+(n?'':'<p>选一款图章新建配方</p>')+grid(items,'ss-stamps')+
    (stamps[n?.kind]?'<div class="ss-row">'+btn('stamp','red',stamps[n.kind].chart||stamps[n.kind].ink?'原图色':'原图红',n.scope?.local?.[1]===stampInk(n.kind))+btn('stamp','palette','跟随色卡',!n.scope?.local)+'</div>':'');
}
function contours(n){
  return pointTools(n)+btn('toggle','smooth','圆滑外轮廓',n.smooth)+
    heading('第二轮廓')+'<div class="ss-row">'+[['none','无'],['cut','镂空'],['intersect','相交'],['union','合并'],['xor','异或']].map(([k,v])=>btn('combine',k,v,k===(n.combine||'none'))).join('')+'</div>'+
    (n.combine?pointTools(n,'inner')+btn('toggle','roundInner','圆滑第二轮廓',n.roundInner):'');
}
function pointTools(n,key='points'){
  const label=n.op==='scatter'?'点位':'顶点';
  return `<div class="ss-row"><button data-points="${key}" data-cmd="add-point">＋ ${label}</button><button data-points="${key}" data-cmd="less-point">－ ${label}</button><span>${n[key].length} 点</span></div>`;
}
function localColors(n,recipe){
  const pieces=instances(recipe,null,n.id);
  const cat=pieces.every(a=>a.n.kind==='cat');
  const slots=cat?['瞳孔','猫身','眼睛','齿纹','脚尖']:n.scope?.local?.map((_,i)=>i?'色 '+i:'底色');
  const {palette}=scopeAt(recipe,n.id).color;
  const local=n.scope.local;
  const toggle=btn('remap','toggle',local?'关闭局部染色':'开启局部染色',!!local);
  if(!local)return toggle;
  const ink=pieces[0]?.n.ink||1;
  const used=new Set(pieces.flatMap(({n})=>shapes({...n,local:null},palette.length).map(layer=>layer.slot)));
  return heading('局部染色',cat?'安第斯猫纹':'按色位映射')+
    '<div class="ss-hint">点色块跟随色卡，最右一列可单独选色。</div>'+
    local.map((v,i)=>!used.has(i)?'':`<div class="ss-dye"><span>${slots[i]}</span>${palette.map((c,j)=>{
      const slot=mappedSlot(palette,j,ink);
      return btn('slot',i+'-'+slot,`<i data-ink-color="${c}"></i>`,typeof v==='number'&&inkIndex(palette,v)===slot,slots[i]+' → '+(j?'色 '+j:'底色'));
    }).join('')}<input type="color" aria-label="${slots[i]}自定颜色" data-tune="${n.id}" data-inkslot="${i}" value="${paletteInk(palette,v,ink)}"></div>`).join('')+
    '<div class="ss-row">'+btn('remap','reset','恢复色位')+toggle+'</div>';
}
function motifControls(n,recipe){
  if(parameters(n.kind).length)return heading(motifs[n.kind],'共用单元')+parameters(n.kind).map(([k,t,min,max])=>range(n,k,t,min,max)).join('');
  if(n.kind==='arrow'){
    const indexes=Array.from({length:n.sleeve?2:4},(_,i)=>i);
    const local=indexes.map(i=>{
      const patch=n.feathers?.[i]||{};
      const item={id:n.id+':feathers:'+i,phase:patch.phase??Math.round(n.phase),spread:patch.spread??n.spread};
      return '<details><summary>第 '+(i+1)+' 列 · '+(n.feathers?.[i]?'独立修改':'跟随原型')+'</summary>'+
        range(item,'phase','起点 %',0,100)+range(item,'spread','列宽 %',10,100)+
        '<div class="ss-row">'+btn('invert-arrow',i,'反向',!!patch.invert)+btn('reset-arrow',i,'恢复联动')+'</div></details>';
    }).join('');
    return heading('箭羽原型',n.sleeve?'双列相向':'四列同向')+
      range(n,'spread','列宽 %',10,100)+range(n,'shaft','轴宽 %',0,80,.01)+
      range(n,'slant','羽斜高 %',0,48,.1)+range(n,'phase','起点 %',0,100,.01)+
      range(n,'shift','错位 %',0,100)+heading('逐列调整','只覆盖改过的参数')+local;
  }
  if(n.kind==='disc'){
    const ring=recipe.nodes.find(a=>a.op==='radial'&&a.inputs[0]===n.id);
    return heading('圆片原型','圆周等宽镶边')+range(n,'rim','边宽 %',0,35)+
      (ring?'<div class="ss-row">'+btn('focus',ring.id,'编辑圆片相叠与单片 →')+'</div>':'');
  }
  if(n.kind==='curl')return heading('单瓣原型','联动各瓣')+
    range(n,'twist','扭转',-36,36)+range(n,'curve','弧度',28,68)+range(n,'outline','轮廓宽',0,32);
  if(n.kind==='core')return heading('花心','设为 0 隐藏')+range(n,'core','半径',0,38);
  if(n.kind!=='interlace')return '';
  const inks=scopeAt(recipe,n.id).color.palette;
  const fields=Array.from({length:n.lines},(_,i)=>{
    const s=n.stripes?.[i]||{};
    return '<div class="ss-lane">'+range({id:n.id+':stripes:'+i,weight:s.weight??100},'weight','条 '+(i+1)+' 宽',20,300)+
      '<div class="ss-row">'+inks.slice(1).map((c,j)=>btn('lane',i+'-'+(j+1),'色 '+(j+1),inkIndex(inks,s.ink??1)===j+1)).join('')+
      btn('lane',i+'-0','恢复')+'</div></div>';
  });
  const {tile}=chain(recipe,n.id);
  const stack=tile.rule==='p1'?range(tile,'period','单元宽',48,512)+range(tile,'aspect','高宽比 %',35,200,.0625):'';
  return heading('拆看编带','点按显隐')+'<div class="ss-row">'+
    (n.vertical?['竖向','右下 ↘','右上 ↗']:['横向','右上 ↗','右下 ↘']).map((label,i)=>btn('show-axis',i,label,!n.hiddenAxes?.includes(i))).join('')+'</div>'+
    heading('带内构成','填满 100 即相接')+range(n,'bandWidth','总带宽',6,45)+
    range(n,'lines','条数',1,9)+range(n,'coverage','填满 %',8,100)+range(n,'offset',n.vertical?'竖直偏移':'水平偏移',-50,50)+
    heading('交点穿插',n.vertical?(n.reverse?'竖压 ↘':'↘ 压竖'):(n.reverse?'横压 ↗':'↗ 压横'))+
    '<div class="ss-row">'+btn('toggle','reverse','反转全部',n.reverse)+btn('crossing','clear','清除例外')+'</div>'+
    '<div class="ss-row">'+(n.vertical?['竖与 ↘ · 右','竖与 ↘ · 左','竖与 ↗ · 右','竖与 ↗ · 左','↘ 与 ↗ · 右','↘ 与 ↗ · 左']:crossingNames).map((label,i)=>btn('crossing',i,label,n.flips?.includes(i),'单独反转 '+label)).join('')+'</div>'+
    heading('各条宽度与色位','宽度按比例分配')+fields.join('')+(stack?heading('间距与斜度')+stack:'');
}
function localPanel(n,recipe,slot){
  const count=n.copies??n.points.length,active=slot>=0&&slot<count;
  const v=n.overrides?.[slot]||{},hidden=Object.keys(n.overrides||{}).filter(k=>+k>=count).length;
  const kind=recipe.nodes.find(a=>a.id===n.inputs[0])?.kind;
  const name=n.op==='radial'&&['curl','disc'].includes(kind)?'瓣':'处';
  const chips=Array.from({length:count},(_,i)=>btn('instance',i,(i+1)+(n.overrides?.[i]?' •':''),active&&i===slot,'第 '+(i+1)+' '+name));
  let html=heading('局部编辑',active?'仅第 '+(slot+1)+' '+name:'默认跟随原型')+
    '<div class="ss-row">'+btn('instance','-1','整组',!active)+chips.join('')+'</div>'+
    (hidden?'<p class="ss-hint">'+hidden+' 处修改已隐藏，增加份数可找回。</p>':'');
  if(!active)return html+'<p class="ss-hint">选编号单独修改。圆点表示已单改，未改的属性继续联动。</p>';
  const item={id:n.id+':overrides:'+slot,x:0,y:0,turn:0,scale:100,stretch:100,...v};
  const leaf=instances(recipe,null,n.inputs[0])[0]?.n;
  const fill=leaf?.scope?.color?.palette||scopeAt(recipe,n.id).color.palette;
  const c=v.color??paletteInk(fill,1,leaf?.ink||1);
  const curl=recipe.nodes.find(a=>a.id===n.inputs[0]&&a.kind==='curl');
  const shape=curl?{twist:curl.twist,curve:curl.curve,...item}:null;
  return html+'<div class="ss-row"><label>仅此处主色 <input type="color" aria-label="仅此处主色" data-tune="'+item.id+'" data-key="color" value="'+c+'"></label>'+
    btn('inherit',slot+'-color','跟随原色')+btn('inherit',slot+'-all','恢复跟随原型')+'</div>'+
    (shape?range(shape,'twist','局部扭转',-36,36)+range(shape,'curve','局部弧度',28,68):'')+
    range(item,'scale','局部大小',10,200)+range(item,'stretch','局部宽度',30,180)+
    range(item,'x','局部横移',-100,100)+range(item,'y','局部纵移',-100,100)+range(item,'turn','局部旋转',-180,180);
}
const orderedPages=[...bgPatterns].sort((a,b)=>Number(a.id)-Number(b.id));
function patternLibrary(n,pageId){
  const page=orderedPages.find(row=>row.id===pageId);
  const items=page?studyColors(pageId):[];
  return '<div class="ss-bg-library">'+heading('BG-patterns','原站配色 · '+orderedPages.length+' 页')+
    '<div class="ss-row"><select data-bg-page aria-label="选择原站配色页"><option value="">按原页编号选择</option>'+
    orderedPages.map(({id,name})=>'<option value="'+id+'"'+(id===pageId?' selected':'')+'>'+id+' · '+esc(name)+'</option>').join('')+'</select>'+
    (page?'<a href="https://bg-patterns.com/?p='+pageId+'" target="_blank" rel="noopener noreferrer">原站 ↗</a>':'')+'</div>'+
    (page?grid(items.map(({source,palette},i)=>btn('bg-color',source,swatches(palette)+'<small>'+(i+1)+' · '+palette.length+' 色</small>',palette.join()===n.palette.join(),'第 '+(i+1)+' 套 · '+palette.join(' '))),'ss-bg-colors')+
      '<p class="ss-hint">提取自原站 SVG 的色值，未合成透明度。点选试色，可存为配方预设。</p>':'')+'</div>';
}
function cardSource(source){
  if(source===school.source)return '<a class="ss-card-source" href="'+school.url+'" target="_blank" rel="noreferrer" title="实践女子大学图书馆藏 1988 · 展单图 5，左侧袖部明暗取样">校衣 ↗</a>';
  if(source===sleeve.source)return '<a class="ss-card-source" href="'+sleeve.url+'" target="_blank" rel="noopener" title="LACMA '+sleeve.source+' · 馆照左侧袖部，13 × 13 像素中位数">出处 ↗</a>';
  if(source===karaori.source)return '<a class="ss-card-source" href="#/asset/'+karaori.source+'?section=palette" target="_blank" rel="noopener" title="东京国立博物馆 I-2027 · 背面照 '+karaori.imageNumber+'">出处 ↗</a>';
  if(!bgCard(source))return '';
  const [id,index]=source.slice(2).split('-');
  return '<a class="ss-card-source" href="https://bg-patterns.com/?p='+id+'" target="_blank" rel="noopener noreferrer" title="BG-patterns · '+id+' · 配色 '+(Number(index)+1)+'">原站 ↗</a>';
}
function cardControls(n){
  const cards=n.presets||[];
  return '<div class="ss-row ss-card-tools">'+
    btn('card','add','增加一色')+(n.palette.length>1?btn('card','less','移除末色'):'')+
    btn('card','save','存为预设')+'</div>'+
    (cards.length?heading('配方预设',cards.length+' 套')+cards.map(({name,palette,source},i)=>
      '<div class="ss-card-row">'+btn('choose-card',i,swatches(palette)+'<span>'+esc(name)+' · '+palette.length+' 色</span>',palette.join()===n.palette.join(),name)+
      cardSource(source)+
      btn('remove-card',i,'×',false,'移除预设「'+name+'」')+'</div>').join(''):'');
}
function inspector(n,recipe,rows,bgPage=''){
  const {color}=scopeAt(recipe,n.id);
  const dimensions=n.op==='stitch'&&chain(recipe).plane===n?range(n,'period','总宽',48,512)+range(n,'aspect','纵横比',35,200):'';
  switch(n.op){
    case 'stitch':if(n.axis==='z')return heading('图层叠加','上层在前')+
      '<div class="ss-row">'+btn('toggle','muted',n.muted?'显示上层':'隐藏上层',n.muted)+btn('cmd','swap','交换上下层')+'</div>'+
      range({...n,opacity:n.opacity??100},'opacity','不透明度',0,100)+
      range(n,'repeatB','上层重复',1,12)+range(n,'repeatA','底层重复',1,12)+dimensions;
    return heading('拼接方向',n.inputs.join(' + '))+
      '<div class="ss-row">'+btn('axis','y','上下',n.axis==='y')+btn('axis','x','左右',n.axis==='x')+
      btn('frame','yes','双侧镜像边饰',n.frame)+'<button data-cmd="swap">互换输入</button></div>'+
      range(n,'ratio','首块占比',10,90)+range(n,'repeatA','首块重复',1,12)+range(n,'repeatB','次块重复',1,12)+
      dimensions;
    case 'motif':if(n.kind==='unit')return heading('自制单元',n.unit.w+' × '+n.unit.h)+'<div class="ss-row"><button data-cmd="edit-unit">编辑纹样单元</button></div>';
      return motifControls(n,recipe)+'<div class="ss-row">'+btn('dye',n.id,'局部染色')+btn('quad',n.id,'四格分染')+'</div>'+(partNames(n.kind)?'<div class="ss-row">'+
      (n.part===undefined?'<button data-cmd="split">拆成元素节点</button>':btn('part','all','完整原型',false))+
      partNames(n.kind).map((label,i)=>btn('part',i,label,n.part===i)).join('')+'</div>':'')+heading('纹样',motifs[n.kind]||'旧版原型')+grid(Object.entries(motifs).filter(([k])=>!stamps[k]).map(([k,v])=>btn('motif',k,motifIcon(k,n.points),k===n.kind,v)),'ss-motifs')+
      (specimen(n.kind)&&(n.part===undefined||({medallion:[4,5],vine:[1,2,3],dots:[1,5],almond:[1],steps:[1,3,4,5],octagon:[0,1],cat:[2]})[n.kind]?.includes(n.part)||['cats','sprig'].includes(n.kind))?range(n,'detail',specimen(n.kind).tune,65,120):'')+
      (n.kind==='custom'?contours(n):'')+inkButtons(color,n)+elementLibrary(n);
    case 'pose':return (recipe.nodes.some(a=>a.id===n.inputs[0]&&a.kind==='unit')?'<div class="ss-row"><button data-cmd="edit-unit">编辑纹样单元</button></div>':'')+range(n,'size','大小',5,200)+range(n,'angle','转角',-180,180)+range(n,'x','横移',-100,100)+range(n,'y','纵移',-100,100)+btn('flip','1','水平翻转',n.flip);
    case 'path':return heading(n.label||'三次贝塞尔路径','拖动端点与手柄')+
      range({...n,oddSize:n.oddSize??100},'oddSize','偶位缩放',20,150)+
      range(n,'copies','份数',2,32)+range(n,'size','起始大小',5,120)+range(n,'endSize','结束大小',5,120)+range(n,'angle','偏角',-180,180)+
      '<div class="ss-row">'+btn('toggle','follow','随切线转向',n.follow)+btn('toggle','alternate','交替翻面',n.alternate)+'</div>';
    case 'scatter':return range(n,'size','大小',5,120)+pointTools(n);
    case 'radial':{
      if(recipe.nodes.find(a=>a.id===n.inputs[0])?.kind==='disc'){
        const overlap=n.overlap??0;
        return heading('圆片叠法',n.copies+' 片')+
          '<div class="ss-row">'+btn('overlap',1,'顺向环压',overlap===1)+btn('overlap',-1,'反向环压',overlap===-1)+btn('overlap',0,'依次叠放',!overlap)+'</div>'+
          '<p class="ss-hint">'+(n.copies<3?'至少三片才能首尾环压。':'环压时，最后一片和第一片也有上下关系。调大圆心距可拆看圆片。')+'</p>'+
          range(n,'distance','圆心距',0,100)+range(n,'size','片半径',5,120)+range(n,'angle','起角',-180,180)+range(n,'copies','圆片数',2,12);
      }
      return '<div class="ss-row">'+btn('face',n.id+'-turn','随环转动',!n.fixed)+btn('face',n.id+'-fixed','保持朝向',n.fixed)+'</div>'+
      range(n,'copies','多边形边数',2,12)+range(n,'distance','半径',0,100)+range(n,'size','大小',5,120)+range(n,'angle','起角',-180,180);
    }
    case 'merge':return '<div class="ss-row"><button data-cmd="swap">对调前后</button>'+btn('toggle','infill','次输入只在连续时显示',n.infill)+'</div>';
    case 'tile':return tileControls(n)+'<div class="ss-row"><button data-tab="rules">连续方式</button><button data-tab="outline">编辑轮廓</button></div>';
    case 'color':return `<div class="ss-palette">${n.palette.map((c,i)=>`<label><input type="color" data-tune="${n.id}" data-inkslot="${i}" value="${c}">${i?'色 '+i:'底色'}</label>`).join('')}</div>`+
      cardControls(n)+patternLibrary(n,bgPage)+heading('通用配色')+[...new Set(instances(recipe).map(({n})=>specimen(n.kind)).filter(Boolean))].map(s=>originalColors(n,s,recipe.nodes.find(a=>a.kind===s.kind))).join('')+grid(colors.map(([title,...p])=>btn('palette',p.join(','),swatches(p),p.join()===n.palette.join(),title)),'ss-palettes')+
      range(n,'cycle','循环色数',1,4)+range(n,'step','逐列移色',0,3)+btn('alternate','1','交替底色',n.alternate)+
      (rows.length?'<h3>抽屉色卡</h3>'+grid(rows.map(([name,p,id])=>btn('shelf-palette',id,swatches(p),false,name)),'ss-palettes'):'');
    case 'fabric':return grid(Object.entries(fabrics).map(([k,v])=>btn('fabric',k,v,k===n.kind)))+
      (n.kind==='paper'?'':range(n,'amount','纹理强度',0,100)+range(n,'grain','纱径',1,8))+
      heading('经向絣与细条','沿经纱错位')+warpFields.map(([k,t,min,max,v])=>range({...n,[k]:n[k]??v},k,t,min,max)).join('');
    case 'out':return '<button data-cmd="save">存入抽屉</button>';
  }
}
function sharedRecipe(pkg){
  const bytes=new TextEncoder().encode(JSON.stringify(pkg));
  return btoa(Array.from(bytes,b=>String.fromCharCode(b)).join('')).replaceAll('+','-').replaceAll('/','_');
}
function decodeShared(data){
  if(data.length>48000)throw Error('分享链接过长');
  const bytes=Uint8Array.from(atob(data.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  return unpackRecipe(JSON.parse(new TextDecoder().decode(bytes)));
}
import {mountCloth} from './cloth-editor.js';
import {cloths,clothRecipe} from './masi.js';
export function mountSansheng({root,frame,shelf,signal,drawing,notice,download,preset}){
  const fabric=drawing?shelf.list().find(row=>row.id===drawing)?.payload:cloths.some(c=>c.id===preset)?clothRecipe(preset):null;
  if(fabric?.schema==='ww-cloth')return mountCloth({root,frame,shelf,signal,notice,download},fabric);
  frame(`<div class="ss-editor">
    <main class="ss-stage"><canvas class="ss-work" aria-label="连续纹样画布" tabindex="0"></canvas>
      <div class="ss-help"></div>
      <section class="ss-film" aria-label="纹样构成过程" hidden>
        <canvas></canvas>
        <div class="ss-transport">
          <output></output><button data-film="close" aria-label="退出播放">×</button>
          <input type="range" min="0" step="1" aria-label="播放进度">
          <button data-film="prev" aria-label="上一步">‹</button><button data-film="toggle">暂停</button><button data-film="next" aria-label="下一步">›</button>
          <select aria-label="播放速度"><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select>
        </div>
      </section>
      <figure class="ss-original" hidden><img alt=""><figcaption></figcaption></figure>
    </main>
    <aside class="ss-side"><header><h2></h2><span class="ss-current"></span></header><div class="ss-steps" hidden></div><div class="ss-body"></div></aside>
    <footer class="ss-foot"><div class="ss-credit"></div><div class="ss-zoom"><button data-cmd="play" title="播放构成过程" aria-label="播放构成过程" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 3L21 12L6 21Z"/></svg><span>构成过程</span></button>${act('minus','缩小')}<button data-cmd="reset" title="还原比例">100%</button>${act('plus','放大')}${act('fit','编辑单元轮廓')}</div></footer>
    <nav class="ss-nav" aria-label="配方编辑">${Object.entries(tabs).map(([k,t])=>btn('tab',k,icon(k),false,t)).join('')}</nav>
    <div class="ss-actions">${act('undo','撤销 Ctrl Z')}${act('redo','重做 Ctrl Shift Z')}${act('share','复制分享链接')}${act('download','导入与导出')}<button data-cmd="save" title="存入抽屉" aria-label="存入抽屉"><span>存入抽屉</span>${icon('save')}</button></div>
    <div class="ss-exports" hidden><button data-image="png">当前背景 PNG</button><button data-image="jpg">当前背景 JPG</button><button data-cmd="png">高清单元 PNG · 3×</button><button data-cmd="svg">矢量图 SVG</button><button data-cmd="json">配方节点 JSON</button><button data-cmd="load">载入配方</button><input type="file" hidden accept=".json" data-file></div>
  </div>`);
  const q=s=>root.querySelector(s),body=q('.ss-body'),host=q('.ss-editor'),actions=q('.ss-actions'),hud=q('.xp-hud');
  const nav=q('.ss-nav'),shelfLink=q('.xp-hud-shelf');
  q('.xp-hud-icon').remove();
  shelfLink.innerHTML=icon('shelf');shelfLink.title='抽屉';shelfLink.setAttribute('aria-label','抽屉');
  q('.xp-hud-caption').replaceWith(nav,actions);

  const fileMenu=q('.ss-exports');
  function showFiles(open){
    fileMenu.hidden=!open;
    const trigger=q('[data-cmd=download]');
    trigger.setAttribute('aria-expanded',String(open));
    for(const button of fileMenu.querySelectorAll('[data-image]')){
      button.hidden=tab!=='quick';
      button.disabled=button.dataset.image==='jpg'&&output.transparent;
    }
    if(open)fileMenu.style.right=Math.max(6,innerWidth-trigger.getBoundingClientRect().right)+'px';
  }
  let output=backgroundDefaults();
  const drafts=new Map();
  let advanced=false,bgPage='',selectedCard=null;
  let recipe=patternPreset(),name=titles[0],id=null,tab='rules',selected=chain(recipe).tile.id,wire=null,curve=true,source=false,last='',pending=null,timer;
  const past=[],future=[],slots=new Map();
  let page=0,community=[],more=false,status='',requestNumber=0;
  async function request(method='GET',value){
    const response=await fetch('/api/auth/patterns?page='+page,{signal,method,headers:{'Content-Type':'application/json'},body:value?JSON.stringify(value):undefined});
    const result=await response.json();
    if(!response.ok)throw Error(result.error||'暂时无法连接公共图谱');
    return result;
  }
  async function browse(next){
    const token=++requestNumber;
    page=next;status='读取中…';community=[];more=false;
    try{
      const result=await request();
      if(token!==requestNumber||signal.aborted)return;
      community=result.rows;more=result.more;
      status=community.length?'':'暂无公开配方';
    }catch{if(token!==requestNumber||signal.aborted)return;status='公共图谱暂不可用'}
    if(tab==='library'&&!signal.aborted)render();
  }
  // Keep reference images out of the recipe, server and all exports.
  const proofs=new Map();
  signal.addEventListener('abort',()=>proofs.forEach(url=>URL.revokeObjectURL(url)),{once:true});
  function compareArrow(){
    const key=recipe.study,cloth=key===sleeve.source;
    const dialog=document.createElement('dialog');
    dialog.className='ss-compare';
    dialog.innerHTML='<div><strong>叠合检验 · '+motifStudies[key]+'</strong><button type="button">关闭</button></div>'+
      '<figure><img alt="当前配方的一循环"><span hidden><img alt="本机参考图"></span></figure>'+
      '<label>参考图<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml"></label>'+
      '<div><select aria-label="检验方式"><option>叠合</option><option>划分</option><option>差异</option></select>'+
      '<input type="range" min="0" max="100" value="50" aria-label="参考图占比"><output>50%</output></div>'+
      '<small role="status"></small>';
    const [trial,ref]=dialog.querySelectorAll('img'),layer=ref.parentElement;
    const picker=dialog.querySelector('input'),mode=dialog.querySelector('select'),slider=dialog.querySelector('[type=range]');
    const hint=dialog.querySelector('small');
    const model=URL.createObjectURL(new Blob([patternSvg(recipe)],{type:'image/svg+xml'}));
    trial.onload=()=>{
      const panel=trial.parentElement;
      panel.style.aspectRatio=trial.naturalWidth+'/'+trial.naturalHeight;
      panel.style.width='min(100%, '+(54*trial.naturalWidth/trial.naturalHeight)+'dvh)';
    };
    trial.src=model;
    hint.textContent=(cloth?'选择馆方 2054 × 2560 全图自动定位袖部，或选择裁好的袖部局部。':'选择对应的一循环原图和同款色卡。')+'仅在本机读取。';
    function refresh(){
      const pct=slider.valueAsNumber,wipe=mode.selectedIndex===1;
      layer.style.opacity=wipe?'1':String(pct/100);
      layer.style.mixBlendMode=mode.selectedIndex===2?'difference':'normal';
      layer.style.clipPath=wipe?'inset(0 '+(100-pct)+'% 0 0)':'none';
      dialog.querySelector('output').textContent=pct+'%';
    }
    ref.onload=()=>{
      const full=cloth&&ref.naturalWidth===2054&&ref.naturalHeight===2560;
      const [x,y,w,h]=sleeve.crop;
      ref.style.transform=full?'translate('+(-100*x/w)+'%,'+(-100*y/h)+'%) scale('+2054/w+','+2560/h+')':'none';
      layer.hidden=false;
      hint.textContent=(full?'馆照左侧袖部 256 × 512。':'参考图按当前循环对齐。')+'差异图越暗越接近。';
      refresh();
    };
    ref.onerror=()=>{layer.hidden=true;hint.textContent='无法显示参考图，请更换图片。'};
    if(proofs.has(key))ref.src=proofs.get(key);
    picker.onchange=()=>{
      if(!picker.files.length)return;
      if(proofs.has(key))URL.revokeObjectURL(proofs.get(key));
      proofs.set(key,URL.createObjectURL(picker.files[0]));ref.src=proofs.get(key);
    };
    mode.onchange=()=>{slider.value=mode.selectedIndex===2?100:50;refresh()};
    slider.oninput=refresh;
    dialog.querySelector('button').onclick=()=>dialog.close();
    const clean=()=>{URL.revokeObjectURL(model);dialog.remove();signal.removeEventListener('abort',clean)};
    signal.addEventListener('abort',clean,{once:true});
    dialog.onclose=clean;
    host.append(dialog);dialog.showModal();
  }
  function publish(){
    const dialog=document.createElement('dialog');
    dialog.className='xp-drawing-name';
    dialog.innerHTML=`<form><label>公开配方名称<input required maxlength="60"></label><p>图谱中将公开你的昵称与可编辑配方，其他人可以派生。</p><p role="alert" hidden></p><div><button type="button">取消</button><button type="submit">发布到公共图谱</button></div></form>`;
    dialog.querySelector('input').value=name.slice(0,60);
    dialog.querySelector('button').onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    dialog.onsubmit=async e=>{
      e.preventDefault();
      const submit=dialog.querySelector('[type=submit]');
      submit.disabled=true;
      try{
        await request('POST',{name:dialog.querySelector('input').value,payload:parsePattern(recipe),parent:recipe.basedOn});
        dialog.close();flash('已发布到公共图谱');browse(0);
      }catch(err){
        const msg=dialog.querySelector('[role=alert]');
        msg.hidden=false;msg.textContent=err.message;submit.disabled=false;
      }
    };
    host.append(dialog);dialog.showModal();
  }
  const focus=()=>recipe.nodes.find(n=>n.id===selected)||chain(recipe).tile;
  const flash=(text,error=false)=>{notice(text,error);clearTimeout(timer);timer=setTimeout(()=>notice(''),2900)};
  signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
  const current=()=>({name,payload:recipe});
  function load(row,local){
    const next=parsePattern(row.payload);
    if(local&&!shelf.begin(row.id))throw Error('引用素材只能用作纹样来源');
    if(!local&&row.payload.basedOn)shelf.use(saved().find(r=>r.id===row.payload.basedOn));
    output=backgroundDefaults();
    slots.clear();recipe=next;name=row.name;id=local?row.id:null;selected=chain(recipe).plane.id;
    wire=null;source=false;pending=null;past.length=future.length=0;
  }
  function startStudy(key){
    load({payload:newBackground(key),name:motifStudies[key]},false);
    tab='quick';selected=recipe.nodes[0].id;
  }
  function syncStudy(from){
    if(!from||from===recipe.study||!recipe.study)return;
    if(name===motifStudies[from])name=motifStudies[recipe.study];
    if(!id)window.history.replaceState(window.history.state,'','#/experience/sansheng?study='+recipe.study);
  }
  function startStamp(key){
      const payload=packedPreset(),[stamp,pose,tile,out]=payload.nodes;
      stamp.kind=key;delete stamp.detail;
      pose.size=90;tile.rule='p1';tile.aspect=100;tile.period=190;
      Object.assign(out.scope.color,{palette:['#fffaf2','#d90b20','#173862','#d8aa56','#332932']});
      out.scope.fabric.kind='linen';
      const chart=stamps[key].chart;
      if(stamps[key].ink){
        out.scope.color.palette[1]=stamps[key].ink;
        Object.assign(out.scope.fabric,{kind:'paper',amount:0});
      }
      if(chart){
        pose.size=100;
        tile.period=332;
        tile.aspect=Math.round(100*chart.rows.length/(chart.rows[0].length*chart.pitchX*stamps[key].across));
        out.scope.color.palette=[...chart.palette];
        Object.assign(out.scope.fabric,{kind:'paper',amount:0});
      }
      load({payload,name:stamps[stamp.kind].name},false);
      tab='motif';selected=stamp.id;
  }
  try{
    const query=new URLSearchParams(location.hash.split('?')[1]);
    const shared=query.get('recipe');
    const template=!drawing&&!shared&&templateUnit(preset||query.get('stamp'));
    if(!drawing&&(preset==='unit'||template)){
      const label=preset==='by1953-16'?'图版 16 · 红白变格棋盘纹':stamps[preset||query.get('stamp')]?.name||'自制纹样';
      load({name:label,payload:patternFromUnit(template||receivedUnit())},false);
      tab='motif';selected=recipe.nodes[0].id;
    }else if(shared)load(decodeShared(shared),false);
    else if(drawing){
      const row=shelf.list().find(r=>r.id===drawing);
      if(!row)throw Error('找不到该配方');
      load(row,true);
    }else if(Object.hasOwn(motifStudies,query.get('study'))){
      const key=query.get('study');
      const legacy=query.get('palette')===karaori.source&&['1000','1680'].includes(key);
      startStudy(legacy?'I-2027':key);
      if(legacy)syncStudy(key);
    }else if(chartStamps.has(preset)){
      startStamp(chartStamps.get(preset));
    }else if(Object.hasOwn(stamps,canonicalSymbolStamp(query.get('stamp')))){
      startStamp(canonicalSymbolStamp(query.get('stamp')));
    }else if(preset&&Number.isInteger(+preset)&&titles[+preset]){
      load({name:titles[+preset],payload:patternPreset(+preset)},false);
      if(recipe.nodes.some(a=>a.part!==undefined||a.catIndex!==undefined))tab='nodes';
    }
    if(recipe.study)tab='quick';
  }catch(e){flash(e.message,true)}
  function history(before){
    if(JSON.stringify(before)===JSON.stringify(recipe))return;
    past.push(before);if(past.length>70)past.shift();
    future.length=0;updateActions();
  }
  function updateActions(){
    q('.xp-hud h1').title=name;
    q('[data-cmd=undo]').disabled=!past.length;q('[data-cmd=redo]').disabled=!future.length;
  }
  const playback=mountPlayback(host,()=>recipe,signal);
  const stage=mountStage(q('.ss-work'),{read:()=>recipe,background:()=>tab==='quick'?output:null,focus,signal,commit(before){history(before);render(false)},notify:flash,scaleLabel:q('[data-cmd=reset]')});
  const refreshSpacing=mountSpacing(host,()=>recipe,signal,tune);
  function saved(){
    try{return shelf.list()}catch{return []}
  }
  function palettes(){
    return saved().flatMap(r=>{
      const p=r.payload;
      const values=p.schema==='ww-color-set'?p.colors:p.schema==='ww-stripe-palette'?p.stripes?.map(v=>v?.color):null;
      if(!Array.isArray(values)||!values.length||values.some(v=>typeof v!=='string'||!/^#[a-f0-9]{6}$/i.test(v)))return [];
      return values.length<=colorLimit?[[r.name,values,r.id]]:[];
    });
  }
  let overview=false,boardFull=false,details=false,panelOverview=false;
  const fitBoard=new ResizeObserver(([entry])=>{
    if(overview&&entry.target.isConnected)fitSheet(entry.target);
  });
  signal.addEventListener('abort',()=>fitBoard.disconnect(),{once:true});
  function fitSheet(box){
    const sheet=box.firstElementChild;
    sheet.style.zoom=Math.min(1,(box.clientWidth-8)/sheet.offsetWidth,(box.clientHeight-6)/sheet.offsetHeight);
  }
  function dyePicker(root){
    const branches=recipe.nodes.filter(a=>a.op==='pose'&&(a.catIndex!==undefined||a.quad!==undefined||a.scope?.local));
    if(!branches.length)return '';
    return heading('分支染色','点选要改色的副本')+grid(branches.map(a=>{
      const label=['左上','右上','左下','右下'][a.catIndex??a.quad]||a.id;
      return btn('dye',a.id,`<canvas data-preview="${a.id}" width="144" height="144"></canvas>${label}`,a===root,label+' · '+a.id);
    }),'ss-dye-picker');
  }
  function domainView(n){
    const {out}=chain(recipe),root=n.scope?n:out,global=root===out;
    const {color,fabric}=scopeAt(recipe,root.id);
    function field(key,title,value){
      const own=!!root.scope[key];
      const control=global?'':btn('override',key,own?'恢复继承':'单独设置',own);
      const preview=key==='color'?swatches(value.palette):fabrics[value.kind];
      const shuffle=key==='color'?act('shuffle',own?'打乱色卡顺序':'复制到此域并打乱色卡顺序'):'';
      return '<div class="ss-row"><h3>'+title+'</h3>'+control+shuffle+'</div>'+
        (own?inspector({...value,op:key,id:root.id+':'+key},recipe,palettes(),bgPage):
          '<div class="ss-inherited">继承上层 · '+preview+'</div>');
    }
    return dyePicker(root)+(shapeOp(root.op)?localColors(root,recipe):'')+heading('作用域')+'<div class="ss-row">'+[out,...recipe.nodes.filter(a=>a!==out&&a.scope)].map(a=>
      btn('domain',a.id,a===out?'全局':operators[a.op]+' '+a.id,a===root)).join('')+'</div>'+
      '<div class="ss-row">'+btn('tab','nodes','查看节点框')+(global?'':btn('cmd','unscope','解除此域'))+'</div>'+
      field('color','色卡',color)+field('fabric','材质',fabric);
  }
  function groupTools(n,current){
    const expose=['radial','pose','scatter','path'].includes(n.op)?btn('toggle','expose','向组合公开参数',n.expose):'';
    if(!n.folded)return expose;
    const items=recipe.nodes.filter(a=>a.expose&&current.hidden.includes(a.id));
    return `<div class="ss-row"><input aria-label="组合名" placeholder="组合名" maxlength="16" value="${esc(n.label||'')}" data-group-name><button data-cmd="rename">命名</button>${expose}</div>`+
      items.map(a=>heading(operators[a.op],a.id)+range(a,'size','大小',5,a.op==='pose'?200:120)+
        (a.copies?range(a,'copies','份数',2,a.op==='path'?32:12):'')+
        (a.op==='path'?range(a,'endSize','结束大小',5,120):'')+
        (a.angle!==undefined?range(a,'angle','转角',-180,180):'')).join('');
  }
  function nodeView(n){
    if(source)return `<div class="ss-row"><button data-cmd="code">返回连线</button><button data-cmd="apply">应用语法</button></div><textarea spellcheck="false" aria-label="配方语法">${esc(syntax(recipe))}</textarea><output role="alert"></output>`;
    const visible=projection(recipe).nodes,current=visible.find(a=>a.id===n.id);
    const canFold=n.inputs.length&&(shapeOp(n.op)||n.op==='tile'||n.op==='stitch');
    const ops=[['motif','＋ 原型'],['pose','＋ 变换'],['radial','＋ 环列'],['scatter','＋ 布点'],['path','＋ 沿路径'],['stitch','＋ 拼接']];
    return `<div class="ss-row ss-board-tools">
      ${boardFull?act('shrinkBoard','退出全屏白板'):act('expandBoard','全屏白板')}
      <button data-cmd="overview">${overview?'实际大小':'全图'}</button>
      ${boardFull?btn('cmd','details','参数',details):''}
      ${ops.map(([op,label])=>btn('insert',op,label)).join('')}<button data-cmd="code">语法</button></div>
      ${graph(recipe,selected,wire)}
      <div class="ss-board-detail">
      <div class="ss-row ss-links">${current.inputs.map(i=>btn('focus',i,'↑ '+i,false,'上游节点')).join('')}<strong>${esc(n.label||operators[n.op])} ${n.id}</strong>${visible.filter(a=>a.inputs.includes(n.id)).map(a=>btn('focus',a.id,'↓ '+a.id,false,'下游节点')).join('')}</div>
      ${wire?`<div class="ss-hint">${wire} → 点选输入口</div>`:''}
      <div class="ss-row">${n.scope?btn('domain',n.id,n.op==='out'?'全局色卡与材质':'编辑域'):btn('cmd','scope','建立域')}${canFold?btn('cmd','fold',n.folded?'展开组合':'折叠打包',!!n.folded):''}${shapeOp(n.op)?'<button data-insert="reuse" title="共享上游，修改会同步">复用</button><button data-insert="duplicate" title="独立复制整条上游分支">复制</button><button data-cmd="remove">移除</button>':n.op==='stitch'?'<button data-cmd="remove">仅保留首块</button>':''}</div>
      ${shapeOp(n.op)&&n.op!=='motif'?'<div class="ss-row">'+btn('dye',n.id,'局部染色')+btn('quad',n.id,'四格分染',false,'共享一个原型，生成四个可分别改色的副本')+'</div>':''}
      ${groupTools(n,current)}${inspector(n,recipe,palettes(),bgPage)}</div>`;
  }
  function shelfView(rows){
    const local=rows.filter(r=>r.payload?.schema===recipe.schema).flatMap(row=>{
      try{parsePattern(row.payload);return row.material?[]:[row]}catch{return []}
    });
    const sample=(i,title,attr)=>btn(attr,i,`<canvas width="360" height="232" data-sample="${attr}"></canvas>`,attr==='preset'&&name===title,title);
    const published=community.map((r,i)=>`<div>${sample(i,r.name,'derive')}${esc(r.name)}<small>${esc(r.author||'贡献者')}${r.original?' · 源自 '+esc(r.original):''}</small>${r.canRemove?`<button data-recall="${i}">撤回</button>`:''}</div>`);
    return `<div class="ss-row"><button data-cmd="load">载入配方</button><button data-cmd="publish">公开发布</button></div>`+
      heading('布幅与拼接','')+grid(cloths.map(c=>'<figure><a href="#/experience/sansheng?preset='+c.id+'"><img style="width:100%" alt="" src="/assets/research/nmp-oceania/'+c.id+'-1.jpg">'+c.name+'</a></figure>'),'ss-presets')+
      heading('自定义背景','点选编辑')+grid(['1000','1680','I-2027','260','2087',sleeve.source,...Object.keys(byStudy)].map(i=>'<figure>'+sample(i,motifStudies[i],'study')+'<figcaption>'+motifStudies[i]+'</figcaption></figure>'),'ss-presets')+
      heading('排布示例')+grid([`<figure>${sample(titles.indexOf(silkTitle),silkTitle,'preset')}<figcaption>西班牙丝织品<small>团花与双边饰 · 拼接</small></figcaption></figure>`, `<figure>${sample(collection.length,cats.title,'preset')}<figcaption>${cats.title}<small><a href="${sourceUrl(cats)}" target="_blank" rel="noreferrer">${cats.credit} ${icon('external')}</a></small></figcaption></figure>`],'ss-presets')+
      elementLibrary(null)+heading('馆藏复刻','大都会艺术博物馆')+grid(collection.map((s,i)=>
        `<figure>${sample(i,s.title,'preset')}<figcaption><a href="${sourceUrl(s)}" target="_blank" rel="noreferrer" title="${s.cloth} · ${s.part} · ${s.number}">${s.title} ${icon('external')}</a><small>${s.place} · ${s.date}</small></figcaption></figure>`),'ss-presets')+
      (local.length?'<h3>我的配方</h3>'+grid(local.map(r=>`<figure>${sample(r.id,r.name,'local')}<figcaption>${esc(r.name)}</figcaption></figure>`),'ss-presets'):'')+
      `<div class="ss-row"><h3>公共图谱</h3>${page?'<button data-cmd="prev">上一页</button>':''}${more?'<button data-cmd="next">下一页</button>':''}</div>
      ${status?esc(status):grid(published,'ss-presets ss-public')}`;
  }
  function showOriginal(item){
    const fig=q('.ss-original');
    fig.hidden=!item;
    for(const el of q('.ss-credit').querySelectorAll('button')){
      el.setAttribute('aria-pressed',String(el.dataset.original===item?.kind));
      el.querySelector('span').textContent=el.dataset.original===item?.kind?'返回':'原图';
      el.title=el.dataset.original===item?.kind?'返回纹样':'对照参考图';
    }
    if(!item)return;
    const img=fig.querySelector('img');
    img.src='/experience/sansheng/sources/'+(item.image||item.object+'.jpg');
    img.alt=item.cloth+' · '+(item.number||item.title);
    fig.querySelector('figcaption').textContent=item.note?[item.cloth,item.part,item.note].join(' · '):[item.place,item.date,item.cloth,item.part,'The Met Open Access · '+item.number].join(' · ');
  }
  q('.ss-original').onclick=()=>showOriginal(null);
  function render(reset=false){
    playback.close();
    stopRule();
    if(tab==='quick'&&!recipe.study)tab='rules';
    nav.querySelector('[data-tab=quick]').hidden=!recipe.study;
    host.classList.toggle('ss-alpha',tab==='quick'&&output.transparent);
    const previous=document.activeElement;
    const keyboard=body.contains(previous)&&previous.matches('button:focus-visible');
    if(tab==='nodes')selected=projection(recipe).owner.get(selected)??selected;
    const {tile,byId,tiles}=chain(recipe,selected),settings=ruleSettings(tile),d=domain(tile.rule,settings.brick,settings.corners);
    if(!byId.has(selected))selected=tile.id;
    const n=focus(),nodeTab=tab==='nodes'&&!source;
    const mode=tab==='outline'?'edge':(nodeTab||tab==='motif')&&(n.kind==='custom'||n.op==='scatter'||n.op==='path')?'draw':(nodeTab||tab==='motif')&&n.op==='pose'?'pose':'pan';
    stage.setMode(mode,reset);
    host.classList.toggle('collapsed',!tab);
    for(const button of nav.children)button.setAttribute('aria-pressed',String(button.dataset.tab===tab));
    q('.ss-side h2').textContent=tabs[tab]||'';
    q('.ss-current').textContent=tab==='rules'?ruleName(tile.rule)+' · '+(bands.find(([k])=>k===tile.rule)?.[2]||tile.rule):'';
    const refs=[...new Set(instances(recipe).map(({n})=>specimen(n.kind)).filter(Boolean))];
    q('.ss-credit').innerHTML=refs.map(s=>{
      const credit=s.credit||'大都会艺术博物馆 · '+s.number;
      const note=s.note||[s.place,s.date,s.cloth,s.part].join(' · ');
      return `<button data-original="${s.kind}" aria-pressed="false" title="对照参考图">${s.kind==='cat'&&recipe.nodes.some(a=>a.catIndex!==undefined)?cats.title:s.title} · <span>原图</span></button><a href="${sourceUrl(s)}" target="_blank" rel="noreferrer" aria-label="${credit}" title="${note}"><span>${credit}</span>${icon('external')}</a>`;
    }).join('');
    showOriginal(null);
    const locked=mode==='edge'&&d.edges.every(e=>e.locked);
    q('.ss-help').textContent=locked&&!adjustable(d)?'镜轴固定，可编辑内部原型':n.op==='scatter'&&mode==='draw'?'拖动调整位置，右键移除点位':'';
    const detailScroll=q('.ss-board-detail')?.scrollTop;
    const sameNode=q('.ss-node[aria-pressed=true]')?.dataset.focus===selected;
    const scroll=body.scrollTop,g=q('.ss-graph'),graphScroll=g?[g.scrollLeft,g.scrollTop]:null;
    if(tab==='quick')body.innerHTML=backgroundPanel(recipe,output,range,esc);
    if(tab==='rules'){
      body.innerHTML=arrangement(recipe,n,advanced,saved);
      if(n.op==='stitch')q('.ss-current').textContent=n.axis==='z'?'叠加':n.axis==='x'?'左右拼接':'上下拼接';
      else if(tile.single)q('.ss-current').textContent='单枚纹样';
      else if(tile.stagger&&tile.rule==='p1')q('.ss-current').textContent=tile.columns?'隔列错位':'隔行错位';
      else if(byId.get(tile.inputs[0]).op==='radial')q('.ss-current').textContent='环排';
      const panel=body.querySelector('.ss-advanced');
      if(panel)panel.ontoggle=()=>{
        if(!panel.isConnected)return;
        advanced=panel.open;strip.hidden=!advanced;
        if(advanced)ruleCaption(panel.querySelector('[data-rule][aria-pressed=true]'));
      };
      if(body.querySelector('.ss-stack'))previewNodes(body,recipe);
    }
    if(tab==='outline')body.innerHTML=`${tile.stagger&&tile.rule==='p1'?'<div class="ss-hint">编辑顶点或曲边会切回无缝平铺。</div>':''}${d.band?'':heading('基砖',d.ih?'IH '+d.ih:tile.rule)+
      '<div class="ss-hint">'+(adjustable(d)?'拖动方块，关联顶点与边会同步移动。':'当前对称约束固定了砖形。')+(locked?'镜轴边固定。':'拖动圆点调整曲边。')+'</div>'+
      '<div class="ss-row"><button data-tab="rules">选择基砖</button>'+
      (settings.corners?'<button data-cmd="reset-corners">还原顶点</button>':'')+
      (settings.gapX||settings.gapY?'<button data-cmd="close-gaps">间距归零，无缝拼接</button>':'')+'</div>'}
      <div class="ss-row">${btn('curve','smooth','曲线',curve)}${btn('curve','sharp','折线',!curve)}<button data-cmd="pop">撤回一点</button><button data-cmd="clear">清空</button></div>
      ${range(tile,'line','边线',0,12,.5)}
      ${tile.edges.map((k,i)=>`<div class="ss-row"><strong>${i+1}</strong>${btn('smooth',i,k.smooth?'曲线':'折线',k.smooth)}<button data-drop="${i}">删除</button></div>`).join('')}`;
    if(tab==='outline'&&locked)body.querySelector('[data-curve]').parentElement.hidden=true;
    if(tab==='motif'){
      const shapes=recipe.nodes.filter(a=>a.op==='motif'||a.op==='scatter'||a.op==='path'||a.op==='radial'||(a.op==='pose'&&byId.get(a.inputs[0]).op==='motif')||n===a);
      body.innerHTML=`<div class="ss-row ss-pieces">${shapes.map(a=>{
        const leaf=a.op==='pose'?byId.get(a.inputs[0]):a;
        const label=leaf.kind==='unit'?'自制单元':a.catIndex!==undefined?['左上猫','右上猫','左下猫','右下猫'][a.catIndex]:partNames(leaf.kind)?.[leaf.part]||motifs[leaf.kind]||operators[a.op];
        return btn('focus',a.id,(a.op==='pose'?'↗ ':'')+label,n===a,operators[a.op]+' · '+a.id);
      }).join('')}</div>
      ${inspector(n,recipe,[])}<div class="ss-row"><button data-insert="motif">＋ 原型</button><button data-insert="pose">＋ 变换</button><button data-insert="radial">＋ 环列</button><button data-insert="scatter">＋ 布点</button><button data-insert="path">＋ 沿路径</button></div>`;
    }
    if(tab==='color'){body.innerHTML=domainView(n);previewNodes(body,recipe)}
    fitBoard.disconnect();
    host.classList.toggle('ss-board-full',boardFull&&nodeTab);
    host.classList.toggle('ss-board-details',boardFull&&nodeTab&&details);
    if(tab==='nodes')body.innerHTML=nodeView(n);
    if((tab==='motif'||tab==='nodes'&&!source)&&['radial','path','scatter'].includes(n.op)){
      const local=localPanel(n,recipe,slots.get(n.id)??-1);
      const anchor=body.querySelector('.ss-pieces')||body.querySelector('[data-tune="'+n.id+'"]')?.closest('.ss-range');
      if(anchor)anchor.insertAdjacentHTML(tab==='motif'?'afterend':'beforebegin',local);
    }
    if(tab==='motif'&&['2087',sleeve.source].includes(recipe.study)){
      const cloth=recipe.study===sleeve.source;
      const url=cloth?sleeve.url:'https://bg-patterns.com/?p=2087';
      const label=cloth?'LACMA · '+sleeve.source:'BG-patterns · 2087';
      const note=cloth?'大正时期单衣。馆照左侧袖部取色，穿用者未详。材质栏可调整经向错位与细条。未实测纱数。':'构图第一轮通过。另取<a href="'+school.url+'" target="_blank" rel="noreferrer">实践女学校校衣图 5</a>袖部明暗两色。照片分辨率不足以复原校衣细纹。原站五套颜色在配色栏。';
      body.insertAdjacentHTML('afterbegin','<p class="ss-hint"><a href="'+url+'" target="_blank" rel="noreferrer">'+label+' ↗</a>　'+note+'</p>'+
        '<div class="ss-row">'+btn('compare-arrow',1,'叠合检验')+btn('study',cloth?'2087':sleeve.source,cloth?'打开错列箭羽试样':'打开大正单衣试样')+'</div>');
    }else if(tab==='motif'&&byStudy[recipe.study]){
      body.insertAdjacentHTML('afterbegin','<p class="ss-hint"><a href="#/asset/WW-PAT-JP">日本服装纹样索引</a>　'+motifStudies[recipe.study]+' · 一审试样</p><div class="ss-row">'+btn('compare-arrow',1,'叠合检验')+'</div>');
    }else if(tab==='motif'&&recipe.study){
      const tnm=recipe.study==='I-2027';
      const target=tnm?karaori.source+'?section=palette':recipe.study==='260'?'WW-PAT-PLUM-JP':'WW-PAT-KAGOME';
      const derive=recipe.study==='1680'&&n.kind==='interlace'&&n.lines===3&&chain(recipe).tile.inputs[0]===n.id;
      body.insertAdjacentHTML('afterbegin','<p class="ss-hint"><a href="#/asset/'+target+'" target="_blank" rel="noopener">'+motifStudies[recipe.study]+' ↗</a>　'+
        (tnm?'东博 I-2027 · 背面底纹推定':'BG-patterns · '+recipe.study)+'</p>'+
        (derive?'<div class="ss-row"><button data-karaori="1">推导唐织单宽带 · I-2027</button></div>':''));

    }
    for(const slider of body.querySelectorAll('input[type=range][data-key=copies]')){
      const max=copyLimit(recipe,byId.get(slider.dataset.tune));
      for(const input of slider.parentElement.querySelectorAll('input'))input.max=max;
      const node=byId.get(slider.dataset.tune);
      const discs=node.op==='radial'&&byId.get(node.inputs[0])?.kind==='disc';
      slider.parentElement.firstElementChild.textContent=(discs?'片数':node.op==='radial'?'边数':'份数')+' ≤ '+max;
    }
    if(body.querySelector('[data-spacing]'))refreshSpacing();
    const local=tab==='library'?saved():[];
    if(tab==='library')body.innerHTML=shelfView(local);
    if(!tab)body.innerHTML='';
    strip.hidden=tab!=='rules'||!advanced||n.op==='stitch';
    if(!strip.hidden)ruleCaption(body.querySelector('[data-rule][aria-pressed=true]'));
    for(const el of body.querySelectorAll('[data-ink-color]'))el.style.backgroundColor=el.dataset.inkColor;
    for(const el of body.querySelectorAll('[data-sample]')){
      const b=el.parentElement.dataset;
      const demo=b.study?newBackground(b.study):b.preset!==undefined?patternPreset(+b.preset):b.derive!==undefined?parsePattern(community[+b.derive].payload):parsePattern(local.find(r=>r.id===b.local).payload);
      const spec=layout(demo),ctx=el.getContext('2d'),canvas=tileCanvas(spec,Math.min(1,360/spec.width));
      const pat=ctx.createPattern(canvas,'repeat'),size=spec.d.band?Math.min(184,el.height*spec.width/spec.stride/spec.height):161;
      if(spec.tile.single){
        const scale=Math.min(el.width/canvas.width,el.height/canvas.height)*.92;
        ctx.fillStyle=spec.color.palette[0];ctx.fillRect(0,0,el.width,el.height);
        ctx.drawImage(canvas,(el.width-canvas.width*scale)/2,(el.height-canvas.height*scale)/2,canvas.width*scale,canvas.height*scale);
        continue;
      }
      pat.setTransform(new DOMMatrix().scale(size*spec.stride/canvas.width,size*spec.height*spec.stride/spec.width/canvas.height));
      const height=spec.d.band?size*spec.height*spec.stride/spec.width:el.height;
      ctx.translate(0,(el.height-height)/2);ctx.fillStyle=pat;ctx.fillRect(0,0,el.width,height);
    }
    for(const elem of body.querySelectorAll('[data-pos]')){
      const [x,y]=elem.dataset.pos.split(',');elem.style.left=x+'px';elem.style.top=y+'px';
    }
    if(q('.ss-graph')){
      if(wire)markPorts(wire);
      previewNodes(body,recipe);
      const box=q('.ss-graph'),active=box.querySelector('.ss-node[aria-pressed=true]').parentElement;
      if(overview){
        fitSheet(box);
        fitBoard.observe(box);
      }
      box.scrollLeft=graphScroll?.[0]??active.offsetLeft-box.clientWidth/2;
      box.scrollTop=graphScroll?.[1]??active.offsetTop-box.clientHeight/2;
      if(active.offsetLeft<box.scrollLeft+56||active.offsetLeft>box.scrollLeft+box.clientWidth-56)box.scrollLeft=active.offsetLeft-box.clientWidth/2;
      if(active.offsetTop<box.scrollTop+39||active.offsetTop>box.scrollTop+box.clientHeight-39)box.scrollTop=active.offsetTop-box.clientHeight/2;
    }
    if(detailScroll&&sameNode&&q('.ss-board-detail'))q('.ss-board-detail').scrollTop=detailScroll;
    body.scrollTop=last===tab&&(tab!=='motif'||!reset)?scroll:0;last=tab;
    if(keyboard){
      const same=[...body.querySelectorAll('button')].find(el=>Object.keys(previous.dataset).every(key=>el.dataset[key]===previous.dataset[key]));
      same?.focus({preventScroll:true});
    }
    updateActions();
  }
  function tune(input,finish){
    playback.close();
    const [id,field,slot]=input.dataset.tune.split(':');
    const target=recipe.nodes.find(n=>n.id===id);
    const {key,inkslot}=input.dataset;
    const local=slot!==undefined;
    const n=local?target:field?target.scope[field]:target;
    const isSetting=n.op==='tile'&&Object.hasOwn(ruleDefaults,key);
    if(inkslot===undefined&&input.type!=='color'&&(!input.checkValidity()||!Number.isFinite(input.valueAsNumber))){
      if(finish){
        input.value=local?input.parentElement.querySelector('input[type=range]').value:isSetting?ruleSettings(n)[key]:n[key];
        if(pending){history(pending);pending=null}
      }
      return;
    }
    pending??=structuredClone(recipe);
    if(local){
      n[field]??={};n[field][slot]??={};
      n[field][slot][key]=key==='color'?input.value:input.valueAsNumber;
      for(const el of input.parentElement.querySelectorAll('input'))if(el!==input)el.value=input.value;
    }else if(inkslot!==undefined)(field?n.palette:n.scope.local)[inkslot]=input.value;
    else{
      if(isSetting){
        n.settings??={};
        n.settings[n.rule]={...ruleSettings(n),[key]:input.valueAsNumber};
      }else n[key]=input.valueAsNumber;
      if(key==='cycle'&&n.cycle>1&&!n.step&&domain(chain(recipe,id).tile.rule).group.length===1){
        n.step=1;
        for(const el of body.querySelectorAll('[data-key=step]'))el.value=1;
      }
      for(const el of input.parentElement.querySelectorAll('input'))if(el!==input)el.value=input.value;
    }
    if(!q('.ss-original').hidden)showOriginal(null);
    if(tab==='quick'&&inkslot!==undefined){
      const hex=q('[data-hex="'+inkslot+'"]');
      if(hex&&document.activeElement!==hex)hex.value=input.value;
    }
    stage.refresh();
    if(n.op==='tile')refreshSpacing();
    if(tab==='nodes'&&finish&&q('.ss-graph'))previewNodes(body,recipe);
    if(finish){
      if(key==='copies'){
        try{parsePattern(recipe)}catch(error){
          recipe=pending;pending=null;render();flash(error.message,true);return;
        }
      }
      history(pending);pending=null;
      if(key==='copies'&&Object.keys(n.overrides||{}).some(i=>+i>=n.copies))flash('被隐藏的副本已保留，增加份数即可恢复');
      if(field==='feathers'||n.kind==='arrow'){
        const opened=[...body.querySelectorAll('details[open] [data-invert-arrow]')].map(b=>b.dataset.invertArrow);
        render();
        for(const i of opened)body.querySelector('[data-invert-arrow="'+i+'"]')?.closest('details')?.setAttribute('open','');
      }else if(local||inkslot!==undefined||key==='lines'||key==='copies'||key==='stagger')render();
      else if(tab==='rules'&&body.querySelector('.ss-stack'))previewNodes(body,recipe);
    }
  }
  function edit(next,id){
    const before=recipe;recipe=next;selected=id??selected;wire=null;history(before);render(true);
  }
  function undo(redo=false){
    const stack=redo?future:past;
    if(!stack.length)return;
    const from=recipe.study;
    (redo?past:future).push(recipe);recipe=stack.pop();
    syncStudy(from);
    if(tab==='motif'&&!shapeOp(focus().op))selected=recipe.nodes.find(n=>n.op==='motif').id;
    source=false;wire=null;render(true);
  }
  function save(){
    nameDrawing(root,signal,name,title=>{
      const old=saved().find(r=>r.id===id&&r.name===title);
      const row=shelf.put({id:old?.id,name:title,kind:'drawing',payload:parsePattern(recipe)});
      name=title;id=row.id;
      historyRoute();updateActions();flash('已存入抽屉');if(tab==='library')render();
    });
  }
  function historyRoute(){
    const hash='#/experience/sansheng'+(id?'?drawing='+encodeURIComponent(id):'');
    window.history.replaceState(window.history.state,'',hash);
  }
  async function command(cmd,key='points'){
    const {tile}=chain(recipe,selected),n=focus();
    if(cmd==='edit-unit'){
      const target=n.op==='pose'?recipe.nodes.find(a=>a.id===n.inputs[0]):n;
      if(target?.kind!=='unit')return;
      return reviseUnit(target.unit,signal,value=>{
        const next=structuredClone(recipe);
        next.nodes.find(a=>a.id===target.id).unit=value;
        const before=recipe;recipe=parsePattern(next);history(before);render(false);
      });
    }
    if(cmd==='plus'||cmd==='minus'||cmd==='reset')showOriginal(null);
    if(cmd==='plus'||cmd==='minus'||cmd==='reset')return stage.zoom(cmd==='plus'?1.25:cmd==='minus'?.8:0);
    if(cmd==='fit'){tab='outline';selected=tile.id;return render(true)}
    if(cmd==='undo'||cmd==='redo')return undo(cmd==='redo');
    if(cmd==='expandBoard'||cmd==='shrinkBoard'){
      boardFull=cmd==='expandBoard';
      if(boardFull)panelOverview=overview;
      overview=boardFull||panelOverview;
      details=false;
      render();
      q(boardFull?'[data-cmd=shrinkBoard]':'[data-cmd=expandBoard]').focus({preventScroll:true});
      return;
    }
    if(cmd==='details'){details=!details;return render()}
    if(cmd==='overview'){overview=!overview;return render()}
    if(cmd==='code'){source=!source;wire=null;return render()}
    if(cmd==='apply'){
      try{
        const next=compile(q('.ss-body textarea').value);
        if(recipe.basedOn)next.basedOn=recipe.basedOn;
        if(recipe.study)next.study=recipe.study;
        source=false;edit(next);
      }catch(e){q('.ss-body output').textContent=e.message}
      return;
    }
    if(cmd==='scope'||cmd==='unscope'){
      const next=structuredClone(recipe),root=next.nodes.find(a=>a.id===selected);
      if(root.op==='out')return;
      if(cmd==='scope')root.scope={};
      else delete root.scope;
      tab='nodes';return edit(parsePattern(next),root.id);
    }
    if(cmd==='rename'){
      const next=structuredClone(recipe),group=next.nodes.find(a=>a.id===selected);
      const label=q('[data-group-name]').value.trim();
      if(label)group.label=label;else delete group.label;
      return edit(parsePattern(next),selected);
    }
    if(cmd==='fold'){
      const next=structuredClone(recipe),group=next.nodes.find(a=>a.id===selected);
      if(group.folded)delete group.folded;else group.folded=true;
      return edit(parsePattern(next),selected);
    }
    if(cmd==='reset-spacing'){
      const v=tile.settings?.[tile.rule];
      if(!v||(!v.gapX&&!v.gapY))return;
      const before=structuredClone(recipe);
      v.gapX=0;v.gapY=0;
      history(before);return render();
    }
    if(cmd==='reset-corners'||cmd==='close-gaps'){
      const before=structuredClone(recipe),v=tile.settings[tile.rule];
      if(cmd==='reset-corners')delete v.corners;
      else v.gapX=v.gapY=0;
      history(before);return render(true);
    }
    if(cmd==='reset-rule'){
      const before=structuredClone(recipe);
      if(tile.settings){
        const {gapX,gapY,brick,corners}=ruleSettings(tile);
        if(gapX||gapY||brick||corners)tile.settings[tile.rule]={...ruleDefaults,gapX,gapY,...(corners?{corners}:{}),...(brick?{brick}:{})};
        else delete tile.settings[tile.rule];
        if(!Object.keys(tile.settings).length)delete tile.settings;
      }
      history(before);return render();
    }
    if(cmd==='split'){
      const next=splitMotif(recipe,n.id);
      tab='nodes';return edit(next,n.id);
    }
    if(cmd==='remove')return edit(...removeNode(recipe,selected));
    if(cmd==='save')return save();
    if(cmd==='publish')return publish();
    if(cmd==='prev'||cmd==='next')return browse(page+(cmd==='prev'?-1:1));
    if(cmd==='download'){showFiles(fileMenu.hidden);return}
    if(cmd==='load')return q('[data-file]').click();
    if(cmd==='json')return download(name+'.node.json',packRecipe(current()));
    if(cmd==='svg')return download(name+'.svg',patternSvg(recipe),'image/svg+xml');
    if(cmd==='png'){
      const canvas=tileCanvas(layout(recipe),3);
      canvas.toBlob(blob=>{
        if(!blob)return flash('无法生成图像',true);
        const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
      });return;
    }
    if(cmd==='share'){
      const encoded=sharedRecipe(packRecipe(current()));
      if(encoded.length>48000)return flash('配方较大，请导出 JSON 分享',true);
      const url=location.href.split('#')[0]+'#/experience/sansheng?recipe='+encoded;
      try{await navigator.clipboard.writeText(url);flash('配方链接已复制，可独立另存')}
      catch{prompt('复制配方链接',url)}
      return;
    }
    const before=structuredClone(recipe);
    if(cmd==='shuffle'){
      const {color}=scopeAt(recipe,n.id),palette=[...color.palette];
      if(new Set(palette).size===1)return flash('色卡中的颜色相同');
      for(let i=palette.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [palette[i],palette[j]]=[palette[j],palette[i]];
      }
      if(palette.every((c,i)=>c===color.palette[i]))palette.push(palette.shift());
      n.scope.color={...color,palette};
    }
    if(cmd==='clear')tile.edges=[];
    if(cmd==='pop')tile.edges.pop();
    if(cmd==='swap')n.inputs.reverse();
    if(cmd==='add-point'&&n.op==='scatter'){
      if(n.points.length>=32)throw Error('最多 32 个点位');
      const next=structuredClone(recipe);
      next.nodes.find(a=>a.id===n.id).points.push([0,0]);
      return edit(parsePattern(next),n.id);
    }
    if(cmd==='add-point'&&n[key].length<32){
      const distances=n[key].map(([x,y],i)=>Math.hypot(x-n[key][(i+1)%n[key].length][0],y-n[key][(i+1)%n[key].length][1]));
      const i=distances.indexOf(Math.max(...distances)),j=(i+1)%n[key].length;
      n[key].splice(i+1,0,n[key][i].map((v,k)=>(v+n[key][j][k])/2));
    }
    if(cmd==='less-point'&&n[key].length>(n.op==='scatter'?1:3))removePoint(n,key,n[key].length-1);
    history(before);render();
  }
  function change(b){
    const action=b.dataset,n=focus(),{tile}=chain(recipe,selected);
    if(action.cmd!=='download')showFiles(false);
    if(action.cmd==='play'){showOriginal(null);return playback.open()}
    playback.close();
    if(action.image){
      const type=action.image;
      if(!output.repeat){
        for(const k of ['width','height']){
          const input=q('[data-output='+k+']');
          if(!input.value||!input.reportValidity())return flash('请填写 1 到 4096 像素的宽和高',true);
        }
      }
      const image=backgroundImage(recipe,output),filename=name+'-'+image.width+'x'+image.height+'.'+type;
      image.toBlob(blob=>{
        if(!blob)return flash('无法生成图像',true);
        const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
      },type==='jpg'?'image/jpeg':'image/png',.95);
      return;
    }
    if(action.rotate!==undefined){
      [output.width,output.height]=[output.height,output.width];return render();
    }
    if(action.fresh!==undefined){
      output=backgroundDefaults();
      return edit(newBackground(recipe.study),'n0');
    }
    if(action.flowerInk!==undefined){
      const before=structuredClone(recipe),{color}=chain(recipe);
      color.palette.push(color.palette[1]);
      const flower=recipe.nodes.find(n=>n.kind==='asanoha');
      if(!flower.blossom)flower.blossom=4;
      history(before);return render();
    }
    if(action.random!==undefined||action.scheme!==undefined){
      const before=structuredClone(recipe),{color}=chain(recipe);
      color.palette=action.random!==undefined?randomPalette(color.palette.length):[...color.presets[+action.scheme].palette];
      history(before);return render();
    }
    if(action.original)return showOriginal(b.getAttribute('aria-pressed')==='true'?null:specimen(action.original));
    if(action.cmd)return command(action.cmd,action.points);
    if(!host.contains(b)&&!nav.contains(b))return;
    if(action.quad){
      const [next,id]=fourColors(recipe,n.id);
      tab='color';edit(next,id);return;
    }
    if(action.dye){
      const before=structuredClone(recipe),branch=recipe.nodes.find(a=>a.id===action.dye);
      branch.scope??={};
      branch.scope.local??=[...(catCopies[branch.catIndex]?.local||[0,1,2,3,4])];
      history(before);selected=branch.id;tab='color';wire=null;source=false;
      render(true);body.scrollTop=0;return;
    }
    if(action.domain){
      selected=action.domain;tab='color';wire=null;source=false;return render(true);
    }
    if(action.override){
      const before=structuredClone(recipe),key=action.override;
      if(n.scope[key])delete n.scope[key];
      else n.scope[key]=structuredClone(scopeAt(recipe,n.id)[key]);
      history(before);return render();
    }
    if(action.tab){
      if(tab==='outline'&&action.tab==='rules')advanced=true;
      tab=tab===action.tab?'':action.tab;source=false;wire=null;
      if(tab==='motif'&&!shapeOp(n.op))selected=instances(recipe,null,tile.inputs[0])[0].n.id;
      if(tab==='outline'||tab==='rules'&&n.op!=='stitch')selected=tile.id;
      if(tab==='library')browse(0);
      if(tab==='color')selected=chain(recipe).out.id;
      return render(true);
    }
    if(action.replacePlane){
      const choice=body.querySelector('.ss-replace select').value;
      if(!choice)return flash('请先选择替换纹样');
      if(choice.startsWith('local-'))shelf.use(saved().find(r=>r.id===choice.slice(6)));
      const drawing=choice.startsWith('local-')?saved().find(r=>r.id===choice.slice(6))?.payload:patternPreset(+choice);
      return edit(...replacePlane(recipe,tile.id,drawing));
    }
    if(action.component){
      tab='nodes';source=false;overview=false;wire=null;selected=action.component;details=true;
      if(recipe.nodes.some(a=>a.infill&&a.inputs[1]===selected)&&tile.single){
        const before=structuredClone(recipe);
        delete tile.single;history(before);
      }
      return render(true);
    }
    if(action.single||action.continuous){
      const before=structuredClone(recipe);
      if(action.single){tile.single=true;delete tile.stagger}
      else delete tile.single;
      history(before);return render(true);
    }
    if(action.layout){
      const mode=action.layout;
      const next=mode.length===1?composePlane(recipe,mode):arrange(recipe,tile.id,mode);
      advanced=false;edit(...next);body.scrollTop=0;return;
    }
    if(action.unring){
      const [next]=removeNode(recipe,action.unring);
      return edit(next,tile.id);
    }
    if(action.editSource){
      tab='motif';selected=instances(recipe,null,tile.inputs[0])[0].n.id;return render(true);
    }
    if(action.layerColor){
      const before=structuredClone(recipe);
      tile.scope=structuredClone(scopeAt(recipe,tile.id));history(before);
      selected=tile.id;tab='color';return render(true);
    }
    if(action.focus){
      overview=false;selected=action.focus;wire=null;render(true);
      if(tab==='rules')body.scrollTop=0;
      return;
    }
    if(action.out){wire=wire===action.out?null:action.out;return render()}
    if(action.in){
      if(wire)return edit(setWire(recipe,wire,action.in,+action.slot),action.in);
      selected=recipe.nodes.find(a=>a.id===action.in).inputs[+action.slot];return render();
    }
    if(action.insert){
      const next=insert(recipe,n.id,action.insert);
      if(boardFull&&tab==='nodes')details=true;
      return edit(...next);
    }
    if(action.recall!==undefined){
      const row=community[+action.recall];
      if(confirm('撤回公开配方「'+row.name+'」？'))return request('DELETE',{id:row.id}).then(()=>browse(0));
      return;
    }
    if(action.derive!==undefined){
      const row=community[+action.derive];
      load({name:(row.name+' · 派生').slice(0,100),payload:{...row.payload,basedOn:row.id}},false);
      historyRoute();tab='nodes';flash('已打开独立副本');return render(true);
    }
    if(action.local){load(saved().find(r=>r.id===action.local),true);historyRoute();tab='rules';return render(true)}
    if(action.compareArrow)return compareArrow();
    if(action.karaori){
      const parent=recipe;
      recipe=deriveKaraori(parent);
      syncStudy(parent.study);history(parent);
      selected=recipe.nodes.find(a=>a.kind==='interlace').id;
      flash('每股合为一条宽带，转为竖向排列。撤销可返回三色带。');
      return render(true);
    }
    if(action.study){
      startStudy(action.study);
      window.history.replaceState(window.history.state,'','#/experience/sansheng?study='+action.study);
      return render(true);
    }
    if(action.instance!==undefined){slots.set(n.id,+action.instance);return render()}
    if(action.startStamp){
      startStamp(action.startStamp);
      historyRoute();return render(true);
    }
    if(action.preset!==undefined){
      load({payload:patternPreset(+action.preset),name:titles[+action.preset]},false);
      if(recipe.nodes.some(a=>a.part!==undefined||a.catIndex!==undefined))tab='nodes';
      historyRoute();return render(true);
    }
    const before=structuredClone(recipe);
    if(action.brick!==undefined&&+action.brick!==(ruleSettings(tile).brick||0)){
      tile.settings??={};tile.settings[tile.rule]={...ruleSettings(tile),brick:+action.brick};
      delete tile.settings[tile.rule].corners;
      tile.edges=[];
    }
    if(action.rule||action.brick!==undefined){delete tile.stagger;delete tile.single}
    if(action.rule&&action.rule!==tile.rule){
      const {period,aspect,line}=tile;
      tile.settings??={};
      tile.settings[tile.rule]={...ruleSettings(tile),period,aspect,line};
      tile.rule=action.rule;tile.edges=[];
      const saved=tile.settings[tile.rule];
      tile.period=saved?.period??period;
      tile.line=saved?.line??line;
      tile.aspect=saved?.aspect??(domain(tile.rule).band?65:100);
    }
    if(action.face){
      const [id,mode]=action.face.split('-');
      recipe.nodes.find(a=>a.id===id).fixed=mode==='fixed';
    }
    if(action.shift)tile.columns=action.shift==='column';
    if(action.amount)tile.stagger=+action.amount;
    if(action.overlap!==undefined)n.overlap=Number(action.overlap);
    if(action.invertArrow!==undefined||action.resetArrow!==undefined){
      const i=action.invertArrow??action.resetArrow;
      n.feathers??={};
      if(action.resetArrow!==undefined)delete n.feathers[i];
      else{
        const item=n.feathers[i]??={};
        if(item.invert)delete item.invert;
        else item.invert=1;
        if(!Object.keys(item).length)delete n.feathers[i];
      }
      if(!Object.keys(n.feathers).length)delete n.feathers;
    }
    if(action.showAxis!==undefined){
      const i=+action.showAxis,hidden=n.hiddenAxes??[];
      if(hidden.length===2&&!hidden.includes(i))return flash('至少保留一个方向');
      n.hiddenAxes=hidden.includes(i)?hidden.filter(a=>a!==i):[...hidden,i];
      if(!n.hiddenAxes.length)delete n.hiddenAxes;
    }
    if(action.crossing!==undefined){
      const i=+action.crossing,list=n.flips||[];
      n.flips=action.crossing==='clear'?[]:list.includes(i)?list.filter(j=>j!==i):[...list,i];
      if(!n.flips.length)delete n.flips;
    }
    if(action.lane){
      const [i,ink]=action.lane.split('-').map(Number);
      n.stripes??={};
      if(ink){n.stripes[i]??={};n.stripes[i].ink=ink}else delete n.stripes[i];
      if(!Object.keys(n.stripes).length)delete n.stripes;
    }
    if(action.inherit&&n.overrides){
      const [i,key]=action.inherit.split('-');
      if(key==='all')delete n.overrides[i];
      else if(n.overrides[i]){
        delete n.overrides[i][key];
        if(!Object.keys(n.overrides[i]).length)delete n.overrides[i];
      }
      if(!Object.keys(n.overrides).length)delete n.overrides;
    }
    if(action.toggle)n[action.toggle]=!n[action.toggle];
    if(action.combine){
      if(action.combine==='none'){delete n.combine;delete n.inner;delete n.roundInner}
      else{
        n.combine=action.combine;
        n.inner??=[[-.4,-.4],[.4,-.4],[.4,.4],[-.4,.4]];
        n.roundInner??=true;
      }
    }
    if(action.stamp==='red'){
      n.scope??={};n.scope.local??=[0,1,2,3,4];const inks=stamps[n.kind]?.chart?.palette.slice(1)??[stampInk(n.kind)];
      n.scope.local.splice(1,inks.length,...inks);
    }
    if(stamps[n.kind]&&n.scope?.local&&(action.stamp==='palette'||action.ink||action.motif&&action.motif!==n.kind&&n.scope.local[1]===stampInk(n.kind))){
      const count=(stamps[n.kind].chart?.palette.length??2)-1;
      for(let i=1;i<=count;i++)n.scope.local[i]=i;
      if(n.scope.local.every((v,i)=>v===i))delete n.scope.local;
      if(!Object.keys(n.scope).length)delete n.scope;
    }
    if(action.motif&&action.motif!==n.kind){
      delete n.combine;delete n.inner;delete n.roundInner;delete n.smooth;
      for(const key of [...Object.keys(bandDefaults),...Object.keys(arrowDefaults),'sleeve','feathers',...Object.keys(petalDefaults),'stripes','flips','hiddenAxes','core','rim'])delete n[key];
      n.kind=action.motif;delete n.part;
      Object.assign(n,defaults(n.kind));
      if(n.kind==='arrow')Object.assign(n,arrowDefaults,{sleeve:false});
      if(n.kind==='interlace')Object.assign(n,bandDefaults);
      if(n.kind==='curl')Object.assign(n,petalDefaults);
      if(n.kind==='disc')n.rim=12;
      if(n.kind==='core')n.core=12;
      if(specimen(n.kind))n.detail=100;
      else delete n.detail;
      if(n.kind==='cats'||n.kind==='vine'){
        try{recipe=splitMotif(recipe,n.id)}catch(error){recipe=before;throw error}
        tab='nodes';wire=null;
      }
    }
    if(action.part==='all')delete n.part;
    else if(action.part!==undefined)n.part=+action.part;
    if(action.axis)n.axis=action.axis;
    if(action.frame)n.frame=!n.frame;
    if(action.ink)n.ink=+action.ink;
    if(action.flip)n.flip=!n.flip;
    if(action.slot){
      const [i,value]=action.slot.split('-').map(Number);
      n.scope.local[i]=value;
    }
    if(action.remap){
      if(action.remap==='toggle'&&n.scope.local)delete n.scope.local;
      else{
        const cat=instances(recipe,null,n.id).every(a=>a.n.kind==='cat');
        n.scope.local=cat?[...catCopies[n.catIndex??0].local]:[0,1,2,3,4];
      }
    }
    const paint=scopeAt(recipe,n.id).color;
    if(action.alternate){
      paint.alternate=!paint.alternate;
      if(paint.alternate&&paint.cycle===1)paint.cycle=2;
      if(paint.alternate&&domain(tile.rule).group.length===1&&!paint.step)paint.step=1;
    }
    if(action.fabric)n.scope.fabric.kind=action.fabric;
    if(action.restore){
      const item=specimen(action.restore);
      Object.assign(paint,{palette:[...item.palette],cycle:1,step:0,alternate:false});
      if(n.op==='out'&&item.kind==='cat')for(const a of recipe.nodes)if(a.catIndex!==undefined&&a.scope)a.scope.local=[...catCopies[a.catIndex].local];
      for(const a of recipe.nodes)if(a.op==='motif'&&a.kind===item.kind&&(n.op==='out'||n===a)&&scopeAt(recipe,a.id).color===paint)a.ink=1;
    }
    if(action.shelfPalette){
      const found=palettes().find(([,p,id])=>id===action.shelfPalette);
      if(found){paint.palette=found[1];shelf.use(saved().find(r=>r.id===found[2]))}
    }
    if(action.palette)paint.palette=action.palette.split(',');
    if(action.bgColor){
      const card=bgCard(action.bgColor);
      if(!card)return;
      paint.palette=[...card.palette];
      selectedCard={card,paint,palette:paint.palette};
    }
    if(action.card==='add'){
      if(paint.palette.length>=colorLimit)return flash('这张色卡已满');
      paint.palette.push(paint.palette.at(-1)==='#ffffff'?'#000000':'#ffffff');
    }
    if(action.card==='less'&&paint.palette.length>1)paint.palette.pop();
    if(action.card==='save'){
      const cards=paint.presets??=[];
      if(cards.length>=64)return flash('预设已满');
      if(cards.some(c=>c.palette.join()===paint.palette.join()))return flash('已保存这组颜色');
      let i=1;while(cards.some(c=>c.name==='自定 '+i))i++;
      const picked=selectedCard?.paint===paint&&selectedCard.palette===paint.palette&&selectedCard.card.palette.join()===paint.palette.join();
      cards.push(picked?selectedCard.card:{name:'自定 '+i,palette:[...paint.palette]});
    }
    if(action.chooseCard!==undefined)paint.palette=[...paint.presets[+action.chooseCard].palette];
    if(action.removeCard!==undefined)paint.presets.splice(+action.removeCard,1);
    if(action.curve){curve=action.curve==='smooth';stage.smooth(curve)}
    if(action.drop!==undefined)tile.edges.splice(+action.drop,1);
    if(action.smooth!==undefined){const knot=tile.edges[+action.smooth];knot.smooth=!knot.smooth}
    history(before);render(!!(action.rule||action.motif||action.brick));
  }
  const fail=e=>flash(e.message,true);
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||(!host.contains(b)&&!hud.contains(b))){showFiles(false);return}
    try{change(b)?.catch?.(fail)}catch(error){fail(error)}
  },{signal});
  const currentRule=q('.ss-current');
  const strip=q('.ss-steps');
  let playing=null,stop;
  function ruleCaption(button){
    currentRule.textContent=button.getAttribute('aria-label');
    const steps=ruleSteps(button.dataset.rule),groups=[];
    steps.forEach((label,i)=>{
      const prev=groups.at(-1);
      if(prev?.label===label)prev.end=i;
      else groups.push({label,start:i,end:i});
    });
    strip.innerHTML=groups.map(({label,start,end})=>
      `<span>${label}${start===end?'':' ×'+(end-start+1)}</span>`
    ).join('<i aria-hidden="true">→</i>');
    let last=-1;
    return index=>{
      if(index===last)return;
      last=index;
      groups.forEach(({start,end},i)=>{
        strip.children[2*i].classList.toggle('on',index>=start&&index<=end);
      });
    };
  }
  function stopRule(){
    stop?.();stop=null;playing=null;
  }
  signal.addEventListener('abort',stopRule,{once:true});
  function hintRule(e){
    const b=e.target.closest('[data-rule]');
    if(!b||!body.contains(b)||b.contains(e.relatedTarget))return;
    if(e.type==='focusin'||e.type==='pointerover'){
      if(b===playing)return;
      stopRule();playing=b;
      stop=playRule(b.querySelector('svg'),ruleCaption(b));
    }else if(b===playing){
      stopRule();
      ruleCaption(body.querySelector('[data-rule][aria-pressed=true]'));
    }
  }
  for(const event of ['focusin','focusout','pointerover','pointerout'])body.addEventListener(event,hintRule,{signal});
  let pan=null;
  host.addEventListener('pointerdown',e=>{
    const box=e.target.closest('.ss-graph');
    if(!box||e.target.closest('button')||e.pointerType!=='mouse'||e.button!==0)return;
    pan={box,x:e.clientX+box.scrollLeft,y:e.clientY+box.scrollTop};
    box.setPointerCapture(e.pointerId);
  },{signal});
  host.addEventListener('pointermove',e=>{
    if(!pan)return;
    pan.box.scrollLeft=pan.x-e.clientX;pan.box.scrollTop=pan.y-e.clientY;
  },{signal});
  host.addEventListener('lostpointercapture',()=>{pan=null},{signal});
  function markPorts(from){
    for(const input of body.querySelectorAll('[data-in]')){
      delete input.dataset.compatible;
      if(!from){
        const target=recipe.nodes.find(a=>a.id===input.dataset.in);
        input.title='输入 · '+target.inputs[+input.dataset.slot];continue;
      }
      const {in:to,slot}=input.dataset;
      try{
        setWire(recipe,from,to,+slot);
        input.dataset.compatible='yes';input.title='可连接 · '+from+' → '+to;
      }catch(error){
        input.dataset.compatible='no';input.title=error.message;
      }
    }
  }
  let portDrag=null;
  host.addEventListener('pointerdown',e=>{
    if(!e.target.dataset.out)return;
    markPorts(e.target.dataset.out);
    portDrag={id:e.target.dataset.out,x:e.clientX,y:e.clientY};
    e.target.setPointerCapture(e.pointerId);
  },{signal});
  host.addEventListener('pointermove',e=>{
    if(!portDrag)return;
    const box=q('.ss-graph svg'),r=box.getBoundingClientRect();
    let line=box.querySelector('.ss-draft');
    if(!line){line=document.createElementNS('http://www.w3.org/2000/svg','path');line.setAttribute('class','ss-draft');line.setAttribute('marker-end','url(#ss-arrow)');box.append(line)}
    const scale=box.width.baseVal.value/r.width;
    line.setAttribute('d',`M${(portDrag.x-r.left)*scale} ${(portDrag.y-r.top)*scale} L${(e.clientX-r.left)*scale} ${(e.clientY-r.top)*scale}`);
  },{signal});
  const release=e=>{
    if(!portDrag)return;
    const start=portDrag;portDrag=null;q('.ss-draft')?.remove();markPorts(wire);
    const dest=document.elementFromPoint(e.clientX,e.clientY)?.dataset;
    if(e.type==='pointerup'&&dest?.in){
      try{edit(setWire(recipe,start.id,dest.in,+dest.slot),dest.in)}catch(error){fail(error)}
    }
  };
  host.addEventListener('pointerup',release,{signal});
  host.addEventListener('pointercancel',release,{signal});
  for(const type of ['input','change'])host.addEventListener(type,async e=>{
    const input=e.target;
    if(input.matches('[data-design]')){
      if(type!=='change'||input.value===recipe.study)return;
      const key=input.value;
      drafts.set(recipe.study,{payload:recipe,name,id,output});
      const prior=drafts.get(key);
      if(prior){
        load(prior,false);id=prior.id;output=prior.output;selected=recipe.nodes[0].id;
      }else startStudy(key);
      if(id)historyRoute();
      else window.history.replaceState(window.history.state,'','#/experience/sansheng?study='+key);
      return render(true);
    }
    if(input.matches('[data-output]')){
      const k=input.dataset.output;
      if(input.type==='checkbox'){
        output[k]=input.checked;return render();
      }
      if(!input.value||!input.validity.valid){
        if(type==='change')input.value=output[k];
        return;
      }
      output[k]=input.valueAsNumber;
      if(k==='opacity'){
        for(const el of body.querySelectorAll('[data-output=opacity]'))if(el!==input)el.value=input.value;
        stage.refresh();
      }
      return;
    }
    if(input.matches('[data-hex]')){
      const ink=q('[data-inkslot="'+input.dataset.hex+'"]'),value=input.value.trim().replace(/^#/,'');
      if(/^[0-9a-f]{6}$/i.test(value)){
        ink.value='#'+value;
        return tune(ink,type==='change');
      }
      if(type==='change'){
        input.value=ink.value;
        if(pending){history(pending);pending=null}
        flash('请输入六位颜色值，例如 #386693',true);
      }
      return;
    }
    if(type==='change'&&input.matches('[data-bg-page]')){
      bgPage=input.value;
      render();
      body.querySelector('[data-bg-page]')?.focus({preventScroll:true});
      return;
    }
    if(input.matches('[data-tune],[data-inkslot]'))return tune(input,type==='change');
    if(type!=='change'||!input.matches('[data-file]'))return;
    const file=input.files[0];input.value='';
    if(!file)return;
    try{
      if(file.size>65536)throw Error('配方文件过大');
      const obj=JSON.parse(await file.text());
      if(signal.aborted)return;
      load(obj.model==='workshop'?unpackRecipe(obj):{payload:obj,name:file.name.slice(0,90)},false);
      historyRoute();tab='rules';render(true);
    }catch(error){fail(error)}
  },{signal});
  window.addEventListener('keydown',e=>{
    if(document.querySelector('.mu-return[open]'))return;
    if(e.key==='Escape'&&!q('.ss-film').hidden)return playback.close();
    if(root.querySelector('dialog[open]'))return;
    if(e.key==='Escape'&&host.classList.contains('ss-board-full')&&!wire&&fileMenu.hidden)return command('shrinkBoard');
    if(e.target.matches('textarea,input'))return;
    if(e.key==='Escape'&&!q('.ss-original').hidden)return showOriginal(null);
    if(e.key==='Escape'){wire=null;source=false;showFiles(false);render();return}
    const k=e.key.toLowerCase();
    if(!(e.metaKey||e.ctrlKey)||!['z','y','s'].includes(k))return;
    e.preventDefault();if(k==='s')save();else undo(k==='y'||e.shiftKey);
  },{signal});
  render(true);
}
