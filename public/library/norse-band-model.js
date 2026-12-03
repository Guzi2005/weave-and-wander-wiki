import * as T from '../vendor/three/build/three.module.js';

export const scarfFabrics={
  wool:{name:'羊毛',folds:9,depth:.022,grain:.052,roughness:.96},
  linen:{name:'亚麻',folds:12,depth:.017,grain:.035,roughness:.83},
  silk:{name:'丝绸',folds:16,depth:.012,grain:.009,roughness:.33}
};

const tau=Math.PI*2;
function scarfGeometry({size,color,fabric}){
  const {folds,depth,grain}=scarfFabrics[fabric];
  const positions=[],colors=[],indices=[],tint=new T.Color(color);
  const segments=128,rows=64;
  for(let j=0;j<=rows;j++){
    const t=j/rows;
    for(let i=0;i<=segments;i++){
      const a=tau*i/segments,s=Math.sin(a),c=Math.cos(a);
      // The front stops at the brow. The sides and back continue over the shoulders.
      const fall=1-T.MathUtils.smoothstep(c,.28,.88);
      const edge=1.255+.095*fall+.035*Math.sin(4*a+.35)+.017*Math.cos(7*a);
      const cap=Math.min(t/.60,1);
      const skirt=Math.max(0,(t-.60)/.4);
      const phi=edge*cap;
      const pleat=Math.cos(folds*a+.6*Math.sin(3*a)+skirt*.7);
      const drape=skirt*fall;
      const radius=Math.sin(phi)*(1+.017*Math.cos(folds*a)*Math.sin(phi)**4);
      const spread=drape*(.155*size+depth*pleat*size);
      positions.push(s*(.323*radius+spread),.286+.357*Math.cos(phi)-drape*(.57*size+.038*Math.cos(3*a)+.018*pleat)-.012*skirt,
        -.012+c*(.351*radius+spread*.85));
      const shade=.81+.16*Math.cos(a+.55)*Math.sin(phi)+.11*(1-cap)+drape*(.10*pleat-.07)
        +grain*Math.sin(i*1.7+j*7.3)*Math.sin(i*2.9-j*.37);
      colors.push(tint.r*shade,tint.g*shade,tint.b*shade);
      if(i<segments&&j<rows){
        const n=j*(segments+1)+i;
        indices.push(n,n+1,n+segments+1,n+1,n+segments+2,n+segments+1);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return geometry;
}

function bandPoint(a,y,lift=0){
  // Follow the contour of the scarf to keep all three raised rails fitted.
  const phi=Math.acos((y-.286)/.357);
  return new T.Vector3(Math.sin(a)*(.323*Math.sin(phi)+lift),y,-.012+Math.cos(a)*(.351*Math.sin(phi)+lift));
}
function bandSegment(start,end,halfWidth,depth,steps){
  const positions=[],index=[];
  for(let i=0;i<=steps;i++){
    const a=T.MathUtils.lerp(start,end,i/steps);
    const y=.455+.016*Math.cos(a);
    for(const [dy,dr] of [[-halfWidth,0],[-halfWidth,.002],[halfWidth,.002],[halfWidth,0]]){
      positions.push(...bandPoint(a,y+dy,depth+dr).toArray());
    }
    if(i<steps)for(let side=0;side<4;side++){
      const v=i*4+side,w=i*4+(side+1)%4;
      index.push(v,v+4,w,w,v+4,w+4);
    }
  }
  index.push(0,1,2,0,2,3);
  const last=steps*4;
  index.push(last,last+2,last+1,last,last+3,last+2);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setIndex(index);geometry.computeVertexNormals();return geometry;
}

export function buildNorseBand({color='#85b5c7',fabric='wool',size=1}={}){
  const group=new T.Group();
  const cloth=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:scarfFabrics[fabric].roughness,metalness:0});
  const scarf=new T.Mesh(scarfGeometry({color,fabric,size}),cloth);
  scarf.name='NorseScarf';group.add(scarf);
  const backing=new T.MeshStandardMaterial({color:'#24232c',roughness:.9,side:T.DoubleSide});
  group.add(new T.Mesh(bandSegment(0,tau,.023,.009,128),backing));
  const gold=new T.MeshStandardMaterial({color:'#d2a34d',roughness:.34,metalness:.55,side:T.DoubleSide});
  for(let i=0;i<12;i++){
    const a=tau*i/12,step=tau/12;
    group.add(new T.Mesh(bandSegment(a-.065,a+.065,.020,.015,5),gold));
    for(const dy of [-.011,0,.011]){
      const points=[];
      for(let j=0;j<=10;j++){
        const angle=a+.078+(step-.156)*j/10;
        points.push(bandPoint(angle,.455+.016*Math.cos(angle)+dy,.016));
      }
      group.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),14,.0047,8,false),gold));
    }
  }
  return group;
}
