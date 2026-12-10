import {isCut} from './cuts.js';
import {toGraph} from './graph.js';
import {materialNodes} from './materials.js';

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
function compile(graph,base){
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
        invert:()=>1-a[3],range:()=>mix(low[3],high[3],a[3]),
        multiply:()=>a[3]*b[3],add:()=>clamp(a[3]+b[3]),max:()=>Math.max(a[3],b[3]),
      }[type]??((x,y,z,nx)=>mask(type,x,y,z,values.scale,nx)*gain[3]);
      steps.push((x,y,z,nx)=>{s[0]=s[1]=s[2]=s[3]=fn(x,y,z,nx);});
    }
    return s;
  }
  // Height is a separate, minimal pass. Disconnected nodes do no work.
  const height=input(output,'bump'),heightSteps=steps.slice();
  const surface=Object.fromEntries(Object.keys(output.values).map(key=>[key,input(output,key)]));
  const sample=(x,y,z,nx)=>{
    for(let i=0;i<steps.length;i++)steps[i](x,y,z,nx);
    return surface;
  };
  if(output.links.bump&&output.values.strength>0)sample.height=(x,y,z,nx)=>{
    for(let i=0;i<heightSteps.length;i++)heightSteps[i](x,y,z,nx);
    return height[3]*output.values.strength;
  };
  return sample;
}

export function makeShader(bead,environment){
  const sample=compile(toGraph(materialNodes(bead)),rgb(bead.color));
  const strong=environment==='strong',flat=environment==='flat',gem=isCut(bead.shape);
  function shade(out,i,x,y,z,nx,ny,nz,depth,rear=0){
    const p=sample(x,y,z,nx),pigment=p.color;
    const rough=Math.max(.045,p.roughness[3]),power=2+1.9/(rough*rough+.007);
    const m=p.metal[3],strength=p.transmit[3],transmit=clamp(strength),nacre=p.nacre[3],glow=p.glow[3];
    const key=clamp(-.54*nx-.66*ny+.52*nz);
    if(flat){
      const shade=key>.72?1.09:key>.26?.95:.78;
      for(let k=0;k<3;k++)out[i+k]=255*shade*pigment[k];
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
    const clear=clamp(.64*strength)*(1-.8*rough*rough)*(1-m);
    const alpha=1-clear*(1-fresnel)*(1-.77*edge)*(1-.58*Math.min(1,reflection))*
      (1-.69*Math.min(1,Math.abs(returnLight)+Math.abs(crown)*.7));
    for(let k=0;k<3;k++){
      const c=pigment[k],sky=env*(.93+.06*k);
      const body=c*diffuse;
      const absorption=Math.exp(-(1-c)*(.35+path*1.65+edge*.88));
      const glass=absorption*(.42+.48*nz+.82*caustic+.16*rough+.59*returnLight+.76*crown)
        +.13*clamp(-returnLight)*(.7+.19*k)+.13*clamp(crown);
      let value=mix(body,glass,transmit);
      value=mix(value,c*(.22+sky*.93-.34*horizon+.3*clamp(ry)+reflection*1.06),m);
      value=mix(value,sky,fresnel*(1-m)*(.78-.51*rough));
      value+=reflection*(.27+.14*transmit)*(1-m);
      if(nacre)value+=nacre*(.11*Math.sin(phase+2.1*k)*(.27+.73*(1-nz))+.08*clamp(-ny+.2));
      // Roll off highlights so nacre and pale glass retain colour under the key.
      if(value>.86)value=.86+.14*(1-Math.exp(-7.14*(value-.86)));
      out[i+k]=255*mix(value,c*1.14+.08,glow);
    }
    out[i+3]=255*alpha;
  }
  shade.height=sample.height;return shade;
}
