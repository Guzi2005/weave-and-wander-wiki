import {domain,rules} from './symmetry.js';

export const colors=[
  ['青花','#f7efd8','#214979','#5c96b1','#c4954f','#132c50'],
  ['榴花','#193f42','#d36143','#e8b65b','#f3e2b9','#43887a'],
  ['胭脂','#551f39','#e27576','#efb465','#ffebbf','#a54050'],
  ['春水','#eee8cc','#31746a','#e6a15f','#b24a33','#173c3b'],
  ['靛蓝','#182041','#48719c','#a8c9d4','#faebca','#b44b44']
];
export const motifs={bud:'石榴',leaf:'卷叶',diamond:'菱花',star:'八芒',petal:'水滴',cross:'十字',flag:'风旗',custom:'自绘'};
export const fabrics={paper:'平涂',linen:'亚麻',silk:'绸缎',twill:'斜纹'};
export const operators={motif:'原型',pose:'变换',radial:'环列',merge:'叠合',tile:'连续',color:'配色',fabric:'材质',out:'成品'};
export const ports={motif:[],pose:['shape'],radial:['shape'],merge:['shape','shape'],tile:['shape'],color:['plane'],fabric:['color'],out:['fabric']};
const output={motif:'shape',pose:'shape',radial:'shape',merge:'shape',tile:'plane',color:'color',fabric:'fabric',out:'result'};
export function makeNode(op,id,inputs=[]){
  const values={
    motif:{kind:'bud',ink:1,points:[[-.72,.68],[-.68,-.42],[.34,-.9],[.84,.42],[0,.18]]},
    pose:{x:0,y:0,size:100,angle:0,flip:false},
    radial:{copies:5,distance:54,size:39,angle:0},merge:{},
    tile:{rule:'p4',period:228,aspect:100,edges:[],line:2},
    color:{palette:colors[1].slice(1),cycle:1,step:0,alternate:false},
    fabric:{kind:'linen',amount:26,grain:3},out:{}
  };
  return {id,op,inputs,...values[op]};
}
export function patternPreset(index=0){
  const nodes=[],add=(op,inputs,params)=>nodes.push({...makeNode(op,'n'+nodes.length,inputs),...params});
  const [rule,kind,palette,angle,period]=[
    ['p4','bud',1,0,224],['p6','leaf',0,30,206],['f2g','diamond',2,0,288],
    ['p4g','petal',3,45,190],['p1','star',4,0,152],['p3','leaf',3,20,164],
    ['p4','petal',0,35,250],['p1','diamond',2,0,130]
  ][index];
  add('motif',[],{kind});
  add('pose',['n0'],{angle});
  const ring=index===4;
  if(ring)add('radial',['n1'],{copies:6});
  if(index===6){
    Object.assign(nodes[1],{x:-19,y:-15,size:86});
    add('motif',[],{kind:'petal',ink:3});
    add('pose',['n2'],{size:36,x:28,y:33,angle:-136});
    add('merge',['n1','n3'],{});
  }
  const curves=index===6?[[0,.33,.48],[0,.74,-.38],[2,.25,-.4],[2,.66,.48]]:
    index===7?[[0,.25,.44],[0,.75,-.44],[1,.25,.44],[1,.75,-.44]]:[];
  add('tile',['n'+(nodes.length-1)],{rule,period,line:index===1?0:2,aspect:index===2?56:100,
    edges:curves.map(([edge,t,bend])=>({edge,t,bend,smooth:index===6}))});
  add('color',['n'+(nodes.length-1)],{palette:colors[palette].slice(1),
    ...([2,7].includes(index)?{cycle:2,step:1,alternate:true}:{})});
  add('fabric',['n'+(nodes.length-1)],{});
  add('out',['n'+(nodes.length-1)],{});
  return {schema:'ww-tessellation',version:1,nodes};
}
export const titles=['榴花锦','青瓷卷叶','菱花织带','春水','星簇','三叶','回澜','折锦'];
export function chain(recipe){
  const byId=new Map(recipe.nodes.map(n=>[n.id,n]));
  const out=recipe.nodes.find(n=>n.op==='out'),fabric=byId.get(out.inputs[0]),color=byId.get(fabric.inputs[0]),tile=byId.get(color.inputs[0]);
  return {byId,out,fabric,color,tile};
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
function readNode(raw){
  requireValue(raw&&Object.hasOwn(ports,raw.op)&&typeof raw.op==='string','未识别的节点');
  const {op}=raw;
  requireValue(Array.isArray(raw.inputs)&&raw.inputs.length===ports[op].length,'节点缺少输入');
  const n={id:ident(raw.id),op,inputs:raw.inputs.map(ident)};
  const take=(key,lo,hi,int)=>n[key]=num(raw[key],lo,hi,int);
  switch(op){
    case 'motif':
      requireValue(typeof raw.kind==='string'&&Object.hasOwn(motifs,raw.kind));
      n.kind=raw.kind;take('ink',1,4,true);
      requireValue(Array.isArray(raw.points)&&raw.points.length>=3&&raw.points.length<=32);
      n.points=raw.points.map(p=>[num(p[0],-1,1),num(p[1],-1,1)]);break;
    case 'pose':
      take('x',-100,100);take('y',-100,100);take('size',5,200);take('angle',-180,180);n.flip=bit(raw.flip);break;
    case 'radial':
      take('copies',2,12,true);take('distance',0,100);take('size',5,120);take('angle',-180,180);break;
    case 'tile': {
      requireValue(rules.some(([id])=>id===raw.rule),'未知的连续方式');
      n.rule=raw.rule;take('period',48,512,true);take('aspect',35,200,true);take('line',0,12);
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
  requireValue(input?.schema==='ww-tessellation'&&input.version===1&&Array.isArray(input.nodes)&&input.nodes.length<=24,'无法读取连续纹样，最多 24 个节点');
  const nodes=input.nodes.map(readNode),map=new Map(nodes.map(n=>[n.id,n]));
  requireValue(map.size===nodes.length&&nodes.filter(n=>n.op==='out').length===1,'请保留唯一的成品和独立编号');
  const costs=new Map(),visiting=new Set();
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
