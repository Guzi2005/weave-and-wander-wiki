import * as T from '../../vendor/three/build/three.module.js';

const {sin,cos,PI}=Math;
const {smoothstep}=T.MathUtils;

// A single midpoint refinement removes the polygonal crown. Weld by rest
// position for smoothing, but keep UV splits and the open edges of each card.
export function refine(geo,style,kind){
  const {position,uv}=geo.attributes,ix=geo.index.array;
  if(style==='coil'){
    // ponytail01: the first 2937 points belong to the gathered lengths,
    // followed by the scalp. Move the tie down and wind the lengths around
    // the nape before refining so the texture and followers turn with them.
    const back=kind==='male'?.15:kind==='child'?.13:.123;
    const drop=kind==='child'?.196:.216;
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      if(i>=2937){
        const gather=smoothstep(-z,back-.062,back-.003)*(1-smoothstep(Math.abs(y+.066),.018,.103));
        position.setXYZ(i,x*(1-.55*gather),y-gather*.017,z-gather*.013);
      }else{
        const t=T.MathUtils.clamp((-y-.048)/drop,0,1);
        const a=t*PI*2.77+.16;
        const w=.023+.008*sin(PI*t)-.024*smoothstep(t,.52,1)+.66*x;
        const depth=z+back+.014*t;
        position.setXYZ(i,w*sin(a),-.104+w*cos(a)+.023*(1-t)**4+.015*smoothstep(cos(a),.2,1)*t,-back+.69*depth+.004-.008*sin(PI*t)-.014*(1-t)**4);
      }
    }
  }
  const pos=[],tex=[],indices=[],weld=new Map(),ids=[],verts=[],neighbors=[],edges=new Map();
  function add(p,u,v){
    const key=[p.x,p.y,p.z].map(x=>Math.round(x*50000)).join('/');
    if(!weld.has(key)){weld.set(key,verts.length);verts.push(p);neighbors.push(new Set())}
    ids.push(weld.get(key));tex.push(u,v);
    return ids.length-1;
  }
  for(let i=0;i<position.count;i++)add(new T.Vector3().fromBufferAttribute(position,i),uv.getX(i),uv.getY(i));
  function mid(a,b){
    const key=Math.min(a,b)*position.count+Math.max(a,b);
    if(edges.has(key))return edges.get(key);
    const i=add(verts[ids[a]].clone().lerp(verts[ids[b]],.5),(uv.getX(a)+uv.getX(b))*.5,(uv.getY(a)+uv.getY(b))*.5);
    edges.set(key,i);
    return i;
  }
  function triangle(a,b,c){
    indices.push(a,b,c);
    neighbors[ids[a]].add(ids[b]).add(ids[c]);
    neighbors[ids[b]].add(ids[c]).add(ids[a]);
    neighbors[ids[c]].add(ids[a]).add(ids[b]);
  }
  for(let j=0;j<ix.length;j+=3){
    const a=ix[j],b=ix[j+1],c=ix[j+2],ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
    triangle(a,ab,ca);triangle(ab,b,bc);triangle(ca,bc,c);triangle(ab,bc,ca);
  }
  const smooth=verts.map((v,i)=>{
    const set=neighbors[i],avg=new T.Vector3();
    for(const j of set)avg.add(verts[j]);
    if(set.size>3)avg.multiplyScalar(1/set.size).sub(v).clampLength(0,.0024);
    else avg.set(0,0,0);
    const p=v.clone().addScaledVector(avg,.75);
    if(style==='bob'){
      const weight=smoothstep(-p.y,.025,.174);
      p.x+=weight*(.004*sin(69*v.z+21*v.y)+.002*sin(87*v.y-23*v.x));
      p.z+=weight*.004*sin(59*v.x+47*v.y);
      p.y+=weight*.004*cos(90*v.x-46*v.z);
    }else if(style==='shoulder'){
      const {x,y,z}=p,fall=smoothstep(-y,.07,.245),side=Math.sign(x);
      p.x+=.005*Math.exp(-Math.abs(x)*37)+side*fall*(.004*sin(z*108+y*34)+.003*cos(z*48-y*49));
      p.z+=fall*(.005*sin(78*x+33*y)+.010);
      p.x+=.004*sin(38*z+30*y)*fall+.003*sin(y*59)*fall;
      p.y+=.003*sin(72*x-13*z)*fall+.002*sin(x*113+19*z)*(1-fall);
      p.x+=.003*sin(29*y+8*z)*smoothstep(z,.016,.076);
      // Fan clumps at the temples and roll their ends away from the neck.
      p.x+=side*(.004*sin(63*z+22*y)+.002*cos(142*z-45*y))*fall;
      p.z+=.006*sin(x*72+y*27)*fall-.014*fall*smoothstep(-z,.02,.08);
      p.z+=.006*smoothstep(z,.065,.085)*smoothstep(-y,.045,.075);
    }else if(style==='tail'&&v.z<-.1){
      const t=smoothstep(-v.y,.115,.275);
      p.x+=t*(.014*sin(28*v.y+1)+.006*sin(117*v.z+46*v.y));
      p.y+=t*.009*sin(291*v.x+143*v.z);
    }
    return p;
  });
  for(const id of ids)pos.push(...smooth[id].toArray());
  geo.setIndex(indices);
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
}


// Follow the undirected UV orientation field in both directions. A triangle
// lookup lifts the curves onto the actual surface, including swept fringes.
export function flowField(key,data){
  const size=128,block=size*size*4;
  const slot=['long01','ponytail01','short02','short04','bob01'].indexOf(key);
  return new TextDecoder().decode(new Uint8Array(data,data.byteLength-8))==='FLOW128a'
    ?new Uint8Array(data,data.byteLength-8-(5-slot)*block,block):null;
}

export function groomCards(geo,key,crown,field){
  const size=128;
  const {position,uv}=geo.attributes,index=geo.index.array;
  const bins=Array.from({length:size*size},()=>[]);
  const flow=new T.BufferAttribute(new Float32Array(position.count*3),3);
  const cell=x=>Math.min(size-1,Math.max(0,Math.floor(x*size)));
  const sample=(u,v,k)=>field?field[4*(cell(v)*size+cell(u))+k]/255:[0,.5,.57,1][k];
  const point=i=>new T.Vector3().fromBufferAttribute(position,i);
  const axis=new T.Vector3();
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2];
    const x=uv.getX(a),y=uv.getY(a),u=uv.getX(b)-x,v=uv.getY(b)-y,w=uv.getX(c)-x,t=uv.getY(c)-y;
    const det=u*t-v*w;
    if(Math.abs(det)<1e-10)continue;
    const p=point(a),q=point(b).sub(p),r=point(c).sub(p);
    const tri={x,y,u,v,w,t,det,p,q,r};
    for(let j=cell(y+Math.min(0,v,t));j<=cell(y+Math.max(0,v,t));j++)
      for(let k=cell(x+Math.min(0,u,w));k<=cell(x+Math.max(0,u,w));k++)bins[j*size+k].push(tri);
    for(const j of [a,b,c]){
      const s=uv.getX(j),h=uv.getY(j);
      const angle=.5*Math.atan2(sample(s,h,1)-.5,sample(s,h,0)-.5);
      axis.copy(q).multiplyScalar((t*cos(angle)-w*sin(angle))/det)
        .addScaledVector(r,(u*sin(angle)-v*cos(angle))/det).normalize();
      if(flow.getX(j)*axis.x+flow.getY(j)*axis.y+flow.getZ(j)*axis.z<0)axis.negate();
      flow.setXYZ(j,flow.getX(j)+axis.x,flow.getY(j)+axis.y,flow.getZ(j)+axis.z);
    }
  }
  for(let i=0;i<flow.count;i++){
    axis.fromBufferAttribute(flow,i).normalize();
    flow.setXYZ(i,axis.x,axis.y,axis.z);
  }
  // The field is unoriented. Propagate the sign through each card so GPU
  // interpolation of two nearly opposite tangents never creates a bright seam.
  const links=Array.from({length:flow.count},()=>[]);
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2];
    links[a].push(b,c);links[b].push(a,c);links[c].push(a,b);
  }
  const seen=new Uint8Array(flow.count);
  for(let j=0;j<flow.count;j++){
    if(seen[j])continue;
    const queue=[j];seen[j]=1;
    for(const i of queue){
      axis.fromBufferAttribute(flow,i);
      for(const k of links[i]){
        if(seen[k])continue;
        if(axis.x*flow.getX(k)+axis.y*flow.getY(k)+axis.z*flow.getZ(k)<0)
          flow.setXYZ(k,-flow.getX(k),-flow.getY(k),-flow.getZ(k));
        seen[k]=1;queue.push(k);
      }
    }
  }
  geo.setAttribute('flow',flow);

  function lift(s,h,prev){
    if(s<0||h<0||s>1||h>1||sample(s,h,3)<.18)return;
    for(const {x,y,u,v,w,t,det,p,q,r} of bins[cell(h)*size+cell(s)]){
      const a=((s-x)*t-(h-y)*w)/det,b=((h-y)*u-(s-x)*v)/det;
      if(a<-.00001||b<-.00001||a+b>1.00001)continue;
      const pt=p.clone().addScaledVector(q,a).addScaledVector(r,b);
      if(key==='long01'&&pt.y<-.244)continue;
      if(!prev||pt.distanceToSquared(prev)<.00016)return pt;
    }
  }
  let seed=6271;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function trace(u,v,sign,root,steps){
    let a=0,b=0,prev=root;
    const path=[];
    for(let j=0;j<steps;j++){
      const ang=.5*Math.atan2(sample(u,v,1)-.5,sample(u,v,0)-.5);
      const k=j?(cos(ang)*a+sin(ang)*b<0?-1:1):sign;
      a=a*.54+cos(ang)*k*.46;b=b*.54+sin(ang)*k*.46;
      const scale=.009/Math.hypot(a,b);
      u+=a*scale;v+=b*scale;
      const p=lift(u,v,prev);
      if(!p)break;
      if(p.distanceToSquared(prev)<1e-8)continue;
      path.push(p);prev=p;
    }
    return path;
  }
  const positions=[],tones=[],triangles=[],tangents=[],widths=[];
  const count=key==='long01'?1320:780;
  const outward=new T.Vector3(),tangent=new T.Vector3(),side=new T.Vector3();
  for(let attempt=0,n=0;attempt<count*8&&n<count;attempt++){
    const u=random(),v=random(),root=lift(u,v);
    if(!root)continue;
    const steps=8+Math.floor(18*random());
    const path=[...trace(u,v,-1,root,steps).reverse(),root,...trace(u,v,1,root,steps)];
    if(path.length<10)continue;
    const curve=new T.CatmullRomCurve3(path);
    curve.arcLengthDivisions=path.length*2;
    if(curve.getLength()<.016)continue;
    n++;
    const guide=curve.getSpacedPoints(18);
    const tone=.34+1.4*random(),rise=.001+.0029*random()**3;
    for(let k=0;k<3;k++){
      const phase=random()*2*PI,light=tone*(.86+random()*.28),first=widths.length;
      const width=.000038+random()*.000034;
      for(let j=0;j<=18;j++){
        const t=j/18,p=guide[j],q=guide[Math.min(18,j+1)],r=guide[Math.max(0,j-1)];
        tangent.subVectors(q,r).normalize();
        outward.copy(p);outward.y+=.084;
        if(key==='ponytail01'&&p.z<-.102){outward.z+=.132;outward.y=0}
        outward.normalize();
        side.crossVectors(outward,tangent).normalize();
        const off=sin(PI*t),s=.00032*(k-1)+.00028*sin(phase+t*5)*off;
        const pos=p.clone().multiplyScalar(.56).addScaledVector(q,.22).addScaledVector(r,.22)
          .addScaledVector(outward,(rise+.0003*cos(t*7+phase))*off-.00024)
          .addScaledVector(side,s).add(crown);
        for(const sign of [-1,1]){
          positions.push(pos.x,pos.y,pos.z);
          tangents.push(tangent.x,tangent.y,tangent.z);
          widths.push(sign*width*off**.63);
          tones.push(light,light,light);
        }
        const id=first+2*j;
        if(j)triangles.push(id-2,id-1,id,id-1,id+1,id);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setIndex(triangles);
  for(const [k,arr,n] of [['position',positions,3],['axis',tangents,3],['radius',widths,1],['color',tones,3]])
    g.setAttribute(k,new T.Float32BufferAttribute(arr,n));
  // A subpixel fibre covers only part of a fragment. Avoid hard, opaque
  // wires at portrait scale and sparkles when orbiting at full-body scale.
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true});
  mat.onBeforeCompile=shader=>{
    const vary='varying float vEdge; varying float vOpacity; varying vec3 vAxis;\n';
    shader.vertexShader=vary+'attribute vec3 axis; attribute float radius;\n'+
      shader.vertexShader.replace('#include <project_vertex>',`
        vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);
        vAxis=normalize(mat3(modelViewMatrix)*axis);
        vec3 lateral=cross(vAxis,normalize(-mvPosition.xyz));
        float w=max(.00018,-mvPosition.z*.00035);
        vEdge=sign(radius);
        vOpacity=clamp(1.9*abs(radius)/w,0.,.56);
        mvPosition.xyz+=w*vEdge*lateral/max(.00001,length(lateral));
        gl_Position=projectionMatrix*mvPosition;`);
    shader.fragmentShader=vary+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float h=dot(vAxis/max(length(vAxis),.0001),normalize(mat3(viewMatrix)*vec3(3.,5.,4.)+vec3(0.,0.,7.)));
      diffuseColor.rgb*=.44+1.08*exp(-h*h*10.);
      diffuseColor.a*=vOpacity*(1.-smoothstep(.05,1.,abs(vEdge)));`);
  };
  const detail=new T.Mesh(g,mat);detail.name='FineHair';
  return detail;
}
