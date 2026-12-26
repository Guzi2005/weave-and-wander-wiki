const NS='http://www.w3.org/2000/svg';
const center=100,scale=1,rotationOffset=13;
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const wrap=angle=>((angle%180)+180)%180;
// Ramanujan's perimeter approximation, also used to form the mesh in skirt-model.js.
function perimeter(ratio){return Math.PI*(3*(1+ratio)-Math.sqrt((3+ratio)*(1+3*ratio)));}
export function hemAxes(design){
  const mode=design.hemShape??'legacy';
  if(mode==='legacy')return {major:design.hem*1.035/(2*Math.PI),minor:design.hem*.97/(2*Math.PI),angle:0};
  const ratio=mode==='circle'?1:(design.hemRatio??.75),major=design.hem/perimeter(ratio);
  return {major,minor:major*ratio,angle:mode==='circle'?0:(design.hemAngle??0)};
}
function ratioForMinor(hem,minor){
  let lower=.35,upper=1;
  for(let i=0;i<24;i++){
    const mid=(lower+upper)/2;
    if(hem*mid/perimeter(mid)<minor)lower=mid;else upper=mid;
  }
  return Math.round((lower+upper)*50)/100;
}
const handles={
  hem:{label:'裙摆围',unit:'厘米',min:100,max:360,step:1},
  hemRatio:{label:'短长轴比',unit:'',min:.35,max:1,step:.01},
  hemAngle:{label:'长轴朝向',unit:'度',min:0,max:180,step:1}
};
const attr=(el,attrs)=>{for(const [key,val] of Object.entries(attrs))el.setAttribute(key,String(val));return el;};
function svgElement(tag,attrs,parent){
  const el=attr(document.createElementNS(NS,tag),attrs);parent?.append(el);return el;
}
function snapshot(d){return {hem:d.hem,hemShape:d.hemShape??'legacy',hemRatio:d.hemRatio??.75,hemAngle:d.hemAngle??0};}
export function mountHemEditor(host,initial,onChange){
  let design=snapshot(initial),drag=null;
  const events=new AbortController(),opts={signal:events.signal};
  const svg=svgElement('svg',{viewBox:'0 0 200 200',width:'100%',role:'group','aria-label':'下摆俯视图，拖动控制点调节轮廓'});
  Object.assign(svg.style,{display:'block',maxHeight:'12.5rem',touchAction:'none',color:'var(--sage)',userSelect:'none'});
  host.replaceChildren(svg);
  const guide=svgElement('g',{'aria-hidden':'true',stroke:'var(--line)',fill:'none','pointer-events':'none'},svg);
  for(let i=10;i<200;i+=10){
    const opacity=i%50===0?.85:.45;
    svgElement('path',{d:`M${i} 0v200M0 ${i}h200`,opacity,'stroke-width':.55},guide);
  }
  const body=svgElement('ellipse',{cx:center,cy:center+2,rx:12,ry:9,fill:'var(--paper-deep)',stroke:'var(--line-dark)'},guide);
  svgElement('title',{},body).textContent='站姿方位';
  const front=svgElement('text',{x:center,y:196,'text-anchor':'middle',fill:'var(--ink-soft)','font-size':8,'aria-hidden':'true'},svg);
  front.textContent='前';
  const frame=svgElement('g',{fill:'none',stroke:'currentColor','aria-hidden':'true'},svg);
  const outline=svgElement('ellipse',{cx:0,cy:0,'stroke-width':1.6},frame);
  const axes=svgElement('path',{'stroke-width':.75,'stroke-dasharray':'2 2'},frame);
  const elements={};
  for(const [key,{label,min,max}] of Object.entries(handles)){
    const el=svgElement('g',{'data-hem-handle':key,role:'slider',tabindex:0,'aria-label':label,'aria-valuemin':min,'aria-valuemax':max},svg);
    Object.assign(el.style,{cursor:'grab',touchAction:'none'});
    svgElement('title',{},el).textContent=label;
    svgElement('rect',{x:-9,y:-9,width:18,height:18,fill:'transparent'},el);
    if(key==='hemAngle')svgElement('path',{d:'M0 -3.8 3.8 0 0 3.8 -3.8 0Z',fill:'var(--paper)',stroke:'currentColor'},el);
    else svgElement('rect',{x:-2.5,y:-5.5,width:5,height:11,rx:.7,transform:'rotate('+(key==='hem'?0:90)+')',fill:'currentColor',stroke:'var(--paper)'},el);
    elements[key]=el;
  }
  function draw(){
    const {major,minor,angle}=hemAxes(design),a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    attr(frame,{transform:`translate(${center} ${center}) rotate(${angle})`});
    attr(outline,{rx:major*scale,ry:minor*scale});
    attr(axes,{d:`M${-major*scale} 0H${major*scale+rotationOffset}M0 ${-minor*scale}V${minor*scale}`});
    for(const [key,x,y,value] of [['hem',major*scale,0,design.hem],['hemRatio',0,minor*scale,Math.round(minor/major*100)/100],['hemAngle',major*scale+rotationOffset,0,angle]]){
      attr(elements[key],{transform:`translate(${center+x*c-y*s} ${center+x*s+y*c}) rotate(${angle})`,'aria-valuenow':value,'aria-valuetext':value+handles[key].unit});
    }
  }
  function change(patch){
    if(Object.keys(patch).every(k=>design[k]===patch[k]))return;
    Object.assign(design,patch);draw();onChange({...patch});
  }
  function point(e){
    const matrix=svg.getScreenCTM();
    return matrix?new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse()):null;
  }
  function move(e){
    if(!drag||drag.id!==e.pointerId)return;
    const at=point(e);if(!at)return;
    const {start,before,geo,key}=drag;
    const dx=at.x-start.x,dy=at.y-start.y;
    if(Math.abs(dx)+Math.abs(dy)<.05&&!drag.moved)return;
    drag.moved=true;
    const a=geo.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    if(key==='hem')change({hem:clamp(Math.round(before.hem*(1+(dx*c+dy*s)/(scale*geo.major))),100,360)});
    else if(key==='hemRatio')change({hemShape:'ellipse',hemAngle:geo.angle,hemRatio:ratioForMinor(before.hem,geo.minor+(-dx*s+dy*c)/scale)});
    else change({hemShape:'ellipse',hemRatio:Math.round(geo.minor/geo.major*100)/100,hemAngle:wrap(Math.round(Math.atan2(at.y-center,at.x-center)*180/Math.PI))});
  }
  function finish(cancel){
    if(!drag)return;
    const {id,before,moved}=drag;drag=null;
    if(svg.hasPointerCapture(id))svg.releasePointerCapture(id);
    if(cancel&&moved)change(before);
  }
  svg.addEventListener('pointerdown',e=>{
    const el=e.target.closest('[data-hem-handle]'),start=point(e);
    if(!el||!start||drag||e.button!==0)return;
    el.focus({preventScroll:true});
    drag={id:e.pointerId,key:el.dataset.hemHandle,before:{...design},start,geo:hemAxes(design),moved:false};
    svg.setPointerCapture(e.pointerId);e.preventDefault();
  },opts);
  svg.addEventListener('pointermove',move,opts);
  svg.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId){move(e);finish(false);}},opts);
  for(const type of ['lostpointercapture','pointercancel'])svg.addEventListener(type,e=>{if(drag?.id===e.pointerId)finish(true);},opts);
  svg.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&drag){e.preventDefault();e.stopPropagation();finish(true);return;}
    const key=e.target.closest('[data-hem-handle]')?.dataset.hemHandle;
    if(!key||drag)return;
    const def=handles[key],geo=hemAxes(design),current=key==='hem'?design.hem:key==='hemRatio'?geo.minor/geo.major:geo.angle;
    let value;
    if(e.key==='Home')value=def.min;else if(e.key==='End')value=def.max;
    else{
      const direction=['ArrowRight','ArrowUp'].includes(e.key)?1:['ArrowLeft','ArrowDown'].includes(e.key)?-1:0;
      if(!direction)return;
      value=clamp(Math.round(100*(current+direction*def.step*(e.shiftKey?10:1)))/100,def.min,def.max);
    }
    e.preventDefault();
    change(key==='hem'?{hem:value}:{hemShape:'ellipse',hemRatio:Math.round(geo.minor/geo.major*100)/100,hemAngle:geo.angle,[key]:value});
  },opts);
  draw();
  return {update(next){design=snapshot(next);draw();},dispose(){events.abort();finish(false);svg.remove();}};
}
