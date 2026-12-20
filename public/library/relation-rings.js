import {arrowFor} from './relation-art.js';

const tau=Math.PI*2;
const radiusFor=(count,gap)=>count<2?0:gap/(2*Math.sin(Math.PI/count));

// A lane is owned by the current set of visible entries, never by an
// expansion depth. Keep source arcs distinct inside a shared category.
export function regroupRings(model,old,bounds,view,clicked){
  const {root,nodes,edges}=model;
  const pitch=bounds.ringPitch;
  const parents=new Map(nodes.flatMap(h=>h.children.map(n=>[n,h])));
  const groups=new Map();
  for(const n of parents.keys()){
    if(!groups.has(n.kind))groups.set(n.kind,{members:[],depth:Infinity});
    const g=groups.get(n.kind);
    g.depth=Math.min(g.depth,n.depth);
    g.members.push(n);
  }
  const queue=[...groups.values()].sort((a,b)=>a.depth-b.depth);
  const gap=Math.max(pitch-34,Math.min(pitch*.82,105),...nodes.map(n=>2*n.r+6));
  const first=Math.max(pitch/2+90,root.r+gap*.65);
  const rows=[];
  // Look past a large group for whole types that fit this lane. Split
  // oversized sets at source boundaries before splitting a source.
  while(queue.length){
    const radius=first+rows.length*pitch;
    const limit=Math.floor(Math.PI/Math.asin(Math.min(1,gap/(2*(radius+pitch*.36)))));
    const row=[];
    for(let i=0;i<queue.length;){
      const g=queue[i];
      if(g.members.length>limit-row.length){i++;continue}
      row.push(...g.members);
      queue.splice(i,1);
    }
    if(!row.length){
      const g=queue[0];
      const hubs=g.members.filter(n=>n.children.length);
      let take=limit;
      // A small increase in radius costs less than a nearly empty last row.
      if(!hubs.length&&radiusFor(g.members.length,gap)<=radius+pitch*.64){
        rows.push(queue.shift().members);
        continue;
      }
      if(hubs.length&&hubs.length<=limit){
        take=hubs.length;
        g.members.sort((a,b)=>Number(!a.children.length)-Number(!b.children.length));
      }else{
        while(take&&parents.get(g.members[take-1])===parents.get(g.members[take]))take--;
        if(take<limit*.6)take=limit;
      }
      row.push(...g.members.splice(0,take));
    }
    rows.push(row);
  }
  const firstRadius=Math.max(first,...rows.map((row,i)=>radiusFor(row.length,gap)-i*pitch));
  root.x=root.y=0;
  const sectors=[],placed=new Set([root]);
  const priorAngle=n=>{
    const p=old.get(n.href);
    if(p)return Math.atan2(p.py??p.y,p.px??p.x);
    const hub=parents.get(n);
    if(hub!==root&&placed.has(hub))return Math.atan2(hub.y,hub.x);
  };
  for(const [i,row] of rows.entries()){
    const r=firstRadius+i*pitch;
    // Leave a free arc for dragging unless the row really fills the circle.
    const step=Math.min(tau/row.length,2*Math.asin(Math.min(1,gap/(2*r)))*1.18);
    // Use old bearings as soft preferences. No old radius is reserved.
    let dx=0,dy=0;
    for(const [j,n] of row.entries()){
      const angle=priorAngle(n);
      if(angle==null)continue;
      const weight=n.href===clicked?row.length+1:old.has(n.href)?1:.35;
      dx+=weight*Math.cos(angle-j*step);
      dy+=weight*Math.sin(angle-j*step);
    }
    const phase=Math.hypot(dx,dy)>.001?Math.atan2(dy,dx):-Math.PI/2;
    const inner=r-pitch/2,outer=r+pitch/2;
    let run;
    for(const [j,n] of row.entries()){
      const a=phase+j*step,hub=parents.get(n),edge=arrowFor(hub,n);
      n.x=r*Math.cos(a);n.y=r*Math.sin(a);
      n.compact=row.length>=9;
      n.narrow=view.width<620&&n.catalog;
      placed.add(n);
      const inward=edge.to===hub;
      if(!run||run.hub!==hub||run.members[0].kind!==n.kind||run.label!==edge.label||run.inward!==inward||run.contact!==edge.contact){
        run={hub,members:[],label:edge.label,inward,contact:edge.contact,concentric:true,packed:true,
          inner,outer,start:a-step/2,span:0,unpainted:true};
        sectors.push(run);
      }
      run.members.push(n);
      run.span=Math.min(tau-.0001,run.members.length*step);
      run.unpainted=!!edge.contact||run.members.length<2;
    }
  }
  const extent=firstRadius+(rows.length-.5)*pitch;
  const links=edges.map(({from,to,tree})=>({...arrowFor(from,to),tree}));
  return {layout:'圆环',reflow:true,ringPitch:pitch,firstRadius,sectors,links,cx:0,cy:0,width:2*extent,height:2*extent,
    anchors:new Set([root.href]),fixed:new Set([root.href]),view};
}
