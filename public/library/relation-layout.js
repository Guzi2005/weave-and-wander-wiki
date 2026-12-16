import {arrowFor} from './relation-art.js';

export function arrange(model,width,mode){
  const {root,nodes,edges}=model;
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
  return {links,width:w,height:bottom-top+32,cx:(left+right)/2,cy:(bottom+top)/2,layout:classic?'经典':fan?'扇形':'圆环'};
}
