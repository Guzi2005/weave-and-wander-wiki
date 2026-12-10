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
// The flat acrylic mould has broad shoulders and a shallow waist. At 65%
// keep the original puffed outline for drawings without an explicit setting.
function cloverDie(fullness=.65){
  const flat=clamp(1-fullness/.65);
  const waist=5.65+1.95*flat;
  const quarter=path([0,-waist],[1.24,-waist,2.02+.48*flat,-8.8,5.17-.62*flat,-8.8],
    [7.49-.28*flat,-8.8,8.92,-7.1,8.92,-5.04+.49*flat],
    [8.92,-2.1-.4*flat,waist,-1.24,waist,0]);
  const loop=Array.from({length:4},(_,i)=>quarter.slice(0,-1).map(([x,y])=>[[x,y],[-y,x],[-x,-y],[y,-x]][i])).flat();
  loop.push(loop[0]);
  function die(x,y){
    const petals=bell((Math.abs(x)-4.55)/3.7)*bell((Math.abs(y)-4.55)/3.7);
    const height=(.69+.83*(1-flat)*petals)*(.44+fullness);
    return {height,displacement:0,recess:0};
  }
  return {loop,die,mark:()=>0};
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
    // Trace on the mint medallion. Each rib terminates on a longitudinal
    // ridge, leaving glass visible through the spaces between the scales.
    const gold=(r,...p)=>stroke(r,path(...p).map(([x,y])=>[(x-358)/24,(y-310)/24]));
    gold(.36,[224,278],[252,256,235,195,266,177],[282,165,303,163,315,162],[327,151],[339,170],[359,163],
      [367,184],[381,203],[401,191],[415,187],[418,220],[431,225],[421,240],[432,253],[419,265],[423,285],[413,292],[411,316],
      [384,318],[379,359,410,388,445,396],[472,406,503,392,510,370]);
    gold(.36,[224,278],[258,297],[270,265,286,254,323,244],[333,260,301,294,303,307],[290,319],[293,347],
      [293,375],[308,391],[312,407],[340,426],[352,442],[370,437],[395,451],[418,447],[438,455],[450,441],
      [471,444],[480,433],[496,428],[503,412],[538,375,527,332,495,320],[460,303,430,333,444,363],[451,380,478,381,488,366]);
    gold(.32,[488,366],[470,371,451,363,459,347],[472,319,509,337,510,370]);
    gold(.21,[244,282],[267,253],[282,230],[281,216,269,194,256,210],[245,226,268,236,281,216]);
    dot((267-358)/24,(217-310)/24,.21);
    gold(.23,[258,193],[309,189,336,202,337,241],[341,292,281,339,345,398],[385,437,481,450,514,381]);
    gold(.21,[272,179],[346,176,382,207,366,269],[355,311,338,336,365,371],[396,413,457,430,500,398]);
    gold(.22,[382,201],[397,248,375,285,384,318]);
    gold(.19,[282,226],[303,213,333,220,310,247]);
    for(const row of [
      [[286,202],[294,182],[307,166]],[[310,215],[329,192],[353,172]],[[325,234],[351,205],[378,195]],
      [[330,251],[361,231],[388,224],[419,224]],[[320,276],[358,265],[384,254],[422,254]],
      [[304,310],[333,300],[384,288],[417,284]],[[294,345],[328,331],[383,319]],
      [[296,377],[325,353],[353,337],[385,345]],[[311,399],[335,377],[361,365],[393,361]],
      [[336,424],[353,397],[380,387],[401,377]],[[363,435],[376,416],[397,401],[419,388]],
      [[397,448],[402,424],[419,410],[438,397]],[[434,446],[426,428],[440,416],[457,400]],
      [[474,438],[458,426],[464,413]],[[494,423],[480,416],[480,404]],
    ])gold(.185,...row);
    gold(.17,[386,234],[396,211],[413,216]);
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
    // Upright impression traced from the amber coin. Keep the gaps at
    // the feather tips, the open wing and the small round eye.
    const upright=([x,y])=>[(.39*(x-350)-.921*(y-255))/21.4,(.921*(x-350)+.39*(y-255))/22.6];
    const enamel=(...points)=>stroke(.278,path(...points).map(upright));
    enamel([193,309],[205,270,202,206,226,168],[265,100,327,120,388,110],[405,111,409,131,432,140],
      [449,149,463,175,432,175],[458,189,505,198,483,221],[476,230,453,219,439,215],
      [470,229,514,259,497,272],[485,282,454,265,426,252]);
    enamel([193,309],[212,321,234,359,266,359],[297,362,330,335,309,304],[351,332,421,384,430,361],
      [433,351,401,325,386,313],[425,330,433,302,369,273],[409,289,419,262,353,234],
      [383,247,378,214,346,198]);
    const [x,y]=upright([258,310]);
    dot(x,y,.64);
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
  if(shape==='clover')return cloverDie(form.fullness);
  const n=form.count??counts[shape]?.[1],key=shape+':'+n;
  if(!cache.has(key)){
    const loop=contour(shape,n);loop.push(loop[0]);
    cache.set(key,{loop,ink:engrave(shape,n)});
  }
  const {loop,ink}=cache.get(key),scale=form.pattern??1;
  const mark=(x,y)=>ink(x/scale,y/scale);
  const raised=form.imprint==='raised';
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
    const depth=(shape==='seahorse'?.58:shape==='dragonfly'?.93:.77)*m*relief;
    const displacement=raised?depth:-depth;
    return {height:dome*(.44+bulb)+displacement,displacement,recess:raised?0:.5*depth};
  }
  return {loop,die,mark};
}
