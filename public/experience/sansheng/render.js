import {domain,vertex,edgeKnots,compose,point} from './symmetry.js';
import {cats,specimen,printLayers} from './collection.js';
import {chain,parsePattern,ruleSettings} from './recipe.js';

const paths={
  bud:[
    'M-5 83Q-13 45 -4 17C-30 4 -61 22 -66 -25L-42 -20L-59 -61L-22 -47L0 -88L18 -51L47 -69L42 -33L67 -38Q66 -1 3 18L3 80Z',
    'M-3 69Q-69 67 -85 16Q-28 8 -3 69M0 54Q18 11 81 5Q71 49 0 54',
    'M-44 -33Q-10 -33 0 2Q10 -35 41 -43Q33 -7 0 8Q-33 5 -44 -33M-11 -43A11 11 0 1 0 11 -43A11 11 0 1 0 -11 -43',
    'M5 52Q28 27 67 15Q26 34 5 52M-8 65Q-32 44 -70 26Z'
  ],
  leaf:[
    'M-65 75Q-12 46 -29 18C-87 -62 14 -100 83 -67Q43 -49 47 -9C52 46 7 30 -7 42L-60 85Z',
    'M-6 42Q-32 -37 55 -60Q-21 -21 -6 42M-28 55Q39 5 82 45Q40 84 -28 55',
    'M-40 60Q-102 34 -66 -24Q-60 9 -36 14Z M0 5Q33 -34 31 -6Q24 6 0 5'
  ],
  diamond:[
    'M0 -98L94 0L0 98L-94 0Z','M0 -73L71 0L0 73L-71 0Z',
    'M0 -54L15 -15L50 0L15 15L0 54L-15 15L-50 0L-15 -15Z','M0 -18L18 0L0 18L-18 0Z'
  ],
  petal:['M0 -94C28 -36 70 -19 66 23C62 103 -62 103 -66 23C-70 -19 -25 -33 0 -94Z',
    'M-7 -45Q-7 6 38 29Q-42 101 -7 -45','M0 22a13 13 0 1 0 0 26a13 13 0 1 0 0 -26'],
  cross:['M-26 -88H26V-26H88V26H26V88H-26V26H-88V-26H-26Z','M-13 -72H13V-13H72V13H13V72H-13V13H-72V-13H-13Z','M0 -30L30 0L0 30L-30 0Z'],
  flag:['M-55 80V-81H-39V80ZM-36 -81L83 -42L-36 5Z','M-29 18H37L-29 60Z']
};
function star(count,r,inner){
  return Array.from({length:count*2},(_,i)=>{
    const a=i*Math.PI/count,s=i%2?inner:r;
    return (i?'L':'M')+round(s*Math.sin(a))+' '+round(-s*Math.cos(a));
  }).join('')+'Z';
}
function round(n){return Math.round(n*100000)/100000}
paths.star=[star(8,98,61),star(8,78,37),star(4,43,17),star(4,13,9)];
export function artwork(n){
  return n.kind==='custom'?['M'+n.points.map(([x,y])=>[x*100,y*100].join(' ')).join('L')+'Z']:paths[n.kind];
}
export function shapes(n){
  let layers;
  if(specimen(n.kind))layers=printLayers(n);
  else{
    layers=artwork(n).map((path,i)=>({path,slot:i+1}));
    if(n.part!==undefined)layers=[layers[n.part]];
  }
  return n.local?layers.map(({path,slot})=>({path,slot:n.local[slot]})):layers;
}
// Keep all four silhouettes inside the launcher's hexagonal crop.
export function catIcon(){
  const art=printLayers({kind:cats.kind}).map(({slot,path})=>`<path fill="${cats.palette[slot]}" d="${path}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-150 -150 300 300"><rect x="-150" y="-150" width="300" height="300" fill="${cats.palette[0]}"/><g transform="scale(1.12 .87)">${art}</g></svg>`;
}
export function motifIcon(kind,points){
  const layers=shapes({kind,points});
  const art=layers.map(({slot,path})=>`<path fill="${slot?'currentColor':'var(--paper)'}" opacity="${[1,1,.62,.83,.5][slot]}" d="${path}"/>`).join('');
  return `<svg viewBox="-105 -105 210 210" aria-hidden="true">${art}</svg>`;
}
function transform(n,angle=n.angle,x=n.x,y=n.y){
  const a=Math.PI*angle/180,c=Math.cos(a)*n.size/100,s=Math.sin(a)*n.size/100,k=n.flip?-1:1;
  return [c*k,s*k,-s,c,x,y];
}
export function instances(recipe,stopAt,root,motion,tile){
  const {byId,tiles}=chain(recipe),list=[];
  let local;
  function walk(id,m,opacity=1){
    const n=byId.get(id);
    const t=motion?.(id)??1;
    if(n.id===stopAt||n.op==='motif'){
      const source=local&&n.op==='motif'?{...n,local}:n;
      if(t>0)list.push(motion?{n:source,m,opacity:opacity*t}:{n:source,m});
      return;
    }
    if(n.op==='merge'){
      walk(n.inputs[0],m,opacity);
      const shifted=t===1||byId.get(n.inputs[1]).catIndex!==undefined?m:compose(m,[1,0,0,1,18*(1-t),0]);
      walk(n.inputs[1],shifted,opacity*(.65+.35*t));return;
    }
    if(n.op==='pose'){
      // The first branch moves the seed. Further copies enter on their own cue.
      if(n.catIndex>0&&t===0)return;
      if(n.catIndex>0)opacity*=Math.min(1,t*5);
      const a=t===1?transform(n):transform({...n,size:100+(n.size-100)*t,flip:false},n.angle*t,n.x*t,n.y*t);
      if(t!==1&&n.flip){a[0]*=1-2*t;a[1]*=1-2*t}
      const previous=local;
      if(n.local&&t>0)local=previous?n.local.map(i=>previous[i]??i):n.local;
      walk(n.inputs[0],compose(m,a),opacity);
      local=previous;return;
    }
    if(n.op==='scatter'){
      const input=byId.get(n.inputs[0]);
      // Only the little square wraps at the repeat boundary. Keep a single
      // editable anchor even where the print straddles two or four cells.
      const extent=input.kind==='dots'&&input.part===5?13*n.size*input.detail/10000:0;
      const offsets=v=>Math.abs(v)+extent>100?[v,v-200*Math.sign(v)]:[v];
      n.points.forEach(([u,v],i)=>{
        const k=t===1?1:Math.min(1,Math.max(0,t*2-i/n.points.length));
        if(!k&&i)return;
        for(const x of offsets(u*100))for(const y of offsets(v*100)){
          const a=transform(n,0,x*k,y*k);
          walk(input.id,compose(m,a),opacity*(i?k:1));
        }
      });
      return;
    }
    for(let i=0;i<n.copies;i++){
      const k=t===1?1:Math.min(1,Math.max(0,t*n.copies-i));
      if(!k&&i)continue;
      const a=n.angle*Math.min(1,t*n.copies)+360*(i?i-1+k:0)/n.copies;
      const distance=n.distance*Math.min(1,t*n.copies);
      walk(n.inputs[0],compose(m,transform(n,a,Math.sin(a*Math.PI/180)*distance,-Math.cos(a*Math.PI/180)*distance)),opacity*(i?k:1));
    }
  }
  function start(id,owner){
    const v=owner&&ruleSettings(owner);
    walk(id,v?transform({...v,size:v.scale}):[1,0,0,1,0,0]);
  }
  if(root)start(root,tile);
  else for(const owner of tiles)start(owner.inputs[0],owner);
  return list;
}
export function outline(d,tile){
  const path=['M'+d.edges[0].p.map(round).join(' ')];
  for(const [i,e] of d.edges.entries()){
    const knots=edgeKnots(d,tile.edges,i);
    const v=k=>vertex(e,k.t,k.bend,d.radius);
    // Midpoint quadratic splines preserve reversed paired edges exactly.
    if(knots[0]?.smooth)path.push('L'+v(knots[0]).map((x,i)=>round((x+e.p[i])/2)).join(' '));
    knots.forEach((k,j)=>{
      const p=v(k),q=j+1<knots.length?v(knots[j+1]):e.q;
      if(!k.smooth)path.push('L'+p.map(round).join(' '));
      else path.push('Q'+p.map(round).join(' ')+' '+p.map((x,i)=>round((x+q[i])/2)).join(' '));
      if(!k.smooth&&knots[j+1]?.smooth)path.push('L'+p.map((x,i)=>round((x+q[i])/2)).join(' '));
    });
    path.push('L'+e.q.map(round).join(' '));
  }
  return path.join('')+'Z';
}
export function layout(recipe,node){
  const {plane,color,fabric,byId}=chain(recipe),tile=node||plane;
  if(tile.op==='stitch'){
    const width=tile.period,height=width*tile.aspect/100,vertical=tile.axis==='y';
    const children=tile.inputs.map(id=>layout(recipe,byId.get(id)));
    const ratio=tile.ratio/100,edge=(1-ratio)/(tile.frame?2:1);
    const sections=[];
    function section(index,start,size,mirror=false){
      const repeat=index?tile.repeatB:tile.repeatA;
      const [x,y,w,h]=vertical?[0,start*height,width,size*height]:[start*width,0,size*width,height];
      sections.push({index,x,y,w,h,nx:vertical?repeat:1,ny:vertical?1:repeat,mirror});
    }
    if(tile.frame)section(1,0,edge,true);
    section(0,tile.frame?edge:0,ratio);
    section(1,1-edge,edge);
    return {width,height,tile,color,fabric,children,sections,stride:1,d:domain(vertical&&children.every(c=>c.d.band)?'f1':'p1')};
  }
  const d=domain(tile.rule),pieces=instances(recipe,null,tile.inputs[0],null,tile);
  const stride=color.step?color.cycle:1;
  const width=tile.period*stride,height=tile.period*d.h*tile.aspect/100;
  const contour=outline(d,tile);
  const tileArt=pieces.map(({n,m})=>({paths:shapes(n),ink:n.ink,m:compose([d.radius/100,0,0,d.radius/100,...d.s],m)}));
  return {width,height,d,tile,color,fabric,contour,tileArt,stride};
}
// Emit one exact horizontal colour period. Neighbours crossing the crop are
// repeated on the opposite side, including the half-row of a triangular grid.
export function cellPhase({tile,color,d},index,col){
  const phase=((col*color.step+index)%color.cycle+color.cycle)%color.cycle;
  const v=tile.settings?.[tile.rule];
  if(!v)return phase;
  const [a,b,c,e]=d.group[index];
  if(a*e-b*c<0)return (phase+v.mirrorInk)%4;
  const order=Number(tile.rule[1])||2;
  const turn=Math.round(Math.atan2(b,a)*order/(2*Math.PI));
  return (phase+(turn+order)%order*v.turnInk)%4;
}
function cells(spec,draw){
  const {stride,d,color}=spec;
  for(let col=-1;col<=stride;col++)for(let row=d.band?0:-1;row<=(d.band?0:1);row++){
    d.group.forEach((m,index)=>{
      const [x,y]=point(m,d.s);
      if(col+x<-.83||col+x>stride+.83||row*d.h+y<-.83||row*d.h+y>d.h+.83)return;
      const phase=cellPhase(spec,index,col);
      draw(compose([1,0,0,1,col,row*d.h],m),phase);
    });
  }
}
export function layerInk(p,slot,ink,phase,base){
  if(typeof slot==='string')return slot;
  return slot?p[1+(ink+slot-2+phase)%4]:base;
}
const matrix=m=>'matrix('+m.map(round).join(' ')+')';
function weave(f){
  const dark='#16140e',light='#fffbed';
  if(f.kind==='linen')return [[dark,'M0 0V8M4 0V8'],[light,'M0 2H8M0 6H8']];
  if(f.kind==='twill')return [[dark,'M-1 1L1 -1M-1 5L5 -1M-1 9L9 -1M3 9L9 3M7 9L9 7'],[light,'M-1 3L3 -1M-1 7L7 -1M1 9L9 1M5 9L9 5']];
  if(f.kind==='silk')return [[light,'M0 1H8M0 2H8M0 4H8'],[dark,'M0 7H8']];
  return [];
}
export function patternDefs(spec,id='tile'){
  const {width,height,d,contour,tile,tileArt,color,fabric}=spec,p=color.palette;
  if(spec.sections){
    const defs=spec.children.map((child,i)=>patternDefs(child,id+'s'+i)).join('');
    const panels=spec.sections.map(({index,x,y,w,h,nx,ny,mirror})=>{
      const child=spec.children[index],mx=mirror&&tile.axis==='x',my=mirror&&tile.axis==='y';
      const rotate=tile.axis==='x'&&child.d.band;
      const sx=rotate?h/(child.width*ny):w/(child.width*nx),sy=rotate?w/child.height:h/(child.height*ny);
      if(rotate)return `<rect transform="translate(${x+(mx?0:w)} ${y}) rotate(90) scale(${sx} ${mx?-sy:sy})" width="${child.width*ny}" height="${child.height}" fill="url(#${id}s${index})"/>`;
      return `<rect transform="translate(${x+(mx?w:0)} ${y+(my?h:0)}) scale(${mx?-sx:sx} ${my?-sy:sy})" width="${child.width*nx}" height="${child.height*ny}" fill="url(#${id}s${index})"/>`;
    }).join('');
    return defs+`<defs><pattern id="${id}" width="${width}" height="${height}" patternUnits="userSpaceOnUse"><rect width="${width}" height="${height}" fill="${p[0]}"/>${panels}</pattern></defs>`;
  }
  let content='';
  cells(spec,(m,phase)=>{content+=`<use href="#${id}u${phase}" transform="${matrix(m)}"/>`});
  const art=Array.from({length:color.cycle},(_,phase)=>{
    const fill=color.alternate&&phase%2?p[4]:p[0];
    return `<g id="${id}u${phase}"><path d="${contour}" fill="${fill}" stroke="${fill}" stroke-width="0.003"/>
    <g clip-path="url(#${id}clip)">${tileArt.map(a=>`<g transform="${matrix(a.m)}">${a.paths.map(({path,slot})=>`<path d="${path}" fill="${layerInk(p,slot,a.ink,phase,fill)}"/>`).join('')}</g>`).join('')}</g>
    ${tile.line?`<path d="${contour}" stroke="${p[3]}" stroke-linejoin="round" stroke-width="${tile.line/250}" fill="none"/>`:''}</g>`;
  }).join('');
  const texture=weave(fabric);
  const grain=width/Math.round(width/(fabric.grain*2)),gh=height/Math.round(height/(fabric.grain*2));
  return `<defs><clipPath id="${id}clip"><path d="${contour}"/></clipPath>${art}
    <pattern id="${id}grain" width="${grain}" height="${gh}" viewBox="0 0 8 8" preserveAspectRatio="none" patternUnits="userSpaceOnUse">${texture.map(([stroke,path])=>`<path stroke="${stroke}" d="${path}"/>`).join('')}</pattern>
    <pattern id="${id}" width="${width}" height="${height}" patternUnits="userSpaceOnUse"><rect width="${width}" height="${height}" fill="${p[0]}"/><g transform="scale(${tile.period} ${height/d.h})">${content}</g>${texture.length?`<rect width="${width}" height="${height}" fill="url(#${id}grain)" opacity="${fabric.amount/130}"/>`:''}</pattern></defs>`;
}
export function patternSvg(input,count=1){
  const spec=layout(parsePattern(input)),w=spec.width*count,h=spec.height*(spec.d.band?1:count);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${patternDefs(spec)}<rect width="${w}" height="${h}" fill="url(#tile)"/></svg>`;
}
export function drawRepeat(ctx,spec,w,h){
  if(spec.sections){
    const images=spec.children.map((c,index)=>{
      const a=spec.sections.find(s=>s.index===index);
      return tileCanvas(c,Math.min(2,Math.max(a.w*w/spec.width/c.width/a.nx,a.h*h/spec.height/c.height/a.ny)));
    });
    ctx.save();ctx.fillStyle=spec.color.palette[0];ctx.fillRect(0,0,w,h);
    ctx.scale(w/spec.width,h/spec.height);
    for(const {index,x,y,w:width,h:height,nx,ny,mirror} of spec.sections){
      const mx=mirror&&spec.tile.axis==='x',my=mirror&&spec.tile.axis==='y',img=images[index];
      if(spec.tile.axis==='x'&&spec.children[index].d.band){
        ctx.save();ctx.translate(x+(mx?0:width),y);ctx.rotate(Math.PI/2);
        ctx.scale(height/(ny*img.width),(mx?-1:1)*width/img.height);
        ctx.fillStyle=ctx.createPattern(img,'repeat');ctx.fillRect(0,0,ny*img.width,img.height);ctx.restore();
        continue;
      }
      ctx.save();ctx.translate(x+(mx?width:0),y+(my?height:0));
      ctx.scale((mx?-1:1)*width/(nx*img.width),(my?-1:1)*height/(ny*img.height));
      ctx.fillStyle=ctx.createPattern(img,'repeat');ctx.fillRect(0,0,nx*img.width,ny*img.height);ctx.restore();
    }
    ctx.restore();return;
  }
  const {stride,d,color,tile,fabric,contour,tileArt}=spec,p=color.palette,path=new Path2D(contour);
  const art=tileArt.map(a=>({...a,paths:a.paths.map(({slot,path})=>({slot,path:new Path2D(path)}))}));
  ctx.save();ctx.fillStyle=p[0];ctx.fillRect(0,0,w,h);
  ctx.scale(w/stride,h/d.h);ctx.lineJoin='round';
  cells(spec,(m,phase)=>{
    ctx.save();ctx.transform(...m);
    ctx.fillStyle=ctx.strokeStyle=color.alternate&&phase%2?p[4]:p[0];
    ctx.lineWidth=.003;ctx.fill(path);ctx.stroke(path);
    ctx.save();ctx.clip(path);
    for(const a of art){
      ctx.save();ctx.transform(...a.m);
      a.paths.forEach(({slot,path})=>{ctx.fillStyle=layerInk(p,slot,a.ink,phase,color.alternate&&phase%2?p[4]:p[0]);ctx.fill(path)});
      ctx.restore();
    }
    ctx.restore();
    if(tile.line){ctx.strokeStyle=p[3];ctx.lineWidth=tile.line/250;ctx.stroke(path)}
    ctx.restore();
  });
  ctx.restore();
  const texture=weave(fabric);
  if(!texture.length||!fabric.amount)return;
  const grain=document.createElement('canvas');grain.width=grain.height=24;
  const brush=grain.getContext('2d');brush.scale(3,3);
  for(const [stroke,path] of texture){brush.strokeStyle=stroke;brush.stroke(new Path2D(path))}
  const pat=ctx.createPattern(grain,'repeat');
  pat.setTransform(new DOMMatrix().scale(w/24/Math.round(spec.width/(fabric.grain*2)),h/24/Math.round(spec.height/(fabric.grain*2))));
  ctx.save();ctx.globalAlpha=fabric.amount/130;ctx.fillStyle=pat;ctx.fillRect(0,0,w,h);ctx.restore();
}
// Evaluate a branch in isolation, before downstream transforms and finishing.
export function previewNodes(host,recipe){
  const {byId,color,plane}=chain(recipe),palette=color.palette;
  const images=new Map();
  for(const canvas of host.querySelectorAll('canvas[data-preview]')){
    const n=byId.get(canvas.dataset.preview),ctx=canvas.getContext('2d');
    const w=canvas.width,h=canvas.height;
    ctx.fillStyle=palette[0];ctx.fillRect(0,0,w,h);
    if(['motif','pose','merge','radial','scatter'].includes(n.op)){
      // Magnify tiny source stamps only. Downstream nodes retain unit scale.
      const [span,centerY]=n.op==='motif'&&(
        n.kind==='dots'&&({2:[52,-27],3:[60,-33],4:[20,0],5:[40,0]})[n.part]||
        n.kind==='vine'&&[2,3].includes(n.part)&&[14,0]
      )||[220,0];
      ctx.save();ctx.translate(w/2,h/2);ctx.scale(h/span,h/span);ctx.translate(0,-centerY);
      for(const {n:source,m} of instances(recipe,null,n.id)){
        ctx.save();ctx.transform(...m);
        for(const {path,slot} of shapes(source)){
          ctx.fillStyle=layerInk(palette,slot,source.ink,0,palette[0]);
          ctx.fill(new Path2D(path));
        }
        ctx.restore();
      }
      ctx.restore();
    }else if(n.op==='color'){
      palette.forEach((c,i)=>{ctx.fillStyle=c;ctx.fillRect(i*w/5,0,w/5+1,h)});
    }else{
      const target=['tile','stitch'].includes(n.op)?n:plane;
      const finished=n.op==='fabric'||n.op==='out';
      const key=target.id+finished;
      if(!images.has(key)){
        const view=finished?recipe:{...recipe,nodes:recipe.nodes.map(a=>a.op==='fabric'?{...a,kind:'paper'}:a)};
        const spec=layout(view,target);
        images.set(key,tileCanvas(spec,Math.min(2,320/Math.max(spec.width,spec.height))));
      }
      const image=images.get(key),scale=h/image.height;
      ctx.save();ctx.scale(scale,scale);ctx.fillStyle=ctx.createPattern(image,'repeat');
      ctx.fillRect(0,0,w/scale,h/scale);ctx.restore();
    }
  }
}
export function tileCanvas(spec,scale=2){
  const c=document.createElement('canvas');
  scale=Math.min(scale,2304/Math.max(spec.width,spec.height));
  c.width=Math.ceil(spec.width*scale);c.height=Math.ceil(spec.height*scale);
  drawRepeat(c.getContext('2d'),spec,c.width,c.height);return c;
}
