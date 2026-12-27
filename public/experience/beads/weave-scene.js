import {connector,tubeRatio} from './weave-tube.js';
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
  return {color,size:d.size,shape:isRocaille(d.form)?d.form:{round:'round',seed:'round',square:'cube',tube:'tube'}[d.form],
    ...(d.form==='tube'?{form:{length:1/(1.18*tubeRatio)}}:{}),
    ...(d.form==='seed'?{form:{length:(d.aspect??78)/100}}:{}),
    material:finish==='satin'?'ceramic':finish,seed:41,
    ...(finish==='glass'?{clarity:.32,transmit:.22,marrow:0,sparkle:0}:{}),
    ...(finish==='satin'?{gloss:.24}:{})};
}

// Project the tube axis separately from its circular cross section.
// Only the end face foreshortens into an ellipse, never the radial thickness.
function drawTube(ctx,color,length,diameter,depth,finish){
  const r=diameter/2,l=length/2,cap=r*Math.abs(depth),sign=depth<0?-1:1;
  const gradient=ctx.createLinearGradient(0,-r,0,r);
  gradient.addColorStop(0,'#0005');
  gradient.addColorStop(.24,finish==='satin'?'#fff5':'#fffb');
  gradient.addColorStop(.39,'#fff1');
  gradient.addColorStop(.67,'#0000');
  gradient.addColorStop(1,'#0008');
  ctx.beginPath();
  ctx.ellipse(-l,0,cap,r,0,Math.PI/2,Math.PI*1.5);
  ctx.ellipse(l,0,cap,r,0,-Math.PI/2,Math.PI/2);
  ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.fillStyle=gradient;ctx.fill();
  if(cap>.12){
    ctx.beginPath();ctx.ellipse(sign*l,0,cap,r,0,0,2*Math.PI);
    ctx.fillStyle=color;ctx.fill();ctx.fillStyle='#fff4';ctx.fill();
    ctx.beginPath();ctx.ellipse(sign*l,0,.4*cap,.4*r,0,0,2*Math.PI);
    ctx.fillStyle='#17100dcc';ctx.fill();
  }
}
export function drawSwatch(canvas,d,color,i,light,n){
  if(d.form!=='tube')return drawMaterial(canvas,beadAppearance(d,color,i),0,.18,light,n,d.form==='round'?20:25);
  canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d');
  ctx.translate(n/2,n/2);ctx.rotate(-.65);
  drawTube(ctx,color,n*.92,n*.92*tubeRatio,.42,d.metallic?.includes(i)?'metal':d.finish);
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
    const tiles=d.form==='tube'?[]:d.palette.map((c,i)=>stamp(beadAppearance(d,c,i),d.form==='round'?0:step(pitch),d.form==='round'?0:step(yaw),light,n));
    const size=scale*30/18*.99;
    const items=d.form==='tube'?[]:g.beads.concat(g.insets).map(p=>{
      const u=p.x-g.x0-g.w/2,v=p.y-g.y0-g.h/2;
      return {x:x+a*u*scale,y:y+(b*u+dy*v)*scale,z:u*zx+v*zy+(p.lift??0)*a*dy,angle:d.form==='seed'||isRocaille(d.form)?Math.atan2(b*Math.cos(p.angle)+dy*Math.sin(p.angle),a*Math.cos(p.angle)):0,slot:p.slot,ratio:(p.scale??1)*(p.contact??1)};
    }).filter(p=>p.x>-size&&p.y>-size&&p.x<w+size&&p.y<h+size).sort((l,r)=>l.z-r.z);
    ctx.scale(ratio,ratio);
    function tube({x:cx,y:cy,angle,length,diameter},slot){
      const u=cx-g.x0-g.w/2,v=cy-g.y0-g.h/2;
      const X=x+a*u*scale,Y=y+(b*u+dy*v)*scale;
      const margin=scale*length;
      if(X<-margin||Y<-margin||X>w+margin||Y>h+margin)return;
      const c=Math.cos(angle),s=Math.sin(angle),dx=a*c,dY=b*c+dy*s;
      ctx.save();ctx.translate(X,Y);ctx.rotate(Math.atan2(dY,dx));
      drawTube(ctx,d.palette[slot],margin*Math.hypot(dx,dY),scale*diameter,c*zx+s*zy,d.metallic?.includes(slot)?'metal':d.finish);
      ctx.restore();
    }
    if(d.grid==='net')for(const link of g.links)if(link.tube)tube(connector(link.a,link.b),d.link);
    if(d.form==='tube'){
      for(const p of g.beads.concat(g.insets)){
        const length=.98*(p.scale??1)*(p.contact??1);
        tube({...p,length,diameter:length*tubeRatio},p.slot);
      }
      return;
    }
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
