import {ruleDefaults,copyLimit,fabrics,scopeAt,operators,makeNode,chain,shapeOp,parsePattern,appendNode,partNames,motifs} from './recipe.js';
import {rules} from './symmetry.js';

// Add a separate plane, keeping each tile's own source and colour scope.
export function composePlane(recipe,axis){
  const next=structuredClone(recipe),{plane,out,tiles}=chain(next);
  const over=axis==='z';
  const i=(tiles.length-1)%4;
  const motif=appendNode(next,'motif',[],{kind:over?['star','diamond','cross','petal'][i]:'diamond',ink:over?1+(i+1)%4:2});
  const scope=structuredClone(scopeAt(next,plane.id));
  const tile=appendNode(next,'tile',[motif.id],{rule:'p1',period:plane.period,aspect:plane.aspect,line:0,scope,
    settings:{p1:{...ruleDefaults,scale:over?37:78,x:over?(i%2?-46:46):0,y:over?(i>=2?-46:46):0}}});
  const join=appendNode(next,'stitch',[plane.id,tile.id],{axis,ratio:50,repeatB:1,
    period:Math.min(512,plane.period*(axis==='x'?2:1)),
    aspect:Math.min(200,Math.max(35,Math.round(plane.aspect*(axis==='x'?.5:axis==='y'?2:1)))),
    ...(over?{opacity:100}:{})});
  out.inputs=[join.id];
  return [parsePattern(next),join.id];
}

// Graft only the selected drawing's reachable branch. Its output palette
// becomes a local scope, and references shared inside the branch stay shared.
export function replacePlane(recipe,id,drawing){
  const next=structuredClone(recipe),{byId}=chain(next);
  const source=chain(parsePattern(drawing)),added=new Map();
  function clone(n){
    if(added.has(n.id))return added.get(n.id);
    const {id,inputs,op,...props}=n;
    const copy=appendNode(next,op,inputs.map(key=>clone(source.byId.get(key)).id),props);
    added.set(id,copy);
    return copy;
  }
  const plane=clone(source.plane);
  plane.scope={...source.out.scope,...plane.scope};
  const obsolete=new Set();
  function mark(key){
    if(obsolete.has(key))return;
    obsolete.add(key);
    byId.get(key).inputs.forEach(mark);
  }
  mark(id);
  for(const n of byId.values())n.inputs=n.inputs.map(k=>k===id?plane.id:k);
  function keep(key){
    if(!obsolete.delete(key))return;
    byId.get(key).inputs.forEach(keep);
  }
  for(const n of byId.values())if(!obsolete.has(n.id))n.inputs.forEach(keep);
  next.nodes=next.nodes.filter(n=>!obsolete.has(n.id));
  return [parsePattern(next),plane.id];
}

export function arrange(recipe,id,mode){
  const copy=structuredClone(recipe);
  const {tile,byId}=chain(copy,id);
  const source=byId.get(tile.inputs[0]);
  if(tile.rule!=='p1'){
    const {period,aspect,line}=tile;
    tile.settings??={};
    tile.settings[tile.rule]={...ruleDefaults,...tile.settings[tile.rule],period,aspect,line};
    tile.rule='p1';tile.aspect=tile.settings.p1?.aspect??100;
  }
  tile.edges=[];
  if(tile.settings?.p1){
    delete tile.settings.p1.brick;
    delete tile.settings.p1.corners;
  }
  if(source.outer&&mode!=='ring'){
    tile.inputs=[source.inputs[0]];
    if(!copy.nodes.some(n=>n.inputs.includes(source.id)))copy.nodes=copy.nodes.filter(n=>n!==source);
  }
  if(mode==='plain'||mode==='offset')delete tile.single;
  if(mode==='offset'){
    tile.stagger=tile.stagger||50;
  }else delete tile.stagger;
  if(mode==='ring'&&source.op!=='radial'){
    const ring=appendNode(copy,'radial',[source.id],{copies:6,distance:62,size:32,outer:true});
    tile.inputs=[ring.id];
    ring.copies=Math.min(6,copyLimit(copy,ring));
    if(ring.copies<2)throw Error('原型太复杂，请选择单个元素进行环排');
  }
  return [parsePattern(copy),tile.id];
}

export function insert(recipe,id,op){
  const copy=structuredClone(recipe),src=copy.nodes.find(n=>n.id===id);
  const {tile:dest,plane}=chain(copy,id);
  if(op==='stitch'){
    const a=['tile','stitch'].includes(src.op)?src:plane;
    const parents=copy.nodes.filter(p=>p.inputs.includes(a.id));
    const b=appendNode(copy,'motif',[],{kind:'octagon',detail:100});
    const strip=appendNode(copy,'tile',[b.id],{rule:'f1',period:208,aspect:50,line:0});
    const join=appendNode(copy,'stitch',[a.id,strip.id]);
    for(const p of parents)p.inputs=p.inputs.map(k=>k===a.id?join.id:k);
    return [parsePattern(copy),join.id];
  }
  const input=shapeOp(src.op)?id:dest.inputs[0];
  function create(type,inputs){
    let k=0;
    while(copy.nodes.some(n=>n.id==='n'+k))k++;
    const node=makeNode(type,'n'+k,inputs);copy.nodes.push(node);return node;
  }
  const consumers=copy.nodes.filter(n=>n.inputs.includes(input));
  let focus,output;
  if(op==='reuse'){
    focus=create('pose',[input]);focus.x=45;focus.size=52;
    output=create('merge',[input,focus.id]);
  }else if(op==='motif'||op==='duplicate'){
    // Preserve fan-out inside a copy without coupling it to the source.
    const clones=new Map();
    function clone(node){
      if(clones.has(node.id))return clones.get(node.id);
      const item=create(node.op,[]);
      clones.set(node.id,item);
      Object.assign(item,structuredClone(node),{id:item.id,inputs:node.inputs.map(k=>clone(recipe.nodes.find(a=>a.id===k)).id)});
      return item;
    }
    const branch=op==='motif'?create('motif',[]):clone(src);
    if(op==='motif')branch.kind='diamond';
    const positioned=create('pose',[branch.id]);positioned.size=41;positioned.y=24;
    output=create('merge',[input,positioned.id]);focus=op==='motif'?branch:positioned;
  }else output=focus=create(op,[input]);
  for(const n of consumers)n.inputs=n.inputs.map(i=>i===input?output.id:i);
  if(focus.copies){
    const max=copyLimit(copy,focus);
    if(max<2)throw Error('重复后超过 48 个原型，请先缩减上游份数或选择单个元素');
    focus.copies=Math.min(focus.copies,max);
  }
  return [parsePattern(copy),focus.id];
}
export function removeNode(recipe,id){
  const copy=structuredClone(recipe),n=copy.nodes.find(n=>n.id===id);
  if(n.op==='stitch'){
    for(const p of copy.nodes)p.inputs=p.inputs.map(k=>k===id?n.inputs[0]:k);
    const live=new Set();
    function mark(key){
      if(live.has(key))return;
      live.add(key);copy.nodes.find(a=>a.id===key).inputs.forEach(mark);
    }
    mark(copy.nodes.find(a=>a.op==='out').id);
    const unused=new Set();
    function prune(key){
      if(live.has(key)||unused.has(key))return;
      unused.add(key);copy.nodes.find(a=>a.id===key).inputs.forEach(prune);
    }
    prune(id);copy.nodes=copy.nodes.filter(a=>!unused.has(a.id));
    return [parsePattern(copy),n.inputs[0]];
  }
  if(!shapeOp(n.op))throw Error('请保留成品主链');
  const parents=copy.nodes.filter(p=>p.inputs.includes(id));
  if(!n.inputs.length&&parents.length){
    // A decomposed element normally feeds a private transform before the merge.
    let branch=n,up=parents;
    const cut=[];
    while(up.length===1&&['pose','radial','scatter','path'].includes(up[0].op)){
      cut.push(branch);branch=up[0];up=copy.nodes.filter(p=>p.inputs.includes(branch.id));
    }
    if(cut.length&&up.length===1&&up[0].op==='merge'){
      const merge=up[0],keep=merge.inputs.find(i=>i!==branch.id);
      if(keep){
        for(const p of copy.nodes)p.inputs=p.inputs.map(i=>i===merge.id?keep:i);
        copy.nodes=copy.nodes.filter(a=>!cut.includes(a)&&a!==branch&&a!==merge);
        return [parsePattern(copy),keep];
      }
    }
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
// Fold only private dependencies. Shared sources keep their external wires.
export function projection(recipe){
  const {byId}=chain(recipe),used=new Set(recipe.nodes.flatMap(n=>n.inputs)),visible=new Set();
  function visit(n){
    if(visible.has(n.id))return;
    visible.add(n.id);
    if(!n.folded)n.inputs.forEach(id=>visit(byId.get(id)));
  }
  for(const n of recipe.nodes)if(!used.has(n.id))visit(n);
  const owner=new Map();
  const nodes=recipe.nodes.filter(n=>visible.has(n.id)).map(n=>{
    if(!n.folded)return n;
    const hidden=new Set(),boundary=new Set();
    function collect(id){
      if(visible.has(id)){boundary.add(id);return}
      if(hidden.has(id))return;
      hidden.add(id);owner.set(id,n.id);
      byId.get(id).inputs.forEach(collect);
    }
    n.inputs.forEach(collect);
    return {...n,inputs:[...boundary],hidden:[...hidden]};
  });
  return {nodes,owner};
}
export function graph(recipe,focus,wire){
  const {nodes:shown}=projection(recipe);
  const byId=new Map(shown.map(n=>[n.id,n])),out=shown.find(n=>n.op==='out'),depths=new Map();
  function visit(n,d){
    if(depths.get(n)>=d)return;
    depths.set(n,d);n.inputs.forEach(id=>visit(byId.get(id),d+1));
  }
  visit(out,0);
  const connected=new Set(depths.keys());
  for(const n of shown)if(!connected.has(n))visit(n,0);
  const max=Math.max(...depths.values()),layers=Array.from({length:max+1},()=>[]);
  for(const n of shown)layers[max-depths.get(n)].push(n);
  // Put each source in its own lane. Merges sit between their inputs.
  const pos=new Map();
  let lanes=0;
  function place(n){
    if(pos.has(n))return pos.get(n)[0];
    const xs=n.inputs.map(i=>place(byId.get(i)));
    const x=xs.length?xs.reduce((a,b)=>a+b)/xs.length:62+124*lanes++;
    pos.set(n,[x,(max-depths.get(n))*128+64]);
    return x;
  }
  place(out);
  shown.forEach(place);
  const spread=Math.max(...layers.map(row=>row.length));
  let width=Math.max(300,lanes*124,spread*124);
  for(const row of layers){
    row.sort((a,b)=>pos.get(a)[0]-pos.get(b)[0]);
    let left=62;
    for(const n of row){
      const p=pos.get(n);
      if(spread>lanes){p[0]=width/2+(row.indexOf(n)-(row.length-1)/2)*124;continue}
      p[0]=Math.max(left,p[0]+(width-lanes*124)/2);left=p[0]+124;
    }
  }
  width=Math.max(width,...[...pos.values()].map(([x])=>x+62));
  // Reserve a caption strip below each row that anchors a domain.
  let height=10;
  for(const row of layers){
    for(const n of row){
      const p=pos.get(n);
      p[0]=p[0]*1.16+16;p[1]=height+68;
    }
    height+=row.some(n=>n.scope&&n!==out)?178:138;
  }
  width=width*1.16+32;
  const frames=[],captions=[],links=[],nodes=[];
  for(const root of shown.filter(n=>n.scope)){
    // Stop at a shared input unless every consumer is inside this frame.
    const members=new Set([root]);
    for(const row of [...layers].reverse())for(const n of row){
      const consumers=shown.filter(c=>c.inputs.includes(n.id));
      if(consumers.length&&consumers.every(c=>members.has(c)))members.add(n);
    }
    const global=root===out,coords=[...members].map(n=>pos.get(n));
    const [x,y]=pos.get(root),inset=Math.min(10,depths.get(root));
    const left=global?2:Math.min(...coords.map(p=>p[0]))-70+inset;
    const right=global?width-2:Math.max(...coords.map(p=>p[0]))+70-inset;
    const top=global?2:Math.min(...coords.map(p=>p[1]))-62+inset;
    const bottom=global?height-2:y+89;
    const {color,fabric}=scopeAt(recipe,root.id);
    frames.push({count:members.size,svg:`<rect class="ss-domain${members.has(byId.get(focus))?' active':''}" x="${left}" y="${top}" width="${right-left}" height="${bottom-top}" rx="9"/>`});
    if(global)continue;
    const inks=root.scope.local?.map(i=>paletteInk(color.palette,i))||color.palette;
    captions.push(`<button class="ss-caption" data-domain="${root.id}" data-pos="${x},${y+69}" title="编辑 ${root.id} 域的色卡与材质">
      ${root.id} 域${swatches(inks)}${fabrics[fabric.kind]}</button>`);
  }
  for(const [n,[x,y]] of pos){
    const inputs=n.inputs.map((id,i)=>{
      const [u,v]=pos.get(byId.get(id)),a=x+(i-(n.inputs.length-1)/2)*36,b=(y+v)/2;
      links.push(`<path d="M${u} ${v+39} C${u} ${b} ${a} ${b} ${a} ${y-58} V${y-47}" marker-end="url(#ss-arrow)" class="${n.id===focus||focus===id?'on':''}"/>`);
      if(n.folded)return '';
      return `<button class="ss-port in" data-in="${n.id}" data-slot="${i}" aria-label="${n.id} 输入口 ${i+1}" title="输入 · ${id}"></button>`;
    }).join('');
    const label=n.label&&!n.folded?n.label:n.folded?'▣ '+(n.label?.slice(0,4)||'组合')+' ×'+(n.hidden.length+1):n.op==='motif'?(n.kind==='unit'?'自制单元':partNames(n.kind)?.[n.part]||motifs[n.kind]||'旧版原型'):n.op==='tile'?(n.single?'单枚':ruleName(n.rule)):n.axis==='z'?'叠加':operators[n.op];
    nodes.push(`<div class="ss-block${connected.has(n)?'':' loose'}" data-op="${n.op}" data-pos="${x},${y}">
      <div class="ss-ins">${inputs}</div>
      <button class="ss-node" data-focus="${n.id}" aria-pressed="${focus===n.id}" title="${n.id} · ${operators[n.op]}"><canvas width="192" height="92" data-preview="${n.id}" data-members="${n.hidden?.join(' ')||''}"></canvas><span>${label} <small>${n.id}</small></span></button>
      ${n.op==='out'?'':`<button class="ss-port out" data-out="${n.id}" aria-pressed="${wire===n.id}" aria-label="${n.id} 输出口" title="连接 · ${n.id}"></button>`}
    </div>`);
  }
  return `<button class="ss-global" data-domain="${out.id}">全局域 ${swatches(out.scope.color.palette)} ${fabrics[out.scope.fabric.kind]}</button><div class="ss-graph"><div><svg width="${width}" height="${height}" aria-hidden="true"><defs><marker id="ss-arrow" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="var(--indigo)" stroke="none"/></marker></defs>${frames.sort((a,b)=>b.count-a.count).map(f=>f.svg).join('')}${links.join('')}</svg>${nodes.join('')}${captions.join('')}</div></div>`;
}
import {paletteInk} from './palettes.js';
export const swatches=palette=>`<svg viewBox="0 0 100 26" aria-hidden="true">${palette.map((fill,i)=>`<rect x="${i*100/palette.length}" width="${100/palette.length}" height="26" fill="${fill}"/>`).join('')}</svg>`;
export function setWire(recipe,from,to,i){
  const copy=structuredClone(recipe);
  const target=copy.nodes.find(n=>n.id===to);target.inputs[i]=from;
  return parsePattern(copy);
}
export function ruleName(id){
  return rules.find(([rule])=>rule===id)[1];
}
