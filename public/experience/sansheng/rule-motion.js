import {cats,catCopies,printLayers} from './collection.js';
import {domain,point,ruleProgram} from './symmetry.js';

const labels={across:'横向平移',down:'纵向平移',slide:'沿轴平移',offset:'错位平移'};
const programs=new Map();
const ease=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
function program(id){
  if(programs.has(id))return programs.get(id);
  const {s,radius}=domain(id),{marks,steps}=ruleProgram(id);
  const centers=marks.map(m=>point(m,s));
  const bounds=axis=>{
    const coords=centers.map(p=>p[axis]),lo=Math.min(...coords),hi=Math.max(...coords);
    return [(hi+lo)/2,hi-lo+2*radius];
  };
  const [cx,w]=bounds(0),[cy,h]=bounds(1);
  const sx=148/w,sy=100/h,r=Math.min(.21,radius*Math.min(sx,sy)/90);
  function pose(m){
    const [x,y]=point(m,s);
    return [90+(x-cx)*sx,60+(y-cy)*sy,...m.slice(0,4)];
  }
  const poses=marks.map(pose);
  for(const step of steps){
    step.label=labels[step.op]||'旋转 '+Math.round(step.angle*180/Math.PI)+'°';
    for(const pair of step.copies){
      const mid=pair.mid&&pose(pair.mid);
      pair.start=pair.replace?mid:poses[pair.from];
      pair.end=pair.replace?poses[pair.to]:mid||poses[pair.to];
    }
    if(step.op==='reflect'){
      const {start:a,end:b}=step.copies[0];
      step.label=Math.abs(b[2]*a[2]+b[4]*a[4])<.01?'斜轴镜映':
        b[2]*a[2]+b[4]*a[4]<0?'左右镜映':'上下镜映';
    }
  }
  // In hexagonal lattices a complete rosette straddles several rectangular
  // cells. Build it around one pivot before showing the wrapped neighbours.
  const initial=poses.slice();
  if(/^p[36]/.test(id)){
    const count=id.startsWith('p6')?6:3;
    for(let i=0;i<count;i++){
      const m=marks[i],x=m[0]*s[0]+m[2]*s[1],y=m[1]*s[0]+m[3]*s[1];
      initial[i]=[90+x*100,60+y*100,...m.slice(0,4)];
      if(i){
        const pair=steps[i-1].copies[0];
        pair.start=initial[i-1];pair.end=initial[i];
      }
    }
    const offset=steps[count-1];
    for(const pair of offset.copies)pair.start=initial[pair.from];
    for(let i=0;i<count;i++)offset.copies.push({start:initial[i],end:poses[i],to:i});
  }
  const result={poses,initial,steps,r};
  programs.set(id,result);
  return result;
}
function transform([x,y,a,b,c,d],r){
  return `translate(${x} ${y}) matrix(${a} ${b} ${c} ${d} 0 0) scale(${r})`;
}
export function ruleArtwork(id,path){
  const {poses,r}=program(id);
  // Keep each cat's tone through mirrors, glides and hover resets.
  // Neighbours in the finished lattice need not be consecutive copies.
  const tones=[];
  const art=poses.map((p,i)=>{
    const contrast=t=>Math.min(...tones.map((other,j)=>
      Math.hypot(p[0]-poses[j][0],p[1]-poses[j][1])*(.24+Math.abs(t-other))));
    const tone=[1,.42,.72,.56].reduce((best,t)=>contrast(t)>contrast(best)?t:best);
    tones.push(tone);
    return `<path fill-opacity="${tone}" transform="${transform(p,r)}" d="${path}"/>`;
  }).join('');
  return `<svg data-rule-art="${id}" viewBox="0 0 180 120" fill="currentColor" fill-rule="evenodd" aria-hidden="true">${art}</svg>`;
}
export function interpolate(start,end,t,angle){
  // A mirror passes edge-on halfway. Rotations must retain their area.
  if(!angle)return start.map((v,i)=>mix(v,end[i],t));
  const [x,y,a,b,c,d]=start,dx=end[0]-x,dy=end[1]-y;
  const k=.5/Math.tan(angle/2),u=dx/2-k*dy,v=dy/2+k*dx;
  const C=Math.cos(angle*t),S=Math.sin(angle*t);
  return [x+u-C*u+S*v,y+v-S*u-C*v,C*a-S*b,S*a+C*b,C*c-S*d,S*c+C*d];
}
export function ruleSteps(id){
  return ['原型',...program(id).steps.map(step=>step.label)];
}

export function playRule(svg,announce){
  const {poses,initial,steps,r}=program(svg.dataset.ruleArt);
  const mono=[...svg.children];
  const paths=mono.map((_,i)=>{
    const g=document.createElementNS(svg.namespaceURI,'g');
    const [x,y]=poses[i];
    const row=poses.filter(p=>Math.abs(p[1]-y)<.01);
    const column=row.filter(p=>p[0]<x-.01).length;
    const index=i===0?0:row.length>1&&poses.some(p=>Math.abs(p[1]-y)>.01)
      ?column%2+(y>60?2:0):i%4;
    const local=catCopies[index].local;
    for(const {slot,path} of printLayers({kind:'cat',local})){
      const el=document.createElementNS(svg.namespaceURI,'path');
      el.setAttribute('d',path);el.setAttribute('fill',cats.palette[local[slot]]);
      g.append(el);
    }
    return g;
  });
  svg.replaceChildren(...paths);
  svg.style.backgroundColor=cats.palette[0];
  const draw=(i,p)=>paths[i].setAttribute('transform',transform(p,r));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame=0,last=-1;
  function finish(){
    cancelAnimationFrame(frame);
    svg.setAttribute('viewBox','0 0 180 120');
    paths.forEach((path,i)=>{
      draw(i,poses[i]);path.removeAttribute('visibility');
    });
  }
  function reset(){
    cancelAnimationFrame(frame);
    svg.setAttribute('viewBox','0 0 180 120');
    svg.replaceChildren(...mono);svg.style.removeProperty('background-color');
  }
  if(reduced){finish();return reset}
  draw(0,initial[0]);
  paths.slice(1).forEach(path=>path.setAttribute('visibility','hidden'));
  const start=performance.now(),duration=steps.length>5?425:620;
  function tick(now){
    if(!svg.isConnected)return;
    if(now-start<320){
      const [x,y]=initial[0],zoom=Math.min(5,.31/r);
      svg.setAttribute('viewBox',`${x-90/zoom} ${y-60/zoom} ${180/zoom} ${120/zoom}`);
      announce(0);frame=requestAnimationFrame(tick);return;
    }
    const time=(now-start-320)/duration,index=Math.floor(time);
    // Apply skipped steps too if the browser missed a frame.
    while(last<index&&last<steps.length){
      if(last>=0)for(const pair of steps[last].copies){
        draw(pair.to,pair.end);
      }
      last++;
      if(last===steps.length)break;
      for(const pair of steps[last].copies){
        paths[pair.to].removeAttribute('visibility');
      }
    }
    if(index>=steps.length){finish();announce(steps.length+1);return}
    const t=ease(Math.min(1,(time-index)/.84));
    const step=steps[index];
    const zoom=mix(Math.min(5,.31/r),1,ease(Math.min(1,time*1.6)));
    const [x,y]=initial[0];
    svg.setAttribute('viewBox',`${(x-90/zoom)*ease(1-Math.min(1,time*1.6))} ${(y-60/zoom)*ease(1-Math.min(1,time*1.6))} ${180/zoom} ${120/zoom}`);
    for(const pair of step.copies)draw(pair.to,interpolate(pair.start,pair.end,t,step.angle));
    announce(time===0?0:index+1);
    frame=requestAnimationFrame(tick);
  }
  tick(start);
  return reset;
}
