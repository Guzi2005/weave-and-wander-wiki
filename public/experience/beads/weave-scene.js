import {drawMaterial} from './render.js';
import {isRocaille} from './rocailles.js';

// Orthographic camera. The cord plane and hit tests share this matrix.
// Beads keep their volume as the plane turns, and are drawn back to front.
export function camera(pitch,yaw){
  const cp=Math.cos(pitch),sp=Math.sin(pitch),cy=Math.cos(yaw),sy=Math.sin(yaw);
  return {a:cy,b:sy*sp,d:cp,zx:-sy*cp,zy:sp};
}
export function beadAppearance(d,color,slot=-1){
  const finish=d.metallic?.includes(slot)?'metal':d.finish;
  return {color,size:d.size,shape:isRocaille(d.form)?d.form:{round:'round',seed:'round',square:'cube'}[d.form],
    ...(d.form==='seed'?{form:{length:(d.aspect??78)/100}}:{}),
    material:finish==='satin'?'ceramic':finish,seed:41,
    ...(finish==='glass'?{clarity:.32,transmit:.22,marrow:0,sparkle:0}:{}),
    ...(finish==='satin'?{gloss:.24}:{})};
}

export function weaveScene(canvas){
  const cache=new Map();
  function stamp(bead,pitch,yaw,light,n){
    const key=[bead.color,bead.material,bead.shape,bead.form?.length,pitch,yaw,light,n].join('/');
    if(!cache.has(key)){
      const tile=document.createElement('canvas');
      drawMaterial(tile,bead,0,pitch,light,n,30,{yaw});
      if(cache.size>=128)cache.delete(cache.keys().next().value);
      cache.set(key,tile);
    }
    return cache.get(key);
  }
  return function render(d,g,{w,h,x,y,scale,pitch,yaw,light,ratio=Math.min(2,window.devicePixelRatio||1)}){
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
    const ctx=canvas.getContext('2d');
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,width,height);
    const {a,b,d:dy,zx,zy}=camera(pitch,yaw);
    const n=scale>44?144:56,step=v=>Math.round(v*8)/8;
    const tiles=d.palette.map((c,i)=>stamp(beadAppearance(d,c,i),d.form==='round'?0:step(pitch),d.form==='round'?0:step(yaw),light,n));
    const size=scale*30/18*.99;
    const items=g.beads.concat(g.insets).map(p=>{
      const u=p.x-g.x0-g.w/2,v=p.y-g.y0-g.h/2;
      return {x:x+a*u*scale,y:y+(b*u+dy*v)*scale,z:u*zx+v*zy+(p.lift??0)*a*dy,angle:d.form==='seed'||isRocaille(d.form)?Math.atan2(b*Math.cos(p.angle)+dy*Math.sin(p.angle),a*Math.cos(p.angle)):0,slot:p.slot,ratio:(p.scale??1)*(p.contact??1)};
    }).filter(p=>p.x>-size&&p.y>-size&&p.x<w+size&&p.y<h+size).sort((l,r)=>l.z-r.z);
    ctx.scale(ratio,ratio);
    ctx.fillStyle='#2d1d1030';
    for(const p of items){
      ctx.beginPath();ctx.arc(p.x+scale*.05,p.y+scale*.11,.48*scale*p.ratio,0,Math.PI*2);ctx.fill();
    }
    for(const p of items){
      const width=size*p.ratio;
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);
      ctx.drawImage(tiles[p.slot],-width/2,-width/2,width,width);
      ctx.restore();
    }
  };
}
