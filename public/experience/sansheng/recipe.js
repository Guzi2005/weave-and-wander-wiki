import {catCopies,presets,specimen,singleCat,parts,atoms,dotSites} from './collection.js';
import {domain,rules} from './symmetry.js';

export const colors=[
  ['青花','#f7efd8','#214979','#5c96b1','#c4954f','#132c50'],
  ['榴花','#193f42','#d36143','#e8b65b','#f3e2b9','#43887a'],
  ['胭脂','#551f39','#e27576','#efb465','#ffebbf','#a54050'],
  ['春水','#eee8cc','#31746a','#e6a15f','#b24a33','#173c3b'],
  ['靛蓝','#182041','#48719c','#a8c9d4','#faebca','#b44b44']
];
export const motifs={...Object.fromEntries(presets.map(s=>[s.kind,s.title])),[singleCat.kind]:singleCat.title,bud:'石榴',leaf:'卷叶',diamond:'菱花',star:'八芒',petal:'水滴',cross:'十字',custom:'自绘'};
export const fabrics={paper:'平涂',linen:'亚麻',silk:'绸缎',twill:'斜纹'};
export const operators={motif:'原型',pose:'变换',radial:'环列',scatter:'布点',merge:'叠合',tile:'连续',stitch:'拼接',color:'配色',fabric:'材质',out:'成品'};
export const ports={motif:[],pose:['shape'],radial:['shape'],scatter:['shape'],merge:['shape','shape'],tile:['shape'],stitch:['plane','plane'],color:['plane'],fabric:['color'],out:['fabric']};
const output={motif:'shape',pose:'shape',radial:'shape',scatter:'shape',merge:'shape',tile:'plane',stitch:'plane',color:'color',fabric:'fabric',out:'result'};
export function makeNode(op,id,inputs=[]){
  const values={
    motif:{kind:'bud',ink:1,points:[[-.72,.68],[-.68,-.42],[.34,-.9],[.84,.42],[0,.18]]},
    scatter:{size:24,points:[[-.5,-.5],[.5,-.5],[0,.5]]},
    pose:{x:0,y:0,size:100,angle:0,flip:false},
    radial:{copies:5,distance:54,size:39,angle:0},merge:{},
    stitch:{axis:'y',ratio:60,repeatA:1,repeatB:2,frame:false,period:420,aspect:100},
    tile:{rule:'p4',period:228,aspect:100,edges:[],line:2},
    color:{palette:colors[1].slice(1),cycle:1,step:0,alternate:false},
    fabric:{kind:'linen',amount:26,grain:3},out:{}
  };
  return {id,op,inputs,...values[op]};
}
export function partNames(kind){
  if(atoms[kind])return [...parts[kind],...atoms[kind].map(([name])=>name)];
  return parts[kind]||({bud:['石榴','双叶','花冠','叶脉'],leaf:['卷叶','叶脉','侧叶'],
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
export function splitMotif(recipe,id){
  const copy=structuredClone(recipe),root=copy.nodes.find(n=>n.id===id);
  const names=partNames(root.kind);
  if(root.op!=='motif'||!names||root.part!==undefined)throw Error('请选择完整原型');
  if(root.kind==='cats'){
    const parents=copy.nodes.filter(n=>n.inputs.includes(id));
    root.kind='cat';
    const branches=catCopies.map(({x,y,local},i)=>appendNode(copy,'pose',[id],{
      x,y,size:49,flip:y>0,local:[...local],catIndex:i
    }).id);
    const group=merge(branches);
    for(const n of parents)n.inputs=n.inputs.map(k=>k===id?group:k);
    return parsePattern(copy);
  }
  function leaf(part,op='pose',props={}){
    const node=appendNode(copy,'motif');
    Object.assign(node,structuredClone(root),{id:node.id,part});
    return appendNode(copy,op,[node.id],props).id;
  }
  const ring=(part,copies,angle,distance=0)=>leaf(part,'radial',{copies,distance,size:100,angle});
  let leaves;
  switch(root.kind){
    case 'vine':{
      const strand=merge([0,1].map(i=>leaf(2+i,'scatter',{size:100,points:Array.from({length:5},(_,j)=>{
        const x=5+10*i+20*j;
        return [x/100,(100-x)/100];
      })})));
      const pair=merge([strand,appendNode(copy,'pose',[strand],{flip:true}).id]);
      leaves=[leaf(0),pair,appendNode(copy,'pose',[pair],{angle:180}).id,leaf(4)];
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
  copy.nodes.find(n=>n.id===result).id=id;
  return parsePattern(copy);
}
export const silkTitle='西班牙丝织品 · 团花与双边饰';
export function silkPreset(){
  const r=packedPreset(presets.findIndex(s=>s.kind==='medallion'));
  const {tile,color}=chain(r);
  const border=appendNode(r,'motif',[],{kind:'octagon',detail:100});
  const band=appendNode(r,'tile',[border.id],{rule:'f1',period:250,aspect:50,line:0});
  const petal=appendNode(r,'motif',[],{kind:'petal',part:0,ink:4});
  const rosette=appendNode(r,'radial',[petal.id],{copies:4,distance:46,size:48,angle:45});
  const trim=appendNode(r,'tile',[rosette.id],{rule:'f1',period:60,aspect:50,line:0});
  const edging=appendNode(r,'stitch',[band.id,trim.id],{ratio:74,repeatA:2,repeatB:8,aspect:42});
  const panel=appendNode(r,'stitch',[tile.id,edging.id],{period:480,aspect:81,ratio:50,repeatA:2,repeatB:1,frame:true});
  color.inputs=[panel.id];
  return splitMotif(splitMotif(r,'n0'),border.id);
}
export function patternPreset(index=0){
  if(index===presets.length)return silkPreset();
  const recipe=packedPreset(index);
  return splitMotif(recipe,'n0');
}
export function packedPreset(index=0){
  const nodes=[],add=(op,inputs,params)=>nodes.push({...makeNode(op,'n'+nodes.length,inputs),...params});
  const {rule='p1',kind,period,aspect=100,palette,cloth}=presets[index];
  add('motif',[],{kind,detail:100});
  add('pose',['n0'],{});
  add('tile',['n1'],{rule,period,aspect,line:0});
  add('color',['n2'],{palette:[...palette]});
  add('fabric',['n3'],{kind:cloth==='丝织残片'?'twill':'linen',amount:18,grain:2});
  add('out',['n4'],{});
  return {schema:'ww-tessellation',version:1,nodes};
}
export const titles=[...presets.map(s=>s.title),silkTitle];
export function chain(recipe,selected){
  const byId=new Map(recipe.nodes.map(n=>[n.id,n]));
  const out=recipe.nodes.find(n=>n.op==='out'),fabric=byId.get(out.inputs[0]),color=byId.get(fabric.inputs[0]),plane=byId.get(color.inputs[0]);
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
function requireValue(ok,reason='配方参数超出范围'){
  if(!ok)throw Error(reason);
}
function num(value,lo,hi,integer=false){
  requireValue(Number.isFinite(value)&&value>=lo&&value<=hi&&(!integer||Number.isInteger(value)));
  return value;
}
const bit=v=>{requireValue(typeof v==='boolean');return v};
const ident=v=>{requireValue(typeof v==='string'&&/^[a-z][a-z0-9_]{0,19}$/.test(v),'节点编号无效');return v};
export const ruleDefaults={scale:100,x:0,y:0,angle:0,mirrorInk:0,turnInk:0};
export function ruleSettings(tile){
  return {...ruleDefaults,...tile.settings?.[tile.rule]};
}
function readNode(raw){
  requireValue(raw&&Object.hasOwn(ports,raw.op)&&typeof raw.op==='string','未识别的节点');
  const {op}=raw;
  requireValue(Array.isArray(raw.inputs)&&raw.inputs.length===ports[op].length,'节点缺少输入');
  const n={id:ident(raw.id),op,inputs:raw.inputs.map(ident)};
  if(raw.folded!==undefined){
    requireValue(n.inputs.length && ['shape','plane'].includes(output[op]));
    n.folded=bit(raw.folded);
  }
  const take=(key,lo,hi,int)=>n[key]=num(raw[key],lo,hi,int);
  switch(op){
    case 'motif':
      requireValue(typeof raw.kind==='string'&&(Object.hasOwn(motifs,raw.kind)||raw.kind==='flag'));
      n.kind=raw.kind;take('ink',1,4,true);
      if(raw.part!==undefined)take('part',0,(partNames(n.kind)?.length||0)-1,true);
      if(specimen(n.kind))n.detail=num(raw.detail??100,65,120,true);
      requireValue(Array.isArray(raw.points)&&raw.points.length>=3&&raw.points.length<=32);
      n.points=raw.points.map(p=>[num(p[0],-1,1),num(p[1],-1,1)]);break;
    case 'scatter':
      take('size',5,120);
      requireValue(Array.isArray(raw.points)&&raw.points.length>=1&&raw.points.length<=32);
      n.points=raw.points.map(p=>[num(p[0],-1,1),num(p[1],-1,1)]);break;
    case 'pose':
      if(raw.catIndex!==undefined)take('catIndex',0,3,true);
      if(raw.local!==undefined){
        requireValue(Array.isArray(raw.local)&&raw.local.length===5,'局部色卡需要五个色位');
        n.local=raw.local.map(c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c)?c:num(c,0,4,true));
      }
      take('x',-100,100);take('y',-100,100);take('size',5,200);take('angle',-180,180);n.flip=bit(raw.flip);break;
    case 'radial':
      take('copies',2,12,true);take('distance',0,100);take('size',5,120);take('angle',-180,180);break;
    case 'stitch':
      requireValue(['x','y'].includes(raw.axis));n.axis=raw.axis;n.frame=bit(raw.frame);
      take('period',48,512,true);take('aspect',35,200,true);take('ratio',10,90,true);
      take('repeatA',1,12,true);take('repeatB',1,12,true);break;
    case 'tile': {
      requireValue(rules.some(([id])=>id===raw.rule),'未知的连续方式');
      n.rule=raw.rule;take('period',48,512,true);take('aspect',35,200,true);take('line',0,12);
      if(raw.settings!==undefined){
        requireValue(raw.settings && typeof raw.settings==='object'&&!Array.isArray(raw.settings));
        n.settings={};
        for(const [id,v] of Object.entries(raw.settings)){
          requireValue(rules.some(([key])=>key===id)&&v&&typeof v==='object');
          n.settings[id]={scale:num(v.scale,10,160),x:num(v.x,-100,100),y:num(v.y,-100,100),
            angle:num(v.angle,-180,180),mirrorInk:num(v.mirrorInk,0,3,true),turnInk:num(v.turnInk,0,3,true)};
          if(v.period!==undefined)Object.assign(n.settings[id],{
            period:num(v.period,48,512,true),aspect:num(v.aspect,35,200,true),line:num(v.line,0,12)
          });
        }
      }
      const shape=domain(n.rule);
      requireValue(Array.isArray(raw.edges)&&raw.edges.length<=32,'轮廓控制点过多');
      n.edges=raw.edges.map(k=>{
        const edge=num(k.edge,0,shape.edges.length-1,true),e=shape.edges[edge];
        requireValue(!e.locked,'镜轴必须保持直线');
        return {edge,t:num(k.t,.04,e.pair===edge?.46:.96),bend:num(k.bend,e.pair<0?0:-.5,.5),smooth:bit(k.smooth)};
      });break;
    }
    case 'color':
      requireValue(Array.isArray(raw.palette)&&raw.palette.length===5&&raw.palette.every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)),'配方需要五种颜色');
      n.palette=[...raw.palette];take('cycle',1,4,true);take('step',0,3,true);n.alternate=bit(raw.alternate);break;
    case 'fabric':
      requireValue(typeof raw.kind==='string'&&Object.hasOwn(fabrics,raw.kind));
      n.kind=raw.kind;take('amount',0,100);take('grain',1,8,true);break;
  }
  return n;
}
// The graph is data only. Bound expansion even when several branches reuse a source.
export function parsePattern(input){
  requireValue(input?.schema==='ww-tessellation'&&input.version===1&&Array.isArray(input.nodes)&&input.nodes.length<=64,'无法读取连续纹样，最多 64 个节点');
  const nodes=input.nodes.map(readNode),map=new Map(nodes.map(n=>[n.id,n]));
  requireValue(map.size===nodes.length&&nodes.filter(n=>n.op==='out').length===1,'请保留唯一的成品和独立编号');
  const planes=new Map(),costs=new Map(),visiting=new Set();
  function visit(n){
    if(costs.has(n))return costs.get(n);
    requireValue(!visiting.has(n),'连线不能形成循环');
    visiting.add(n);
    let count=n.op==='motif'?1:0;
    n.inputs.forEach((id,i)=>{
      const parent=map.get(id);
      requireValue(parent&&output[parent.op]===ports[n.op][i],'输入类型不匹配或节点不存在');
      count+=visit(parent);
    });
    if(n.op==='stitch'){
      const [a,b]=n.inputs.map(i=>planes.get(i));
      requireValue(a.depth<4&&b.depth<4&&a.size+b.size<=8,'拼接最多四层、八块纹样');
      planes.set(n.id,{depth:1+Math.max(a.depth,b.depth),size:a.size+b.size});
    }else if(n.op==='tile')planes.set(n.id,{depth:0,size:1});
    if(n.op==='scatter')count*=n.points.length;
    if(n.op==='radial')count*=n.copies;
    requireValue(count<=48,'单元内最多展开 48 个原型');
    visiting.delete(n);costs.set(n,count);return count;
  }
  nodes.forEach(visit);
  const origin=typeof input.basedOn==='string'&&/^[a-f0-9-]{36}$/.test(input.basedOn)?{basedOn:input.basedOn}:{};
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
