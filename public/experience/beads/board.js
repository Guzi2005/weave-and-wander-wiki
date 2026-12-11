// The grooves use the same arc-length samples and units as the thread.
// Cache the milled surface in its own coordinates. Only the projection
// needs to change while the user tilts the board.
import {beadWidth} from './mesh.js';
import {beadSupport} from './render.js';
export const boards={none:'无底座',walnut:'黑胡桃木',flock:'灰色植绒'};
const tau=2*Math.PI;
const clamp=t=>Math.min(1,Math.max(0,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const box=(x,y,w,h,r)=>{
  const u=Math.abs(x)-w+r,v=Math.abs(y)-h+r;
  return Math.min(Math.max(u,v),0)+Math.sqrt(Math.max(0,u)**2+Math.max(0,v)**2)-r;
};
function random(x,y){
  let h=Math.imul(x,73856093)^Math.imul(y,19349663);
  h=Math.imul(h^(h>>>13),0x45d9f3b);
  return ((h^(h>>>16))>>>0)/4294967296-.5;
}
function wood(x,y){
  const axis=y+.115*x+2.7*Math.sin(.028*x+.019*y)+1.1*Math.sin(.049*x-.03*y);
  const ring=Math.sqrt((axis-22)**2+.057*(x-48)**2+680);
  const knot=ring*.8+axis*.52+Math.sin(.167*axis+.024*x)*.77;
  const f=Math.sin(1.91*knot+.6*Math.sin(5.6*axis));
  return 9*Math.sin(.16*axis)+4*Math.cos(.69*knot)+4*f-10*Math.max(0,f)**8+
    7*random(Math.floor(.108*x),Math.floor(axis*2))+5*Math.sin(knot*5.4);
}

export function boardSpec(layers,mode,material,layout){
  const chain=mode==='necklace',spread=chain?27:34;
  const length=Math.max(...layers.map(l=>l.length));
  let pixelsPerMm;
  const tracks=layers.map((layer,i)=>{
    const plan=layout(layer,{pitch:0,mode}),scale=layer.length/length;
    const {radius,positions}=plan;
    if(scale===1)pixelsPerMm=plan.pixelsPerMm;
    const half=Math.max(8,...positions.map(p=>9*p.scale*scale));
    return {scale,radius:radius*scale,dy:(i-(layers.length-1)/2)*spread,half:Math.min(42,Math.ceil((half+4)/2)*2)};
  });
  const margin=Math.max(...tracks.map(t=>t.half))+16;
  const rise=spread*(layers.length-1)/2;
  const well=Math.min(...tracks.map(t=>t.radius-t.half-Math.abs(t.dy)-21));
  const wells=well<=24?[]:chain?[-1,1].map(sign=>{
    const size=Math.min(60,well*.77),w=Math.min(32,well*.43);
    return {x:0,y:sign*(size/2+4),w,h:size/2-2,r:Math.min(12,w*.45)};
  }):[{x:0,y:0,w:well,h:well,r:well}];
  return {mode,material,length,tracks,wells,pixelsPerMm,rx:(chain?83:150)+margin,ry:150+margin+rise,rise};
}
// Undo the same perspective and recessed floor height used by the board renderer.
export function wellPoint(spec,pitch,point,radius=0){
  const sin=Math.sin(pitch),cos=Math.cos(pitch);
  if(cos<.1)return null;
  const y=(point.y+(radius-9)*sin)/(cos+.18*point.y*sin/150);
  const x=point.x*(1-.18*y*sin/150);
  const index=spec.wells.findIndex(w=>box(x-w.x,y-w.y,w.w,w.h,w.r)<=0);
  if(index<0)return null;
  const w=spec.wells[index];
  return {well:index,u:(x-w.x)/w.w,v:(y-w.y)/w.h};
}

// Inside a well, keep the centre one bead radius away from the rounded rim.
export function sampleTarget(spec,pitch,point,samples,sample){
  const pos=wellPoint(spec,pitch,point,sample.height??sample.radius);
  if(!pos)return null;
  const w=spec.wells[pos.well],inset=sample.radius+5;
  const r=Math.max(0,w.r-inset);
  const x=pos.u*w.w,y=pos.v*w.h;
  const cx=Math.sign(x)*Math.min(Math.abs(x),w.w-inset-r);
  const cy=Math.sign(y)*Math.min(Math.abs(y),w.h-inset-r);
  const k=Math.min(1,r/(Math.hypot(x-cx,y-cy)||1));
  const tx=cx+(x-cx)*k,ty=cy+(y-cy)*k;
  if(samples.some(p=>p!==sample&&Math.hypot(tx+w.x-p.x,ty+w.y-p.y)<sample.radius+p.radius+.65))return null;
  return {well:pos.well,u:tx/w.w,v:ty/w.h,x:tx+w.x,y:ty+w.y};
}

// Rolling a bead or varying an unlocked pearl does not create another style.
export function strandSamples(beads){
  const kinds=new Map();
  for(const bead of beads){
    const {angle,seed,...style}=bead;
    if(bead.locked)style.seed=seed;
    const key=JSON.stringify(style,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?
      Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
    const row=kinds.get(key);
    if(row)row.count++;
    else kinds.set(key,{bead,count:1});
  }
  return [...kinds.values()];
}

// Entries are physical beads, not references to recipes on the strand. Pin
// their actual positions when moving one so a neighbour cannot fill its gap.
export function movedSamples(entries,samples,sample,target){
  const positions=new Map(samples.map(p=>[p.entry,p===sample?target:p]));
  return entries.map(entry=>{
    const position=positions.get(entry);
    if(!position)return entry;
    const {well,u,v}=position;
    return {...entry,well,u,v};
  });
}

export function takeSample(entries,sample){
  return sample?entries.filter(entry=>entry!==sample.entry):entries;
}

// The same packing pass handles restored positions, manual drops and presets.
// A full well rejects additional beads without shrinking or moving earlier ones.
function placeSample(spec,placed,entry){
  const {bead,well,u,v,copy}=entry,scale=spec.pixelsPerMm;
  const basin=spec.wells[well]??spec.wells[0];
  if(!basin)return;
  const radius=bead.size*scale*.5*Math.max(1,beadWidth(bead),bead.form?.depth??1);
  if(radius+5>Math.min(basin.w,basin.h))return;
  const angle=copy===undefined?.48:.48+copy*1.93;
  for(let j=0;j<280;j++){
    const d=Math.sqrt(j/280)*Math.max(basin.w,basin.h)*1.65;
    const x=u*basin.w+Math.cos(j*2.4+angle)*d,y=v*basin.h+Math.sin(j*2.4+angle)*d;
    if(box(x,y,basin.w,basin.h,basin.r)>-radius-5+1e-7)continue;
    if(placed.some(p=>(x+basin.x-p.x)**2+(y+basin.y-p.y)**2<(radius+p.radius+.65)**2))continue;
    const sample={x:x+basin.x,y:y+basin.y,radius,height:scale*bead.size*beadSupport(bead)/2,
      bead,scale:scale*bead.size/18,angle,custom:copy===undefined,entry,
      well:spec.wells.indexOf(basin),u:x/basin.w,v:y/basin.h};
    placed.push(sample);
    return sample;
  }
}

export function sampleLayout(spec,entries=[]){
  const placed=[];
  for(const entry of entries)if(entry.used===undefined)placeSample(spec,placed,entry);
  return placed;
}

// Only preset selection creates stock. Give every recipe a chance before
// placing extra copies, and keep manually placed beads ahead of the new batch.
export function presetSamples(spec,beads,previous,limit,random=Math.random){
  const entries=previous.filter(p=>p.copy===undefined&&p.used===undefined);
  if(!spec.wells.length||!beads.length)return entries;
  const placed=sampleLayout(spec,entries);
  const kinds=strandSamples(beads).map(({bead})=>({bead,total:1+Math.floor(random()*3)}));
  for(let i=kinds.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [kinds[i],kinds[j]]=[kinds[j],kinds[i]];
  }
  let well=Math.floor(random()*spec.wells.length);
  for(let copy=0;copy<3;copy++)for(const {bead,total} of kinds){
    if(entries.length>=limit)return entries;
    if(copy>=total)continue;
    const t=random()*Math.PI*2,r=.64*Math.sqrt(random());
    for(let i=0;i<spec.wells.length;i++){
      const entry={bead:{...bead},copy,well:(well+i)%spec.wells.length,u:r*Math.cos(t),v:r*Math.sin(t)};
      const sample=placeSample(spec,placed,entry);
      if(!sample)continue;
      entry.u=sample.u;entry.v=sample.v;
      entries.push(entry);
      well=(entry.well+1)%spec.wells.length;
      break;
    }
  }
  return entries;
}

function ruler(ctx,spec,point){
  const {material,mode,length,tracks}=spec;
  if(tracks.length!==1)return;
  const {half,radius}=tracks[0];
  const stride=[.5,1,2,5,10,20,50].find(n=>length/n<60)??50;
  const labelStep=length/stride>36?2:1;
  const ink=material==='walnut'?'rgba(251,217,165,.85)':'rgba(54,58,57,.78)';
  ctx.strokeStyle=ink;ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.lineWidth=.64;ctx.font='600 6.7px system-ui';
  const labels=[];
  for(let j=0;j*stride<=length/2;j++){
    const d=j*stride;
    for(const sign of j===0||d===length/2?[1]:[-1,1]){
      if(j&&d!==length/2&&length/2-d<stride*.42)continue;
      const {x,y,angle}=point(Math.PI+sign*d*tau/length,0,mode);
      const offset=half+11.35;
      const lx=x*radius-Math.sin(angle)*offset,ly=y*radius+Math.cos(angle)*offset;
      const label=!(j%labelStep);
      if(labels.some(([a,b])=>(lx-a)**2+(ly-b)**2<(label?13:5)**2))continue;
      if(label)labels.push([lx,ly]);
      ctx.save();ctx.translate(x*radius,y*radius);ctx.rotate(angle-Math.PI);
      ctx.translate(0,-half-3);
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,j%labelStep?-2:-3.3);ctx.stroke();
      if(label){
        ctx.translate(0,-8.35);
        if(mode==='necklace'){ctx.beginPath();ctx.arc(0,0,5.05,0,tau);ctx.stroke();}
        if(Math.cos(angle)>0)ctx.rotate(Math.PI);
        ctx.fillText(String(d),0,.25,9);
      }
      ctx.restore();
    }
  }
}
export function bakeBoard(spec,point,preview=false){
  const {rx,ry,tracks,material,mode}=spec;
  const chain=mode==='necklace',walnut=material==='walnut';
  const k=preview?.8:Math.min(2.7,610/ry),w=Math.ceil((rx+2)*k)*2,h=Math.ceil((ry+2)*k)*2;
  const tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
  tile.width=w;tile.height=h;
  const ctx=tile.getContext('2d',{willReadFrequently:true});
  ctx.setTransform(k,0,0,k,w/2,h/2);ctx.lineJoin='round';
  // Nested strokes rasterise a rounded transverse channel profile.
  ctx.globalCompositeOperation='lighten';
  for(const track of tracks){
    ctx.beginPath();
    for(let j=0;j<240;j++){
      const p=point(j*tau/240,0,mode);
      ctx.lineTo(p.x*track.radius,p.y*track.radius+track.dy);
    }
    ctx.closePath();
    for(let n=40;n>=1;n-=preview?4:1){
      const d=n/40,col=Math.round(255*(1-ease((d-.28)/.72)));
      ctx.lineWidth=2*track.half*d;ctx.strokeStyle='rgb('+col+','+col+','+col+')';ctx.stroke();
    }
  }
  const channel=ctx.getImageData(0,0,w,h).data;
  const height=new Float32Array(w*h),pigment=ctx.createImageData(w,h);
  const {wells}=spec;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=(i-w/2)/k,y=(j-h/2)/k,index=j*w+i;
    const border=chain?-box(x,y,rx,ry,y>0?rx*.83:28):-box(x,y,rx,ry,rx);
    if(border<0){height[index]=-20;continue;}
    let recess=0;
    for(const basin of wells)recess=Math.max(recess,ease(-box(x,y-basin.y,basin.w,basin.h,basin.r)/(chain?7:9)));
    const groove=channel[4*index]/255;
    height[index]=-1-4*(1-ease(border/5))-Math.max(10*groove,8*recess);
  }
  const pixels=pigment.data;
  for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
    const index=j*w+i,z=height[index];
    if(z<=-20)continue;
    const x=(i-w/2)/k,y=(j-h/2)/k;
    const dx=((height[index+1]<=-20?z:height[index+1])-(height[index-1]<=-20?z:height[index-1]))*k*.5;
    const dy=((height[index+w]<=-20?z:height[index+w])-(height[index-w]<=-20?z:height[index-w]))*k*.5;
    const light=(.81+.34*dx+.51*dy)/Math.sqrt(1+dx*dx+dy*dy);
    const shade=(.4+.74*light)*(1+.019*(z+1))*(1-.038*y/ry);
    const grain=preview?8*random(i,j):walnut?wood(x,y)+9*random(i,j):22*random(i,j)+9*random(i>>1,j>>1)+5*random(i>>3,j>>3);
    const p=index*4;
    pixels[p]=((walnut?116:182)+grain)*shade;
    pixels[p+1]=((walnut?75:184)+grain*(walnut?.77:1))*shade;
    pixels[p+2]=((walnut?51:181)+grain*(walnut?.56:1))*shade;
    pixels[p+3]=255;
  }
  ctx.globalCompositeOperation='source-over';ctx.putImageData(pigment,0,0);
  ruler(ctx,spec,point);
  return {w,h,k,rx,ry,height,walnut,color:ctx.getImageData(0,0,w,h).data};
}

// Walk each projected column from the far lip towards the viewer. A raised
// lip naturally hides the far part of a well. Extrude the near edge to the foot.
function project(canvas,surface,pitch,quick){
  const {w,h,k,rx,ry,height,walnut,color}=surface;
  const sine=Math.sin(pitch),cosine=Math.cos(pitch),dir=sine<0?-1:1;
  const density=quick?1.35:2.85,halfW=Math.ceil((rx+2)*1.32),halfH=Math.ceil((ry+2)*1.4+16);
  const W=Math.ceil(halfW*density)*2,H=Math.ceil(halfH*density)*2;
  if(canvas.width!==W)canvas.width=W;
  if(canvas.height!==H)canvas.height=H;
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(W,H),out=image.data;
  const depth=quick?null:new Float32Array(W*H).fill(-Infinity);
  const last=new Int32Array(W).fill(-1);
  for(let j=0;j<h;j+=quick&&k>2?2:1){
    const row=dir>0?j:h-1-j,y=(row-h/2)/k;
    const m=1/(1-.18*y*sine/150),step=k/(density*m);
    const d=y*cosine;
    for(let col=0;col<W;col++){
      const x=Math.round((col-W/2)*step+w/2),i=row*w+x;
      const side=x<0||x>=w||height[i]<=-20;
      const from=last[col];
      if(side&&from<0)continue;
      const z=side?-19:height[i],to=Math.round(H/2+(d-z*sine)*density*m);
      const p=4*i;
      const begin=from<0?to:from+dir;
      for(let v=begin;dir*(to-v)>=0;v+=dir){
        const dst=(v*W+col)*4;
        if(depth)depth[dst/4]=y*sine+(side?-1-18*(v-from)/(to-from):z)*cosine;
        if(side){
          const t=(v-from)/(to-from),u=(col-W/2)/(density*halfW);
          const light=.82-.19*t-.24*u-.28*u*u+.07*random(col,v);
          const grain=walnut?7*Math.sin(35*t+.03*col)+5*Math.sin(.042*col):0;
          out[dst]=(walnut?105:164)*light+grain;
          out[dst+1]=(walnut?65:167)*light+grain;
          out[dst+2]=(walnut?42:165)*light+grain;
        }else{
          out[dst]=color[p];out[dst+1]=color[p+1];out[dst+2]=color[p+2];
        }
        out[dst+3]=255;
      }
      last[col]=side?-1:to;
    }
  }
  ctx.putImageData(image,0,0);
  canvas.boardDepth=depth?{depth,W,H,halfW,halfH}:null;
  return {x:-halfW,y:-halfH,width:halfW*2,height:halfH*2};
}
export function boardRenderer(canvas,point,signal,onReady){
  let key,surface,view,bounds,worker,timer,current;
  // Exports require a complete surface immediately. Interactive edits get a
  // small preview while a worker bakes the grain and height map off-thread.
  function ready(id,baked){
    if(id!==key||signal.aborted)return;
    surface=baked;
    bounds=project(canvas,surface,current.pitch,current.quick);
    onReady?.();
  }
  if(signal&&typeof Worker==='function'&&typeof OffscreenCanvas==='function'){
    try{
      worker=new Worker(new URL('./board-worker.js',import.meta.url),{type:'module'});
      worker.onmessage=({data})=>ready(data.id,data.surface);
      worker.onerror=()=>{
        worker.terminate();worker=null;clearTimeout(timer);
        if(current)ready(key,bakeBoard(current.spec,point));
      };
      signal.addEventListener('abort',()=>{clearTimeout(timer);worker?.terminate();},{once:true});
    }catch{worker=null;}
  }
  function render(spec,pitch,quick=false){
    const id=JSON.stringify(spec);
    current={spec,pitch,quick};
    if(key!==id){
      key=id;surface=bakeBoard(spec,point,!!worker);view=null;
      if(worker){
        clearTimeout(timer);
        timer=setTimeout(()=>worker.postMessage({id,spec}),60);
      }
    }
    const camera=pitch+':'+quick;
    if(view!==camera){bounds=project(canvas,surface,pitch,quick||surface.k<1);view=camera;}
    return bounds;
  }
  render.surface=()=>surface;
  return render;
}
