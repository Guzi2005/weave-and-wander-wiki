import * as T from '../../vendor/three/build/three.module.js';

const {sin,cos,PI}=Math;
const {smoothstep,clamp,lerp}=T.MathUtils;
const vec=(...p)=>new T.Vector3(...p);
const segments=16,columns=7,step=1/120;

// MakeHuman long01 has two continuous panels beneath the outer cards.
// Keep the part and temples. Everything below the overlap is a separate
// curved, tapering strip, including the undercoat.
export function cropCrown(g){
  const {position:p,uv}=g.attributes,indices=[],map=new Map(),xyz=[],st=[];
  for(let i=0;i<g.index.count;i+=3){
    const tri=g.index.array.subarray(i,i+3);
    if(tri.every(j=>p.getY(j)<-.184))continue;
    for(const j of tri){
      if(!map.has(j)){
        map.set(j,map.size);
        const x=p.getX(j),z=p.getZ(j),y=p.getY(j);
        const cut=-.172+.009*sin(137*x+53*z)+.007*cos(83*z-74*x);
        const fade=smoothstep(-y,.103,-cut);
        // The front panels end beside the cheek. Tuck only the rear
        // overlap inward, otherwise the trimmed temples cut into the jaw.
        const temple=smoothstep(z,-.02,.02)*smoothstep(-y,.104,.15);
        const side=Math.sign(x);
        const lateral=lerp(x*(1-.14*fade),side*Math.max(Math.abs(x),.069),temple);
        xyz.push(lateral,Math.max(cut,y),z*(1-.17*fade));
        st.push(uv.getX(j),uv.getY(j));
      }
      indices.push(map.get(j));
    }
  }
  g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(st,2));
}

export function shoulderLocks(hair,crown,kind,body){
  const male=kind==='male',child=kind==='child';
  const offset=male?.044:.035;
  const chains=[],points=[],coords=[],flow=[],fade=[],indices=[];
  let seed=7919;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const signed=()=>random()*2-1;
  const detail=hair.getObjectByName('FineHair');
  const fibres=[],axes=[],tones=[],widths=[],faces=[];
  for(let layer=0;layer<2;layer++){
    const count=layer?27:34;
    for(let j=0;j<count;j++){
      const a=2.26*(2*(j+.18*signed())/(count-1)-1);
      const side=Math.sign(a),front=smoothstep(Math.abs(a),1.4,2.28);
      const phase=random()*PI*2,bend=signed()*.013,wave=.004+random()*.009;
      const root=.064+.024*random()+front*.005;
      const end=(child?.25:male?.28:.272)-.014*layer-.025*front+.019*signed();
      const width=(layer?.012:.014)*(.84+random()*.36);
      const chain={base:points.length/3,nodes:[],strands:[],
        stiffness:.004+.007*random()+layer*.0006,drag:.897+.036*random(),mass:.68+.41*random()};
      chains.push(chain);
      const tex=.065+random()*.18;
      for(let i=0;i<=segments;i++){
        const t=i/segments,f=smoothstep(t,.12,1);
        const d=lerp(root,end,t);
        const spread=smoothstep(t,-.15,.46);
        const radius=lerp(.077,(male?.096:.09)+.005*layer+.003*cos(phase+t*4),spread);
        const fall=smoothstep(t,.34,1);
        // Keep the face-framing locks forward of the shoulder crest.
        const angle=a+f*(.1*sin(phase+3*t)-side*front*(layer?.12:.22));
        const r=radius+f*wave*sin(phase+5*t)-.012*fall*front;
        const x=r*sin(angle)+bend*f+.003+side*front*.002*t;
        const rear=(male?.143:child?.116:.108);
        const z=-r*cos(angle)
          -smoothstep(cos(angle),-.28,1)*(rear-(male?.095:.089))*spread+f*(front*.014-.015)+.005*f*cos(phase+5*t);
        const rest=vec(x,-d,z),prev=chain.nodes.at(-1);
        const w=width*(1-.72*smoothstep(t,.33+.15*cos(phase),1)**1.2);
        const twist=angle+.36*sin(phase+4*t)*t;
        const across=vec(cos(twist),0,sin(twist)),out=vec(sin(twist),0,-cos(twist));
        const node={rest,pos:rest.clone(),last:rest.clone(),across,out,w,
          length:i?rest.distanceTo(prev.rest):0};
        chain.nodes.push(node);
        for(let k=0;k<columns;k++){
          const u=k/(columns-1)*2-1,index=points.length/3;
          const p=rest.clone().addScaledVector(across,w*u).addScaledVector(out,-.003*u*u*w/width);
          points.push(p.x,p.y,p.z);
          flow.push(0,-1,0);
          coords.push(tex+u*width*.98,.78-.606*t);
          fade.push(Math.min(t*3.2,1,(1-t)*3.4)*(1-.83*Math.abs(u)**3));
          if(k&&i)indices.push(index-columns-1,index-columns,index,index-columns-1,index,index-1);
        }
      }
      for(let f=0;f<21;f++){
        const first=fibres.length/3,u=signed(),lift=.001+random()*.0025;
        const tone=.42+random()*1.45,rad=.00004+.00003*random();
        chain.strands.push({first,u,lift,phase:random()*2*PI});
        for(let i=0;i<=segments;i++){
          const id=fibres.length/3;
          for(const sign of [-1,1]){
            fibres.push(0,0,0);axes.push(0,-1,0);
            tones.push(tone,tone,tone);
            widths.push(sign*rad*sin(PI*i/segments)**.55);
          }
          if(i)faces.push(id-2,id-1,id,id-1,id+1,id);
        }
      }
    }
  }
  // Append the moving vertices to the original meshes. All existing
  // fitting, material, bounds and disposal paths keep seeing the whole hair.
  function append(mesh,arrays,index){
    const g=mesh.geometry,offset=g.attributes.position.count;
    const view={};
    for(const [name,values] of Object.entries(arrays)){
      const a=g.attributes[name],data=new Float32Array(a.array.length+values.length);
      data.set(a.array);data.set(values,a.array.length);
      g.setAttribute(name,new T.BufferAttribute(data,a.itemSize).setUsage(T.DynamicDrawUsage));
      view[name]=new T.BufferAttribute(data.subarray(a.array.length),a.itemSize);
    }
    g.setIndex([...g.index.array,...index.map(i=>offset+i)]);
    mesh.frustumCulled=false;
    return view;
  }
  const crownPoints=[hair,detail].map(mesh=>{
    const rest=mesh.geometry.attributes.position.array.slice(),ids=[];
    for(let i=0;i<rest.length;i+=3)if(rest[i+1]<crown.y-.125)ids.push(i);
    return {mesh,rest,ids};
  });
  const cards=append(hair,{position:points,flow,normal:new Float32Array(points.length),uv:coords,coverage:fade},indices);
  const fine=append(detail,{position:fibres,axis:axes,color:tones,radius:widths},faces);
  const head=body.skeleton.bones.find(b=>b.name==='Head');
  const field=contactField(body,head,crown,kind);
  const tangent=vec(),across=vec(),out=vec(),p=vec(),vel=vec(),delta=vec();
  function paint(){
    for(const {mesh,rest,ids} of crownPoints){
      const a=mesh.geometry.attributes.position.array;
      for(const i of ids){
        p.fromArray(rest,i).sub(crown);
        field.clear(p);
        a[i+1]=p.y+crown.y;
      }
    }
    for(const {nodes,base,strands} of chains){
      for(let i=0;i<=segments;i++){
        const n=nodes[i],t=i/segments;
        tangent.subVectors(nodes[Math.min(i+1,segments)].pos,nodes[Math.max(0,i-1)].pos).normalize();
        across.copy(n.across).addScaledVector(tangent,-n.across.dot(tangent)).normalize();
        out.crossVectors(across,tangent).normalize();
        out.lerp(n.out,.92*(1-smoothstep(t,.31,.68))).normalize();
        for(let j=0;j<columns;j++){
          const u=2*j/(columns-1)-1,k=base+i*columns+j;
          p.copy(n.pos).addScaledVector(across,n.w*u).addScaledVector(out,-.23*n.w*u*u);
          field.clear(p);p.add(crown);
          cards.position.setXYZ(k,p.x,p.y,p.z);
          cards.flow.setXYZ(k,tangent.x,tangent.y,tangent.z);
          cards.normal.setXYZ(k,out.x+.42*u*across.x,out.y+.42*u*across.y,out.z+.42*u*across.z);
        }
        for(const s of strands){
          const k=s.first+i*2;
          p.copy(n.pos).addScaledVector(across,n.w*s.u+.004*sin(s.phase+t*5)*t*t)
            .addScaledVector(out,s.lift-.23*n.w*s.u*s.u).addScaledVector(tangent,.008*t*t*sin(s.phase));
          field.clear(p);p.add(crown);
          for(let j=k;j<k+2;j++){
            fine.position.setXYZ(j,p.x,p.y,p.z);
            fine.axis.setXYZ(j,tangent.x,tangent.y,tangent.z);
          }
        }
      }
    }
    const g=hair.geometry.attributes,h=detail.geometry.attributes;
    g.normal.needsUpdate=g.position.needsUpdate=g.flow.needsUpdate=h.position.needsUpdate=h.axis.needsUpdate=true;
  }
  function solve(speed,accel){
    for(const {nodes,stiffness,drag,mass} of chains){
      for(let i=1;i<=segments;i++){
        const {pos,last,rest}=nodes[i],t=i/segments;
        vel.subVectors(pos,last).multiplyScalar(drag);
        last.copy(pos);
        const factor=t*mass*step*step;
        vel.x+=(accel*pos.z+speed*speed*pos.x)*factor;
        vel.z+=(-accel*pos.x+speed*speed*pos.z)*factor;
        vel.y-=9.81*factor;
        pos.add(vel.clampLength(0,.007)).lerp(rest,stiffness+.28*(1-t)**4);
      }
      for(let iter=0;iter<5;iter++)for(let i=1;i<=segments;i++){
        const n=nodes[i],prev=nodes[i-1],t=i/segments;
        delta.subVectors(n.pos,prev.pos).sub(n.rest).add(prev.rest);
        n.pos.addScaledVector(delta,-.031-.16*(1-t)**2);
        if(i>1){
          const before=nodes[i-2];
          // Resist a sharp kink at a contact without joining neighbouring locks.
          delta.subVectors(prev.pos,before.pos).add(prev.pos).sub(n.pos);
          delta.sub(prev.rest).add(before.rest).sub(prev.rest).add(n.rest);
          n.pos.addScaledVector(delta,.085);
          prev.pos.addScaledVector(delta,-.12);
        }
        delta.subVectors(n.pos,prev.pos);
        delta.multiplyScalar(1-n.length/Math.max(.00001,delta.length()));
        n.pos.addScaledVector(delta,i===1?-1:-.6);
        if(i>1)prev.pos.addScaledVector(delta,.4);
        const min=Math.min(Math.hypot(n.rest.x,n.rest.z+offset),lerp(.084,child?.057:.065,smoothstep(-n.pos.y,.16,.224)));
        const r=Math.hypot(n.pos.x,n.pos.z+offset);
        if(r<min&&r>1e-6){n.pos.x*=min/r;n.pos.z=(n.pos.z+offset)*min/r-offset}
        field.slide(n,iter===4);
      }
    }
  }
  let omega=0,clock=0,turn=0,frames=0,wake=true,previous;
  function reset(){
    for(const {nodes} of chains)for(const n of nodes){n.pos.copy(n.rest);n.last.copy(n.rest)}
    omega=clock=turn=frames=0;wake=true;field.reset();paint();
  }
  function advance(dt,yaw,pose,clothes,changed=false){
    const rebuild=wake||pose||previous!==clothes;
    if(rebuild||changed||Math.abs(yaw)>1e-5){frames=180;turn+=yaw}
    if(!frames)return false;
    if(rebuild||changed)field.refresh(clothes,wake||pose);
    previous=clothes;wake=false;
    clock+=clamp(dt,0,.05);
    const count=Math.floor(clock/step);
    if(count){
      clock-=count*step;
      const speed=clamp(turn/(count*step),-7,7);
      turn=0;
      for(let i=0;i<count;i++){solve(speed,(speed-omega)/step+speed*5);omega=speed}
      frames=Math.max(0,frames-count);
    }else if(!rebuild&&!changed)return false;
    paint();
    return true;
  }
  reset();
  return {advance,reset};
}


// Rasterize the actual posed shoulder and deformed neckline triangles in the
// head frame. A top envelope prevents tunnelling when the pose changes in
// one event. Keep the skinned body grid until the next skeleton update.
function contactField(body,head,crown,kind){
  const limit=kind==='child'?-.203:kind==='male'?-.227:-.218;
  const size=141,mid=70,scale=250;
  const skin=new Float32Array(size*size),grid=skin.slice(),raw=skin.slice();
  const inv=new T.Matrix4(),m=new T.Matrix4(),v=vec();
  const cache=new WeakMap();
  function edge(target,x,z,h,u,w,k){
    const count=Math.max(1,Math.ceil(Math.max(Math.abs(u),Math.abs(w))));
    for(let j=0;j<=count;j++){
      const t=j/count,i=Math.round(x+t*u),r=Math.round(z+t*w),y=lerp(h,k,t);
      if(i<=0||i>=size-1||r<=0||r>=size-1||y>-.135)continue;
      const cell=r*size+i;
      target[cell]=Math.max(target[cell],y);
    }
  }
  function raster(mesh,target,isBody=false){
    const g=mesh.geometry,a=g.attributes.position,ix=g.index?.array;
    if(!a)return;
    if(!cache.has(g))cache.set(g,new Float32Array(a.count*3));
    const points=cache.get(g);
    mesh.updateWorldMatrix(true,false);
    if(mesh.isSkinnedMesh)mesh.skeleton.update();
    m.multiplyMatrices(inv,mesh.matrixWorld);
    for(let i=0;i<a.count;i++){
      if(isBody&&a.getY(i)<crownWorld.y-.56){points[3*i+1]=-1;continue}
      mesh.getVertexPosition(i,v).applyMatrix4(m).sub(crown);
      points[3*i]=v.x*scale+mid;points[3*i+1]=v.y;points[3*i+2]=v.z*scale+mid;
    }
    for(let i=0;i<(ix?.length??a.count);i+=3){
      const a0=3*(ix?ix[i]:i),b=3*(ix?ix[i+1]:i+1),c=3*(ix?ix[i+2]:i+2);
      const h=points[a0+1],k=points[b+1],l=points[c+1];
      if(Math.max(h,k,l)<-.335||Math.min(h,k,l)>(isBody?limit:-.135))continue;
      const x=points[a0],z=points[a0+2],u=points[b]-x,w=points[b+2]-z,r=points[c]-x,t=points[c+2]-z;
      const det=u*t-w*r;
      const high=isBody?limit:-.135;
      // Preserve thin, upright collar rims even when edge-on to the grid.
      if(isBody&&h<=limit&&x>0&&x<size-1&&z>0&&z<size-1){
        const index=Math.round(z)*size+Math.round(x);
        target[index]=Math.max(target[index],h);
      }
      if(!isBody&&Math.abs(det)<Math.max(Math.abs(u),Math.abs(w),Math.abs(r),Math.abs(t))*2){
        edge(target,x,z,h,u,w,k);
        edge(target,x,z,h,r,t,l);
        edge(target,x+u,z+w,k,r-u,t-w,l);
      }
      if(Math.abs(det)<1e-6)continue;
      const x0=Math.max(0,Math.ceil(x+Math.min(0,u,r))),x1=Math.min(size-1,x+Math.max(0,u,r));
      const z0=Math.max(0,Math.ceil(z+Math.min(0,w,t))),z1=Math.min(size-1,z+Math.max(0,w,t));
      for(let j=z0;j<=z1;j++)for(let f=x0;f<=x1;f++){
        const s=((f-x)*t-(j-z)*r)/det,d=((j-z)*u-(f-x)*w)/det;
        if(s<0||d<0||s+d>1)continue;
        const y=h+s*(k-h)+d*(l-h);
        if(y<=high)target[j*size+f]=Math.max(target[j*size+f],y);
      }
    }
  }
  const crownWorld=vec();
  function refresh(clothes,updateBody){
    head.updateWorldMatrix(true,false);
    crownWorld.copy(crown).applyMatrix4(head.matrixWorld);
    inv.copy(head.matrixWorld).invert();
    if(updateBody){skin.fill(-1);raster(body,skin,true)}
    raw.set(skin);
    for(const layer of clothes??[]){
      const slot=layer.userData.graph?.slot;
      if(slot&&slot!=='top')continue;
      layer.traverseVisible(mesh=>{
        if(mesh.isMesh&&!mesh.isInstancedMesh)raster(mesh,raw);
      });
    }
    grid.fill(-1);
    for(let i=size+1;i<grid.length-size-1;i++){
      let y=-1;
      for(let j=i-size;j<=i+size;j+=size)y=Math.max(y,raw[j-1],raw[j],raw[j+1]);
      grid[i]=y+.005;
    }
    // Bound the slope at silhouettes and thin standing seams. A lock can
    // slip past a rim without jumping between a high cell and empty space.
    const slope=.004;
    for(let i=size;i<grid.length;i++)grid[i]=Math.max(grid[i],i%size?grid[i-1]-slope:-1,grid[i-size]-slope);
    for(let i=grid.length-size-1;i>=0;i--)grid[i]=Math.max(grid[i],(i+1)%size?grid[i+1]-slope:-1,grid[i+size]-slope);
  }
  function height(x,z){
    x=x*scale+mid;z=z*scale+mid;
    const i=Math.floor(x),j=Math.floor(z),k=j*size+i;
    if(i<0||j<0||i>=size-1||j>=size-1)return -1;
    return lerp(lerp(grid[k],grid[k+1],x-i),lerp(grid[k+size],grid[k+size+1],x-i),z-j);
  }
  function clear(p){
    if(p.y<-.127)p.y=Math.max(p.y,height(p.x,p.z));
  }
  function slide(n,friction){
    const p=n.pos;
    if(p.y>-.127)return;
    const depth=height(p.x,p.z)+.003-p.y;
    if(!(depth>0))return;
    // Slip downhill, with tangential damping on contact. At steep necklines
    // displace away from the nape instead of folding the tip into the neck.
    const dx=clamp((height(p.x-.004,p.z)-height(p.x+.004,p.z))*scale*.5,-1,1);
    const dz=clamp((height(p.x,p.z-.004)-height(p.x,p.z+.004))*scale*.5,-1,1);
    const slip=Math.min(.0018,depth*.14);
    p.x+=slip*(dx+p.x*2);p.z+=slip*(dz+(p.z+.025)*2);
    p.y=Math.max(p.y,height(p.x,p.z)+.003);
    if(friction){
      n.last.x=lerp(n.last.x,p.x,.14);n.last.z=lerp(n.last.z,p.z,.14);
      n.last.y=p.y;
    }
  }
  const reset=()=>grid.fill(-1);
  return {clear,slide,refresh,reset};
}
