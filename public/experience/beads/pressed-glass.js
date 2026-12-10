import {pressedMould} from './pressed-mould.js';
import {materialFinish,printPalette,tint} from './lighting.js';
import {clayGrain} from './earthenware.js';

// Resolve the curved face, the far petals and the bore by depth before tracing
// the diffuse tone bands. The SVG has one path per tone even on a full bracelet.
const grid=100,scale=3.35,centre=grid/2;
const levels=[-.5,.23,.36,.48,.59,.69,.79,.89];
const cache=new Map();
export {isMould as isPressedGlass} from './czech.js';

function sampleSurface(mesh,angle,pitch,glass,roll,faceted){
  const c=Math.cos(angle),s=Math.sin(angle),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const r=roll*Math.PI/180,cr=Math.cos(r),sr=Math.sin(r);
  const project=([x,y,z])=>{
    const ry=y*cr-z*sr,rz=y*sr+z*cr,v=x*s+ry*c;
    return [x*c-ry*s,v*cp-rz*sp,v*sp+rz*cp];
  };
  const points=mesh.vertices.map((p,i)=>{
    const [x,y,z]=project(p),[nx,ny,nz]=project(mesh.normals[i]);
    // Fixed upper-left diffuse light, with a modest sky fill on the shoulders.
    const tone=.18+.58*Math.max(0,-.52*nx-.62*ny+.58*nz)+.19*Math.max(0,nz)-mesh.cavities[i];
    return [centre+x*scale,centre+y*scale,z,tone];
  });
  const depths=new Float32Array(grid*grid).fill(-Infinity);
  const far=glass?new Float32Array(grid*grid).fill(Infinity):null;
  const samples=new Float32Array(grid*grid).fill(-1);
  for(const {v,kind} of mesh.indices){
    const a=points[v[0]],b=points[v[1]],d=points[v[2]];
    const ux=b[0]-a[0],uy=b[1]-a[1],vx=d[0]-a[0],vy=d[1]-a[1];
    const area=ux*vy-uy*vx;
    if(Math.abs(area)<1e-7||(!glass&&area<0))continue;
    const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],d[0]))),x1=Math.min(grid-1,Math.floor(Math.max(a[0],b[0],d[0])));
    const y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],d[1]))),y1=Math.min(grid-1,Math.floor(Math.max(a[1],b[1],d[1])));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const dx=x-a[0],dy=y-a[1],u=(dx*vy-dy*vx)/area,w=(ux*dy-uy*dx)/area;
      if(u<0||w<0||u+w>1)continue;
      const z=a[2]+u*(b[2]-a[2])+w*(d[2]-a[2]),i=y*grid+x;
      if(area<0){if(z<far[i])far[i]=z;continue;}
      if(z<=depths[i])continue;
      depths[i]=z;
      let tone=a[3]+u*(b[3]-a[3])+w*(d[3]-a[3]);
      if(faceted)tone=Math.round((a[3]+b[3]+d[3])*2)/6;
      if(kind==='bore')tone*=.32;
      samples[i]=Math.max(.02,tone);
    }
  }
  // Short optical paths carry more transmitted colour. Turning a bead edge-on
  // deepens the tint through its longer section without a specular term.
  if(far)for(let i=0;i<samples.length;i++){
    if(samples[i]<0){far[i]=-1;continue;}
    const thickness=Number.isFinite(far[i])?Math.max(0,depths[i]-far[i]):0;
    far[i]=thickness;
    const transmission=Math.exp(-.21*thickness);
    samples[i]=Math.max(.02,samples[i]+.33*transmission-.055);
  }
  return {light:samples,thickness:far};
}

// Marching squares. Shared edge ids join neighbouring cells into closed contours.
function contours(samples,level){
  const links=new Map();
  const connect=(a,b)=>{
    for(const [u,v] of [[a,b],[b,a]]){
      if(links.has(u))links.get(u).push(v);else links.set(u,[v]);
    }
  };
  for(let y=0;y<grid-1;y++)for(let x=0;x<grid-1;x++){
    const i=y*grid+x;
    const a=samples[i]>level,b=samples[i+1]>level,c=samples[i+grid+1]>level,d=samples[i+grid]>level;
    if(a===b&&a===c&&a===d)continue;
    const edges=[];
    if(a!==b)edges.push(i*2);
    if(b!==c)edges.push((i+1)*2+1);
    if(c!==d)edges.push((i+grid)*2);
    if(d!==a)edges.push(i*2+1);
    if(edges.length===4 && ((samples[i]+samples[i+1]+samples[i+grid]+samples[i+grid+1])/4>level)!==a){
      connect(edges[0],edges[3]);connect(edges[1],edges[2]);
    }else{
      connect(edges[0],edges[1]);if(edges.length===4)connect(edges[2],edges[3]);
    }
  }
  function position(edge){
    const i=edge>>1,vertical=edge%2,a=samples[i],b=samples[i+(vertical?grid:1)];
    const t=a<0||b<0 ? .5 : (level-a)/(b-a);
    return [(i%grid+(vertical?0:t)-centre)/scale,(Math.floor(i/grid)+(vertical?t:0)-centre)/scale];
  }
  const xy=(x,y)=>Number(x.toFixed(2))+' '+Number(y.toFixed(2));
  let result='';
  while(links.size){
    const start=links.keys().next().value,loop=[];
    let id=start,previous=-1;
    do{
      const neighbours=links.get(id);
      loop.push(position(id));links.delete(id);
      const next=neighbours[0]===previous?neighbours[1]:neighbours[0];
      previous=id;id=next;
    }while(id!==start);
    // Keep corners and gently round the subpixel sampling steps.
    const kept=[loop[0]];
    let last=loop[0];
    for(let i=1;i<loop.length;i++){
      const p=loop[i],q=loop[(i+1)%loop.length];
      const dx=q[0]-last[0],dy=q[1]-last[1];
      if(Math.abs(dx*(p[1]-last[1])-dy*(p[0]-last[0]))>.14*Math.hypot(dx,dy)||Math.hypot(dx,dy)>1.7){
        kept.push(p);last=p;
      }
    }
    if(kept.length<3)continue;
    let a=kept.at(-1),b=kept[0];
    result+='M'+xy((a[0]+b[0])/2,(a[1]+b[1])/2);
    for(let j=0;j<kept.length;j++){
      a=kept[j];b=kept[(j+1)%kept.length];
      result+='Q'+xy(...a)+' '+xy((a[0]+b[0])/2,(a[1]+b[1])/2);
    }
    result+='Z';
  }
  return result;
}

function view(shape,angle,pitch,glass,roll,faceted=false,form,method){
  const key=shape+' '+angle+' '+pitch+' '+glass+' '+roll+' '+faceted+JSON.stringify([form,method]);
  if(cache.has(key))return cache.get(key);
  const {light,thickness}=sampleSurface(pressedMould(shape,form,method),angle,pitch,glass,roll,faceted);
  const bands=levels.map(level=>contours(light,level));
  const density=glass?[2.5,5.3].map(level=>contours(thickness,level)):[];
  const drawing={bands,density};
  if(cache.size>=128)cache.delete(cache.keys().next().value);
  cache.set(key,drawing);
  return drawing;
}
export function pressedShadow(shape,angle,pitch,material,roll=0,bead){
  return `<path d="${view(shape,angle,pitch,material==='glass',roll,false,bead?.form,bead?.czech?.method).bands[0]}" fill-rule="evenodd"/>`;
}
export function pressedStamp({shape,color,material,angle:roll=0,faceted=false,...gem},angle,id,pitch,environment){
  const {bands,density}=view(shape,angle,pitch,material==='glass',roll,faceted,gem.form,gem.czech?.method),base=color.slice(1).match(/../g).map(v=>parseInt(v,16));
  const contrast={glass:.58,stone:.63,ceramic:.51,metal:.74,wood:.45,earthenware:.37,pearl:.40,amber:.69,lacquer:.82,plastic:.5,resin:.47}[material];
  const path=(d,fill)=>`<path d="${d}" fill="${fill}" fill-rule="evenodd"/>`;
  const flat=environment==='flat',strong=environment==='strong';
  const palette=flat?printPalette(color):null;
  const fills=bands.map((d,i)=>{
    if(!d)return '';
    if(flat){
      const index=[0,2,4,6].indexOf(i);
      return index<0?'':path(d,palette[index]);
    }
    const light=i/(levels.length-1);
    const rgb=base.map((v,k)=>Math.round(v*(1-contrast*(1-light)) + [20,26,31][k]*contrast*(1-light)));
    const tone='#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('');
    return path(d,strong?tint(tone,i<4?'#12141d':'#fff6df',Math.abs(light-.5)*.85):tone);
  }).join('');
  // Apply transmission once to the whole bead, so overlapping tone bands do not
  // accumulate opacity. The thin rim can transmit a little of the underlying cord.
  const mask=!flat&&density.length?`<mask id="${id}-density" maskUnits="userSpaceOnUse" x="-16" y="-16" width="32" height="32"><rect x="-16" y="-16" width="32" height="32" fill="white" opacity=".68"/><g opacity=".58">${path(density[0],'white')}</g><g opacity=".64">${path(density[1],'white')}</g></mask>`:'';
  const finish=material==='pearl'||material==='amber'?gem:{...gem,clarity:gem.clarity??0,marrow:gem.marrow??0,sparkle:gem.sparkle??0};
  const sheen=flat?'':materialFinish(material,color,id,angle,roll,strong,finish);
  const grain=!flat&&material==='earthenware'?clayGrain(angle,pitch):'';
  return `<defs><clipPath id="${id}"><path d="${bands[0]}" clip-rule="evenodd"/></clipPath>${mask}</defs><g clip-path="url(#${id})" ${mask?`mask="url(#${id}-density)"`:''}>${fills}${sheen}${grain}</g>`;
}
