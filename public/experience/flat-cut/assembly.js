import {skirt,radius,settings,warpTexture} from "../../library/ua-dress.js";
import {skirtMarks,stripeWidth,repeats,uaPreset,cutParams,tuckPlan,uaTuckedSkirtRecipe} from './ua-cut.js';
import {cutPatch} from './chapan-cloth.js';
import {assembleToga} from './toga.js';
import {plateMaterial} from '../../library/nmp-cut.js';
import * as T from '../../vendor/three/build/three.module.js';
import {bounds,clothRigidity,frontSlit,wearDefaults} from './graph.js';

// Keep the lining and cloth contact surface concentric around the doll's
// two thighs. The depth centre moves forward as the hip rounds out.
export const hipBlend=y=>1-T.MathUtils.smoothstep(y,1.10,1.48);
export const hipPower=hip=>2+1.25*hip;
export const hipCentre=hip=>.026*hip;

// Subdivide every boundary at the same fractions, regardless of edge length.
// Adjacent triangles share samples, paired edges are welded before relaxation.
export function tessellate(points,n,sub=1){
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
      const courses=[row];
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
        courses.push(next);
        row=next;
      }
      return {samples,edges,tri,body:true,courses};
    }
  }
  // A rectangular sleeve has two edges at the gathered head, one at
  // the cuff and a notch on each side for the gusset. Follow the warp
  // down the sleeve, merging pairs of columns only at the wrist.
  if(points.length===7){
    const [[x,y],[m,my],[r,ry],[a,t],[b,h],[c,d],[e,f]]=points;
    if(y===my&&y===ry&&x<m&&m<r&&Math.abs(2*m-x-r)<1e-6&&a===r&&b===r&&c===x&&e===x&&t===f&&d===h&&t>y&&h>t){
      let prev=[...edges[0].slice(0,-1),...edges[1]];
      const rows=n*sub;
      if(sub>1){
        edges[3]=Array.from({length:rows+1},(_,i)=>id(r,t+(h-t)*i/rows));
        edges[5]=Array.from({length:rows+1},(_,i)=>id(x,h-(h-t)*i/rows));
      }
      for(let j=1;j<n+rows;j++){
        const v=j<=n?y+(t-y)*j/n:t+(h-t)*(j-n)/rows;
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
  // A raised wrist can project onto the neck. Keep the shoulder cap, but
  // leave distal arm vertices to the two articulated sleeve colliders.
  const distal=skin.skeleton?.bones.map(b=>/^(Forearm|Hand|LeftHand|RightHand)/.test(b.name));
  const skip=new Uint8Array(position.count);
  const {skinIndex,skinWeight}=skin.geometry.attributes;
  const sample=new T.Vector3(),points=new Float32Array(position.count*3);
  skin.updateWorldMatrix(true,false);
  for(let i=0;i<position.count;i++){
    if(distal&&skinIndex){
      let w=0;
      for(let k=0;k<4;k++)if(distal[skinIndex.getComponent(i,k)])w+=skinWeight.getComponent(i,k);
      if(w>.18){skip[i]=1;continue}
    }
    skin.getVertexPosition(i,sample);
    sample.applyMatrix4(skin.matrixWorld);
    points[i*3]=sample.x/step+size/2;
    points[i*3+1]=(sample.y-low)/step;
    points[i*3+2]=sample.z;
  }
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i)*3,b=index.getX(i+1)*3,c=index.getX(i+2)*3;
    if(skip[a/3]||skip[b/3]||skip[c/3])continue;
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
  return (q,face,nape)=>{
    const x=Math.round(q.x/step)+size/2,y=Math.round((q.y-low)/step);
    if(x<1||x>=size-1||y<1||y>=rows)return;
    const id=y*size+x;
    const pad=.006+.008*T.MathUtils.smoothstep(base-q.y,.024,.14);
    // At the nape the cloth stays on the back of the neck. Looking for
    // a shorter escape over the skull here makes the rim hop between cells.
    if(nape&&face<0){
      const u=q.x/step+size/2,v=(q.y-low)/step;
      const i=Math.max(1,Math.floor(u)),j=Math.min(rows-2,Math.floor(v));
      const sample=k=>T.MathUtils.lerp(Math.min(back[k-1],back[k]),Math.min(back[k],back[k+1]),u-i);
      const a=sample(j*size+i),b=sample((j+1)*size+i);
      const floor=T.MathUtils.lerp(a,b,Math.min(1,v-j));
      if(floor<1)q.z=Math.min(q.z,floor-pad);
      return;
    }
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
        q.y=low+j*step+.001;return;
      }
    }
    q.z+=depth;
  };
}

// Measure the posed mesh in the bone frame, including the offset between
// the wrist joint and the visible forearm. Seed small gaps between sections
// by interpolation; the skeleton alone is only a fallback for bare rigs.
function armContact(avatar,form,side,joints){
  const skin=avatar?.getObjectByName(form?'DressForm':'PreviewArm'+side);
  const sign=side==='L'?-1:1;
  const segments=joints.slice(0,2).map((start,i)=>{
    const axis=joints[i+1].clone().sub(start),length2=axis.lengthSq();
    const up=new T.Vector3(-axis.y*sign,axis.x*sign,0);
    if(up.lengthSq()<1e-10)up.set(0,1,0);
    up.normalize();
    const across=new T.Vector3().crossVectors(axis,up).normalize();
    const sections=Array.from({length:12},()=>({min:1,max:-1,back:1,front:-1}));
    return {start,sign,axis,length2,up,across,sections};
  });
  // Parallel transport keeps each meridian continuous even when the
  // forearm points straight at the camera or folds back across the body.
  const [upper,lower]=segments;
  const bend=new T.Quaternion().setFromUnitVectors(upper.axis.clone().normalize(),lower.axis.clone().normalize());
  lower.up.copy(upper.up).applyQuaternion(bend);
  lower.across.copy(upper.across).applyQuaternion(bend);
  if(skin?.geometry?.index){
    skin.updateWorldMatrix(true,false);
    const d=new T.Vector3();
    const ids=skin.geometry.attributes.skinIndex,weights=skin.geometry.attributes.skinWeight;
    const limb=skin.skeleton?.bones.map(b=>b.name==='UpperArm'+side?1:b.name==='Forearm'+side?2:0);
    const segmented=ids&&limb?.includes(2);
    const vertices=[],part=[];
    for(let i=0;i<skin.geometry.attributes.position.count;i++){
      if(segmented){
        let u=0,v=0;
        for(let k=0;k<4;k++){
          const group=limb[ids.getComponent(i,k)],w=weights.getComponent(i,k);
          if(group===1)u+=w;
          if(group===2)v+=w;
        }
        if(u+v<.32)continue;
        part[i]=(u>.12?1:0)|(v>.12?2:0);
      }
      vertices[i]=skin.getVertexPosition(i,new T.Vector3()).applyMatrix4(skin.matrixWorld);
    }
    const index=skin.geometry.index;
    for(const [segment,{start,axis,length2,up,across,sections}] of segments.entries()){
      const local=vertices.map((p,i)=>{
        if(part[i]&&!(part[i]&(segment+1)))return;
        d.subVectors(p,start);
        return {t:d.dot(axis)/length2*11,h:d.dot(up),z:d.dot(across)};
      });
      for(let i=0;i<index.count;i+=3)for(let j=0;j<3;j++){
        const a=local[index.getX(i+j)],b=local[index.getX(i+(j+1)%3)];
        if(!a||!b||a.t===b.t)continue;
        const end=Math.min(11,Math.max(a.t,b.t));
        for(let k=Math.max(0,Math.ceil(Math.min(a.t,b.t)));k<=end;k++){
          const u=(k-a.t)/(b.t-a.t),row=sections[k];
          const h=a.h+(b.h-a.h)*u,z=a.z+(b.z-a.z)*u;
          row.min=Math.min(row.min,h);row.max=Math.max(row.max,h);
          row.back=Math.min(row.back,z);row.front=Math.max(row.front,z);
        }
      }
    }
  }
  for(const [i,seg] of segments.entries()){
    const {sections}=seg;
    seg.lower=!!i;
    const valid=sections.map((r,j)=>({...r,j})).filter(r=>r.max-r.min>.025&&r.front-r.back>.025);
    const fallback=form?form.armRadius*(i?.65:1):.069;
    seg.profile=sections.map((_,j)=>{
      const a=valid.filter(r=>r.j<=j).at(-1)??valid[0],b=valid.find(r=>r.j>=j)??a;
      if(!a)return {h:0,z:0,r:fallback+.005,w:fallback+.005};
      const get=k=>T.MathUtils.lerp(a[k],b[k],(j-a.j)/(b.j-a.j||1));
      const low=get('min'),high=get('max'),front=get('front'),back=get('back');
      return {h:(low+high)*.5,z:(front+back)*.5,r:(high-low)*.5+.009,w:(front-back)*.5+.009};
    });
  }
  return segments;
}

// Gather the two top edges onto the waist facings before draping. Only
// use the closed-ring solver while the original seams still exist.
// Measured waist coordinates are in model space. The tape need not be
// centred on the model origin, particularly on the adult female form.
function adultSkirtFit(form,ratio,length){
 const tape=form.tape.waist;
 const extent=k=>{
  const coords=tape.map(p=>p[k]);
  return [Math.min(...coords),Math.max(...coords)];
 };
 const [back,front]=extent('z'),[left,right]=extent('x');
 const z=(front+back)/2,scale=.01*form.H/1.65;
 const rx=(right-left)/2,rz=(front-back)/2;
 function contour(a,tape){
  const x=rx*Math.sin(a),d=rz*Math.cos(a);
  // Intersect the direction with the measured convex waist, allowing
  // 4 mm of ease rather than enlarging the complete skirt uniformly.
  let r=Infinity;
  for(let i=0;i<tape.length;i++){
   const p=tape[i],q=tape[(i+1)%tape.length],dx=q.x-p.x,dz=q.z-p.z;
   const t=(p.x*dz-(p.z-z)*dx)/(x*dz-d*dx);
   if(t>0)r=Math.min(r,t);
  }
  const factor=(Number.isFinite(r)?r:1)*ratio+.004/Math.hypot(x,d);
  return [x*factor,d*factor];
 }
 function edge(a,h=0){
  const rings=form.waistRings;
  if(!rings||h<=0)return contour(a,tape);
  const v=Math.min(rings.length-1,h*100),i=Math.floor(v);
  const lower=contour(a,rings[i]),upper=contour(a,rings[Math.ceil(v)]);
  return lower.map((p,j)=>p+(upper[j]-p)*(v-i));
 }
 const sections=Array.from({length:33},(_,i)=>{
  const j=Math.max(0,Math.round(61.1-100*length*i/(32*form.H)));
  const p=form.profile[j];
  return {rx:p.rx,rz:p.rz,z:p.z-z};
 });
 return {rx:rx*ratio+.004,rz:rz*ratio+.004,z,sections,edge,scale};
}
function gathered(g,avatar){
 const key=g.source.variant;
 if(!['green','black','stripe'].includes(key)||g.pieces.length!==(key==="stripe"?6:4))return;
 const recipe=uaTuckedSkirtRecipe(key);
 if(recipe.seams.length!==g.seams.length||!recipe.seams.every(s=>g.seams.some(t=>s.flip===t.flip&&String(s.a)===String(t.a)&&String(s.b)===String(t.b))))return;
 const [sx,sy]=g.cutScale||[1,1];
 const dims=[];
 for(const [i,p] of g.pieces.entries()){
  const b=bounds(p.points);
  if(key==='stripe'){
   const ref=recipe.pieces[i],box=bounds(ref.points);
   if(p.place!==ref.place||p.points.length!==ref.points.length||p.points.some(([x,y],j)=>
    Math.abs((x-b.x)/b.w-(ref.points[j][0]-box.x)/box.w)>.0001||
    Math.abs((y-b.y)/b.h-(ref.points[j][1]-box.y)/box.h)>.0001))return;
   dims.push([b.w/sx-2,b.h/sy-2]);
   continue;
  }
  if(p.place!==recipe.pieces[i].place||p.points.length!==4||p.points.some(([x,y],j)=>
   Math.abs(x-b.x-(j===1||j===2?b.w:0))>.001||Math.abs(y-b.y-(j>=2?b.h:0))>.001))return;
  dims.push([b.w/sx-2,b.h/sy-2]);
 }
 const p=settings({...cutParams(g.source),uaBlack:key});
 if(!g.source.cut)p.uaDepth=1.09/76;
 const plan=tuckPlan(key,p);
 const count=dims.length-2;
 const widths=dims.slice(0,count).map(d=>d[0]);
 const length=(dims.slice(0,count).reduce((sum,d)=>sum+d[1],0)/count-(plan.height-plan.length-2))*1.09/76;
 if(length<.2||dims.some(([w,h])=>w<=0||h<=0))return;
 const root=new T.Group();
 const waist=.2*(dims[count][0]+dims[count+1][0])/68;
 const height=.078*(dims[count][1]+dims[count+1][1])/12;
 const mean=widths.reduce((a,b)=>a+b)/(count===4?4*stripeWidth:164);
 p.uaFull=mean;
 const adult=avatar?.userData.form;
 const fit=adult&&key==='stripe'?adultSkirtFit(adult,waist/.2,length/1.09*.76*adult.H/1.65):null;
 skirt(root,p,{variant:key,widths,length,waist,height,fit,colors:g.pieces.map(o=>o.color),radius:(a,t)=>{
  const diff=(dims[0][0]-dims[1][0])/164*Math.cos(a);
  const blend=1-Math.exp(-7*t);
  return (waist-.004)*(1-blend)+(radius(p,a,t)+diff*t*.3)*blend;
 }});
 root.userData.bindCloth=(body,reset)=>{
  const form=body?.userData.form;
  if(form){
   const sizing=fit??adultSkirtFit(form,waist/.2,length*form.H/2.45);
   if(fit)root.scale.setScalar(1);
   else root.scale.set(sizing.rx/waist,form.H/2.45,sizing.rz/(.83*waist));
   root.position.set(0,(form.waistY??form.H*.611)-1.52*root.scale.y,sizing.z);
  }else{root.scale.setScalar(1);root.position.setScalar(0)}
  if(reset)root.userData.reset();
 };
 root.userData.bindCloth(avatar,true);
 root.userData.stiffness(g.rigidity??.45);
 root.userData.gathered=true;
 return root;
}
export function assemble(g,initialAvatar,prints){
 if(g.source?.preset===uaPreset){
  const fitted=gathered(g,initialAvatar);
  if(fitted)return fitted;
 }
  if(g.toga)return assembleToga(g.toga,initialAvatar);
  const root=new T.Group(),nodes=[],links=[],panels=[],N=g.pieces.reduce((s,p)=>s+p.points.length,0)>220?4:9;
  const grain=[],fill=[],neckTape=[];
  const diagonals=new Map(),bodyWarp=[],warp=[],weft=[],circuits=[];
  for(const [i,p] of g.pieces.entries()){
    const selfSeam=g.seams.some(({a,b})=>a[0]===i&&b[0]===i&&Math.min(a[1],b[1])===3&&Math.max(a[1],b[1])===5);
    const box=bounds(p.points),data=tessellate(p.points,N,selfSeam?3:1);
    const sleeve=['L','R'].includes(p.place)&&(data.straightSleeve||!!g.atles||['20051700036','20060300008'].includes(g.source?.collection));
    const ids=data.samples.map(([x,y])=>{
      const q={pos:new T.Vector3(),id:nodes.length,body:data.body,u:x-box.x-box.w/2,v:y-box.y};
      nodes.push(q);return q;
    });
    if(sleeve){
      const rows=new Map();
      for(const q of ids){
        const k=Math.round(q.v*1e4);
        if(!rows.has(k))rows.set(k,[]);
        rows.get(k).push(q);
      }
      for(const row of rows.values()){
        row.sort((a,b)=>a.u-b.u);
        if(row[0].v>box.h*.4&&row[0].v<box.h-1e-6)circuits.push({row,width:box.w/100});
        for(let i=1;i<row.length-1;i++)weft.push([row[i-1],row[i],row[i+1]]);
      }
    }
    if(data.body){
      // Work in the grain of each cut piece. The hem has half the column
      // count, and the side notches have irregular spacing along the warp.
      const rows=data.courses.map(row=>row.map(i=>ids[i]));
      const bend=(a,b,c,t)=>grain.push([a,b,c,t]);
      for(let j=1;j<rows.length;j++){
        const row=rows[j],last=j===rows.length-1;
        for(let k=last?0:1;k<row.length-1;k++){
          const a=row[k],b=row[k+1];
          if(a.v>box.h*.14)fill.push([a,b,Math.abs(a.u-b.u)/100]);
          if(k>1||last&&k)bend(row[k-1],a,b,(a.u-row[k-1].u)/(b.u-row[k-1].u));
        }
        if(j<2)continue;
        for(let k=1;k<row.length;k++){
          const l=last?2*k:k;
          const a=rows[j-2][l],b=rows[j-1][l],c=row[k];
          bend(a,b,c,(b.v-a.v)/(c.v-a.v));
        }
      }
      for(const e of [data.edges.at(-2),data.edges.at(-3)])
        for(let j=1;j<e.length-1;j++)bend(ids[e[j-1]],ids[e[j]],ids[e[j+1]],.5);
    }
    const geometry=new T.BufferGeometry();
    geometry.setIndex(data.tri);
    geometry.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(ids.length*3),3));
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color:p.color,side:T.DoubleSide,roughness:.95}));
    if(g.source?.preset===uaPreset&&p.name.endsWith('裙片')){
      if(g.source.variant==='stripe'){
       mesh.material.color.set(0xffffff);
       mesh.material.map=warpTexture(p.color);
       mesh.material.map.repeat.x=(p.place==='back'?-1:1)*repeats/(g.pieces.filter(o=>o.name.endsWith('裙片')).length===4?4:2);
       geometry.setAttribute('uv',new T.Float32BufferAttribute(ids.flatMap(q=>[q.u/box.w+.5,q.v/box.h]),2));
      }else{
        const marks=skirtMarks(g.source.variant,box.h,cutParams(g.source)),pixels=new Uint8Array(512*4);
        for(let i=0;i<512;i++){
          const y=i*box.h/512,mark=marks.find(m=>y>=m.y&&y<m.y+m.h);
          const col=new T.Color(mark?.color||p.color);
          if(mark&&!mark.color)col.multiplyScalar(.85+.28*Math.sin(6.28*(y-mark.y)/mark.h));
          pixels.set([...col.toArray().map(v=>Math.min(255,v*255)),255],4*i);
        }
        const map=new T.DataTexture(pixels,1,512);
        map.magFilter=T.LinearFilter;map.needsUpdate=true;mesh.material.color.set(0xffffff);mesh.material.map=map;
        geometry.setAttribute('uv',new T.Float32BufferAttribute(ids.flatMap(q=>[.5,q.v/box.h]),2));
      }
    }
    const patch=prints?.[i]??cutPatch(g,p.name);
    if(patch){
      const map=new T.CanvasTexture(patch);map.colorSpace=T.SRGBColorSpace;
      mesh.material.color.set(0xffffff);mesh.material.map=map;
      // Front patch includes the opening, which has already been cut away.
      // Offset its origin instead of displaying the lining twice.
      const front=!prints&&p.name.endsWith('前身'),width=front?32:box.w;
      const shift=front&&p.x>0?width-box.w:0;
      const uv=ids.flatMap(q=>[T.MathUtils.clamp((q.u+box.w/2+shift)/width,0,1),T.MathUtils.clamp(1-q.v/box.h,0,1)]);
      geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    }
    const short=g.source?.collection==='20060300008';
    if(!prints&&(short||g.source?.collection==='20051700036')&&!p.name.includes('包边')){
      const part=p.name.endsWith('里布')?'lining':p.name.includes('袖')?'sleeve':short&&p.name.endsWith('通幅')?'fold':'body';
      mesh.material.dispose();
      mesh.material=plateMaterial(short,part,p.place==='back');
      geometry.setAttribute('uv',new T.Float32BufferAttribute(ids.flatMap(q=>{
        const v=q.v/box.h;
        return [q.u/box.w+.5,1-(p.name.includes('挑花带')?.76+.24*v:part==='sleeve'&&!short?.76*v:v)];
      }),2));
    }

    mesh.name=p.name;
    if(g.atles&&!geometry.attributes.uv)geometry.setAttribute('uv',new T.Float32BufferAttribute(ids.flatMap(q=>[T.MathUtils.clamp(q.u/box.w+.5,0,1),T.MathUtils.clamp(1-q.v/box.h,0,1)]),2));
    mesh.userData.index=i;
    if(sleeve)mesh.userData.warpDivisions=selfSeam?3:1;
    mesh.frustumCulled=false;root.add(mesh);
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
  warp.sort((a,b)=>b[1].v-a[1].v);
  const runs=[],previous=new Map(warp.map(([a,b])=>[b,a]));
  for(const [b,c] of warp)if(previous.has(b)){
    const a=previous.get(b);
    runs.push([a,b,c,(b.v-a.v)/(c.v-a.v)]);
  }
  function first(q){return q.parent?q.parent=first(q.parent):q}
  const edge=([i,k])=>panels[i].edges[k];
  for(const {a,b,flip} of g.seams)edge(a).forEach((q,i)=>{
    const x=first(q),y=first(edge(b)[flip?edge(b).length-1-i:i]);
    if(x!==y)y.parent=x;
  });
  const particles=nodes.filter(q=>first(q)===q);
  for(const q of particles){
    q.goal=new T.Vector3();q.prev=new T.Vector3();q.target=new T.Vector3();
    q.normal=new T.Vector3();q.count=0;
  }
  for(const q of nodes){q.point=first(q);q.point.count++}
  // A sewn armhole shares simulation points across distinct draw meshes.
  // Keep the same boundary fixed when the torso is tucked into a skirt.
  const armhole=new Set();
  for(const panel of panels)if(panel.sleeve)
    for(const {point} of panel.ids)if(point.count>1)armhole.add(point);
  for(const {ids,geometry,sleeve} of panels)if(!sleeve)
    geometry.userData.armhole=Uint8Array.from(ids,node=>Number(armhole.has(node.point)));

  // Local self-contact along the grain. The cuff can double the fabric
  // back on itself. Exclude welded points and immediate mesh neighbours.
  const contacts=[];
  for(const [b,c] of warp){
    let u=previous.get(b);
    for(let i=0;u&&i<7;i++,u=previous.get(u)){
      if(c.point===u.point)continue;
      const gap=Math.min(.016,(c.v-u.v)*.006);
      contacts.push([u.point,c.point,gap]);
    }
  }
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
  // Paired cut pieces share the same material coordinates. Couple corresponding
  // vertices gently while leaving the hem and opening welds untouched.
  const pairs=[];
  if(g.atles||g.source?.collection==='20051700036')for(const inner of panels.filter(p=>p.p.name.endsWith('里布'))){
    const outer=panels.find(p=>p.p.name+'里布'===inner.p.name);
    if(!outer||outer.ids.length!==inner.ids.length)continue;
    if(outer.ids.every((v,i)=>Math.hypot(v.u-inner.ids[i].u,v.v-inner.ids[i].v)<1e-5))inner.shell=outer;
    inner.ids.forEach((v,i)=>{
      const a=outer.ids[i];
      if(a.point!==v.point&&Math.hypot(a.u-v.u,a.v-v.v)<1e-5)pairs.push([a.point,v.point,inner.p.place==='back'?-1:1]);
    });
  }
  const rims=[],slits=panels.filter(p=>p.body&&p.p.place==='front').map(p=>p.edges.at(-1).map(q=>q.point));
  const opening=frontSlit(g)&&slits.length===2&&slits[0][0]===slits[1][0]&&slits[0][N]!==slits[1][N];
  const wear={...wearDefaults,...g.wear},push={L:0,R:0};
  const fronts=panels.filter(p=>p.body&&p.p.place==='front');
  const throat=fronts.length===2?fronts.map(p=>p.edges[0].map(q=>q.point)):[];
  const splitFront=throat.length&&throat[0][0]!==throat[1][0];
  const laps=opening?slits[0].map((q,i)=>[q,slits[1][i]]):[];
  // A button joins just the two free end points of a front slit.
  // Keep it outside the panel array so selection and paper IDs stay stable.
  const button=opening?new T.Mesh(new T.SphereGeometry(.006,14,10),
    new T.MeshStandardMaterial({color:'#c8b696',roughness:.78})):null;
  if(button){
    button.name='CollarButton';
    button.visible=!!g.fastened;
    button.userData.index=panels.findIndex(p=>p.body&&p.p.place==='front');
    root.children[button.userData.index].add(button);
  }
  // Draw in the binding along the neck edge, leaving both slit edges
  // independent. The gathered edge limits arc length, never world height.
  if(opening)for(const panel of panels.filter(p=>p.body)){
    const edge=panel.edges[0];
    for(let i=1;i<edge.length;i++){
      const a=edge[i-1],b=edge[i];
      neckTape.push([a.point,b.point,Math.abs(a.u-b.u)*.01]);
    }
  }
  const order=panels.find(p=>p.body&&p.p.place==='front')?.p.x<0?1:-1;
  for(const {body,edges,p} of panels)if(body){
    if(p.place==='back'&&p.y===0)for(const v of edges[0])v.point.nape=true;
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
    for(let j=0;j<x.length;j++){
      if(x[j]&&y[j])hinges.push([seam[j].point,seam[j+1].point,x[j],y[j]]);
    }
  }
  const d=new T.Vector3(),delta=new T.Vector3();
  const arms=[],rotation=new T.Quaternion(),motion=new T.Vector3();
  let elapsed=0,pendingTurn=0,idle=0,lastAvatar,initialized=false,rigidity=clothRigidity(g);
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
  const studyCut=!!g.atles||['20060300008','20051700036'].includes(g.source?.collection);
  const bindings=[],hemEdges=[];
  if(studyCut)for(const {edges,p} of panels){
    const hem=p.name.endsWith('身')?[p.place==='front'?3:4]:p.name.endsWith('襟缘')?[1,3]:p.name.endsWith('侧摆')?[1]:p.name.endsWith('幅')?[p.name.endsWith('通幅')?4:5]:[];
    for(const k of hem){
      const row=edges[k];
      if(row&&g.atles&&!p.name.endsWith('襟缘')){
        // Resist shearing at the hem. The constraint depends only on
        // distances in the cut piece, independently of world orientation.
        for(let j=0;j<row.length-2;j++){
          const a=row[j],b=row[j+2];
          hemEdges.push([a.point,b.point,Math.hypot(a.u-b.u,a.v-b.v)/100]);
        }
      }
      if(row)for(let i=1;i<row.length-1;i++)bindings.push([row[i-1].point,row[i].point,row[i+1].point]);
    }
  }
  function fit(avatar,reset=false){
    form=avatar?.userData?.form;
    if(form&&avatar!==lastAvatar)fall=hangingProfile(form.profile);
    contact=shoulderContact(avatar,form);
    arms.length=0;
    for(const side of ['L','R']){
      const joints=['UpperArm','Forearm','Hand'].map(name=>avatar?.getObjectByName(name+side)?.getWorldPosition(new T.Vector3()));
      if(joints.some(j=>!j)){
        if(!studyCut)continue;
        // The unmounted node still needs a collision volume in each sleeve.
        const s=side==='L'?-1:1;
        joints.splice(0,3,new T.Vector3(s*.155,1.79,0),new T.Vector3(s*.2275,1.48,.0125),new T.Vector3(s*.3,1.17,.025));
      }
      arms.push(...armContact(avatar,form,side,joints));
    }
    const cuffEnds={};
    for(const {p,box} of panels)if(box.h<=9&&p.y>0&&['L','R'].includes(p.place)){
      cuffEnds[p.place]=(p.y+box.h)/100;
    }
    for(const q of particles){
      if(q.guided)(q.lastAxis??=new T.Vector3()).copy(q.axis);
      q.target.set(0,0,0);q.sleeve=false;q.face=0;q.cuff=false;q.guided=false;}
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
      const frame=arm&&arms.find(f=>f.sign===sign);
      const cuff=arm&&box.h<=9&&p.y>0;
      const tangent=new T.Vector3(),normal=new T.Vector3(),across=new T.Vector3();
      upper.normalize();
      // The width beyond the pivot is part of the flat shoulder seam.
      const front=arm&&panels.find(r=>r.body&&r.p.place==='front'&&r.p.x*sign>0);
      const seam=front?Math.abs(front.p.points[2][0]-front.p.points[1][0])*.01:0;
      const drop=Math.min(length*.29,Math.max(.028,seam+(form?.061:.12)-Math.abs(shoulder.x)));
      for(const {u,v,point} of ids){
        const y=(form?.shoulderY??1.955)-(v+p.y)/100,x=(u+p.x)/100;
        if(arm){
          const a=x/box.w*100*Math.PI*2;
          const run=(v+p.y)/100;
          const skin=form?form.armRadius:.07;
          const end=cuffEnds[p.place];
          const reach=end&&end>length*.74?Math.min(end+.12,length-(form?.012:.036))/end:1;
          const start=Math.max(drop,.028+Math.max(0,-upper.y)*skin);
          const along=run*reach+start*(1-T.MathUtils.smoothstep(run,0,length));
          tangent.copy(upper).lerp(lower,T.MathUtils.smoothstep(along,joint-.075,joint+.075)).normalize();
          if(frame)normal.copy(frame.up).applyQuaternion(rotation.setFromUnitVectors(upper,tangent));
          else normal.set(-tangent.y*sign,tangent.x*sign,0).normalize();
          across.crossVectors(tangent,normal).multiplyScalar(sign);
          d.copy(shoulder).addScaledVector(upper,Math.min(joint,along)).addScaledVector(lower,Math.max(0,along-joint));
          // Circular placement is only the initial threading of the sleeve.
          // Retain the arm frame for transport, not a radial shape target.
          const radius=Math.max(skin+.005,box.w/(200*Math.PI));
          d.addScaledVector(normal,radius*Math.cos(a)).addScaledVector(across,-radius*Math.sin(a));
          point.sleeve=true;
          if(!cuff||!point.guided){
            point.guided=true;
            point.lower=along>=joint;
            point.nx=Math.cos(a);
            point.nz=-sign*Math.sin(a);
            point.side=sign;
            (point.guide??=new T.Vector3()).copy(d);
            (point.axis??=new T.Vector3()).copy(tangent);
          }
          const full=Math.max(.001,end??(p.y+box.h)/100);
          point.run=run/full;
          if(cuff||(!end&&run>=full-1e-6)){
            point.cuff=true;
            point.travel=Math.min(full*.34,length*.36);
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
          const folded=g.source?.collection==='20060300008'&&p.name.endsWith('通幅');
          const face=folded?(v<box.h/2?-1:1):p.place==='back'?-1:1;
          if(folded){
            const reach=Math.abs(v-box.h/2)/100;
            const angle=Math.min(1,Math.abs(x)/.35)*Math.PI/2;
            d.set(Math.sign(x)*(.215+.035*reach)*Math.sin(angle),(form?.shoulderY??1.95)-reach-.04*Math.abs(x),
              face*.174*Math.cos(angle)*T.MathUtils.smoothstep(reach,0,.14));
          }
          if(studyCut&&!folded&&face>0&&Math.abs(x)<.01){
            point.frontTie=true;
            if(g.spread)d.x+=Math.sign(p.x)*.12*T.MathUtils.smoothstep(v,0,52);
          }
          if(folded&&face>0&&g.spread)d.x+=Math.sign(p.x)*.13*T.MathUtils.smoothstep(v/box.h,.6,1);
          point.face+=face;
          if(!folded&&body&&p.y===0){
            const scale=form?.S??.19;
            const shoulder=1-T.MathUtils.smoothstep(v/100,0,scale*.9);
            const neck=1-T.MathUtils.smoothstep(Math.abs(x),0,scale);
            const side=Math.sign(x);
            const opening=Math.abs(p.points[1][0]-p.points[0][0])/100;
            const phi=Math.min(1,Math.abs(x)/opening)*Math.PI/2;
            const depth=form?(face>0?.087:.044):.107;
            d.z=T.MathUtils.lerp(d.z,face*depth*Math.cos(phi),shoulder);
            d.x=T.MathUtils.lerp(d.x,side*(scale*.58*Math.sin(phi)+Math.max(0,Math.abs(x)-opening)*.8),shoulder);
            d.y=T.MathUtils.lerp(d.y,y+(form?.027:-.02)-.038*neck*(face>0?(opening?.39:1):.18)-.07*Math.max(0,Math.abs(x)/scale-.65),shoulder);
          }
        }
        point.target.add(d);
      }
    }
    if(studyCut)for(const {p,edges} of panels){
      // The finished edges retain some stiffness, but remain free to swing.
      if(p.name.endsWith('襟缘'))for(const e of [1,3])for(const {point} of edges[e])point.placket=true;
      if(p.name.endsWith('通幅'))for(const {point} of edges[5])point.frontTie=true;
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
        if(q.guided&&q.lastAxis){
          rotation.setFromUnitVectors(q.lastAxis,q.axis);
          for(const p of [q.pos,q.prev])p.sub(q.goal).applyQuaternion(rotation).add(q.target);
        }else{
          motion.subVectors(q.target,q.goal);
          q.pos.add(motion);q.prev.add(motion);
        }
        q.goal.copy(q.target);
      }
      if(restart){
        q.goal.copy(q.target);q.pos.copy(q.goal);q.prev.copy(q.goal);
      }
    }
    if(restart){
      pendingTurn=elapsed=0;
      push.L=push.R=0;
      // Establish a free rest height first, even when loading a saved pull.
      const drop=wear.drop;
      wear.drop=0;
      for(let i=0;i<(studyCut?8:18);i++)step(0);
      for(const row of throat)for(const q of row)q.relaxedY=q.pos.y;
      wear.drop=drop;
      for(const q of particles)q.prev.copy(q.pos);
      paint();
    }
  }
  // Fixed-step damped Verlet. Pose changes move the supports without erasing velocity.
  function step(turn){
    integrate(turn*.5);
    return integrate(turn*.5);
  }
  function integrate(turn){
    let speed=0;
    for(const side of ['L','R']){
      const move=T.MathUtils.clamp(wear[side]-push[side],-3,3);
      push[side]+=move;
      if(move)speed=1;
    }
    for(const q of particles){
      const p=q.pos;
      motion.subVectors(q.target,q.goal).clampLength(0,.055);
      q.goal.add(motion);
      delta.subVectors(p,q.prev).multiplyScalar(q.nape?.45:.87).clampLength(0,.036);
      q.prev.copy(p);
      p.add(delta).addScaledVector(motion,.76);
      // Transport the Verlet history with the turning frame. Applying the
      // yaw to just one sample injects the same impulse on every substep.
      if(turn){
        const drop=((form?.shoulderY??1.955)-p.y)/(form?.H??2.54);
        const lag=turn*(q.sleeve?.08:.052+.35*T.MathUtils.smoothstep(drop,.055,.62));
        const c=Math.cos(lag),s=Math.sin(lag);
        for(const v of [p,q.prev]){
          const x=v.x;
          v.x=x*c-v.z*s;v.z=v.z*c+x*s;
        }
      }
      p.y-=9.81/14400;
    }
    for(let pass=0;pass<3;pass++){
      for(const q of particles){
        if(q.guided){
          // Limit axial drift at the wrist seam. Its cross-section can slide
          // freely down onto the skin, including when the arm is horizontal.
          const roll=(q.side<0?push.L:push.R)/100;
          const slip=delta.subVectors(q.goal,q.pos).dot(q.axis);
          if(q.cuff){
            // Pull first on the outside of the cuff. Tension in the sewn band
            // carries the opposite side along, rather than moving a rigid ring.
            const grip=.66-roll*(.30-.26*q.nx);
            q.pos.addScaledVector(q.axis,(slip-q.travel*roll*(.90+.10*q.nz+.09*q.nx))*grip);
          }
          else if(Math.abs(slip)>.02){
            const friction=1-T.MathUtils.smoothstep(roll,0,.13)*T.MathUtils.smoothstep(q.run,0,.42);
            q.pos.addScaledVector(q.axis,(slip-Math.sign(slip)*.02)*.36*friction);
          }
        }else if(!q.sleeve){
          if(studyCut){
            // Suspend from the shoulder fold. Below it only the seams, contact
            // and inertia determine the shape of the cloth.
            const nearShoulder=q.goal.y>(form?.shoulderY??1.955)-.075;
            if(nearShoulder)q.pos.lerp(q.goal,.19);
            else if(q.frontTie)q.pos.x+=(q.goal.x-q.pos.x)*.12;
            else if(q.placket)q.pos.x+=(q.goal.x-q.pos.x)*.032;
          }else if(!q.body)q.pos.lerp(q.goal,.024);
          else{
            // The opening is free vertically. Retain the lateral registration
            // of the placket while allowing either lap to be pulled aside.
            const lip=1-T.MathUtils.smoothstep(q.v,0,12);
            q.pos.x+=(q.goal.x-q.pos.x)*(.003+.017*lip);
            q.pos.z+=(q.goal.z-q.pos.z)*(.003+.012*lip);
            q.pos.y+=(q.goal.y-q.pos.y)*(.003*(1-lip));
          }
        }
      }
      for(const {a,b,length,k,bend,sleeve} of links){
        const x=a.point.pos,y=b.point.pos;
        delta.subVectors(x,y);
        const dist=delta.length();
        if(dist<1e-7)continue;
        const strength=studyCut&&!bend&&dist<length ? (length<.045?.14:.025) : bend ? (sleeve?.001:.002)+.012*rigidity : dist>length ? k : sleeve?.002:.003;
        delta.multiplyScalar((1-length/dist)*strength);
        x.sub(delta);y.add(delta);
      }
      for(const [a,b,rest] of hemEdges){
        delta.subVectors(b.pos,a.pos);
        const length=delta.length();
        if(length<1e-6)continue;
        delta.multiplyScalar(.21*(1-rest/length));
        a.pos.add(delta);b.pos.sub(delta);
      }
      // A bound edge has a continuous reinforcing tape along its grain.
      for(const [a,b,c] of bindings){
        delta.copy(a.pos).lerp(c.pos,.5).sub(b.pos).multiplyScalar(.42);
        b.pos.add(delta);a.pos.addScaledVector(delta,-.5);c.pos.addScaledVector(delta,-.5);
      }
      for(const [outside,inside,side] of pairs){
        delta.subVectors(outside.pos,inside.pos);
        delta.z-=side*.003;
        delta.multiplyScalar(.38);outside.pos.sub(delta);inside.pos.add(delta);
      }
      for(const [a,q,b] of rims){
        delta.copy(a.pos).lerp(b.pos,.5);
        q.pos.lerp(delta,.4);
      }
      // Relax the dihedral across each stitched edge. Correct only
      // perpendicular to that edge, without sliding one panel past another.
      const bend=.052+.08*rigidity;
      for(const [a,b,c,e] of hinges){
        d.subVectors(a.pos,b.pos);
        delta.addVectors(c.pos,e.pos).sub(a.pos).sub(b.pos);
        delta.addScaledVector(d,-d.dot(delta)/(d.lengthSq()||1)).multiplyScalar(bend);
        delta.clampLength(0,.002);
        a.pos.add(delta);b.pos.add(delta);c.pos.sub(delta);e.pos.sub(delta);
      }
      // Keep the untucked sleeve threaded. Relax the longitudinal guide
      // under compression so that excess fabric can fold back.
      for(const [u,v] of warp){
        const a=u.point,b=v.point;
        if(!a.guided)continue;
        delta.subVectors(b.pos,a.pos);
        const span=(v.v-u.v)/100;
        const gap=delta.dot(a.axis);
        const compression=T.MathUtils.smoothstep(a.side<0?push.L:push.R,0,32);
        const minSpan=span*(.6-.78*compression);
        if(gap<minSpan){
          motion.copy(a.axis).multiplyScalar((minSpan-gap)*.47);
          a.pos.sub(motion);b.pos.add(motion);
        }
      }
      // Three-point bending along the grain. The interpolation weight is
      // measured on the paper, including the much shorter gusset intervals.
      for(const [u,v,w,f] of runs){
        const a=u.point.pos,b=v.point.pos,c=w.point.pos;
        delta.copy(a).lerp(c,f).sub(b).multiplyScalar((.26+.16*rigidity)*(1-.69*T.MathUtils.smoothstep(v.point.side<0?push.L:push.R,0,14)));
        b.add(delta);a.addScaledVector(delta,f-1);c.addScaledVector(delta,-f);
      }
      for(const [u,v,w] of weft){
        const a=u.point.pos,b=v.point.pos,c=w.point.pos;
        delta.copy(a).lerp(c,.5).sub(b).multiplyScalar(.032+.065*rigidity+.02*T.MathUtils.smoothstep(v.point.side<0?push.L:push.R,0,35));
        b.add(delta);a.addScaledVector(delta,-.5);c.addScaledVector(delta,-.5);
      }
      // Keep the actual cloth length around a cross-grain row; its projected
      // width can still collapse as freely as the folds allow.
      for(const {row,width} of circuits){
        let length=0;
        for(let i=1;i<row.length;i++)length+=row[i-1].point.pos.distanceTo(row[i].point.pos);
        if(length>=width)continue;
        const roll=row[0].point.side<0?push.L:push.R;
        const gain=.35/(1+.003*roll)*(width-length)/(row.length-1);
        for(let i=1;i<row.length;i++){
          const a=row[i-1].point.pos,b=row[i].point.pos;
          delta.subVectors(b,a).setLength(gain);
          a.sub(delta);b.add(delta);
        }
      }
      for(const [u,v] of warp){
        const a=u.point,b=v.point;
        const compression=T.MathUtils.smoothstep(a.side<0?push.L:push.R,0,14);
        if(!compression||a.run<.16)continue;
        delta.subVectors(b.pos,a.pos);
        const rest=(v.v-u.v)*.01,len=delta.length();
        if(len<1e-7)continue;
        delta.multiplyScalar((1-rest/len)*.48*compression);
        a.pos.add(delta);b.pos.sub(delta);
      }
      for(const [a,b,gap] of contacts){
        if(!(b.side<0?push.L:push.R))continue;
        delta.subVectors(b.pos,a.pos);
        const d2=delta.lengthSq();
        if(d2>=gap*gap||d2<1e-14)continue;
        const len=Math.sqrt(d2),depth=gap-len;
        delta.multiplyScalar(1/len);
        motion.subVectors(b.prev,a.prev);
        motion.addScaledVector(delta,-motion.dot(delta)).clampLength(0,.32*depth);
        delta.multiplyScalar(depth).add(motion).multiplyScalar(.45);
        a.pos.sub(delta);b.pos.add(delta);
      }
      // A sharp hairpin would collapse two edges into the same crease.
      // Limit local curvature using their chord in material coordinates.
      for(const [u,,w] of runs){
        const a=u.point,b=w.point;
        if(!b.guided||!(a.side<0?push.L:push.R))continue;
        delta.subVectors(b.pos,a.pos);
        const min=(w.v-u.v)*.007;
        const len=delta.length();
        if(len>=min||len<1e-7)continue;
        delta.multiplyScalar(.42*(min/len-1));
        a.pos.sub(delta);b.pos.add(delta);
      }
      // Keep the upper sleeve threaded over two edges. Close to the
      // gathered seam, allow the fabric to drape back over the cuff.
      for(const [u,,w] of runs){
        const a=u.point,b=w.point;
        if(!b.guided||!(a.side<0?push.L:push.R))continue;
        const gap=delta.subVectors(b.pos,a.pos).dot(b.axis);
        const min=(w.v-u.v)*.003*(1-1.18*T.MathUtils.smoothstep(b.run,.68,.96));
        if(gap<min)a.pos.addScaledVector(b.axis,gap-min);
      }
      // A woven panel can fold much more readily than it can lose width.
      // Resist compression along the weft without prescribing any creases.
      for(const [u,v,width] of fill){
        const a=u.point.pos,b=v.point.pos;
        delta.subVectors(b,a);
        const dist=delta.length();
        if(dist>=width||dist<1e-7)continue;
        delta.multiplyScalar(.095*(width/dist-1));
        a.sub(delta);b.add(delta);
      }
      for(const [u,v,w,t] of grain){
        const a=u.point.pos,b=v.point.pos,c=w.point.pos;
        delta.copy(a).lerp(c,t).sub(b).multiplyScalar((u.v===v.v?.065:.27)+.09*rigidity);
        b.add(delta);a.addScaledVector(delta,t-1);c.addScaledVector(delta,-t);
      }
      for(const [a,b,span] of neckTape){
        delta.subVectors(b.pos,a.pos);
        const len=delta.length();
        if(len>span*.86){
          delta.multiplyScalar(.36*(1-span*.86/len));
          a.pos.add(delta);b.pos.sub(delta);
        }
      }
      // Prevent narrow triangles near the centre opening from turning
      // inside out along a vertical fold when one row meets the hip.
      for(const [u,v] of bodyWarp){
        if(u.point.sleeve||v.point.sleeve)continue;
        const a=u.point.pos,b=v.point.pos;
        const w=T.MathUtils.smoothstep(u.v,32,52)*.31;
        const dx=(a.x-b.x)*w,dz=(a.z-b.z)*w;
        a.x-=dx;b.x+=dx;a.z-=dz;b.z+=dz;
      }
      // A doubled selvedge resists kinks. Only its sewn end and the optional
      // button transmit tension between the two edges.
      if(opening)for(const hem of slits){
        // The front edge has a narrow folded placket. Its longer-span
        // bending resistance acts on this side only.
        for(let i=1;i<N;i++){
          const along=i/N,p=hem[i].pos;
          delta.copy(hem[0].pos).lerp(hem[N].pos,along).sub(p);
          const dx=delta.x*.092;
          p.x+=dx;
          hem[0].pos.x-=dx*(1-along);
          hem[N].pos.x-=dx*along;
        }
        for(let i=1;i<N;i++){
          const a=hem[i-1].pos,b=hem[i].pos,c=hem[i+1].pos;
          delta.copy(a).lerp(c,.5).sub(b).multiplyScalar(.56);
          b.add(delta);a.addScaledVector(delta,-.25);c.addScaledVector(delta,-.25);
        }
      }
      if(splitFront&&(wear.spread||wear.drop)){
        // Pull at the two free lip corners. The sewn end stays shared,
        // and the neckline transmits the force to the front panels.
        const scale=form?.S??.19;
        for(const [i,row] of throat.entries()){
          const sign=(i?1:-1)*order;
          const slack=scale*.0052*wear.spread;
          for(let j=0;j<N;j++){
            const q=row[j],falloff=(1-j/N)**2;
            if(wear.spread&&!button?.visible){
              const pull=slack*(1-j/N)+Math.abs(q.goal.x)*.65-sign*q.pos.x;
              if(pull>0)q.pos.x+=sign*pull*.42;
            }
            if(wear.drop){
              // Apply the pull below the gravity-settled neckline.
              const below=q.relaxedY-scale*.005*wear.drop*falloff;
              q.pos.y-=Math.max(0,q.pos.y-below)*.35;
            }
          }
        }
      }
      if(button?.visible){
        const [a,b]=laps[N];
        delta.subVectors(b.pos,a.pos).multiplyScalar(.5);
        a.pos.add(delta);b.pos.sub(delta);
      }
      for(let i=0;i<laps.length;i++){
        const [left,right]=laps[i];
        // The doubled fabric at the slit resists being peeled apart.
        if(i&&!wear.spread){
          const gap=(right.pos.x-left.pos.x)*order;
          const slack=(button?.visible ? .001 : .005)*Math.min(1,i/2);
          const force=Math.max(0,gap-slack)*.48;
          left.pos.x+=order*force;right.pos.x-=order*force;
        }
        const gap=(right.pos.x-left.pos.x)*order;
        if(gap<0){
          left.pos.x+=order*gap*.5;right.pos.x-=order*gap*.5;
        }
      }
      for(const q of particles){
        collide(q.pos,q.goal,q.sleeve,Math.sign(q.face),q);
      }
    }
    for(const q of particles){
      speed=Math.max(speed,q.pos.distanceToSquared(q.prev),q.goal.distanceToSquared(q.target));
    }
    return speed;
  }
  function collide(q,goal,sleeve,face,particle){
    if(sleeve){
      // Where the armpit closes, separate sideways instead of splitting
      // successive rows onto opposite faces of the chest.
      const row=form?ringAt(q.y):null;
      const rx=row?.rx??.193,rz=row?.rz??.146;
      const side=particle.side||Math.sign(goal.x),dz=(q.z-(row?.z??0))/rz;
      if(Math.abs(dz)<1&&q.y<(form?.shoulderY??1.81)){
        const rim=rx*Math.sqrt(1-dz*dz);
        if(q.x*side<rim)q.x=side*rim;
      }
    }else if(contact&&q.y>(form?.shoulderY??1.955)-.217){
      contact(q,face,particle.nape);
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
      // A side seam may slide across the lateral meridian. A fixed
      // front/back sign here would flip an entire row through the torso.
      const depth=(rz+.012-.009*skirt)*(1-cap)+.064*cap;
      const ratio=Math.cbrt(Math.abs(q.x/width)**3+Math.abs((q.z-z)/depth)**3);
      if(ratio>.0001&&ratio<1){q.x/=ratio;q.z=z+(q.z-z)/ratio}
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
    for(const seg of arms){
      const {start,sign,axis,length2,up,across,profile}=seg;
      const own=particle.guided&&particle.side===sign;
      const other=own&&particle.lower!==seg.lower;
      delta.subVectors(q,start);
      const t=delta.dot(axis)/length2;
      if((!own||other)&&(t<-.095||t>1.12))continue;
      const u=T.MathUtils.clamp(t*11,0,11),j=Math.min(10,Math.floor(u));
      const a=profile[j],b=profile[j+1],f=u-j;
      const h=delta.dot(up)-T.MathUtils.lerp(a.h,b.h,f);
      const z=delta.dot(across)-T.MathUtils.lerp(a.z,b.z,f);
      // Cover the elbow between the two measured cross sections. A long
      // triangle spanning the hinge otherwise cuts the outer elbow on flexion.
      const pad=form&&own ? .006*(1-T.MathUtils.smoothstep(Math.abs(t-(seg.lower?0:1)),0,.28)):0;
      const r=T.MathUtils.lerp(a.r,b.r,f)+pad,w=T.MathUtils.lerp(a.w,b.w,f)+pad;
      if(own&&!other){
        const nx=particle.nx,nz=particle.nz;
        let gap=nx*h+nz*z-Math.hypot(r*nx,w*nz);
        if(gap<0&&(sign<0?push.L:push.R)&&nx*h+nz*z>0){
          const radial=1/Math.sqrt(h*h/(r*r)+z*z/(w*w));
          gap*=.20;
          if(radial>1)q.addScaledVector(up,h*(radial-1)*.80).addScaledVector(across,z*(radial-1)*.80);
        }
        if(gap<0){
          q.addScaledVector(up,-nx*gap).addScaledVector(across,-nz*gap);
          if(!particle.cuff&&(sign<0?push.L:push.R)){
            const slide=motion.subVectors(q,particle.prev).dot(particle.axis);
            q.addScaledVector(particle.axis,T.MathUtils.clamp(-slide,.35*gap,-.35*gap));
          }
        }
        continue;
      }
      if(other&&(!seg.lower?t>.80:t<.20))continue;
      const len=h*h/(r*r)+z*z/(w*w);
      if(len>=1||len<1e-10)continue;
      const correction=1/Math.sqrt(len)-1;
      q.addScaledVector(up,h*correction).addScaledVector(across,z*correction);
    }
    // Arm contact must not push the front or back through the ribcage.
    if(form&&!sleeve&&face&&q.y>form.H*.60&&q.y<form.shoulderY-(contact?.217:.04)){
      const {rx,rz,z}=ringAt(q.y),blend=T.MathUtils.smoothstep(q.y/form.H,.60,.68);
      const x=Math.abs(q.x)/(rx+.02*blend);
      if(x<1){
        const depth=(rz+.022*blend)*(1-x**(3+blend))**(1/(3+blend));
        if((q.z-z)*face<depth){
          if(x<.7)q.z=z+face*depth;
          else q.x=Math.sign(q.x)*Math.max(Math.abs(q.x),(rx+.02*blend)*
            Math.max(0,1-Math.abs((q.z-z)/(rz+.022*blend))**(3+blend))**(1/(3+blend)));
        }
      }
    }
  }
  const normal=new T.Vector3();
  // Filter only the rendered surface of the stacked cloth, preserving the
  // solver lengths and the welded cuff and armhole positions.
  for(const q of particles)q.surface=new T.Vector3();
  function paint(){
    if(button?.visible){
      button.position.copy(laps[N][0].pos).lerp(laps[N][1].pos,.5);
      button.position.z+=.004;
    }
    for(const q of particles)if(q.count>1)q.normal.set(0,0,0);
    for(const q of particles)q.surface.copy(q.pos);
    for(const [a,b,c,f] of runs){
      const amount=b.point.side<0?push.L:push.R;
      if(!amount||b.point.cuff||b.point.run<.22)continue;
      delta.copy(a.point.pos).lerp(c.point.pos,f);
      b.point.surface.lerp(delta,.24*T.MathUtils.smoothstep(amount,0,26));
    }
    for(const [a,b,c] of weft){
      const amount=b.point.side<0?push.L:push.R;
      if(!amount||b.point.cuff||b.point.run<.22)continue;
      delta.copy(a.point.pos).lerp(c.point.pos,.5).sub(b.point.pos);
      b.point.surface.addScaledVector(delta,.14*T.MathUtils.smoothstep(amount,0,26));
    }
    // Smoothing a bent cuff can move the interpolated cloth back inside the arm.
    if(form)for(const q of particles)collide(q.surface,q.goal,q.sleeve,Math.sign(q.face),q);
    for(const {geometry,ids,shell,p} of panels){
      const a=geometry.attributes.position;
      ids.forEach(({point:{surface:pos}},i)=>{
        if(!shell)return a.setXYZ(i,pos.x,pos.y,pos.z);
        // Keep matched lining under the outer panel even as folds smooth at seams.
        const outer=shell.ids[i].point.surface;
        const sleeve=p.place==='L'||p.place==='R';
        a.setXYZ(i,outer.x*(sleeve?1:.991),outer.y,outer.z*(sleeve?.966:.983));
      });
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
  root.userData.wear=values=>{
    Object.assign(wear,wearDefaults,values);
    idle=0;
  };
  root.userData.fasten=value=>{
    if(!button)return;
    button.visible=value;
    idle=0;
  };
  root.userData.stiffness=value=>{rigidity=T.MathUtils.clamp(value,0,1);idle=0};
  root.userData.advance=(dt=1/60,turn=0)=>{
    if(!particles.length)return false;
    if(Math.abs(turn)>.0001)idle=0;
    if(idle>=12)return false;
    pendingTurn+=turn;
    elapsed+=T.MathUtils.clamp(dt,0,.05);
    const count=Math.floor(elapsed*60);
    if(!count)return true;
    elapsed-=count/60;
    for(let i=0;i<count;i++){
      const speed=step(T.MathUtils.clamp(pendingTurn/count,-.16,.16));
      idle=speed<1e-9?idle+1:0;
    }
    pendingTurn=0;paint();return true;
  };

  if(studyCut){
    // Keep the grain coordinates and welded boundaries available to fittings.
    root.userData.paper=g;
    root.userData.edge=(i,k,u,out=new T.Vector3())=>{
      const row=panels[i].edges[k],x=T.MathUtils.clamp(u,0,1)*(row.length-1),j=Math.min(row.length-2,Math.floor(x));
      return out.copy(row[j].point.surface).lerp(row[j+1].point.surface,x-j);
    };
    root.userData.clothStats={particles:particles.length,links:links.length,seams:g.seams.length};
  }
  fit(initialAvatar);return root;
}
