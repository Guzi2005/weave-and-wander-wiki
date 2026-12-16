import {operators,makeNode,chain,shapeOp,parsePattern} from './recipe.js';
import {motifIcon} from './render.js';
import {rules} from './symmetry.js';

export function insert(recipe,id,op){
  const copy=structuredClone(recipe),src=copy.nodes.find(n=>n.id===id);
  const dest=chain(copy).tile;
  const input=shapeOp(src.op)?id:dest.inputs[0];
  function create(type,inputs){
    let k=0;
    while(copy.nodes.some(n=>n.id==='n'+k))k++;
    const node=makeNode(type,'n'+k,inputs);copy.nodes.push(node);return node;
  }
  const consumers=copy.nodes.filter(n=>n.inputs.includes(input));
  let focus,output;
  if(op==='motif'||op==='duplicate'){
    const branch=op==='motif'?create('motif',[]):create(src.op,[]);
    if(op==='duplicate')Object.assign(branch,structuredClone(src),{id:branch.id});
    if(op==='motif')branch.kind='diamond';
    const positioned=create('pose',[branch.id]);positioned.size=41;positioned.y=24;
    output=create('merge',[input,positioned.id]);focus=op==='motif'?branch:positioned;
  }else output=focus=create(op,[input]);
  for(const n of consumers)n.inputs=n.inputs.map(i=>i===input?output.id:i);
  return [parsePattern(copy),focus.id];
}
export function removeNode(recipe,id){
  const copy=structuredClone(recipe),n=copy.nodes.find(n=>n.id===id);
  if(!shapeOp(n.op))throw Error('请保留成品主链');
  const parents=copy.nodes.filter(p=>p.inputs.includes(id));
  if(!n.inputs.length&&parents.length){
    if(parents.length===1&&parents[0].op==='merge'){
      const p=parents[0];p.inputs=p.inputs.filter(v=>v!==id);
      if(p.inputs.length){
        copy.nodes=copy.nodes.filter(other=>other!==n);
        return removeNode(copy,p.id);
      }
    }
    throw Error('先将原型的输出改接到其他节点');
  }
  for(const p of parents)p.inputs=p.inputs.map(i=>i===id?n.inputs[0]:i);
  copy.nodes=copy.nodes.filter(p=>p!==n);
  return [parsePattern(copy),n.inputs[0]||chain(copy).tile.id];
}
export function graph(recipe,focus,wire){
  const {color,byId,out}=chain(recipe),depths=new Map();
  function visit(n,d){
    if(depths.get(n)>=d)return;
    depths.set(n,d);n.inputs.forEach(id=>visit(byId.get(id),d+1));
  }
  visit(out,0);
  const connected=new Set(depths.keys());
  for(const n of recipe.nodes)if(!connected.has(n))visit(n,0);
  const max=Math.max(...depths.values()),layers=Array.from({length:max+1},()=>[]);
  for(const n of recipe.nodes)layers[max-depths.get(n)].push(n);
  const width=Math.max(300,...layers.map(l=>l.length*98));
  const pos=new Map();
  layers.forEach((row,i)=>row.forEach((n,j)=>pos.set(n,[width/2+(j-(row.length-1)/2)*98,i*82+41])));
  const links=[],nodes=[];
  for(const [n,[x,y]] of pos){
    const inputs=n.inputs.map((id,i)=>{
      const [u,v]=pos.get(byId.get(id)),a=x+(i-(n.inputs.length-1)/2)*36,b=(y+v)/2;
      links.push(`<path d="M${u} ${v+29} C${u} ${b} ${a} ${b} ${a} ${y-27}" class="${n.id===focus||focus===id?'on':''}"/>`);
      return `<button class="ss-port in" data-in="${n.id}" data-slot="${i}" aria-label="${n.id} 输入口 ${i+1}" title="输入 · ${id}"></button>`;
    }).join('');
    const glyph=n.op==='motif'?motifIcon(n.kind,color.palette,n.ink):n.op==='color'?swatches(n.palette):n.op==='tile'?n.rule:n.op==='pose'?n.angle+'°':n.op==='radial'?n.copies+'×':n.op==='merge'?'⊕':n.op==='out'?'✓':'▧';
    nodes.push(`<div class="ss-block${connected.has(n)?'':' loose'}" data-pos="${x},${y}">
      <div class="ss-ins">${inputs}</div>
      <button class="ss-node" data-focus="${n.id}" aria-pressed="${focus===n.id}" title="${n.id} · ${operators[n.op]}"><b>${glyph}</b>${operators[n.op]} <small>${n.id}</small></button>
      ${n.op==='out'?'':`<button class="ss-port out" data-out="${n.id}" aria-pressed="${wire===n.id}" aria-label="${n.id} 输出口" title="连接 · ${n.id}"></button>`}
    </div>`);
  }
  return `<div class="ss-graph"><div><svg width="${width}" height="${layers.length*82}" aria-hidden="true">${links.join('')}</svg>${nodes.join('')}</div></div>`;
}
export const swatches=palette=>`<svg viewBox="0 0 100 26" aria-hidden="true">${palette.map((fill,i)=>`<rect x="${i*20}" width="20" height="26" fill="${fill}"/>`).join('')}</svg>`;
export function setWire(recipe,from,to,i){
  const copy=structuredClone(recipe);
  const target=copy.nodes.find(n=>n.id===to);target.inputs[i]=from;
  return parsePattern(copy);
}
export function ruleName(id){
  return rules.find(([rule])=>rule===id)[1];
}
