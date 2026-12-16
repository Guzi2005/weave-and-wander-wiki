import {chain,operators,motifs,partNames} from './recipe.js';
import {layout,instances,shapes,tileCanvas,layerInk,cellPhase} from './render.js';
import {point,ruleProgram,rules} from './symmetry.js';
import {interpolate} from './rule-motion.js';

const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const mix=(a,b,t)=>a+(b-a)*t;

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
    for(const id of n.inputs)visit(byId.get(id),view);
    if(n.op==='tile'){
      const name=rules.find(([id])=>id===n.rule)[1];
      const {steps:ops}=ruleProgram(n.rule);
      ops.forEach((op,i)=>add(n,view,name+' · '+({
        rotate:'旋转 '+Math.round(op.angle*180/Math.PI)+'°',reflect:'镜映',slide:'沿轴平移',
        offset:'错位平移',across:'横向平移',down:'纵向平移'
      })[op.op],ops.length>4?440:620,i));
      return;
    }
    if(n.op==='pose'&&!n.local&&!n.flip&&!n.angle&&!n.x&&!n.y&&n.size===100)return;
    const label={
      motif:partNames(n.kind)?.[n.part]||motifs[n.kind]||'原型',
      pose:n.local?(n.flip?'镜映与局部配色':'变换与局部配色'):n.flip?'镜映变换':n.angle?'旋转 '+n.angle+'°':n.size!==100?'缩放 '+n.size+'%':'平移',
      scatter:'布点 · '+n.points?.length+' 处',radial:'环列 · '+n.copies+' 份',
      stitch:n.frame?'拼接 · 双侧镜像':n.axis==='y'?'上下拼接':'左右拼接'
    }[n.op]||operators[n.op];
    add(n,view,label,({motif:500,pose:700,merge:310,scatter:1350,radial:1150,stitch:1250,out:1100})[n.op]||640);
  }
  visit(out,plane.id);
  return {steps,duration};
}

function film(recipe,canvas){
  const {byId,color,plane}=chain(recipe),p=color.palette;
  const {steps,duration}=timeline(recipe);
  const schedule=new Map(steps.map(s=>[s.id,s]));
  const ctx=canvas.getContext('2d'),images=new Map(),views=new Map(),paths=new Map();
  const flat={...recipe,nodes:recipe.nodes.map(n=>n.op==='fabric'?{...n,kind:'paper'}:n)};
  function view(id){
    if(!views.has(id)){
      const n=byId.get(id),spec=layout(flat,n);
      views.set(id,{spec,program:n.op==='tile'?ruleProgram(n.rule):null,
        outline:spec.contour&&new Path2D(spec.contour)});
    }
    return views.get(id);
  }
  function image(id){
    if(!images.has(id))images.set(id,tileCanvas(id==='out'?layout(recipe):view(id).spec,2));
    return images.get(id);
  }
  function render(ms){
    const index=steps.findIndex(step=>ms<step.end);
    const step=steps[index<0?steps.length-1:index],{spec,program,outline}=view(step.view);
    const progress=s=>s?ease((ms-s.start)/(s.end-s.start)*1.18):1;
    const t=progress(step),w=canvas.width,h=canvas.height;
    const {tile,d,width,height}=spec;
    const op=byId.get(step.id).op;
    const final=['out','color','fabric'].includes(op);
    ctx.fillStyle=p[0];ctx.fillRect(0,0,w,h);ctx.save();
    ctx.translate(w/2,h/2);
    const fit=Math.min(w*.88/width,h*.83/height);
    if(final||spec.sections){
      const scale=fit*(byId.get(step.id).op==='out'?mix(1,.55,t):1);
      ctx.scale(scale,scale);ctx.translate(-width/2,-height/2);
      const img=image(step.view);
      if(final){
        const reveal=byId.get(step.id).op==='out'?t:0;
        const x=reveal*w/scale/2,y=d.band?0:reveal*h/scale/2;
        function repeat(bitmap){
          const pattern=ctx.createPattern(bitmap,'repeat');
          pattern.setTransform(new DOMMatrix().scale(width/bitmap.width,height/bitmap.height));
          ctx.fillStyle=pattern;ctx.fillRect(-x,-y,width+2*x,height+2*y);
        }
        repeat(img);
        if(byId.get(step.id).op!=='color'){
          ctx.globalAlpha=byId.get(step.id).op==='out'?1:t;
          repeat(image('out'));
        }
      }else{
        for(const a of spec.sections){
          const k=a.index?t:1,dx=tile.axis==='x'?(a.mirror?-1:1)*(1-k)*width:0;
          const dy=tile.axis==='y'?(a.mirror?-1:1)*(1-k)*height:0;
          ctx.save();ctx.globalAlpha=k;
          ctx.beginPath();ctx.rect(a.x+dx,a.y+dy,a.w,a.h);ctx.clip();
          ctx.drawImage(img,dx,dy,width,height);ctx.restore();
        }
      }
    }else{
      const art=instances(recipe,null,tile.inputs[0],id=>progress(schedule.get(id)),tile);
      const {marks,steps:ops}=program;
      const positions=marks.map(m=>[...point(m,d.s),...m.slice(0,4)]);
      const live=new Map([[0,positions[0]]]);
      for(let i=0;i<=step.operation;i++){
        const op=ops[i];
        for(const pair of op.copies){
          const mid=pair.mid&&[...point(pair.mid,d.s),...pair.mid.slice(0,4)];
          const src=pair.replace?mid:positions[pair.from];
          const dst=pair.replace?positions[pair.to]:mid||positions[pair.to];
          live.set(pair.to,i===step.operation?interpolate(src,dst,t,op.angle):dst);
        }
      }
      const sx=tile.period,sy=height/d.h,zoom=ease(((step.operation??-1)+t)/1.4);
      const centers=positions.map(([x,y])=>[x,y]);
      const xmax=Math.ceil(Math.max(...centers.map(v=>v[0]))-1e-6);
      const ymax=Math.ceil(Math.max(...centers.map(v=>v[1]))/d.h-1e-6)*d.h;
      const target=Math.min(w*.89/(sx*xmax),h*.82/(sy*ymax));
      const single=Math.min(w*.72/sx,h*.72/sy)/(2*d.radius);
      const scale=mix(single,target,zoom);
      ctx.scale(sx*scale,sy*scale);
      ctx.translate(-mix(d.s[0],xmax/2,zoom),-mix(d.s[1],ymax/2,zoom));
      for(const [i,[x,y,a,b,c,e]] of live){
        ctx.save();ctx.translate(x,y);ctx.transform(a,b,c,e,0,0);ctx.translate(-d.s[0],-d.s[1]);
        ctx.clip(outline);
        const col=Math.floor(positions[i][0]+1e-7);
        const phase=cellPhase(spec,d.group.indexOf(marks[i%d.group.length]),col);
        const base=color.alternate&&phase%2?p[4]:p[0];
        ctx.fillStyle=base;ctx.fill(outline);
        ctx.save();ctx.translate(...d.s);ctx.scale(d.radius/100,d.radius/100);
        for(const {n,m,opacity} of art){
          const key=n.id+'|'+(n.local||'');
          if(!paths.has(key))paths.set(key,shapes(n).map(s=>({...s,path:new Path2D(s.path)})));
          ctx.save();ctx.transform(...m);ctx.globalAlpha=opacity;
          for(const {path,slot} of paths.get(key)){
            ctx.fillStyle=layerInk(p,slot,n.ink,phase,base);ctx.fill(path);
          }
          ctx.restore();
        }
        ctx.restore();
        if(tile.line){ctx.strokeStyle=p[3];ctx.lineWidth=tile.line/250;ctx.stroke(outline)}
        ctx.restore();
      }
    }
    ctx.restore();
    if(op==='color'){
      const size=Math.min(w/9,h/7);
      p.forEach((c,i)=>{
        ctx.save();ctx.translate(w/2+(i-2)*size,h*.88);ctx.scale(1,ease(t*2-i*.23));
        ctx.fillStyle=c;ctx.fillRect(-size/2,0,size,size*.42);
        ctx.strokeStyle='#ffffffaa';ctx.strokeRect(-size/2,0,size,size*.42);ctx.restore();
      });
    }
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
    active=host.querySelector('[data-preview="'+id+'"]')||host.querySelector('[data-members~="'+id+'"]');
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
