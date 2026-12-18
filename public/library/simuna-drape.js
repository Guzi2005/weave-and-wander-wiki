import {Vector3,Quaternion,MathUtils,CatmullRomCurve3} from '../vendor/three/build/three.module.js';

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
  const down=new Vector3(0,-1,0),localDown=new Vector3(),upright=new Quaternion();
  const previous=bow.parent.quaternion.clone();
  function refit(){
    const rotation=bow.parent.quaternion;
    if(previous.equals(rotation))return;
    previous.copy(rotation);
    // Only the gathered knot is rigid. Express gravity in hat coordinates
    // so rotating the hat doesn't rotate the hanging ends into the back.
    localDown.copy(down).applyQuaternion(upright.copy(rotation).invert());
    upright.setFromUnitVectors(down,localDown);
    draw();
  }
  const tails=[-1,1].map(sign=>{
    const row=i=>sign<0?tailRows-i:pos.count/(2*cols)-1-tailRows+i;
    const grid=[];
    for(let i=0;i<=height;i++)for(let j=0;j<width;j++){
      const a=row(i*tailRows/height)*2*cols+j*(cols-1)/(width-1);
      const mid=new Vector3().fromBufferAttribute(pos,a).lerp(new Vector3().fromBufferAttribute(pos,a+cols),.5);
      grid.push(point(mid.add(origin),i===0));
    }
    const u=new Vector3(),v=new Vector3(),p=new Vector3(),rotate=new Quaternion();
    const pin=grid[(width-1)/2].rest.clone().sub(origin);
    function draw(){
      for(let i=1;i<=tailRows;i++){
        const y=i*height/tailRows,b=Math.min(height-1,Math.floor(y));
        const correct=upright.w!==1;
        if(correct)rotate.identity().slerp(upright,MathUtils.smoothstep(i,0,tailRows*.17));
        for(let j=0;j<cols;j++){
          const x=j*(width-1)/(cols-1),a=Math.min(width-2,Math.floor(x));
          const k=b*width+a;
          u.lerpVectors(grid[k].offset,grid[k+1].offset,x-a);
          v.lerpVectors(grid[k+width].offset,grid[k+width+1].offset,x-a);
          u.lerp(v,y-b);
          for(let l=0;l<2;l++){
            const id=(row(i)*2+l)*cols+j;
            p.fromArray(rest,id*3).add(u);
            if(correct)p.sub(pin).applyQuaternion(rotate).add(pin);
            pos.setXYZ(id,p.x,p.y,p.z);
          }
        }
      }
    }
    return {...sheet(grid,width),draw};
  });
  function draw(){
    tails.forEach(t=>t.draw());
    pos.needsUpdate=true;
    mesh.geometry.computeVertexNormals();
    mesh.geometry.boundingSphere=null;
  }
  return {tails,width,draw,refit};
}

// The woven mesh and its pinned nape come directly from the single braid
// generator. The satin bow needs its moving guide for cloth contact.
function plaitMesh(braid){
  const {geometry}=braid;
  const [{start,pivots}]=geometry.userData.hairMotionRanges;
  const guide=new CatmullRomCurve3(pivots.map(p=>new Vector3(...p)));
  const n=18,grid=guide.getSpacedPoints(n).map((center,i)=>point(center,i<2));
  const pos=geometry.attributes.position,rest=pos.array.slice();
  const weights=new Float32Array(pos.count-start);
  // The back plait descends monotonically. Bind the tie and all three
  // strands at the same height to the same segment of the guide.
  for(let i=start;i<pos.count;i++){
    const y=pos.getY(i);
    let j=0;
    while(j<n-1&&grid[j+1].rest.y>y)j++;
    const top=grid[j].rest.y;
    weights[i-start]=j+clamp((top-y)/(top-grid[j+1].rest.y),0,1);
  }
  const offset=new Vector3();
  return {...sheet(grid,1),draw(contact){
    for(let i=start;i<pos.count;i++){
      const t=weights[i-start],j=Math.min(n-1,Math.floor(t));
      offset.lerpVectors(grid[j].offset,grid[j+1].offset,t-j);
      offset.x+=rest[3*i];offset.y+=rest[3*i+1];offset.z+=rest[3*i+2];
      if(t>1)contact?.projectLocal(offset,.002);
      pos.setXYZ(i,offset.x,offset.y,offset.z);
    }
    pos.needsUpdate=true;
    geometry.computeVertexNormals();
    geometry.boundingSphere=null;
  }};
}

export function headDrape(head){
  const bow=head.getObjectByName('SimunaBow'),braid=head.getObjectByName('SimunaBraid');
  const cloth=bow&&ribbonMesh(bow),hair=braid&&plaitMesh(braid);
  const systems=[...(cloth?.tails||[]),...(hair?[hair]:[])];
  const particles=systems.flatMap(s=>s.grid);
  const velocity=new Vector3();
  let contact;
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
      if(hair)for(const p of hair.grid)if(!p.fixed){
        p.x.z=Math.min(p.x.z,p.rest.z+.012);
        contact?.projectLocal(p.x,.042);
      }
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
    hair?.draw(contact);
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
  const advance=(dt,turn=0,reset=false,environment)=>{
    const refit=contact!==environment;
    contact=environment;
    const bone=head.parent?.isBone?head.parent:head.parent?.parent;
    const yaw=bone?.isBone?bone.rotation.y:0;
    const local=yaw-(lastYaw??yaw);
    lastYaw=yaw;
    if(reset){sleep();return true}
    if(!Number.isFinite(dt)||dt<=0)return active;
    const angle=turn+Math.atan2(Math.sin(local),Math.cos(local));
    if(Math.abs(angle)>1e-6){active=true;idle=0}
    if(!active){
      if(refit)draw();
      return refit;
    }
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
  advance.refit=cloth?.refit;
  return advance;
}
