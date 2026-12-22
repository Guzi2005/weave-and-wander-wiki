import * as T from '../vendor/three/build/three.module.js';

// The plies share one collision envelope and one draw call. The twist
// loosens near the cut, with slightly different free ends.
export function spunStrand(length,gauge,seed,segments,long=false){
  const plies=long?3:5;
  const pos=[],colors=[],uv=[],indices=[],sides=5;
  for(let ply=0;ply<plies;ply++){
    const phase=ply*2*Math.PI/plies+seed*2.4;
    const tone=[.73,1,.86,1.08,.92][ply];
    for(let i=0;i<=segments;i++){
      const t=i/segments,loose=Math.max(0,(t-.66)/.34)**2;
      const a=phase+6.3*t+.3*loose*Math.sin(3*phase);
      const width=(long ? .00091+.00034*t+.00085*loose : .00039+.00009*t+.00037*loose)*gauge;
      const radius=(long ? .00105-.00036*loose : .0003-.000065*loose)*gauge;
      const start=pos.length/3;
      for(let j=0;j<sides;j++){
        const angle=j*2*Math.PI/sides;
        pos.push(width*Math.cos(a)+radius*Math.cos(angle),
          -length*t+length/segments*.43*loose*Math.sin(phase*4),
          width*Math.sin(a)+radius*Math.sin(angle));
        uv.push(j/sides,t);
        colors.push(tone,tone,tone);
        const k=start+j,l=start+(j+1)%sides;
        if(i)indices.push(k-sides,l-sides,k,k,l-sides,l);
      }
      if(i===segments)for(let j=1;j<sides-1;j++)indices.push(start,start+j,start+j+1);
    }
  }
  const g=new T.BufferGeometry();
  g.parameters={height:length,heightSegments:segments,radiusTop:(long?.00196:.00069)*gauge,radiusBottom:(long?.0028:.00109)*gauge};
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}
