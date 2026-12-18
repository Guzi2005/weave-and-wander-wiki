import * as T from '../vendor/three/build/three.module.js';

// A panel has two coordinate systems: the cut in the plane (rest lengths),
// and its initial placement on the doll. Sewing reuses particle IDs across
// panels, leaving independent UVs on each side of every seam.
export function sewnCloth(root,color,crossGrain=()=>false){
 const points=[],links=[],pieces=[];
 const particle=(x,y,z,bone='Spine',fixed=false)=>{
   points.push({rest:new T.Vector3(x,y,z),bone,fixed});
   return points.length-1;
 };
 function panel(name,w,h,place,cut,uv=(u,v)=>[u,1-v],slit=null,gather=null,hinge=null){
   // Duplicate a column along the opening, welding it again below the cut.
   const cross=crossGrain(name);
   const split=slit?.column??-1,cols=w+Number(!!slit);
   const ids=[],pattern=[],tex=[],index=[],stride=cols+1;
   const column=i=>i+Number(!!slit&&i>split);
   function link(a,b,k){
     // A bias seam shares particles but has no braces across the fold.
     if(hinge&&hinge(a%stride,Math.floor(a/stride))*hinge(b%stride,Math.floor(b/stride))<0)return;
     if(points[ids[a]].follow||points[ids[b]].follow)return;
     // Gathering takes up weft at the stitch line without shortening the
     // warp or changing the cut dimensions exported for the cloth panel.
     const from=pattern[a],to=pattern[b];
     const ease=gather?gather((Math.floor(a/stride)+Math.floor(b/stride))/(2*h)):1;
     const rest=Math.hypot((from.x-to.x)*ease,from.y-to.y);
     links.push(ids[a],ids[b],rest,k);
   }
   for(let j=0;j<=h;j++)for(let c=0;c<=cols;c++){
     const i=c-Number(!!slit&&c>split),a=ids.length,u=i/w,v=j/h;
     const duplicate=!!slit&&c===split+1;
     ids.push(duplicate&&j>=slit.rows?ids[a-1]:place(i,j,u,v,duplicate));
     pattern.push(new T.Vector2(...cut(u,v)));
     tex.push(...uv(u,v));
     if(i&&!duplicate)link(a,a-1,.86);
     if(j)link(a,a-stride,.88);
     if(i&&j&&!duplicate){link(a,a-stride-1,.25);link(a-1,a-stride,.25)}
     if(i>1&&!duplicate&&(!slit||c!==split+2))link(a,a-2,.09);
     if(j>1)link(a,a-2*stride,.09);
     // Long warp constraints resist accumulated stretch under the weight of the hem.
     if(cross){
       const run=slit&&c>split?c-split-1:c;
       if(run>=4)link(a,a-4,.6);
       if(run>=8)link(a,a-8,.4);
     }else{
       if(j>=4)link(a,a-4*stride,.6);
       if(j>=8)link(a,a-8*stride,.4);
     }
     if(c<cols&&c!==split&&j<h)index.push(a,a+stride,a+1,a+1,a+stride,a+stride+1);
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.BufferAttribute(new Float32Array(ids.length*3),3).setUsage(T.DynamicDrawUsage));
   g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));g.setIndex(index);
   const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.9,side:T.DoubleSide}));
   mesh.name=name;mesh.frustumCulled=false;root.add(mesh);
   const piece={mesh,ids,at:(i,j,right=false)=>ids[j*stride+column(i)+Number(right&&i===split)],pattern};
   piece.columns=stride;pieces.push(piece);return piece;
 }
 // Couple the first interior rows across a sewn edge so that the join
 // resists folding back on itself. Retain ease at the gathered sleeve head.
 function bendAcross(a,b,span){
   links.push(a,b,span,.105);
 }
 function solve(gravity,bend,finishDrape,innerPanel){
   const x=points.map(p=>p.rest.clone()),prev=x.map(p=>p.clone()),goal=x.map(p=>p.clone());
   const weights=points.map(p=>Number(!p.fixed)),edges=new Float32Array(links);
   const inv=new T.Matrix4(),frames=new Map(),tmp=new T.Vector3(),shoulder=new T.Vector3();
   let avatar,acc=0,quiet=0;
   function bind(model){
     avatar=model;
     const skeleton=model.getObjectByName('Neck')?.skeleton;
     if(!skeleton)return;
     skeleton.bones.forEach((bone,i)=>{
       frames.set(bone.name,{bone,offset:skeleton.boneInverses[i],matrix:new T.Matrix4()});
     });
   }
   const capsules=['L','R'].flatMap(s=>[
     ['UpperArm'+s,'Forearm'+s,.076],['Forearm'+s,'Hand'+s,.074]
   ]).map(([a,b,r])=>({a,b,r,start:new T.Vector3(),axis:new T.Vector3()}));
   for(const c of capsules){
     const side=c.a.endsWith('L')?-1:1,upper=c.a.startsWith('Upper');
     c.start.set(side*(upper?.155:.27),upper?1.79:1.48,0);
     c.axis.set(side*(upper?.115:.03),-.31,upper?0:.025);
     c.len=c.axis.lengthSq();
   }
   const shoulders=[capsules[0],capsules[2]].map(c=>({
     origin:c.start.clone(),center:c.start.clone(),delta:new T.Vector3(),joint:c.start
   }));
   function followClavicles(){
     for(const {origin,center,delta,joint} of shoulders){
       tmp.copy(origin);
       if(frames.size)tmp.applyMatrix4(frames.get('Spine').matrix);
       delta.copy(joint).sub(tmp);
       center.copy(joint);
       center.x+=Math.sign(origin.x)*.009;
       center.y-=.006;
       center.z+=.005;
     }
   }
   followClavicles();
   function pose(){
     if(!frames.size)return false;
     avatar.updateWorldMatrix(true,false);
     for(const {bone} of frames.values())bone.updateWorldMatrix(true,false);
     inv.copy(avatar.matrixWorld).invert();
     for(const f of frames.values())f.matrix.multiplyMatrices(inv,f.bone.matrixWorld).multiply(f.offset);
     for(const c of capsules){
       c.start.setFromMatrixPosition(frames.get(c.a).bone.matrixWorld).applyMatrix4(inv);
       c.axis.setFromMatrixPosition(frames.get(c.b).bone.matrixWorld).applyMatrix4(inv).sub(c.start);
       c.len=Math.max(.00001,c.axis.lengthSq());
     }
     followClavicles();
     let changed=false;
     for(let i=0;i<x.length;i++){
       const p=points[i],target=goal[i];
       tmp.copy(p.rest).applyMatrix4(frames.get(p.bone).matrix);
       if(p.elbowBlend!==undefined){
         const side=p.bone.slice(-1);
         tmp.copy(p.rest).applyMatrix4(frames.get('UpperArm'+side).matrix);
         shoulder.copy(p.rest).applyMatrix4(frames.get('Forearm'+side).matrix);
         tmp.lerp(shoulder,p.elbowBlend);
       }
       if(!p.fixed&&(p.bone==='Spine'||p.shoulderBlend!==undefined)){
         const girdle=shoulders[p.rest.x<0?0:1];
         if(p.bone==='Spine'&&p.shoulderBlend)tmp.copy(p.rest).applyMatrix4(frames.get(p.rest.x<0?'UpperArmL':'UpperArmR').matrix);
         const pull=T.MathUtils.smoothstep(Math.abs(p.rest.x),.10,.208)
           *T.MathUtils.smoothstep(p.rest.y,1.64,1.805);
         shoulder.copy(p.rest).applyMatrix4(frames.get('Spine').matrix).addScaledVector(girdle.delta,pull);
         tmp.lerp(shoulder,1-(p.shoulderBlend??0));
       }
       if(tmp.distanceToSquared(target)>1e-9)changed=true;
       target.copy(tmp);
     }
     return changed;
   }
   function project(){
     for(let i=0;i<x.length;i++){
       if(!weights[i])continue;
       const p=x[i];
       // Long shifts sit between the arms and the torso below the gussets.
       if(innerPanel?.(i,p))continue;
       // Shirt clearance includes the linen shift. Narrow the collider above the shoulders.
       const f=T.MathUtils.smoothstep(p.y,1.795,1.985);
       const rx=.225-.125*f,rz=.188-.101*f;
       const q=p.x*p.x/(rx*rx)+p.z*p.z/(rz*rz);
       if(q<1&&q>1e-9){const k=1/Math.sqrt(q);p.x*=k;p.z*=k}

       // A sloped collarbone-to-arm envelope, following shoulder elevation.
       const shoulder=shoulders[p.x<0?0:1];
       const dx=Math.abs(p.x),depth=Math.abs(p.z-.005);
       if(dx>.09&&dx<.337&&depth<.105&&p.y>shoulder.center.y+.012){
         const lift=shoulder.delta.y;
         const crown=1.95-.38*(dx-.11)-2.9*Math.max(0,dx-.18)**2
           +lift*T.MathUtils.smoothstep(dx,.11,.238)-.09*(depth/.105)**2;
         p.y=Math.max(p.y,crown);
       }
       // Clavicle to deltoid, above the upper-arm capsule.
       const cap=shoulders[p.x<0?0:1].center;
       tmp.copy(p).sub(cap);
       const radius=.094,d2=tmp.lengthSq();
       if(d2<radius*radius&&d2>1e-10)p.addScaledVector(tmp,radius/Math.sqrt(d2)-1);
       for(const c of capsules){
         tmp.copy(p).sub(c.start);
         tmp.addScaledVector(c.axis,-T.MathUtils.clamp(tmp.dot(c.axis)/c.len,0,1));
         const d=tmp.lengthSq();
         if(d<c.r*c.r&&d>1e-10)p.addScaledVector(tmp,c.r/Math.sqrt(d)-1);
       }
     }
   }
   function step(turn){
     for(let i=0;i<x.length;i++){
       const p=x[i],old=prev[i];
       if(!weights[i]){old.copy(goal[i]);p.copy(old);continue}
       tmp.copy(p).sub(old).multiplyScalar(.93).clampLength(0,.032);
       old.copy(p);p.add(tmp);p.y-=gravity/3600;
       p.z+=turn*p.x*.24;p.x-=turn*old.z*.24;
       // Limit drift on large pose changes without pinning folds to a skin.
       tmp.copy(goal[i]).sub(p);
       const d=tmp.lengthSq();
       const limit=points[i].yoke!==undefined?.044-.024*points[i].yoke:points[i].bone==='Spine'?.051:.042;
       if(d>limit*limit)p.addScaledVector(tmp,1-limit/Math.sqrt(d));
     }
     for(let pass=0;pass<4;pass++){
       for(let j=0;j<edges.length;j+=4){
         const a=edges[j],b=edges[j+1],mass=weights[a]+weights[b];
         if(!mass||a===b)continue;
         const dx=x[b].x-x[a].x,dy=x[b].y-x[a].y,dz=x[b].z-x[a].z;
         const len=Math.sqrt(dx*dx+dy*dy+dz*dz);
         if(len<1e-8)continue;
         const k=edges[j+3],s=(1-edges[j+2]/len)*(k<.12?k*bend:k)/mass;
         if(weights[a]){x[a].x+=s*dx;x[a].y+=s*dy;x[a].z+=s*dz}
         if(weights[b]){x[b].x-=s*dx;x[b].y-=s*dy;x[b].z-=s*dz}
       }
       project();
     }
   }
   // Filter sub-grid wrinkles once across sewn boundaries, without averaging
   // the independent UVs or feeding smoothed positions back into dynamics.
   const neighbors=x.map(()=>new Set()),display=x.map(p=>p.clone());
   for(let i=0;i<edges.length;i+=4){
     if(edges[i+3]<.8)continue;
     const a=edges[i],b=edges[i+1];neighbors[a].add(b);neighbors[b].add(a);
   }
   // Match normals on different UV islands, retaining winding on mirrored pieces.
   const seamNodes=new Map();
   for(const piece of pieces)piece.ids.forEach((id,i)=>{
     if(!seamNodes.has(id))seamNodes.set(id,[]);
     seamNodes.get(id).push([piece.mesh.geometry,i]);
   });
   const seams=[...seamNodes.values()].filter(entries=>entries.length>1);
   // Filter the gathered seam allowance across panels. Use the same shared
   // particles on both sides so the finish cannot pull the sleeve apart.
   const allowance=new Set();
   for(const piece of pieces)if(/^(Estonian|Linen)Sleeve[LR]$/.test(piece.mesh.name)){
     for(const id of piece.ids.slice(0,piece.columns*6)){
       allowance.add(id);
       for(const j of neighbors[id])allowance.add(j);
     }
   }
   const filtered=Array.from(allowance,i=>[i,new T.Vector3()]);
   const ref=new T.Vector3(),sum=new T.Vector3();
   function draw(){
     for(let i=0;i<x.length;i++){
       const p=display[i].copy(x[i]),adj=neighbors[i];
       if(!weights[i]||!adj.size)continue;
       p.multiplyScalar(.4);
       for(const j of adj)p.addScaledVector(x[j],.6/adj.size);
     }
     for(let pass=0;pass<3;pass++){
       for(const [i,q] of filtered){
         q.copy(display[i]).multiplyScalar(.35);
         for(const id of neighbors[i])q.addScaledVector(display[id],.65/neighbors[i].size);
       }
       for(const [i,q] of filtered)display[i].copy(q);
     }
     for(let i=0;i<points.length;i++){
       const f=points[i].follow;
       if(f){display[i].copy(display[f.a]).lerp(display[f.b],f.t);display[i].y+=f.dy}
     }
     finishDrape?.(display);
     for(const {mesh,ids} of pieces){
       const g=mesh.geometry,pos=g.attributes.position;
       for(let i=0;i<ids.length;i++){const p=display[ids[i]];pos.setXYZ(i,p.x,p.y,p.z)}
       pos.needsUpdate=true;g.computeVertexNormals();g.boundingSphere=null;
     }
     for(const entries of seams){
       ref.fromBufferAttribute(entries[0][0].attributes.normal,entries[0][1]);
       sum.set(0,0,0);
       for(const [g,i] of entries){
         tmp.fromBufferAttribute(g.attributes.normal,i);
         sum.addScaledVector(tmp,tmp.dot(ref)<0?-1:1);
       }
       sum.normalize();
       for(const [g,i] of entries){
         const normal=g.attributes.normal;
         const sign=tmp.fromBufferAttribute(normal,i).dot(ref)<0?-1:1;
         normal.setXYZ(i,sign*sum.x,sign*sum.y,sign*sum.z);
       }
     }
   }
   function settle(){
     pose();
     for(let i=0;i<x.length;i++){x[i].copy(goal[i]);prev[i].copy(goal[i])}
     for(let j=0;j<12;j++)step(0);
     draw();quiet=0;acc=0;
   }
   settle();
   // Offline sampling and playback use shared seam particles before lace and collar finishing.
   root.userData.clothSample=()=>({
     positions:x.flatMap(p=>p.toArray()),links,
     pinned:points.map(p=>!!(p.fixed||p.follow))
   });
   root.userData.bakedPose={count:x.length,apply(sample){
     for(let i=0;i<x.length;i++)x[i].fromArray(sample,i*3);
     draw();
   }};
   root.userData.bindCloth=model=>{bind(model);settle()};
   root.userData.advance=(dt,turn=0,reset=false)=>{
     if(root.userData.bakedPose.active)return false;
     if(reset){settle();return true}
     if(pose()||Math.abs(turn)>.0001)quiet=0;
     if(quiet>90)return false;
     acc+=Math.min(.05,dt);
     const n=Math.floor(acc*60);
     if(!n)return true;
     acc-=n/60;quiet+=n;
     for(let i=0;i<n;i++)step(T.MathUtils.clamp(turn/n,-.1,.1));
     draw();return true;
   };
   root.userData.pattern=()=>pieces.map(({mesh,columns,ids,pattern})=>({
     name:mesh.name,columns,vertices:pattern.map((q,i)=>[q.x,q.y,ids[i]])
   }));
 }
 return {particle,panel,solve,points,bendAcross};
}
