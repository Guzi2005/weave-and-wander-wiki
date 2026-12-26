import {canShiftRow,netColumn,netRise,site,slots,neighbors,edgeLoops,triangleEdge,fourBeadDiamond} from './weave-model.js';
import {isRocaille} from './rocailles.js';

export function beadLayout(d,flat=false){
  const {cols,rows,kind,grid,cells,fringe}=d;
  const four=grid==='net4',lace=grid==='lace',net=grid==='net',cross=four||grid==='cross'||lace,collar=kind==='collar'&&!flat;
  const triangles=!four&&triangleEdge(d);
  const pitch=(d.pitch??100)/100;
  const dx=(four?1.05:lace&&flat?2.4:lace?1.48:net?1.8:cross?.76:1.06)*pitch;
  const dy=(four?1.05*netRise:lace&&flat?2.4:lace?1.45:net?2.45:cross?.81:1.06)*pitch;
  const span=(cols-1)*dx,arc=Math.min(d.arc?d.arc*Math.PI/180:lace?3.94:4.85,span/Math.max(6,rows*.94));
  const r=span/arc,mid=(cols-1)/2;
  const sites=[],insets=[],beads=[],links=[],hardware=[],counts=d.palette.map(()=>0);
  function project(x,y){
    if(grid==='brick'&&y<fringe){
      const parity=d.parity??1;
      if(d.offsetAxis==='column'){if(x%2===parity)y+=.5}
      else if(y%2===parity)x+=.5;
    }
    if(d.rowShifts&&canShiftRow(d,y))x+=(d.rowShifts[y]??0)/2;
    const spread=flat||kind!=='ear'?0:Math.max(0,y-fringe+1)*.011;
    const u=(x-mid)*dx*(1+spread);
    const v=Math.min(y,fringe)*dy+Math.max(0,y-fringe)*1.05;
    const angle=collar?u/r:0;
    return collar?{x:(r+v)*Math.sin(angle),y:(r+v)*Math.cos(angle),angle:-angle}:{x:u,y:v,angle:0};
  }
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    if(!site(d,x,y)||['loops','off'].includes(d.drops)&&y>=fringe)continue;
    const i=y*cols+x,slot=slots.indexOf(cells[i]);
    const motif=fourBeadDiamond(d,x,y);
    const col=four&&y<fringe?netColumn(x,y):motif?.col??(triangles&&y===1?x+(x%4===0?.5:-.5):x);
    const p={...project(col,motif?.row??y),i,slot,col:x,row:y,scale:(d.diameters?.[slot]??100)/100};
    if(four&&y<fringe){
      p.displayCol=col;
      if(y<3){
        p.bridge=!y&&x%2===0;
        if(!p.bridge)p.triangle=Math.floor(x/2);
      }
      if(y%3){
        const direction=(x+Math.floor(y/3))%2?1:-1;
        p.angle+=Math.atan2(dy,direction*dx/3);
      }
    }
    if(motif){
      p.part=motif.part;p.displayCol=col;p.displayRow=motif.row;p.scale*=motif.scale;
    }
    if(triangles&&y<3){
      p.triangle=Math.floor(x/4);
      p.bridge=y===0&&x%4===3;
      p.displayCol=col;
      p.scale*=p.bridge?1.2:.92;
    }
    sites[i]=p;
    if(slot>=0){beads.push(p);counts[slot]++}
  }
  // Work out the thread network from the occupied sites. Each connection
  // occurs once, even where several diamonds meet at a single seed bead.
  const seen=new Set();
  function link(a,b,tube=false){
    if(!a||!b||a.slot<0||b.slot<0||a===b)return;
    const key=Math.min(a.i,b.i)+'/'+Math.max(a.i,b.i);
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
        insets.push({parent:t<=.5?a:b,scale:(d.diameters?.[slot]??100)/100,col:a.col+(b.col-a.col)*t,row:a.row+(b.row-a.row)*t,x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,angle:0,slot});
        (links.at(-1).via??=[]).push(insets.at(-1));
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
      if(prev&&(!net&&!cross||y===0)&&!(triangles&&y<3))link(prev,p);
      prev=p;
    }
  }
  for(const run of edgeLoops(d)){
    let prev=sites[run.row*cols+run.start];
    const start=prev,end=sites[run.row*cols+run.end];
    for(const bead of run.beads){
      const p={...bead,...project(bead.col,bead.row),i:sites.length};
      if(bead.theta!==undefined){
        // Construct in the chord frame after projection, keeping every arch circular.
        const u=(end.x-start.x)/2,v=(end.y-start.y)/2;
        const c=Math.cos(bead.theta),s=Math.sin(bead.theta);
        p.x=start.x+u*(1-c)-v*s;p.y=start.y+v*(1-c)+u*s;
        p.angle=Math.atan2(v,u)+Math.PI/2-bead.theta;
        if(flat){p.displayRow=p.y/dy;p.displayCol=mid+p.x/dx}
      }
      sites.push(p);
      if(p.slot>=0){beads.push(p);counts[p.slot]++}
      link(prev,p);prev=p;
    }
    link(prev,sites[run.row*cols+run.end]);
  }
  if(collar){
    // Account for the widening spacing around the outer rim without
    // treating a deliberately skipped site as one enormous bead.
    for(const {a,b,via=[],tube} of links){
      if(tube)continue;
      const spacing=Math.hypot(a.x-b.x,a.y-b.y)/(1+via.length)/pitch;
      const factor=Math.min(1.38,spacing*(d.form==='seed'||isRocaille(d.form)?1.14:1.04));
      for(const p of [a,...via,b])p.contact=Math.max(p.contact??1,factor);
    }
  }
  let tieTop=Infinity;
  const attachments=[];
  const path=(s,weight=.14,strand=0)=>hardware.push({s,weight,strand});
  function loop(x,y,radius){path(`M${x-radius} ${y}a${radius} ${radius} 0 1 0 ${2*radius} 0a${radius} ${radius} 0 1 0 ${-2*radius} 0`)}
  if(!flat&&beads.length){
    if(kind==='band'||kind==='choker'){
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
    }else if(kind==='gerdan'){
      path(`M${-10*dx} 0Q0 -7 ${10*dx} 0`,.32);
    }else if(kind==='pin'){
      const x=span/2+1;
      path(`M${-x} -1H${x}q1.7 -1 0 -2.7H${-x}q-1.8 1.8 0 2.7Z`,.2);
      loop(x,-2.35,1.27);path(`M${-x} -.9q-2 -1.5 0 -3h2.4`,.43);
      for(const p of beads.filter(p=>p.row===0))attachments.push([p,{x:p.x,y:-1.05}]);
    }else{
      const rim=beads.filter(p=>p.row===beads[0].row);
      const left=rim[0],right=rim.at(-1);
      if(d.closure==='cord'){
        // Work in bead diameters. Wind surplus cord in the empty centre
        // so long ties do not force the necklace off the canvas.
        const length=(d.cordLength??15)*10/d.size,steps=Math.ceil(length*5);
        for(const p of [left,right]){
          const side=Math.sign(p.x),reach=Math.max(2,Math.abs(p.x)*.70);
          const radius=Math.min(8,reach*.36);
          let x=p.x,y=p.y;
          const paths=[-1,1].map(()=> 'M'+x+' '+y);
          for(let j=1;j<=steps;j++){
            const t=j*length/steps;
            const a=t<reach?.88*(1-t/reach):-Math.log1p(.088*(t-reach)/radius)/.088;
            x-=side*Math.cos(a)*length/steps;
            y-=Math.sin(a)*length/steps;
            const offset=.096*Math.sin(t*4.7);
            paths.forEach((_,i)=>{
              const v=i?offset:-offset;
              paths[i]+='L'+(x+side*v*Math.sin(a))+' '+(y-v*Math.cos(a));
            });
            tieTop=Math.min(tieTop,y-.5);
          }
          paths.forEach((s,i)=>path(s,.18,i?1:-1));
        }
        }else{
        for(const p of [left,right]){
          loop(p.x,p.y-.87,.62);
          attachments.push([p,{x:p.x,y:p.y-.3}]);
        }
        // Link centres follow the arc between the two end rings. Narrow
        // links alternate with face-on links, ending in a sprung hook.
        const half=(right.x-left.x)/2, rise=Math.min(half*.32,lace?8:5);
        const top=left.y-.87-rise;
        const chainY=x=>top+rise*(x/half)**2;
        if(half>2.6){
          for(const side of [-1,1]){
            const gap=1.55,steps=Math.max(1,Math.round((half-gap)/1.04));
            const step=(half-gap)/steps;
            for(let i=0;i<steps;i++){
              const x=side*(gap+step*(i+.5)),y=chainY(x);
              const slope=2*rise*x/(half*half),angle=Math.atan(slope)*180/Math.PI;
              const u=step*.72,v=u*slope,rx=Math.hypot(u,v),ry=i%2?.21:.47;
              const arc=`a${rx} ${ry} ${angle} 0 1`;
              path(`M${x-u} ${y-v}${arc} ${2*u} ${2*v}${arc} ${-2*u} ${-2*v}`,.21);
            }
            loop(side*gap,chainY(gap),.49);
          }
          path(`M-1.23 ${top}c.15-1.19 2.35-1.32 2.55-.13s-2.03 1.31-2.55.13Z`,.32);
          path(`M-.54 ${top-.77}l.13-.54m.35 2.16.77-.48`,.21);
        }else path(`M${left.x} ${left.y-.87}Q0 ${top-rise} ${right.x} ${right.y-.87}`,.23);
      }
    }
  }
  const all=sites.filter(Boolean),xs=all.map(p=>p.x),ys=all.map(p=>p.y);
  const pad=flat?1:kind==='band'?3:kind==='pin'?3.2:1.45;
  const x0=Math.min(...xs)-pad,x1=Math.max(...xs)+(!flat&&kind==='ear'?Math.max(pad,4.6-span/2):pad);
  const y0=Math.min(tieTop,kind==='collar'&&!flat&&d.closure!=='cord'?project(0,0).y-11:Infinity,Math.min(...ys)-(flat?1:kind==='ear'?9:kind==='collar'&&d.closure==='cord'?1:kind==='collar'&&lace?8:kind==='pin'||kind==='collar'?5:1.45));
  const y1=Math.max(...ys)+1.5;
  return {flat,sites,insets,beads,counts,links,attachments,hardware,x0,y0,w:x1-x0,h:y1-y0+1,dx,dy};
}
