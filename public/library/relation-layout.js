import {arrowFor} from './relation-art.js';

export function arrange(model,width,mode){
  const {root,nodes,edges}=model;
  // Keep a large motif plate together. Reserve an opening towards the
  // rest of the graph instead of routing dozens of arrows through it.
  const family=nodes.find(n=>n.motifFamily&&n.children.filter(c=>c.motifOf===n.href&&!c.children.length).length>12);
  if(family)return motifLayout(model,family,width,mode);
  if(root.catalog&&mode==='classic')return layoutDirectory(model,width);
  const sparse=nodes.length<=6;
  const size=Math.min(sparse?118:100,Math.max(49,width*(sparse ? .16 : .108)));
  const count=nodes.length-1,cap=Math.max(sparse?5:3,Math.floor(width/(size*1.48)));
  const fan=mode==='fan'||mode==='auto'&&count<=cap*3+(width>=800?8:0);
  const classic=mode==='classic';
  const start=fan?Math.min(width*(sparse ? .387 : .235),size*2.25):Math.min(width*.30,size*1.86);
  const step=fan?size*1.49:size*1.35;
  const order=[];
  function visit(n){
    n.children.sort((a,b)=>(a.source||'').localeCompare(b.source||''));
    for(const c of n.children){order.push(c);visit(c)}
  }
  visit(root);
  const sorted=order.slice().sort((a,b)=>a.depth-b.depth);
  const layers=[];
  while(sorted.length){
    const i=layers.length;
    const capacity=fan?cap+5*i:Math.max(3,Math.floor((start+i*step)*5.35/size));
    layers.push(sorted.splice(0,capacity).sort((a,b)=>order.indexOf(a)-order.indexOf(b)));
  }
  const outer=start+step*(layers.length-1),extent=Math.max(outer+size*.62,width/2);
  root.x=root.y=0;
  root.r=Math.min(size*.91,start*.47);
  layers.forEach((layer,i)=>{
    const radius=start+i*step;
    layer.forEach((node,j)=>{
      const t=(j+.5)/layer.length;
      const a=fan?Math.PI*(1.03+.94*t):Math.PI*2*t-Math.PI;
      node.x=(fan&&layers.length>1&&i===layers.length-1?Math.max(radius,width*.45):radius)*Math.cos(a);
      node.y=radius*Math.sin(a)*(fan&&width<540?1.38:1);
      node.r=size*(i?.44:.48);
    });
  });
  const links=edges
    .map(({from,to,tree})=>({...arrowFor(from,to),tree}));
  if(classic&&nodes.length<160){
    for(let pass=0;pass<80;pass++){
      const pull=(a,b,desired,strength)=>{
        const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;
        const k=(d-desired)/d*strength*(1-pass/90);
        if(a!==root){a.x+=k*dx;a.y+=k*dy}
        if(b!==root){b.x-=k*dx;b.y-=k*dy}
      };
      for(const {from:a,to:b} of links)pull(a,b,a.r+b.r+size*.96,.06);
      nodes.forEach((a,j)=>{
        for(const b of nodes.slice(j+1)){
          const d=Math.hypot(b.x-a.x,b.y-a.y);
          pull(a,b,Math.max(d,a.r+b.r+size*.55),.32);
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
  if(visible.length<80){
    let best=cost();
    for(let k=0;k<2;k++)for(const layer of layers)for(const [i,a] of layer.entries())for(const b of layer.slice(i+1)){
      swap(a,b);
      const score=cost();
      if(score<best-.01)best=score;
      else swap(a,b);
    }
  }
  // Use the landscape space available on the site map instead of
  // squeezing a tall spring layout into the centre of a wide viewport.
  if(classic&&nodes.length>3){
    const xs=nodes.map(n=>n.x),ys=nodes.map(n=>n.y);
    const spanX=Math.max(...xs)-Math.min(...xs),spanY=Math.max(...ys)-Math.min(...ys);
    const stretch=Math.min(2.35,Math.max(1,spanY/Math.max(spanX,1)*Math.min(1.92,width/550)));
    for(const n of nodes)n.x*=stretch;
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
  const left=Math.min(...nodes.map(n=>n.x-n.r)),right=Math.max(...nodes.map(n=>n.x+n.r));
  const top=Math.min(...nodes.map(n=>n.y-n.r)),bottom=Math.max(...nodes.map(n=>n.y+n.r));
  const w=Math.max(width,classic?0:extent*2,right-left+20);
  const sectors=classic?[]:relationSectors(root,layers,links,fan);
  return {links,sectors,width:w,height:bottom-top+32,cx:(left+right)/2,cy:(bottom+top)/2,layout:classic?'经典':fan?'扇形':'圆环'};
}

function motifLayout(model,family,width,mode){
  const {root,nodes,edges}=model;
  const variants=family.children.filter(n=>n.motifOf===family.href&&!n.children.length);
  const leaves=new Set(variants),other=nodes.filter(n=>!leaves.has(n));
  const children=family.children;
  family.children=children.filter(c=>!leaves.has(c));
  const base=arrange({root,nodes:other,edges:edges.filter(e=>!leaves.has(e.from)&&!leaves.has(e.to))},width,mode);
  family.children=children;
  const rest=other.filter(n=>n!==family);
  const fan=mode==='fan'||mode==='auto'&&variants.length<35;
  const span=fan?Math.PI*.96:Math.PI*1.5;
  const pitch=64,inner=110;
  let rows=1;
  const capacity=k=>Math.floor((inner+(k+.5)*pitch)*span/pitch);
  let total=capacity(0);
  while(total<variants.length)total+=capacity(rows++);
  const outer=inner+rows*pitch;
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
      n.x=fan?across:-away;n.y=fan?away:across;n.r=38;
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
  for(let j=0;j<rows;j++){
    const radius=inner+(j+.5)*pitch;
    const count=j===rows-1?variants.length-offset:Math.round(capacity(j)*variants.length/total);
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

// Only contiguous siblings with identical direction and verb share a rib.
function relationSectors(root,layers,links,fan){
  const sectors=[],byNode=new Map();
  for(const edge of links){
    if(!edge.tree||!edge.label||edge.contact)continue;
    if(edge.from===root||edge.to===root)byNode.set(edge.from===root?edge.to:edge.from,edge);
  }
  for(const layer of layers){
    const angle=n=>fan?Math.atan2(n.y,n.x)+2*Math.PI:Math.atan2(n.y,n.x);
    const sorted=layer.slice().sort((a,b)=>angle(a)-angle(b));
    for(let i=0;i<sorted.length;){
      const first=sorted[i++],edge=byNode.get(first);
      if(!edge)continue;
      const members=[first],inward=edge.to===root;
      while(i<sorted.length){
        const next=byNode.get(sorted[i]);
        if(next?.label!==edge.label||(next.to===root)!==inward)break;
        members.push(sorted[i++]);
      }
      if(members.length<3)continue;
      const radii=members.map(n=>Math.hypot(n.x,n.y));
      const pad=Math.min(.4,(angle(members[1])-angle(first))*.46);
      const start=angle(first)-pad,span=Math.min(2*Math.PI-.05,angle(members.at(-1))+pad-start);
      sectors.push({hub:root,members,inner:Math.max(root.r+8,Math.min(...radii)-first.r*1.1),
        outer:Math.max(...radii)+first.r*1.1,start,span,inward,label:edge.label});
    }
  }
  return sectors;
}

// Keep each menu on its own side of the parent. A large image collection
// occupies a sector beyond its directory, never the space between tabs.
function layoutDirectory({root,nodes,edges},width){
  const sectors=[],groups=new Map(),heights=new Map();
  const mobile=width<600,step=mobile?152:nodes.length>48?185:225;
  function measure(n){
    const cards=n.children.filter(c=>!c.catalog&&!c.children.length);
    const packed=cards.length>=10&&cards.every(c=>!['region','ethnic','ethnoRegion','division','worldMap','ichCountry'].includes(c.kind));
    if(packed)groups.set(n,new Set(cards));
    const rows=n.children.filter(c=>!groups.get(n)?.has(c));
    const block=packed?Math.ceil(Math.sqrt(cards.length))*76:0;
    const children=rows.reduce((sum,c)=>sum+measure(c),0);
    const h=Math.max(n.catalog?36:84,children+block);
    heights.set(n,h);
    return h;
  }
  function place(n,side,x,top){
    const height=heights.get(n);
    n.x=x;n.y=top+height/2;n.r=n.catalog?38:32;
    const group=groups.get(n);
    if(group){
      const cards=[...group],count=cards.length;
      const span=Math.PI*.79,start=(side===1?0:Math.PI)-span/2;
      const inner=82,pitch=50;
      let rows=0,total=0;
      const capacity=j=>Math.floor((inner+(j+.5)*pitch)*span/pitch);
      while(total<count)total+=capacity(rows++);
      const outer=inner+pitch*rows;
      let index=0;
      for(let j=0;j<rows;j++){
        const radius=inner+(j+.5)*pitch;
        const size=j===rows-1?count-index:Math.round(capacity(j)*count/total);
        for(let i=0;i<size;i++){
          const c=cards[index++],a=start+span*(i+.5)/size;
          c.x=x+radius*Math.cos(a);c.y=n.y+radius*Math.sin(a);c.r=21;
        }
      }
      sectors.push({hub:n,members:cards,inner,outer,start,span,inward:false,label:''});
    }
    for(const c of n.children){
      if(group?.has(c))continue;
      place(c,side,x+side*step,top);
      top+=heights.get(c);
    }
  }
  root.x=root.y=0;root.r=62;
  if(root.kind==='overview'){
    const sides=[[],[]],sizes=[0,0];
    for(const n of root.children){
      const side=sizes[0]<=sizes[1]?0:1;
      sides[side].push(n);sizes[side]+=measure(n);
    }
    sides.forEach((list,i)=>{
      let top=-sizes[i]/2;
      const direction=i?1:-1;
      for(const n of list){
        place(n,direction,step*direction,top);
        top+=heights.get(n);
      }
    });
  }else{
    measure(root);place(root,1,0,-heights.get(root)/2);
  }
  const left=Math.min(...nodes.map(n=>n.x-(n.catalog?105:n.r)));
  const right=Math.max(...nodes.map(n=>n.x+(n.catalog?105:n.r)));
  const top=Math.min(...nodes.map(n=>n.y-(n.catalog?22:n.r)));
  const bottom=Math.max(...nodes.map(n=>n.y+(n.catalog?22:n.r)));
  return {layout:'经典',sectors,links:edges.map(({from,to,tree})=>({...arrowFor(from,to),tree})),
    width:right-left+28,height:bottom-top+24,cx:(left+right)/2,cy:(top+bottom)/2};
}
