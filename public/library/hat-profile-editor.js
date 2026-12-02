import {hatProfile,sampleHatProfile,hatParameterSpecs} from './hat-parameters.js';

const cx=170, floor=152, scale=248;
const x=r=>cx+r*scale;
const y=h=>floor-(h-.44)*scale;
const anchors={radius:'帽口宽度',bandHeight:'帽圈高度',height:'帽冠高度',flare:'帽身外扩',boardSize:'方板宽度'};

export function profileMarkup(){
 return '<svg class="hat-profile" data-hat-profile viewBox="0 0 340 175" role="group" aria-label="帽型剖面图纸"><path class="hat-axis" d="M170 13v148M20 152h300"/><path data-hat-outline/><path data-hat-band-line/>'+
 Object.entries(anchors).map(([key,label])=>`<g data-hat-anchor="${key}" tabindex="0" role="slider" aria-label="${label}"><title>${label}</title><circle r="10" fill="transparent"/><circle r="3.8" fill="currentColor"/></g>`).join('')+'</svg>';
}

export function mountHatProfile(root,getParams,signal){
 const svg=root.querySelector('[data-hat-profile]');
 if(!svg)return ()=>{};
 function redraw(){
  const p=getParams(), profile=hatProfile(p);
  const points=profile.map(([h,r])=>[x(r),y(h)]);
  const edge=sampleHatProfile(p).map(point=>[x(point.y),y(point.x)]);
  const outline=[...edge,...edge.slice().reverse().map(([a,b])=>[2*cx-a,b])];
  svg.querySelector('[data-hat-outline]').setAttribute('d','M'+outline.map(pt=>pt.join(' ')).join('L')+'Z');
  const band=points[1],top=y(.44+p.bandHeight+p.height),board=p.shape==='mortarboard';
  let seam='M'+(2*cx-band[0])+' '+band[1]+'H'+band[0];
  if(board)seam+=' M'+x(-p.boardSize/2)+' '+top+'h'+p.boardSize*scale+'v'+(-p.boardThickness*scale)+'h'+(-p.boardSize*scale)+'Z';
  svg.querySelector('[data-hat-band-line]').setAttribute('d',seam);
  const handles={radius:points[0],bandHeight:[2*cx-band[0],band[1]],height:[cx,top],flare:points[p.shape==='soft-academic'?3:2],boardSize:[x(p.boardSize/2),top]};
  for(const handle of svg.querySelectorAll('[data-hat-anchor]')){
   const key=handle.dataset.hatAnchor,[a,b]=handles[key];
   handle.setAttribute('display',(key==='boardSize'&&!board)||(key==='flare'&&board)?'none':'inline');
   handle.setAttribute('transform',`translate(${a} ${b})`);
   const [,,min,max]=hatParameterSpecs.find(([id])=>id===key);
   for(const [attr,val] of [['min',min],['max',max],['now',p[key]]])handle.setAttribute('aria-value'+attr,val);
  }
 }
 function change(key,value){
  const input=root.querySelector('[data-beret="'+key+'"]');
  input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));
 }
 let drag=null;
 svg.addEventListener('pointerdown',e=>{
  const key=e.target.closest('[data-hat-anchor]')?.dataset.hatAnchor;
  if(!key||drag||e.button!==0)return;
  drag={key,id:e.pointerId};svg.setPointerCapture(e.pointerId);e.preventDefault();
 },{signal});
 svg.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const p=getParams(),r=(point.x-cx)/scale,h=(floor-point.y)/scale;
  const values={radius:r,bandHeight:h,height:h-p.bandHeight,flare:r/p.radius,boardSize:2*r};
  change(drag.key,values[drag.key]);
 },{signal});
 svg.addEventListener('lostpointercapture',()=>{drag=null;},{signal});
 svg.addEventListener('keydown',e=>{
  const key=e.target.dataset.hatAnchor;
  if(!key||!['ArrowLeft','ArrowDown','ArrowRight','ArrowUp'].includes(e.key))return;
  e.preventDefault();const step=hatParameterSpecs.find(([id])=>id===key)[4];
  change(key,getParams()[key]+step*(['ArrowLeft','ArrowDown'].includes(e.key)?-1:1));
 },{signal});
 redraw();return redraw;
}
