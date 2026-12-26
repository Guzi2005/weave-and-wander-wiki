import {hatProfile,sampleHatProfile,hatParameterSpecs,crownFactor} from './hat-parameters.js';

const layers=[['lowerWidth','lowerRise',2],['shoulderWidth','shoulderRise',3],['topWidth','topRise',4]];
const sideKeys=['radius','bandHeight','height','lowerWidth','lowerRise','shoulderWidth','shoulderRise','topWidth','topRise','boardSize'];
const topKeys=['radius','oval','flare','brimWidth','anchorAngle'];
const labels=Object.fromEntries(hatParameterSpecs.map(([key,label])=>[key,label]));
const line=points=>'M'+points.map(p=>p.map(n=>n.toFixed(2)).join(' ')).join('L')+'Z';
const handle=key=>`<g data-hat-anchor="${key}" tabindex="0" role="slider" aria-label="${labels[key]}"><title>${labels[key]}</title><rect class="hat-hit" x="-11" y="-11" width="22" height="22"/><rect class="hat-dot" x="-3" y="-7" width="6" height="14" rx="1" transform="rotate(${/Rise$|[Hh]eight$|^oval$/.test(key)?90:0})"/></g>`;
export function profileMarkup(){
 return `<div class="hat-drawings"><figure><figcaption>侧视</figcaption><svg class="hat-profile" data-hat-profile="side" viewBox="0 0 340 230" role="group" aria-label="帽型侧视图纸"><path class="hat-axis" d="M170 20v196M15 206h310"/><path data-hat-outline/><path data-hat-band-line/>${sideKeys.map(handle).join('')}</svg></figure><figure><figcaption>俯视</figcaption><svg class="hat-profile" data-hat-profile="top" viewBox="0 0 340 230" role="group" aria-label="帽型俯视图纸"><path class="hat-axis" d="M170 15v205M20 120h300"/><path data-hat-brim/><path data-hat-outline/><path data-hat-layer="2"/><path data-hat-layer="3"/><path data-hat-layer="4"/><path data-hat-opening/><path data-hat-board/><path data-hat-angle/>${topKeys.map(handle).join('')}</svg></figure></div>`;
}

export function mountHatProfile(root,getParams,signal){
 const svgs=[...root.querySelectorAll('[data-hat-profile]')];
 if(!svgs.length)return ()=>{};
 let drag=null,sideScale=240,topScale=240;
 const positions=new Map();
 const at=(p,samples,a,row)=>{const v=samples[row],f=crownFactor(p,a,row);return [v.y*Math.cos(a)*f,v.z*Math.sin(a)*f];};
 const outer=(p,samples,a)=>{
  let best=[0,0],size=-1;
  for(let row=16;row<=80;row++){const point=at(p,samples,a,row),length=Math.hypot(...point);if(length>size){size=length;best=point;}}
  return best;
 };
 const ellipse=(rx,rz)=>Array.from({length:96},(_,i)=>{const a=i/96*Math.PI*2;return [Math.cos(a)*rx,Math.sin(a)*rz];});
 function redraw(){
  const p=getParams(),profile=hatProfile(p),samples=sampleHatProfile(p),board=p.shape==='mortarboard';
  const outline=Array.from({length:96},(_,i)=>outer(p,samples,i/96*Math.PI*2));
  if(!drag){
   const width=Math.max(...samples.map(v=>v.y),board?p.boardSize/Math.SQRT2:0);
   sideScale=Math.min(260,144/width,170/(p.bandHeight+p.height+p.boardThickness));
   const extent=Math.max(...outline.map(v=>Math.hypot(...v)),p.radius*p.oval,board?p.boardSize/Math.SQRT2:0,p.shape==='soft-academic'?(p.radius+p.brimWidth)*Math.max(1,p.oval):0);
   topScale=Math.min(260,87/(extent+.045));
  }
  const side=([h,r])=>[170+r*sideScale,206-(h-.44)*sideScale];
  const top=([x,z])=>[170+x*topScale,120+z*topScale];
  const topY=.44+p.bandHeight+p.height;
  for(const svg of svgs){
   const plan=svg.dataset.hatProfile==='top',handles={};
   if(!plan){
    const edge=samples.map(v=>side([v.x,v.y]));
    svg.querySelector('[data-hat-outline]').setAttribute('d',line([...edge,...edge.slice().reverse().map(([x,y])=>[340-x,y])]));
    const band=side(profile[1]);let seam=`M${340-band[0]} ${band[1]}H${band[0]}`;
    if(board){const x=p.boardSize/Math.SQRT2*sideScale,y=side([topY+p.boardThickness/2,0])[1];seam+=`M${170-x} ${y}h${x*2}v${p.boardThickness*sideScale}h${-x*2}Z`;}
    svg.querySelector('[data-hat-band-line]').setAttribute('d',seam);
    handles.radius=side(profile[0]);handles.bandHeight=[340-band[0],band[1]];handles.height=side([topY,0]);handles.boardSize=side([topY,p.boardSize/Math.SQRT2]);
    for(const [width,rise,i] of layers){const point=side(profile[i]);handles[width]=point;handles[rise]=[340-point[0],point[1]];}
   }else{
    svg.querySelector('[data-hat-outline]').setAttribute('d',line(outline.map(top)));
    svg.querySelector('[data-hat-opening]').setAttribute('d',line(ellipse(p.radius,p.radius*p.oval).map(top)));
    for(const [,,i] of layers)svg.querySelector(`[data-hat-layer="${i}"]`).setAttribute('d',line(Array.from({length:96},(_,n)=>top(at(p,samples,n/96*Math.PI*2,i*16)))));
    svg.querySelector('[data-hat-brim]').setAttribute('d',p.shape==='soft-academic'?line(ellipse(p.radius+p.brimWidth,(p.radius+p.brimWidth)*p.oval).map(top)):'');
    const diagonal=p.boardSize/Math.SQRT2;
    svg.querySelector('[data-hat-board]').setAttribute('d',board?line([[diagonal,0],[0,diagonal],[-diagonal,0],[0,-diagonal]].map(top)):'');
    handles.radius=top([p.radius,0]);handles.oval=top([0,-p.radius*p.oval]);handles.flare=top(outer(p,samples,Math.PI));
    handles.brimWidth=top([(p.radius+p.brimWidth)*Math.SQRT1_2,(p.radius+p.brimWidth)*p.oval*Math.SQRT1_2]);
    const a=p.anchorAngle*Math.PI/180,edge=board?[Math.cos(a),Math.sin(a)].map(v=>v*diagonal/(Math.abs(Math.cos(a))+Math.abs(Math.sin(a)))):outer(p,samples,a);
    handles.anchorAngle=top([edge[0]+.04*Math.cos(a),edge[1]+.04*Math.sin(a)]);
    const start=top(edge);svg.querySelector('[data-hat-angle]').setAttribute('d',p.decoration==='tassel'?`M${start.join(' ')}L${handles.anchorAngle.join(' ')}`:'');
   }
   for(const node of svg.querySelectorAll('[data-hat-anchor]')){
    const key=node.dataset.hatAnchor,hidden=key==='boardSize'?!board:layers.some(([w,h])=>w===key||h===key)?board:key==='flare'?board:key==='brimWidth'?p.shape!=='soft-academic':key==='anchorAngle'?p.decoration!=='tassel':false;
    node.style.display=hidden?'none':'';node.setAttribute('tabindex',hidden?'-1':'0');
    const point=handles[key];positions.set(node,point);node.setAttribute('transform',`translate(${point.join(' ')})`);
    const spec=hatParameterSpecs.find(([id])=>id===key);
    for(const [name,value] of [['min',spec[2]],['max',spec[3]],['now',p[key]]])node.setAttribute('aria-value'+name,value);
    node.querySelector('title').textContent=`${labels[key]} ${p[key]}`;
   }
  }
 }
 function change(key,value){
  const spec=hatParameterSpecs.find(([id])=>id===key),input=root.querySelector(`[data-beret="${key}"]`);
  if(!spec||!input||!Number.isFinite(value))return;
  const [,,min,max,step]=spec;
  value=Math.max(min,Math.min(max,min+Math.round((value-min)/step)*step));
  input.value=Number(value.toFixed(6));input.dispatchEvent(new Event('input',{bubbles:true}));
 }
 function local(svg,event){return new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());}
 function stop(){if(!drag)return;const {svg,id}=drag;drag=null;if(svg.hasPointerCapture(id))svg.releasePointerCapture(id);redraw();}
 for(const svg of svgs){
  svg.addEventListener('pointerdown',event=>{
   const node=event.target.closest('[data-hat-anchor]');if(!node||drag||event.button!==0)return;
   const point=local(svg,event),anchor=positions.get(node);
   drag={svg,id:event.pointerId,key:node.dataset.hatAnchor,dx:point.x-anchor[0],dy:point.y-anchor[1]};svg.setPointerCapture(event.pointerId);event.preventDefault();
  },{signal});
  svg.addEventListener('pointermove',event=>{
   if(drag?.svg!==svg||event.pointerId!==drag.id)return;
   const p=getParams(),point=local(svg,event),x=point.x-drag.dx,y=point.y-drag.dy,key=drag.key;let value;
   if(svg.dataset.hatProfile==='side'){
    const r=(x-170)/sideScale,h=.44+(206-y)/sideScale,base=.44+p.bandHeight;
    const layer=layers.find(([w,h])=>w===key||h===key);
    if(layer){const original=hatProfile({...p,[key]:1})[layer[2]];value=key===layer[0]?r/original[1]:(h-base)/(original[0]-base);}
    else value=({radius:r,bandHeight:h-.44,height:h-base,boardSize:r*Math.SQRT2})[key];
   }else{
    const dx=(x-170)/topScale,dz=(y-120)/topScale;
    if(key==='radius')value=dx;
    if(key==='oval')value=-dz/p.radius;
    if(key==='brimWidth')value=(dx+dz/p.oval)*Math.SQRT1_2-p.radius;
    if(key==='anchorAngle')value=(Math.atan2(dz,dx)*180/Math.PI+360)%360;
    if(key==='flare'){
     let lo=1,hi=1.45;for(let i=0;i<12;i++){const mid=(lo+hi)/2,q={...p,flare:mid};if(-outer(q,sampleHatProfile(q),Math.PI)[0]<-dx)lo=mid;else hi=mid;}value=(lo+hi)/2;
    }
   }
   change(key,value);
  },{signal});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(type,event=>{if(drag?.id===event.pointerId)stop();},{signal});
  svg.addEventListener('keydown',event=>{
   const key=event.target.dataset.hatAnchor;if(!key||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
   event.preventDefault();const step=hatParameterSpecs.find(([id])=>id===key)[4];change(key,getParams()[key]+step*(['ArrowLeft','ArrowDown'].includes(event.key)?-1:1));
  },{signal});
 }
 signal?.addEventListener('abort',()=>{drag=null;},{once:true});redraw();return redraw;
}
