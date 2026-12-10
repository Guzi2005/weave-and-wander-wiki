import {counts} from './czech.js';

// Coordinates in the same 18-unit local frame as the thread bore.
// A smooth outline, a double-sided dome and a die impression share one frame.
const pi=Math.PI,tau=2*pi;
const bell=x=>Math.exp(-x*x);
const clamp=x=>Math.max(0,Math.min(1,x));
const polar=(n,f)=>Array.from({length:n},(_,i)=>f(tau*i/n));
function path(start,...segments){
  const points=[start];
  for(const s of segments){
    if(s.length===2){points.push(s);continue;}
    const [ax,ay]=points.at(-1),[b,c,d,e,f,g]=s;
    for(let i=1;i<=12;i++){
      const t=i/12,u=1-t;
      points.push([u**3*ax+3*u*u*t*b+3*u*t*t*d+t**3*f,u**3*ay+3*u*u*t*c+3*u*t*t*e+t**3*g]);
    }
  }
  return points;
}
function contour(shape,n){
  switch(shape){
    case 'plumpFlower':return polar(24*n,a=>{
      const d=Math.acos(Math.cos(n*a))/n;
      const l=5.15,r=4.4;
      const radius=l*Math.cos(d)+Math.sqrt(r*r-(l*Math.sin(d))**2);
      return [radius*Math.sin(a),radius*Math.cos(a)];
    });
    case 'songbird':return path([-12.6,-5],[-12,-6,-9.7,-5.5,-6.7,-4.1],[-3,-5.2,-1,-5.6,2,-4.1],
      [4.1,-7.3,8.3,-7.1,10,-4.8],[12.7,-3.8],[10,-2],[9.4,.3,7.5,1.3,6,1.3],
      [2.6,7.4,-6.4,7.4,-9.2,1.4],[-10,.1,-10.1,-1.7,-10.3,-2.5],[-11.6,-3.2,-12.6,-4.1,-12.6,-5]);
    case 'dragonfly':return path([-5.8,-9],[5.8,-9],[7.2,-9,7.9,-8,7.45,-6.2],[5,7.48],
      [4.8,8.7,4.4,9,3.15,9],[-3.15,9],[-4.4,9,-4.8,8.7,-5,7.48],[-7.45,-6.2],[-7.9,-8,-7.2,-9,-5.8,-9]);
    case 'seahorse':return polar(96,a=>[9*Math.cos(a),9*Math.sin(a)]);
    case 'birdCoin':return polar(88,a=>[9.25*Math.cos(a),8.66*Math.sin(a)]);
    case 'pressedLeaf':return path([0,-9.9],[1.4,-9.4,1.4,-7.85,2.2,-7],[7.9,-1.9,5.8,4.7,1.1,8.2],
      [.5,8.8,.68,9.9,0,10],[-1,9.7,-.9,8.8,-2,8],[-7.1,3,-6.1,-3.1,-1.7,-7.5],[-1,-8.2,-.73,-9.7,0,-9.9]);
    case 'butterfly':{
      const half=path([0,-4.24],[1,-4.6,1.55,-3.5,1.8,-2.9],[4,-5.6,10.5,-8.85,11.72,-6.1],
        [12.48,-3.5,10.3,-.9,8.25,.58],[10,6.6,5.3,9.3,1.6,4.25],[.96,5.4,-.02,5.6,0,5.6]);
      return [...half,...half.slice(1,-1).reverse().map(([x,y])=>[-x,y])];
    }
    case 'rayHeart':return path([0,-6.6],[6,-10.08,10.5,-5.55,8.65,.16],[7.6,3.35,2.8,8.4,0,9.12],
      [-2.8,8.4,-7.6,3.35,-8.65,.16],[-10.5,-5.55,-6,-10.08,0,-6.6]);
  }
}

// Bake the engraving once per die. The same continuous field displaces
// the glass and locates enamel/metal, independent of rotation and zoom.
const resolution=16,width=30*resolution,height=24*resolution;
function engrave(shape,n){
  const data=new Uint8Array(width*height);
  function stroke(radius,points){
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[bx,by]=points[i],dx=bx-x,dy=by-y,len=dx*dx+dy*dy||1;
      const margin=radius*1.55;
      const x0=Math.floor((15+Math.min(x,bx)-margin)*resolution),x1=Math.ceil((15+Math.max(x,bx)+margin)*resolution);
      const y0=Math.floor((12+Math.min(y,by)-margin)*resolution),y1=Math.ceil((12+Math.max(y,by)+margin)*resolution);
      for(let r=y0;r<=y1;r++)for(let c=x0;c<=x1;c++){
        const u=c/resolution-15-x,v=r/resolution-12-y,t=clamp((u*dx+v*dy)/len);
        const f=clamp(1.45-Math.hypot(u-t*dx,v-t*dy)/radius),k=r*width+c;
        data[k]=Math.max(data[k],Math.round(255*f*f*(3-2*f)));
      }
    }
  }
  const dot=(x,y,r)=>stroke(r,[[x,y],[x,y]]);
  if(shape==='plumpFlower'){
    for(let i=0;i<n;i++){
      const a=(i+.5)*tau/n;
      stroke(.245,[[0,0],[8.8*Math.sin(a),8.8*Math.cos(a)]]);
    }
  }else if(shape==='songbird'){
    dot(6.45,-3.75,.72);
    stroke(.38,path([-6.2,1.26],[-2.1,4,1.25,2.85,4.15,-.38]));
    for(let i=0;i<3;i++)stroke(.31,path([-8+i*.74,-3.17+i*1.46],[-6,-3+i*1.38,-3.1,-1.8+i*1.22,-1.4+i*.14,-1.5+i*1.13]));
    stroke(.26,[[9.5,-4.3],[10.55,-3.71]]);
  }else if(shape==='dragonfly'){
    stroke(.57,[[-.68,-4.26],[.68,-4.26]]);stroke(.48,[[0,-4.2],[0,-.22]]);
    dot(0,-1.22,.92);
    for(let i=0;i<13;i++)dot(0,-.16+.5*i,.49-.014*i);
    for(const s of [-1,1]){
      stroke(.55,path([0,-2],[s*2.1,-1.85,s*2.85,-2.35,s*4.05,-3.81]));
      stroke(.66,path([0,-1.25],[s*1.56,-1.5,s*2.83,-.84,s*3.77,-.24]));
      stroke(.25,path([s*.32,-.72],[s*1.1,-.23,s*1.78,.43,s*1.94,1.62]));
    }
  }else if(shape==='seahorse'){
    const spine=path([.22,-5.82],[4.3,-5.36,3.42,-2.62,-.95,-.96],[-5,.45,-3.3,5.1,-.35,5.62]);
    const sides=[[],[]];
    for(let i=0;i<spine.length;i++){
      const [x,y]=spine[i],[x0,y0]=spine[Math.max(0,i-1)],[x1,y1]=spine[Math.min(spine.length-1,i+1)];
      const d=Math.hypot(x1-x0,y1-y0),u=(y1-y0)/d,v=-(x1-x0)/d;
      const t=i/(spine.length-1),r=1.6+Math.sin(pi*t)*.65-1.15*t**3;
      sides[0].push([x-u*r,y-v*r]);sides[1].push([x+u*r,y+v*r]);
      if(i%2===0){
        stroke(.19,[sides[0][i],[x,y],sides[1][i]]);
        if(i<19)stroke(.22,[sides[1][i],[x+u*(r+.58),y+v*(r+.58)]]);
      }
    }
    sides.forEach(l=>stroke(.31,l));stroke(.24,spine);
    stroke(.33,path([.42,-7.1],[-1.8,-7.28,-2.5,-5.82,-3.35,-5.22],[-5.24,-4.36],[-4.7,-3.33],[-2.41,-4.09],[-.1,-3.75]));
    dot(-1.04,-5.61,.51);
    stroke(.42,path([-.54,5.58],[5.4,7.47,5.18,1.63,2.4,2.26],[.92,2.56,1.36,4.49,2.61,4.1]));
  }else if(shape==='pressedLeaf'){
    stroke(.31,path([0,-8.5],[.53,-2,-.49,4,.09,8.02]));
    for(let i=0;i<n;i++)for(const sign of [-1,1]){
      const t=i/(n-1),y=-3.68+t*10.1,end=sign*(2.56+1.7*Math.sin(t*pi));
      stroke(.29,path([0,y],[end*.34,y-.9,end*.68,y-1.03,end,y-2.82]));
    }
  }else if(shape==='butterfly'){
    for(const s of [-1,1]){
      stroke(.24,path([s*1.44,-2.83],[s*1.06,-.9,s*1.9,1.4,s*1.46,4.5]));
      stroke(.21,path([s*1.64,1.4],[s*3,-.12,s*6,-.42,s*8.36,.66]));
    }
  }else if(shape==='rayHeart'){
    for(let i=0;i<n;i++){
      const a=tau*i/n,s=Math.sin(a),c=Math.cos(a),l=7.72-1.82*Math.max(0,c)**8;
      stroke(.23,[[1.12*s,-.78-1.12*c],[l*s,-.78-l*c]]);
    }
    dot(0,-.78,.57);
  }else if(shape==='birdCoin'){
    stroke(.27,path([-6.65,-1.48],[-4.96,-2.22],[-4.65,-5.48,-.92,-6.23,1.38,-4.98],
      [5.19,-3.12,6.04,1.55,5.38,4.76],[4.68,5.63,3.34,3.45,2.76,3.28],
      [3.32,5.88,.88,6.72,.03,3.64],[-1.13,5.48,-3.13,5.19,-2.53,2.47],
      [-4.85,3.47,-5.8,1.76,-4.53,.11],[-6.65,-1.48]));
    dot(-2.74,-2.5,.48);
    stroke(.23,path([-.65,-2.37],[1.54,-2.4,3.05,-1.04,3.75,1.91],[2.8,1.84,2.13,1.43,1.66,.62],
      [1.92,2.67,.54,2.06,-.1,.38],[-.39,1.49,-1.5,1.59,-1.68,.17]));
  }
  return (x,y)=>{
    const u=(x+15)*resolution,v=(y+12)*resolution,i=Math.floor(u),j=Math.floor(v);
    if(i<0||i>=width-1||j<0||j>=height-1)return 0;
    const k=i+j*width,a=u-i,b=v-j;
    return ((data[k]*(1-a)+data[k+1]*a)*(1-b)+(data[k+width]*(1-a)+data[k+width+1]*a)*b)/255;
  };
}
const cache=new Map();
export function dieFor(shape,form={}){
  const n=form.count??counts[shape]?.[1],key=shape+':'+n;
  if(!cache.has(key)){
    const loop=contour(shape,n);loop.push(loop[0]);
    cache.set(key,{loop,ink:engrave(shape,n)});
  }
  const {loop,ink}=cache.get(key),scale=form.pattern??1;
  const mark=(x,y)=>ink(x/scale,y/scale);
  const raised=shape==='dragonfly'||shape==='seahorse';
  const bulb=form.fullness??.65,relief=form.relief??.75;
  function die(x,y){
    const r=Math.hypot(x,y);
    const m=shape==='plumpFlower'?bell(r*Math.sin(Math.acos(-Math.cos(n*Math.atan2(x,y)))/n)/(.4*scale))*clamp((8.8*scale-r)*2):mark(x,y);
    let dome=.48*bell(r/7.2);
    if(shape==='plumpFlower'){
      const a=Math.atan2(x,y),cos=Math.cos(Math.acos(Math.cos(n*a))/n);
      dome=.64+2.06*bell(Math.sqrt(Math.max(0,r*r+22.09-9.4*r*cos))/3.95);
    }else if(shape==='butterfly'){
      dome=1.35*bell(x/1.38)*bell(y/5)+1.15*bell((Math.abs(x)-5.63)/3.7)*bell((Math.abs(y)-3)/2.61);
    }else if(shape==='songbird')dome=1.43*bell((x+2.4)/5.6)*bell(y/2.38)+.73*bell((x-6.33)/3.4)*bell((y+3.5)/2.9);
    else if(shape==='pressedLeaf')dome=1.2*bell(x/3.65)*bell(y/8);
    else if(shape==='rayHeart')dome=.96*bell((Math.abs(x)-3.4)/4.9)*bell(y/6.4);
    return {height:dome*(.44+bulb)+(raised?1.09:-.77)*m*relief,recess:raised?0:.38*m*relief};
  }
  return {loop,die,mark};
}
