import {lineIcon} from './line-icons.js';
const icons={region:'map',division:'map',ethnic:'users-group',category:'hanger',topic:'archive',book:'book-2',style:'nodes',component:'hanger',institutions:'building-arch',websites:'globe',calendar:'calendar',image:'images',pattern:'motifs'};
const tones={style:282,ethnic:335,region:155,topic:38,category:195,pattern:16};
function svg(tag,attrs={}){
  const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);
  return n;
}
export function wall(plane,model,bounds,{round,tint,label,choose,center,scale}){
  const {root,nodes}=model;
  const classic=bounds.layout==='经典';
  const paper=svg('svg',{'aria-hidden':true,class:'kg-arrows'});
  const caption=document.createElement('span');
  caption.className='kg-caption';
  plane.replaceChildren(paper,caption);
  const links=bounds.links.filter(e=>!e.contact).map(e=>{
    const g=svg('g'),line=svg('line'),head=svg('path',{d:'M0 0L-8 -3L-6 0L-8 3Z'}),text=svg('text');
    text.textContent=e.label.length>8?e.label.slice(0,7)+'…':e.label;
    g.append(line,head,text);paper.append(g);
    return {...e,g,line,head,text};
  });
  let pinned,active,frame;
  function paint(){
    for(const n of nodes){
      n.b.style.transform='translate('+n.px+'px,'+n.py+'px) translate(-50%,-50%) scale('+n.mag+')';
    }
    const k=1/scale();
    const labels=[],lines=[];
    for(const {from:a,to:b,line,g,head,text,label:verb} of links){
      if(g.style.opacity==='0')continue;
      const angle=Math.atan2(b.py-a.py,b.px-a.px),u=Math.cos(angle),v=Math.sin(angle);
      const gap=n=>{
        const img=n.b.firstElementChild;
        if(!img?.naturalWidth||n.b.classList.contains('crop'))return n.r*n.mag*(n.cover?1:.56)+3*k;
        const ratio=img.naturalWidth/img.naturalHeight;
        const w=Math.min(1,ratio),h=Math.min(1,1/ratio);
        return n.r*n.mag*Math.min(w/Math.abs(u),h/Math.abs(v),1.08)+4*k;
      };
      let start=gap(a),end=gap(b);
      const d=Math.hypot(b.px-a.px,b.py-a.py);
      const l=Math.min(d*.81,Math.max((Math.min(verb.length,5)*10+9)*k,d-start-end));
      start=Math.max(0,Math.min(start,(d-l)*start/(start+end)));
      const x=a.px+u*start,y=a.py+v*start;
      g.setAttribute('transform','translate('+x+' '+y+') rotate('+angle*180/Math.PI+')');
      line.setAttribute('x2',l);
      head.setAttribute('transform','translate('+l+' 0) scale('+k+')');
      lines.push({x,y,u,v,l});
      const half=5*Math.min(verb.length,8)*k;
      let best=Infinity,h,side;
      for(const sign of [u<0?1:-1,u<0?-1:1])for(const t of [.5,.34,.66]){
        const s=7*k*sign,along=(l-6*k)*t;
        const X=x+u*along-v*s,Y=y+v*along+u*s;
        let cost=Math.abs(t-.5);
        for(const p of labels)if(Math.abs(X-p.x)<p.w+half&&Math.abs(Y-p.y)<14*k)cost+=10;
        for(const q of nodes)if(Math.hypot(X-q.px,Y-q.py)<q.r*.88+half*.6)cost+=4;
        if(cost<best){h=along;side=s;best=cost}
      }
      labels.push({x:x+u*h-v*side,y:y+v*h+u*side,w:half});
      text.setAttribute('transform','translate('+h+' '+side+') rotate('+(u<0?180:0)+') scale('+k+')');
    }
    if(active){
      const pad=(caption.offsetWidth/2+5)*k,height=(caption.offsetHeight/2+1)*k;
      let best=Infinity;
      for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0],[1,-1],[-1,1]]){
        const r=active.r*active.mag;
        const x=Math.max(bounds.cx-bounds.width/2+pad,Math.min(bounds.cx+bounds.width/2-pad,active.px+dx*(r+pad)));
        const y=Math.max(bounds.cy-bounds.height/2+height,Math.min(bounds.cy+bounds.height/2-height,active.py+dy*(r+height)));
        let cost=0;
        for(const q of nodes)if(Math.abs(x-q.px)<q.r*.9+pad&&Math.abs(y-q.py)<q.r*.9+height)cost+=8;
        for(const p of labels)if(Math.abs(x-p.x)<pad+p.w&&Math.abs(y-p.y)<height+8*k)cost+=5;
        for(const line of lines){
          const X=x-line.x,Y=y-line.y,t=Math.max(0,Math.min(line.l,X*line.u+Y*line.v));
          if(Math.abs(X-t*line.u)<pad&&Math.abs(Y-t*line.v)<height)cost+=2;
        }
        if(cost<best){best=cost;caption.style.left=x+'px';caption.style.top=y+'px'}
      }
      caption.style.setProperty('--label-scale',k);
    }
  }
  function focus(n){
    if(active===n)return;
    active=n;
    const bright=new Set([root,n]);
    for(const {from:a,to:b,g,tree} of links){
      const on=a===n||b===n,central=a===root||b===root;
      if(on){bright.add(a);bright.add(b)}
      g.classList.toggle('hot',on);
      g.style.opacity=on?'1':central?'.85':!classic||!tree?'0':n?'.14':'.78';
      if(on)paper.append(g);
    }
    caption.textContent=n?label(n):'';
    caption.classList.toggle('raised',!!n);
    for(const q of nodes){
      q.b.style.opacity=n&&!bright.has(q)?'.34':'1';
      q.b.style.zIndex=q===n?'3':q===root?'2':'1';
      q.tx=q.x;q.ty=q.y;q.target=q===n&&q!==root?1.08:1;
      if(n&&q!==n&&q!==root){
        const dx=q.x-n.x,dy=q.y-n.y,d=Math.hypot(dx,dy)||1;
        const push=Math.max(0,q.r+n.r*1.08+2-d)/d;
        q.tx+=dx*push;q.ty+=dy*push;
      }
      q.initial=[q.px,q.py,q.mag];
    }
    cancelAnimationFrame(frame);
    const start=performance.now(),immediate=matchMedia('(prefers-reduced-motion: reduce)').matches;
    function tick(t){
      const rest=immediate?0:(1-Math.min(1,(t-start)/170))**3;
      for(const q of nodes){
        q.px=q.tx+(q.initial[0]-q.tx)*rest;q.py=q.ty+(q.initial[1]-q.ty)*rest;q.mag=q.target+(q.initial[2]-q.target)*rest;
      }
      paint();
      if(rest)frame=requestAnimationFrame(tick);
    }
    tick(start);
  }
  for(const n of nodes){
    const b=document.createElement('button');
    b.type='button';b.className='kg-art';b.setAttribute('aria-label',label(n));
    n.b=b;n.px=n.x;n.py=n.y;n.mag=1;
    b.style.width=b.style.height=n.r*2+'px';
    const exempt=n.kind==='book'||n.kind==='books'||['model','logo'].includes(n.art);
    const fallback=()=>{b.innerHTML=lineIcon(icons[n.kind]||'files')};
    if(n.cover){
      const img=document.createElement('img');
      img.alt='';img.draggable=false;img.onerror=fallback;
      img.onload=()=>{if(b.isConnected)paint()};
      img.src=n.cover;
      if(!exempt&&round)b.classList.add('crop');
      if(!exempt&&tint)img.style.filter='grayscale(1) sepia(.95) saturate(2) hue-rotate('+((tones[n.art||n.kind]??205)-40)+'deg)';
      b.append(img);
    }else fallback();
    b.onpointerenter=e=>{if(e.pointerType!=='touch')focus(n)};
    b.onpointerleave=()=>focus(pinned||null);
    b.onfocus=()=>{if(b.matches(':focus-visible'))focus(n)};
    b.onblur=()=>focus(pinned||null);
    b.onclick=()=>{pinned=pinned===n?null:n;choose(pinned||root);focus(pinned)};
    b.ondblclick=()=>center(n);
    plane.append(b);
  }
  focus(null);
  return {paint,clear(){pinned=null;focus(null);choose(root)}};
}
