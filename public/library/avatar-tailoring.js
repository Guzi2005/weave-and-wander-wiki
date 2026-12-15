import * as T from '../vendor/three/build/three.module.js';

const clamp=T.MathUtils.clamp;
const ramp=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);

// The game's basic tailoring mesh has three disconnected cloth islands,
// ordered bodice, left sleeve, right sleeve. Find the sleeves by connectivity
// so additional seam vertices in future exports don't change the cut.
export function sleeveVertices(geometry){
  const points=geometry.attributes.position,parents=[],unique=new Map(),ids=[];
  function find(i){while(i!==parents[i]){parents[i]=parents[parents[i]];i=parents[i];}return i;}
  for(let i=0;i<points.count;i++){
    const key=[points.getX(i),points.getY(i),points.getZ(i)].map(n=>n.toFixed(5)).join(',');
    if(!unique.has(key)){unique.set(key,parents.length);parents.push(parents.length);}
    ids.push(unique.get(key));
  }
  const indices=geometry.index;
  for(let i=0;i<(indices?.count??points.count);i+=3){
    const [a,b,c]=[0,1,2].map(k=>find(ids[indices?indices.getX(i+k):i+k]));
    parents[b]=a;parents[c]=a;
  }
  const bounds=new Map();
  ids.forEach((id,i)=>{const k=find(id),x=points.getX(i),span=bounds.get(k)||[Infinity,-Infinity];span[0]=Math.min(span[0],x);span[1]=Math.max(span[1],x);bounds.set(k,span);});
  return ids.map(id=>{const [left,right]=bounds.get(find(id));return left>0||right<0;});
}
export function fitBlouse(mesh){
  if(/^(Button|ShirtCollar)/.test(mesh.name))return false;
  const geo=mesh.geometry,pos=geo.attributes.position;
  const sleeves=mesh.name==='TailoredShell'?sleeveVertices(geo):null;
  const shades=[];
  for(let i=0;i<pos.count;i++){
    let shade=1;
    let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    if(!sleeves||sleeves[i]){
      const u=clamp((y-1.195)/.635,0,1),side=Math.sign(x);
      const axis=side*T.MathUtils.lerp(.30,.195,ramp(.35,1,u));
      const angle=Math.atan2(z,x-axis);
      const cuff=ramp(.01,.17,u);
      const fullness=.65+.35*cuff+.45*Math.sin(Math.PI*u);
      const pleat=.12*Math.cos(angle*14)*Math.exp(-Math.pow((u-.18)/.17,2))*cuff;
      x=axis+(x-axis)*(fullness+pleat);z*=fullness+pleat;
      shade-=.16*(.5+.5*Math.cos(angle*14))*Math.exp(-Math.pow((u-.2)/.18,2))*cuff;
    }else{
      const neck=ramp(1.74,1.92,y);
      x*=1+.28*neck;z*=1+.24*neck;
      y-=neck*(.035+.092*ramp(-.08,.10,z)+.065*Math.exp(-Math.pow(x/.035,2))*ramp(0,.1,z));
    }
    pos.setXYZ(i,x,y,z);shades.push(shade,shade,shade);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(shades,3));
  for(const material of [].concat(mesh.material)){
    material.vertexColors=true;
    material.color.set(mesh.name==='TailoredShell'?'#f1eade':'#d7caba');
  }
  pos.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
  return true;
}

const sockTops={ankle:.235,crew:.42,knee:.665};
export function makeSockPair(styleMaterial,skeleton){
  const group=new T.Group();
  group.name='FittedSocks';
  const mat=new T.MeshBasicMaterial({color:'#eee8dc',side:T.DoubleSide});
  styleMaterial(mat);
  // Calf and instep profiles are in the shared mannequin model coordinates.
  const make=(side,top)=>{
    const rings=[[.035,.095,.115,.14],[.08,.099,.111,.14],[.13,.088,.077,.103],
      ...[ [.162,.080,.048,.085],[.19,.083,.046,.087] ].filter(row=>row[0]<top-.01),
      ...[.24,.32,.45,.57,.66].filter(y=>y<top-.01).map(y=>[y,.085,.045,.09]),
      [top-.007,.086,.045,.091],[top,.085,.045,.09]];
    const v=[],indices=[],sides=24;
    for(let r=0;r<rings.length;r++){
      const [y,rx,cz,rz]=rings[r];
      for(let j=0;j<sides;j++){
        const a=j*Math.PI*2/sides;
        v.push(side*.15+rx*Math.cos(a),y,cz+rz*Math.sin(a));
        if(r<rings.length-1){const a=r*sides+j,b=r*sides+(j+1)%sides;indices.push(a,a+sides,b,b,a+sides,b+sides);}
      }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(indices);geo.computeVertexNormals();
    return fitLegwear(new T.Mesh(geo,mat),skeleton,side);
  };
  let previous;
  return {group,update(length,color,trousers=false,skin=null){
    const worn=Object.hasOwn(sockTops,length);
    group.visible=worn||trousers;
    mat.color.set(worn?(/^#[a-f0-9]{6}$/i.test(color)?color:'#eee8dc'):(skin||'#e9bfa9'));
    const top=trousers?.173:sockTops[length];
    if(!group.visible||top===previous)return;
    for(const mesh of group.children)mesh.geometry.dispose();group.clear();
    for(const side of [-1,1])group.add(make(side,top));
    previous=top;
  },dispose(){for(const mesh of group.children)mesh.geometry.dispose();mat.dispose();}};
}

// Match the exported calf's knee weights. Keep the instep with the shoe
// and blend trousers into the waist instead of splitting the waistband.
export function fitLegwear(mesh,skeleton,side){
  if(!skeleton)return mesh;
  const geo=mesh.geometry,pos=geo.attributes.position;
  const joints=[],weights=[];
  const indices=[-1,1].map(sign=>['Foot','Shin','Thigh','Hips'].map(name=>
    skeleton.bones.findIndex(b=>b.name===(name==='Hips'?name:name+(sign<0?'L':'R')))));
  if(indices.flat().includes(-1))return mesh;
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i);
    const toe=1-ramp(.08,.19,y);
    const thigh=y<.61?.41*ramp(.45,.61,y):clamp(.41+.40*(y-.61)/.09,0,1);
    const waist=ramp(.92,1.14,y);
    joints.push(...indices[(side??pos.getX(i))<0?0:1]);
    weights.push(toe,1-toe-thigh,thigh-waist,waist);
  }
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  const bound=new T.SkinnedMesh(geo,mesh.material);
  bound.name=mesh.name;
  bound.visible=mesh.visible;
  bound.userData=mesh.userData;
  bound.bind(skeleton,new T.Matrix4());
  bound.frustumCulled=false;
  return bound;
}
