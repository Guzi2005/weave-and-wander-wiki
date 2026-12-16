import * as T from '../vendor/three/build/three.module.js';

export const scalpChoices=[
  ['original','原发际线'],['sweep','侧扫刘海'],['straight','平齐刘海'],['choppy','碎刘海'],
  ['wave','波浪刘海'],['center','中分'],['pixie','精灵短发'],['curl','卷瓣刘海']
];
export const eyeChoices=[['original','原始'],['round','圆眼'],['dot','圆点眼'],['closed','闭眼']];
export const expressionChoices=[['smile','微笑'],['short','短弧笑'],['neutral','平静']];
export const eyeRanges=[
  ['eyeSpacing','眼距',75,125,1,100,'%'],
  ['eyeHeight','眼睛高低',-30,30,1,0,' mm'],
  ['eyeSize','眼睛大小',60,150,1,100,'%']
];
export const blushChoices=[['off','无'],['peach','蜜桃'],['rose','玫瑰']];

// Hairline coordinates are azimuth and elevation in radians. Tight pairs
// keep the points of the bangs crisp without separate intersecting locks.
const lines={
  sweep:[[-1.48,-.29],[-1,-.08],[-.46,.21],[.12,.61],[.48,.87],[.56,.88],[.87,.56],[1.48,-.23]],
  straight:[[-1.48,-.22],[-1.22,.38],[-1,.53],[0,.51],[1,.53],[1.22,.38],[1.48,-.22]],
  choppy:[[-1.48,-.27],[-1.13,.21],[-.54,.64],[-.71,.26],[-.64,.25],[-.1,.66],[-.28,.33],[-.22,.32],[.22,.72],[.15,.48],[.21,.46],[.53,.85],[1.08,.36],[1.48,-.21]],
  wave:[[-1.48,-.28],[-1.2,.12],[-.87,.14],[-.67,.39],[-.37,.41],[-.2,.49],[.02,.73],[.35,.7],[.61,.84],[.88,.56],[1.16,.33],[1.48,-.19]],
  center:[[-1.48,-.26],[-1.04,.06],[-.52,.47],[-.04,.98],[0,1],[.04,.98],[.52,.47],[1.04,.06],[1.48,-.26]],
  pixie:[[-1.48,-.32],[-1.13,.25],[-.94,.12],[-.99,.55],[-.6,.38],[-.54,.39],[-.66,.66],[-.13,.33],[-.07,.35],[-.22,.64],[.21,.43],[.25,.47],[.16,.71],[.62,.53],[.64,.58],[.58,.75],[1.01,.39],[1.12,.17],[1.19,.32],[1.48,-.22]],
  curl:[[-1.48,-.3],[-1.21,-.07],[-1.1,.22],[-.82,.22],[-.61,.32],[-.46,.57],[-.24,.52],[-.05,.54],[.15,.77],[.45,.59],[.68,.59],[.8,.67],[1.01,.33],[1.19,.22],[1.48,-.25]]
};

export function scalpGeometry(style){
  const curve=new T.CatmullRomCurve3([[-Math.PI,-.81],[-2,-.57],...lines[style],[2,-.57],[Math.PI,-.81]]
    .map(([a,h])=>new T.Vector3(a,h,0)));
  const edge=curve.getPoints((curve.points.length-1)*12);
  // Sweep diagonal locks along their slant, so the surface above each
  // notch does not fold back onto itself along a single meridian.
  const slant=style==='choppy'?.58:style==='pixie'?-.66:0;
  const points=[],indices=[],rows=32;
  for(const [i,{x:a,y:h}] of edge.entries()){
    for(let j=0;j<=rows;j++){
      const t=j/rows,e=h+(Math.PI/2-h)*t;
      const volume=T.MathUtils.smoothstep(t,0,.09);
      const r=Math.cos(e),angle=a+slant*(e-h);
      points.push((.285+.017*volume)*r*Math.sin(angle),.29+(.315+.017*volume)*Math.sin(e),
        (.306+.019*volume)*r*Math.cos(angle)-.01*volume);
      const n=i*(rows+1)+j,m=n-rows-1;
      if(i&&j){indices.push(m-1,n-1,m);if(j<rows)indices.push(n-1,n,m);}
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}

// Project the painted details onto the actual faceted head in bind space.
function paintFace(head,face,cheeks){
  const index=face.skeleton.bones.indexOf(head);
  const bind=new T.Vector3().setFromMatrixPosition(face.skeleton.boneInverses[index].clone().invert());
  const ray=new T.Raycaster(),proxy=new T.Mesh(face.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));
  ray.ray.direction.set(0,0,-1);
  const vertices=[],indices=[];
  function vertex(x,y){
    ray.ray.origin.set(x,y+bind.y,1);
    const z=ray.intersectObject(proxy,false)[0]?.point.z;
    vertices.push(x,y,z-bind.z+.0015);
  }
  function grid(cols,rows,fn){
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const n=vertices.length/3;
      fn(i/cols,j/rows);
      if(i&&j)indices.push(n-cols-2,n-cols-1,n,n-cols-2,n,n-1);
    }
  }
  if(cheeks){
    // Paint one circle in each cheek's tangent plane. Only the surface
    // curvature and camera angle foreshorten it when viewed from the front.
    for(const sign of [-1,1]){
      ray.ray.origin.set(sign*.14,bind.y+.122,1);
      ray.ray.direction.set(0,0,-1);
      const center=ray.intersectObject(proxy,false)[0].point;
      const normal=center.clone().sub(new T.Vector3(0,2.31,.035))
        .divide(new T.Vector3(.272**2,.30**2,.29**2)).normalize();
      const right=new T.Vector3(0,1,0).cross(normal).normalize();
      const up=normal.clone().cross(right);
      ray.ray.direction.copy(normal).negate();
      grid(64,10,(u,r)=>{
        const angle=2*Math.PI*u,radius=.064*r;
        ray.ray.origin.copy(center).addScaledVector(normal,.1)
          .addScaledVector(right,radius*Math.cos(angle))
          .addScaledVector(up,radius*Math.sin(angle));
        const point=ray.intersectObject(proxy,false)[0].point.sub(bind).addScaledVector(normal,.0015);
        vertices.push(point.x,point.y,point.z);
      });
    }
  }else grid(28,6,(u,v)=>{
    const t=2*u-1,d=(2*v-1)*.005;
    vertex(.04*t,.112+.014*t*t+d*Math.sqrt(1-t**12));
  });
  proxy.material.dispose();
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({color:cheeks?'#ff7586':'#ba4053',
    opacity:cheeks?.29:1,transparent:cheeks,depthWrite:!cheeks,side:cheeks?T.BackSide:T.FrontSide}));
  mesh.name=cheeks?'DollBlush':'DollSmile';head.add(mesh);return mesh;
}

export function createDollFeatures(model){
  const head=model.getObjectByName('Head'),face=model.getObjectByName('Head2'),cap=model.getObjectByName('HairCap');
  const originals=['HairCap','HairPart','Smile','Eyebrow','_MeshInstance3D_7'].map(k=>model.getObjectByName(k)).filter(Boolean).map(m=>[m,m.visible]);
  let hair,smile,blush;
  function remove(mesh){
    if(mesh){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();}
  }
  function update({scalpStyle,eyeShape,expression,blush:tint}){
    if(!head||!face||!cap)return;
    const style=Object.hasOwn(lines,scalpStyle)?scalpStyle:null;
    if(hair&&hair.userData.style!==style){remove(hair);hair=null;}
    if(style&&!hair){
      const mat=new T.MeshBasicMaterial({side:T.DoubleSide});
      mat.color=[].concat(cap.material)[0].color;
      hair=new T.Mesh(scalpGeometry(style),mat);
      hair.name='ScalpHair';hair.userData.style=style;head.add(hair);
    }
    for(const [node,visible] of originals){
      const hide=node.name.startsWith('Hair')?style:node.name==='Smile'?expression==='short':eyeShape==='dot';
      node.visible=visible&&!hide;
    }
    if(expression==='short')smile??=paintFace(head,face,false);
    if(smile)smile.visible=expression==='short';
    const painted=tint==='rose'||tint==='peach';
    if(painted)blush??=paintFace(head,face,true);
    if(blush){blush.visible=painted;blush.material.color.set(tint==='rose'?'#ed547a':'#ff8678');}
  }
  function dispose(){
    for(const [node,visible] of originals)node.visible=visible;
    for(const node of [hair,smile,blush])remove(node);
  }
  return {update,dispose};
}
