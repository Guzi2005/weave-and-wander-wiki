import {site,slots,neighbors} from './weave-model.js';

export function beadLayout(d,flat=false){
  const {cols,rows,kind,grid,cells,fringe}=d;
  const lace=grid==='lace',net=grid==='net',cross=grid==='cross'||lace,collar=kind==='collar'&&!flat;
  const dx=lace&&flat?2.4:lace?1.48:net?1.8:cross?.76:1.06,dy=lace&&flat?2.4:lace?1.45:net?2.45:cross?.81:1.06;
  const span=(cols-1)*dx,arc=Math.min(lace?3.94:4.85,span/Math.max(6,rows*.94));
  const r=span/arc,mid=(cols-1)/2;
  const sites=[],insets=[],beads=[],links=[],hardware=[],counts=d.palette.map(()=>0);
  function project(x,y){
    const spread=flat||kind!=='ear'?0:Math.max(0,y-fringe+1)*.011;
    const u=(x-mid+(grid==='brick'&&y<fringe&&y%2?.5:0))*dx*(1+spread);
    const v=Math.min(y,fringe)*dy+Math.max(0,y-fringe)*1.05;
    const angle=collar?u/r:0;
    return collar?{x:(r+v)*Math.sin(angle),y:(r+v)*Math.cos(angle),angle:-angle}:{x:u,y:v,angle:0};
  }
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    if(!site(d,x,y))continue;
    const i=y*cols+x,slot=slots.indexOf(cells[i]);
    const p={...project(x,y),i,slot,col:x,row:y};
    sites[i]=p;
    if(slot>=0){beads.push(p);counts[slot]++}
  }
  // Work out the thread network from the occupied sites. Each connection
  // occurs once, even where several diamonds meet at a single seed bead.
  const seen=new Set();
  function link(a,b,tube=false){
    if(!a||!b||a.slot<0||b.slot<0||a===b)return;
    const key=Math.min(a.i,b.i)*cells.length+Math.max(a.i,b.i);
    if(seen.has(key))return;
    seen.add(key);links.push({a,b,tube});
    if(tube)counts[d.link]++;
    if(lace&&Math.max(a.row,b.row)<fringe&&Math.abs(a.col-b.col)<=2){
      // Use the dressed radius for both views so flattening preserves quantities.
      const dr=(a.row-b.row)*1.45;
      const radius=Math.max((cols-1)*1.48/3.94,6,rows*.94);
      const width=(a.col-b.col)*1.48*(kind==='collar'?1+(a.row+b.row)*1.45/(2*radius):1);
      const steps=Math.min(4,Math.round(Math.hypot(width,dr)));
      for(let k=1;k<steps;k++){
        const t=k/steps,slot=(t<=.5?a:b).slot;
        insets.push({parent:t<=.5?a:b,x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,angle:0,slot});
        counts[slot]++;
      }
    }
  }
  for(const a of beads){
    for(const j of neighbors(d,a.col,a.row)){
      const b=sites[j];
      link(a,b,net&&a.row!==b.row&&Math.max(a.row,b.row)<fringe);
    }
  }
  // A cut-out may interrupt a row. Carry the thread to the next bead.
  for(let x=0;x<cols;x++){
    let prev;
    for(let y=0;y<rows;y++){
      const p=sites[y*cols+x];
      if(!p||p.slot<0)continue;
      if(prev&&(y>=fringe||!net&&!cross&&y-prev.row>1))link(prev,p);
      if(y===fringe&&!prev&&fringe>0)link(sites[(y-1)*cols+x+(x===0?1:-1)],p);
      prev=p;
    }
  }
  for(let y=0;y<fringe;y++){
    let prev;
    for(let x=0;x<cols;x++){
      const p=sites[y*cols+x];
      if(!p||p.slot<0)continue;
      if(prev&&(!net&&!cross||y===0))link(prev,p);
      prev=p;
    }
  }
  const attachments=[];
  const path=(s,weight=.14)=>hardware.push({s,weight});
  function loop(x,y,radius){path(`M${x-radius} ${y}a${radius} ${radius} 0 1 0 ${2*radius} 0a${radius} ${radius} 0 1 0 ${-2*radius} 0`)}
  if(!flat&&beads.length){
    if(kind==='band'){
      for(const sign of [-1,1]){
        const x=sign*(span/2+1),h=(rows-1)*dy;
        path(`M${x} -0.4V${h+.4}`,.74);
        loop(x+sign*.88,h/2,.69);
        path(`M${x+sign*.16} -.4V${h+.4}`,.1);
        for(let y=0;y<rows;y++){
          const end=sites[y*cols+(sign<0?0:cols-1)]||sites[y*cols+(sign<0?1:cols-2)];
          if(end?.slot>=0)attachments.push([end,{x,y:end.y}]);
        }
      }
    }else if(kind==='ear'){
      const top=beads.filter(p=>p.row===beads[0].row).reduce((a,b)=>Math.abs(a.x)<=Math.abs(b.x)?a:b),x=top.x,y=top.y;
      loop(x,y-1.12,.77);
      path(`M${x} ${y-1.9}c-1 -1.1 1.7 -1.3 .4 -2.5C${x-2} ${y-8} ${x+3} ${y-9} ${x+3.4} ${y-4}l.8 3`,.19);
      for(let i=0;i<3;i++)path(`M${x-.53} ${y-2.6-i*.28}l1.23 -.15`,.22);
      attachments.push([top,{x,y:y-.5}]);
    }else if(kind==='pin'){
      const x=span/2+1;
      path(`M${-x} -1H${x}q1.7 -1 0 -2.7H${-x}q-1.8 1.8 0 2.7Z`,.2);
      loop(x,-2.35,1.27);path(`M${-x} -.9q-2 -1.5 0 -3h2.4`,.43);
      for(const p of beads.filter(p=>p.row===0))attachments.push([p,{x:p.x,y:-1.05}]);
    }else{
      const left=project(0,0),right=project(cols-1,0);
      for(const p of [left,right]){
        loop(p.x,p.y-.87,.62);
        attachments.push([p,{x:p.x,y:p.y-.3}]);
      }
      if(lace){
        for(const p of [left,right]){
          const end=p.x*.18;
          path(`M${p.x} ${p.y-1.4} Q${p.x*.7} ${p.y-5} 0 ${p.y-3} q${end*2} -5 ${end*1.5} -1 Q${end} ${p.y-1} 0 ${p.y-3} l${-end} 6`,.38);
        }
      }else{
      const len=right.x-left.x,steps=Math.max(2,Math.ceil(len/.83));
      for(let i=1;i<steps;i++)loop(left.x+len*i/steps,left.y-.87-1.55*Math.sin(Math.PI*i/steps),.47);
      }
    }
  }
  const all=sites.filter(Boolean),xs=all.map(p=>p.x),ys=all.map(p=>p.y);
  const pad=flat?1:kind==='band'?3:kind==='pin'?3.2:1.45;
  const x0=Math.min(...xs)-pad,x1=Math.max(...xs)+(!flat&&kind==='ear'?Math.max(pad,4.6-span/2):pad);
  const y0=Math.min(...ys)-(flat?1:kind==='ear'?9:kind==='collar'&&lace?8:kind==='pin'||kind==='collar'?5:1.45);
  const y1=Math.max(...ys)+1.5;
  return {sites,insets,beads,counts,links,attachments,hardware,x0,y0,w:x1-x0,h:y1-y0+1,dx,dy};
}
