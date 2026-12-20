import * as T from '../vendor/three/build/three.module.js';

const {sin,cos,PI,sqrt,max,abs,exp}=Math;
const roundMax=(a,b,k)=>max(a,b)+max(k-abs(a-b),0)**2/(4*k);

// All lobes share a root. For each radial slice intersect the nearest
// elliptical lobe, then take the outer envelope with the central cushion.
// One rim joins both sides, including the valleys between petals.
export function paddedSurface(v){
  const count=v.petalCount,N=count*Math.max(32,Math.ceil(216/count/2)*2),M=42;
  const xyz=[],faces=[],colors=[];
  const petal=new T.Color(v.petalColor),center=new T.Color(v.coreColor);
  const length=43*v.petalLength,width=22*v.petalWidth;
  const fill=11*v.petalDepth**.83,core=24*v.flowerCore;
  const lift=fill*.68+8*v.flowerCore;
  const push=(x,y,z,c)=>{
    xyz.push(x*.001,y*.001,z*.001);
    colors.push(c.r,c.g,c.b);
  };
  push(0,0,lift,center);
  for(let j=1;j<2*M;j++){
    const ring=Math.min(j,2*M-j),front=j<M;
    for(let i=0;i<N;i++){
      const theta=i*2*PI/N,delta=theta-2*PI*Math.round(i*count/N)/count;
      const u=sin(delta)/width,w=cos(delta)/length;
      const A=u*u+w*w,B=.95*w;
      const edge=(B+sqrt(B*B+A*(1-.95**2)))/A;
      // Reserve radial samples around the sewn centre so the colour boundary
      // stays circular even where one sector has a much shorter radius.
      const boundary=core*.85;
      const r=ring<=14?boundary*ring/14:
        boundary+(roundMax(edge,core,2)-boundary)*sin(PI*.5*(ring-14)/(M-14));
      const fold=v.petalPinch*exp(-(((r/length-.57)/.33)**2));
      const t=r/(1.95*length);
      const lobe=sqrt(max(0,1-(u*r)**2-(w*r-.95)**2));
      const bud=sqrt(max(0,1-(r/core)**2));
      const puff=fill*lobe*T.MathUtils.smoothstep(r,boundary*.65,boundary*1.3)*(1-.19*fold*(1+cos(u*r*13)));
      const hub=bud*(front?lift:fill*.86);
      const half=j===M?0:roundMax(puff,hub,1.6);
      const angle=theta-T.MathUtils.degToRad(v.petalTwist)*t;
      const z=r*t*T.MathUtils.degToRad(v.petalCup)*.86+(front?half:-half);
      const seam=exp(-((half/1.45)**2))+.7*exp(-(((r-boundary)/1.35)**2));
      const tint=petal.clone().lerp(center,1-T.MathUtils.smoothstep(r,boundary-.65,boundary+.65));
      const weave=sin(r*3)*sin(r*sin(delta)*4);
      tint.multiplyScalar((.74+.26*max(bud,lobe))*(1-.24*seam+.025*weave-.1*fold));
      push(-sin(angle)*r,cos(angle)*r,z,tint);
    }
  }
  const end=xyz.length/3;
  push(0,0,-fill*.86,center);
  for(let i=0;i<N;i++){
    const a=i+1,b=(i+1)%N+1;
    faces.push(0,a,b,end,end-N+b-1,end-N+a-1);
    for(let k=0;k<(2*M-2)*N;k+=N){
      faces.push(k+a,k+a+N,k+b,k+b,k+a+N,k+b+N);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setIndex(faces);g.computeVertexNormals();
  const n=g.attributes.normal;
  for(let i=0;i<n.count;i++){
    const light=.68+.28*abs(n.getZ(i))+.15*n.getY(i)-.09*n.getX(i);
    for(let k=0;k<3;k++)colors[3*i+k]*=light;
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeBoundingBox();
  return g;
}
