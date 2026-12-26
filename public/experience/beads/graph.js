export const LAYERS={seedDots:'星月斑点',seedFurrows:'金刚沟壑',seedEye:'凤眼缝',cloud:'云絮',vein:'铁线',bands:'缠丝',malachite:'同心纹',fleck:'金砂',grain:'木理',gradient:'双色',eye:'眼纹',stripe:'镶带',fiber:'虎眼',pore:'砂粒',rutile:'发晶金丝',bubbles:'气泡',flow:'蜡质流纹',spangle:'冰花'};
export const SURFACE={roughness:'粗糙度',metal:'金属度',transmit:'透光',nacre:'珠光',glow:'自发光'};

const value=(name,initial=0)=>({name,initial});
const color=(name,initial='base')=>({name,initial,color:true});
const textureFields={scale:{name:'密度',initial:4,constant:true},gain:value('强度',1)};
export const TYPES={
  ...Object.fromEntries(Object.entries(LAYERS).map(([type,name])=>[type,{name,group:'texture',fields:textureFields}])),
  catEye:{name:'树脂猫眼',group:'texture',fields:{direction:value('纤维方向',.65),width:value('光带宽度',.43),gain:value('强度',.89)}},
  coreMask:{name:'内珠投影',group:'texture',fields:{gain:value('强度',1)}},
  dieMask:{name:'压模纹样',group:'texture',fields:{gain:value('强度',1)}},
  mix:{name:'混合颜色',group:'color',color:true,fields:{factor:value('系数',.5),a:color('颜色 A'),b:color('颜色 B','#efe7c8')}},
  rgb:{name:'颜色',group:'color',color:true,fields:{tint:{...color('色值','#e3aa6a'),constant:true}}},
  value:{name:'数值',group:'math',fields:{v:{...value('数值',.5),constant:true}}},
  invert:{name:'反相',group:'math',fields:{a:value('输入',.5)}},
  range:{name:'映射范围',group:'math',fields:{a:value('输入',.5),low:value('下限',.1),high:value('上限',.9)}},
  multiply:{name:'相乘',group:'math',fields:{a:value('输入 A',1),b:value('输入 B',.5)}},
  add:{name:'相加',group:'math',fields:{a:value('输入 A'),b:value('输入 B',.2)}},
  max:{name:'最大值',group:'math',fields:{a:value('输入 A'),b:value('输入 B')}},
  surface:{name:'材质输出',group:'surface',fields:{
    color:color('基础色'),roughness:value('粗糙度',.35),metal:value('金属度'),transmit:value('透光强度'),
    bump:value('凹凸'),strength:{...value('起伏强度',.35),constant:true},nacre:value('珠光'),glow:value('自发光'),
  }},
};
export const MAX_NODES=32;
export function makeNode(type,id,x,y,values={},links={}){
  const defaults=Object.fromEntries(Object.entries(TYPES[type].fields).map(([key,field])=>[key,field.initial]));
  return {id,type,x,y,values:{...defaults,...values},links};
}
// One output per node. Input links point to stable IDs, independent of layout
// and array order. Both the browser and account service validate the same DAG.
export function parseGraph(graph){
  const fail=()=>{throw Error('材质节点、参数或连线无效。');};
  if(graph?.version!==2||!Array.isArray(graph.nodes)||!graph.nodes.length||graph.nodes.length>MAX_NODES)fail();
  const ids=new Map();
  const nodes=graph.nodes.map(n=>{
    if(!n||typeof n.id!=='string'||!/^n\d{1,5}$/.test(n.id)||ids.has(n.id)||
      typeof n.type!=='string'||!Object.hasOwn(TYPES,n.type)||![n.x,n.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=10000)||
      !n.links||typeof n.links!=='object'||Array.isArray(n.links)||!n.values)fail();
    const {fields}=TYPES[n.type],values={},links={};
    for(const [key,f] of Object.entries(fields)){
      const v=n.values[key];
      if(f.color?typeof v!=='string'||(v!=='base'&&!/^#[a-f0-9]{6}$/i.test(v)):
        !Number.isFinite(v)||(key==='scale'?v<.5||v>24:v<0||v>(key==='transmit'?1.5:1)))fail();
      values[key]=v;
    }
    for(const [key,id] of Object.entries(n.links)){
      if(!Object.hasOwn(fields,key)||fields[key].constant||typeof id!=='string')fail();
      links[key]=id;
    }
    const node={id:n.id,type:n.type,x:n.x,y:n.y,values,links};
    ids.set(n.id,node);return node;
  });
  if(nodes.filter(n=>n.type==='surface').length!==1)fail();
  const done=new Set(),active=new Set();
  function visit(node){
    if(active.has(node))throw Error('这条连线会形成循环。');
    if(done.has(node))return;
    active.add(node);
    for(const id of Object.values(node.links)){
      const source=ids.get(id);
      if(!source||source.type==='surface')fail();
      visit(source);
    }
    active.delete(node);done.add(node);
  }
  nodes.forEach(visit);
  return {version:2,nodes};
}

export function toGraph(finish){
  if(finish.version===2)return finish;
  const nodes=[],{layers,surface}=finish;
  const add=(...args)=>{const [type,...rest]=args;const node=makeNode(type,'n'+nodes.length,...rest);nodes.push(node);return node.id;};
  let color,metal;
  for(const [i,layer] of layers.entries()){
    const x=i*230,odd=i%2===1,last=i===layers.length-1;
    const factor=add(layer.type,x,odd?0:156,{scale:layer.scale,gain:layer.enabled?layer.amount:0});
    color=add('mix',x+230,odd?(last?78:0):156,{b:layer.color},{factor,...(color?{a:color}:{})});
    if(layer.type==='fleck'||layer.type==='rutile'){
      metal=add('max',x+45,338,{b:surface.metal},{a:factor,...(metal?{b:metal}:{})});
    }
  }
  add('surface',layers.length?layers.length*230+242:0,4,surface,{...(color?{color}:{}),...(metal?{metal}:{})});
  return {version:2,nodes};
}
