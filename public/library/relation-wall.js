import {annotateSector} from './relation-groups.js';
import {ringDrag} from './relation-turn.js';
import {sectorColor} from './relation-layout.js';
import {subordinate} from './relation-art.js';
import {motion} from './relation-motion.js';
import {lineIcon} from './line-icons.js';
import {regionInfo} from './relation-region.js';
import {silhouette,landSilhouette,outlinePoint,clearance} from './relation-outline.js';
const icons={overview:'affiliate',ethnic:'users',category:'category',topic:'archive',book:'book-2',style:'hierarchy',component:'hanger',ensemble:'shirt',institutions:'building-arch',exhibitions:'photo',websites:'world',calendar:'calendar',image:'photo',pattern:'rosette',heritage:'library'};
// Bound the cache so revisiting a branch does not require rasterizing
// its geography again, even after the node itself has left the DOM.
const glyphs=new Map();
const packs=new Map();
function thumbnail([file,index]){
  if(!packs.has(file)){
    if(packs.size>=20)packs.delete(packs.keys().next().value);
    packs.set(file,fetch(file).then(response=>response.json()).catch(()=>{packs.delete(file);return []}));
  }
  return packs.get(file).then(rows=>Array.isArray(rows)&&rows[index]?'data:image/webp;base64,'+rows[index]:null);
}
const tones={style:282,ethnic:335,region:155,topic:38,category:195,pattern:16};
// Lift black ink before tinting, preserving the alpha of each plate.
const inkFilter='brightness(0) invert(43%) sepia(52%) saturate(490%) hue-rotate(319deg) brightness(89%)';
function svg(tag,attrs={}){
  const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);
  return n;
}
export function wall(plane,model,bounds,{round,tint,label,choose,center,scale,toggle,before,clicked,forces}){
  const {root,nodes}=model;
  const previousButtons=new Map();
  if(before)for(const [href,old] of before)previousButtons.set(href,old.node.b);
  const entering=document.createDocumentFragment();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const parents=new Map(nodes.flatMap(n=>n.children.map(c=>[c,n])));
  let stopped=false,transition=!!before&&!reduced;
  const paper=svg('svg',{'aria-hidden':true,class:'kg-arrows'});
  const foreground=svg('svg',{'aria-hidden':true,class:'kg-arrows kg-emphasis'});
  const captions=new Map();
  if(before){
    for(const el of plane.querySelectorAll(':scope > :is(svg,.kg-caption,.kg-exiting)'))el.remove();
  }else plane.replaceChildren();
  const sectors=bounds.sectors||[],shared=new Map();
  const names=svg('svg',{'aria-hidden':true,class:'kg-groups'});
  const washes=svg('svg',{'aria-hidden':true,class:'kg-sectors'});

  const fan=bounds.layout==='扇形';
  const ribs=sectors.filter(s=>!fan&&!s.unpainted).map(sector=>{
    const {hub,members,start,outer,inward,label}=sector;
    const point=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
    const strips=sector.bands||[sector];
    const pitch=bounds.layout==='圆环'&&bounds.ringPitch;
    const path=strips.flatMap(band=>{
      if(!pitch)return [band];
      const count=Math.max(1,Math.round((band.outer-band.inner)/pitch));
      const gap=pitch*.035;
      return Array.from({length:count},(_,i)=>({...band,inner:band.inner+i*pitch+gap,outer:band.inner+(i+1)*pitch-gap}));
    }).map(({inner,outer,start,span})=>{
      const arc=(r,forward)=>'A'+r+' '+r+' 0 '+Number(span>Math.PI)+' '+Number(forward)+' '+point(r,forward?start+span:start);
      return 'M'+point(inner,start)+'L'+point(outer,start)+arc(outer,true)+'L'+point(inner,start+span)+arc(inner,false)+'Z';
    }).join(' ');
    const wash=svg('path',{d:path});
    wash.style.fill=sectorColor(sector);
    washes.append(wash);
    const rib=!!pitch&&(sector.concentric||hub===root);
    const annotate=rib?annotateSector(svg,names,sector,root,pitch,sectorColor(sector)):null;
    const tip={r:0,mag:1};
    for(const n of members)shared.set(n,sector);
    const reach=subordinate(label)?sector.inner+Math.min(12,(outer-sector.inner)*.2):outer;
    const [dx,dy]=point(reach,sector.ribAngle??(sector.concentric?start+sector.span/2:start));
    return {from:inward?tip:hub,to:inward?hub:tip,label,sector,tip,dx,dy,wash,rib,annotate,initialAngle:start};
  });
  const links=[...ribs,...bounds.links.filter(e=>!e.contact&&!e.orbit)].map(e=>{
    const member=shared.get(e.from)?.hub===e.to?e.from:shared.get(e.to)?.hub===e.from?e.to:null;
    if(member)return {...e,member};
    return createLink(e);
  });
  function createLink(e){
    const g=svg('g'),arrow=svg('path'),text=svg('text');
    if(e.rib){g.classList.add("kg-rib");text.style.color=sectorColor(e.sector)}
    text.textContent=e.label.length>8?e.label.slice(0,7)+'…':e.label;
    const curved=fan&&e.tree;
    const shaft=svg(curved?'path':'line',{stroke:'currentColor'});
    if(curved)shaft.style.fill='none';
    // arrowFor suppresses the verb for parent-child and directory links.
    const dashed=subordinate(e.label);
    g.append(shaft,arrow);if(e.label)g.append(text);paper.append(g);
    return {...e,g,shaft,dashed,arrow,text,curved};
  }
  plane.prepend(washes,paper,names,foreground);
  let pinned,active,frame,lastScale,mapFrame,imageFrame;
  const pendingMaps=[],readyMaps=[];
  function queueMaps(){
    if(!mapFrame&&!stopped)mapFrame=requestAnimationFrame(addMaps);
  }
  function addMaps(){
    mapFrame=0;
    if(stopped||!plane.isConnected)return;
    // A resolved map layer may release dozens of promises at once.
    // Start only a few projections and batch SVG layout reads per frame.
    for(const {n,shape} of pendingMaps.splice(0,5)){
      const cached=glyphs.get(n.href);
      if(cached){readyMaps.push({n,...cached});continue}
      shape().then(d=>{
        if(d&&!stopped){readyMaps.push({n,d});queueMaps()}
      }).catch(()=>{});
    }
    const batch=readyMaps.splice(0,5);
    for(const item of batch){
      const map=svg('svg',{'aria-hidden':true,class:'kg-land'});
      item.path=svg('path',{d:item.d,'fill-rule':'evenodd'});
      map.append(item.path);item.n.word.prepend(map);item.n.land=map;
    }
    for(const item of batch)item.box??=item.path.getBBox();
    for(const {n,d,box,outline} of batch){
      const {x,y,width,height}=box;
      if(!width||!height){n.land.remove();n.land=null;continue}
      n.land.setAttribute('viewBox',[x,y,width,height].join(' '));
      n.landOutline=outline||landSilhouette(d,box);
      if(glyphs.size>=180)glyphs.delete(glyphs.keys().next().value);
      glyphs.set(n.href,{d,box,outline:n.landOutline});
    }
    if(batch.length){measureWords(batch.map(item=>item.n));wake()}
    if(pendingMaps.length||readyMaps.length)queueMaps();
  }
  function schedulePaint(){
    if(!imageFrame)imageFrame=requestAnimationFrame(()=>{imageFrame=0;paint()});
  }
  function measureWords(words=nodes){
    lastScale=scale();
    // Geography directories and individual places render the same map glyph.
    const displayKind=n=>n.region?'place':n.kind;
    const compactKinds=new Set(nodes.filter(n=>n.compact).map(displayKind));
    for(const n of words)if(n.word){
      const compact=compactKinds.has(displayKind(n));
      const font=Math.min(Math.max(8,19*lastScale),compact?Math.min(11,Math.max(10,11*lastScale)):Math.min(16,Math.max(11,18*lastScale)));
      const dense=bounds.reflow&&bounds.ringPitch*lastScale<54&&n!==root;
      n.word.classList.toggle('kg-condensed',!!dense);
      n.word.style.fontSize=font/lastScale+'px';
      n.word.style.maxWidth=dense?'3.1em':n.narrow&&bounds.layout!=='经典'?'5.8em':compact?'7.6em':n.catalog?(n.narrow?'9.6em':'15em'):Math.max(n.r*2,7.4*font/lastScale)+'px';
    }
    for(const n of words)if(n.word){
      const unit=compactKinds.has(displayKind(n))?parseFloat(n.word.style.fontSize)/10:1/lastScale;
      // The right tab is outside the label's width and wrapping limit.
      // Reserve its footprint while keeping the label on the node anchor.
      n.tabWidth=!n.region&&(n!==root||n.manualGroup||n.manualLinks)&&n.expandable?parseFloat(getComputedStyle(n.word,'::after').width)||0:0;
      n.textWidth=Math.max(n.word.offsetWidth,n.land?.clientWidth||0)+n.tabWidth+(n.region&&n.expandable?13*unit:0);
      n.textHeight=Math.max(n.word.offsetHeight,n.land?.clientHeight||0);
      if(n.land){
        const {width,height}=n.land.viewBox.baseVal;
        n.landRadius=Math.min(n.land.clientWidth/width,n.land.clientHeight/height)*Math.max(width,height)/2;
        n.landMask=n.landRadius?n.landOutline:null;
      }
      if(n.tabWidth)n.shift=n.tabWidth/2;
      if(n.align){
        n.shift=n.align*(n.textWidth/2-(n.narrow?95:68));
      }
      n.measureUnit=unit;
    }
    // Read all text metrics before changing any button dimensions.
    for(const n of words)if(n.word){
      const unit=n.measureUnit;
      if(compactKinds.has(displayKind(n))&&n.region){
        n.b.style.setProperty('--place-toggle',13*unit+'px');
      }
      if(!n.region||n.geoHref||n.compact){
        n.b.style.width=n.textWidth+12*unit+'px';
        n.b.style.height=n.textHeight+5*unit+'px';
      }
    }
  }
  function paint(){
    if(stopped)return;
    if(lastScale!==scale()){
      measureWords();
      if(active!==undefined&&!reduced&&!frame)wake();
    }
    for(const n of nodes){
      const left=n.px+(n.shift||0);
      if(n.lastX===left&&n.lastY===n.py&&n.lastMag===n.mag)continue;
      n.lastX=left;n.lastY=n.py;n.lastMag=n.mag;
      n.b.style.transform='translate('+left+'px,'+n.py+'px) translate(-50%,-50%) scale('+n.mag+')';
    }
    const k=1/scale();
    const labels=[],lines=[];
    for(const {from:a,to:b,shaft,dashed,arrow,g,text,member,sector,tip:endpoint,dx,dy,wash,rib,annotate,initialAngle,curved} of links){
      if(!g)continue;
      if(member&&active!==member){g.style.visibility='hidden';continue}
      if(sector){
        const hub=sector.concentric?root:sector.hub;
        // A dragged hub temporarily leaves its reserved footprint.
        const x=sector.packed?hub.x:hub.px,y=sector.packed?hub.y:hub.py;
        const turn=sector.start-initialAngle;
        annotate?.(x,y,turn,scale());
        wash.setAttribute('transform','translate('+x+' '+y+') rotate('+turn*180/Math.PI+')');
        endpoint.px=x+dx*Math.cos(turn)-dy*Math.sin(turn);
        endpoint.py=y+dx*Math.sin(turn)+dy*Math.cos(turn);
      }
      const A=outlinePoint(a),B=outlinePoint(b);
      // Align the incoming edge with the inner end of a menu label.
      // A centre-to-centre ray would pass through its closer siblings.
      if(b.align&&!b.landMask)B.x+=b.shift-b.align*b.textWidth*b.mag/2;
      const angle=Math.atan2(B.y-A.y,B.x-A.x),u=Math.cos(angle),v=Math.sin(angle);
      const start=clearance(a,u,v)+(a.landMask?.5:2)*k;
      const end=(b.align&&!b.landMask?0:clearance(b,-u,-v))+(b.landMask?.5:2)*k;
      const l=Math.hypot(B.x-A.x,B.y-A.y)-start-end;
      g.style.visibility=l>2*k?'visible':'hidden';
      if(l<=2*k)continue;
      const x=A.x+u*start,y=A.y+v*start;
      g.setAttribute('transform','translate('+x+' '+y+') rotate('+angle*180/Math.PI+')');
      const hot=g.classList.contains('hot');
      const t=(hot?.65:.43)*k,tip=Math.min(6*k,l*.46),wing=tip*.41;
      lines.push({x,y,u,v,l});
      const length=hot?l-tip:l;
      const trunk=curved&&bounds.crown&&(a===root||b===root);
      if(curved){
        // Leave the stem upright, then flatten the branch towards its leaf.
        // Reverse the bend when the relationship points back to the stem.
        const bend=(parents.get(a)===b?1:-1)*Math.min(58*k,length*.42)*u;
        if(trunk){
          // Run the trunk up the clear centre before turning out to a bough.
          const dx=length*u,dy=length*v;
          const turn=a===root?.06:.94;
          const h1=dx*turn,h2=dy*(1-turn);
          shaft.setAttribute('d',`M0 0C${u*h1+v*dy*.42} ${u*dy*.42-v*h1} ${u*h1+v*h2} ${u*h2-v*h1} ${length} 0`);
        }else shaft.setAttribute('d',`M0 0C${length*.26} ${bend} ${length*.54} 0 ${length} 0`);
      }else shaft.setAttribute('x2',length);
      shaft.setAttribute('stroke-width',trunk?3.6*t:2*t);
      if(dashed)shaft.setAttribute('stroke-dasharray',3*k+' '+2*k);
      arrow.setAttribute('d',hot?`M${l-tip} ${-wing}L${l} 0L${l-tip} ${wing}Z`:'');
      if(!hot&&!rib)continue;
      if(rib){
        // The connecting line can originate off-centre. Set the label
        // against the radial edge of the painted row, in its own frame.
        const band=sector.bands?.[0]||sector;
        const pitch=bounds.ringPitch;
        const outer=band.inner+Math.min(pitch,band.outer-band.inner);
        const room=(outer-band.inner)/k-12;
        const short=sector.label.replace(/^(相关|关联)/,'');
        const name=room>=10*sector.label.length?sector.label:short;
        const half=5*name.length*k;
        const radius=outer-half-6*k;
        const delta=Math.asin(Math.min(1,8*k/Math.max(1,radius-half)));
        const a=band.start+delta;
        const X=root.x+radius*Math.cos(a),Y=root.y+radius*Math.sin(a);
        const flip=Math.cos(a)<0?180:0;
        if(text.textContent!==name)text.textContent=name;
        text.style.display=(!bounds.reflow||bounds.ringPitch*scale()>=54)&&room>=name.length*10&&band.span>=2*delta?'':'none';
        text.setAttribute('transform','translate('+((X-x)*u+(Y-y)*v)+' '+((Y-y)*u-(X-x)*v)+') rotate('+((a-angle)*180/Math.PI+flip)+') scale('+k+')');
        if(!text.style.display)labels.push({x:X,y:Y,w:half});
        continue;
      }
      const verb=text.textContent;
      if(!verb)continue;
      const half=5*Math.min(verb.length,8)*k;
      let best=Infinity,h,side;
      const positions=[.5,.34,.66].map(t=>(l-tip)*t);
      const sideSign=u<0?1:-1;
      for(const offset of [7,-7])for(const along of positions){
        const s=offset*k*sideSign;
        const X=x+u*along-v*s,Y=y+v*along+u*s;
        let cost=Math.abs(along-positions[0])/l;
        for(const p of labels)if(Math.abs(X-p.x)<p.w+half&&Math.abs(Y-p.y)<14*k)cost+=10;
        for(const q of nodes){
          const w=q.textWidth/2||q.r*.88,h=q.textHeight/2||q.r*.88;
          const overlapX=w*q.mag+half*Math.abs(u)+6*k-Math.abs(X-q.px-(q.shift||0));
          const overlapY=h*q.mag+half*Math.abs(v)+6*k-Math.abs(Y-q.py);
          if(overlapX>0&&overlapY>0)cost+=6+Math.min(overlapX,overlapY)/k;
        }
        if(cost<best){h=along;side=s;best=cost}
      }
      labels.push({x:x+u*h-v*side,y:y+v*h+u*side,w:half});
      text.setAttribute('transform','translate('+h+' '+side+') rotate('+(u<0?180:0)+') scale('+k+')');
    }
    // Batch layout reads and give the hovered node first choice.
    for(const item of captions.values()){
      item.width??=item.caption.offsetWidth/2+5;
      item.height??=item.caption.offsetHeight/2+1;
    }
    const placed=[];
    for(const [owner,{caption,width,height:h}] of captions){
      const pad=width*k,height=h*k;
      let left,top;
      let best=Infinity;
      for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0],[1,-1],[-1,1]]){
        const r=owner.r*owner.mag;
        const x=Math.max(bounds.cx-bounds.width/2+pad,Math.min(bounds.cx+bounds.width/2-pad,owner.px+dx*(r+pad)));
        const y=Math.max(bounds.cy-bounds.height/2+height,Math.min(bounds.cy+bounds.height/2-height,owner.py+dy*(r+height)));
        let cost=0;
        for(const q of nodes)if(Math.abs(x-q.px)<q.r*.9+pad&&Math.abs(y-q.py)<q.r*.9+height)cost+=8;
        for(const p of labels)if(Math.abs(x-p.x)<pad+p.w&&Math.abs(y-p.y)<height+8*k)cost+=5;
        for(const line of lines){
          const X=x-line.x,Y=y-line.y,t=Math.max(0,Math.min(line.l,X*line.u+Y*line.v));
          if(Math.abs(X-t*line.u)<pad&&Math.abs(Y-t*line.v)<height)cost+=2;
        }
        for(const p of placed)if(Math.abs(x-p.x)<pad+p.pad&&Math.abs(y-p.y)<height+p.height)cost+=100;
        if(cost<best){best=cost;left=x;top=y}
        if(!cost)break;
      }
      placed.push({x:left,y:top,pad,height});
      caption.classList.add('raised');
      caption.style.left=left+'px';caption.style.top=top+'px';
      caption.style.setProperty('--label-scale',k);
    }
  }
  let field=motion(model,bounds,forces),turn;
  let held,remaining=0,lastTime=0;
  let started;
  function tick(now){
    if(stopped||!plane.isConnected)return;
    frame=0;
    const steps=Math.min(3,Math.round((now-lastTime)/16.67));
    if(steps<1&&!transition){frame=requestAnimationFrame(tick);return}
    lastTime=now;
    if(transition){
      started??=now;
      const rest=Math.max(0,1-(now-started)/340)**3;
      for(const n of nodes){
        n.px=n.x+(n.startX-n.x)*rest;
        n.py=n.y+(n.startY-n.y)*rest;
        n.mag=n.target+(n.startMag-n.target)*rest;
      }
      transition=rest>0;
      if(transition){paint();frame=requestAnimationFrame(tick);return}
    }
    let speed=0;
    for(let i=0;i<steps;i++){
      speed=turn?0:field.step();
      for(const n of nodes){
        n.mag+=(n.target-n.mag)*.29;
        speed=Math.max(speed,Math.abs(n.target-n.mag)*10);
      }
    }
    paint();
    if((remaining-=steps)>0&&speed>.025)frame=requestAnimationFrame(tick);
    else transition=false;
  }
  function wake(){
    remaining=120;
    if(reduced){
      if(!held)for(let i=0;i<45;i++)if(field.step()<.025)break;
      for(const n of nodes)n.mag=n.target;
      paint();return;
    }
    if(!frame)frame=requestAnimationFrame(tick);
  }
  function drag(n,x,y){
    if(!held){
      transition=false;
      focus(n);
      held=n;n.b.classList.add('kg-dragging');
      turn=ringDrag(model,bounds,n);
    }
    if(turn)turn(x,y);
    else field.drag(n,x,y);
    paint();wake();
  }
  function release(){
    if(!held)return;
    held.b.classList.remove('kg-dragging');
    if(turn){
      turn=null;
      field=motion(model,bounds,forces);
    }else field.release();
    held=null;focus(pinned||null);wake();
  }
  function focus(n){
    if(stopped||held||active===n)return;
    active=n;
    // Include contact and orbit edges but exclude synthetic sector tips.
    const nearby=new Set();
    if(n){
      nearby.add(n);
      for(const {from,to} of bounds.links){
        if(from===n)nearby.add(to);
        if(to===n)nearby.add(from);
      }
    }
    const bright=new Set(nearby);
    bright.add(root);
    for(const link of links){
      const {from:a,to:b}=link;
      const on=a===n||b===n,central=a===root||b===root;
      if(link.member&&!link.g){
        if(on){bright.add(a);bright.add(b)}
        if(n!==link.member)continue;
        Object.assign(link,createLink(link));
      }
      const {g}=link;
      if(on){bright.add(a);bright.add(b)}
      g.classList.toggle('hot',on);
      g.style.opacity=on||!n?'1':central?'.85':'.48';
      const layer=on?foreground:paper;
      if(g.parentNode!==layer)layer.append(g);
    }
    for(const {caption} of captions.values())caption.remove();
    captions.clear();
    const fragment=document.createDocumentFragment();
    for(const owner of nearby){
      if(owner.word)continue;
      const caption=document.createElement('span');
      caption.className='kg-caption';
      caption.setAttribute('aria-hidden','true');
      caption.textContent=label(owner);
      if(owner===n)caption.style.zIndex='6';
      fragment.append(caption);
      captions.set(owner,{caption});
    }
    plane.append(fragment);
    for(const q of nodes){
      q.b.style.opacity=n&&!bright.has(q)?'.34':'1';
      q.b.style.zIndex=q===n?'4':bright.has(q)?'3':'1';
      q.target=1;
    }
    wake();
  }
  for(const n of nodes){
    const prior=before?.get(n.href)?.node;
    const reuse=prior&&(prior.word&&(!prior.hasShape||prior.land)||
      prior.cover===n.cover&&prior.round===round&&prior.tint===tint&&prior.b.querySelector('img')?.naturalWidth);
    const b=reuse?prior.b:document.createElement('button');
    n.round=round;n.tint=tint;
    if(reuse){
      const img=b.querySelector('img');
      if(img)img.onload=img.onerror=null;
      for(const key of ['word','region','land','landOutline','hasShape','mask','enlarge','icon'])n[key]=prior[key];
      b.classList.remove('kg-dragging');
    }else{
      prior?.b.remove();
      b.type='button';b.className='kg-art';b.setAttribute('aria-label',label(n));
      b.dataset.href=n.href;
    }
    previousButtons.delete(n.href);
    if((n!==root||n.manualGroup||n.manualLinks)&&n.expandable)b.setAttribute('aria-expanded',String(!n.partial&&n.children.some(c=>!c.connector)));
    else b.removeAttribute('aria-expanded');
    n.b=b;n.px=n.x;n.py=n.y;n.mag=1;
    if(transition){
      const old=before.get(n.href),source=old||before.get(parents.get(n)?.href)||before.get(clicked)||before.get(root.href);
      n.px=source.x/scale();n.py=source.y/scale();n.mag=old?old.r/scale()/n.r:.02;
      n.startX=n.px;n.startY=n.py;n.startMag=n.mag;

    }
    b.style.width=b.style.height=n.r*2+'px';
    if(!reuse){
      if(round&&(n.kind==='style'||n.art==='style'))b.classList.add('style-disc');
      const exempt=!!n.sticker||['book','books','stamp','stampSeries'].includes(n.kind)||['model','logo'].includes(n.art);
      const fallback=()=>{
        n.icon=true;
        const icon=document.createElement('img');
        icon.alt='';icon.className='kg-symbol';
        icon.src='/library/icons/tabler/'+(icons[n.kind]||'file')+'.svg';
        b.replaceChildren(icon);
        if(b.isConnected)paint();
      };
      const title=n.members?n.title:label(n);
      const region=regionInfo(n,title);
      if(n.kind==='ethnic'||region||n.kind==='directory'&&n.catalog){
        const word=document.createElement('span');
        word.className='kg-ethnonym';
        const names=region?.lines||[title,...(n.alternateNames||[])];
        for(const [i,name] of names.entries()){
          const line=document.createElement(i?'small':'span');
          if(/\p{Script=Han}/u.test(name))line.lang='zh';
          line.dir='auto';line.textContent=name;
          word.append(line);
        }
        if(n.tabIcon){
          word.classList.add('kg-tab');
          word.insertAdjacentHTML('afterbegin',lineIcon(n.tabIcon));
        }
        b.setAttribute('aria-label',names.join(' · '));
        if(region?.reference)b.setAttribute('aria-description','行政区参照 · '+region.reference.label);
        b.append(word);n.word=word;
        b.classList.add('kg-word');
        n.region=!!region;
        b.classList.add(region?'kg-place':n.kind==='ethnic'?'kg-people':'kg-directory');
        if(region?.level!=null)b.dataset.placeLevel=region.level;
        if(region?.ethnographic)b.classList.add('kg-ethnographic');
        if(region?.shape){
          n.hasShape=true;
          pendingMaps.push({n,shape:region.shape});
        }
      }else if(n.plate){
        const {cols,rows,i}=n.plate;
        const swatch=document.createElement('span');
        swatch.className='kg-plate';
        swatch.style.backgroundImage='url("'+n.cover+'")';
        swatch.style.backgroundSize=cols*100+'% '+rows*100+'%';
        swatch.style.backgroundPosition=(i%cols)/Math.max(1,cols-1)*100+'% '+Math.floor(i/cols)/Math.max(1,rows-1)*100+'%';
        if(round)swatch.style.borderRadius='50%';
        if(tint)swatch.style.filter=inkFilter;
        b.append(swatch);
      }else if(n.cover){
        const img=document.createElement('img');
        img.alt='';img.draggable=false;img.decoding='async';img.onerror=fallback;
        img.onload=()=>{
          if(!b.isConnected||stopped)return;
          if(!b.classList.contains('crop')){n.mask=silhouette(img);schedulePaint()}
        };
        if(n.sticker){
          const source=new Image();
          source.onerror=fallback;
          source.onload=async()=>{
            const {tile}=await import('./stickers/paint.js');
            if(stopped||!img.isConnected)return;
            const surface=document.createElement('canvas');
            tile(surface,source,n.sticker,10,false,n.scanSize);
            img.src=surface.toDataURL();
          };
          source.src=n.cover;
        }else if(n.preview&&nodes.length>=16&&n!==root){
          thumbnail(n.preview).then(src=>{
            if(stopped||!img.isConnected)return;
            if(src)img.onerror=()=>{img.onerror=fallback;img.src=n.cover};
            img.src=src||n.cover;
          });
        }else img.src=n.cover;
        if(!exempt&&round){
          b.classList.add('crop');
        }
        if(!exempt&&tint)img.style.filter=n.inkPattern?inkFilter:
          'grayscale(1) '+(n.kind==='pattern'?'invert(.22) ':'')+'sepia(.95) saturate(2) hue-rotate('+((tones[n.art||n.kind]??205)-40)+'deg)';
        b.append(img);
      }else fallback();
      entering.append(b);
    }
    b.onpointerenter=e=>{if(e.pointerType!=='touch')focus(n)};
    b.onpointerleave=()=>focus(pinned||null);
    b.onfocus=()=>{if(b.matches(':focus-visible'))focus(n)};
    b.onblur=()=>focus(pinned||null);
    b.onclick=()=>{if((n!==root||n.manualGroup||n.manualLinks)&&n.expandable&&toggle(n))return;pinned=pinned===n?null:n;choose(pinned||root);focus(pinned)};
    if(!n.expandable)b.ondblclick=()=>center(n);

  }
  plane.append(entering);
  if(previousButtons.size){
    // One composited shrink for the departing branch. Keep its existing
    // images and transforms instead of cloning and animating each button.
    const dest=nodes.find(n=>n.href===clicked)||root;
    const group=document.createElement('div');
    group.className='kg-exiting';group.inert=true;
    for(const b of previousButtons.values()){
      if(!transition){b.remove();continue}
      b.removeAttribute('data-href');
      b.onpointerenter=b.onpointerleave=b.onfocus=b.onblur=b.onclick=b.ondblclick=null;
      group.append(b);
    }
    if(transition){
      group.style.transformOrigin=dest.x+'px '+dest.y+'px';
      plane.append(group);
      const fade=group.animate([{transform:'scale(1)',opacity:1},{transform:'scale(.04)',opacity:0}],
        {duration:220,easing:'ease-out',fill:'forwards'});
      fade.onfinish=()=>group.remove();
    }
  }
  previousButtons.clear();before?.clear();
  if(pendingMaps.length)queueMaps();
  paint();focus(null);
  if(document.fonts.status==='loading'&&nodes.some(n=>n.word))document.fonts.ready.then(()=>{if(!stopped){measureWords();paint();wake()}});
  return {paint,get scale(){return lastScale},drag,release,stop(){stopped=true;cancelAnimationFrame(frame);cancelAnimationFrame(imageFrame);cancelAnimationFrame(mapFrame)},clear(){pinned=null;focus(null);choose(root)}};
}
