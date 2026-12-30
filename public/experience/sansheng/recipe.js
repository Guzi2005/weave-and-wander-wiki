import {parseUnit} from '../pattern/unit.js';
import {patterns,byStudy,defaults,parameters,warpFields} from './japanese.js';
import {arrowDefaults,sleeveDefaults,sleeve,school} from './arrow.js';
import {bandDefaults,petalDefaults} from './interlace.js';
import {colorLimit,readPalette,readPresets,studyColors} from './palettes.js';
import {validCorners} from './corners.js';
import {types} from './isohedral-data.js';
import {canonicalSymbolStamp} from './by-symbols.js';
import {motifStamps as stamps} from './stamps.js';
import {catCopies,presets,specimen,singleCat,parts,atoms,dotSites} from './collection.js';
import {domain,rules,bricks} from './symmetry.js';

export const colors=[
  ['青花','#f7efd8','#214979','#5c96b1','#c4954f','#132c50'],
  ['榴花','#193f42','#d36143','#e8b65b','#f3e2b9','#43887a'],
  ['胭脂','#551f39','#e27576','#efb465','#ffebbf','#a54050'],
  ['春水','#eee8cc','#31746a','#e6a15f','#b24a33','#173c3b'],
  ['靛蓝','#182041','#48719c','#a8c9d4','#faebca','#b44b44']
];
export const motifs={...Object.fromEntries(presets.map(s=>[s.kind,s.title])),[singleCat.kind]:singleCat.title,bud:'石榴',leaf:'卷叶',diamond:'菱花',star:'八芒',petal:'水滴',cross:'十字',custom:'自绘',arrow:'矢絣',interlace:'三向穿插',curl:'旋瓣',disc:'圆片',core:'圆心',...Object.fromEntries(Object.entries(stamps).map(([k,v])=>[k,v.name]))};
export const fabrics={paper:'平涂',linen:'亚麻',silk:'绸缎',twill:'斜纹'};
for(const [kind,[,label]] of Object.entries(patterns))motifs[kind]=label;
export const operators={motif:'原型',pose:'变换',radial:'环列',scatter:'布点',path:'沿路径',merge:'叠合',tile:'连续',stitch:'拼接',out:'成品'};
export const ports={motif:[],pose:['shape'],radial:['shape'],scatter:['shape'],path:['shape'],merge:['shape','shape'],tile:['shape'],stitch:['plane','plane'],out:['plane']};
const output={motif:'shape',pose:'shape',radial:'shape',scatter:'shape',path:'shape',merge:'shape',tile:'plane',stitch:'plane',out:'result'};
export function makeNode(op,id,inputs=[]){
  const values={
    motif:{kind:'bud',ink:1,points:[[-.72,.68],[-.68,-.42],[.34,-.9],[.84,.42],[0,.18]]},
    path:{copies:7,size:12,endSize:12,angle:0,follow:true,alternate:false,points:[[-.8,0],[-.35,-.94],[.35,.94],[.8,0]]},
    scatter:{size:24,points:[[-.5,-.5],[.5,-.5],[0,.5]]},
    pose:{x:0,y:0,size:100,angle:0,flip:false},
    radial:{copies:5,distance:54,size:39,angle:0},merge:{},
    stitch:{axis:'y',ratio:60,repeatA:1,repeatB:2,frame:false,period:420,aspect:100},
    tile:{rule:'p4',period:228,aspect:100,edges:[],line:2},
    out:{scope:{color:{palette:colors[1].slice(1),cycle:1,step:0,alternate:false},
      fabric:{kind:'linen',amount:26,grain:3}}}
  };
  return {id,op,inputs,...values[op]};
}
export function partNames(kind){
  if(atoms[kind])return [...parts[kind],...atoms[kind].map(([name])=>name)];
  return parts[kind]||({arrow:['奇列轴带','偶列轴带','左羽','右羽'],bud:['石榴','双叶','花冠','叶脉'],leaf:['卷叶','叶脉','侧叶'],
    diamond:['外菱','内菱','星芒','花心'],star:['外星','内星','星芒','花心'],
    petal:['水滴','内瓣','花心'],cross:['外框','内框','中心']})[kind];
}
export function appendNode(recipe,op,inputs=[],props={}){
  let i=0;
  while(recipe.nodes.some(n=>n.id==='n'+i))i++;
  const n={...makeNode(op,'n'+i,inputs),...props};
  recipe.nodes.push(n);
  return n;
}
// One shared source and four independently addressable dye domains.
export function fourColors(recipe,id){
  const copy=structuredClone(recipe),root=copy.nodes.find(n=>n.id===id);
  requireValue(root&&shapeOp(root.op),'请选择纹样元素');
  const parents=copy.nodes.filter(n=>n.inputs.includes(id)),cat=root.kind==='cat';
  const branches=catCopies.map(({x,y,local},i)=>appendNode(copy,'pose',[id],{
    x,y,size:49,flip:y>0,scope:{local:cat?[...local]:[0,...[0,1,2,3].map(k=>1+(i+k)%4)]},
    ...(cat?{catIndex:i}:{quad:i})
  }).id);
  const merge=(a,b)=>appendNode(copy,'merge',[a,b]).id;
  const group=merge(merge(branches[0],branches[1]),merge(branches[2],branches[3]));
  if(root.scope){
    copy.nodes.find(n=>n.id===group).scope=root.scope;delete root.scope;
  }
  for(const n of parents)n.inputs=n.inputs.map(k=>k===id?group:k);
  return [parsePattern(copy),branches[0]];
}
export function splitMotif(recipe,id){
  const copy=structuredClone(recipe),root=copy.nodes.find(n=>n.id===id);
  const names=partNames(root.kind);
  if(root.op!=='motif'||!names||root.part!==undefined)throw Error('请选择完整原型');
  if(root.kind==='cats'){
    root.kind='cat';
    return fourColors(copy,id)[0];
  }
  function leaf(part,op='pose',props={}){
    const node=appendNode(copy,'motif');
    Object.assign(node,structuredClone(root),{id:node.id,part});delete node.scope;
    return appendNode(copy,op,[node.id],props).id;
  }
  const ring=(part,copies,angle,distance=0)=>leaf(part,'radial',{copies,distance,size:100,angle});
  let leaves;
  switch(root.kind){
    case 'vine':{
      // Compose one complete flower before placing any neighbouring flowers.
      const name=(key,label)=>{copy.nodes.find(n=>n.id===key).label=label;return key};
      const reflect=(key,label)=>name(merge([key,appendNode(copy,'pose',[key],{flip:true}).id]),label);
      const turn=(key,label)=>name(merge([key,appendNode(copy,'pose',[key],{angle:180}).id]),label);
      const quarter=name(merge([5,6,7,8,9].map(part=>leaf(part))),'卷草一隅');
      const scroll=turn(reflect(quarter,'对生卷草'),'四向卷草');
      const flower=name(merge([scroll,leaf(10)]),'卷草团花');
      const edge=leaf(2,'path',{copies:10,size:100,endSize:100,oddSize:90,follow:false,
        points:[[.05,.95],[.35,.65],[.65,.35],[.95,.05]],label:'大小联珠'});
      const border=turn(reflect(edge,'下半珠链'),'联珠菱格');
      const tips=leaf(11,'radial',{copies:4,size:100,distance:84,label:'四方间花'});
      const diamond=name(merge([flower,merge([border,tips])]),'单枚菱花');
      const corners=appendNode(copy,'scatter',[flower],{size:100,points:[[-1,-1],[1,-1],[-1,1],[1,1]],label:'四角填花'});
      leaves=[diamond,corners.id];
      break;
    }
    case 'dots':
      leaves=[ring(2,4,0),ring(3,4,45),leaf(4),leaf(5,'scatter',{size:100,points:structuredClone(dotSites)})];
      break;
    case 'almond':
      leaves=[ring(3,2,45,57),ring(4,2,135,57),leaf(1),leaf(2)];
      break;
    case 'steps':
      leaves=[leaf(0),...[74,55,48,32,17].map((size,i)=>
        leaf([4,3,4,5,3][i],'pose',{size})),leaf(2)];
      break;
    default:leaves=names.map((_,part)=>leaf(part));
  }
  function merge(ids){
    if(ids.length===1)return ids[0];
    const mid=Math.ceil(ids.length/2);
    return appendNode(copy,'merge',[merge(ids.slice(0,mid)),merge(ids.slice(mid))]).id;
  }
  const result=merge(leaves);
  copy.nodes=copy.nodes.filter(n=>n!==root);
  const merged=copy.nodes.find(n=>n.id===result);
  merged.id=id;
  if(root.kind==='vine'){
    merged.label='菱格卷草';merged.infill=true;
    // Only change the output mode when this is the entire drawing.
    const {plane,byId}=chain(copy);
    if(plane.op==='tile'&&plane.rule==='p1'&&(plane.inputs[0]===id||
        byId.get(plane.inputs[0]).op==='pose'&&byId.get(plane.inputs[0]).inputs[0]===id))plane.single=true;
  }
  if(root.scope)merged.scope=root.scope;
  return parsePattern(copy);
}
export const silkTitle='西班牙丝织品 · 团花与双边饰';
export const motifStudies={'1000':'籠目 · 五线带','1680':'籠目 · 三色带','I-2027':'籠目 · 唐织单宽带','260':'捻梅 · 错列散花','2087':'矢絣 · 错列箭羽',[sleeve.source]:'矢絣 · 大正单衣袖纹'};
for(const [key,label] of Object.values(patterns))motifStudies[key]=label;
export function deriveKaraori(parent){
  const r=parsePattern(parent);
  const {tile,out}=chain(r);
  const band=r.nodes.find(n=>n.id===tile.inputs[0]);
  if(r.study!=='1680'||band?.kind!=='interlace'||band.lines!==3)throw Error('请从三色带的三向穿插原型推导');
  r.study='I-2027';
  // One band spans about 4 pixels between centres 16 pixels apart.
  // The interlace generator's pitch is 100√3 units.
  Object.assign(band,{lines:1,coverage:100,bandWidth:43,vertical:true,ink:1});
  delete band.stripes;
  delete band.hiddenAxes;
  tile.aspect=57.75;
  const cards=studyColors(r.study);
  out.scope.color={...out.scope.color,palette:[...cards[0].palette],presets:cards,cycle:1,step:0,alternate:false};
  for(const node of [tile,band])if(node.scope)delete node.scope.color;
  return parsePattern(r);
}
export function studyRecipe(id){
  const study=String(id);
  if(!Object.hasOwn(motifStudies,study))throw Error('找不到试做配方');
  if(study==='I-2027')return deriveKaraori(studyRecipe('1680'));
  const r={schema:'ww-tessellation',version:1,study,nodes:[]};
  const plum=study==='260',tricolor=study==='1680';
  const cloth=study===sleeve.source,arrow=study==='2087'||cloth;
  let source;
  const kind=byStudy[study];
  if(kind){
    source=appendNode(r,'motif',[],{kind,...defaults(kind)});
  }else if(arrow){
    source=appendNode(r,'motif',[],{kind:'arrow',sleeve:cloth,...(cloth?sleeveDefaults:arrowDefaults)});
  }else if(plum){
    const disc=appendNode(r,'motif',[],{kind:'disc',rim:12});
    const ring=appendNode(r,'radial',[disc.id],{copies:5,angle:-2,distance:30,size:32,overlap:1});
    const core=appendNode(r,'motif',[],{kind:'core',core:0,ink:2});
    source=appendNode(r,'merge',[ring.id,core.id],{label:'单花'});
  }else{
    source=appendNode(r,'motif',[],{kind:'interlace',...bandDefaults,...(tricolor?{
      lines:3,coverage:100,bandWidth:37,reverse:true,
      stripes:{1:{weight:200,ink:2},2:{ink:3}}
    }:{})});
  }
  const tile=appendNode(r,'tile',[source.id],{period:128,aspect:cloth?200:arrow?68.75:plum?100:222/128*100,rule:'p1',line:0,
    ...(plum?{stagger:50,settings:{p1:{...ruleDefaults,gapY:-50}}}:{})});
  const out=appendNode(r,'out',[tile.id]);
  out.scope.fabric={kind:'paper',amount:0,grain:3};
  if(kind)tile.aspect=patterns[kind][2]*100/128;
  if(arrow)Object.assign(out.scope.fabric,{ends:128,kasuri:cloth?9:5,ribs:cloth?32:16});
  const cards=studyColors(study);
  if(study==='2087')cards.unshift({source:school.source,name:school.name,palette:[...school.palette]});
  Object.assign(out.scope.color,{palette:[...cards[0].palette],presets:cards});
  return parsePattern(r);
}
export function silkPreset(){
  const r=packedPreset(presets.findIndex(s=>s.kind==='medallion'));
  const {tile,out}=chain(r);
  const border=appendNode(r,'motif',[],{kind:'octagon',detail:100});
  const band=appendNode(r,'tile',[border.id],{rule:'f1',period:250,aspect:50,line:0});
  const petal=appendNode(r,'motif',[],{kind:'petal',part:0,ink:4});
  const rosette=appendNode(r,'radial',[petal.id],{copies:4,distance:46,size:48,angle:45});
  const trim=appendNode(r,'tile',[rosette.id],{rule:'f1',period:60,aspect:50,line:0});
  const edging=appendNode(r,'stitch',[band.id,trim.id],{ratio:74,repeatA:2,repeatB:8,aspect:42});
  const panel=appendNode(r,'stitch',[tile.id,edging.id],{period:480,aspect:81,ratio:50,repeatA:2,repeatB:1,frame:true});
  out.inputs=[panel.id];
  return splitMotif(splitMotif(r,'n0'),border.id);
}
export function patternPreset(index=0){
  if(index===presets.length)return silkPreset();
  const recipe=packedPreset(index);
  return splitMotif(recipe,'n0');
}
export function patternFromUnit(input){
  const unit=parseUnit(input),p=packedPreset();
  const [stamp,pose,tile,out]=p.nodes;
  const aspect=Math.min(2,Math.max(.35,unit.h/unit.w));
  Object.assign(stamp,{kind:'unit',unit,unitAspect:aspect});
  Object.assign(pose,{size:100,x:0,y:0,angle:0,flip:false});
  Object.assign(tile,{rule:'p1',period:240,aspect:aspect*100,line:0});
  out.scope.color.palette=[...unit.colors,'#111111','#eeeeee'];
  if(unit.transparent)out.scope.color.palette[0]='#ffffff';
  Object.assign(out.scope.fabric,{kind:'paper',amount:0});
  return parsePattern(p);
}
export function packedPreset(index=0){
  const nodes=[],add=(op,inputs,params)=>nodes.push({...makeNode(op,'n'+nodes.length,inputs),...params});
  const {rule='p1',kind,period,aspect=100,palette,cloth}=presets[index];
  add('motif',[],{kind,detail:100});
  add('pose',['n0'],{});
  add('tile',['n1'],{rule,period,aspect,line:0});
  add('out',['n2'],{});
  const {color,fabric}=nodes.at(-1).scope;
  color.palette=[...palette];
  Object.assign(fabric,{kind:cloth==='丝织残片'?'twill':'linen',amount:18,grain:2});
  return {schema:'ww-tessellation',version:1,nodes};
}
export const titles=[...presets.map(s=>s.title),silkTitle];
export function chain(recipe,selected){
  const byId=new Map(recipe.nodes.map(n=>[n.id,n]));
  const out=recipe.nodes.find(n=>n.op==='out'),{color,fabric}=out.scope,plane=byId.get(out.inputs[0]);
  const tiles=[];
  function collect(n){
    if(n.op==='tile'){tiles.push(n);return}
    n.inputs.forEach(i=>collect(byId.get(i)));
  }
  collect(plane);
  const contains=n=>n.id===selected||n.inputs.some(i=>contains(byId.get(i)));
  const tile=selected&&tiles.find(contains)||tiles[0];
  return {byId,out,fabric,color,tile,tiles,plane};
}
// A shared node previews only properties common to all its consumers.
// Rendering follows each actual path, so two uses may inherit different styles.
export function scopeAt(recipe,id){
  const {out,byId}=chain(recipe),cache=new Map();
  function visit(n){
    if(cache.has(n))return cache.get(n);
    const parents=recipe.nodes.filter(p=>p.inputs.includes(n.id)).map(visit);
    const result={...out.scope};
    for(const key of ['color','fabric']){
      if(n.scope?.[key])result[key]=n.scope[key];
      else if(parents.length&&parents.every(p=>p[key]===parents[0][key]))result[key]=parents[0][key];
    }
    cache.set(n,result);
    return result;
  }
  return visit(byId.get(id)||out);
}
function requireValue(ok,reason='配方参数超出范围'){
  if(!ok)throw Error(reason);
}
function num(value,lo,hi,integer=false){
  requireValue(Number.isFinite(value)&&value>=lo&&value<=hi&&(!integer||Number.isInteger(value)));
  return value;
}
const bit=v=>{requireValue(typeof v==='boolean');return v};
const ident=v=>{requireValue(typeof v==='string'&&/^[a-z][a-z0-9_]{0,19}$/.test(v),'节点编号无效');return v};
export const ruleDefaults={gapX:0,gapY:0,scale:100,x:0,y:0,angle:0,mirrorInk:0,turnInk:0};
export function ruleSettings(tile){
  return {...ruleDefaults,...tile.settings?.[tile.rule]};
}
function readScope(raw){
  requireValue(raw&&typeof raw==='object'&&!Array.isArray(raw),'域属性无效');
  const scope={};
  if(raw.color!==undefined){
    const {palette,cycle,step,alternate}=raw.color||{};
    scope.color={palette:readPalette(palette),cycle:num(cycle,1,4,true),step:num(step,0,3,true),alternate:bit(alternate)};
    if(raw.color.presets!==undefined)scope.color.presets=readPresets(raw.color.presets);
  }
  if(raw.fabric!==undefined){
    const {kind,amount,grain}=raw.fabric||{};
    requireValue(typeof kind==='string'&&Object.hasOwn(fabrics,kind));
    scope.fabric={kind,amount:num(amount,0,100),grain:num(grain,1,8,true)};
    for(const [key,,low,high] of warpFields)if(raw.fabric[key]!==undefined)scope.fabric[key]=num(raw.fabric[key],low,high,true);
  }
  return scope;
}
// A reduction in copy count only hides slots. Deleting a scatter point
// actually removes its slot and reindexes the remaining anchors.
export function removePoint(n,key,i){
  n[key].splice(i,1);
  if(n.op==='scatter'&&n.overrides){
    n.overrides=Object.fromEntries(Object.entries(n.overrides)
      .filter(([slot])=>+slot!==i).map(([slot,v])=>[+slot>i?+slot-1:+slot,v]));
    if(!Object.keys(n.overrides).length)delete n.overrides;
  }
}
function sparse(raw,max,spec){
  requireValue(raw&&typeof raw==='object'&&!Array.isArray(raw),'局部参数无效');
  const result={};
  for(const [slot,row] of Object.entries(raw)){
    requireValue(/^(0|[1-9][0-9]?)$/.test(slot)&&+slot<max&&row&&typeof row==='object'&&!Array.isArray(row),'副本编号无效');
    const item={};
    for(const [key,value] of Object.entries(row)){
      if(key==='color'&&spec.color){
        requireValue(typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value),'局部色值无效');
        item.color=value;
      }else{
        requireValue(Object.hasOwn(spec,key)&&Array.isArray(spec[key]),'未知的局部属性');
        item[key]=num(value,...spec[key],true);
      }
    }
    if(Object.keys(item).length)result[slot]=item;
  }
  return result;
}
function readNode(raw){
  requireValue(raw&&Object.hasOwn(ports,raw.op)&&typeof raw.op==='string','未识别的节点');
  const {op}=raw;
  requireValue(Array.isArray(raw.inputs)&&raw.inputs.length===ports[op].length,'节点缺少输入');
  const n={id:ident(raw.id),op,inputs:raw.inputs.map(ident)};
  if(raw.scope!==undefined)n.scope=readScope(raw.scope);
  const remap=raw.local??raw.scope?.local;
  if(remap!==undefined){
    requireValue(shapeOp(op)&&Array.isArray(remap)&&remap.length>0&&remap.length<=colorLimit,'局部色位无效');
    n.scope??={};
    n.scope.local=remap.map(c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c)?c:num(c,0,colorLimit-1,true));
  }
  if(op==='out')requireValue(n.scope?.color&&n.scope.fabric,'全局域需要色卡和材质');
  if(raw.folded!==undefined){
    requireValue(n.inputs.length && ['shape','plane'].includes(output[op]));
    n.folded=bit(raw.folded);
  }
  if(raw.expose!==undefined){
    requireValue(['radial','pose','scatter','path'].includes(op));
    n.expose=bit(raw.expose);
  }
  if(raw.label!==undefined){
    requireValue(n.inputs.length&&typeof raw.label==='string'&&/^[\p{L}\p{N} _·-]{1,16}$/u.test(raw.label),'组合名限 16 个字，请使用文字、数字或短横线');
    n.label=raw.label;
  }
  const take=(key,lo,hi,int)=>n[key]=num(raw[key],lo,hi,int);
  if(raw.overrides!==undefined){
    requireValue(['radial','path','scatter'].includes(op));
    n.overrides=sparse(raw.overrides,op==='radial'?12:32,{
      x:[-100,100],y:[-100,100],turn:[-180,180],scale:[10,200],stretch:[30,180],color:true,
      twist:[-36,36],curve:[28,68]
    });
  }
  switch(op){
    case 'motif':
      requireValue(typeof raw.kind==='string'&&(Object.hasOwn(motifs,canonicalSymbolStamp(raw.kind))||raw.kind==='unit'||raw.kind==='flag'));
      if(raw.kind==='unit'){
        n.unit=parseUnit(raw.unit);
        n.unitAspect=num(raw.unitAspect,0.35,2);
      }
      if(raw.kind==='custom'){
        if(raw.smooth!==undefined)n.smooth=bit(raw.smooth);
        if(raw.combine){
          requireValue(['union','intersect','cut','xor'].includes(raw.combine)&&Array.isArray(raw.inner)&&raw.inner.length>=3&&raw.inner.length<=32);
          n.combine=raw.combine;n.roundInner=bit(raw.roundInner);
          n.inner=raw.inner.map(p=>[num(p[0],-1,1),num(p[1],-1,1)]);
        }
      }
      n.kind=canonicalSymbolStamp(raw.kind);take('ink',1,colorLimit-1,true);
      for(const [key,,low,high,v] of parameters(n.kind))n[key]=num(raw[key]??v,low,high,true);
      if(n.kind==='arrow'){
        n.sleeve=bit(raw.sleeve??false);
        const p={...(n.sleeve?sleeveDefaults:arrowDefaults),...raw};
        n.shaft=num(p.shaft,0,80);n.spread=num(p.spread,10,100);
        n.phase=num(p.phase,0,100);n.shift=num(p.shift,0,100);n.slant=num(p.slant,0,48);
        if(raw.feathers)n.feathers=sparse(raw.feathers,n.sleeve?2:4,{phase:[0,100],invert:[0,1],spread:[10,100]});
      }
      if(n.kind==='interlace'){
        const b={...bandDefaults,...raw};
        if(raw.vertical!==undefined)n.vertical=bit(raw.vertical);
        n.lines=num(b.lines,1,9,true);n.coverage=num(b.coverage,8,100,true);
        n.bandWidth=num(b.bandWidth,6,45,true);n.reverse=bit(b.reverse);n.offset=num(b.offset,-50,50,true);
        if(raw.stripes!==undefined)n.stripes=sparse(raw.stripes,9,{weight:[20,300],ink:[1,colorLimit-1]});
        if(raw.hiddenAxes!==undefined){
          requireValue(Array.isArray(raw.hiddenAxes)&&raw.hiddenAxes.length<3);
          n.hiddenAxes=[...new Set(raw.hiddenAxes.map(i=>num(i,0,2,true)))];
        }
        if(raw.flips!==undefined){
          requireValue(Array.isArray(raw.flips)&&raw.flips.length<=6);
          n.flips=[...new Set(raw.flips.map(i=>num(i,0,5,true)))];
        }
      }
      if(n.kind==='curl'){
        const p={...petalDefaults,...raw};
        n.twist=num(p.twist,-36,36,true);n.curve=num(p.curve,28,68,true);
        n.outline=num(p.outline,0,32,true);
      }
      if(n.kind==='disc')n.rim=num(raw.rim??12,0,35,true);
      if(n.kind==='core')n.core=num(raw.core??12,0,38,true);
      if(raw.part!==undefined)take('part',0,(partNames(n.kind)?.length||0)-1,true);
      if(specimen(n.kind))n.detail=num(raw.detail??100,65,120,true);
      requireValue(Array.isArray(raw.points)&&raw.points.length>=3&&raw.points.length<=32);
      n.points=raw.points.map(p=>[num(p[0],-1,1),num(p[1],-1,1)]);break;
    case 'path':
      if(raw.oddSize!==undefined)take('oddSize',20,150,true);
      take('copies',2,32,true);take('endSize',5,120);take('angle',-180,180);
      n.follow=bit(raw.follow);n.alternate=bit(raw.alternate);
      requireValue(Array.isArray(raw.points)&&raw.points.length===4,'路径需要两个端点与两个控制点');
      // fall through to common normalized coordinates
    case 'scatter':
      take('size',5,120);
      requireValue(Array.isArray(raw.points)&&raw.points.length>=1&&raw.points.length<=32);
      n.points=raw.points.map(p=>[num(p[0],-1,1),num(p[1],-1,1)]);break;
    case 'pose':
      if(raw.quad!==undefined)take('quad',0,3,true);
      if(raw.catIndex!==undefined)take('catIndex',0,3,true);
      take('x',-100,100);take('y',-100,100);take('size',5,200);take('angle',-180,180);n.flip=bit(raw.flip);break;
    case 'radial':
      if(raw.overlap!==undefined)take('overlap',-1,1,true);
      if(raw.outer!==undefined)n.outer=bit(raw.outer);
      if(raw.fixed!==undefined)n.fixed=bit(raw.fixed);
      take('copies',2,12,true);take('distance',0,100);take('size',5,120);take('angle',-180,180);break;
    case 'stitch':
      requireValue(['x','y','z'].includes(raw.axis));
      if(raw.opacity!==undefined)take('opacity',0,100,true);
      if(raw.muted!==undefined)n.muted=bit(raw.muted);
      n.axis=raw.axis;n.frame=bit(raw.frame);
      take('period',48,512,true);take('aspect',35,200,true);take('ratio',10,90,true);
      take('repeatA',1,12,true);take('repeatB',1,12,true);break;
    case 'merge':
      if(raw.infill!==undefined)n.infill=bit(raw.infill);
      break;
    case 'tile': {
      if(raw.single!==undefined)n.single=bit(raw.single);
      requireValue(rules.some(([id])=>id===raw.rule),'未知的连续方式');
      n.rule=raw.rule;take('period',48,512,true);take('aspect',35,200);take('line',0,12);
      if(raw.stagger!==undefined)take('stagger',-100,100,true);
      if(raw.columns!==undefined)n.columns=bit(raw.columns);
      if(raw.settings!==undefined){
        requireValue(raw.settings && typeof raw.settings==='object'&&!Array.isArray(raw.settings));
        n.settings={};
        for(const [id,v] of Object.entries(raw.settings)){
          requireValue(rules.some(([key])=>key===id)&&v&&typeof v==='object');
          n.settings[id]={gapX:num(v.gapX??0,-40,150,true),gapY:num(v.gapY??0,-90,150,true),
            scale:num(v.scale,10,160),x:num(v.x,-100,100),y:num(v.y,-100,100),
            angle:num(v.angle,-180,180),mirrorInk:num(v.mirrorInk,0,3,true),turnInk:num(v.turnInk,0,3,true)};
          if(v.brick!==undefined){
            const brick=num(v.brick,0,193,true);
            requireValue(brick<=(bricks[id]?.length||0)||types[brick-100]?.rule===id,'未知的基砖');
            n.settings[id].brick=brick;
          }
          if(v.corners!==undefined){
            const key=domain(id,v.brick).cornerKey;
            requireValue(key!==undefined&&validCorners(key,v.corners),'顶点不符合基砖的对称约束');
            n.settings[id].corners=[...v.corners];
          }
          if(v.period!==undefined)Object.assign(n.settings[id],{
            period:num(v.period,48,512,true),aspect:num(v.aspect,35,200),line:num(v.line,0,12)
          });
        }
      }
      const shape=domain(n.rule,n.settings?.[n.rule]?.brick,n.settings?.[n.rule]?.corners);
      requireValue(Array.isArray(raw.edges)&&raw.edges.length<=32,'轮廓控制点过多');
      n.edges=raw.edges.map(k=>{
        const edge=num(k.edge,0,shape.edges.length-1,true),e=shape.edges[edge];
        requireValue(!e.locked,'镜轴必须保持直线');
        return {edge,t:num(k.t,.04,e.sym||e.pair===edge?.46:.96),bend:num(k.bend,e.pair<0?0:-.5,.5),smooth:bit(k.smooth)};
      });break;
    }
  }
  return n;
}
// The graph is data only. Bound expansion even when several branches reuse a source.
// Counts downstream of a repeat are affine in its copy count, even with shared inputs.
// Count shared branches once per use. A flower with several independent
// leaves needs a larger total budget than a single recursively copied leaf.
function expansionLimit(nodes,target){
  const map=new Map(nodes.map(n=>[n.id,n])),memo=new Map();
  let max=target?.op==='radial'?12:32;
  function count(n){
    if(memo.has(n))return memo.get(n);
    const counts=new Map();
    if(n.op==='motif')counts.set(n.id,[1,0]);
    for(const id of n.inputs)for(const [key,[a,b]] of count(map.get(id))){
      const [x,y]=counts.get(key)||[0,0];
      counts.set(key,[x+a,y+b]);
    }
    const k=n.op==='scatter'?n.points.length:n.copies||1;
    let base=0,step=0;
    const ordinary=shapeOp(n.op)&&!n.outer;
    for(const pair of counts.values()){
      if(n===target){pair[1]=pair[0];pair[0]=0}
      else{pair[0]*=k;pair[1]*=k}
      base+=pair[0];step+=pair[1];
      if(ordinary){
        requireValue(pair[0]<=48,'同一来源最多展开 48 次');
        if(pair[1])max=Math.min(max,Math.floor((48-pair[0])/pair[1]));
      }
    }
    const limit=ordinary?192:2304;
    requireValue(base<=limit,'组合过大，请减少环排份数或图层');
    if(step)max=Math.min(max,Math.floor((limit-base)/step));
    memo.set(n.id,counts);return counts;
  }
  nodes.forEach(count);
  return max;
}
export function copyLimit(recipe,node){return expansionLimit(recipe.nodes,node)}
export function parsePattern(input){
  requireValue(input?.schema==='ww-tessellation'&&input.version===1&&Array.isArray(input.nodes)&&input.nodes.length<=64,'无法读取连续纹样，最多 64 个节点');
  let rows=input.nodes;
  // Version 1 drawings used a fixed plane → color → fabric → out suffix.
  if(rows.some(n=>n?.op==='color'||n?.op==='fabric')){
    const old=new Map(rows.map(n=>[n?.id,n])),out=rows.find(n=>n?.op==='out');
    const fabric=old.get(out?.inputs?.[0]),color=old.get(fabric?.inputs?.[0]);
    requireValue(old.size===rows.length&&fabric?.op==='fabric'&&color?.op==='color'&&
      [out,fabric,color].every(n=>Array.isArray(n.inputs)&&n.inputs.length===1),'旧配方的配色或材质连接无效');
    rows=rows.filter(n=>n!==fabric&&n!==color).map(n=>n===out?{...n,inputs:color.inputs,scope:{color,fabric}}:n);
  }
  const nodes=rows.map(readNode),map=new Map(nodes.map(n=>[n.id,n]));
  requireValue(map.size===nodes.length&&nodes.filter(n=>n.op==='out').length===1,'请保留唯一的成品和独立编号');
  const planes=new Map(),visited=new Set(),visiting=new Set();
  function visit(n){
    if(visited.has(n))return;
    requireValue(!visiting.has(n),'连线不能形成循环');
    visiting.add(n);
    n.inputs.forEach((id,i)=>{
      const parent=map.get(id);
      requireValue(parent&&output[parent.op]===ports[n.op][i],'输入类型不匹配或节点不存在');
      requireValue(!parent.outer||n.op==='tile','整组环排应直接接入连续节点');
      visit(parent);
    });
    if(n.op==='stitch'){
      const [a,b]=n.inputs.map(i=>planes.get(i));
      requireValue(a.depth<4&&b.depth<4&&a.size+b.size<=8,'拼接最多四层、八块纹样');
      planes.set(n.id,{depth:1+Math.max(a.depth,b.depth),size:a.size+b.size});
    }else if(n.op==='tile')planes.set(n.id,{depth:0,size:1});
    visiting.delete(n);visited.add(n);
  }
  nodes.forEach(visit);
  expansionLimit(nodes);
  const origin=typeof input.basedOn==='string'&&/^[a-f0-9-]{36}$/.test(input.basedOn)?{basedOn:input.basedOn}:{};
  if(typeof input.study==='string'&&Object.hasOwn(motifStudies,input.study))origin.study=input.study;
  return {...origin,schema:'ww-tessellation',version:1,nodes};
}
export function syntax(recipe){
  return recipe.nodes.map(({id,op,inputs,...params})=>`${id} = ${op}(${inputs.join(', ')}) ${JSON.stringify(params)}`).join('\n');
}
export function compile(text){
  requireValue(text.length<=32768,'配方过长');
  const nodes=text.trim().split(/\r?\n/).filter(l=>l.trim()).map((line,i)=>{
    const parts=/^\s*(\w+)\s*=\s*(\w+)\(([^)]*)\)\s*(\{.*\})\s*$/.exec(line);
    if(!parts)throw Error('第 '+(i+1)+' 行需要 编号 = 节点(输入) {参数}');
    let params;
    try{params=JSON.parse(parts[4]);}catch{throw Error('第 '+(i+1)+' 行参数格式错误')}
    return {...params,id:parts[1],op:parts[2],inputs:parts[3].trim()?parts[3].split(',').map(s=>s.trim()):[]};
  });
  return parsePattern({schema:'ww-tessellation',version:1,nodes});
}
export function shapeOp(op){return output[op]==='shape'}
