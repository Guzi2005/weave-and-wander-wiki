import * as T from '../vendor/three/build/three.module.js';
import {applyAigalaTails} from '../experience/aigala/mesh.js';

const H=1/120;
const v3=()=>new T.Vector3();
const clamp=T.MathUtils.clamp;

// All particles are solved in torso coordinates. Only the knot at the
// diamond is pinned. Moving the parent therefore transfers motion through
// the links instead of rotating the entire decoration.
export function tailMotion(rig,scale,{root,frame,profile,onChest=false,swing=1}={}){
  const matrix=new T.Matrix4(),inverse=new T.Matrix4(),last=new T.Matrix4();
  const delta=v3(),tmp=v3(),point=v3(),toBody=new T.Matrix4(),toCap=new T.Matrix4();
  const chains=rig.layout.branches.map((branch,b)=>{
    const nodes=[],indices=[],fringes=[];
    const add=(rest,mass,radius)=>{
      const length=nodes.length?rest.distanceTo(nodes.at(-1).rest)*scale:0;
      nodes.push({rest,p:v3(),prev:v3(),mass,radius:radius*scale,length});
    };
    branch.particles.forEach((part,i)=>{
      const rest=v3().fromArray(part.worldInit);
      if(part.kind==='tasselTip'){
        const cap=nodes.at(-1).rest,first=nodes.length-1;
        const item=rig.tailRigs[b].attachments.find(o=>o.att.tipParticle===i);
        const len=rest.distanceTo(cap);
        for(let j=1;j<=4;j++)add(cap.clone().lerp(rest,j/4),part.mass/4,
          .004+j/4*len*Math.sin(item.baseSpread*.38));
        if(item.att.node.tuftStyle==='classic')fringes.push({first,item,len,tipIndex:i,strands:item.strands.map(({mesh})=>{
          const pos=mesh.geometry.attributes.position;
          mesh.frustumCulled=false;
          return {mesh,pos,bind:pos.array.slice()};
        })});
        else fringes.push({first,tipIndex:i});
      }else add(rest,part.mass,part.radius);
      indices.push(nodes.length-1);
    });
    // A centre accent bead can be wider than its neighbouring beads.
    for(const att of branch.attachments)if(att.kind==='beads'){
      const radius=Math.max(...att.beadPositions.map(b=>b.sizeCm??b.size??att.node.size))*.0055*scale;
      for(let i=att.startParticle+1;i<=att.endParticle;i++)nodes[indices[i]].radius=Math.max(nodes[indices[i]].radius,radius);
    }
    return {nodes,indices,fringes,worldPoints:indices.map(()=>[0,0,0]),tasselDirections:Object.fromEntries(fringes.map(f=>[f.tipIndex,[0,0,0]]))};
  });
  function contact(node){
    if(!profile)return;
    const {p,radius}=node,angle=Math.atan2(p.x,p.z),r=Math.hypot(p.x,p.z);
    const surface=profile(angle,p.y);
    const min=surface+radius+.002;
    if(r<min&&r>1e-6){p.x*=min/r;p.z*=min/r;}
  }
  let ready=false,acc=0,omega=0,quiet=0;
  function advance(dt,turn=0,reset=false,outer){
    if(!Number.isFinite(dt)||dt<=0)return false;
    matrix.makeScale(scale,scale,scale);
    if(root){
      root.updateWorldMatrix(true,false);
      matrix.copy(root.matrixWorld);
      if(frame)matrix.premultiply(inverse.copy(frame.matrixWorld).invert());
    }
    inverse.copy(matrix).invert();
    const started=!ready||reset,changed=started||matrix.elements.some((v,i)=>Math.abs(v-last.elements[i])>.00002);
    if(started){
      for(const {nodes} of chains)for(const n of nodes){
        n.p.copy(n.rest).applyMatrix4(matrix);
        if(n!==nodes[0])contact(n);
        n.prev.copy(n.p);
      }
      omega=acc=quiet=0;ready=true;
    }
    if(changed||outer?.moving||Math.abs(turn)>.00001)quiet=0;
    if(quiet>.16)return false;
    last.copy(matrix);
    const target=reset?0:clamp(turn*swing/dt,-9,9);
    acc+=Math.min(dt,.08);
    let motion=0;
    while(acc>=H-1e-9){
      acc-=H;
      const next=omega+(target-omega)*(1-Math.exp(-18*H));
      const alpha=(next-omega)/H;
      omega=next;
      for(const {nodes} of chains){
        nodes[0].p.copy(nodes[0].rest).applyMatrix4(matrix);
        for(let i=1;i<nodes.length;i++){
          const n=nodes[i],p=n.p;
          tmp.copy(n.rest).applyMatrix4(matrix);
          delta.subVectors(p,n.prev).multiplyScalar(.956);
          n.prev.copy(p);
          const r=Math.hypot(p.x,p.z);
          const press=onChest&&profile?Math.min(2.8,Math.max(0,r-profile(Math.atan2(p.x,p.z),p.y)-n.radius-.002)*75):0;
          const fork=i===1?160:36;
          p.x+=delta.x+H*H*(-alpha*p.z+omega*omega*p.x+(tmp.x-p.x)*fork);
          p.y+=delta.y-16.17*H*H;
          p.z+=delta.z+H*H*(alpha*p.x+omega*omega*p.z-press);
        }
      }
      for(let k=0;k<14;k++){
        for(const {nodes} of chains){
          for(let i=1;i<nodes.length;i++){
            const a=nodes[i-1],b=nodes[i];
            delta.subVectors(b.p,a.p);
            const len=delta.length();
            if(len>1e-9){
              delta.multiplyScalar((len-b.length)/len);
              const share=i===1?0:b.mass/(a.mass+b.mass);
              a.p.addScaledVector(delta,share);
              b.p.addScaledVector(delta,share-1);
            }
          }
        }
        // Two strands can originate at the very same knot. Preserve the
        // designed fork and keep their pom-poms from collapsing into one.
        if(k%3===0)for(let a=0;a<chains.length;a++)for(let b=a+1;b<chains.length;b++){
          const left=chains[a].nodes,right=chains[b].nodes;
          for(let i=1;i<left.length;i++)for(let j=1;j<right.length;j++){
            const u=left[i],v=right[j],gap=u.radius+v.radius;
            if(Math.abs(u.p.y-v.p.y)>=gap)continue;
            delta.subVectors(v.p,u.p);
            const dist=delta.length();
            if(dist>=gap)continue;
            if(dist<1e-7)delta.set(Math.sign(v.rest.x-u.rest.x)||1,0,0);
            else delta.multiplyScalar(1/dist);
            const share=v.mass/(u.mass+v.mass);
            u.p.addScaledVector(delta,-(gap-dist)*share);
            v.p.addScaledVector(delta,(gap-dist)*(1-share));
          }
        }
        for(const {nodes} of chains)for(let i=1;i<nodes.length;i++){
          if(k===7)outer?.yieldInside(nodes[i].p,nodes[i].radius);
          contact(nodes[i]);
        }
      }
      for(const {nodes} of chains)for(const n of nodes)motion=Math.max(motion,n.p.distanceToSquared(n.prev));
    }
    quiet=motion<1e-10&&Math.abs(omega)<.003&&!changed?quiet+dt:0;
    for(const chain of chains)chain.indices.forEach((idx,i)=>{
      tmp.copy(chain.nodes[idx].p).applyMatrix4(inverse).toArray(chain.worldPoints[i]);
    });
    for(const chain of chains)for(const f of chain.fringes){
      tmp.copy(chain.nodes[f.first+1].p).applyMatrix4(inverse).toArray(chain.tasselDirections[f.tipIndex]);
    }
    const moving=applyAigalaTails(rig.tailRigs,chains,0,{dt,reset:started,contactFor(item){
      if(!profile&&!outer)return;
      item.group.updateMatrix();
      toBody.multiplyMatrices(matrix,item.group.matrix);
      toCap.copy(toBody).invert();
      const particle={p:point,radius:0};
      return (p,u,r)=>{
        point.copy(p).applyMatrix4(toBody);
        particle.radius=r*scale;
        outer?.yieldInside(point,particle.radius);
        contact(particle);
        p.copy(point).applyMatrix4(toCap);
      };
    }});
    for(const {nodes,fringes} of chains)for(const {first,item,len,strands} of fringes){
      if(!strands)continue;
      // Displace each of the five vertex rings along the simulated tassel
      // centreline while retaining each strand's colour and radial spread.
      const cap=point.copy(nodes[first].p).applyMatrix4(inverse);
      const back=item.group.quaternion.clone().invert();
      const bends=Array.from({length:5},(_,j)=>v3().copy(nodes[first+j].p)
        .applyMatrix4(inverse).sub(cap).applyQuaternion(back).addScaledVector(T.Object3D.DEFAULT_UP,len*j/4));
      for(const {mesh,pos,bind} of strands){
        const q=mesh.quaternion.clone().invert();
        const local=bends.map(p=>p.clone().applyQuaternion(q));
        for(let i=0;i<pos.count;i++){
          const k=i*3,d=local[clamp(Math.round(-4*bind[k+1]/len),0,4)];
          pos.setXYZ(i,bind[k]+d.x,bind[k+1]+d.y,bind[k+2]+d.z);
        }
        pos.needsUpdate=true;
      }
    }
    if(moving)quiet=0;
    return true;
  }
  advance.chains=chains.map(chain=>chain.nodes);
  return advance;
}
