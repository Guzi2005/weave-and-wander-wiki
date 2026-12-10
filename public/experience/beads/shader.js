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
    case 'pore':return clamp((noise(u*5,v*5,w*5)-.58)*3.2);
    case 'fleck':return clamp((noise(u*3,v*3,w*3)-.73)*6);
  }
  return 0;
}

// Object-space pigment stack, followed by a studio reflection and transmission
// pass. The two depth buffers give an optical path length for the current ray.
export function makeShader(bead,environment){
  const {layers,surface}=materialNodes(bead),base=rgb(bead.color);
  const nodes=layers.filter(n=>n.enabled).map(n=>({...n,rgb:rgb(n.color)}));
  const {roughness,metal,transmit,nacre,glow}=surface;
  const strong=environment==='strong',flat=environment==='flat';
  const rough=Math.max(.045,roughness),power=2+1.9/(rough*rough+.007);
  const pigment=[0,0,0];
  return (out,i,x,y,z,nx,ny,nz,depth)=>{
    pigment[0]=base[0];pigment[1]=base[1];pigment[2]=base[2];
    let gold=0;
    for(const node of nodes){
      const f=mask(node.type,x,y,z,node.scale,nx)*node.amount;
      if(node.type==='fleck')gold=Math.max(gold,f);
      for(let k=0;k<3;k++)pigment[k]=mix(pigment[k],node.rgb[k],f);
    }
    const key=clamp(-.54*nx-.66*ny+.52*nz);
    if(flat){
      const shade=key>.72?1.09:key>.26?.95:.78;
      for(let k=0;k<3;k++)out[i+k]=255*shade*pigment[k];
      out[i+3]=255;return;
    }
    const m=Math.max(metal,gold);
    const fresnel=.04+.96*(1-clamp(nz))**5;
    const rx=2*nx*nz,ry=2*ny*nz,rz=2*nz*nz-1;
    const softbox=clamp(-.55*rx-.68*ry+.485*rz)**power;
    const fill=clamp(.86*rx-.27*ry+.432*rz)**(.58*power);
    const env=.25+.54*clamp(-ry+.18)+.44*ease(clamp((ry-.29)/(rough+.06)));
    const reflection=(softbox*1.8+fill*.85)*(1-rough*.88)*(strong?1.35:1);
    const diffuse=(strong?.28:.52)+(strong?.92:.57)*key+.09*nz+.12*clamp(nx*.72+ny*.58);
    const caustic=clamp(.61*nx+.66*ny+.44*nz)**(5+10*(1-rough));
    const phase=9*nz+2*noise(x*3,y*3,z*3);
    for(let k=0;k<3;k++){
      const c=pigment[k],sky=env*(.93+.06*k);
      const body=c*diffuse;
      const glass=Math.exp(-(1-c)*(.42+depth*1.5))*(.44+.41*nz+.85*caustic+.14*rough);
      let value=mix(body,glass,transmit);
      value=mix(value,c*(sky+reflection*.94),m);
      value=mix(value,sky,fresnel*(1-m)*(.78-.51*rough));
      value+=reflection*(.27+.14*transmit)*(1-m);
      value+=nacre*(.059*Math.sin(phase+2.1*k)*(.3+.7*(1-nz))+.066*clamp(-ny+.2));
      // Roll off highlights so nacre and pale glass retain colour under the key.
      if(value>.86)value=.86+.14*(1-Math.exp(-7.14*(value-.86)));
      out[i+k]=255*mix(value,c*1.14+.08,glow);
    }
    out[i+3]=255*(1-transmit*(1-rough)*(.38+.18*nz)*(1-fresnel));
  };
}
