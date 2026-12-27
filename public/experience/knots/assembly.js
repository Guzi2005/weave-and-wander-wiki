import {catalog,recipe} from './routes.js';
import {weave,distance} from './weave.js';

export const ornaments={bead:'圆珠',facet:'切面珠',tassel:'束头长穗'};
export function moduleFor(id,input){
  const custom=Object.hasOwn(ornaments,id);
  const state=custom?null:structuredClone(input||recipe(id));
  const name=custom?ornaments[id]:catalog.find(p=>p.id===state.id).title;
  return {name,kind:custom?id:'knot',state,x:0,y:0,size:100,angle:0,color:custom?id==='tassel'?'#b02b29':'#227865':state.colors[0]};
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
  const paths=primitive?.paths||[{points:[[0,-23],[0,23]],closed:false}];
  const ports=[],lines=paths.map((p,i)=>{
    const points=p.points.map(transform);
    if(!p.closed){
      ports.push({key:i*2,p:points[0]});
      if(kind!=='tassel')ports.push({key:i*2+1,p:points.at(-1)});
    }
    return {...p,points,radius:p.radius?scale*p.radius:undefined};
  });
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
  if(!Object.hasOwn(ornaments,kind))return [];
  const available=hangingEnds(graph,index);
  const ends=available.filter(o=>port==='both'?available.length===2:o.key===Number(port));
  if(!ends.length||graph.nodes.length+ends.length>16)return [];
  const added=[],part=project(graph.nodes[index]);
  const bottom=Math.max(...part.lines.map(l=>l.points.reduce((y,p)=>Math.max(p[1],y),-Infinity)));
  for(const {key,p} of ends){
    const node=moduleFor(kind),id=graph.nodes.length;
    const spread=ends.length===2?Math.max(0,20-(ends[1].p[0]-ends[0].p[0])/2):0;
    node.x=p[0]+(added.length?spread:-spread);
    node.y=Math.max(bottom,p[1])+(graph.nodes[index].kind==='knot'?38:29);
    if(kind==='tassel')node.color=graph.nodes[0].color;
    graph.nodes.push(node);
    plug(graph,index+':'+key,id+':0');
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
  const visited=new Set(),paths=[],colors=[],pieces=[];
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
    const start=spans.find(({n})=>nodes[n].kind==='knot')||spans[0];
    const first=nodes[start.n];
    for(const {n} of spans)pieces[n]??=paths.length;
    colors.push(first.color);
    const knots=spans.filter(({n})=>nodes[n].kind==='knot');
    paths.push({points,closed,radius:knots.length>1?14:parts[start.n].lines[start.index].radius});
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
  g.lines.forEach((l,i)=>{l.color=colors[i];});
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
  g.ports=ports;
  for(const n of g.modules){
    if(n.kind==='knot')continue;
    const r=n.size*.18;
    g.box=[Math.min(g.box[0],n.p[0]-r),Math.min(g.box[1],n.p[1]-r),Math.max(g.box[2],n.p[0]+r),Math.max(g.box[3],n.p[1]+(n.kind==='tassel'?6:1)*r)];
  }
  return g;
}
