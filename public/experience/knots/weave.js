import {drawMaterial} from '../beads/render.js';
import {beadWidth} from '../beads/mesh.js';
const stamps=new WeakMap();
function labStamp(ctx,node){
  let stamp=stamps.get(node.bead);
  if(!stamp||stamp.color!==node.color){
    const b={...node.bead,color:node.color};
    const span=22*Math.max(1,beadWidth(b),b.form?.depth||1);
    const canvas=document.createElement('canvas');
    drawMaterial(canvas,b,0,0,'studio',192,span);
    stamp={canvas,size:span*b.size/6,color:node.color};stamps.set(node.bead,stamp);
  }
  ctx.rotate(Math.PI/2+node.angle*Math.PI/180);
  ctx.drawImage(stamp.canvas,-stamp.size/2,-stamp.size/2,stamp.size,stamp.size);
}
import {generate,smooth,catalog} from './routes.js';
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function line(route,index){
  let len=0;
  const points=smooth(route).map(([x,y],i,all)=>{
    if(i)len+=distance([x,y],all[i-1]);
    return [x,y,len];
  }).filter((p,i,all)=>!i||p[2]>all[i-1][2]+1e-7);
  return {index,points,len,closed:route.closed,hits:[]};
}
function intersections(lines){
  const segs=[],cuts=[];
  for(const l of lines)l.points.slice(1).forEach((b,i)=>{
    const a=l.points[i];
    segs.push({l,a,b,i,left:Math.min(a[0],b[0]),right:Math.max(a[0],b[0]),dx:b[0]-a[0],dy:b[1]-a[1]});
  });
  segs.sort((a,b)=>a.left-b.left);
  for(let i=0;i<segs.length;i++){
    const a=segs[i];
    for(let j=i+1;j<segs.length&&segs[j].left<=a.right+1e-7;j++){
      const b=segs[j];
      if(a.l===b.l&&Math.abs(a.i-b.i)<=1)continue;
      const den=a.dx*b.dy-a.dy*b.dx;
      if(Math.abs(den)<1e-8)continue;
      const x=b.a[0]-a.a[0],y=b.a[1]-a.a[1];
      const t=(x*b.dy-y*b.dx)/den,u=(x*a.dy-y*a.dx)/den;
      if(Math.min(t,u)<-1e-8||Math.max(t,u)>=1-1e-8)continue;
      const hit=(s,p)=>({line:s.l.index,d:s.a[2]+p*(s.b[2]-s.a[2]),vertical:Math.abs(s.dy)>Math.abs(s.dx)});
      const pair=[hit(a,t),hit(b,u)].sort((m,n)=>m.line-n.line||m.d-n.d);
      cuts.push({x:a.a[0]+t*a.dx,y:a.a[1]+t*a.dy,pair});
    }
  }
  cuts.sort((a,b)=>a.pair[0].line-b.pair[0].line||a.pair[0].d-b.pair[0].d);
  cuts.forEach(({pair},i)=>pair.forEach(h=>{h.id=i;lines[h.line].hits.push(h);}));
  lines.forEach(l=>l.hits.sort((a,b)=>a.d-b.d).forEach((h,i)=>h.order=i));
  return cuts;
}
export function weave(s){
  const {paths,cells,bounds,flower,schedule:pattern}=generate(s),lines=paths.map(line),cuts=intersections(lines);
  // A second loop may start on the opposite beat. Propagate parity through
  // the component graph before applying any local exceptions.
  const phase=[];
  for(const l of lines){
    if(phase[l.index]!=null)continue;
    phase[l.index]=0;
    const queue=[l];
    for(const strand of queue)for(const h of strand.hits){
      const other=cuts[h.id].pair.find(v=>v!==h);
      if(phase[other.line]!=null)continue;
      phase[other.line]=(1^h.order^other.order^phase[h.line])&1;
      queue.push(lines[other.line]);
    }
  }
  const type=!s.paths&&catalog.find(p=>p.id===s.id).type;
  // First visit to each numbered crossing along the working cord.
  // 62814 fig.3 (brown then green), 62822 fig.5 (left tail first).
  const schedule=pattern|| (type==='snake'?'OUUUOOOU':type==='button'?'OOUUUOOUOUOUOOO':null);
  const layer=n=>n<10||n>50?0:n<30?2:1;
  for(const {x,y,pair:[a,b]} of cuts){
    let up=((a.order+phase[a.line])%2===0);
    if(flower){
      const col=Math.round((35+(y+x)*Math.SQRT1_2)/10);
      const row=Math.round((35+(y-x)*Math.SQRT1_2)/10);
      const l=lines[a.line],q=point(l,a.d-1),r=point(l,a.d+1);
      a.vertical=(q[0]-r[0])*(q[1]-r[1])<0;
      // Front and rear form separate four-by-four plain weaves. On the
      // turned face, pick strands one and three, then reverse on the return.
      const faceV=1-(col&1),faceH=row&1;
      const pick=((col>>1)+(row>>1))&1;
      const vertical=faceV===faceH?pick!==faceV:faceV>faceH;
      up=a.vertical===vertical;
      a.layer=a.vertical?faceV:faceH;b.layer=a.vertical?faceH:faceV;
    }else if(bounds){
      // Two superposed plain weaves. Front runs clear all rear runs.
      const col=Math.round((y+x)*Math.SQRT1_2/10)&3,row=Math.round((y-x)*Math.SQRT1_2/10)&3;
      const i=lines[a.line],before=point(i,a.d-1),after=point(i,a.d+1);
      a.vertical=(before[0]-after[0])*(before[1]-after[1])<0;
      const vertical=[[1,1,1,0],[0,0,1,0],[1,0,1,1],[1,0,0,0]][col][row];
      up=a.vertical===!!vertical;
    }else if(schedule){
      // A green self-crossing is numbered after ALL brown repeats.
      up=type==='snake'?a.line===1||schedule[a.order%8]==='O':schedule[a.id]==='O';
    }else if(type==='luck'){
      // Registration template: 5 and 55/65 are starting bends.
      // The two crown passes change direction as a pair, never per thread.
      const v=layer(Math.abs(x)),h=layer(Math.abs(y));
      const vertical=v===h?(x*y>0)===(v===2):v>h;
      up=a.vertical===vertical;
      a.layer=a.vertical?v:h;b.layer=b.vertical?v:h;
    }else if(type==='square'){
      const leftFirst=Math.floor(y/22)%2===0;
      up=a.line<2?b.line===3:!leftFirst;
    }
    a.up=up!==!!s.flip[a.id];b.up=!a.up;
  }
  const pts=lines.flatMap(l=>l.points),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  return {lines,cuts,paths,cells,box:pts.length?[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]:[-90,-90,90,90]};
}
export function point(l,d){
  if(l.closed)d=(d%l.len+l.len)%l.len;
  const p=l.points;
  let a=0,b=p.length-1;
  while(b-a>1){const m=(a+b)>>1;if(p[m][2]<d)a=m;else b=m;}
  const t=Math.max(0,Math.min(1,(d-p[a][2])/(p[b][2]-p[a][2])));
  return [0,1].map(i=>p[a][i]+t*(p[b][i]-p[a][i]));
}
export function paint(ctx,g,s,bg,focus=-1){
  const stroke=(list,width,color)=>{
    ctx.beginPath();list.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  };
  const strand=(l,list)=>{
    const w=s.diameter;
    ctx.lineJoin=ctx.lineCap='round';
    stroke(list,w+1.8,bg);
    stroke(list,w,l.color||s.colors[l.index%2]);
    const count=l.count??s.count;
    if(count>1){
      for(let j=0;j<count;j++){
        const offset=(j-(count-1)/2)*w/count;
        stroke(list.map(([x,y],i)=>{
          const a=list[Math.max(0,i-1)],b=list[Math.min(i+1,list.length-1)],k=offset/(distance(a,b)||1);
          return [x-(b[1]-a[1])*k,y+(b[0]-a[0])*k];
        }),w/count*.88,s.colors[j%3]);
      }
    }
  };
  g.lines.forEach(l=>strand(l,l.points));
  for(const cut of g.cuts){
    const h=cut.pair.find(a=>a.up),l=g.lines[h.line];
    const r=s.diameter*.79;
    ctx.save();ctx.beginPath();ctx.arc(cut.x,cut.y,r+.9,0,7);ctx.clip();
    strand(l,Array.from({length:11},(_,i)=>point(l,h.d+r*(i-5)/4)));
    ctx.restore();
  }
  for(const node of g.modules||[]){
    if(node.kind==='knot')continue;
    ctx.save();ctx.translate(...node.p);ctx.scale(node.size/100,node.size/100);ctx.fillStyle=node.color;
    if(node.kind==='tassel'){
      ctx.beginPath();ctx.arc(0,8,8,0,7);ctx.fill();ctx.fillRect(-7,10,14,16);
      const {length,gauge,density,strands}=node.fringe;
      for(let j=0;j<strands;j++){
        const x=2*j/(strands-1)-1;
        stroke([[x*6,25],[x*(6+length*(.19-.0016*density)),25+length*(1+.009*Math.sin(j*7.2))]],gauge*.011,node.color);
      }
    }else if(node.bead){
      labStamp(ctx,node);
    }else{
      ctx.beginPath();
      if(node.kind==='facet')for(let j=0;j<8;j++)ctx.lineTo(15*Math.cos(j*Math.PI/4),15*Math.sin(j*Math.PI/4));
      else ctx.arc(0,0,15,0,7);
      ctx.fill();
    }
    ctx.restore();
  }
  if(g.cuts[focus]){
    const {x,y}=g.cuts[focus];
    ctx.beginPath();ctx.arc(x,y,s.diameter+2,0,7);ctx.strokeStyle='#14837a';ctx.lineWidth=1.6;ctx.stroke();
  }
}
