import * as T from '../../vendor/three/build/three.module.js';

const {sin,cos,PI}=Math;
const {smoothstep}=T.MathUtils;

// Work in millimetres relative to the crown. The long01 outer strips have
// continuous rows of quads from part to shoulder. Follow their two rails
// rather than treating the (rotated, packed) UV islands as strand directions.
function shoulderGuides(geo){
  const {position,uv}=geo.attributes,edges=new Map(),ix=geo.index.array;
  function connect(i,j){
    if(!edges.has(i))edges.set(i,new Set());
    edges.get(i).add(j);
  }
  for(let k=0;k<ix.length;k+=6){
    if(uv.getX(ix[k])<.61)continue;
    const corners=[ix[k],ix[k+1],ix[k+2],ix[k+5]];
    corners.forEach((a,i)=>{const b=corners[(i+1)%4];connect(a,b);connect(b,a)});
  }
  const p=i=>new T.Vector3().fromBufferAttribute(position,i).multiplyScalar(1000);
  const roots=new Set(),guides=[];
  for(const [i,links] of edges){
    if(links.size!==2||uv.getY(i)<.8||roots.has(i))continue;
    const j=[...links].find(k=>edges.get(k).size===2);
    if(j==null||p(i).distanceTo(p(j))<8)continue;
    roots.add(i);roots.add(j);
    let a=i,b=j;
    const seen=new Set(),left=[],right=[];
    while(a!=null&&b!=null&&left.length<22){
      seen.add(a);seen.add(b);
      left.push(p(a));right.push(p(b));
      a=[...edges.get(a)].find(k=>!seen.has(k));
      b=[...edges.get(b)].find(k=>!seen.has(k));
    }
    if(left.length>18)guides.push([left,right]);
  }
  return guides;
}

// A single midpoint refinement removes the polygonal crown. Weld by rest
// position for smoothing, but keep UV splits and the open edges of each card.
export function refine(geo,style){
  const {position,uv}=geo.attributes,ix=geo.index.array;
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
    if(style==='shoulder'){
      const {x,y,z}=p,fall=smoothstep(-y,.07,.245),side=Math.sign(x);
      p.x+=.005*Math.exp(-Math.abs(x)*37)+side*fall*(.004*sin(z*108+y*34)+.003*cos(z*48-y*49));
      p.z+=fall*(.005*sin(78*x+33*y)+.010);
      p.x+=.004*sin(38*z+30*y)*fall+.003*sin(y*59)*fall;
      p.y+=.003*sin(72*x-13*z)*fall+.002*sin(x*113+19*z)*(1-fall);
      p.x+=.003*sin(29*y+8*z)*smoothstep(z,.016,.076);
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

// Guide bundles are attached to the head bone. Taper in world units, then
// shade the cylindrical fibres by their tangent instead of a flat ribbon normal.
export function flyaways(geo,style,crown,kind){
  const paths=[],positions=[],tones=[],triangles=[],tangents=[],widths=[];
  let seed=7913;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const jitter=()=>rand()*2-1;
  const male=kind==='male',child=kind==='child';
  const shift=male?5:0,depth=male?16:child?6:0;
  if(style==='shoulder'){
    for(const [left,right] of shoulderGuides(geo)){
      const side=Math.sign(left[7].x);
      for(let j=0;j<12;j++){
        const u=(j+rand())/12,phase=rand()*PI*2,bend=jitter()*5,drift=jitter()*5;
        const front=Math.max(left[0].z,right[0].z)>80;
        const end=19+Math.floor(rand()*3);
        const points=left.slice(0,end).map((a,i)=>{
          const v=a.clone().lerp(right[i],u);
          const t=i/(end-1),fall=smoothstep(t,.38,1),rise=sin(PI*smoothstep(t,0,.42));
          const wave=sin(t*11+phase);
          v.x+=5*Math.exp(-Math.abs(v.x)*.037)+side*(rise*(2+2*wave)+fall*(6*wave+drift));
          v.x+=fall*(4*sin(38*v.z*.001+30*v.y*.001)+3*sin(v.y*.059));
          v.y+=rise*(4+2*cos(phase))+(i===0?-3:0)+fall*bend;
          v.z+=(front?1:-1)*(2+1.5*wave)+fall*(front?21:8)+rise*2;
          if(front)v.z+=smoothstep(t,.36,.76)*10;
          return v;
        });
        paths.push({points,density:6});
      }
    }
  }
  // Project hairline guides onto the outermost cap. The nearest radial
  // triangle varies with the head shape and the volume of each haircut.
  const center=new T.Vector3(0,-.086,0);
  // Bucket the triangle cones by longitude to avoid a full mesh raycast per fibre.
  const positions3d=geo.attributes.position,idx=geo.index.array;
  const vertices=Array.from({length:positions3d.count},(_,i)=>new T.Vector3().fromBufferAttribute(positions3d,i));
  const bins=Array.from({length:72},()=>[]);
  const sector=p=>Math.floor((Math.atan2(p.x,p.z)/PI+1)*36)%72;
  if(style!=='shoulder')for(let i=0;i<idx.length;i+=3){
    const a=sector(vertices[idx[i]]),b=sector(vertices[idx[i+1]]),c=sector(vertices[idx[i+2]]);
    const lo=Math.min(a,b,c),hi=Math.max(a,b,c);
    for(let k=hi-lo>36?0:lo;k<=(hi-lo>36?71:hi);k++)bins[k].push(i);
  }
  const ray=new T.Ray(center),hit=new T.Vector3();
  function conform(path){
    return path.map((p,i)=>{
      ray.direction.copy(p).multiplyScalar(.001).sub(center);
      const length=ray.direction.length();
      ray.direction.normalize();
      let distance=0;
      for(const k of bins[sector(ray.direction)]){
        if(ray.intersectTriangle(vertices[idx[k]],vertices[idx[k+1]],vertices[idx[k+2]],false,hit)){
          distance=Math.max(distance,hit.distanceTo(center));
        }
      }
      if(!distance||Math.abs(distance-length)>.028)return p;
      const t=i/(path.length-1);
      return ray.at(distance-.0017+(style==='crew'||style==='tail'?.0026:.004)*sin(PI*t)+.0006*jitter(),p).multiplyScalar(1000);
    });
  }
  if(style==='tail'){
    const length=child?.93:male?1.04:1,offset=male?37:child?13:0;
    for(let j=0;j<61;j++){
      const a=j*2*PI/61,c=cos(a),s=sin(a),bend=jitter(),curl=jitter();
      const pts=[[13,-59,-110],[29,-87,-117],[33,-128,-131],[31,-166,-132],
        [26,-205,-131],[19,-239,-131],[9,-275-14*bend,-131]];
      const points=pts.map(([w,y,z],i)=>{
        const t=i/6;
        return new T.Vector3(w*c+5*sin(6*t+a)*t+9*curl*t*t+12*t*t*sin(.028*y+1),y*length,z+w*s-offset+9*bend*t);
      });
      paths.push({points,density:6});
    }
  }
  for(const side of [-1,1]){
    // Short, swept hairs soften the transition at the temples.
    if(style==='shoulder'){
      for(let j=0;j<36;j++){
        const u=(j+rand())/36,x=side*(6+51*u),q=side*(7+rand()*9);
        const y=-(male?49:44)-u*u*22+jitter()*2,z=86-u*u*24;
        const points=[[x,y,z-5],[x+q*.5,y+2,z+1],[x+q,y-3,z+2],[x+q*1.35,y-12,z-4]]
          .map(p=>new T.Vector3(...p));
        paths.push({points,density:3});
      }
    }
    const count=style==='shoulder'?28:style==='tail'?48:style==='crop'?56:32;
    for(let j=0;j<count;j++){
      const u=(j+rand())/count,phase=u*PI*.5,x=sin(phase),z=cos(phase),s=side;
      const lift=jitter()*4,root=(style==='crew'?30:35)+shift+25*x*x+5*x**8+2*sin(u*18)+2*jitter();
      const forehead=male?85:child?84:86;
      const a=[s*65*x,-root,forehead*z+25*x*x-4];
      let curve;
      if(style==='shoulder'){
        const q=4+jitter()*3;
        curve=[[q+s*u*8,-44+13*u,84-8*u],[q+s*21,-38+u*9+lift,90-6*u],
          [s*49,-56+4*u+lift,85-6*u],[s*(68+u*7),-92,72-13*u],
          [s*(74+11*u),-142,58-20*u],[s*(66+12*u+lift),-188,38-22*u],
          [s*(54+13*u),-217+lift,10-17*u],[s*(56+11*u+lift),-244+lift,-23-19*u]];
      }else if(style==='crop'){
        const h=lift+6*sin(phase*2);
        curve=[[s*67*x,-50-shift-21*x*x+lift,97*z+22*x*x-2],
          [s*75*x+7,-34-shift-33*x*x+h,99*z+24*x*x],
          [s*78*x+9,-11-47*x*x+h,73*z+18*x*x],
          [s*71*x-3,4-37*x*x+h,42*z-4],[s*67*x-11,11-32*x*x+h,3*z-15]];
      }else if(style==='tail'||style==='crew'){
        curve=[a,[s*72*x,-26-shift-38*x*x+lift,79*z+21*x*x],
          [s*74*x,-8-shift-48*x*x+lift,57*z+4*x*x],
          [s*74*x,4-60*x*x+lift,18*z-22*x*x],
          [s*68*x,1-65*x*x+lift,-34-depth-14*x*x],
          [s*49*x,-19-53*x*x,-72-depth],[s*17*x,-51-22*x*x,-98-depth]];
      }else if(style==='bob'){
        const k=(u+(side+1)*.5)*.5;
        curve=[[64,-54+lift,48-38*k],[48,-33+lift+23*k,91-51*k],
          [16,-49+lift+55*k,116-47*k],[-35,-81+lift+72*k,109-52*k],
          [-83,-118+lift+74*k,66-64*k],[-96,-150+lift+61*k,20-58*k],
          [-78,-187+lift+43*k,-13-60*k]];
      }
      const guide=curve.map(p=>new T.Vector3(...p));
      paths.push({points:style==='shoulder'?guide:conform(guide),density:5});
    }
  }
  for(const {points,density} of paths){
    const line=new T.CatmullRomCurve3(points),steps=points.length>10?32:18;
    const controls=line.getPoints(steps);
    const tone=.50+rand()*1.04;
    for(let j=0;j<density;j++){
      const phase=rand()*PI*2,variation=jitter(),curl=j===0?3:1.15;
      const first=positions.length/3,energy=tone*(.7+rand()*.68),width=.075+.145*rand();
      const end=steps-Math.floor(rand()*(steps*.14));
      for(let i=0;i<=end;i++){
        const t=i/end,p=controls[i],q=controls[Math.min(i+1,steps)],r=controls[Math.max(i-1,0)];
        const amp=.4+curl*sin(PI*t)+t*t*2.5;
        const offset=amp*sin(phase+t*5),light=energy*(.55+.45*smoothstep(t,0,.24));
        for(const sign of [-1,1]){
          positions.push(crown.x+.001*(p.x+offset),crown.y+.001*(p.y+amp*variation),crown.z+.001*(p.z+amp*cos(phase+t*4)));
          tangents.push(q.x-r.x,q.y-r.y,q.z-r.z);
          widths.push(sign*width*.001*(.24+.76*sin(PI*t)**.48)*(1-t*t*t));
          tones.push(light,light,light);
        }
        const k=first+2*i;
        if(i)triangles.push(k-2,k-1,k,k-1,k+1,k);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setIndex(triangles);
  for(const [key,array,n] of [['position',positions,3],['axis',tangents,3],['radius',widths,1],['color',tones,3]])
    g.setAttribute(key,new T.Float32BufferAttribute(array,n));
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 axis; attribute float radius; varying vec3 vAxis;\n'+
      shader.vertexShader.replace('#include <project_vertex>',`
        vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);
        vAxis=normalize(mat3(modelViewMatrix)*axis);
        vec3 lateral=cross(vAxis,normalize(-mvPosition.xyz));
        mvPosition.xyz+=radius*lateral/max(.00001,length(lateral));
        gl_Position=projectionMatrix*mvPosition;`);
    shader.fragmentShader='varying vec3 vAxis;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float h=dot(normalize(vAxis),normalize(mat3(viewMatrix)*vec3(3.,5.,4.)+vec3(0.,0.,7.)));
      diffuseColor.rgb*=.65+1.15*exp(-h*h*18.);
      diffuseColor.rgb+=vec3(.09,.066,.05)*exp(-72.*(h-.13)*(h-.13));`);
  };
  const detail=new T.Mesh(g,mat);detail.name='FineHair';
  return detail;
}
