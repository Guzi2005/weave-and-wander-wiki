import {Vector3} from '../../../vendor/three/build/three.module.js';
import {strandLayout} from '../model.js';
import {beadStamp} from '../facets.js';

// Rasterize the workshop's material illustrations once per distinct bead.
// Camera frames only project the wrist loop and composite cached sprites.
export async function braceletRenderer(canvas,strand){
  const ctx=canvas.getContext('2d'),cache=new Map();
  const {positions,radius}=strandLayout(strand);
  async function sprite(bead){
    const image=new Image(128,128);
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="-18 -18 36 36">'+beadStamp(bead,0,'stone',.28)+'</svg>';
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    await image.decode();return image;
  }
  const beads=await Promise.all(positions.map(async({angle,scale},i)=>{
    const bead=strand.beads[i],key=[bead.shape,bead.material,bead.color,bead.angle??0,bead.faceted??(bead.shape==='facet')].join('/');
    if(!cache.has(key))cache.set(key,sprite(bead));
    return {angle,scale:scale/radius,image:await cache.get(key)};
  }));
  const a=new Vector3(),b=new Vector3();
  return (pose,mirror,onWrist=true)=>{
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
    const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
    if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    if(!pose)return;
    if(mirror){ctx.translate(w,0);ctx.scale(-1,1);}
    ctx.translate(pose.x,pose.y);
    a.set(1,0,0).applyQuaternion(pose.basis);
    b.set(0,.76,0).applyQuaternion(pose.basis);
    const depthSpan=Math.hypot(a.z,b.z);
    function project(t){
      const c=Math.cos(t),s=Math.sin(t);
      return {x:pose.radius*(a.x*s+b.x*c),y:pose.radius*(a.y*s+b.y*c),z:a.z*s+b.z*c,
        dx:a.x*c-b.x*s,dy:a.y*c-b.y*s};
    }
    ctx.lineWidth=Math.max(1,pose.radius*.026);ctx.strokeStyle='#977c55';ctx.beginPath();
    let pen=false;
    for(let i=0;i<=80;i++){
      const p=project(i*Math.PI/40);
      if(onWrist&&p.z>depthSpan*.23&&depthSpan>.16){pen=false;continue;}
      if(pen)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);pen=true;
    }
    ctx.stroke();
    const visible=beads.map(bead=>({...project(bead.angle),bead}))
      .filter(p=>!onWrist||depthSpan<=.16||p.z<=depthSpan*.32).sort((p,q)=>q.z-p.z);
    for(const {x,y,dx,dy,bead} of visible){
      const size=36*bead.scale*pose.radius;
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));
      ctx.scale(.76+.24*Math.min(1,Math.hypot(dx,dy)),1);
      ctx.drawImage(bead.image,-size/2,-size/2,size,size);ctx.restore();
    }
  };
}
