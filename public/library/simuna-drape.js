import {Vector3,MathUtils} from '../vendor/three/build/three.module.js';

const {clamp,lerp}=MathUtils;
const h=1/120;
const point=(rest,fixed)=>({rest,x:rest.clone(),prev:rest.clone(),offset:new Vector3(),fixed});

// Pinned mid-surface. Preserve the cut distances of the gathered fabric,
// including its diagonals and second neighbours across the folds.
function sheet(grid,width){
  const links=[];
  function join(i,j,k){
    const a=grid[i],b=grid[j];
    if(!a.fixed||!b.fixed)links.push({a,b,length:a.rest.distanceTo(b.rest),k});
  }
  grid.forEach((_,i)=>{
    const col=i%width,row=Math.floor(i/width);
    if(col)join(i,i-1,.92);
    if(row)join(i,i-width,.98);
    if(row&&col){
      join(i,i-width-1,.36);
      join(i-1,i-width,.36);
    }
    if(col>1)join(i,i-2,.19);
    if(row>1)join(i,i-width*2,width===1?.52:.16);
    if(row>=4)join(i,i-width*4,.42);
  });
  const diff=new Vector3();
  function constrain(){
    for(const {a,b,length,k} of links){
      diff.subVectors(a.x,b.x);
      const d=diff.length();
      if(d<1e-8)continue;
      diff.multiplyScalar(k*(length-d)/d*(a.fixed||b.fixed?1:.5));
      if(!a.fixed)a.x.add(diff);
      if(!b.fixed)b.x.sub(diff);
    }
  }
  return {grid,constrain};
}

// Coarse shell drives both satin faces and the stitched edges with the
// same bilinear displacement. The centre wrap stays on the head.
function ribbonMesh(bow){
  const mesh=bow.getObjectByName('SimunaRibbon');
  const {cols,tailRows}=mesh.userData;
  const pos=mesh.geometry.attributes.position,rest=pos.array.slice();
  const width=5,height=21;
  const origin=bow.position;
  const tails=[-1,1].map(sign=>{
    const row=i=>sign<0?tailRows-i:pos.count/(2*cols)-1-tailRows+i;
    const grid=[];
    for(let i=0;i<=height;i++)for(let j=0;j<width;j++){
      const a=row(i*tailRows/height)*2*cols+j*(cols-1)/(width-1);
      const mid=new Vector3().fromBufferAttribute(pos,a).lerp(new Vector3().fromBufferAttribute(pos,a+cols),.5);
      grid.push(point(mid.add(origin),i===0));
    }
    const u=new Vector3(),v=new Vector3();
    function draw(){
      for(let i=1;i<=tailRows;i++){
        const y=i*height/tailRows,b=Math.min(height-1,Math.floor(y));
        for(let j=0;j<cols;j++){
          const x=j*(width-1)/(cols-1),a=Math.min(width-2,Math.floor(x));
          const k=b*width+a;
          u.lerpVectors(grid[k].offset,grid[k+1].offset,x-a);
          v.lerpVectors(grid[k+width].offset,grid[k+width+1].offset,x-a);
          u.lerp(v,y-b);
          for(let l=0;l<2;l++){
            const id=(row(i)*2+l)*cols+j;
            pos.setXYZ(id,rest[id*3]+u.x,rest[id*3+1]+u.y,rest[id*3+2]+u.z);
          }
        }
      }
    }
    return {...sheet(grid,width),draw};
  });
  return {tails,width,draw(){
    tails.forEach(t=>t.draw());
    pos.needsUpdate=true;
    mesh.geometry.computeVertexNormals();
  }};
}

function plaitMesh(braid){
  const locks=braid.getObjectByName('SimunaBraidStrands').children;
  const n=18,grid=[];
  for(let j=0;j<=n;j++){
    const center=new Vector3();
    for(const lock of locks){
      const line=lock.userData.centerline;
      center.add(new Vector3().fromArray(line[Math.round(j*(line.length-1)/n)]));
    }
    grid.push(point(center.multiplyScalar(1/locks.length),j<2));
  }
  const tie=braid.children.filter(o=>o.name.startsWith('SimunaBraidTie')).map(o=>[o,o.position.clone()]);
  const strips=locks.map(lock=>{
    const pos=lock.geometry.attributes.position;
    return {lock,pos,rest:pos.array.slice(),rows:lock.userData.centerline.length};
  });
  const offset=new Vector3();
  function sample(t){
    const j=Math.min(n-1,Math.floor(n*t));
    return offset.lerpVectors(grid[j].offset,grid[j+1].offset,n*t-j);
  }
  return {...sheet(grid,1),draw(){
    for(const {lock,pos,rest,rows} of strips){
      const stride=(pos.count-2)/rows;
      for(let i=0;i<pos.count;i++){
        const t=i>=pos.count-2?i-pos.count+2:Math.floor(i/stride)/(rows-1);
        const d=sample(t);
        pos.setXYZ(i,rest[i*3]+d.x,rest[i*3+1]+d.y,rest[i*3+2]+d.z);
      }
      pos.needsUpdate=true;
      lock.geometry.computeVertexNormals();
      lock.geometry.boundingSphere=null;
    }
    for(const [o,base] of tie)o.position.copy(base).add(sample(braid.userData.tieT));
  }};
}

export function headDrape(head){
  const bow=head.getObjectByName('SimunaBow'),braid=head.getObjectByName('SimunaBraid');
  const cloth=bow&&ribbonMesh(bow),hair=braid&&plaitMesh(braid);
  const systems=[...(cloth?.tails||[]),...(hair?[hair]:[])];
  const particles=systems.flatMap(s=>s.grid);
  const velocity=new Vector3();
  function clearHair(p){
    if(!hair)return;
    const a=hair.grid;
    const v=clamp((a[0].x.y-p.y)/(a[0].x.y-a.at(-1).x.y),0,1)*(a.length-1);
    const i=Math.min(a.length-2,Math.floor(v));
    const axis=velocity.lerpVectors(a[i].x,a[i+1].x,v-i);
    const r2=.066**2-(axis.x-p.x)**2-(axis.y-p.y)**2;
    if(r2>0)p.z=Math.min(p.z,axis.z-Math.sqrt(r2));
  }
  function step(omega,alpha){
    for(const sys of systems){
      const plait=sys===hair;
      for(const {x,prev,rest,fixed} of sys.grid){
        if(fixed)continue;
        velocity.subVectors(x,prev).multiplyScalar(Math.exp(-(plait?4.6:3.8)*h));
        prev.copy(x);
        // Rotating head frame: Euler, centrifugal and Coriolis terms.
        const ax=-alpha*x.z+omega*omega*x.x-2*omega*velocity.z/h;
        const az= alpha*x.x+omega*omega*x.z+2*omega*velocity.x/h;
        const shape=plait?31:21;
        x.x+=velocity.x+h*h*(clamp(ax,-32,32)+shape*(rest.x-x.x));
        x.y+=velocity.y+h*h*(-9.81+shape*(rest.y-x.y));
        x.z+=velocity.z+h*h*(clamp(az,-19,19)+shape*2*(rest.z-x.z));
      }
    }
    for(let iter=0;iter<6;iter++){
      for(const sys of systems)sys.constrain();
      // Head-local contact envelope at the nape and upper back. Keep
      // overlapping ends in their original depth order near the knot.
      if(hair)for(const p of hair.grid)if(!p.fixed)p.x.z=Math.min(p.x.z,p.rest.z+.012);
      if(cloth){
        const [under,over]=cloth.tails;
        for(let i=cloth.width;i<under.grid.length;i++){
          const a=under.grid[i],b=over.grid[i];
          a.x.z=Math.min(a.x.z,a.rest.z+.012);
          clearHair(a.x);
          clearHair(b.x);
          b.x.z=Math.min(b.x.z,b.rest.z+.012,a.x.z-.012);
        }
      }
    }
  }
  function draw(fade=0){
    for(const p of particles){
      p.offset.copy(p.x);
      if(fade)p.offset.lerp(p.quiet,fade);
      p.offset.sub(p.rest);
    }
    cloth?.draw();
    hair?.draw();
  }
  // Pre-settle a reusable quiet pose, including exports and still covers.
  for(let i=0;i<240;i++)step(0,0);
  for(const p of particles){p.quiet=p.x.clone();p.prev.copy(p.x)}
  draw();
  let previous=0,acc=0,lastYaw,active=false,idle=0,pending=0;
  function sleep(){
    previous=acc=idle=pending=0;active=false;
    for(const p of particles){p.x.copy(p.quiet);p.prev.copy(p.quiet)}
    draw();
  }
  return (dt,turn=0,reset=false)=>{
    const bone=head.parent?.isBone?head.parent:head.parent?.parent;
    const yaw=bone?.isBone?bone.rotation.y:0;
    const local=yaw-(lastYaw??yaw);
    lastYaw=yaw;
    if(reset){sleep();return true}
    if(!Number.isFinite(dt)||dt<=0)return active;
    const angle=turn+Math.atan2(Math.sin(local),Math.cos(local));
    if(Math.abs(angle)>1e-6){active=true;idle=0}
    if(!active)return false;
    const duration=Math.min(dt,.08);
    pending+=angle;acc+=duration;
    const steps=Math.floor(acc/h);
    if(!steps)return true;
    const target=clamp(pending/acc,-7,7);
    for(let i=0;i<steps;i++){
      const omega=lerp(previous,target,1-Math.exp(-h*32));
      step(omega,(omega-previous)/h);
      previous=omega;
    }
    pending*=1-steps*h/acc;acc-=steps*h;
    idle+=steps*h;
    if(idle>3.5)sleep();
    else draw(MathUtils.smoothstep(idle,2.7,3.5));
    return true;
  };
}
