import {dieFor} from './dies.js';
import {rocailles} from './rocailles.js';
import {hasDie,dieWidths} from './czech.js';
import {isCut} from './cuts.js';
import {toGraph} from './graph.js';
import {materialNodes} from './materials.js';
import {seedBands,seedParams} from './seeds.js';

const clamp=x=>Math.max(0,Math.min(1,x));
const mix=(a,b,f)=>a+(b-a)*f;
const ease=t=>t*t*(3-2*t);
const rgb=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
function hash(x,y,z){
  let h=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791);
  h=Math.imul(h^(h>>>16),0x45d9f3b);
  return ((h^(h>>>16))>>>0)/4294967296;
}
function noise(x,y,z){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
  const a=ease(x-i),b=ease(y-j),c=ease(z-k);
  return mix(mix(mix(hash(i,j,k),hash(i+1,j,k),a),mix(hash(i,j+1,k),hash(i+1,j+1,k),a),b),
    mix(mix(hash(i,j,k+1),hash(i+1,j,k+1),a),mix(hash(i,j+1,k+1),hash(i+1,j+1,k+1),a),b),c);
}
const cloud=(x,y,z)=>noise(x,y,z)*.62+noise(2.3*x,2.3*y,2.3*z)*.26+noise(6*x,6*y,6*z)*.12;
// A fractured mineral matrix has sparse wide seams and branching hairlines.
function matrix(u,v,w){
  const d=cloud(u*1.3,v*1.3,w*1.3)-.5;
  const fine=noise(u*17,v*17,w*17);
  const a=u+.67*d+.055*fine,b=v+.54*d-.05*fine;
  const coarse=Math.abs(noise(a,b,w+.45*d)-.49);
  const hair=Math.abs(noise(a*2.35,b*2.35,w*2.35)-.46);
  return Math.max(band(coarse,.011+.035*d*d+.013*fine),band(hair,.017)*clamp(.85-4*coarse))*(.42+fine*.6);
}
const band=(distance,width)=>ease(clamp(1.6-distance/width));
// Short, uneven sprays of inclusions, fixed in object space. Strands in
// one spray share a root and a direction, with individual taper and tilt.
const needles=Array.from({length:96},(_,i)=>{
  const group=i>>2,angle=hash(group,12,4)*Math.PI+.24*(hash(i,21,1)-.5);
  return {x:1.75*hash(group,32,6)-.875+.06*hash(i,31,2),y:1.8*hash(group,27,3)-.9,
    u:Math.cos(angle),v:Math.sin(angle),tilt:(hash(group,7,5)-.5)*.22,
    length:.22+.94*hash(i,63,7),width:.003+.006*hash(i,77,9)};
});
function mask(type,x,y,z,s,nx){
  const u=x*s,v=y*s,w=z*s;
  const warp=()=>cloud(x*2+5,y*2,z*2)-.5;
  switch(type){
    case 'seedDots':{
      // Jittered pores in three dimensions avoid a seam at the poles.
      const i=Math.floor(u),j=Math.floor(v),k=Math.floor(w);
      const r=.145+.15*hash(i,j,k);
      const d=Math.hypot(u-i-.31-.38*hash(i+5,j,k),v-j-.31-.38*hash(i,j+9,k),w-k-.5);
      return ease(clamp(2.3-d/r*1.62));
    }
    case 'seedFurrows':{
      const fold=noise(u,v,w)*.72+.28*noise(2*u,2*v,2*w);
      const lobe=Math.sin(2.5*Math.atan2(y,z)+.52*fold+.31*x);
      return Math.max(band(Math.abs(fold-.49),.068),.72*band(Math.abs(lobe),.18));
    }
    case 'seedEye':{
      const a=Math.abs(y+.14*x),rim=.36*Math.max(0,1-1.62*x*x);
      return Math.max(.91*band(Math.abs(a-rim+.036*warp()),.021*s),
        .45*band(Math.hypot(x,y),.048*s),.28*noise(u*5,v*5,w*5));
    }
    case 'flow':{
      // Distort a broad translucent ribbon and finer folds in bead coordinates.
      const fold=cloud(1.36*x+3,1.64*y,1.33*z)-.5;
      const t=y+.46*x+.27*z+1.18*fold;
      const grain=noise(2.4*x+fold,3*t,2*z+fold);
      const phase=s*(t+.34*grain);
      const body=ease(clamp(.51+.64*Math.sin(phase*2.9)+.6*(grain-.5)));
      return clamp(body*(.59+.38*grain)+.24*band(Math.abs(Math.cos(phase*9)),.19));
    }
    case 'spangle':{
      // Thin tilted discs catch light along an irregular rim.
      const i=Math.floor(u),j=Math.floor(v),k=Math.floor(w),seed=hash(i,j,k);
      const dx=u-i-.4-.2*hash(i+17,j,k),dy=v-j-.4-.2*hash(i,j+13,k);
      const dz=w-k-.5,angle=seed*6.28,cs=Math.cos(angle),sn=Math.sin(angle);
      const a=dx*cs+dy*sn,b=(dy*cs-dx*sn)*(.98+1.88*hash(i,j,k+7));
      const r=Math.hypot(a,b)/(.14+.24*hash(i+9,j,k));
      if(r>1.16)return 0;
      const edge=band(Math.abs(r-1),.106),spark=clamp(.6+4*(a-b)+nx*.72);
      return clamp(1-2.6*Math.abs(dz+.8*b))*(.55*edge+.45*clamp(10*(1-r)))*(.6+spark);
    }
    case 'cloud':return ease(clamp(2.35*cloud(u,v,w)-.64));
    case 'vein':return matrix(u,v,w);
    case 'bands':return (.5+.5*Math.sin((y+.24*x+.35*warp())*s*4))**2;
    case 'malachite':return (.5+.5*Math.sin((Math.hypot(x+.5,y-.32,z*.41)+.19*warp())*s*5))**1.45;
    case 'grain':return (.5+.5*Math.sin((y+z*.34+.15*cloud(.5*x,y*3,z))*s*8))**3;
    case 'gradient':return clamp(.5+(y+.36*x)*s*.28);
    case 'eye':{
      const r=Math.hypot(x,Math.sin(Math.atan2(y,z)*Math.round(s)*.5)*.57);
      return Math.max(band(r,.08),band(Math.abs(r-.25),.057),band(Math.abs(r-.4),.038));
    }
    case 'stripe':return band(Math.abs(Math.abs(x)-.64),.14/s);
    case 'fiber':return (.58+.42*noise(u*7,v*.5,w))*(.18+.82*Math.exp(-8*(nx+.22+.08*warp())**2));
    case 'rutile':{
      let gold=0;
      for(let i=0;i<Math.ceil(4*s);i++){
        const line=needles[i],dx=x-line.x,dy=y-line.y;
        const across=Math.abs(dx*line.v-dy*line.u+line.tilt*z);
        if(across>line.width*1.6)continue;
        const t=Math.abs(dx*line.u+dy*line.v)/line.length;
        gold=Math.max(gold,band(across,line.width)*clamp(3*(1-t)));
      }
      return gold;
    }
    case 'bubbles':{
      const i=Math.floor(u),j=Math.floor(v),k=Math.floor(w);
      const radius=.055+.17*hash(i,j,k);
      const dx=u-i-.27-.46*hash(i+53,j,k),dy=v-j-.27-.46*hash(i,j+41,k);
      const dz=w-k-.27-.46*hash(i,j,k+79);
      const r=Math.sqrt(dx*dx+dy*dy+dz*dz)/radius;
      return band(Math.abs(r-1),.22)*(.58+.42*clamp(-dy/radius))+.12*clamp(1-r);
    }
    case 'pore':return clamp((noise(u*5,v*5,w*5)-.58)*3.2);
    case 'fleck':return clamp((noise(u*3,v*3,w*3)-.73)*6);
  }
  return 0;
}

// Compile the reachable subgraph once per draw. Every output stores both RGB
// and luminance so a colour can feed a scalar socket, or a mask a colour socket.
// Parallel fibres return a fan of light. Resolve the half-vector in bead
// coordinates so that both the band and the silk move when the bead turns.
function catEye(pins,rotate){
  const [a,b,c]=rotate([1,0,0]),[d,e,f]=rotate([0,1,0]);
  const hx=-.31*a-.38*b+.87*c,hy=-.31*d-.38*e+.87*f;
  return (x,y,z)=>{
    const t=Math.PI*pins.direction[3],u=Math.cos(t),v=Math.sin(t);
    const along=x*u+y*v,across=y*u-x*v;
    const h=hx*u+hy*v,spread=.045+.58*pins.width[3];
    const shift=(along-.74*h)/spread;
    const silk=noise(4*along,89*across,15*z)-.5;
    const band=Math.exp(-shift*shift)*.77+.23*Math.exp(-shift*shift*.18);
    return clamp(pins.gain[3]*band*(.92+.31*silk)*(1-.76*h*h));
  };
}
function compile(graph,base,impression,rotate){
  const byId=new Map(graph.nodes.map(n=>[n.id,n]));
  const output=graph.nodes.find(n=>n.type==='surface'),slots=new Map(),steps=[];
  function slot(v){
    if(typeof v==='number')return [v,v,v,v];
    const c=v==='base'?base:rgb(v);
    return [...c,.2126*c[0]+.7152*c[1]+.0722*c[2]];
  }
  function input(node,key){
    const source=node.links[key];
    return source?compileNode(byId.get(source)):slot(node.values[key]);
  }
  function compileNode(node){
    if(slots.has(node))return slots.get(node);
    const s=slot(0),{type,values}=node;
    slots.set(node,s);
    const pins=Object.fromEntries(Object.keys(values).map(key=>[key,input(node,key)]));
    const {a,b,factor,gain,low,high}=pins;
    if(type==='mix'){
      steps.push(()=>{
        for(let i=0;i<4;i++)s[i]=mix(a[i],b[i],factor[3]);
      });
    }else if(type==='rgb'||type==='value'){
      const constant=pins.tint??pins.v;
      for(let i=0;i<4;i++)s[i]=constant[i];
    }else{
      const fn={
        catEye:type==='catEye'?catEye(pins,rotate):null,
        coreMask:(_x,_y,_z,_nx,core)=>core*gain[3],
        dieMask:(x,y,z)=>(impression?.(x,y,z)??0)*gain[3],
        invert:()=>1-a[3],range:()=>mix(low[3],high[3],a[3]),
        multiply:()=>a[3]*b[3],add:()=>clamp(a[3]+b[3]),max:()=>Math.max(a[3],b[3]),
      }[type]??((x,y,z,nx)=>mask(type,x,y,z,values.scale,nx)*gain[3]);
      steps.push((x,y,z,nx,core)=>{s[0]=s[1]=s[2]=s[3]=fn(x,y,z,nx,core);});
    }
    return s;
  }
  // Height is a separate, minimal pass. Disconnected nodes do no work.
  const height=input(output,'bump'),heightSteps=steps.slice();
  const surface=Object.fromEntries(Object.keys(output.values).map(key=>[key,input(output,key)]));
  const sample=(x,y,z,nx,core)=>{
    for(let i=0;i<steps.length;i++)steps[i](x,y,z,nx,core);
    return surface;
  };
  if(output.links.bump&&output.values.strength>0)sample.height=(x,y,z,nx,core)=>{
    for(let i=0;i<heightSteps.length;i++)heightSteps[i](x,y,z,nx,core);
    return height[3]*output.values.strength;
  };
  return sample;
}

const metalTints={gold:[1,.74,.32],silver:[.88,.93,.98],copper:[1,.56,.33],bronze:[.68,.43,.21],metal:[.68,.72,.78],burnt:[.44,.43,.46]};
// The mould supplies an independent relief mask. Recessed paint follows it
// even when a connected texture changes the colour of the glass underneath.
function impressionFor({shape,form}){
  if(!hasDie(shape))return null;
  const {mark}=dieFor(shape,form);
  return (x,y,z)=>{
    const u=x/(form?.length??1),taper=1+u*(form?.taper??0)/dieWidths[shape];
    const height=Math.abs(z)/(taper*(form?.depth??1));
    return mark(u*9,y*9/taper)*clamp((height-.103)*16);
  };
}
function glassFinish(bead,impression){
  const {shape,form,czech:f}=bead;
  const second=rgb(f.second),ink=metalTints[f.accent]??rgb(f.ink);
  const coat=metalTints[f.coat],tint=rgb(f.ink),color=[0,0,0];
  const inset=hasDie(shape)&&form?.imprint!=='raised'?(form?.relief??.75):0;
  const result={color};
  return (p,x,y,z,nx,nz,rim)=>{
    const u=x/(form?.length??1),taper=1+u*(form?.taper??0)/(dieWidths[shape]??1);
    const v=y/taper,h=Math.abs(z)/(taper*(form?.depth??1));
    const edge=rim??clamp((.62-h)*2.45);
    const mark=impression?impression(x,y,z):clamp((edge-.78)*4.6);
    const fine=noise(u*51,v*51,z*51),patina=noise(u*8,v*8,z*8);
    const age=f.wear*clamp(1.83*patina+fine-.69);
    const table=f.method==='table',fire=f.method==='fire';
    const cut=shape==='plumpFlower'?clamp((.451-h)*19):clamp(edge*1.72+.21*mark);
    const coverage=f.amount*(table?cut:1)*(1-age*.73);
    const line=f.accent==='none'?0:clamp(mark*1.48)*(1-age*.72);
    let rough=p.roughness[3],transmit=p.transmit[3],metal=p.metal[3],nacre=p.nacre[3];
    let blend=0;
    if(f.body==='opaque')transmit=0;
    if(f.body==='clear')transmit*=1.18;
    if(f.body==='milk'){transmit*=.32;rough+=.08;}
    if(f.body==='silk'){
      const d=v+.36*u+.12*noise(u*1.7,v*1.7,z*2);
      blend=.04+.52*noise(3,d*7,z*4)+.32*(noise(7,d*47,z)-.5)+.21*nx;
      transmit*=.54;nacre+=.15;
    }
    if(f.body==='blend'){
      blend=ease(clamp(.24+v*1.36+.17*u+.84*(cloud(2*u,2*v,z)-.5)));
      transmit*=.34+1.12*blend;
    }
    if(fire)rough*=.54;
    if(table)rough*=.56+.5*cut;
    let deposit=coverage;
    if(f.coat==='picasso'||f.coat==='travertine'){
      deposit*=clamp(.25+edge*.78+mark*.92+patina*.82+fine*.36-.65);
      rough+=deposit*.26;
    }
    if(f.coat==='lustre'||f.coat==='white'||f.coat==='tint')rough*=1-.68*coverage;
    if(f.coat==='ab')nacre+=coverage*.91;
    if(coat){
      deposit*=.22+.78*clamp(edge*1.68+mark);
      metal=mix(metal,.82,deposit);
    }
    const stain=age*clamp(.12+.73*edge+.62*mark);
    for(let k=0;k<3;k++){
      let c=mix(p.color[k],second[k],clamp(blend));
      if(f.body==='milk')c=mix(c,1,.27);
      if(f.coat==='tint'||f.coat==='white')c=mix(c,f.coat==='white'?1:tint[k],coverage*(.12+.46*(1-nz)));
      if(f.coat==='picasso'||f.coat==='travertine'){
        const earth=f.coat==='picasso'?[.124,.098,.084]:[.53,.35,.19];
        c=mix(c,earth[k]*(.64+fine),deposit);
      }
      if(coat)c=mix(c,coat[k]*(.82+fine*.26),deposit);
      c=mix(c,[.22,.134,.074][k],stain);
      if(f.accent==='none')c*=1-.26*mark;
      const cavity=1-inset*(.12*mark+.23*4*mark*(1-mark));
      color[k]=mix(c,ink[k]*(.9+.17*fine),line)*cavity;
    }
    result.metal=mix(metal,f.accent==='ink'?0:.63,line);
    result.rough=clamp(mix(rough+.17*stain,.32,line));
    result.clear=f.body==='clear';
    result.transmit=Math.min(1.5,transmit)*(1-line)*(1-stain)*(1-(coat||['travertine','picasso'].includes(f.coat)?deposit:0));
    result.nacre=clamp(nacre)*(1-line);
    return result;
  };
}
// Read a curved wood stamp in local coordinates, including in a render
// worker. Only the two fixed, validated inscriptions use this texture.
const stamps=new Map();
function woodStamp(label){
  if(stamps.has(label))return stamps.get(label);
  if(typeof OffscreenCanvas==='undefined'&&typeof document==='undefined')return null;
  const c=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(120,360):document.createElement('canvas');
  c.width=120;c.height=360;
  const ctx=c.getContext('2d');
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 108px KaiTi, "Noto Serif SC", serif';
  Array.from(label).forEach((ch,i)=>ctx.fillText(ch,60,60+i*120));
  const data=ctx.getImageData(0,0,120,360).data;
  const sign=label==='大慈寺'?-1:1;
  const mask=(x,y,z)=>{
    if(z<0)return 0;
    x*=sign;y*=sign;
    const u=Math.floor(60+260*x),v=Math.floor(180+260*Math.asin(clamp((y+1)/2)*2-1));
    return u<0||v<0||u>=120||v>=360?0:data[(v*120+u)*4+3]/255;
  };
  stamps.set(label,mask);return mask;
}

export function makeShader(bead,environment,rotate=p=>p){
  const impression=impressionFor(bead);
  const finish=bead.czech?glassFinish(bead,impression):null;
  const ink=bead.inscription&&woodStamp(bead.inscription);
  const sample=compile(toGraph(materialNodes(bead)),rgb(bead.color),impression,rotate);
  const amber=bead.material==='amber'&&!finish;
  const strong=environment==='strong',flat=environment==='flat',gem=isCut(bead.shape);
  const frost=bead.frosted,inner=frost&&rgb(frost.core),haze=frost?.haze??0;
  const seedP=bead.shape==='seed'?seedParams(bead):null;
  const seedSecond=seedP?rgb(seedP.second):null;
  const seedHilum=[.10,.072,.055];
  function shade(out,i,x,y,z,nx,ny,nz,depth,rear=0,rim,mask=0,innerLight=1){
    const p=sample(x,y,z,nx,mask),f=finish?.(p,x,y,z,nx,nz,rim);
    let pigment=f?.color??p.color;
    if(seedP){
      const bands=seedBands(bead,x,y,z);
      if(bands.black>0)for(let k=0;k<3;k++)pigment[k]=mix(pigment[k],seedSecond[k],bands.black);
      if(bands.hilum>0)for(let k=0;k<3;k++)pigment[k]=mix(pigment[k],seedHilum[k],bands.hilum*.92);
    }
    if(ink){
      const c=ink(x,y,z);
      if(c)pigment=[mix(pigment[0],.27,c),mix(pigment[1],.10,c),mix(pigment[2],.04,c)];
    }
    // Cornelian has a white annulus around the open bore beneath coloured glass.
    if(bead.shape==='cornelian'){
      const taper=1+(bead.form?.taper??0)*x/(rocailles.cornelian.width*(bead.form?.length??1));
      const radius=Math.hypot(y,z/(bead.form?.depth??1))/taper;
      const chalk=ease(clamp((.63-radius)*18));
      if(chalk) pigment=pigment.map(v=>v+(.96-v)*chalk);
    }
    let rough=Math.max(.045,f?.rough??p.roughness[3]),power=2+1.9/(rough*rough+.007);
    if(seedP)rough=Math.max(.045,1-seedP.gloss),power=2+1.9/(rough*rough+.007);
    const m=f?.metal??p.metal[3],strength=f?.transmit??p.transmit[3],transmit=clamp(strength),nacre=f?.nacre??p.nacre[3],glow=p.glow[3];
    const key=clamp(-.54*nx-.66*ny+.52*nz);
    const visibility=frost?mask*frost.opacity*clamp(strength*1.23)*(1-m):0;
    if(flat){
      // Preserve continuous pigment masks in the drawing, without studio highlights.
      const shade=frost ? .96+.04*nz : key>.72?1.09:key>.26?.95:.78;
      for(let k=0;k<3;k++)out[i+k]=255*shade*(visibility?pigment[k]+(inner[k]-pigment[k])*visibility:pigment[k]);
      out[i+3]=255;return;
    }
    const fresnel=.04+.96*(1-clamp(nz))**5;
    const rx=2*nx*nz,ry=2*ny*nz,rz=2*nz*nz-1;
    const softbox=clamp(-.55*rx-.68*ry+.485*rz)**power;
    const fill=clamp(.86*rx-.27*ry+.432*rz)**(.58*power);
    const env=.25+.54*clamp(-ry+.18)+.44*ease(clamp((ry-.29)/(rough+.06)));
    const reflection=(softbox*1.8+fill*.85)*(1-rough*.88)*(strong?1.35:1);
    const diffuse=(strong?.28:.52)+(strong?.92:.57)*key+.09*nz+.12*clamp(nx*.72+ny*.58);
    const caustic=clamp(.61*nx+.66*ny+.44*nz)**(5+10*(1-rough));
    // Internal contrast follows the far intersection of the ray with the pavilion.
    // Polished glass keeps coloured rims and reflections even in the clear range.
    const path=Math.min(2,depth)/(.66+.34*nz);
    const returnLight=(1-rough)*Math.max(-1,Math.min(1,rear));
    const crown=gem?(1-rough)*(.32*Math.tanh(6*(ry-.45*rx-.07))+
      .6*Math.exp(-36*(rx+.29*ry+.62)**2)+.29*Math.exp(-70*(ry-.53)**2)):0;
    const phase=nacre?10*nz+2.4*noise(x*3,y*3,z*3)+1.4*path:0;
    const horizon=ease(clamp((ry+.1)/(rough+.12)));
    const edge=(1-nz)**2;
    const tintDepth=f?.clear||amber?1-Math.min(pigment[0],pigment[1],pigment[2]):0;
    // The pale wax scatters light while the clearer resin filters the light
    // behind the bead. Keep a saturated rim instead of fading into grey.
    const resin=amber?transmit*(.48+.52*tintDepth):0;
    // Cloud density is evaluated in bead space. The transmitted pool
    // follows the light, while the flecks turn with the piece.
    const vein=amber?noise(x*6+noise(y*4,z*5,x*3),y*3,z*5)-.5:0;
    const glowBand=amber?clamp(.31*nx+.71*ny+.63*nz+.12*vein)**5:0;
    const amberRim=amber?ease(clamp((.62-nz)*2.3)):0;
    // The clear phase passes more light behind the curved surface.
    // Leave low-transmission wax and opaque inclusions on their own path.
    const clarity=amber?ease(clamp((transmit-.45)/.48)):0;
    const clear=clamp(.64*strength)*(1-.8*rough*rough)*(1-m)*(1-.79*tintDepth);
    const alpha=1-(clear+.18*clarity*(1-amberRim))*(1-fresnel)*(1-.77*edge)*(1-.58*Math.min(1,reflection))*
      (1-.69*Math.min(1,Math.abs(returnLight)+Math.abs(crown)*.7));
    // Frost scatters light from both sides. The core occludes the cord,
    // while the shell transmits the background and a little colour bleed.
    const matte=haze*(2-haze),grain=frost?.grain&&haze?
      frost.grain*haze*((noise(145*x,145*y,145*z)-.5)*.28+(noise(47*x,47*y,47*z)-.5)*.09):0;
    const milk=(strong?.48:.62)+(strong?.45:.29)*key+.14*nz+.14*clamp(nx*.53+ny*.8)+.08*edge;
    for(let k=0;k<3;k++){
      const c=pigment[k],sky=env*(.93+.06*k);
      const body=c*diffuse;
      const absorption=Math.exp(-(1-c)*(.35+path*1.65+edge*.88+tintDepth*1.65));
      const glass=absorption*(.42+.48*nz+.82*caustic+.16*rough+.27*tintDepth*nz+.59*returnLight+.76*crown)
        +.13*clamp(-returnLight)*(.7+.19*k)+.13*clamp(crown);
      let value=mix(body,glass,transmit);
      if(amber){
        const filtered=c*Math.exp(-(1-c)*(.53*path+.82*edge));
        const through=filtered*(.66+.39*nz+.16*ny+.52*caustic+.28*returnLight+.25*vein);
        const gold=(k===0?.94:k===1?.68:.09)*glowBand*clamp(pigment[1]*1.6);
        const wax=c*(.17*(1-key)+.14*vein+.15*glowBand);
        value=mix(value+wax,through+gold,resin)*(1-amberRim*(.13+.37*resin));
        if(clarity){
          const inner=clamp(.86*nz+.23*ny+vein*.2);
          const crescent=clamp(.28*nx+.8*ny+.53*nz)**16;
          const honey=k===0?1:k===1?.79:.21;
          value+=clarity*honey*(.24*inner+.31*crescent)*(1-.76*amberRim)*clamp(pigment[1]*1.7);
        }
      }
      value=mix(value,c*(.22+sky*.93-.34*horizon+.3*clamp(ry)+reflection*1.06),m);
      value=mix(value,sky,fresnel*(1-m)*(.78-.51*rough));
      value+=reflection*(.27+.14*transmit+.48*resin)*(1-m);
      if(nacre)value+=nacre*(.11*Math.sin(phase+2.1*k)*(.27+.73*(1-nz))+.08*clamp(-ny+.2));
      if(bead.material==='resin')value=mix(value,c*(.81+.24*key+.09*nz)+.033,.42*(1-m));
      if(frost){
        const shell=c*milk+.046*(1-c)*transmit+.034*edge;
        value=mix(value,shell,matte);
        const through=inner[k]*(mix(innerLight,1,.55*haze)*(.79+.21*c));
        const diffusion=visibility*(1-.072*haze*haze);
        value=mix(value,through,diffusion)+grain*(1-.42*visibility);
      }
      // Roll off highlights so nacre and pale glass retain colour under the key.
      if(value>.86)value=.86+.14*(1-Math.exp(-7.14*(value-.86)));
      out[i+k]=255*mix(value,c*1.14+.08,glow);
    }
    const shellAlpha=mix(bead.material==='resin'?mix(alpha,1,.5):alpha,1-clamp(.32*strength)*(1-m)*(.48+.52*nz),matte);
    out[i+3]=255*mix(shellAlpha,1,visibility);
  }
  shade.height=ink?(x,y,z,nx,core)=>(sample.height?.(x,y,z,nx,core)??0)-ink(x,y,z)*.016:sample.height;
  return shade;
}
