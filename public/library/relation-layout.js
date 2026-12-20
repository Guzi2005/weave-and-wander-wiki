import {regroupRings} from './relation-rings.js';
import {turnSector} from './relation-turn.js';
import {clearance,footprints,packSector,imageFan,arcPlan} from './relation-packing.js';
import {arrowFor,subordinate} from './relation-art.js';

export const defaultForces={center:1,repel:1,link:1,distance:1};
// Scale the visual footprint before collision detection and fitting.
const sizes={ensemble:1.58,component:1.05,style:1.07,book:1.1,stamp:1.1,stampSeries:1.1,pattern:1.04,
  image:.96,category:.76,topic:.8,institutions:.88,websites:.88};
const factor=n=>sizes[n.kind]??(n.art==='model'?1.18:1);

// One scale per kind for the lifetime of the graph. The smallest fitted
// slot is safe even for a component orbit or a numbered motif plate.
function uniform(model,bounds){
  const radii=new Map();
  for(const n of model.nodes){
    const r=n===model.root?Math.min(n.r,46*factor(n)):n.r;
    radii.set(n.kind,Math.min(radii.get(n.kind)??Infinity,r));
  }
  for(const n of model.nodes)n.r=radii.get(n.kind);
  return bounds;
}

// Preserve catalogue order inside each group, including numbered sets.
function groupSiblings(parent,children){
  const groups=new Map();
  for(const n of children){
    const edge=arrowFor(parent,n);
    const key=n.kind||'record';
    if(!groups.has(key))groups.set(key,{near:false,runs:new Map()});
    const group=groups.get(key),run=JSON.stringify([edge.from===parent,edge.label,n.subgroup]);
    group.near||=subordinate(edge.label);
    if(!group.runs.has(run))group.runs.set(run,[]);
    group.runs.get(run).push(n);
  }
  return [...groups.values()].sort((a,b)=>Number(b.near)-Number(a.near))
    .flatMap(g=>[...g.runs.values()].flat());
}

// Two or more open boughs need separate crowns. Stack them on alternate
// sides of a clear central stem, with the broadest branches at the base.
function crownLayout(model,width){
  const {root,nodes,edges}=model;
  const portrait=width<620;
  if(root.children.filter(n=>n.children.length).length<2||root.children.length>12||
    root.children.some(n=>n.children.length>(portrait?30:64))||
    nodes.some(n=>n.depth>2||n.partOf||n.motifFamily||n.pageInfo))return;
  const branches=root.children.map(hub=>{
    const members=groupSiblings(hub,hub.children);
    const pitch=members.some(n=>n.catalog||n.kind==='ethnic')?158:112;
    const inner=100;
    if(!members.length)return {hub,members,outer:35,span:0};
    return {hub,members,pitch,inner,...arcPlan(members.length,inner,pitch,Math.PI*.59)};
  }).sort((a,b)=>b.outer-a.outer||b.members.length-a.members.length);
  const heights=[0,86],sectors=[];
  root.x=root.y=0;
  for(const n of nodes){
    n.r=34*factor(n);
    if(portrait&&n.catalog)n.narrow=true;
  }
  for(const branch of branches){
    const {hub,members,pitch,inner,outer,span,counts}=branch;
    const side=heights[0]<=heights[1]?0:1,sign=side?1:-1;
    if(portrait){
      // A tall crown uses short sprays, with a clear lane for the trunk.
      hub.x=sign*148;hub.y=-heights[side]-90;
      const rows=Math.ceil(members.length/3);
      for(let row=0,index=0;row<rows;row++){
        const slots=Math.ceil((members.length-index)/(rows-row));
        for(let j=0;j<slots;j++){
          const n=members[index++],dx=(j-(slots-1)/2)*132;
          n.x=sign*(205+dx);
          n.y=hub.y-110-row*99+Math.abs(dx)*.15;
        }
      }
      heights[side]+=rows*99+123;
      continue;
    }
    const lean=.24;
    const start=-Math.PI/2-span/2+sign*lean;
    hub.x=sign*(120+outer*Math.max(0,Math.sin(span/2)-lean));
    hub.y=-heights[side]-98;
    heights[side]+=outer+108;
    if(!members.length)continue;
    let index=0;
    counts.forEach((count,row)=>{
      const radius=inner+(row+.5)*pitch;
      for(let j=0;j<count;j++){
        const n=members[index++];
        const dx=radius*Math.sin(span/2)*(2*(j+.5)/count-1);
        n.x=hub.x+dx+sign*radius*lean;
        n.y=hub.y-Math.sqrt(radius*radius-dx*dx)+sign*dx*.1;
      }
    });
    sectors.push({hub,members,start,span,inner,outer,packed:true,unpainted:true,label:''});
  }
  const pad=portrait?72:100;
  const left=Math.min(...nodes.map(n=>n.x))-pad,right=Math.max(...nodes.map(n=>n.x))+pad;
  const top=Math.min(...nodes.map(n=>n.y))-65,bottom=root.r+16;
  return {layout:'扇形',crown:true,sectors,width:Math.max(width,right-left),height:bottom-top,
    cx:(left+right)/2,cy:(top+bottom)/2,links:edges.map(({from,to,tree})=>({...arrowFor(from,to),tree}))};
}
// Reserve a type's space once, then cut it back into source-specific
// wedges. arcPlan alternates direction between successive rows.
function sourceWedges(band,children,parents,pitch){
  const wedges=new Map();
  let index=0;
  for(const strip of band.bands||[band]){
    for(const [row,count] of strip.counts.entries()){
      const step=strip.span/count,inner=strip.inner+row*pitch;
      for(let i=0;i<count;){
        const hub=parents.get(children[index+i]);
        let end=i+1;
        while(end<count&&parents.get(children[index+end])===hub)end++;
        const start=strip.start+(row%2?count-end:i)*step;
        const piece={start,span:(end-i)*step,inner,outer:inner+pitch};
        if(!wedges.has(hub))wedges.set(hub,{...piece,bands:[],members:[]});
        const wedge=wedges.get(hub);
        wedge.bands.push(piece);
        wedge.outer=piece.outer;
        wedge.members.push(...children.slice(index+i,index+end));
        i=end;
      }
      index+=count;
    }
  }
  return wedges;
}

// Treat only visible component orbits and active plate layouts as reserved.
// A record that merely mentions an absent outfit should not freeze the graph.
function canReflow({nodes,edges,root}){
  // Keep the rectangular multi-row sectors of large administrative directories intact.
  if(root.catalog&&nodes.some(n=>n.children.length>12&&n.children.some(c=>c.kind==='region'||c.kind==='division')))return false;
  if(!nodes.some(n=>n.kind)||nodes.some(n=>n.pageInfo||n.motifFamily&&n.children.length>12))return false;
  if(edges.some(({from,to})=>from.partOf===to.href||to.partOf===from.href))return false;
  return true;
}

const autoFan=(count,width,cap)=>count<=cap*3+(width>=800?8:0);
export function growBranch(model,previous,bounds,clicked,view){
  if(view.automatic&&bounds.layout==='扇形'&&model.nodes.length>6){
    const size=Math.min(100,Math.max(49,view.width*.108));
    if(!autoFan(model.nodes.length-1,view.width,Math.max(3,Math.floor(view.width/(size*1.48)))))
      return arrange(model,view.width,'auto');
  }
  if(bounds.layout==='扇形'){
    const crown=crownLayout(model,view.width);
    if(crown)return uniform(model,crown);
    if(bounds.crown&&model.nodes.every(n=>n.depth<=2))return arrange(model,view.width,'fan');
  }
  const old=new Map(previous.nodes.map(n=>[n.href,n]));
  const radii=new Map(previous.nodes.map(n=>[n.kind,n.r]));
  const {x,y,width,height,scale}=view;
  const current=new Map(model.nodes.map(n=>[n.href,n]));
  const parents=new Map(model.nodes.flatMap(n=>n.children.map(c=>[c,n])));
  const regroup=bounds.layout==='圆环'&&!model.nodes.some(n=>n.pageInfo||n.partOf||n.motifFamily)
    &&!previous.nodes.some(n=>n.pageInfo);
  if(bounds.layout==='圆环'&&canReflow(model)){
    for(const n of model.nodes)n.r=radii.get(n.kind)??Math.min(46,bounds.ringPitch*.31)*factor(n);
    return regroupRings(model,old,bounds,view,clicked);
  }
  let rebuild=Infinity;
  if(regroup){
    for(const n of model.nodes){
      const prior=old.get(n.href);
      if(!prior||prior.depth!==n.depth||prior.connector!==n.connector)rebuild=Math.min(rebuild,n.depth);
    }
    for(const n of previous.nodes)if(!current.has(n.href))rebuild=Math.min(rebuild,n.depth);
    if(rebuild===1)return arrange(model,width,'ring');
    rebuild=Math.min(rebuild,2);
  }
  const anchors=new Set(),occupied=[],added=new Map();
  const fixed=new Set([model.root.href,clicked]);
  const shrinking=previous.nodes.some(n=>!current.has(n.href));
  for(const n of model.nodes){
    const prior=old.get(n.href);
    if(!prior||n.depth>=rebuild){
      const parent=parents.get(n);
      if(!added.has(parent))added.set(parent,[]);
      added.get(parent).push(n);
      fixed.add(parent.href);
      continue;
    }
    anchors.add(n.href);
    const restore=shrinking&&prior.rest&&!fixed.has(n.href);
    Object.assign(n,{x:restore?prior.rest.x:prior.px,y:restore?prior.rest.y:prior.py,
      r:prior.r,align:prior.align,narrow:prior.narrow,compact:prior.compact,packingScale:prior.packingScale,rest:prior.rest});
    occupied.push({node:n,x:(n.x+(prior.shift||0))*scale,y:n.y*scale,
      w:(prior.textWidth/2||n.r)*scale+4,h:(prior.textHeight/2||n.r)*scale+4});
  }
  const sectors=bounds.sectors.map(s=>({...s,
    bands:s.bands?.map(b=>({...b})),pageSlots:s.pageSlots?.map(p=>({...p})),hub:current.get(s.hub.href),
    members:s.members.map(m=>current.get(m.href)).filter(n=>n&&n.depth<rebuild)})).filter(s=>s.hub&&s.members.length);
  const links=model.edges.map(({from,to,tree})=>({...arrowFor(from,to),tree,
    orbit:from.partOf===to.href||to.partOf===from.href}));
  const overflow=(a,b,w,h)=>Math.max(0,w+10-x-a,x+a+w+10-width,h+10-y-b,y+b+h+10-height);
  const batches=[];
  for(const [parent,children] of [...added].sort(([a],[b])=>a.depth-b.depth)){
    if(bounds.layout!=='圆环'||parent.pageInfo||children.some(n=>n.partOf)){
      batches.push([parent,children]);
      continue;
    }
    const kinds=new Map();
    for(const n of children){
      if(!kinds.has(n.kind))kinds.set(n.kind,[]);
      kinds.get(n.kind).push(n);
    }
    for(const group of [...kinds.values()].sort((a,b)=>b.length-a.length))batches.push([parent,group]);
  }
  const pooled=new Map();
  if(regroup){
    for(const [parent,children] of batches){
      const key=JSON.stringify([parent.depth,children[0].kind]);
      if(!pooled.has(key))pooled.set(key,[parent,[]]);
      pooled.get(key)[1].push(...groupSiblings(parent,children));
    }
    batches.splice(0,batches.length,...[...pooled.values()].sort(([a,x],[b,y])=>a.depth-b.depth||y.length-x.length));
  }
  for(const [parent,children] of batches){
    const radial=bounds.layout!=='经典';
    if(radial&&!regroup)children.splice(0,children.length,...groupSiblings(parent,children));
    const sector=sectors.find(s=>s.members.includes(parent));
    const hub=sector?.hub||parents.get(parent)||model.root;
    const outward=parent===hub?-Math.PI/2:Math.atan2(parent.y-hub.y,parent.x-hub.x);
    const fan=bounds.layout==='扇形';
    // Side branches lean towards the crown rather than turning downwards.
    const angle=fan?Math.atan2(-.88+.48*Math.sin(outward),Math.cos(outward)):outward;
    const px=parent.x*scale,py=parent.y*scale;
    const font=Math.max(10,Math.min(16,18*scale));
    const count=children.length;
    const dims=children.map(n=>{
      const place=['region','division','ethnoRegion','ichCountry','worldMap'].includes(n.kind);
      const word=place||n.kind==='ethnic'||n.kind==='directory'&&n.catalog;
      if(!radii.has(n.kind))radii.set(n.kind,word?32:32*factor(n));
      n.r=radii.get(n.kind);
      const size=n.r*scale+5;
      const letters=Math.min(12,n.label?.length||0)+1+(n.expandable?(place?1:.72):0)+(n.tabIcon?1.5:0);
      const w=word?Math.max(place?font*3.2:0,letters*font/2+5):size;
      return {w,h:word?font*(place?1.98:.85)+5:size};
    });
    const base=Math.max(54,parent.r*scale+14);
    const parts=children.every(n=>n.partOf===parent.href);
    // Changing pages replaces the cards, not the wedge. Keep the full
    // slot list even on a short last page, so going back is reversible.
    const prior=old.get(parent.href);
    const previousSector=parent.pageInfo&&prior?.pageInfo&&parent.pageInfo.page!==prior.pageInfo.page&&
      bounds.sectors.find(s=>s.hub===prior&&s.members.length===prior.children.length);
    if(previousSector){
      const pageSlots=previousSector.pageSlots||previousSector.members.map(({x,y,r,compact,packingScale})=>({x,y,r,compact,packingScale}));
      if(pageSlots.length>=count&&children.length===parent.children.length){
        children.forEach((n,i)=>{
          Object.assign(n,pageSlots[Math.floor(i*pageSlots.length/count)],{r:radii.get(n.kind)});
          occupied.push({x:n.x*scale,y:n.y*scale,w:n.r*scale,h:n.r*scale});
        });
        sectors.push({...previousSector,hub:parent,members:children,pageSlots,packed:true});
        continue;
      }
    }
    const ring=bounds.layout==='圆环';
    const blocks=footprints(sectors,model.root);
    if(ring){
      // A small relationship may have no painted wedge. Its nodes still
      // occupy individual slots, not the entire remainder of their row.
      const reserved=new Set(sectors.flatMap(s=>s.members));
      for(const n of model.root.children){
        if(!anchors.has(n.href)||reserved.has(n))continue;
        const r=Math.hypot(n.x,n.y),half=bounds.ringPitch/2;
        const gap=Math.asin(Math.min(1,half/r));
        blocks.push({x:model.root.x,y:model.root.y,inner:r-half,outer:r+half,
          start:Math.atan2(n.y,n.x)-gap,span:2*gap});
      }
    }
    if(count>=9||parent.pageInfo||parts||ring||fan||sector&&parent.kind!=='ethnic'&&count>=2){
      const places=children.some(n=>['region','division','ethnoRegion','ichCountry'].includes(n.kind));
      const words=places||children.every(n=>n.kind==='directory'||n.kind==='ethnic');
      const directories=children.every(n=>n.kind==='directory');
      const compact=words&&(count>=9||(directories||radial&&width<500)&&count>=3);
      const gallery=!words&&count>=16&&children.every(n=>!n.catalog||n.kind==='image');
      const pitch=ring?bounds.ringPitch*scale:Math.max(...children.map(n=>2*n.r*scale+4),gallery?0:
        compact?(places?88:directories?98:74):Math.max(...dims.map(d=>Math.max(d.w*2,d.h*2)),44));
      const origin=ring?model.root:parent;
      const distance=regroup?Math.max(...children.map(n=>{
        const hub=parents.get(n);
        return Math.hypot(hub.x-origin.x,hub.y-origin.y);
      })):Math.hypot(parent.x-origin.x,parent.y-origin.y);
      const close=radial&&children.every(n=>subordinate(arrowFor(parent,n).label));
      const inner=ring?bounds.firstRadius+(Math.round((distance-bounds.firstRadius)/bounds.ringPitch)+.5)*bounds.ringPitch:
        (fan?Math.max(parent.r*scale+34,pitch*.92):
        close?Math.max(parent.r*scale+7,pitch*.45):Math.max(base,pitch*.65))/scale+distance;
      const w=pitch*.46,h=w;
      const score=(a,b)=>{
        let cost=overflow(a,b,w,h)*(radial&&width<500?2.4:.68);
        if(x+a<142&&y+b>height-65)cost+=160;
        for(const q of occupied)if(Math.abs(q.x-a)<q.w+w&&Math.abs(q.y-b)<q.h+h)cost+=280;
        return cost;
      };
      const protectedNodes=[model.root,...sectors.map(s=>s.hub)].filter(n=>n!==origin);
      const {slots,turns=[],...band}=packSector({origin,angle:ring?Math.atan2(parent.y-origin.y,parent.x-origin.x):angle,
        inner,pitch:pitch/scale,count,ring,fan,wide:gallery||!words&&count>=64,blocks,protectedNodes,scale,score});
      for(const [sector,angle] of turns){
        turnSector(sector,model.root,angle);
        for(const n of sector.members)n.rest=null;
      }
      if(turns.length)for(const q of occupied)if(q.node){
        q.x=(q.node.x+(q.node.shift||0))*scale;
        q.y=q.node.y*scale;
      }
      // Match the order of source wedges to their parents across the seam.
      if(regroup&&children.some(n=>parents.get(n)!==parent)&&!band.bands?.[1]){
        const mid=band.start+band.span/2;
        const order=n=>{
          const hub=parents.get(n);
          const a=Math.atan2(hub.y-origin.y,hub.x-origin.x)-mid;
          return Math.atan2(Math.sin(a),Math.cos(a));
        };
        children.sort((a,b)=>order(a)-order(b));
      }
      const loss=q=>overflow(q.x*scale,q.y*scale,w,h);
      if(!radial)slots.sort((a,b)=>loss(a)-loss(b));
      children.forEach((n,i)=>{
        const {x,y}=slots[i];
        n.x=x;n.y=y;n.compact=compact;n.packingScale=scale;
        if(radial&&width<620&&n.catalog)n.narrow=true;
        occupied.push({node:n,x:x*scale,y:y*scale,w,h});
      });
      if(parts)continue;
      const wedges=regroup&&children.some(n=>parents.get(n)!==parent)
        ?sourceWedges(band,children,parents,pitch/scale):[[parent,{...band,members:children}]];
      for(const [hub,wedge] of wedges){
        const first=arrowFor(hub,wedge.members[0]);
        const shared=wedge.members.every(n=>{
          const e=arrowFor(hub,n);
          return !e.contact&&e.label===first.label&&(e.to===hub)===(first.to===hub);
        });
        sectors.push({...wedge,hub,concentric:ring,packed:true,
          unpainted:!shared||wedge.members.length<2,inward:first.to===hub,label:first.label});
      }
      continue;
    }
    for(const [index,n] of children.entries()){
      const target=(index-(count-1)/2)*Math.min(.65,2.35/count);
      const {w,h}=dims[index];
      let best=Infinity,slot;
      for(let radius=base+Math.min(w,h);radius<=base+Math.min(w,h)+390;radius+=16){
        for(let j=-19;j<=19;j++){
          const offset=j*.15,dx=radius*Math.cos(angle+offset),dy=radius*Math.sin(angle+offset);
          const a=px+dx,b=py+dy;
          const inset=sector?Math.max(0,sector.outer*scale+h-Math.hypot(a-hub.x*scale,b-hub.y*scale)):0;
          const inward=Math.max(0,Math.abs(offset)-1.5);
          if(inward>0&&n.kind==='ethnic')continue;
          const controls=x+a-w<142&&y+b+h>height-64;
          const edge=Math.max(0,68-Math.min(x+a,width-x-a,y+b,height-y-b));
          let cost=radius+Math.abs(offset-target)*88+overflow(a,b,w,h)*40+inset*4+inward*310+(controls?800:0)+edge*4;
          if(cost>=best)continue;
          if(blocks.some(block=>clearance(block,a/scale,b/scale)*scale<Math.max(w,h)))cost+=50000;
          for(const q of occupied){
            if(Math.abs(q.x-a)<q.w+w&&Math.abs(q.y-b)<q.h+h)cost+=400;
            const t=((q.x-px)*dx+(q.y-py)*dy)/(radius*radius);
            if(t>.01&&t<1&&Math.abs(q.x-px-t*dx)<q.w&&Math.abs(q.y-py-t*dy)<q.h)cost+=90;
            if(cost>=best)break;
          }
          if(cost<best){best=cost;slot={x:a,y:b,w,h}}
        }
      }
      occupied.push(slot);
      n.x=slot.x/scale;n.y=slot.y/scale;
    }
  }
  const left=Math.min(...occupied.map(q=>q.x-q.w)),right=Math.max(...occupied.map(q=>q.x+q.w));
  const top=Math.min(...occupied.map(q=>q.y-q.h)),bottom=Math.max(...occupied.map(q=>q.y+q.h));
  return {layout:bounds.layout,ringPitch:bounds.ringPitch,firstRadius:bounds.firstRadius,crown:bounds.crown,links,sectors,anchors,fixed,view,cx:(left+right)/(2*scale),cy:(top+bottom)/(2*scale),
    width:(right-left+24)/scale,height:(bottom-top+24)/scale};
}

export function arrange(model,width,mode,forces=defaultForces,previous){
  const bounds=uniform(model,arrangeGraph(model,width,mode,forces,previous));
  if(bounds.layout==='圆环'){
    bounds.ringPitch??=bounds.sectors[0]?.pitch||138;
    bounds.firstRadius??=Math.min(...model.root.children.map(n=>Math.hypot(n.x,n.y)),bounds.ringPitch*1.5);
  }
  return bounds;
}
function arrangeGraph(model,width,mode,forces,previous){
  if(mode==='fan'){
    const crown=crownLayout(model,width);
    if(crown)return crown;
  }
  // A layout switch can start with several branches already expanded.
  // Seed just the first level, then allocate descendants as on a click.
  const {root:focus}=model;
  if(focus.children.some(n=>n.children.length)&&
    (mode==='fan'||mode==='ring'||focus.catalog&&model.nodes.length>36)&&
    (mode==='ring'&&canReflow(model)||!model.nodes.some(n=>n.partOf||n.motifFamily))){
    const root={...focus,children:focus.children.map(n=>({...n,children:[]}))};
    const nodes=[root,...root.children],byHref=new Map(nodes.map(n=>[n.href,n]));
    const edges=model.edges.filter(e=>byHref.has(e.from.href)&&byHref.has(e.to.href))
      .map(e=>({...e,from:byHref.get(e.from.href),to:byHref.get(e.to.href)}));
    const seed={root,nodes,edges},base=arrange(seed,width,mode,forces);
    for(const n of nodes){n.px=n.x;n.py=n.y}
    const result=growBranch(model,seed,base,root.href,{x:width/2,y:width*.36,width,height:width*.72,scale:1});
    delete result.view;
    return result;
  }
  const bounds=layout(model,width,mode,forces,previous);
  if(mode==='auto'&&bounds.layout==='圆环'&&bounds.ringPitch&&focus.children.some(n=>n.children.length)&&
    canReflow(model)){
    return regroupRings(model,new Map(),bounds,{width,scale:1});
  }
  const groups=new Map();
  for(const edge of bounds.links){
    const {from:a,to:b}=edge;
    const hub=a.partOf===b.href?b:b.partOf===a.href?a:null;
    if(!hub)continue;
    const part=hub===a?b:a;
    edge.orbit=true;
    if(!groups.has(hub))groups.set(hub,[]);
    groups.get(hub).push(part);
  }
  if(!groups.size)return bounds;
  const {root,nodes}=model;
  const fan=bounds.layout==='扇形';
  function move(n,x,y){
    const dx=x-n.x,dy=y-n.y;
    n.x=x;n.y=y;
    for(const child of n.children)move(child,child.x+dx,child.y+dy);
  }
  for(const [hub,parts] of groups){
    const count=parts.length;
    const arc=fan||hub!==root?Math.PI:2*Math.PI;
    const step=arc/count;
    const mid=hub===root?-Math.PI/2:Math.atan2(hub.y,hub.x);
    let start=mid-arc/2+step/2;
    const size=Math.max(...parts.map(n=>n===root?root.r*.6:n.r))*.88;
    const radius=Math.max(hub.r+(parts.includes(root)?root.r:size)+16,(size+6)/Math.sin(Math.min(Math.PI/2,step/2)));
    // Preserve the focus when entering the graph from a component.
    const focusPart=parts.includes(root);
    if(focusPart){
      const d=Math.hypot(hub.x,hub.y)||1;
      move(hub,hub.x*radius/d,hub.y*radius/d);
      start=mid+Math.PI-parts.indexOf(root)*2*Math.PI/count;
    }
    parts.forEach((part,i)=>{
      if(part===root||part.children.includes(hub))return;
      const angle=start+i*(focusPart?2*Math.PI/count:step);
      part.r=size;
      move(part,hub.x+radius*Math.cos(angle),hub.y+radius*Math.sin(angle));
    });
    if(hub!==root)continue;
    const topics=new Set(hub.edges.filter(e=>e.label==='所属专题').map(e=>e.href));
    bounds.links=bounds.links.filter(({from,to})=>{
      const part=parts.includes(from)?from:parts.includes(to)?to:null;
      if(!part)return true;
      const other=part===from?to:from;
      return !topics.has(other.href)||!part.edges.some(e=>e.href===other.href&&e.label==='所属专题'&&!e.relation);
    });
    // Route context links through the spaces between the inner pieces.
    const others=hub.children.filter(n=>!parts.includes(n));
    const slots=fan?count+1:count;
    const outer=radius+size+Math.max(0,...others.map(n=>n.r))+24;
    const spacing=2*Math.asin(Math.min(.95,(size+8)/outer));
    const clearance=Math.asin(Math.min(.95,(size+5)/radius));
    const capacity=Math.max(1,Math.floor((step-2*clearance)/spacing)+1);
    for(let first=0,row=0;first<others.length;row++){
      const total=Math.min(others.length-first,slots*capacity);
      const r=outer+row*(size*2+32);
      for(let slot=0;slot<slots;slot++){
        const count=Math.floor((slot+1)*total/slots)-Math.floor(slot*total/slots);
        const center=start+(slot-.5)*step;
        for(let j=0;j<count;j++){
          const n=others[first++];
          const angle=center+(j-(count-1)/2)*spacing;
          move(n,r*Math.cos(angle),r*Math.sin(angle));
        }
      }
    }
  }
  // A shared sector rib would still draw a line into the component ring.
  bounds.sectors=bounds.sectors.filter(s=>!groups.has(s.hub));
  const left=Math.min(...nodes.map(n=>n.x-n.r-18)),right=Math.max(...nodes.map(n=>n.x+n.r+18));
  const top=Math.min(...nodes.map(n=>n.y-n.r-18)),bottom=Math.max(...nodes.map(n=>n.y+n.r+18));
  return {...bounds,width:right-left,height:bottom-top,cx:(left+right)/2,cy:(top+bottom)/2};
}

function layout(model,width,mode,forces,previous){
  const {root,nodes,edges}=model;
  // Keep a large motif plate together. Reserve an opening towards the
  // rest of the graph instead of routing dozens of arrows through it.
  const family=nodes.find(n=>n.motifFamily&&n.children.filter(c=>c.motifOf===n.href&&!c.children.length).length>12);
  if(family)return motifLayout(model,family,width,mode,forces);
  if(root.catalog&&nodes.length>36&&(mode==='classic'||root.children.every(n=>
    !n.children.length&&['image','record','pattern'].includes(n.kind)))){
    return layoutDirectory(model,width,forces,mode);
  }
  const sparse=nodes.length<=6;
  const size=Math.min(sparse?118:100,Math.max(49,width*(sparse ? .16 : .108)));
  const count=nodes.length-1,cap=Math.max(sparse?5:3,Math.floor(width/(size*1.48)));
  const fan=mode==='fan'||mode==='auto'&&autoFan(count,width,cap);
  const classic=mode==='classic';
  const base=fan?Math.min(width*(sparse ? .387 : .235),size*1.94):Math.min(width*.30,size*1.65);
  const close=!classic&&root.children.every(n=>subordinate(arrowFor(root,n).label));
  const start=Math.max(root.catalog&&!classic&&sparse?135:0,base*(fan&&sparse?1.08:close?.85:1))+(root.kind==='ensemble'?size*.33:0);
  const balanced=!classic&&count>=6&&root.children.length===count;
  const pitch=size*Math.max(1.03,...root.children.map(n=>factor(n)*1.02));
  const step=(balanced?pitch:fan?size*1.24:size*1.17)*Math.max(.88,forces.distance);
  const span=fan?Math.PI*(sparse?.74:.94):Math.PI*2;
  let rowSizes=balanced&&fan?arcPlan(count,start-step/2,step,span).counts:null;
  // Spend up to half a pitch of spare viewport width to save an entire
  // extra ring. The exact chord requirement below sets the final radius.
  if(rowSizes?.length>1){
    const spare=Math.min(step*.52,Math.max(0,width/2-start-step*(rowSizes.length-1.5)));
    const wider=arcPlan(count,start+spare-step/2,step,span).counts;
    if(wider.length<rowSizes.length)rowSizes=wider;
  }
  const order=[];
  function visit(n){
    const children=n.children.slice().sort((a,b)=>(a.source||'').localeCompare(b.source||''));
    for(const c of classic?children:groupSiblings(n,children)){order.push(c);visit(c)}
  }
  visit(root);
  const sorted=order.slice().sort((a,b)=>a.depth-b.depth);
  const layers=[],radii=[];
  while(sorted.length){
    const i=layers.length;
    const capacity=rowSizes?.[i]??(fan?cap+5*i:Math.max(3,Math.floor((start+i*step)*5.35/size)));
    const next=sorted.findIndex(n=>n.depth>sorted[0].depth);
    let take=Math.min(Math.max(1,capacity),next<0?sorted.length:next);
    let radius=i?radii[i-1]+step:start;
    if(balanced&&!fan){
      // Fill spare slots with whole categories, looking past the next
      // category if it would straddle the boundary. Only split oversize sets.
      const reach=start+step*(i+.52);
      const max=Math.max(1,Math.floor(span/(2*Math.asin(Math.min(1,pitch/(2*reach))))));
      take=0;
      for(let j=0;j<sorted.length&&take<max;){
        let end=j+1;
        while(end<sorted.length&&sorted[end].kind===sorted[j].kind)end++;
        if(end-j<=max-take){
          if(j!==take)sorted.splice(take,0,...sorted.splice(j,end-j));
          take+=end-j;
        }
        j=end;
      }
      if(!take)take=max;
    }else if(balanced){
      // Finish a near-fitting group by widening the row. Otherwise move a
      // new group to the next row if only its first few items would fit.
      const max=Math.floor(span/(2*Math.asin(Math.min(1,pitch/(2*(radius+step*.35))))));
      let end=take;
      while(end<sorted.length&&sorted[end].kind===sorted[take-1].kind)end++;
      if(end<=max)take=end;
      else if(end>take){
        let first=take-1;
        while(first&&sorted[first-1].kind===sorted[first].kind)first--;
        if(first>=take*.7)take=first;
      }
    }
    if(!classic&&take>1)radius=Math.max(radius,pitch/(2*Math.sin(span/(2*take))));
    radii.push(radius);
    layers.push(sorted.splice(0,take));
  }
  const ringPitch=!classic&&!fan?Math.max(138,pitch+34):0;
  if(ringPitch){
    // Zoom only changes the camera. All rows, including later branches,
    // use one spacing in diagram coordinates.
    const labelClearance=Math.max(0,ringPitch/2+90-start);
    const first=Math.max(start,...radii.map((r,i)=>r-i*ringPitch))+labelClearance;
    for(let i=0;i<radii.length;i++)radii[i]=first+i*ringPitch;
  }
  const outer=radii.at(-1)||0,extent=Math.max(outer+size*.62,width/2);
  root.x=root.y=0;
  root.r=Math.min(size*.91,base*.47)*Math.max(.94,factor(root));
  layers.forEach((layer,i)=>{
    const radius=radii[i];
    // Keep the unused arc on the last ring available for expansion.
    if(ringPitch&&i&&i===layers.length-1){
      const span=2*layer.length*Math.asin(Math.min(1,ringPitch/(2*radius)));
      if(span<Math.PI*1.8)layer.arcSpan=span;
    }
    layer.forEach((node,j)=>{
      const t=(!classic&&i%2?layer.length-j-.5:j+.5)/layer.length;
      const a=fan?Math.PI*(sparse?1.11+.74*t:1.03+.94*t):(layer.arcSpan||Math.PI*2)*(t-.5);
      node.x=radius*Math.cos(a);
      node.y=radius*Math.sin(a);
      node.r=size*.46*factor(node);
    });
  });
  // Reuse the direction the reader picked, including a prior drag.
  const expanded=order.some(n=>n.depth>1);
  if(classic&&previous)for(const n of root.children){
    const old=previous.get(n.href);
    if(!old)continue;
    const a=Math.atan2(old.y,old.x),radius=Math.hypot(n.x,n.y);
    n.x=radius*Math.cos(a);n.y=radius*Math.sin(a);
  }
  // Place new children on the outward half of a circle around their
  // parent. Additional rows follow the same ray away from the focus.
  for(const parent of order){
    const count=parent.children.length;
    if(!count)continue;
    const angle=Math.atan2(parent.y,parent.x);
    const pitch=size*(parent.catalog?1.55:1.18);
    let offset=0,row=1;
    while(offset<count){
      const radius=row*Math.max(step,pitch*1.17);
      const slots=Math.min(count-offset,Math.max(1,Math.floor(radius*2.95/pitch)));
      const gap=pitch/radius,half=gap*(slots-1)/2;
      const mid=fan?Math.max(-Math.PI+half,Math.min(-half,angle)):angle;
      for(let j=0;j<slots;j++){
        const n=parent.children[offset++],a=mid-half+j*gap;
        n.x=parent.x+radius*Math.cos(a);n.y=parent.y+radius*Math.sin(a);
      }
      row++;
    }
  }
  const links=edges
    .map(({from,to,tree})=>({...arrowFor(from,to),tree}));
  if(classic&&!expanded&&nodes.length<160){
    for(let pass=0;pass<80;pass++){
      const pull=(a,b,desired,strength)=>{
        const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;
        const k=(d-desired)/d*strength*(1-pass/90);
        if(a!==root){a.x+=k*dx;a.y+=k*dy}
        if(b!==root){b.x-=k*dx;b.y-=k*dy}
      };
      for(const {from:a,to:b} of links)pull(a,b,a.r+b.r+size*.68*forces.distance,.054*forces.link);
      nodes.forEach((a,j)=>{
        if(a!==root){
          a.x*=1-.0025*forces.center;a.y*=1-.0025*forces.center;
        }
        for(const b of nodes.slice(j+1)){
          const d=Math.hypot(b.x-a.x,b.y-a.y);
          pull(a,b,Math.max(d,a.r+b.r+size*.36*forces.repel),.32);
        }
      });
    }
  }
  // Exchange slots within a layer. Lines through pictures cost more than
  // crossing another line, followed by distance to the parent.
  const visible=links.filter(e=>!e.contact);
  function side(a,b,c){return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)}
  function cost(){
    let total=0;
    for(const {from:a,to:b} of visible){
      const x=b.x-a.x,y=b.y-a.y,d=x*x+y*y||1;
      const weight=a===root||b===root?3:1;
      total+=Math.sqrt(d)/size*weight;
      for(const c of nodes){
        if(c===a||c===b)continue;
        const dx=c.x-a.x,dy=c.y-a.y,t=(dx*x+dy*y)/d;
        if(t<=0||t>=1)continue;
        const gap=(dx-x*t)**2+(dy-y*t)**2;
        if(gap<(c.r+5)**2)total+=weight*35;
      }
    }
    for(let i=0;i<visible.length;i++){
      const {from:a,to:b}=visible[i];
      for(let j=0;j<i;j++){
        const {from:c,to:d}=visible[j];
        if(a===c||a===d||b===c||b===d)continue;
        if(side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0)total+=12;
      }
    }
    return total;
  }
  function swap(a,b){[a.x,b.x]=[b.x,a.x];[a.y,b.y]=[b.y,a.y]}
  if(!expanded&&visible.length<46&&nodes.length<55){
    let best=cost();
    for(let k=0;k<2;k++)for(const layer of layers)for(const [i,a] of layer.entries())for(const b of layer.slice(i+1)){
      if(!classic&&(a.kind!==b.kind||a.via!==b.via||ringPitch&&a.subgroup!==b.subgroup))continue;
      swap(a,b);
      const score=cost();
      if(score<best-.01)best=score;
      else swap(a,b);
    }
  }
  // Use the landscape space available on the site map instead of
  // squeezing a tall spring layout into the centre of a wide viewport.
  if(classic&&!expanded&&nodes.length>3){
    const xs=nodes.map(n=>n.x),ys=nodes.map(n=>n.y);
    const spanX=Math.max(...xs)-Math.min(...xs),spanY=Math.max(...ys)-Math.min(...ys);
    const stretch=Math.min(1.69,Math.max(1,spanY/Math.max(spanX,1)*Math.min(1.92,width/550)));
    for(const n of nodes)n.x*=stretch;
  }
  if(classic&&nodes.length<180)clearRoutes(root,nodes,expanded?visible.filter(e=>e.tree):visible,size,forces);
  for(const parent of order){
    for(const n of parent.children){
      const min=Math.hypot(parent.x,parent.y)+(parent.r+n.r)*.85;
      const d=Math.hypot(n.x,n.y)||1;
      if(d<min){n.x*=min/d;n.y*=min/d}
    }
  }
  // Adjacent stills from one source meet along the same arc.
  for(const layer of layers){
    for(const [i,n] of layer.entries()){
      const prev=layer[i-1];
      if(!n.source||n.source!==prev?.source)continue;
      const dx=n.x-prev.x,dy=n.y-prev.y,d=Math.hypot(dx,dy);
      if(d>size*1.6||d<1)continue;
      const k=(1-(n.r+prev.r)*.96/d)/2;
      n.x-=dx*k;n.y-=dy*k;prev.x+=dx*k;prev.y+=dy*k;
    }
  }
  for(const {from:a,to:b,contact} of links)if(contact){
    const k=(a.r+b.r)*.95/(Math.hypot(b.x-a.x,b.y-a.y)||1);
    const [fixed,free]=b===root?[b,a]:[a,b];
    free.x=fixed.x+(free.x-fixed.x)*k;free.y=fixed.y+(free.y-fixed.y)*k;
  }
  const margin=n=>n.catalog?98:n.r+10;
  const left=Math.min(...nodes.map(n=>n.x-margin(n))),right=Math.max(...nodes.map(n=>n.x+margin(n)));
  const top=Math.min(...nodes.map(n=>n.y-n.r)),bottom=Math.max(...nodes.map(n=>n.y+n.r));
  const w=Math.max(width,classic?0:extent*2,right-left+20);
  const sectors=classic?[]:relationSectors(root,layers,links,fan,ringPitch);
  return {links,sectors,ringPitch,firstRadius:radii[0]||start,width:w,height:bottom-top+32,cx:(left+right)/2,cy:(bottom+top)/2,layout:classic?'经典':fan?'扇形':'圆环'};
}

function motifLayout(model,family,width,mode,forces){
  const {root,nodes,edges}=model;
  const variants=family.children.filter(n=>n.motifOf===family.href&&!n.children.length);
  const leaves=new Set(variants),other=nodes.filter(n=>!leaves.has(n));
  const children=family.children;
  family.children=children.filter(c=>!leaves.has(c));
  const base=arrange({root,nodes:other,edges:edges.filter(e=>!leaves.has(e.from)&&!leaves.has(e.to))},width,mode,forces);
  family.children=children;
  const rest=other.filter(n=>n!==family);
  const fan=mode==='fan'||mode==='auto'&&variants.length<35;
  const pitch=57,inner=96;
  const {counts,span,outer}=arcPlan(variants.length,inner,pitch,fan?Math.PI:Math.PI*1.5);
  // The fan opens upward, the ring leaves a gap towards the parent graph.
  const start=fan?-Math.PI/2-span/2:-span/2;
  if(family===root&&rest.length<=12){
    // Keep the upper category and sources in the opening, nearest first.
    const levels=new Map();
    for(const n of rest){
      if(!levels.has(n.depth))levels.set(n.depth,[]);
      levels.get(n.depth).push(n);
    }
    for(const [depth,row] of levels)row.forEach((n,i)=>{
      const across=(i-(row.length-1)/2)*(fan?230:112);
      const away=(fan?155:255)+(depth-1)*(fan?115:182);
      n.x=fan?across:-away;n.y=fan?away:across;n.r=38*factor(n);
    });
  }else if(rest.length){
    const dx=fan?0:Math.max(...rest.map(n=>n.x+n.r))+outer+56;
    const dy=fan?Math.min(...rest.map(n=>n.y-n.r))-128:0;
    if(family===root){
      for(const n of rest){n.x-=dx;n.y-=dy}
    }else{
      family.x=dx;family.y=dy;
    }
  }
  const upstream=base.sectors.find(s=>s.members.includes(family));
  if(upstream&&root.catalog&&mode==='classic'){
    // Leave a clear radial lane from the category to its open family.
    const hub=upstream.hub;
    family.y=hub.y;
    for(const n of upstream.members){
      if(n===family)continue;
      n.y+=n.y<hub.y?-27:27;
    }
  }
  family.r=72;
  let offset=0;
  for(const [j,count] of counts.entries()){
    const radius=inner+(j+.5)*pitch;
    for(let i=0;i<count;i++){
      const n=variants[offset++],a=start+span*(i+.5)/count;
      n.x=family.x+radius*Math.cos(a);n.y=family.y+radius*Math.sin(a);n.r=27;
    }
  }
  const left=Math.min(family.x-outer,...nodes.map(n=>n.x-(n.catalog?125:n.r))),right=Math.max(family.x+outer,...nodes.map(n=>n.x+(n.catalog?125:n.r)));
  const top=Math.min(family.y-outer,...nodes.map(n=>n.y-n.r)),bottom=Math.max(family.y+(fan?0:outer),...nodes.map(n=>n.y+n.r));
  const links=edges.map(({from,to,tree})=>({...arrowFor(from,to),tree}));
  const sectors=family===root?[]:base.sectors.map(s=>({...s,members:s.members.filter(n=>n!==family)}));
  sectors.push({hub:family,members:variants,inner,outer,start,span,inward:true,label:'题材'});
  return {...base,links,sectors,width:right-left+24,height:bottom-top+24,cx:(left+right)/2,cy:(bottom+top)/2};
}

// A relation keeps its colour when another group opens or changes order.
const sectorColors={
  '采用':'#8871ae','参考':'#be8748','题材':'#bc6681','民族':'#ae6385','地域':'#508fa5',
  '来源地域':'#508fa5','来源机构':'#967846','来源站点':'#967846','资料来源':'#967846',
  ensemble:'#498e7d',component:'#7f9953',style:'#8871ae',pattern:'#bc6681',
  image:'#be8748',region:'#508fa5',ethnic:'#ae6385',book:'#967846',stamp:'#986347',stampSeries:'#986347',directory:'#7389ae'
};
export function sectorColor({label,members}){
  const key=label||members[0]?.kind||'directory';
  if(sectorColors[key])return sectorColors[key];
  let hash=0;
  for(const ch of key)hash=(hash*31+ch.codePointAt(0))>>>0;
  return 'hsl('+hash%360+' 34% 50%)';
}

function relationSectors(root,layers,links,fan,ringPitch){
  const sectors=[],byNode=new Map();
  for(const edge of links){
    if(!edge.tree||edge.contact||edge.from.partOf===edge.to.href||edge.to.partOf===edge.from.href)continue;
    if(edge.from===root||edge.to===root)byNode.set(edge.from===root?edge.to:edge.from,edge);
  }
  const angle=n=>fan?Math.atan2(n.y,n.x)+2*Math.PI:Math.atan2(n.y,n.x);
  const radius=n=>Math.hypot(n.x,n.y);
  for(const [row,layer] of layers.entries()){
    const sorted=layer.slice().sort((a,b)=>angle(a)-angle(b));
    const runs=[];
    for(const n of sorted){
      const edge=byNode.get(n);
      if(!edge){runs.push(null);continue}
      const key=ringPitch?JSON.stringify([n.kind,edge.label]):edge.label||n.kind,inward=edge.to===root,last=runs.at(-1);
      if(last&&last.key===key&&last.inward===inward)last.members.push(n);
      else runs.push({members:[n],key,inward,label:edge.label});
    }
    // In a ring the first and last slots are neighbours across the seam.
    const head=runs[0],tail=runs.at(-1);
    if(!fan&&!layer.arcSpan&&head&&tail&&head!==tail&&head.key===tail.key&&head.inward===tail.inward){
      head.members.unshift(...tail.members);runs.pop();
    }
    for(const run of runs){
      if(!run)continue;
      const {members,key,inward,label}=run;
      const pad=(layer.arcSpan||(fan?.94:2)*Math.PI)/(2*sorted.length);
      const whole=!layer.arcSpan&&members.length===sorted.length;
      let start=angle(members[0])-pad,end=angle(members.at(-1))+pad;
      if(end<start)end+=Math.PI*2;
      if(whole){start=fan?Math.PI:-Math.PI;end=fan?2*Math.PI:Math.PI-.0001}
      const span=Math.min(Math.PI*2-.0001,end-start);
      const inner=ringPitch?radius(members[0])-ringPitch/2:Math.max(root.r+8,Math.min(...members.map(n=>radius(n)-n.r-5)));
      const outer=ringPitch?inner+ringPitch:Math.max(...members.map(n=>radius(n)+n.r+5));
      // Join only overlapping angular intervals in consecutive layers.
      const prior=sectors.find(s=>s.row===row-1&&s.key===key&&s.inward===inward&&
        [-2*Math.PI,0,2*Math.PI].some(shift=>Math.min(s.last.start+s.last.span,end+shift)>Math.max(s.last.start,start+shift)+.01));
      const band={inner,outer,start,span};
      if(prior){
        const joint=(prior.last.outer+inner)/2;
        prior.last.outer=joint;band.inner=joint;
        prior.bands.push(band);prior.last=band;
        prior.members.push(...members);prior.row=row;prior.outer=outer;
      }else sectors.push({hub:root,members,key,row,inward,label,...band,bands:[band],last:band});
    }
  }
  return sectors.filter(s=>s.members.length>=3);
}

// Keep each menu on its own side of the parent. A large image collection
// occupies a sector beyond its directory, never the space between tabs.
function layoutDirectory({root,nodes,edges},width,forces,mode){
  const sectors=[],groups=new Map(),heights=new Map();
  const mobile=width<600;
  const step=(mobile?164:Math.min(294,Math.max(190,width*(nodes.length>48 ? .17 : .235))))
    *Math.max(.74,forces.distance)/Math.pow(forces.center,.28);
  const spacing=(mobile?54:nodes.length>70?48:36)*Math.max(.9,Math.sqrt(forces.repel));
  function measure(n){
    const cards=n.children.filter(c=>c.kind!=='directory'&&!c.children.length);
    const packed=cards.length>=10;
    const names=cards.some(c=>['region','ethnic','ethnoRegion','division','worldMap','ichCountry'].includes(c.kind));
    if(packed){
      const wide=cards.length>36||names;
      const ring=mode==='ring';
      const maxSpan=ring?Math.PI*2-.001:names?Math.PI*1.47:wide?imageFan.span:Math.PI*1.12;
      const inner=names?135:imageFan.inner;
      const pitch=names?145:Math.max(imageFan.pitch,...cards.map(c=>42*factor(c)+3));
      const plan=arcPlan(cards.length,inner,pitch,maxSpan);
      groups.set(n,{set:new Set(cards),names,wide,inner,pitch,...plan,span:ring?maxSpan:plan.span});
    }
    const rows=n.children.filter(c=>!groups.get(n)?.set.has(c));
    const block=packed?groups.get(n).outer*2+48:0;
    const children=rows.reduce((sum,c)=>sum+measure(c),0);
    const h=Math.max(n.kind==='directory'||n.kind==='ethnic'?spacing+(mobile&&n.label.length>5?30:0):96,children+block);
    heights.set(n,h);
    return h;
  }
  function place(n,side,x,top){
    const height=heights.get(n);
    n.x=x;n.y=top+height/2;n.r=n.kind==='directory'?38:32*factor(n);
    if(n.kind==='directory'&&!n.children.length&&n!==root)n.align=side;
    if(mobile&&n.catalog)n.narrow=true;
    const group=groups.get(n);
    if(group){
      const cards=[...group.set];
      const {wide,span,inner,pitch,counts,outer}=group;
      const start=(side===1?0:Math.PI)-span/2;
      // Open branches occupy the rows above the remaining sibling sector.
      n.y=top+height-outer-24;
      if(wide&&n!==root)n.x+=side*outer*.68;
      let index=0;
      for(const [j,size] of counts.entries()){
        const radius=inner+(j+.5)*pitch;
        for(let i=0;i<size;i++){
          const c=cards[index++],a=start+span*(i+.5)/size;
          c.x=n.x+radius*Math.cos(a);c.y=n.y+radius*Math.sin(a);c.r=group.names?55:21*factor(c);
        }
      }
      const ribAngle=n.y>0?start+span:start;
      sectors.push({hub:n,members:cards,packed:!group.names,inner,outer,start,span,pitch,ribAngle,inward:false,label:''});
    }
    for(const c of n.children){
      if(group?.set.has(c))continue;
      place(c,side,x+side*step,top);
      top+=heights.get(c);
    }
  }
  root.x=root.y=0;root.r=62;
  if(root.kind==='overview'){
    const sides=[[],[]],sizes=[0,0];
    for(const n of root.children){
      const side=['服饰图鉴','工坊体验'].includes(n.label)?1:0;
      sides[side].push(n);sizes[side]+=measure(n);
    }
    sides.forEach((list,i)=>{
      let top=-sizes[i]/2;
      const direction=i?1:-1;
      for(const n of list){
        place(n,direction,step*direction*Math.max(.48,.77-.13*forces.link),top);
        top+=heights.get(n);
      }
    });
  }else{
    measure(root);place(root,1,0,-heights.get(root)/2);
  }
  const left=Math.min(...nodes.map(n=>n.x-(n.catalog?145:n.r)));
  const right=Math.max(...nodes.map(n=>n.x+(n.catalog?145:n.r)));
  const top=Math.min(...nodes.map(n=>n.y-(n.catalog?22:n.r)));
  const bottom=Math.max(...nodes.map(n=>n.y+(n.catalog?22:n.r)));
  return {layout:mode==='ring'?'圆环':mode==='classic'?'经典':'扇形',sectors,links:edges.map(({from,to,tree})=>({...arrowFor(from,to),tree})),
    width:right-left+28,height:bottom-top+24,cx:(left+right)/2,cy:(top+bottom)/2};
}

// Resolve collisions with both neighbouring nodes and the interior of links.
// Keep the selected entry pinned and keep the order of radial layouts intact.
function clearRoutes(root,nodes,links,size,forces){
  const radius=n=>n.r*(n.kind==='ethnic'||n.kind==='region'?1.16:1);
  for(let pass=0;pass<24;pass++){
    const cooling=(24-pass)/24;
    for(const {from:a,to:b} of links){
      const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
      const gap=radius(a)+radius(b)+size*.36-len;
      if(gap>0){
        const correction=gap*.5/len;
        if(a!==root){a.x-=dx*correction;a.y-=dy*correction}
        if(b!==root){b.x+=dx*correction;b.y+=dy*correction}
      }
      for(const n of nodes){
        if(n===a||n===b)continue;
        const along=((n.x-a.x)*dx+(n.y-a.y)*dy)/len;
        if(along<0||along>len)continue;
        const dist=((n.x-a.x)*dy-(n.y-a.y)*dx)/len;
        const overlap=radius(n)+size*.13-Math.abs(dist);
        if(overlap<=0)continue;
        const push=(dist<0?-1:1)*overlap*.48*cooling/len;
        if(n!==root){n.x+=dy*push;n.y-=dx*push}
        for(const end of [a,b])if(end!==root){
          end.x-=dy*push*.4;end.y+=dx*push*.4;
        }
      }
    }
    for(let i=0;i<nodes.length;i++)for(let j=0;j<i;j++){
      const a=nodes[i],b=nodes[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;
      const overlap=radius(a)+radius(b)+size*.22*forces.repel-d;
      if(overlap<=0)continue;
      const push=overlap*(a===root||b===root?1:.5)/d;
      if(a!==root){a.x-=dx*push;a.y-=dy*push}
      if(b!==root){b.x+=dx*push;b.y+=dy*push}
    }
  }
}
