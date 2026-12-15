import * as T from '../vendor/three/build/three.module.js';

export const lhasaHatDefaults={
  shape:'lhasa',body:'#242628',band:'#181a1d',lining:'#15171a',
  radius:.276,height:.287,spread:1,curl:1,tilt:0
};
export const lhasaHatSpecs=[
  ['radius','帽口半径',.24,.38,.002],['height','帽冠高度',.15,.38,.001],
  ['spread','帽檐宽度',.4,1.6,.01],['curl','翘檐',0,2,.01],['tilt','佩戴倾角',-20,20,1]
];

// Cross sections from build-lhasa-outfits.py, in the mannequin head frame.
const profile=[
  [2.426,.276,.284],[2.448,.271,.279],[2.470,.284,.291],
  [2.460,.354,.346],[2.452,.430,.385],[2.457,.432,.387],
  [2.467,.354,.346],[2.480,.282,.290],[2.514,.255,.265],
  [2.602,.210,.223],[2.702,.158,.176],[2.767,.112,.138],
  [2.744,.052,.095],[2.734,0,0]
];
export function buildLhasaHat(input={}){
  const p={...lhasaHatDefaults,...input},root=new T.Group(),cols=96;
  root.name='LhasaBlackHat';
  root.rotation.z=T.MathUtils.degToRad(p.tilt);
  function shell(name,color,rings,start){
    const xyz=[],indices=[];
    rings.forEach(([h,x,z],row)=>{
      const j=row+start,brim=j>=2&&j<=6;
      const rx=brim?.28+(x-.28)*p.spread:x,rz=brim?.29+(z-.29)*p.spread:z;
      for(let i=0;i<(x?cols:1);i++){
        const a=i*Math.PI*2/cols,c=Math.cos(a),s=Math.sin(a);
        const curl=brim?(.048*c*c-.014*s*s)*Math.max(0,(rx-.28)/.15)*p.curl:0;
        const y=h<2.48?h:2.48+(h-2.48)*p.height/.287;
        const pinch=j>=10&&x?-.016*c*c:0;
        xyz.push(rx*c*p.radius/.276,y-2.02+curl+pinch+(x?.012*s:0),rz*s*p.radius/.276-.019);
        if(row===rings.length-1)continue;
        const b=row*cols+i,k=row*cols+(i+1)%cols;
        if(!rings[row+1][1])indices.push(b,b-i+cols,k);
        else indices.push(b,b+cols,k,k,b+cols,k+cols);
      }
    });
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(indices);g.computeVertexNormals();
    const part=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:1,side:T.DoubleSide}));
    part.name=name;root.add(part);
  }
  shell('Lining',p.lining,profile.slice(0,2),0);
  shell('Felt',p.body,profile.slice(1),1);
  shell('Band',p.band,[[2.482,.284,.292],[2.510,.264,.272]],7);
  return root;
}
