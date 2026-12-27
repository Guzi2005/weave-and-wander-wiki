import {paintPixel} from '../pattern/pixels.js';
import {chain,operators,motifs,partNames} from './recipe.js';
import {printHalves,layout,instances,shapes,tileCanvas,layerInk,cellPhase,grainFill,ground,spaced} from './render.js';
import {point,ruleProgram,rules} from './symmetry.js';
import {interpolate} from './rule-motion.js';

const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const mix=(a,b,t)=>a+(b-a)*t;

function staggeredRows(tile){
  const settings=tile.settings?.p1;
  return tile.rule==='p1'&&tile.stagger&&!tile.columns&&!tile.single&&!settings?.brick&&!settings?.corners&&!tile.edges.length;
}

// Coordinates are measured from the centre flower, in lattice pitches.
// Retain the integer column for colour cycling even on the moving diagonals.
export function rowCopies(stagger,stage,t,cols,rows){
  const copies=[];
  for(let row=-rows;row<=rows;row++){
    const distance=Math.abs(row);
    const advanced=distance<=1?0:(distance-2)*.66;
    const k=distance===0?1:stage<1?0:distance===1?(stage===1?t:1):
      stage<2?0:ease(t*(1+Math.max(0,rows-2)*.66)-advanced);
    if(!k)continue;
    const y=distance===1?row*k:row-Math.sign(row)*2*(1-k);
    const dx=distance%2?stagger*(distance===1?k:1):0;
    for(let col=-cols;col<=cols;col++){
      const slide=stage===0&&col?ease(t*(1+.45*(cols-1))-.45*(Math.abs(col)-1)):1;
      if(slide)copies.push({col,x:col-Math.sign(col)*(1-slide)+dx,y,alpha:Math.min(1,2*slide,2*k)});
    }
  }
  return copies;
}

export function timeline(recipe){
  const {byId,plane,out}=chain(recipe);
  const steps=[],seen=new Set();
  let duration=0;
  function add(n,view,label,ms,operation){
    steps.push({id:n.id,view,label,start:duration,end:duration+ms,operation});
    duration+=ms;
  }
  function visit(n,view){
    if(seen.has(n.id))return;
    seen.add(n.id);
    if(n.op==='tile'||n.op==='stitch')view=n.id;
    const single=byId.get(view)?.single;
    for(const id of single&&n.infill?n.inputs.slice(0,1):n.inputs)visit(byId.get(id),view);
    if(single&&n.infill)return;
    if(n.op==='tile'&&single){add(n,view,'单枚纹样',360);return}
    if(n.op==='motif'&&n.kind==='core'&&n.core===0)return;
    if(n.op==='tile'&&staggeredRows(n)){
      add(n,view,'从中间向左右排成一行',1450,0);
      add(n,view,'斜移插空',1300,1);
      add(n,view,'向上下两侧铺开',2000,2);
      return;
    }
    if(n.op==='tile'){
      const name=rules.find(([id])=>id===n.rule)[1];
      const {steps:ops}=ruleProgram(n.rule,n.settings?.[n.rule]?.brick,n.settings?.[n.rule]?.corners);
      ops.forEach((op,i)=>add(n,view,name+' · '+({
        rotate:'旋转 '+Math.round(op.angle*180/Math.PI)+'°',reflect:'镜映',slide:'沿轴平移',
        offset:'错位平移',across:'横向平移',down:'纵向平移'
      })[op.op],ops.length>4?440:620,i));
      return;
    }
    if(n.op==='pose'&&!n.flip&&!n.angle&&!n.x&&!n.y&&n.size===100)return;
    const label={
      motif:partNames(n.kind)?.[n.part]||motifs[n.kind]||'原型',
      pose:n.flip?'镜映变换':n.angle?'旋转 '+n.angle+'°':n.size!==100?'缩放 '+n.size+'%':'平移',
      path:'沿路径 · '+n.copies+' 份',scatter:'布点 · '+n.points?.length+' 处',radial:'环列 · '+n.copies+' 份',
      stitch:n.axis==='z'?'图层叠加':n.frame?'拼接 · 双侧镜像':n.axis==='y'?'上下拼接':'左右拼接'
    }[n.op]||operators[n.op];
    add(n,view,n.label||label,({motif:500,pose:700,merge:310,path:1450,scatter:1350,radial:1150,stitch:1250,out:1100})[n.op]||640);
  }
  visit(out,plane.id);
  return {steps,duration};
}

function film(recipe,canvas){
  const {byId}=chain(recipe);
  const {steps,duration}=timeline(recipe);
  const schedule=new Map(steps.map(s=>[s.id,s]));
  const output=canvas.getContext('2d'),print=document.createElement('canvas');
  const inkLayer=print.getContext('2d'),images=new Map(),views=new Map(),paths=new Map();
  function view(id){
    if(!views.has(id)){
      const n=byId.get(id),spec=layout(recipe,n);
      const program=n.op==='tile'?ruleProgram(n.rule,n.settings?.[n.rule]?.brick,n.settings?.[n.rule]?.corners):null;
      const position=m=>[...point(spaced(spec,m),spec.d.s),...m.slice(0,4)];
      if(program&&n.single){program.marks.length=1;program.steps.length=0}
      const positions=program?.marks.map(m=>{
        const p=position(m);
        if(spec.stagger){
          const {columns}=n;
          if(Math.round(m[columns?4:5])%2)p[columns?1:0]+=spec.stagger*(columns?spec.pitchY:spec.pitchX);
        }
        return p;
      });
      const {pitchX,pitchY,d,tile}=spec;
      const extent=(axis,pitch)=>Math.ceil(Math.max(...positions.map(p=>p[axis]))/pitch-1e-6)*pitch;
      views.set(id,{spec,program,position,positions,
        xmax:program?extent(0,pitchX):1,ymax:program?extent(1,d.h*pitchY):1,
        sx:program?spec.period:spec.width,sy:program?spec.period*tile.aspect/100:spec.height,
        outline:spec.contour&&new Path2D(spec.contour)});
    }
    return views.get(id);
  }
  function image(id,layer){
    const key=id+':'+layer;
    if(!images.has(key))images.set(key,tileCanvas(view(id).spec,2,layer));
    return images.get(key);
  }
  function render(ms){
    const index=steps.findIndex(step=>ms<step.end);
    const step=steps[index<0?steps.length-1:index],{spec,program,outline,positions,position,xmax,ymax,sx,sy}=view(step.view);
    const progress=s=>s?ease((ms-s.start)/(s.end-s.start)*1.18):1;
    const t=progress(step),w=canvas.width,h=canvas.height;
    const {tile,d,width,height,color,fabric}=spec;
    const op=byId.get(step.id).op;
    const final=op==='out';
    output.save();
    output.translate(w/2,h/2);
    // Cloth, alternating grounds and boundaries stay on the settled lattice.
    // Only the transparent print layer enters the animated transforms.
    const rows=!!staggeredRows(tile);
    const dx=spec.pitchX*sx,dy=spec.pitchY*sy;
    const target=rows?Math.max(w/(dx*19),h/(dy*39),Math.min(w/(dx*5.4),h/(sy*3.25))):
      Math.min(w*.89/(sx*xmax),h*.82/(sy*ymax));
    const left=-(rows?dx:sx*xmax)*target/2,top=-(rows?dy:sy*ymax)*target/2;
    function repeat(layer,x,y,rw,rh){
      const bitmap=image(step.view,layer);
      if(tile.single){
        if(layer==='art'){output.drawImage(bitmap,left,top,width*target,height*target);return}
      }
      const pattern=output.createPattern(bitmap,'repeat');
      pattern.setTransform(new DOMMatrix().translate(left,top)
        .scale(width*target/bitmap.width,height*target/bitmap.height));
      output.fillStyle=pattern;output.fillRect(x,y,rw,rh);
    }
    repeat('ground',-w/2,-h/2,w,h);
    if(final){
      const x=rows?-w/2:mix(left,-w/2,t),y=rows?-h/2:d.band?top:mix(top,-h/2,t);
      repeat('art',x,y,-2*x,-2*y);
    }else if(spec.sections){
      const ctx=output;
      ctx.translate(left,top);ctx.scale(target,target);
      const img=image(step.view,'art');
      if(tile.axis==='z'){
        for(const a of spec.sections){
          const child=image(tile.inputs[a.index],'art');
          ctx.globalAlpha=a.alpha*(a.index?t:1);
          for(let x=0;x<a.nx;x++)for(let y=0;y<a.ny;y++)
            ctx.drawImage(child,x*width/a.nx,y*height/a.ny,width/a.nx,height/a.ny);
        }
        output.restore();return step;
      }
      for(const a of spec.sections){
        const k=a.index?t:1,dx=tile.axis==='x'?(a.mirror?-1:1)*(1-k)*a.w:0;
        const dy=tile.axis==='y'?(a.mirror?-1:1)*(1-k)*a.h:0;
        ctx.save();ctx.globalAlpha=k;
        ctx.beginPath();ctx.rect(a.x+dx,a.y+dy,a.w,a.h);ctx.clip();
        ctx.beginPath();ctx.rect(a.x,a.y,a.w,a.h);ctx.clip();
        ctx.drawImage(img,dx,dy,width,height);ctx.restore();
      }
    }else{
      // Punch negative space out of the print, never out of the cloth.
      if(print.width!==w||print.height!==h){print.width=w;print.height=h}
      const ctx=inkLayer;
      ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2);
      const art=instances(recipe,null,tile.inputs[0],id=>progress(schedule.get(id)),tile);
      const {indices,steps:ops}=program;
      const live=new Map([[0,positions[0]]]);
      if(rows&&step.operation!==undefined){
        live.clear();
        const cols=Math.ceil((w/target+sx)/(2*dx)+Math.abs(spec.stagger));
        const count=Math.ceil((h/target+sy)/(2*dy));
        for(const cell of rowCopies(spec.stagger,step.operation,t,cols,count)){
          live.set(live.size,[positions[0][0]+cell.x*spec.pitchX,positions[0][1]+cell.y*spec.pitchY,1,0,0,1,cell]);
        }
      }else for(let i=0;i<=step.operation;i++){
        const op=ops[i];
        for(const pair of op.copies){
          const mid=pair.mid&&position(pair.mid);
          const src=pair.replace?mid:positions[pair.from];
          const dst=pair.replace?positions[pair.to]:mid||positions[pair.to];
          live.set(pair.to,i===step.operation?interpolate(src,dst,t,op.angle):dst);
        }
      }
      const zoom=ease(((step.operation??-1)+t)/(rows?1:1.4));
      const single=Math.min(w*.72/sx,h*.72/sy)/(2*d.radius);
      const scale=mix(single,target,zoom);
      ctx.scale(sx*scale,sy*scale);
      const pan=rows?0:zoom;
      ctx.translate(-mix(positions[0][0],xmax/2,pan),-mix(positions[0][1],ymax/2,pan));
      for(const [i,[x,y,a,b,c,e,cell]] of live){
        ctx.save();ctx.translate(x,y);ctx.transform(a,b,c,e,0,0);ctx.translate(-d.s[0],-d.s[1]);
        ctx.clip(outline);
        const index=indices[i%indices.length];
        const col=cell?.col??Math.round(point(program.marks[i],d.s)[0]-point(d.group[index],d.s)[0]);
        printHalves(ctx,d,()=>{
        ctx.save();ctx.translate(...d.s);ctx.scale(d.radius/100,d.radius/100);
        for(const {n,m,opacity} of art){
          const key=n.id+'|'+(n.local||'')+'|'+(n.scope?.instanceInk||'')+'|'+n.twist+'|'+n.curve;
          // Disc cutouts depend on the neighbouring copy at the current frame.
          const layers=()=>shapes(n,(n.scope?.color||color).palette.length).map(s=>({...s,path:new Path2D(s.path)}));
          if(!n.coverDisc&&!paths.has(key))paths.set(key,layers());
          ctx.save();ctx.transform(...m);ctx.globalAlpha=opacity*(cell?.alpha??1);
          const ink=n.scope?.color||color,k=cellPhase(spec,index,col,ink);
          const size=spec.period*d.radius/100*Math.hypot(m[0],m[1]);
          for(const {path,slot,clip,even,pixel} of n.coverDisc?layers():paths.get(key)){
            if(slot===0&&ink===color){
              ctx.save();ctx.globalCompositeOperation='destination-out';ctx.fill(path);ctx.restore();
              continue;
            }
            if(clip){ctx.save();ctx.clip(new Path2D(clip),'evenodd')}
            if(pixel){paintPixel(ctx,pixel);if(clip)ctx.restore();continue}
            ctx.fillStyle=layerInk(ink.palette,slot,n.ink,k,ground(ink,k));ctx.fill(path,even?'evenodd':'nonzero');
            if(size>.001)grainFill(ctx,n.scope?.fabric||fabric,path,size,size,even);
            if(clip)ctx.restore();
          }
          ctx.restore();
        }
        ctx.restore();
        });
        ctx.restore();
      }
      ctx.restore();
      output.drawImage(print,-w/2,-h/2);
    }
    output.restore();
    return step;
  }
  return {steps,duration,render};
}
export function mountPlayback(host,read,signal){
  const panel=host.querySelector('.ss-film'),canvas=panel.querySelector('canvas');
  const toggle=panel.querySelector('[data-film=toggle]'),bar=panel.querySelector('input');
  const label=panel.querySelector('output'),speed=panel.querySelector('select');
  let movie,frame,ms=0,running=false,last=0,active,scroll;
  function highlight(id){
    if(active?.dataset.preview===id)return;
    active?.closest('.ss-block').classList.remove('playing');
    active=host.querySelector('.ss-graph [data-preview="'+id+'"]')||host.querySelector('.ss-graph [data-members~="'+id+'"]');
    if(active){
      const block=active.closest('.ss-block'),box=block.closest('.ss-graph');
      block.classList.add('playing');
      const a=block.getBoundingClientRect(),b=box.getBoundingClientRect();
      if(a.left<b.left||a.right>b.right)box.scrollLeft+=(a.left+a.right-b.left-b.right)/2;
      if(a.top<b.top||a.bottom>b.bottom)box.scrollTop+=(a.top+a.bottom-b.top-b.bottom)/2;
    }
  }
  function paint(){
    if(!movie)return;
    const step=movie.render(ms);
    highlight(step.id);bar.value=ms;
    label.textContent=step.label+' · '+step.id;
    bar.setAttribute('aria-valuetext',label.textContent);
    toggle.textContent=running?'暂停':ms>=movie.duration?'重播':'播放';
  }
  function resize(){
    if(!movie)return;
    const ratio=Math.min(2,devicePixelRatio||1);
    canvas.width=Math.max(1,Math.round(canvas.clientWidth*ratio));
    canvas.height=Math.max(1,Math.round(canvas.clientHeight*ratio));
    paint();
  }
  function pause(){running=false;cancelAnimationFrame(frame)}
  function tick(now){
    if(!running)return;
    ms=Math.min(movie.duration,ms+Math.min(100,now-last)*Number(speed.value));
    last=now;
    if(ms>=movie.duration)pause();
    paint();
    if(running)frame=requestAnimationFrame(tick);
  }
  function play(){
    pause();
    if(ms>=movie.duration)ms=0;
    running=true;last=performance.now();frame=requestAnimationFrame(tick);paint();
  }
  function close(){
    if(!movie)return;
    pause();highlight(null);
    if(scroll)scroll.box.scrollTo(scroll.left,scroll.top);
    movie=null;panel.hidden=true;canvas.width=1;canvas.height=1;
    host.querySelector('[data-cmd=play]').setAttribute('aria-pressed','false');
  }
  function open(){
    if(movie)return close();
    const box=host.querySelector('.ss-graph');
    scroll=box&&{box,left:box.scrollLeft,top:box.scrollTop};
    movie=film(read(),canvas);ms=0;panel.hidden=false;bar.max=movie.duration;
    host.querySelector('[data-cmd=play]').setAttribute('aria-pressed','true');
    resize();play();
  }
  panel.addEventListener('click',e=>{
    e.stopPropagation();
    const cmd=e.target.closest('button')?.dataset.film;
    if(!cmd)return;
    if(cmd==='close')return close();
    if(cmd==='toggle'&&!running)return play();
    pause();
    if(cmd==='next'||cmd==='prev'){
      const i=movie.steps.findIndex(s=>ms<=s.end);
      const j=Math.min(movie.steps.length-1,Math.max(0,i+(cmd==='next'?1:-1)));
      ms=movie.steps[j].end-.01;
    }
    paint();
  },{signal});
  bar.addEventListener('input',()=>{pause();ms=Number(bar.value);paint()},{signal});
  const observer=new ResizeObserver(resize);observer.observe(canvas);
  signal.addEventListener('abort',()=>{observer.disconnect();close()},{once:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&movie){pause();paint()}},{signal});
  return {open,close};
}
