import {Vector3} from '../../../vendor/three/build/three.module.js';
import {strandLayers,strandLayout,knotDrawing} from '../model.js';
import {cordStrokes,defaultCord} from '../cord.js';
import {beadWidth} from '../mesh.js';
import {beadStamp} from '../facets.js';
import {WRIST_ASPECT} from './wrist.js';

const turn=2*Math.PI;

// Allocate the design's spacing by length along the hanging cord. Uniform
// angles would crowd the sides of a long necklace and stretch its centre.
function necklaceAngles(drop){
  const arc=[0],count=128;
  for(let i=1;i<=count;i++){
    const mid=turn*(i-.5)/count,s=Math.sin(mid),c=Math.cos(mid);
    arc.push(arc.at(-1)+Math.hypot(c,(c>0?drop:.24)*s,.74*s)*turn/count);
  }
  return {length:arc.at(-1),angle(fraction){
    const distance=fraction*arc.at(-1);
    let i=1;while(i<count&&arc[i]<distance)i++;
    return turn*(i-1+(distance-arc[i-1])/(arc[i]-arc[i-1]))/count;
  }};
}

export async function braceletRenderer(canvas,design){
  const ctx=canvas.getContext('2d'),cache=new Map(),neck=design.mode==='necklace';
  const spriteSpan=b=>b.knot?Math.max(54,40*(1.3+(b.knot.length+b.knot.diameter)/b.size)):Math.max(36,20*beadWidth(b));
  async function sprite(bead){
    const image=new Image(128,128);
    const span=spriteSpan(bead);
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="${-span/2} ${-span/2} ${span} ${span}">`+
      knotDrawing(bead,{angle:0},.28,design.environment,'stone')+beadStamp(bead,0,'stone',.28,design.environment)+'</svg>';
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    await image.decode();return image;
  }
  const layers=strandLayers(design).filter(layer=>layer.beads.length);
  // Set each row against its neighbour along the forearm; choose neckline
  // lengths from each design and separate equal-length strands at the chest.
  let offset=0,previousHalf=0,lastDrop=0;
  const drops=new Map();
  for(const layer of [...layers].sort((a,b)=>a.length-b.length)){
    const drop=Math.max(.73,Math.min(6.7,.92+(layer.length-38)*.068),lastDrop+.29);
    drops.set(layer,drop);lastDrop=drop;
  }
  const rows=await Promise.all(layers.map(async (layer,index)=>{
    const {positions,radius}=strandLayout(layer,{pitch:0});
    const half=Math.max(0,...positions.map(p=>p.scale*9/radius));
    if(index)offset+=previousHalf+half;
    const shift=offset;
    previousHalf=half;
    const drop=drops.get(layer),arc=neck?necklaceAngles(drop):null;
    const beads=await Promise.all(positions.map(async({angle,scale},i)=>{
      const bead=layer.beads[i];
      const key=JSON.stringify(bead);
      if(!cache.has(key))cache.set(key,sprite(bead));
      return {angle:arc?arc.angle(angle/turn):angle,scale:arc?bead.size*arc.length/(layer.length*10*18):scale/radius,
        span:spriteSpan(bead),image:await cache.get(key)};
    }));
    return {shift,drop,beads,cord:layer.cord??defaultCord,unitsPerMm:(arc?.length??turn)/(layer.length*10)};
  }));
  const a=new Vector3(),b=new Vector3(),axis=new Vector3();
  return (pose,mirror,worn=true)=>{
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
    const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
    if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    if(!pose)return;
    if(mirror){ctx.translate(w,0);ctx.scale(-1,1);}
    let radius=pose.radius;
    if(!worn)radius=Math.min(radius,h*.65/(neck?lastDrop+.5:1.5+offset));
    ctx.translate(pose.x,pose.y);
    a.set(1,0,0).applyQuaternion(pose.basis);
    b.set(0,1,0).applyQuaternion(pose.basis);
    axis.set(0,0,1).applyQuaternion(pose.basis);
    // The visible arc ends at the two screen-space tangencies, not at a
    // fixed depth. Only the outer tips of beads turning behind the arm show.
    const wrap=!neck&&worn&&Math.hypot(axis.x,axis.y)>.16;
    const normal=Math.atan2(axis.x,-axis.y),nx=Math.cos(normal),ny=Math.sin(normal);
    const an=a.x*nx+a.y*ny,bn=(b.x*nx+b.y*ny)*WRIST_ASPECT;
    const edge=Math.hypot(an,bn);
    const sign=Math.sign(b.z*an-a.z*bn);
    const visible=[];
    for(const row of rows){
      function project(t){
        const s=Math.sin(t),c=Math.cos(t);
        const vertical=neck?(c>0?row.drop:.24):WRIST_ASPECT;
        const y=vertical*c,z=neck?-.74*c:-row.shift;
        const dz=neck ? .74*s : 0;
        // Only the body-facing side of the loop is obscured. The lower
        // part of a necklace lies on the front of the chest.
        const depth=neck?a.z*s-axis.z*.74*c:a.z*s+b.z*y;
        const depthSpan=neck?Math.hypot(a.z,axis.z*.74):Math.hypot(a.z,b.z*WRIST_ASPECT);
        const behind=wrap?sign*(an*c-bn*s)/edge:0;
        return {x:radius*(a.x*s+b.x*y+axis.x*z),y:radius*(a.y*s+b.y*y+axis.y*z),
          z:a.z*s+b.z*y+axis.z*z,dx:a.x*c-b.x*vertical*s+axis.x*dz,dy:a.y*c-b.y*vertical*s+axis.y*dz,
          behind,visible:wrap?behind<=0:!worn||depthSpan<.16||depth<=depthSpan*.28};
      }
      ctx.beginPath();
      let pen=false;
      for(let i=0;i<=96;i++){
        const p=project(i*turn/96);
        if(!p.visible){pen=false;continue;}
        if(pen)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);pen=true;
      }
      ctx.save();
      ctx.globalAlpha=row.cord.opacity;
      for(const {color,width,dash} of cordStrokes(row.cord,radius*row.unitsPerMm)){
        ctx.lineWidth=width;ctx.strokeStyle=color;ctx.setLineDash(dash??[]);ctx.stroke();
      }
      ctx.restore();
      for(const bead of row.beads){
        const p=project(bead.angle);
        if(p.visible||(p.behind>0&&p.behind<.64))visible.push({...p,bead});
      }
    }
    visible.sort((p,q)=>q.z-p.z);
    if(wrap){
      // Keep contact shadows on the skin. The back arc only protrudes past
      // the silhouette and must not cast a second band across the wrist.
      ctx.save();ctx.rotate(normal);ctx.beginPath();
      ctx.rect(-edge*radius,-h-w,2*edge*radius,2*(h+w));ctx.clip();ctx.rotate(-normal);
      ctx.fillStyle='#28170e';
      for(const {x,y,bead,behind} of visible){
        if(behind>0)continue;
        const r=bead.scale*radius*9;
        for(let i=0;i<4;i++){
          ctx.globalAlpha=.055;
          ctx.beginPath();ctx.arc(x+r*.09,y+r*.19,r*(.72+i*.16),0,turn);ctx.fill();
        }
      }
      ctx.restore();
    }
    for(const {x,y,dx,dy,bead,behind} of visible){
      const size=bead.span*bead.scale*radius;
      ctx.save();
      if(behind>0){
        const side=Math.sign(x*nx+y*ny);
        ctx.rotate(normal);ctx.beginPath();
        ctx.rect(side*edge*radius,-h-w,side*radius*2,2*(h+w));ctx.clip();
        ctx.rotate(-normal);
      }
      ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));
      ctx.scale(.76+.24*Math.min(1,Math.hypot(dx,dy)),1);
      ctx.drawImage(bead.image,-size/2,-size/2,size,size);ctx.restore();
    }
  };
}
