import {assembleToga} from './toga.js';
import * as T from '../../vendor/three/build/three.module.js';
import {bounds} from './graph.js';

// Keep the lining and cloth contact surface concentric around the doll's
// two thighs. The depth centre moves forward as the hip rounds out.
export const hipBlend=y=>1-T.MathUtils.smoothstep(y,1.10,1.48);
export const hipPower=hip=>2+1.25*hip;
export const hipCentre=hip=>.026*hip;

// Subdivide every boundary at the same fractions, regardless of edge length.
// Adjacent triangles share samples, paired edges are welded before relaxation.
export function tessellate(points,n){
  // A notch on a straight edge can differ by a few ULPs after resizing.
  // Triangulate the corners first so an almost-flat face cannot unfold into a flap.
  const area=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
  const corners=points.map((_,i)=>i).filter(i=>Math.abs(area(points[(i+points.length-1)%points.length],
    points[i],points[(i+1)%points.length]))>1e-8);
  const winding=Math.sign(points.reduce((sum,p,i)=>sum+area([0,0],p,points[(i+1)%points.length]),0));
  // Mirror the coordinates, not the vertex order, for matching left/right diagonals.
  const faces=T.ShapeUtils.triangulateShape(corners.map(i=>new T.Vector2(winding*points[i][0],points[i][1])),[])
    .map(face=>face.map(i=>corners[i]));
  // Earcut may omit a collinear notch. Split its enclosing edge explicitly.
  for(let i=0;i<points.length;i++){
    if(faces.some(f=>f.includes(i)))continue;
    for(const f of faces){
      const k=f.findIndex((a,j)=>{
        const b=f[(j+1)%3],d=(u,v)=>Math.hypot(...points[u].map((x,t)=>x-points[v][t]));
        return Math.abs(d(a,i)+d(i,b)-d(a,b))<1e-7;
      });
      if(k<0)continue;
      const c=f[(k+2)%3];
      faces.push([i,f[(k+1)%3],c]);f[(k+1)%3]=i;break;
    }
  }
  const samples=[],ids=new Map(),tri=[];
  function id(x,y){
    const key=Math.round(x*1e6)+','+Math.round(y*1e6);
    if(!ids.has(key)){ids.set(key,samples.length);samples.push([x,y])}
    return ids.get(key);
  }
  const edges=points.map(([x,y],k)=>{
    const [u,v]=points[(k+1)%points.length];
    return Array.from({length:n+1},(_,j)=>id((x*(n-j)+u*j)/n,(y*(n-j)+v*j)/n));
  });
  // The straight centre front and side have different notches. Match
  // their original samples with short rows instead of fan triangles
  // spanning the shoulder, chest and hem.
  const last=points.length-1;
  if((last===7||last===8)&&n>=4){
    const [cx,y]=points[0],[sx,top]=points[2],[,hem]=points[last-2];
    const side=Math.sign(sx-cx),slit=points[last][1];
    if(top===y&&points[3][0]===sx&&points[1][1]===y&&(points[1][0]-cx)*side>0&&(sx-points[1][0])*side>0&&
      points[last-1][0]===cx&&points[last-1][1]===hem&&points[last][0]===cx&&
      slit>y&&slit<hem&&points.slice(3,last-1).every(([x,v],i)=>v>points[i+2][1]&&(x-cx)*side>0)){
      const centre=[...edges[last].slice(1).reverse(),...edges[last-1].slice(1).reverse(),edges[last-1][0]];
      const outer=edges.slice(2,last-2).flatMap(e=>e.slice(0,-1)).concat(edges[last-2][0]);
      const add=(i,j,k)=>side>0?tri.push(i,j,k):tri.push(i,k,j);
      let row=[...edges[0].slice(0,-1),...edges[1]],mid=0;
      for(let j=1;j<outer.length;j++){
        const [edgeX,v]=samples[outer[j]],end=j===outer.length-1;
        const next=end?edges[last-2].slice().reverse():row.map((_,k)=>{
          const frac=k<=n?(points[1][0]-cx)/(sx-cx)*k/n:1-(sx-points[1][0])/(sx-cx)*(2*n-k)/n;
          return k===0?null:id(cx+(edgeX-cx)*frac,v);
        });
        // Stitch the centre edge to the first interior warp.
        const a=row[1],b=next[1];
        while(mid<centre.length-1&&samples[centre[mid+1]][1]<=(v+samples[a][1])/2){
          add(centre[mid],a,centre[mid+1]);mid++;
        }
        if(end)while(mid<centre.length-1){
          add(centre[mid],a,centre[mid+1]);mid++;
        }
        add(centre[mid],a,b);
        for(let i=1;i<row.length-1;i++){
          if(!end){
            add(row[i],row[i+1],next[i]);add(next[i],row[i+1],next[i+1]);
          }else{
            const k=Math.floor(i/2);
            add(row[i],row[i+1],next[i%2?k+1:k]);
            if(i%2&&i>1)add(next[k],row[i],next[k+1]);
          }
        }
        row=next;
      }
      return {samples,edges,tri,body:true};
    }
  }
  // A rectangular sleeve has two edges at the gathered head, one at
  // the cuff and a notch on each side for the gusset. Follow the warp
  // down the sleeve, merging pairs of columns only at the wrist.
  if(points.length===7){
    const [[x,y],[m,my],[r,ry],[a,t],[b,h],[c,d],[e,f]]=points;
    if(y===my&&y===ry&&x<m&&m<r&&Math.abs(2*m-x-r)<1e-6&&a===r&&b===r&&c===x&&e===x&&t===f&&d===h&&t>y&&h>t){
      let prev=[...edges[0].slice(0,-1),...edges[1]];
      for(let j=1;j<2*n;j++){
        const v=j<=n?y+(t-y)*j/n:t+(h-t)*(j-n)/n;
        const row=prev.map(k=>id(samples[k][0],v));
        for(let i=0;i<2*n;i++){
          const A=prev[i],B=prev[i+1],C=row[i+1],D=row[i];
          if((i+j)%2)tri.push(A,B,C,A,C,D);
          else tri.push(A,B,D,B,C,D);
        }
        prev=row;
      }
      for(let i=0;i<n;i++){
        const left=edges[4][n-i],right=edges[4][n-i-1],k=2*i;
        tri.push(prev[k],prev[k+1],left,left,prev[k+1],right,prev[k+1],prev[k+2],right);
      }
      return {samples,edges,tri,straightSleeve:true};
    }
  }
  for(const face of faces){
    const [a,b,c]=face.map(i=>points[i]);
    function at(i,j){
      const coord=k=>(a[k]*(n-i-j)+b[k]*i+c[k]*j)/n;
      return id(coord(0),coord(1));
    }
    for(let i=0;i<n;i++)for(let j=0;i+j<n;j++){
      tri.push(at(i,j),at(i+1,j),at(i,j+1));
      if(i+j<n-1)tri.push(at(i+1,j),at(i+1,j+1),at(i,j+1));
    }
  }
  if(winding<0)for(let i=0;i<tri.length;i+=3)[tri[i],tri[i+1]]=[tri[i+1],tri[i]];
  return {samples,edges,tri};
}
// Sample the posed skin in the upper torso only. Each scanline stores
// both sides, so the slit can slide over the throat without being forced
// to the depth of the chest. Coordinates are in metres.
function shoulderContact(avatar,form){
  const base=form?.shoulderY??1.955;
  const skin=avatar?.getObjectByName(form?'DressForm':'Neck');
  if(!skin?.geometry.index)return null;
  const size=96,step=.006,low=base-.30,rows=64;
  const front=new Float32Array(size*rows).fill(-1);
  const back=new Float32Array(size*rows).fill(1);
  const {attributes:{position},index}=skin.geometry;
  const sample=new T.Vector3(),points=new Float32Array(position.count*3);
  skin.updateWorldMatrix(true,false);
  for(let i=0;i<position.count;i++){
    skin.getVertexPosition(i,sample);
    sample.applyMatrix4(skin.matrixWorld);
    points[i*3]=sample.x/step+size/2;
    points[i*3+1]=(sample.y-low)/step;
    points[i*3+2]=sample.z;
  }
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i)*3,b=index.getX(i+1)*3,c=index.getX(i+2)*3;
    const x=points[a],y=points[a+1],z=points[a+2];
    const bottom=Math.max(0,Math.ceil(Math.min(y,points[b+1],points[c+1])));
    const top=Math.min(rows-1,Math.floor(Math.max(y,points[b+1],points[c+1])));
    if(bottom>top)continue;
    const left=Math.max(0,Math.ceil(Math.min(x,points[b],points[c])));
    const right=Math.min(size-1,Math.floor(Math.max(x,points[b],points[c])));
    const dx=points[b]-x,dy=points[b+1]-y,ex=points[c]-x,ey=points[c+1]-y;
    const det=dx*ey-dy*ex;
    if(Math.abs(det)<1e-8)continue;
    for(let j=bottom;j<=top;j++)for(let k=left;k<=right;k++){
      const u=((k-x)*ey-(j-y)*ex)/det,v=((j-y)*dx-(k-x)*dy)/det;
      if(u<-.00001||v<-.00001||u+v>1.00001)continue;
      const depth=z+u*(points[b+2]-z)+v*(points[c+2]-z),id=j*size+k;
      front[id]=Math.max(front[id],depth);
      back[id]=Math.min(back[id],depth);
    }
  }
  return (q,face)=>{
    const x=Math.round(q.x/step)+size/2,y=Math.round((q.y-low)/step);
    if(x<1||x>=size-1||y<1||y>=rows)return;
    const id=y*size+x;
    const pad=.013+.007*T.MathUtils.smoothstep(base-q.y,.055,.14);
    const near=Math.max(front[id],front[id-1],front[id+1])+pad;
    const far=Math.min(back[id],back[id-1],back[id+1])-pad;
    if(near<far||(q.z>near&&face>=0)||(q.z<far&&face<=0))return;
    const depth=face>0?near-q.z:face<0?far-q.z:
      (near-q.z<q.z-far?near:far)-q.z;
    if(face&&q.y<base-.029){q.z+=depth;return}
    // Over the crest the shortest way out is up, not towards the chest.
    for(let j=y+1;j<rows&&j-y<Math.abs(depth)/step+1;j++){
      const k=j*size+x;
      if(q.z>Math.max(front[k-1],front[k],front[k+1])+.006||q.z<Math.min(back[k-1],back[k],back[k+1])-.006){
        q.y=low+j*step+.008;return;
      }
    }
    q.z+=depth;
  };
}

export function assemble(g,initialAvatar){
  if(g.toga)return assembleToga(g.toga,initialAvatar);
  const root=new T.Group(),nodes=[],links=[],panels=[],N=g.pieces.reduce((s,p)=>s+p.points.length,0)>220?4:9;
  const diagonals=new Map(),bodyWarp=[],warp=[];
  for(const [i,p] of g.pieces.entries()){
    const box=bounds(p.points),data=tessellate(p.points,N);
    const sleeve=data.straightSleeve&&['L','R'].includes(p.place);
    const ids=data.samples.map(([x,y])=>{
      const q={pos:new T.Vector3(),id:nodes.length,body:data.body,u:x-box.x-box.w/2,v:y-box.y};
      nodes.push(q);return q;
    });
    const geometry=new T.BufferGeometry();
    geometry.setIndex(data.tri);
    geometry.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(ids.length*3),3));
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color:p.color,side:T.DoubleSide,roughness:.95}));
    mesh.userData.index=i;mesh.frustumCulled=false;root.add(mesh);
    panels.push({ids,box,p,geometry,sleeve,body:data.body,edges:data.edges.map(row=>row.map(j=>ids[j]))});
    for(let j=0;j<data.tri.length;j+=3)for(let k=0;k<3;k++){
      const a=ids[data.tri[j+k]],b=ids[data.tri[j+(k+1)%3]];
      // Across an interior edge, the opposite vertices resist sharp folding.
      const key=Math.min(a.id,b.id)*1000000+Math.max(a.id,b.id);
      const c=ids[data.tri[j+(k+2)%3]],other=diagonals.get(key);
      if(other){
        links.push({sleeve,a:c,b:other,length:Math.hypot(c.u-other.u,c.v-other.v)/100,bend:true});
        diagonals.delete(key);
      }else{
        diagonals.set(key,c);
        const du=Math.abs(a.u-b.u),dv=Math.abs(a.v-b.v);
        if(sleeve&&du<1e-6)warp.push(a.v<b.v?[a,b]:[b,a]);
        if(du<1e-6&&['front','back'].includes(p.place)&&box.h>35&&dv<box.h*.025)bodyWarp.push(a.v<b.v?[a,b]:[b,a]);
        links.push({sleeve,a,b,length:Math.hypot(du,dv)/100,k:(p.cross?du>dv:dv>du)?.43:.31});
      }
    }
  }
  function first(q){return q.parent?q.parent=first(q.parent):q}
  const edge=([i,k])=>panels[i].edges[k];
  for(const {a,b,flip} of g.seams)edge(a).forEach((q,i)=>{
    const x=first(q),y=first(edge(b)[flip?N-i:i]);
    if(x!==y)y.parent=x;
  });
  const particles=nodes.filter(q=>first(q)===q);
  for(const q of particles){
    q.goal=new T.Vector3();q.prev=new T.Vector3();q.target=new T.Vector3();
    q.normal=new T.Vector3();q.count=0;
  }
  for(const q of nodes){q.point=first(q);q.point.count++}
  // Suspended inserts have no independent chest placement. Resolve
  // their internal points from the actual sewn perimeter, including
  // a shared diagonal when the square is cut in two.
  for(const [i,panel] of panels.entries()){
    if(panel.edges.length>4||!['front','back'].includes(panel.p.place))continue;
    const neighbours=g.seams.filter(({a,b})=>a[0]===i||b[0]===i).map(({a,b})=>panels[a[0]===i?b[0]:a[0]]);
    if(neighbours.length!==panel.edges.length||!neighbours.some(p=>p.sleeve)||!neighbours.some(p=>p.body))continue;
    panel.insert=true;
    for(const q of panel.ids){
      q.insert=true;
      q.point.inserts=(q.point.inserts||0)+1;
    }
  }
  const interior=particles.filter(q=>q.count===q.inserts);
  for(const q of interior)q.adjacent=new Set();
  for(const {a,b,bend} of links)if(!bend&&a.insert){
    a.point.adjacent?.add(b.point);b.point.adjacent?.add(a.point);
  }
  const rims=[];
  for(const {body,edges} of panels)if(body){
    const row=edges[0].concat(edges[1].slice(1));
    for(let i=1;i<row.length-1;i++)rims.push([row[i-1].point,row[i].point,row[i+1].point]);
  }
  // A seam weld alone is a hinge. Couple the adjacent strips through
  // their shared edge, leaving the ends free at the opening and underarm.
  const hinges=[];
  const strip=([i,k])=>{
    const row=panels[i].edges[k];
    return row.slice(1).map((q,j)=>{
      const a=row[j],b=q;
      const c=diagonals.get(Math.min(a.id,b.id)*1000000+Math.max(a.id,b.id));
      return c?.point;
    });
  };
  for(const {a,b,flip} of g.seams){
    const x=strip(a),y=strip(b);
    if(flip)y.reverse();
    const seam=edge(a);
    for(let j=0;j<N;j++){
      if(x[j]&&y[j])hinges.push([seam[j].point,seam[j+1].point,x[j],y[j]]);
    }
  }
  const d=new T.Vector3(),delta=new T.Vector3();
  const atHand=(run,length)=>T.MathUtils.smoothstep(run,length-.21,length-.115);
  const arms=[],motion=new T.Vector3();
  let elapsed=0,pendingTurn=0,idle=0,lastAvatar,initialized=false,rigidity=g.rigidity??.5;
  let form,fall,contact;
  // The body profile already includes clearance. From the fullest seat
  // down, carry its tangent past the thighs instead of tracing every dip.
  function hangingProfile(profile){
    let back=Infinity,front=-Infinity,rx=0;
    return profile.slice(0,66).reverse().map(row=>{
      back=Math.min(back,row.z-row.rz);
      front=Math.max(front,row.z+row.rz);
      rx=Math.max(rx,row.rx);
      return {rx,rz:(front-back)/2,z:(front+back)/2};
    }).reverse();
  }
  function ringAt(y){
    const t=T.MathUtils.clamp(y/form.H*100,25,85),i=Math.floor(t);
    const a=fall[i]??form.profile[i],b=fall[i+1]??form.profile[i+1];
    return {rx:a.rx+(b.rx-a.rx)*(t-i),rz:a.rz+(b.rz-a.rz)*(t-i),z:a.z+(b.z-a.z)*(t-i)};
  }
  function fit(avatar,reset=false){
    form=avatar?.userData?.form;
    if(form&&avatar!==lastAvatar)fall=hangingProfile(form.profile);
    contact=shoulderContact(avatar,form);
    arms.length=0;
    for(const side of ['L','R']){
      const joints=['UpperArm','Forearm','Hand'].map(name=>avatar?.getObjectByName(name+side)?.getWorldPosition(new T.Vector3()));
      if(joints.some(j=>!j))continue;
      for(let i=0;i<2;i++){
        const axis=joints[i+1].clone().sub(joints[i]);
        arms.push({start:joints[i],axis,length2:axis.lengthSq(),radius:form?form.armRadius*(i?.93:1.13):i?.078:.086});
      }
    }
    const cuffEnds={};
    for(const {p,box} of panels)if(box.h<=9&&p.y>0&&['L','R'].includes(p.place)){
      cuffEnds[p.place]=(p.y+box.h)/100;
    }
    for(const q of particles){q.target.set(0,0,0);q.sleeve=false;q.face=0;q.capture=0;q.drape=0;q.guided=false;}
    for(const {ids,p,box,insert,body} of panels){
      if(insert)continue;
      const sign=p.place==='L'?-1:1;
      const bone=name=>avatar?.getObjectByName(name+p.place);
      const arm=['L','R'].includes(p.place);
      const at=(name,fallback)=>arm&&bone(name)?bone(name).getWorldPosition(new T.Vector3()):fallback;
      const shoulder=at('UpperArm',new T.Vector3(sign*.155,1.79,0));
      const hand=at('Hand',new T.Vector3(sign*.3,1.17,.025));
      const elbow=at('Forearm',shoulder.clone().lerp(hand,.5));
      const upper=elbow.clone().sub(shoulder),joint=upper.length();
      const lower=hand.clone().sub(elbow).normalize();
      const length=joint+hand.distanceTo(elbow);
      const cuff=arm&&box.h<=9&&p.y>0;
      const tangent=new T.Vector3(),normal=new T.Vector3(),across=new T.Vector3();
      upper.normalize();
      for(const {u,v,point} of ids){
        const y=(form?.shoulderY??1.955)-(v+p.y)/100,x=(u+p.x)/100;
        if(arm){
          const a=x/box.w*100*Math.PI*2;
          const run=(v+p.y)/100;
          // The joined sleeve hangs from the top of the arm. Extra circumference
          // belongs below the arm; it must not inflate the sleeve cap.
          const skin=form?form.armRadius:.081;
          const t=T.MathUtils.smoothstep(run,0,length);
          const clearance=Math.max(skin*(1.12-.15*t)+.009,form?0:.113*atHand(run,length));
          const slack=Math.max(0,box.w/628-clearance);
          const down=T.MathUtils.smoothstep(-upper.y,.16,.85);
          const gather=T.MathUtils.smoothstep(run,0,length*.5);
          const roll=cuff?0:down*gather*slack*Math.cos(5*a+.6*t)*.32;
          const raised=.995-.18*T.MathUtils.smoothstep(run,length*.42,length*.94);
          const radius=clearance+slack*(cuff?.22:T.MathUtils.lerp(raised,.07+.21*gather,down))+roll;
          const fall=(radius-clearance)*(1.08-.25*t)*(1-.94*down);
          point.sleeve=true;
          const atWrist=T.MathUtils.smoothstep(run,length*.62,length*.91);
          point.capture=Math.max(point.capture,cuff?.84:.036+.514*atWrist);
          // A full-length cuff stops just above the wrist. Short sleeves retain
          // their intended forearm length even when graded from a different form.
          const end=cuffEnds[p.place];
          const reach=end&&end>length*.74?Math.min(end+.12,length-(form?.012:.036))/end:1;
          const start=.028+down*skin*(1.1+.25*(1-Math.cos(a)));

          const along=run*reach+start*(1-T.MathUtils.smoothstep(run,0,length*.86));
          tangent.copy(upper).lerp(lower,T.MathUtils.smoothstep(along,joint-.075,joint+.075)).normalize();
          normal.set(-tangent.y*sign,tangent.x*sign,0).normalize();
          across.crossVectors(tangent,normal).multiplyScalar(sign);
          d.copy(shoulder).addScaledVector(upper,Math.min(joint,along)).addScaledVector(lower,Math.max(0,along-joint));
          d.addScaledVector(normal,radius*Math.cos(a)-fall+.012*(1-down)*(cuff?0:1)).addScaledVector(across,-(clearance+(radius-clearance)*.5+roll*.5)*Math.sin(a));
          if(!cuff){
            point.guided=true;
            (point.guide??=new T.Vector3()).copy(d);
            (point.axis??=new T.Vector3()).copy(tangent);
          }
        }else if(p.place==='flat')d.set(x,y,.32);
        else if(form){
          const row=ringAt(y),side=p.place==='back'?-1:1;
          const skirt=1-T.MathUtils.smoothstep(y/form.H,.55,.70);
          const r=Math.max(row.rx+.014-.009*skirt,Math.min(.29,box.w/157)*(1-.09*skirt));
          const angle=T.MathUtils.clamp(x/r,-1.57,1.57);
          const shoulder=T.MathUtils.smoothstep(y/form.H,.748,.827);
          const width=Math.min(Math.abs(x)/form.S,1);
          d.set(T.MathUtils.lerp(r*Math.sin(angle),x*.79,shoulder),
            y+(.027-.062*width)*shoulder,
            row.z+side*(row.rz+.025-.015*skirt)*Math.cos(angle)*(1-.9*shoulder*width));
        }
        else{
          const hip=hipBlend(y);
          const r=.212+.074*hip-.062*T.MathUtils.smoothstep(y,1.78,1.97);
          const angle=T.MathUtils.clamp(x/Math.max(r,box.w/157),-1.57,1.57);
          d.set(r*Math.sin(angle),y,hipCentre(hip)+(p.place==='back'?-1:1)*(.163+.018*hip)*Math.cos(angle));
          if(y>1.72){
            const shoulder=T.MathUtils.smoothstep(y,1.72,1.955);
            d.x+=(x*.66-d.x)*shoulder;
            d.z*=1-.8*shoulder*Math.min(1,Math.abs(x)/.16);
            d.y+=(.023-.103*Math.min(1,Math.abs(x)/.32))*shoulder;
          }
        }
        if(!arm&&p.place!=='flat'){
          const face=p.place==='back'?-1:1;
          point.face+=face;
          if(body&&p.y===0){
            const scale=form?.S??.19;
            const shoulder=1-T.MathUtils.smoothstep(v/100,0,scale*.9);
            const neck=1-T.MathUtils.smoothstep(Math.abs(x),0,scale);
            const side=Math.sign(x);
            const opening=Math.abs(p.points[1][0]-p.points[0][0])/100;
            const phi=Math.min(1,Math.abs(x)/opening)*Math.PI/2;
            const depth=form?(face>0?.087:.044):.107;
            d.z=T.MathUtils.lerp(d.z,face*depth*Math.cos(phi),shoulder);
            d.x=T.MathUtils.lerp(d.x,side*(scale*.58*Math.sin(phi)+Math.max(0,Math.abs(x)-opening)*.8),shoulder);
            d.y=T.MathUtils.lerp(d.y,y+(form?.027:-.02)-.038*neck*(face>0?1:.18)-.07*Math.max(0,Math.abs(x)/scale-.65),shoulder);
          }
          // Spare width in each quarter panel falls along the grain.
          // Fade the flutes near the side seam and at the supported chest.
          const amt=form?1-T.MathUtils.smoothstep(y/form.H,.59,.81):1-T.MathUtils.smoothstep(y,1.38,1.93);
          const width=box.w/100;
          const spare=Math.max(0,width-(form?form.dims.hip/400:.34));
          if(amt>0&&spare>0&&box.h>35){
            const grain=Math.min(1,Math.abs(x)/width);
            const wave=Math.cos(4.6*Math.PI*grain+.44*amt);
            d.z+=face*amt*Math.min(.020,spare*.17)*(.38-wave)*(1-T.MathUtils.smoothstep(grain,.62,.95));
            point.drape=.055*amt;
          }
        }
        point.target.add(d);
      }
    }
    idle=0;
    const restart=reset||!initialized||lastAvatar!==avatar;
    lastAvatar=avatar;initialized=true;
    for(const q of particles){
      if(q.adjacent){q.sleeve=true;continue}
      q.target.divideScalar(q.count-(q.inserts||0));
      if(q.guided)q.target.lerp(q.guide,q.count===1?1:T.MathUtils.lerp(.84,1,T.MathUtils.smoothstep(-q.axis.y,.12,.8)));
    }
    // Start at the adjacent seam centroid so relaxation is independent
    // of the distance from the world origin.
    for(const panel of panels)if(panel.insert){
      d.set(0,0,0);
      let count=0;
      for(const {point} of panel.ids)if(!point.adjacent){d.add(point.target);count++}
      d.divideScalar(count||1);
      for(const {point} of panel.ids)if(point.adjacent)point.target.copy(d);
    }
    for(let i=0;i<16&&interior.length;i++)for(const q of interior){
      q.target.set(0,0,0);
      for(const other of q.adjacent)q.target.add(other.target);
      q.target.divideScalar(q.adjacent.size);
    }
    for(const q of particles){
      // Carry the local sleeve frame with a moving arm before integrating the
      // residual cloth velocity. This also handles one-frame jumps in pose.
      if(!restart&&q.sleeve){
        motion.subVectors(q.target,q.goal);
        if(q.guided&&q.capture<.53){
          // Transport the cross-section on pose changes. Let the cloth
          // travel the remaining distance along the arm under its own weight.
          const slide=delta.subVectors(q.target,q.pos).dot(q.axis);
          const lag=T.MathUtils.clamp(slide,0,.045)*(1-q.capture/.53);
          motion.addScaledVector(q.axis,-Math.min(lag,motion.length()*.21));
        }
        q.pos.add(motion);q.prev.add(motion);q.goal.copy(q.target);
      }
      if(restart){
        q.goal.copy(q.target);q.pos.copy(q.goal);q.prev.copy(q.goal);
      }
    }
    if(restart){
      pendingTurn=elapsed=0;
      for(let i=0;i<10;i++)step(0);
      for(const q of particles)q.prev.copy(q.pos);
      paint();
    }
  }
  // Fixed-step damped Verlet. Pose changes move the supports without erasing velocity.
  function step(turn){
    let speed=0;
    for(const q of particles){
      const p=q.pos;
      motion.subVectors(q.target,q.goal).clampLength(0,.055);
      q.goal.add(motion);
      delta.subVectors(p,q.prev).multiplyScalar(.91).clampLength(0,.036);
      q.prev.copy(p);
      p.add(delta).addScaledVector(motion,.76);
      const lag=turn*(.12+.46*T.MathUtils.smoothstep(1.8-p.y,0,1.4));
      p.x-=lag*p.z;p.z+=lag*p.x;
      p.y-=9.81/3600;
    }
    for(let pass=0;pass<3;pass++){
      for(const q of particles){
        const support=form?T.MathUtils.smoothstep(q.goal.y/form.H,.735,.816):T.MathUtils.smoothstep(q.goal.y,1.72,1.94);
        if(q.guided&&q.capture<.53){
          // Constrain across the arm. Leave the warp free to settle under
          // gravity until the cuff, shoulder fabric or another fold stops it.
          delta.subVectors(q.goal,q.pos);
          const slip=delta.dot(q.axis);
          const cross=.15+.08*T.MathUtils.smoothstep(q.axis.y,-.86,-.12);
          q.pos.addScaledVector(delta,cross).addScaledVector(q.axis,(q.capture-cross)*slip);
        }else q.pos.lerp(q.goal,q.sleeve?q.capture:.021+.018*support);

        if(q.drape&&!q.sleeve)q.pos.z+=(q.goal.z-q.pos.z)*q.drape;
      }
      for(const {a,b,length,k,bend,sleeve} of links){
        const x=a.point.pos,y=b.point.pos;
        delta.subVectors(x,y);
        const dist=delta.length();
        if(dist<1e-7)continue;
        if(dist<length&&(sleeve||a.body||a.insert))continue;
        const strength=bend ? .009+.065*rigidity : dist>length ? k : .036;
        delta.multiplyScalar((1-length/dist)*strength);
        x.sub(delta);y.add(delta);
      }
      for(const [a,q,b] of rims){
        delta.copy(a.pos).lerp(b.pos,.5);
        const lift=delta.y-q.pos.y;
        q.pos.lerp(delta,.44);
        if(lift>0)q.pos.y+=lift*.45;
      }
      // Relax the dihedral across each stitched edge. Correct only
      // perpendicular to that edge, without sliding one panel past another.
      const bend=.065+.09*rigidity;
      for(const [a,b,c,e] of hinges){
        d.subVectors(a.pos,b.pos);
        delta.addVectors(c.pos,e.pos).sub(a.pos).sub(b.pos);
        delta.addScaledVector(d,-d.dot(delta)/(d.lengthSq()||1)).multiplyScalar(bend);
        delta.clampLength(0,.002);
        a.pos.add(delta);b.pos.add(delta);c.pos.sub(delta);e.pos.sub(delta);
      }
      // Resist a row folding back over its neighbour while allowing
      // transverse fullness. Distribute excess over the whole sleeve.
      for(const [u,v] of warp){
        const a=u.point,b=v.point;
        if(!a.guided)continue;
        delta.subVectors(b.pos,a.pos);
        const span=(v.v-u.v)/100;
        const gap=delta.dot(a.axis);
        if(gap<span*.66){
          motion.copy(a.axis).multiplyScalar((span*.66-gap)*.47);
          a.pos.sub(motion);b.pos.add(motion);
        }
      }
      // Prevent narrow triangles near the centre opening from turning
      // inside out along a vertical fold when one row meets the hip.
      for(const [u,v] of bodyWarp){
        if(u.point.sleeve||v.point.sleeve)continue;
        const a=u.point.pos,b=v.point.pos;
        const w=T.MathUtils.smoothstep(u.v,32,52)*.43;
        const dx=(a.x-b.x)*w,dz=(a.z-b.z)*w;
        a.x-=dx;b.x+=dx;a.z-=dz;b.z+=dz;
      }
      for(const q of particles){
        collide(q.pos,q.goal,q.sleeve,Math.sign(q.face));
        if(q.capture>.53){
          const maxDrift=q.capture>.8?.006:.014;
          delta.subVectors(q.pos,q.goal).clampLength(0,maxDrift);
          q.pos.copy(q.goal).add(delta);
        }
      }
      // Spread contact from high points along the neckline. Only lift
      // valleys so the relaxed rim stays outside the shoulder surface.
      for(const [a,q,b] of rims){
        const lift=(a.pos.y+b.pos.y)*.5-q.pos.y;
        if(lift>0)q.pos.y+=lift*.81;
      }
    }
    for(const q of particles){
      speed=Math.max(speed,q.pos.distanceToSquared(q.prev),q.goal.distanceToSquared(q.target));
    }
    return speed;
  }
  function collide(q,goal,sleeve,face){
    if(sleeve){
      // Where the armpit closes, separate sideways instead of splitting
      // successive rows onto opposite faces of the chest.
      const row=form?ringAt(q.y):null;
      const rx=row?.rx??.193,rz=row?.rz??.146;
      const side=Math.sign(goal.x),dz=(q.z-(row?.z??0))/rz;
      if(Math.abs(dz)<1&&q.y<(form?.shoulderY??1.81)){
        const rim=rx*Math.sqrt(1-dz*dz);
        if(q.x*side<rim)q.x=side*rim;
      }
    }else if(contact&&q.y>(form?.shoulderY??1.955)-.217){
      contact(q,face);
      if(form&&face){
        const row=ringAt(q.y);
        const t=T.MathUtils.smoothstep(form.shoulderY-q.y,.048,.196);
        const x=Math.abs(q.x)/(row.rx+.020);
        if(x<1){
          const z=(row.rz+.022)*(1-x**4)**.25;
          q.z+=face*t*Math.max(0,z-face*(q.z-row.z));
        }
      }
    }else if(form){
      const h=q.y/form.H;
      q.y=Math.max(.004,q.y);
      const {rx,rz,z}=ringAt(q.y);
      const cap=T.MathUtils.smoothstep(h,.787,.839);
      const skirt=1-T.MathUtils.smoothstep(h,.55,.665);
      const width=(rx+.016-.013*skirt)*(1-cap)+.066*cap;
      if(!sleeve&&h<.665){
        const ratio=(Math.abs(q.x/width)**3+Math.abs((q.z-z)/(rz+.012-.009*skirt))**3)**(1/3);
        if(ratio>.0001&&ratio<1){q.x/=ratio;q.z=z+(q.z-z)/ratio}
      }
      const depth=(rz+.012-.009*skirt)*(1-cap)+.064*cap;
      const x=q.x/width;
      if(Math.abs(x)<1){
        const rim=depth*Math.pow(1-Math.abs(x)**2.6,1/2.6);
        const side=face||Math.sign(Math.abs(goal.z-z)>.008?goal.z-z:q.z-z)||1;
        if((q.z-z)*side<rim&&Math.abs(q.z-z)<depth)q.z=z+rim*side;
      }
      if((!sleeve||face)&&h>.70&&Math.abs(q.x)<form.S+.087){
        // The shoulder cap bridges the neck ring and the mobile upper arm.
        const lateral=Math.abs(q.x)/form.S;
        const dx=Math.max(0,Math.abs(q.x)-form.S),dz=q.z+.005;
        const top=Math.max(form.shoulderY+.047-.049*Math.min(1,lateral),form.shoulderAt(q.x)+.016);
        const radius=.112;
        const dist=1-(dx/.087)**2;
        if(dist>0){
          const zMax=.124*Math.sqrt(Math.max(0,dist-((q.y-top+radius)/radius)**2));
          if(goal.y>form.shoulderY-.078&&Math.abs(dz)<.094&&lateral>.28&&(!face||face*dz>=0)){
            q.y=Math.max(q.y,top-radius+radius*Math.sqrt(Math.max(0,dist-(dz/.124)**2)));
          }else if(Math.abs(dz)<zMax){
            q.z=-.005+(face||Math.sign(goal.z+.005)||1)*zMax;
          }
        }
      }
    }else{
      const hip=hipBlend(q.y),neck=T.MathUtils.smoothstep(q.y,1.78,1.99);
      const power=hipPower(hip),centre=hipCentre(hip);
      const r=(Math.abs(q.x/(.205+.069*hip-.104*neck))**power+
        Math.abs((q.z-centre)/(.158+.014*hip-.064*neck))**power)**(1/power);
      if(r>0&&r<1){q.x/=r;q.z=centre+(q.z-centre)/r}
      // Rounded shoulder clearance, blending from the neck into the arm root.
      if(!sleeve&&q.y>1.68&&q.y<2.04){
        const dx=q.x-T.MathUtils.clamp(q.x,-.144,.144),dy=q.y-1.796;
        // Keep the two faces of a shoulder on their respective sides even
        // when a sudden pose change carries a particle through the centre.
        if(Math.abs(goal.z)>.005&&Math.abs(q.x)<.242){
          const z=.147*Math.sqrt(Math.max(0,1-(dx/.115)**2-(dy/.112)**2));
          if(q.z*Math.sign(goal.z)<z)q.z=Math.sign(goal.z)*z;
        }
        const radius=Math.hypot(dx/.115,dy/.112,q.z/.143);
        if(radius>0&&radius<1){
          const push=1/radius-1;
          q.x+=dx*push;q.y+=dy*push;q.z+=q.z*push;
        }
      }
    }
    for(const arm of arms){
      delta.subVectors(q,arm.start);
      const t=T.MathUtils.clamp(delta.dot(arm.axis)/(arm.length2||1),0,1);
      delta.addScaledVector(arm.axis,-t);
      const len=delta.length();
      if(sleeve&&t>0&&t<1&&len<arm.radius){
        const r=arm.radius;
        motion.subVectors(goal,arm.start);
        motion.addScaledVector(arm.axis,-motion.dot(arm.axis)/arm.length2);
        const length=motion.length();
        if(length>.005&&goal.distanceToSquared(q)<.04){
          motion.divideScalar(length);
          const projection=delta.dot(motion);
          if(projection<r*.9){q.addScaledVector(motion,r-projection);continue}
        }
      }
      if(len<arm.radius&&len>1e-7)q.addScaledVector(delta,arm.radius/len-1);
    }
    // Arm contact must not push the front or back through the ribcage.
    if(form&&!sleeve&&face&&q.y>form.H*.60&&q.y<form.shoulderY-(contact?.217:.04)){
      const {rx,rz,z}=ringAt(q.y),blend=T.MathUtils.smoothstep(q.y/form.H,.60,.68);
      const x=Math.abs(q.x)/(rx+.02*blend);
      if(x<1){
        const depth=(rz+.022*blend)*(1-x**(3+blend))**(1/(3+blend));
        if((q.z-z)*face<depth)q.z=z+face*depth;
      }
    }
  }
  const normal=new T.Vector3();
  function paint(){
    for(const q of particles)if(q.count>1)q.normal.set(0,0,0);
    for(const {geometry,ids} of panels){
      const a=geometry.attributes.position;
      ids.forEach(({point:{pos}},i)=>a.setXYZ(i,pos.x,pos.y,pos.z));
      a.needsUpdate=true;geometry.computeVertexNormals();geometry.boundingSphere=null;
      ids.forEach(({point},i)=>{
        if(point.count<2)return;
        normal.fromBufferAttribute(geometry.attributes.normal,i);
        point.normal.addScaledVector(normal,normal.dot(point.normal)<0?-1:1);
      });
    }
    // Share lighting at welded boundaries, including mirrored paper pieces.
    for(const {geometry,ids} of panels){
      const n=geometry.attributes.normal;
      ids.forEach(({point},i)=>{
        if(point.count<2||point.normal.lengthSq()<1e-8)return;
        const avg=point.normal.normalize();
        normal.fromBufferAttribute(n,i);
        const sign=normal.dot(avg)<0?-1:1;
        n.setXYZ(i,sign*avg.x,sign*avg.y,sign*avg.z);
      });
    }
  }
  root.userData.bindCloth=fit;
  root.userData.reset=()=>fit(lastAvatar,true);
  root.userData.stiffness=value=>{rigidity=T.MathUtils.clamp(value,0,1);idle=0};
  root.userData.advance=(dt=1/60,turn=0)=>{
    if(!particles.length)return false;
    if(Math.abs(turn)>.0001)idle=0;
    if(idle>=12)return false;
    pendingTurn+=turn;
    elapsed+=T.MathUtils.clamp(dt,0,.05);
    const count=Math.floor(elapsed*60);
    if(!count)return false;
    elapsed-=count/60;
    for(let i=0;i<count;i++){
      const speed=step(T.MathUtils.clamp(pendingTurn/count,-.16,.16));
      idle=speed<1e-9?idle+1:0;
    }
    pendingTurn=0;paint();return true;
  };
  fit(initialAvatar);return root;
}