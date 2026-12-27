import {catalog,recipe} from './routes.js';
import {beadWidth} from '../beads/mesh.js';
import {parseBead} from '../beads/recipe.js';
import {weave,distance} from './weave.js';

export const ornaments={bead:'圆珠',facet:'切面珠',tassel:'束头长穗'};
export const fringe={length:[72,32,220],gauge:[100,45,160],density:[60,10,100],strands:[32,4,64]};
export const defaultFringe=()=>Object.fromEntries(Object.entries(fringe).map(([k,[v]])=>[k,v]));
export const beadRadius=node=>node.bead?1.5*node.bead.size:15;
export const bore=node=>node.bead?beadRadius(node)*beadWidth(node.bead):15;
export function moduleFor(id,input){
  const custom=Object.hasOwn(ornaments,id);
  const state=custom?null:structuredClone(input||recipe(id));
  const name=custom?ornaments[id]:catalog.find(p=>p.id===state.id).title;
  return {name,kind:custom?id:'knot',...(id==='tassel'?{fringe:defaultFringe()}:{}),state,x:0,y:0,size:100,angle:0,color:custom?id==='tassel'?'#b02b29':'#227865':state.colors[0]};
}
export function project(node){
  const {kind,state,x,y,size,angle}=node;
  const primitive=kind==='knot'?weave(state):null;
  const [a,b,c,d]=primitive?.box||[-15,-23,15,23];
  const scale=size/100,rad=angle*Math.PI/180,u=Math.cos(rad)*scale,v=Math.sin(rad)*scale;
  const transform=([px,py])=>{
    const i=px-(a+c)/2,j=py-(b+d)/2;
    return [x+i*u-j*v,y+i*v+j*u];
  };
  const half=node.bead?bore(node)+8:23;
  const paths=primitive?.paths||[{points:[[0,-half],[0,kind==='tassel'?-5:half]],closed:false}];
  const ports=[],lines=paths.map((p,i)=>{
    const points=p.points.map(transform);
    if(!p.closed){
      ports.push({key:i*2,p:points[0]});
      if(kind!=='tassel')ports.push({key:i*2+1,p:points.at(-1)});
    }
    return {...p,points,radius:p.radius?scale*p.radius:undefined};
  });
  // A top bight has no loose end to splice. Pass a short return loop
  // around its uppermost strand, leaving the original two tails usable.
  if(node.hanger&&primitive){
    const [x,y]=primitive.lines.flatMap(l=>l.points).reduce((a,b)=>b[1]<a[1]?b:a);
    const points=[[0,-28],[-7,-11],[-7,7],[0,12],[7,7],[7,-11],[2,-18]].map(([dx,dy])=>transform([x+dx,y+dy]));
    ports.push({key:lines.length*2,p:points[0]});
    lines.push({points,closed:false,radius:6,eye:transform([x,y])});
  }
  const cuts=(primitive?.cuts||[]).map(({x,y,pair})=>{
    const hit=pair.find(h=>h.up),l=primitive.lines[hit.line];
    const j=l.points.findIndex(p=>p[2]>hit.d);
    const start=transform(l.points[Math.max(0,j-1)]),end=transform(l.points[j<0?l.points.length-1:j]);
    return {upper:hit.layer,lower:pair.find(h=>!h.up).layer,p:transform([x,y]),dx:end[0]-start[0],dy:end[1]-start[1]};
  });
  return {ports,lines,cuts,center:transform([0,0]),top:transform([0,-23]),height:(d-b)*scale};
}
export function plug(graph,a,b){
  if(a===b)return;
  graph.edges=graph.edges.filter(e=>!e.includes(a)&&!e.includes(b));
  graph.edges.push([a,b]);
}
export function addModule(graph,node){
  const last=graph.nodes.at(-1),n=graph.nodes.length;
  if(last){
    const before=project(last),after=project(node);
    node.x=last.x;
    node.y=last.y+(before.height+after.height)/2+25;
    const avail=before.ports.filter(k=>!graph.edges.flat().includes((n-1)+':'+k.key));
    const sort=(a,b)=>a.p[1]-b.p[1]||a.p[0]-b.p[0];
    const output=avail.sort(sort).at(-1),input=after.ports.sort(sort)[0];
    if(output&&input)plug(graph,(n-1)+':'+output.key,n+':'+input.key);
  }
  graph.nodes.push(node);
}
// An ornament continues a free, downward-facing end. Never displace a wire
// or use the top of a pendant as an output.
export function hangingEnds(graph,index){
  const node=graph.nodes[index];
  if(!node||node.kind==='tassel')return [];
  const used=new Set(graph.edges.flat());
  return project(node).ports.filter(({key,p})=>p[1]>=node.y-1e-6&&!used.has(index+':'+key))
    .sort((a,b)=>a.p[0]-b.p[0]);
}
export function hang(graph,index,kind,port){
  const sample=typeof kind==='object'&&kind?.bead?parseBead(kind.bead):null;
  const knot=catalog.find(k=>k.id===kind);
  if(!knot&&!sample&&!Object.hasOwn(ornaments,kind))return [];
  const available=hangingEnds(graph,index);
  const ends=available.filter(o=>port==='both'?available.length===2:o.key===Number(port));
  if(!ends.length||graph.nodes.length+ends.length>16)return [];
  const added=[],part=project(graph.nodes[index]);
  const bottom=Math.max(...part.lines.map(l=>l.points.reduce((y,p)=>Math.max(p[1],y),-Infinity)));
  for(const {key,p} of ends){
    const node=moduleFor(sample?'bead':kind),id=graph.nodes.length;
    if(sample){node.bead=structuredClone(sample);node.color=sample.color;}
    if(kind==='tassel'||knot)node.color=graph.nodes[index].kind==='knot'?graph.nodes[index].color:graph.nodes[0].color;
    let child=project(node);
    if(knot&&!child.ports.some(o=>o.p[1]<-child.height*.24)){
      node.hanger=true;child=project(node);
    }
    const inlet=child.ports.reduce((a,b)=>b.p[1]<a.p[1]?b:a);
    const bounds=child.lines.flatMap(l=>l.points);
    const reach=knot?Math.max(...bounds.map(q=>Math.abs(q[0]))):kind==='tassel'?20:beadRadius(node);
    const spread=ends.length===2?Math.max(0,reach+5-(ends[1].p[0]-ends[0].p[0])/2):0;
    node.x=p[0]+(added.length?spread:-spread)-(node.hanger?inlet.p[0]:0);
    node.y=Math.max(bottom,p[1])+(graph.nodes[index].kind==='knot'?15:7)-Math.min(...bounds.map(q=>q[1]));
    graph.nodes.push(node);
    plug(graph,index+':'+key,id+':'+inlet.key);
    added.push(id);
  }
  return added;
}
export function removeModule(graph,i){
  graph.nodes.splice(i,1);
  graph.edges=graph.edges.filter(e=>!e.some(k=>k.startsWith(i+':'))).map(e=>e.map(k=>{
    const [n,s]=k.split(':');return (+n>i?n-1:n)+':'+s;
  }));
}
// Walk joined ends as continuous paths, reversing the local order when needed.
// Matched crossings retain the parent's over-strand, including mirrored traversal.
export function compose(s){
  const {nodes,edges}=s.graph,parts=nodes.map(project);
  const links=new Map(edges.flatMap(([a,b])=>[[a,b],[b,a]]));
  const visited=new Set(),paths=[],colors=[],pieces=[],wire=new Map();
  const ports=parts.flatMap((part,i)=>part.ports.map(p=>({...p,key:i+':'+p.key})));
  function trace(key){
    const points=[],spans=[];
    let closed=false,next=key;
    while(next){
      const [n,p]=next.split(':').map(Number),index=p>>1,id=n+':'+index;
      if(visited.has(id)){closed=next===key;break;}
      visited.add(id);
      const line=parts[n].lines[index],local=line.points.slice();
      if(p%2)local.reverse();
      if(line.closed)closed=true;
      if(points.length){
        const a=points.at(-1),b=local[0];
        points.push([(2*a[0]+b[0])/3,(2*a[1]+b[1])/3],[(a[0]+2*b[0])/3,(a[1]+2*b[1])/3]);
      }
      spans.push({n,index});points.push(...local);
      next=links.get(n+':'+(p^1));
    }
    if(!points.length)return;
    const start=spans.find(({n,index})=>nodes[n].kind==='knot'&&!parts[n].lines[index].eye)||spans[0];
    const first=nodes[start.n];
    for(const {n,index} of spans){
      wire.set(n+':'+index,paths.length);
      if(!parts[n].lines[index].eye)pieces[n]??=paths.length;
    }
    colors.push(first.color);
    const knots=spans.filter(({n})=>nodes[n].kind==='knot');
    paths.push({points,closed,radius:knots.length>1?14:parts[start.n].lines[start.index].radius,
      strands:first.hanger&&!parts[start.n].lines[start.index].eye?first.state.count:null});
  }
  ports.filter(p=>!links.has(p.key)).forEach(p=>trace(p.key));
  parts.forEach((part,i)=>part.lines.forEach((l,j)=>trace(i+':'+(j*2))));
  const g=weave({...s,graph:null,id:'coin',paths,flip:{}});
  const originals=parts.flatMap(q=>q.cuts);
  for(const cut of g.cuts){
    let found,nearest=3;
    for(const h of originals){const d=distance(h.p,[cut.x,cut.y]);if(d<nearest){found=h;nearest=d;}}
    const [a,b]=cut.pair;
    if(found){
      const along=h=>{
        const q=g.lines[h.line].points,j=Math.max(1,q.findIndex(p=>p[2]>h.d));
        const dx=q[j][0]-q[j-1][0],dy=q[j][1]-q[j-1][1];
        return Math.abs(dx*found.dx+dy*found.dy)/(Math.hypot(dx,dy)||1);
      };
      a.up=along(a)>along(b);
      if(found.upper!=null){
        a.layer=a.up?found.upper:found.lower;b.layer=a.up?found.lower:found.upper;
      }
    }
    a.up=a.up!==!!s.flip[a.id];b.up=!a.up;
  }
  g.lines.forEach((l,i)=>{l.color=colors[i];l.count=paths[i].strands??s.count;});
  g.modules=nodes.map((n,i)=>{
    const part=parts[i],line=g.lines[pieces[i]],p=n.kind==='tassel'?part.top:part.center;
    let near=Infinity,fraction=0;
    for(let j=1;j<line.points.length;j++){
      const a=line.points[j-1],b=line.points[j],dx=b[0]-a[0],dy=b[1]-a[1];
      const t=Math.min(1,Math.max(0,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)));
      const dist=distance(p,[a[0]+dx*t,a[1]+dy*t]);
      if(dist<near){near=dist;fraction=(a[2]+t*(b[2]-a[2]))/line.len;}
    }
    return {...n,p,fraction,line:line.index};
  });
  // Bind each return loop to the actual strand of the child, even when
  // traversal of the parent has reversed the order of its line ends.
  g.eyes=[];
  parts.forEach((part,i)=>{
    const eye=part.lines.at(-1)?.eye;
    if(!eye)return;
    const locate=(index,p)=>{
      const line=g.lines[wire.get(i+':'+index)];
      const q=line.points.reduce((a,b)=>distance(a,p)<distance(b,p)?a:b);
      return {line:line.index,u:q[2]/line.len,gap:distance(q,p)};
    };
    const local=part.lines.slice(0,-1).map((_,j)=>locate(j,eye)).sort((a,b)=>a.gap-b.gap)[0];
    const loop=part.lines.at(-1);
    g.eyes.push({local,loop:locate(part.lines.length-1,loop.points[3]),end:locate(part.lines.length-1,loop.points.at(-1))});
  });
  g.ports=ports;
  for(const n of g.modules){
    if(n.kind==='knot')continue;
    const r=n.size/100*Math.max(18,beadRadius(n)*(n.bead?.form?.depth||1),bore(n));
    const drop=n.kind==='tassel'?(27+n.fringe.length)*n.size/100:r;
    g.box=[Math.min(g.box[0],n.p[0]-r),Math.min(g.box[1],n.p[1]-r),Math.max(g.box[2],n.p[0]+r),Math.max(g.box[3],n.p[1]+drop)];
  }
  return g;
}
